import { test } from "node:test";
import assert from "node:assert/strict";
import { labelOf } from "./label-of.ts";

test("a text label is its name: strings, numbers and lists of them", () => {
  assert.equal(labelOf("Save"), "Save");
  assert.equal(labelOf(3), "3");
  assert.equal(labelOf(["Do not ", "disturb "]), "Do not disturb");
});

test("markup gives no name rather than a guessed one", () => {
  assert.equal(labelOf(null), "");
  assert.equal(labelOf(undefined), "");
  assert.equal(labelOf({ type: "svg" } as unknown as string), "");
});
