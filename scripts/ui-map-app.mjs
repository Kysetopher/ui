#!/usr/bin/env node
// ui-map-app — compile an app's map from its defineHelp() / defineTool() calls (src/help/define.ts) and check it.
//
//   ui-map-app --app NAME [--src DIR]... [--out FILE]   write the map (default out: dist/ui-map/NAME.json)
//   ui-map-app --app NAME [--src DIR]... --check        change nothing; print every problem, exit 1 if any
//
// Reads the source, never runs it, and needs no TypeScript: the declarations must be plain literals (strings,
// numbers, booleans, arrays, objects), so a small scanner finds the calls in real code (skipping comments, strings,
// templates and regexes) and a strict parser reads the literal. Only the declared fields reach the map.
// The map is installed by the app's Nix package as share/ui-map/NAME.json; the desktop's `ui-map` merges it into the
// system map (~/system/docs/system-map.md). Adapted from relm's scripts/build-app-map.mjs.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

export const ID_RE = /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)*$/;
export const TOOL_RE = /^[a-z][a-zA-Z0-9]*$/;
export const KINDS = ["view", "surface"];
export const TIERS = ["read", "show", "do", "apply", "pay"];
export const TOUCHES = ["screen", "mic", "camera", "secrets", "network", "money"];
const HELP_FIELDS = {
  id: "string", kind: "string", title: "string", description: "string", where: "string", appearsWhen: "string",
  howTo: "string[]", actions: "string[]", parent: "string",
};
const HELP_REQUIRED = ["id", "kind", "title", "description"];
const TOOL_FIELDS = { name: "string", description: "string", tier: "string", touches: "string[]", api: "string", surfaces: "string[]", control: "boolean" };
const TOOL_REQUIRED = ["name", "description", "tier"];

// ---------------------------------------------------------------------------------------------------------------
// Scanning: find defineHelp( / defineTool( in code, and read their one literal argument

class ParseError extends Error {}

/** Find calls, `data-help="…"` and `tool="…"` attributes in one source text. Returns { calls, refs, toolRefs, errors }. */
export function scan(text) {
  const calls = []; // { callee, value, line }
  const refs = []; // { id, line }
  const toolRefs = []; // { name, line }: a control that runs a declared tool (<Switch tool="setDoNotDisturb" />)
  const errors = []; // { line, message }
  const lineAt = (i) => text.slice(0, i).split("\n").length;
  let i = 0;
  let prevSig = ""; // the last significant (non-space, non-comment) char, to tell a regex from a division

  const skipString = (q) => {
    // i at the opening quote
    i++;
    while (i < text.length && text[i] !== q) {
      if (text[i] === "\\") i++;
      else if (text[i] === "\n") break; // unterminated: give up on this string
      i++;
    }
    i++;
  };
  const skipTemplate = () => {
    i++; // past `
    while (i < text.length && text[i] !== "`") {
      if (text[i] === "\\") i += 2;
      else if (text[i] === "$" && text[i + 1] === "{") {
        i += 2;
        let depth = 1;
        while (i < text.length && depth > 0) {
          const c = text[i];
          if (c === "{") depth++, i++;
          else if (c === "}") depth--, i++;
          else if (c === "'" || c === '"') skipString(c);
          else if (c === "`") skipTemplate();
          else i++;
        }
      } else i++;
    }
    i++;
  };
  const skipRegex = () => {
    i++;
    let inClass = false;
    while (i < text.length && text[i] !== "\n") {
      const c = text[i];
      if (c === "\\") i++;
      else if (c === "[") inClass = true;
      else if (c === "]") inClass = false;
      else if (c === "/" && !inClass) break;
      i++;
    }
    i++;
    while (/[a-z]/.test(text[i] ?? "")) i++;
  };

  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (c === "/" && n === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && n === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end < 0 ? text.length : end + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      skipString(c);
      prevSig = "a";
      continue;
    }
    if (c === "`") {
      skipTemplate();
      prevSig = "a";
      continue;
    }
    if (c === "/" && (prevSig === "" || "(,=:[!&|?{};+-*%<>~^".includes(prevSig))) {
      skipRegex();
      prevSig = "a";
      continue;
    }
    // data-help="literal" (JSX attribute)
    if (c === "d" && text.startsWith("data-help=", i) && !/[\w$-]/.test(text[i - 1] ?? "")) {
      const m = /^data-help=(?:"([^"]*)"|'([^']*)')/.exec(text.slice(i, i + 200));
      if (m) refs.push({ id: m[1] ?? m[2], line: lineAt(i) });
      i += "data-help=".length;
      prevSig = "=";
      continue;
    }
    // tool="literal" (JSX attribute on a control: Button, Switch)
    if (c === "t" && text.startsWith("tool=", i) && /\s/.test(text[i - 1] ?? "") && !/\b(?:const|let|var)\s+$/.test(text.slice(Math.max(0, i - 12), i))) {
      const m = /^tool=(?:"([^"]*)"|'([^']*)')/.exec(text.slice(i, i + 200));
      if (m) toolRefs.push({ name: m[1] ?? m[2], line: lineAt(i) });
      i += "tool=".length;
      prevSig = "=";
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][\w$]*/.exec(text.slice(i, i + 64));
      const word = m[0];
      const before = text.slice(Math.max(0, i - 20), i);
      const isMember = /\.\s*$/.test(before);
      const isDeclaration = /\bfunction\s+$/.test(before);
      if ((word === "defineHelp" || word === "defineTool") && !isMember && !isDeclaration) {
        let j = i + word.length;
        while (/\s/.test(text[j] ?? "")) j++;
        if (text[j] === "<") {
          // defineHelp<…>(…): skip simple generic arguments
          let depth = 0;
          for (; j < text.length; j++) {
            if (text[j] === "<") depth++;
            else if (text[j] === ">" && --depth === 0) { j++; break; }
          }
          while (/\s/.test(text[j] ?? "")) j++;
        }
        if (text[j] === "(") {
          const line = lineAt(i);
          const p = new LiteralParser(text, j + 1);
          try {
            const value = p.value();
            p.skipAsClauses();
            p.ws();
            if (text[p.i] === ",") { p.i++; p.ws(); }
            if (text[p.i] !== ")") throw new ParseError("takes exactly one object literal");
            if (value === null || typeof value !== "object" || Array.isArray(value)) throw new ParseError("takes exactly one object literal");
            calls.push({ callee: word, value, line });
            i = p.i + 1;
          } catch (e) {
            if (!(e instanceof ParseError)) throw e;
            errors.push({ line: lineAt(p.i), message: `${word}: ${e.message}` });
            i = j + 1;
          }
          prevSig = ")";
          continue;
        }
      }
      i += word.length;
      prevSig = "a";
      continue;
    }
    if (!/\s/.test(c)) prevSig = c;
    i++;
  }
  return { calls, refs, toolRefs, errors };
}

/** A strict parser for plain literals: { key: value }, [ … ], strings, numbers, true/false. */
class LiteralParser {
  constructor(text, i) {
    this.text = text;
    this.i = i;
  }
  ws() {
    const t = this.text;
    for (;;) {
      while (/\s/.test(t[this.i] ?? "")) this.i++;
      if (t[this.i] === "/" && t[this.i + 1] === "/") while (this.i < t.length && t[this.i] !== "\n") this.i++;
      else if (t[this.i] === "/" && t[this.i + 1] === "*") {
        const end = t.indexOf("*/", this.i + 2);
        this.i = end < 0 ? t.length : end + 2;
      } else return;
    }
  }
  /** `as const`, `satisfies Foo` after a value inside the call */
  skipAsClauses() {
    for (;;) {
      this.ws();
      const m = /^(as|satisfies)\s+[A-Za-z_$][\w$.]*(<[^()]*>)?/.exec(this.text.slice(this.i, this.i + 200));
      if (!m) return;
      this.i += m[0].length;
    }
  }
  fail(what) {
    const near = this.text.slice(this.i, this.i + 24).split("\n")[0];
    throw new ParseError(`${what} near \`${near}\` (only plain literals: strings, numbers, booleans, arrays, objects; the compiler reads the source)`);
  }
  value() {
    this.ws();
    const t = this.text;
    const c = t[this.i];
    if (c === "{") return this.object();
    if (c === "[") return this.array();
    if (c === '"' || c === "'") return this.string(c);
    if (c === "`") return this.template();
    const m = /^(-?\d+(\.\d+)?|true\b|false\b)/.exec(t.slice(this.i, this.i + 32));
    if (m) {
      this.i += m[0].length;
      return m[0] === "true" ? true : m[0] === "false" ? false : Number(m[0]);
    }
    if (t.startsWith("...", this.i)) this.fail("a spread");
    this.fail("not a plain literal");
  }
  object() {
    const out = {};
    this.i++;
    for (;;) {
      this.ws();
      const t = this.text;
      if (t[this.i] === "}") { this.i++; return out; }
      let key;
      if (t[this.i] === '"' || t[this.i] === "'") key = this.string(t[this.i]);
      else {
        const m = /^[A-Za-z_$][\w$]*/.exec(t.slice(this.i, this.i + 64));
        if (!m) this.fail("not a plain `key: value`");
        key = m[0];
        this.i += key.length;
      }
      this.ws();
      if (t[this.i] !== ":") this.fail("not a plain `key: value` (shorthand properties aren't literals)");
      this.i++;
      out[key] = this.value();
      this.skipAsClauses();
      this.ws();
      if (t[this.i] === ",") this.i++;
      else if (t[this.i] !== "}") this.fail("expected `,` or `}`");
    }
  }
  array() {
    const out = [];
    this.i++;
    for (;;) {
      this.ws();
      if (this.text[this.i] === "]") { this.i++; return out; }
      out.push(this.value());
      this.ws();
      if (this.text[this.i] === ",") this.i++;
      else if (this.text[this.i] !== "]") this.fail("expected `,` or `]`");
    }
  }
  string(q) {
    const t = this.text;
    let s = "";
    this.i++;
    while (this.i < t.length && t[this.i] !== q) {
      if (t[this.i] === "\n") this.fail("an unterminated string");
      if (t[this.i] === "\\") {
        const e = t[this.i + 1];
        s += { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"', "`": "`" }[e] ?? e;
        this.i += 2;
      } else s += t[this.i++];
    }
    this.i++;
    return s;
  }
  template() {
    const t = this.text;
    let s = "";
    this.i++;
    while (this.i < t.length && t[this.i] !== "`") {
      if (t[this.i] === "$" && t[this.i + 1] === "{") this.fail("a `${…}` template");
      if (t[this.i] === "\\") { s += t[this.i + 1]; this.i += 2; } else s += t[this.i++];
    }
    this.i++;
    return s;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Checks and the map

function typeOk(value, type) {
  if (type === "string") return typeof value === "string" && value.trim().length > 0;
  if (type === "boolean") return typeof value === "boolean";
  if (type === "string[]") return Array.isArray(value) && value.every((v) => typeof v === "string" && v.trim().length > 0);
  return false;
}

function checkFields(value, fields, required, report) {
  for (const key of required) if (!(key in value)) report(`missing \`${key}\``);
  for (const [key, v] of Object.entries(value)) {
    if (!(key in fields)) report(`unknown field \`${key}\``);
    else if (!typeOk(v, fields[key])) report(`\`${key}\` must be a non-empty ${fields[key]}`);
  }
}

/** Build and check an app's map from its source files ({ path, text }). Returns { map, errors }. */
export function compile(app, files) {
  const errors = [];
  const entries = new Map();
  const tools = new Map();
  const refs = [];
  const toolRefs = [];
  for (const { path, text } of files) {
    const r = scan(text);
    for (const e of r.errors) errors.push(`${path}:${e.line}: ${e.message}`);
    for (const ref of r.refs) refs.push({ ...ref, path });
    for (const ref of r.toolRefs) toolRefs.push({ ...ref, path });
    for (const { callee, value, line } of r.calls) {
      const at = `${path}:${line}`;
      const report = (msg) => errors.push(`${at}: ${callee}: ${msg}`);
      if (callee === "defineHelp") {
        checkFields(value, HELP_FIELDS, HELP_REQUIRED, report);
        if (typeof value.id === "string" && !ID_RE.test(value.id)) report(`id "${value.id}" must be lowercase and dotted, e.g. "tasks.row-menu"`);
        if (value.kind !== undefined && !KINDS.includes(value.kind)) report(`kind "${value.kind}" must be one of ${KINDS.join(", ")}`);
        if (typeof value.id === "string") {
          if (entries.has(value.id)) report(`id "${value.id}" is already declared at ${entries.get(value.id).at}`);
          else entries.set(value.id, { ...value, at });
        }
      } else {
        checkFields(value, TOOL_FIELDS, TOOL_REQUIRED, report);
        if (typeof value.name === "string" && !TOOL_RE.test(value.name)) report(`name "${value.name}" must be camelCase, e.g. "markTaskDone"`);
        if (value.tier !== undefined && !TIERS.includes(value.tier)) report(`tier "${value.tier}" must be one of ${TIERS.join(", ")}`);
        for (const t of Array.isArray(value.touches) ? value.touches : []) if (!TOUCHES.includes(t)) report(`touches "${t}" must be one of ${TOUCHES.join(", ")}`);
        if (typeof value.name === "string") {
          if (tools.has(value.name)) report(`tool "${value.name}" is already declared at ${tools.get(value.name).at}`);
          else tools.set(value.name, { ...value, at });
        }
      }
    }
  }
  // references
  for (const [id, e] of entries) {
    if (e.parent && !entries.has(e.parent)) errors.push(`${e.at}: defineHelp: parent "${e.parent}" of "${id}" isn't declared`);
    for (const a of e.actions ?? []) if (!tools.has(a)) errors.push(`${e.at}: defineHelp: action "${a}" of "${id}" isn't a declared tool`);
  }
  for (const [name, t] of tools) for (const s of t.surfaces ?? []) if (!entries.has(s)) errors.push(`${t.at}: defineTool: surface "${s}" of "${name}" isn't declared`);
  for (const r of refs) if (!entries.has(r.id)) errors.push(`${r.path}:${r.line}: data-help "${r.id}" isn't declared`);
  // tier decides (task 6e70414e): a control runs only a declared tool, and a tool declared as a control has one
  for (const r of toolRefs) if (!tools.has(r.name)) errors.push(`${r.path}:${r.line}: tool "${r.name}" on a control isn't a declared tool (defineTool), so an agent could never use it`);
  const provided = new Set(toolRefs.map((r) => r.name));
  for (const [name, t] of tools) if (t.control === true && !provided.has(name)) errors.push(`${t.at}: defineTool: "${name}" says control: true, but no control has tool="${name}"`);

  const strip = ({ at, ...rest }) => ({ ...rest, source: at });
  const map = {
    $comment: "GENERATED by ui-map-app from the app's defineHelp / defineTool calls (@chris/ui); never edit",
    app,
    version: 1,
    entries: [...entries.values()].map(strip).sort((a, b) => a.id.localeCompare(b.id)),
    tools: [...tools.values()].map(strip).sort((a, b) => a.name.localeCompare(b.name)),
  };
  return { map, errors };
}

// ---------------------------------------------------------------------------------------------------------------
// Command line

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(name) && !name.endsWith(".d.ts") && !/[\\/]help[\\/]define\.ts$/.test(p)) out.push(p);
  }
  return out;
}

function main(argv) {
  const args = { src: [], check: false };
  for (let k = 0; k < argv.length; k++) {
    const a = argv[k];
    if (a === "--app") args.app = argv[++k];
    else if (a === "--src") args.src.push(argv[++k]);
    else if (a === "--out") args.out = argv[++k];
    else if (a === "--check") args.check = true;
    else if (a === "-h" || a === "--help") {
      console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 6).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
      return 0;
    } else {
      console.error(`ui-map-app: unknown argument ${a}`);
      return 2;
    }
  }
  if (!args.app || !/^[a-z][a-z0-9-]*$/.test(args.app)) {
    console.error("ui-map-app: --app NAME is required (lowercase, e.g. settings)");
    return 2;
  }
  const root = process.cwd();
  const srcs = args.src.length ? args.src : [existsSync("src") ? "src" : "app/src"];
  const files = srcs.flatMap((d) => walk(resolve(root, d))).map((p) => ({
    path: relative(root, p).split(sep).join("/"),
    text: readFileSync(p, "utf8"),
  }));
  const { map, errors } = compile(args.app, files);
  for (const e of errors) console.error(e);
  if (args.check) {
    console.log(`ui-map-app: ${args.app}: ${map.entries.length} entries, ${map.tools.length} tools, ${errors.length} problem(s)`);
    return errors.length ? 1 : 0;
  }
  if (errors.length) {
    console.error(`ui-map-app: ${errors.length} problem(s); map not written`);
    return 1;
  }
  const out = resolve(root, args.out ?? join("dist", "ui-map", `${args.app}.json`));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(map, null, 2) + "\n");
  console.log(`ui-map-app: ${args.app}: ${map.entries.length} entries, ${map.tools.length} tools -> ${relative(root, out)}`);
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("/ui-map-app")) {
  process.exit(main(process.argv.slice(2)));
}
