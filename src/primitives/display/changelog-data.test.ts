import { test } from "node:test";
import assert from "node:assert/strict";
import { changelogAgo, changelogLatest, changelogRef } from "./changelog-data.ts";

const NOW = Date.parse("2027-01-01T12:00:00Z");

test("the card shows the newest five, newest first", () => {
  const entries = Array.from({ length: 7 }, (_, i) => ({ subject: `c${i}`, date: `2026-12-2${i}T00:00:00Z` }));
  assert.deepEqual(changelogLatest({ entries }).map((e) => e.subject), ["c6", "c5", "c4", "c3", "c2"]);
  assert.equal(changelogLatest({ entries, show: 2 }).length, 2);
});

test("how long ago, short", () => {
  assert.equal(changelogAgo("2027-01-01T11:30:00Z", NOW), "just now");
  assert.equal(changelogAgo("2027-01-01T07:00:00Z", NOW), "5 h ago");
  assert.equal(changelogAgo("2026-12-31T10:00:00Z", NOW), "yesterday");
  assert.equal(changelogAgo("2026-12-29T12:00:00Z", NOW), "3 days ago");
});

test("the ref carries its data only when it has entries", () => {
  assert.deepEqual(changelogRef({ id: "hull-os", title: "Release notes" }), { kind: "changelog", id: "hull-os", title: "Release notes" });
  assert.equal(changelogRef({ id: "x", title: "t", entries: [] }).data !== undefined, true);
});
