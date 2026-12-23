#!/usr/bin/env node
// Gallery coverage, read from the gallery's registry (gallery/lib/registry.tsx): every entry declares the components it
// shows (`shows: [...]`) and the check holds it to that: each name must be an export of the package and must be drawn
// (`<Name`) in the page's file. A component the package exports (a PascalCase value from any entry in package.json
// "exports") that no entry shows is missing: printed grouped by the file it lives in, exit 1. `npm run gallery:check`;
// `--all` also lists the ones shown only inside another; `--json` prints {components, names, shown, inside, missing,
// problems, entries}.
// TypeScript 7 has no JavaScript API, so exports are followed by reading the export statements (the library only
// uses `export { a, type B, c as D } from "…"`, `export * from "…"` and `export function|const|class X`), and the
// registry by reading the `entry({ id, page, title, shows })` heads (plain literals, in that order).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

function resolveModule(from, spec) {
  const base = resolve(dirname(from), spec);
  for (const f of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")])
    if (existsSync(f) && !f.endsWith("/") && /\.tsx?$/.test(f)) return f;
  return null;
}

// name → file it's declared in, for every value a module exports (types left out)
function exportsOf(file, seen = new Map()) {
  if (seen.has(file)) return seen.get(file);
  const out = new Map();
  seen.set(file, out);
  const src = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const m of src.matchAll(/export\s+(type\s+)?\{([^}]*)\}\s*(?:from\s*["']([^"']+)["'])?/g)) {
    if (m[1]) continue; // export type { … }
    const target = m[3] ? resolveModule(file, m[3]) : null;
    const inner = target ? exportsOf(target, seen) : null;
    for (let part of m[2].split(",")) {
      part = part.trim();
      if (!part || part.startsWith("type ")) continue;
      const [orig, alias = orig] = part.split(/\s+as\s+/).map((s) => s.trim());
      out.set(alias, inner?.get(orig) ?? target ?? file);
    }
  }
  for (const m of src.matchAll(/export\s+\*\s+from\s*["']([^"']+)["']/g)) {
    const target = resolveModule(file, m[1]);
    if (target) for (const [k, v] of exportsOf(target, seen)) if (!out.has(k)) out.set(k, v);
  }
  for (const m of src.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/g))
    out.set(m[1], file);
  return out;
}

const components = new Map(); // name → declaring file
for (const file of Object.values(pkg.exports)) {
  if (!/\.tsx?$/.test(file)) continue;
  for (const [name, at] of exportsOf(join(root, file))) if (/^[A-Z][a-z]/.test(name)) components.set(name, at);
}

// the registry: every entry({ id, page, title, shows }) in gallery/*.tsx
const entries = [];
const problems = [];
const pageSource = new Map();
for (const f of readdirSync(join(root, "gallery"))) {
  if (!/\.tsx?$/.test(f)) continue;
  const text = readFileSync(join(root, "gallery", f), "utf8");
  pageSource.set(f, text);
  for (const m of text.matchAll(/entry\(\{\s*id:\s*"([^"]+)",\s*page:\s*"([^"]+)",\s*title:\s*"([^"]*)",\s*shows:\s*\[([^\]]*)\]/g))
    entries.push({ id: m[1], page: m[2], title: m[3], file: `gallery/${f}`, shows: [...m[4].matchAll(/"([^"]+)"/g)].map((x) => x[1]) });
}
{
  const seen = new Set();
  for (const e of entries) {
    if (seen.has(e.id)) problems.push(`entry "${e.id}" is declared twice`);
    seen.add(e.id);
    for (const n of e.shows) {
      if (!components.has(n)) problems.push(`entry "${e.id}" shows ${n}, which the package does not export`);
      else if (!new RegExp(`<${n}[\\s/>]`).test(pageSource.get(e.file.replace("gallery/", "")) ?? ""))
        problems.push(`entry "${e.id}" shows ${n}, but ${e.file} never draws <${n}>`);
    }
  }
  // an entry must be drawn: its id is declared in a page that renders its registry page
  for (const e of entries) {
    const text = pageSource.get(e.file.replace("gallery/", "")) ?? "";
    if (!new RegExp(`<RegistryPage[^>]*page="${e.page.replace(/[:]/g, "\\$&")}"`).test(text))
      problems.push(`entry "${e.id}" is on page "${e.page}", which ${e.file} never renders (<RegistryPage page="${e.page}">)`);
  }
}
const used = new Set(entries.flatMap((e) => e.shows));

// Shown only inside another component: drawn (<Name …>) in the file of a component the gallery shows, followed to
// the end (GanttTaskBar inside Gantt, ApprovalCardView inside AgentCards). Approximate: it reads the whole file, so a
// part drawn by an unshown neighbour in the same file counts too.
const shown = new Set([...components.keys()].filter((n) => used.has(n)));
const inside = new Map(); // name → the component whose file draws it
for (let grew = true; grew; ) {
  grew = false;
  for (const n of [...shown, ...inside.keys()]) {
    const src = readFileSync(components.get(n), "utf8");
    for (const m of src.matchAll(/<([A-Z][\w$]*)[\s/>]/g)) {
      const k = m[1];
      if (components.has(k) && !shown.has(k) && !inside.has(k)) { inside.set(k, n); grew = true; }
    }
  }
}

const rel = (f) => relative(root, f);
const byFile = (names) => {
  const out = new Map();
  for (const n of [...names].sort((a, b) => components.get(a).localeCompare(components.get(b)) || a.localeCompare(b)))
    out.set(rel(components.get(n)), [...(out.get(rel(components.get(n))) ?? []), n]);
  return out;
};
const missing = [...components.keys()].filter((n) => !shown.has(n) && !inside.has(n));

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ components: components.size, names: [...components.keys()].sort(), entries: entries.length, problems, shown: shown.size,
    inside: [...inside].map(([name, by]) => ({ name, by, file: rel(components.get(name)) })),
    missing: missing.map((name) => ({ name, file: rel(components.get(name)) })) }, null, 2));
} else {
  console.log(`${components.size} components, ${entries.length} registry entries: ${shown.size} shown in the gallery, ${inside.size} only inside another, ` +
    `${missing.length} not shown at all.`);
  if (process.argv.includes("--all") && inside.size) {
    console.log(`\nOnly inside another component (${inside.size}):`);
    for (const [f, names] of byFile(inside.keys())) console.log(`  ${f}: ${names.map((n) => `${n} (in ${inside.get(n)})`).join(", ")}`);
  }
  if (missing.length) {
    console.log(`\nNot shown at all (${missing.length}):`);
    for (const [f, names] of byFile(missing)) console.log(`  ${f}: ${names.join(", ")}`);
  }
}
if (problems.length) {
  console.log(`\nProblems in the registry (${problems.length}):`);
  for (const p of problems) console.log(`  ${p}`);
}
process.exit(missing.length || problems.length ? 1 : 0);
