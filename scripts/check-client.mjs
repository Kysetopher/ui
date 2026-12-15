#!/usr/bin/env node
// Next.js (React Server Components) renders a module on the server unless it starts with "use client". A library
// module that uses hooks, context or event handlers must therefore carry the directive, or a Next.js page that imports
// it fails ("useState only works in Client Components"). Vite apps ignore the directive, so it costs them nothing.
//
// This check fails on an interactive module without it, and on a "use client" module that also exports plain
// functions or values a server page might call (those turn into client references on the server: keep such helpers
// in a module of their own). `npm run check` runs it; `--list` prints the files that need the directive.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const src = join(root, "src");

// what a client module may export: components (PascalCase) and hooks, which only run in client code anyway; plus a
// few functions that only make sense in the browser (they open a dialog)
const ALLOWED_EXPORT = /^(use[A-Z]|[A-Z][a-z0-9]\w*$)/;
const BROWSER_ONLY = new Set(["confirm", "prompt"]);

const files = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(tsx?|jsx?)$/.test(n) && !/\.(test|d)\.tsx?$/.test(n) ? [p] : [];
  });

const strip = (code) =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, '""');

const INTERACTIVE = [
  [/\buse[A-Z]\w*\s*\(/, "calls a hook"],
  [/\bcreateContext\s*\(/, "creates a context"],
  [/\bon[A-Z][A-Za-z]*=\{/, "sets an event handler"],
];

export const isClient = (code) => /^\s*(\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*["']use client["']/.test(code);

export const scan = () =>
  files(src).map((f) => {
    const code = readFileSync(f, "utf8");
    const body = strip(code);
    const why = INTERACTIVE.filter(([re]) => re.test(body)).map(([, w]) => w);
    const exportsPlain = [...body.matchAll(/^export\s+(?:async\s+)?(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)]
      .map((m) => m[1])
      .filter((n) => !ALLOWED_EXPORT.test(n) && !BROWSER_ONLY.has(n));
    return { file: relative(root, f), client: isClient(code), why, exportsPlain };
  });

const main = () => {
  const all = scan();
  const missing = all.filter((r) => r.why.length && !r.client);
  const mixed = all.filter((r) => r.client && r.exportsPlain.length);
  if (process.argv.includes("--list")) {
    for (const r of missing) console.log(r.file);
    return;
  }
  for (const r of missing) console.error(`✗ ${r.file}: ${r.why.join(", ")}, but no "use client" at the top`);
  for (const r of mixed)
    console.error(`✗ ${r.file}: "use client" module also exports ${r.exportsPlain.join(", ")} (move to a plain module)`);
  if (missing.length || mixed.length) process.exit(1);
  console.log(`✓ client directives: ${all.filter((r) => r.client).length} client modules, ${all.length} in all`);
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
