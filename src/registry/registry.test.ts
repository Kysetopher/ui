import { test } from "node:test";
import assert from "node:assert/strict";
import { registerControl, unregisterControl, snapshotControls, subscribeControls } from "./registry.ts";

// The store is module-level, so each test starts from an empty tree.
function reset(): void {
  for (const c of snapshotControls()) unregisterControl(c.id);
}

test("a registered control appears in the snapshot with its role, name and state", () => {
  reset();
  registerControl("a", { role: "switch", name: "Do not disturb", state: { checked: true }, helpId: "notifications" });
  assert.deepEqual(snapshotControls(), [
    { id: "a", role: "switch", name: "Do not disturb", state: { checked: true }, helpId: "notifications" },
  ]);
});

test("controls stay in mount order, and a replaced control keeps its place", () => {
  reset();
  registerControl("a", { role: "button", name: "First" });
  registerControl("b", { role: "button", name: "Second" });
  registerControl("a", { role: "button", name: "First, changed" });
  assert.deepEqual(
    snapshotControls().map((c) => [c.id, c.name]),
    [
      ["a", "First, changed"],
      ["b", "Second"],
    ],
  );
});

test("an unmounted control leaves the tree, and unknown ids are ignored", () => {
  reset();
  registerControl("a", { role: "button", name: "Only" });
  unregisterControl("a");
  unregisterControl("never-there");
  assert.deepEqual(snapshotControls(), []);
});

test("a snapshot is a copy: changing it does not change the tree", () => {
  reset();
  registerControl("a", { role: "list", name: "Themes", actions: ["pick"], state: { count: 3 } });
  const first = snapshotControls();
  first[0].name = "changed";
  first[0].actions?.push("delete");
  if (first[0].state) first[0].state.count = 99;
  assert.deepEqual(snapshotControls()[0], { id: "a", role: "list", name: "Themes", actions: ["pick"], state: { count: 3 } });
});

test("subscribers hear about every change, and stop after they unsubscribe", () => {
  reset();
  let heard = 0;
  const stop = subscribeControls(() => heard++);
  registerControl("a", { role: "button", name: "A" });
  unregisterControl("a");
  assert.equal(heard, 2);
  stop();
  registerControl("b", { role: "button", name: "B" });
  assert.equal(heard, 2);
});
