// node --test src/widgets/agent/parse.test.ts (npm run test:agent): the card checks, in plain Node.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCard, parseCards } from "./parse.ts";
import { SAMPLE_CARDS } from "./samples.ts";

test("every sample card (the gallery's) passes", () => {
  for (const c of SAMPLE_CARDS) assert.ok("card" in parseCard(c), JSON.stringify(parseCard(c)));
});

test("a card that doesn't fit its kind is dropped with the reason", () => {
  const bad: [unknown, RegExp][] = [
    [null, /not an object/],
    [["approval"], /not an object/],
    [{ kind: "script", id: "x" }, /unknown kind/],
    [{ kind: "__proto__", id: "x" }, /unknown kind/],
    [{ kind: "approval", tool: "x", tier: "apply", state: "waiting" }, /no id/],
    [{ kind: "approval", id: "a", tool: "x", tier: "root", state: "waiting" }, /bad tier/],
    [{ kind: "approval", id: "a", tool: "x", tier: "apply", state: "waiting", args: "rm -rf" }, /bad args/],
    [{ kind: "approval", id: "a", tool: "x", tier: "apply", state: "waiting", expiresAt: "soon" }, /bad expiresAt/],
    [{ kind: "result", id: "r", tool: "x", ok: "yes", output: "" }, /bad ok/],
    [{ kind: "table", id: "t", columns: [], rows: [] }, /bad columns/],
    [{ kind: "table", id: "t", columns: [{ key: "a", label: "A" }], rows: [{ a: { nested: 1 } }] }, /bad rows/],
    [{ kind: "question", id: "q", question: "?" }, /choices or input/],
    [{ kind: "chart", id: "c", title: "t", chart: "line", series: [{ id: "s", data: [{ x: 1, y: NaN }] }] }, /bad series/],
    [{ kind: "status", id: "s", title: "t", state: "up", tone: "rainbow" }, /bad tone/],
  ];
  for (const [v, why] of bad) {
    const r = parseCard(v);
    assert.ok("error" in r, `accepted ${JSON.stringify(v)}`);
    assert.match((r as { error: string }).error, why);
  }
});

test("long text and long tables are cut, not refused", () => {
  const r = parseCard({ kind: "result", id: "r", tool: "x", ok: true, output: "a".repeat(70_000) });
  assert.ok("card" in r && r.card.kind === "result" && r.card.output.endsWith("… (cut)") && r.card.output.length < 65_000);
  const rows = Array.from({ length: 600 }, (_, i) => ({ n: i }));
  const t = parseCard({ kind: "table", id: "t", columns: [{ key: "n", label: "N" }], rows });
  assert.ok("card" in t && t.card.kind === "table" && t.card.rows.length === 500 && t.card.total === 600);
});

test("a list keeps what fits, says what it dropped, and a repeated id replaces the earlier card", () => {
  const { cards, dropped } = parseCards([
    { kind: "show", id: "s", label: "Open", app: "settings", target: "bluetooth" },
    { kind: "nope", id: "n" },
    { kind: "show", id: "s", label: "Open again", app: "settings", target: "wifi" },
  ]);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].kind === "show" && cards[0].label, "Open again");
  assert.equal(dropped.length, 1);
});

test("tasks: nested children are checked at every depth", () => {
  const ok = parseCard({ kind: "tasks", id: "t", tasks: [{ id: "a", title: "A", children: [{ id: "b", title: "B", priority: 0.5, due: "2026-12-20" }] }] });
  assert.ok("card" in ok);
  const deep = parseCard({ kind: "tasks", id: "t", tasks: [{ id: "a", title: "A", children: [{ id: "b", title: "B", priority: 2 }] }] });
  assert.ok("error" in deep && deep.error.includes("task b priority"));
  assert.ok("error" in parseCard({ kind: "tasks", id: "t", tasks: [] }));
  assert.ok("error" in parseCard({ kind: "tasks", id: "t", tasks: [{ id: "a", title: "A", due: "soon" }] }));
});

test("list: entries need text, a command or a card; a card inside is checked too", () => {
  assert.ok("card" in parseCard({ kind: "list", id: "l", items: [{ text: "a", children: [{ command: "ls" }] }] }));
  assert.ok("error" in parseCard({ kind: "list", id: "l", items: [{ detail: "only a detail" }] }));
  const bad = parseCard({ kind: "list", id: "l", items: [{ text: "a", card: { kind: "show", id: "s" } }] });
  assert.ok("error" in bad && bad.error.includes("item card"));
});

test("action: a state, a tool, and what it made is checked like any card (not another action)", () => {
  const task = { kind: "tasks", id: "t", tasks: [{ id: "a", title: "A" }] };
  assert.ok("card" in parseCard({ kind: "action", id: "x", label: "Creating a task", state: "running", tool: "planner", args: ["add", "A"] }));
  assert.ok("card" in parseCard({ kind: "action", id: "x", label: "Creating a task", state: "done", tool: "planner", card: task, auditId: "1", undo: null }));
  assert.ok("error" in parseCard({ kind: "action", id: "x", label: "L", state: "waiting", tool: "planner" }));
  assert.ok("error" in parseCard({ kind: "action", id: "x", label: "L", state: "done", tool: "planner", card: { kind: "tasks", id: "t", tasks: [] } }));
  assert.ok("error" in parseCard({ kind: "action", id: "x", label: "L", state: "done", tool: "p", card: { kind: "action", id: "y", label: "L", state: "done", tool: "p" } }));
});

test("build: a job, a state, steps in order; tasks checked like a tasks card's", () => {
  const steps = [{ id: "checking", title: "Checking", status: "done" }, { id: "building", title: "Building", status: "running" }];
  assert.ok("card" in parseCard({ kind: "build", id: "b", job: "j1", label: "Building", state: "running", steps, progress: 0.5 }));
  assert.ok("error" in parseCard({ kind: "build", id: "b", job: "j1", label: "Building", state: "running", steps, progress: 2 }));
  assert.ok("error" in parseCard({ kind: "build", id: "b", job: "", label: "Building", state: "done", steps }));
  assert.ok("error" in parseCard({ kind: "build", id: "b", job: "j", label: "Building", state: "done", steps, needs: "reboot" }));
  assert.ok("error" in parseCard({ kind: "build", id: "b", job: "j", label: "Building", state: "done", steps, tasks: [{ id: "t" }] }));
});

test("event and agenda: events need an id, a title and a start that parses", () => {
  const ev = { id: "e", title: "Dentist", start: "2026-12-25T10:00", end: "2026-12-25T10:45", reminders: [60] };
  assert.ok("card" in parseCard({ kind: "event", id: "c", events: [ev] }));
  assert.ok("error" in parseCard({ kind: "event", id: "c", events: [] }));
  assert.ok("error" in parseCard({ kind: "event", id: "c", events: [{ ...ev, start: "friday" }] }));
  assert.ok("card" in parseCard({ kind: "agenda", id: "a", from: "2026-12-19", days: 7, entries: [ev, { id: "t", title: "T", start: "2026-12-20", kind: "due" }] }));
  assert.ok("card" in parseCard({ kind: "agenda", id: "a", from: "2026-12-19", days: 1, entries: [] }));
  assert.ok("error" in parseCard({ kind: "agenda", id: "a", from: "today", days: 1, entries: [] }));
  assert.ok("error" in parseCard({ kind: "agenda", id: "a", from: "2026-12-19", days: 1, entries: [{ ...ev, kind: "meeting" }] }));
});

test("sources and browser: links must be web addresses, steps need text", () => {
  const src = { kind: "sources", id: "s", sources: [{ title: "A", url: "https://a.example" }] };
  assert.ok("card" in parseCard(src));
  assert.ok("error" in parseCard({ ...src, sources: [] }));
  assert.ok("error" in parseCard({ ...src, sources: [{ title: "A", url: "javascript:alert(1)" }] }));
  const br = { kind: "browser", id: "b", state: "running", steps: [{ id: "1", tool: "browser_open", text: "Opened A", ok: true }] };
  assert.ok("card" in parseCard(br));
  assert.ok("error" in parseCard({ ...br, state: "maybe" }));
  assert.ok("error" in parseCard({ ...br, steps: [{ id: "1", tool: "browser_open", ok: true }] }));
});

test("updates and generations", () => {
  const up = { kind: "updates", id: "u", upgrade: "offered", entries: [{ group: "OS", name: "NixOS", installed: "1", available: "2", kind: "release" }] };
  assert.ok("card" in parseCard(up));
  assert.ok("card" in parseCard({ ...up, entries: [] }));
  assert.ok("error" in parseCard({ ...up, upgrade: "now" }));
  const gen = { kind: "generations", id: "g", canRollBack: true, generations: [{ number: 3, date: "2026-12-19 17:01", version: "26.11.937", current: true, tasks: [{ id: "t", title: "T" }] }] };
  assert.ok("card" in parseCard(gen));
  assert.ok("error" in parseCard({ ...gen, generations: [] }));
  assert.ok("error" in parseCard({ ...gen, generations: [{ number: "3", date: "d", version: "v" }] }));
});

test("drives and a partition layout on an approval", () => {
  const d = { kind: "drives", id: "d", drives: [{ name: "sda", path: "/dev/sda", size: 100, parts: [{ name: "sda1", path: "/dev/sda1", size: 90, mounts: ["/mnt"], used: 10 }] }] };
  assert.ok("card" in parseCard(d));
  assert.ok("error" in parseCard({ ...d, drives: [{ ...d.drives[0], parts: [{ name: "sda1", path: "/dev/sda1", size: 90 }] }] }));
  assert.ok("error" in parseCard({ ...d, drives: [{ ...d.drives[0], size: -1 }] }));
  const ap = { kind: "approval", id: "a", tool: "sys-format", args: [], tier: "apply", state: "waiting",
    layout: { before: { size: 10, parts: [{ size: 10, fs: "ext4" }] }, after: { size: 10, parts: [{ size: 10, fs: "vfat", isNew: true }] } } };
  assert.ok("card" in parseCard(ap));
  assert.ok("error" in parseCard({ ...ap, layout: { before: { size: 10, parts: [] } } }));
});

test("files, and an action's progress", () => {
  const f = { kind: "files", id: "f", files: [{ path: "/home/x/a.txt", kind: "file", size: 3 }] };
  assert.ok("card" in parseCard(f));
  assert.ok("error" in parseCard({ ...f, files: [{ path: "a.txt" }] }));   // absolute paths only
  const run = { kind: "action", id: "a", label: "Copying", state: "running", tool: "fileop", progress: 0.4, detail: "1G of 2G" };
  assert.ok("card" in parseCard(run));
  assert.ok("error" in parseCard({ ...run, progress: 2 }));
});

test("a service, and health checks", () => {
  const s = { kind: "service", id: "s", name: "agent", scope: "user", state: "running", since: "2026-12-21T07:32:08-08:00", memory: 27000000, pid: 12,
    logs: [{ text: "Started", at: "2026-12-21T07:32:08-08:00" }, { text: "boom", level: "error" }], canRestart: true };
  assert.ok("card" in parseCard(s));
  assert.ok("error" in parseCard({ ...s, state: "active" }));           // the card's words, not systemd's
  assert.ok("error" in parseCard({ ...s, logs: [{ text: 3 }] }));
  assert.ok("error" in parseCard({ ...s, pressed: "stop" }));
  const k = { kind: "checks", id: "k", checks: [{ label: "Root disk space", detail: "15 GB free", state: "fail", hint: "sys-clean" }] };
  assert.ok("card" in parseCard(k));
  assert.ok("error" in parseCard({ ...k, checks: [] }));
  assert.ok("error" in parseCard({ ...k, checks: [{ label: "x", state: "ok" }] }));
});
