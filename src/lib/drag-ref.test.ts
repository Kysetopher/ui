import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRefs, readDragRefs, refText, setDragRefs, REF_MIME } from "./drag-ref.ts";

test("text form round-trips", () => {
  const refs = [{ kind: "task", id: "5b54b2db", title: 'Say "hi"  now' }, { kind: "event", id: "a b/c" }];
  const text = refs.map(refText).join("\n");
  assert.equal(text, `task:5b54b2db "Say 'hi' now"\nevent:a%20b%2Fc`);
  assert.deepEqual(parseRefs(text), [{ kind: "task", id: "5b54b2db", title: "Say 'hi' now" }, { kind: "event", id: "a b/c" }]);
});

test("only known kinds, not urls", () => {
  assert.deepEqual(parseRefs("see https://x.com/task:1 and note:2 and task:ab12"), [{ kind: "task", id: "ab12" }]);
});

test("drag data: JSON first, text as fallback", () => {
  const store = new Map<string, string>();
  const dt = { setData: (k: string, v: string) => store.set(k, v), getData: (k: string) => store.get(k) ?? "", effectAllowed: "" } as unknown as DataTransfer;
  setDragRefs(dt, [{ kind: "task", id: "1", title: "T", data: { x: 1 } }]);
  assert.deepEqual(readDragRefs(dt), [{ kind: "task", id: "1", title: "T", data: { x: 1 } }]);
  store.delete(REF_MIME);
  assert.deepEqual(readDragRefs(dt), [{ kind: "task", id: "1", title: "T" }]);
});
