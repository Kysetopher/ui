#!/usr/bin/env node
// Gallery coverage: every component the package exports (a PascalCase value from any entry in package.json
// "exports") must be drawn somewhere in gallery/ (as <Name …>). Prints the ones that aren't, grouped by the file they
// live in, and exits 1 when any are missing. `npm run gallery:check`; `--all` also lists the components shown only
// inside another; `--json` prints {components, shown, inside, missing}.
// TypeScript 7 has no JavaScript API, so exports are followed by reading the export statements (the library only
// uses `export { a, type B, c as D } from "…"`, `export * from "…"` and `export function|const|class X`).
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

const used = new Set();
for (const f of readdirSync(join(root, "gallery"))) {
  if (!/\.tsx?$/.test(f)) continue;
  for (const m of readFileSync(join(root, "gallery", f), "utf8").matchAll(/<([A-Z][\w$]*)[\s/>]/g)) used.add(m[1]);
}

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
  console.log(JSON.stringify({ components: components.size, shown: shown.size,
    inside: [...inside].map(([name, by]) => ({ name, by, file: rel(components.get(name)) })),
    missing: missing.map((name) => ({ name, file: rel(components.get(name)) })) }, null, 2));
} else {
  console.log(`${components.size} components: ${shown.size} shown in the gallery, ${inside.size} only inside another, ` +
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
process.exit(missing.length ? 1 : 0);
