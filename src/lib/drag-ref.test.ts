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

test("ids with colons and slashes; a full stop after one isn't part of it", () => {
  assert.equal(refText({ kind: "model", id: "qwen3:8b" }), "model:qwen3:8b");
  assert.deepEqual(parseRefs("use model:qwen3:8b. Then commit:system@15b3555, and model:hf.co/u/Name-GGUF:Q4"), [
    { kind: "model", id: "qwen3:8b" },
    { kind: "commit", id: "system@15b3555" },
    { kind: "model", id: "hf.co/u/Name-GGUF:Q4" },
  ]);
});

test("a file's path is its id", () => {
  assert.equal(refText({ kind: "file", id: "/home/alex/Pictures/a b.png" }), "file:%2Fhome%2Falex%2FPictures%2Fa%20b.png");
  assert.equal(refText({ kind: "file", id: "~/Pictures/shot.png", title: "shot.png" }), 'file:~/Pictures/shot.png "shot.png"');
  assert.deepEqual(parseRefs("see file:/home/alex/x.png."), [{ kind: "file", id: "/home/alex/x.png" }]);
});

test("a git checkout: repo:<folder name>, capitals and hyphens", () => {
  assert.deepEqual(parseRefs('see repo:Production-studio-harness "Production-studio-harness".'), [{ kind: "repo", id: "Production-studio-harness", title: "Production-studio-harness" }]);
});

test("a job search lead: job:<company>/<slug>", () => {
  assert.deepEqual(parseRefs('applied to job:dexian/neer-1019907-21674-qa-engineer "Dexian — QA Engineer".'), [{ kind: "job", id: "dexian/neer-1019907-21674-qa-engineer", title: "Dexian — QA Engineer" }]);
});

test("an open window: window:0x<address>", () => {
  assert.deepEqual(parseRefs('it is window:0x581ae2c65da0 "Chrome — auth - Google Sheets" on 1'), [{ kind: "window", id: "0x581ae2c65da0", title: "Chrome — auth - Google Sheets" }]);
});

test("a Studio project: video:<id> with hyphens", () => {
  assert.deepEqual(parseRefs('the cut is video:dream-thief-short "Dream Thief — Short" now'), [{ kind: "video", id: "dream-thief-short", title: "Dream Thief — Short" }]);
});
