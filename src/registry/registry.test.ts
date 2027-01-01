import { test } from "node:test";
import assert from "node:assert/strict";
import { registerControl, unregisterControl, snapshotControls, subscribeControls, actControl } from "./registry.ts";

// The store is module-level, so each test starts from an empty tree.
function reset(): void {
  for (const c of snapshotControls()) unregisterControl(c.id);
}

test("a registered control appears in the snapshot with its role, name and state", () => {
  reset();
  registerControl("a", { role: "switch", name: "Do not disturb", state: { checked: true }, helpId: "notifications", tool: "setDoNotDisturb", actions: ["toggle"] });
  assert.deepEqual(snapshotControls(), [
    { id: "a", role: "switch", name: "Do not disturb", state: { checked: true }, helpId: "notifications", tool: "setDoNotDisturb", actions: ["toggle"] },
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
  registerControl("a", { role: "list", name: "Themes", actions: ["pick"], state: { count: 3 }, tool: "setTheme" });
  const first = snapshotControls();
  first[0].name = "changed";
  first[0].actions?.push("delete");
  if (first[0].state) first[0].state.count = 99;
  assert.deepEqual(snapshotControls()[0], { id: "a", role: "list", name: "Themes", actions: ["pick"], state: { count: 3 }, tool: "setTheme" });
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

// ---- tier decides (task 6e70414e) and privacy (task ca73bb63) ----

test("a control that names no declared tool is listed as not actionable, without actions", () => {
  reset();
  registerControl("a", { role: "button", name: "Back", actions: ["press"] });
  assert.deepEqual(snapshotControls(), [{ id: "a", role: "button", name: "Back", actionable: false }]);
});

test("field values stay out unless asked for, and a never-read field's value never appears", () => {
  reset();
  registerControl("a", { role: "textbox", name: "Search", value: "bluetooth" });
  registerControl("b", { role: "textbox", name: "API key", value: "sk-secret", neverRead: true });
  assert.equal(JSON.stringify(snapshotControls()).includes("bluetooth"), false);
  const allowed = snapshotControls({ values: true });
  assert.equal(allowed[0].value, "bluetooth");
  assert.equal(allowed[1].value, undefined);
  assert.equal(allowed[1].neverRead, true);
  assert.equal(JSON.stringify(allowed).includes("sk-secret"), false);
});

test("acting presses only a declared, enabled control that offers the action", async () => {
  reset();
  const pressed: string[] = [];
  const press = (id: string) => {
    pressed.push(id);
    return true;
  };
  registerControl("undeclared", { role: "button", name: "Back", actions: ["press"] });
  registerControl("off", { role: "switch", name: "Wi-Fi", tool: "setWifiPower", actions: ["toggle"], state: { disabled: true } });
  registerControl("dnd", { role: "switch", name: "Do not disturb", tool: "setDoNotDisturb", actions: ["toggle"], state: { checked: false } });
  assert.match(String((await actControl("undeclared", "press", press, 0) as { error: string }).error), /not actionable/);
  assert.match(String((await actControl("off", "toggle", press, 0) as { error: string }).error), /disabled/);
  assert.match(String((await actControl("dnd", "press", press, 0) as { error: string }).error), /doesn't offer "press"/);
  assert.match(String((await actControl("gone", "press", press, 0) as { error: string }).error), /no control/);
  assert.deepEqual(pressed, []);
  const ok = await actControl("dnd", "toggle", press, 0);
  assert.deepEqual(pressed, ["dnd"]);
  assert.equal("ok" in ok && ok.control?.name, "Do not disturb");
});
