// Tests for ui-map-app (the app map compiler). Run: node --test scripts/
import { test } from "node:test";
import assert from "node:assert/strict";
import { compile, scan } from "./ui-map-app.mjs";

const one = (text) => compile("demo", [{ path: "src/x.tsx", text }]);

test("reads a plain literal, nested, with as const and trailing commas", () => {
  const { map, errors } = one(`
    import { defineHelp, defineTool } from "@chris/ui";
    export const tasksHelp = defineHelp({
      id: "tasks",
      kind: "view",
      title: 'Tasks',
      description: \`Every task, grouped by when it's due.\`,
      howTo: ["Right-click a task", "Pick Send to Claude",],
      actions: ["markTaskDone"],
    } as const);
    export const done = defineTool({ name: "markTaskDone", description: "Check a task off.", tier: "do", touches: [], api: "POST /api/personal/:id/done", surfaces: ["tasks"] });
  `);
  assert.deepEqual(errors, []);
  assert.equal(map.app, "demo");
  assert.equal(map.entries[0].id, "tasks");
  assert.deepEqual(map.entries[0].howTo, ["Right-click a task", "Pick Send to Claude"]);
  assert.equal(map.entries[0].source, "src/x.tsx:3");
  assert.equal(map.tools[0].tier, "do");
});

test("ignores calls in comments, strings, templates and regexes; and the definitions themselves", () => {
  const { calls } = scan(`
    // defineHelp({ id: "a" })
    /* defineTool({ name: "b" }) */
    const s = "defineHelp({ id: 'c' })";
    const t = \`text \${ "defineHelp(" } defineTool(\`;
    const r = /defineHelp\\(/g;
    const half = 4 / 2; obj.defineHelp({ id: "member" });
    export function defineHelp(entry) { return entry; }
    const real = defineHelp({ id: "real", kind: "view", title: "Real", description: "Found." });
  `);
  assert.deepEqual(calls.map((c) => c.value.id), ["real"]);
});

test("refuses anything that isn't a plain literal", () => {
  for (const bad of [
    `defineHelp({ id: name, kind: "view", title: "T", description: "D" })`,
    `defineHelp({ id: "a", kind: "view", title: \`T \${x}\`, description: "D" })`,
    `defineHelp({ ...base, id: "a" })`,
    `defineHelp({ id, kind: "view" })`,
    `defineHelp({ id: "a", title: t("x") })`,
    `defineHelp(entry)`,
  ]) {
    const { errors } = one(bad);
    assert.equal(errors.length > 0, true, bad);
    assert.match(errors[0], /src\/x\.tsx:1: defineHelp: /, bad);
  }
});

test("checks fields, formats, tiers and touches", () => {
  const { errors } = one(`
    defineHelp({ id: "Tasks", kind: "page", title: "", description: "D", colour: "red" });
    defineTool({ name: "mark-done", description: "D", tier: "go", touches: ["smell"] });
    defineTool({ name: "x", tier: "read" });
  `);
  const all = errors.join("\n");
  for (const want of [
    /id "Tasks" must be lowercase/, /kind "page" must be one of view, surface/, /`title` must be a non-empty string/,
    /unknown field `colour`/, /name "mark-done" must be camelCase/, /tier "go" must be one of read, show, do, apply, pay/,
    /touches "smell" must be one of/, /missing `description`/,
  ]) assert.match(all, want);
});

test("duplicates and references", () => {
  const { errors } = compile("demo", [
    { path: "src/a.tsx", text: `defineHelp({ id: "tasks", kind: "view", title: "T", description: "D", actions: ["nope"] });
      const el = <div data-help="tasks" />; const bad = <p data-help="missing" />;` },
    { path: "src/b.tsx", text: `defineHelp({ id: "tasks", kind: "view", title: "T2", description: "D" });
      defineHelp({ id: "tasks.menu", kind: "surface", title: "M", description: "D", parent: "gone" });
      defineTool({ name: "go", description: "D", tier: "read", surfaces: ["also-gone"] });` },
  ]);
  const all = errors.join("\n");
  assert.match(all, /src\/b\.tsx:1: defineHelp: id "tasks" is already declared at src\/a\.tsx:1/);
  assert.match(all, /action "nope" of "tasks" isn't a declared tool/);
  assert.match(all, /parent "gone" of "tasks.menu" isn't declared/);
  assert.match(all, /surface "also-gone" of "go" isn't declared/);
  assert.match(all, /src\/a\.tsx:2: data-help "missing" isn't declared/);
  assert.doesNotMatch(all, /data-help "tasks"/);
});

test("a control's tool must be declared, and a tool declared as a control must have one (tier decides)", () => {
  const { errors } = compile("demo", [
    { path: "src/h.ts", text: `defineTool({ name: "setDoNotDisturb", description: "D", tier: "do", control: true });
      defineTool({ name: "setTheme", description: "D", tier: "do", control: true });
      defineTool({ name: "apiOnly", description: "D", tier: "read" });` },
    { path: "src/p.tsx", text: `let tool="notJsx"; const a = <Switch label="DND" tool="setDoNotDisturb" />;
      const b = <Button tool="deleteEverything">X</Button>; const tool="notJsx";` },
  ]);
  const all = errors.join("\n");
  assert.match(all, /src\/p\.tsx:2: tool "deleteEverything" on a control isn't a declared tool/);
  assert.match(all, /"setTheme" says control: true, but no control has tool="setTheme"/);
  assert.doesNotMatch(all, /setDoNotDisturb/);
  assert.doesNotMatch(all, /apiOnly|notJsx/);
});

test("the map is sorted and carries only declared fields", () => {
  const { map } = one(`
    defineHelp({ id: "b", kind: "view", title: "B", description: "D" });
    defineHelp({ id: "a", kind: "view", title: "A", description: "D" });
  `);
  assert.deepEqual(map.entries.map((e) => e.id), ["a", "b"]);
  assert.deepEqual(Object.keys(map.entries[0]).sort(), ["description", "id", "kind", "source", "title"]);
});
