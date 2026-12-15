#!/usr/bin/env node
// Renders every gallery page on the server (react-dom/server, no browser), the way Next.js renders a page before it
// reaches the browser. A component that touches window/document/localStorage while rendering, instead of in an
// effect or handler, throws here. Also loads every package entry on the server. `npm run check` runs it.
// A page that needs data only a browser can make exports `ssrProps` to render with (gallery/audio.tsx).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const vite = await createServer({
  configFile: join(root, "gallery/vite.config.ts"),
  root, // the gallery's config roots at gallery/; here paths start at the repo
  logLevel: "error",
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});

const failures = [];
const errors = [];
const origError = console.error;
console.error = (...args) => errors.push(args.map(String).join(" "));

try {
  // React itself as Node loads it (Vite leaves dependencies external on the server, so it is the same instance)
  const { renderToString } = await import("react-dom/server");
  const { createElement } = await import("react");

  for (const [entry, file] of Object.entries(pkg.exports)) {
    if (!/\.tsx?$/.test(file)) continue;
    try {
      await vite.ssrLoadModule("/" + file.replace(/^\.\//, ""));
    } catch (e) {
      failures.push(`entry ${entry}: ${String(e?.message ?? e).split("\n")[0]}`);
    }
  }

  const pages = readdirSync(join(root, "gallery")).filter((f) => f.endsWith(".tsx"));
  let rendered = 0;
  for (const page of pages) {
    try {
      const mod = await vite.ssrLoadModule(`/gallery/${page}`);
      if (!mod.GalleryPage) throw new Error("exports no GalleryPage");
      const html = renderToString(createElement(mod.GalleryPage, mod.ssrProps ?? {}));
      if (html.length < 100) throw new Error(`rendered almost nothing (${html.length} chars)`);
      // icons are drawn on the server too (Icon's ssr mode), not left as empty placeholders
      if (page === "main.tsx" && !html.includes("<svg")) throw new Error("no icon was drawn (<svg>) on the server");
      rendered++;
    } catch (e) {
      // the library line that did it, so the message says where to look
      const at = String(e?.stack ?? "").split("\n").find((l) => l.includes("/src/"))?.trim().replace(/^at /, "");
      failures.push(`gallery/${page}: ${String(e?.message ?? e).split("\n")[0]}${at ? ` (${at.replace(root + "/", "")})` : ""}`);
    }
  }

  // React's own warnings (and Vite's report of a failed module, already counted above)
  for (const e of new Set(errors)) if (!/\[vite\] \(ssr\) Error when evaluating/.test(e)) failures.push(`console.error: ${e.split("\n")[0]}`);
  console.error = origError;
  if (failures.length) {
    for (const f of failures) console.error(`✗ ${f}`);
    process.exitCode = 1;
  } else {
    console.log(`✓ server render: ${rendered} gallery pages, every package entry loads`);
  }
} finally {
  console.error = origError;
  await vite.close();
}
