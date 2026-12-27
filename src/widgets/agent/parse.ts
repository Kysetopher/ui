// Checks cards that arrive as JSON (from an agent service, a model, a socket) before they are drawn: a card that
// doesn't fit its kind is dropped, with the reason, never half-drawn. Long text is cut. Pure: tested in Node
// (parse.test.ts), safe on a server. Only type imports, so Node can run it as is.
import type { AgentCard, AgentCardKind } from "./types";

const MAX_TEXT = 64_000;
const MAX_ROWS = 500;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => typeof v === "string";
const optStr = (v: unknown) => v === undefined || typeof v === "string";
const strList = (v: unknown) => v === undefined || (Array.isArray(v) && v.every(str));
const oneOf = (v: unknown, ...xs: string[]) => typeof v === "string" && xs.includes(v);
const TONES = ["neutral", "good", "warn", "bad", "info"];
const optTone = (v: unknown) => v === undefined || oneOf(v, ...TONES);
const cell = (v: unknown) => v === null || ["string", "number", "boolean"].includes(typeof v);

const MAX_TASKS = 500;
/** "" when every task (and child, any depth) fits, else what is wrong; counts them in `n`. */
function checkTasks(v: unknown, n = { count: 0 }, depth = 0): string {
  if (!Array.isArray(v)) return "tasks";
  if (depth > 12) return "tasks (nested too deep)";
  for (const t of v) {
    if (++n.count > MAX_TASKS) return `tasks (more than ${MAX_TASKS})`;
    if (!isObj(t) || !str(t.id) || !t.id || !str(t.title)) return "task id/title";
    if ((t.done !== undefined && typeof t.done !== "boolean") || (t.working !== undefined && typeof t.working !== "boolean")) return `task ${t.id} done/working`;
    if (!optStr(t.status)) return `task ${t.id} status`;
    if (t.priority !== undefined && !(typeof t.priority === "number" && t.priority >= 0 && t.priority <= 1)) return `task ${t.id} priority`;
    for (const k of ["due", "assignee", "detail", "statusDetail"]) if (!(t[k] === undefined || t[k] === null || str(t[k]))) return `task ${t.id} ${k}`;
    if (t.due && Number.isNaN(Date.parse(t.due as string))) return `task ${t.id} due`;
    if (t.run !== undefined && t.run !== null) {
      const r = t.run;
      if (!isObj(r)) return `task ${t.id} run`;
      for (const k of ["model", "account", "surface", "since", "lastAt", "session"]) if (!(r[k] === undefined || r[k] === null || str(r[k]))) return `task ${t.id} run.${k}`;
      if (r.state !== undefined && !oneOf(r.state, "working", "waiting", "idle")) return `task ${t.id} run.state`;
      if (r.activity !== undefined && !(Array.isArray(r.activity) && r.activity.length <= 50 && r.activity.every((a) => isObj(a) && str(a.text) && (a.kind === undefined || oneOf(a.kind, "tool", "say", "command")) && (a.at === undefined || str(a.at)))))
        return `task ${t.id} run.activity`;
    }
    if (t.children !== undefined) {
      const bad = checkTasks(t.children, n, depth + 1);
      if (bad) return bad;
    }
  }
  return "";
}

/** "" when every event fits. */
function checkEvents(v: unknown, max = MAX_TASKS): string {
  if (!Array.isArray(v)) return "events";
  if (v.length > max) return `events (more than ${max})`;
  for (const e of v) {
    if (!isObj(e) || !str(e.id) || !e.id || !str(e.title) || !str(e.start)) return "event id/title/start";
    if (Number.isNaN(Date.parse(e.start as string))) return `event ${e.id} start`;
    if (e.end !== undefined && e.end !== null && (!str(e.end) || Number.isNaN(Date.parse(e.end as string)))) return `event ${e.id} end`;
    for (const k of ["location", "repeat", "detail"]) if (!(e[k] === undefined || e[k] === null || str(e[k]))) return `event ${e.id} ${k}`;
    if (e.reminders !== undefined && !(Array.isArray(e.reminders) && e.reminders.every((m) => typeof m === "number"))) return `event ${e.id} reminders`;
    if (e.kind !== undefined && !oneOf(e.kind, "event", "due", "task")) return `event ${e.id} kind`;
    for (const k of ["allDay", "removed", "done"]) if (e[k] !== undefined && typeof e[k] !== "boolean") return `event ${e.id} ${k}`;
  }
  return "";
}

/** "" when every list entry (any depth) fits; a card inside one is checked like any card. */
function checkEntries(v: unknown, n = { count: 0 }, depth = 0): string {
  if (!Array.isArray(v) || !v.length) return "items";
  if (depth > 12) return "items (nested too deep)";
  for (const e of v) {
    if (++n.count > MAX_TASKS) return `items (more than ${MAX_TASKS})`;
    if (!isObj(e)) return "item";
    if (!optStr(e.text) || !optStr(e.detail) || !optStr(e.command) || !optStr(e.aside)) return "item text/detail/command/aside";
    if (e.ordered !== undefined && typeof e.ordered !== "boolean") return "item ordered";
    if (e.text === undefined && e.command === undefined && e.card === undefined) return "item: text, command or card";
    if (e.card !== undefined) {
      const r = parseCard(e.card);
      if ("error" in r) return `item card (${r.error})`;
    }
    if (e.children !== undefined) {
      const bad = checkEntries(e.children, n, depth + 1);
      if (bad) return bad;
    }
  }
  return "";
}

/** Each kind's check: "" when it fits, else what is wrong. */
const CHECKS: Record<AgentCardKind, (c: Obj) => string> = {
  approval: (c) =>
    !str(c.tool) ? "tool" : !strList(c.args) ? "args" : !oneOf(c.tier, "read", "show", "do", "apply", "pay") ? "tier"
    : !oneOf(c.state, "waiting", "approved", "denied", "expired") ? "state" : !optStr(c.reason) || !optStr(c.plan) ? "reason/plan"
    : !strList(c.touches) ? "touches" : !optStr(c.by) || !optStr(c.answeredVia) ? "by/answeredVia"
    : c.expiresAt !== undefined && (!str(c.expiresAt) || Number.isNaN(Date.parse(c.expiresAt as string))) ? "expiresAt"
    : c.layout !== undefined && !(isObj(c.layout) && isLayout(c.layout.before) && isLayout(c.layout.after)) ? "layout" : "",
  result: (c) => (!str(c.tool) ? "tool" : !strList(c.args) ? "args" : typeof c.ok !== "boolean" ? "ok" : !str(c.output) ? "output" : ""),
  done: (c) => (!str(c.summary) ? "summary" : !optStr(c.auditId) ? "auditId" : !(c.undo === undefined || c.undo === null || str(c.undo)) ? "undo" : ""),
  action: (c) =>
    c.progress !== undefined && !(typeof c.progress === "number" && c.progress >= 0 && c.progress <= 1) ? "progress" : !optStr(c.detail) ? "detail" :
    !str(c.label) || !optStr(c.doneLabel) || !optStr(c.failedLabel) ? "label" : !oneOf(c.state, "running", "done", "failed") ? "state"
    : !str(c.tool) ? "tool" : !strList(c.args) || !optStr(c.output) ? "args/output"
    : !optStr(c.auditId) || !(c.undo === undefined || c.undo === null || str(c.undo)) ? "undo"
    : c.card !== undefined && (!isObj(c.card) || c.card.kind === "action" || "error" in parseCard(c.card)) ? "card" : "",
  files: (c) =>
    !optStr(c.query) || !optStr(c.searched) || !(c.total === undefined || bytes(c.total)) ? "query"
    : !Array.isArray(c.files) || (!c.files.length && c.query === undefined) || c.files.length > 500 || !c.files.every((f) => isObj(f) && str(f.path) && (f.path as string).startsWith("/")
      && (f.kind === undefined || oneOf(f.kind, "file", "folder")) && (f.size === undefined || bytes(f.size)) && optStr(f.from) && optStr(f.mtime)
      && (f.media === undefined || oneOf(f.media, "image", "video", "audio"))) ? "files" : "",
  service: (c) =>
    !str(c.name) || !(c.name as string).length ? "name" : !(c.scope === undefined || oneOf(c.scope, "user", "system")) ? "scope"
    : !oneOf(c.state, "running", "stopped", "failed", "starting", "stopping") ? "state" : !optStr(c.description) || !optStr(c.since) ? "description/since"
    : !(c.pid === undefined || (Number.isInteger(c.pid) && (c.pid as number) > 0)) ? "pid" : !(c.memory === undefined || bytes(c.memory)) ? "memory"
    : !(c.logs === undefined || (Array.isArray(c.logs) && c.logs.length <= 200 && c.logs.every((l) => isObj(l) && str(l.text) && optStr(l.at)
      && (l.level === undefined || oneOf(l.level, "error", "warn"))))) ? "logs"
    : c.canRestart !== undefined && typeof c.canRestart !== "boolean" ? "canRestart"
    : !(c.pressed === undefined || c.pressed === null || oneOf(c.pressed, "restart", "start")) ? "pressed" : "",
  checks: (c) =>
    !optStr(c.title) || !optStr(c.checkedAt) ? "title/checkedAt"
    : !Array.isArray(c.checks) || !c.checks.length || c.checks.length > 200 || !c.checks.every((k) => isObj(k) && str(k.label)
      && oneOf(k.state, "pass", "warn", "fail") && optStr(k.detail) && optStr(k.hint) && optStr(k.group)) ? "checks" : "",
  theme: (c) =>
    !Array.isArray(c.themes) || !c.themes.length || c.themes.length > 100 || !c.themes.every((t) => isObj(t) && str(t.name)
      && Array.isArray(t.colors) && t.colors.length <= 12 && t.colors.every((x) => typeof x === "string" && HEX.test(x))) ? "themes"
    : !optStr(c.current) || !optStr(c.before) ? "current/before" : "",
  media: (c) =>
    !oneOf(c.media, "image", "video") ? "media" : !(c.state === undefined || oneOf(c.state, "recording", "done")) ? "state"
    : !optStr(c.path) || (str(c.path) && !(c.path as string).startsWith("/")) ? "path"
    : !(c.thumb === undefined || (str(c.thumb) && /^data:image\/(png|jpeg|webp);base64,/.test(c.thumb as string) && (c.thumb as string).length < 400_000)) ? "thumb"
    : !["width", "height", "size", "seconds"].every((k) => c[k] === undefined || bytes(c[k])) ? "numbers" : !optStr(c.startedAt) || !optStr(c.of) ? "startedAt/of" : "",
  quote: (c) => (!str(c.text) ? "text" : !(c.source === undefined || oneOf(c.source, "screen", "window", "region", "image", "mic")) ? "source" : !optStr(c.from) ? "from" : ""),
  usage: (c) =>
    !Array.isArray(c.surfaces) || c.surfaces.length > 100 || !c.surfaces.every((u) => isObj(u) && str(u.surface) && str(u.kind) && typeof u.available === "boolean"
      && Array.isArray(u.windows) && u.windows.every((w) => isObj(w) && str(w.window) && (w.pct === undefined || w.pct === null || (typeof w.pct === "number" && w.pct >= 0))
        && optStr(w.resets) && optStr(w.unit))) ? "surfaces"
    : !(c.pick === undefined || (isObj(c.pick) && (c.pick.surface === null || str(c.pick.surface)) && str(c.pick.why))) ? "pick"
    : !(c.task === undefined || (isObj(c.task) && str(c.task.id))) ? "task" : "",
  videos: (c) =>
    !Array.isArray(c.videos) || c.videos.length > 500 || !c.videos.every((v) => isObj(v) && str(v.id) && str(v.title) && optStr(v.aspect) && optStr(v.song) && optStr(v.updated)
        && [v.width, v.height, v.fps, v.beats, v.tracks, v.clips, v.notes].every((n) => n === undefined || bytes(n))) ? "videos" : "",
  history: (c) =>
    !(c.changes === undefined || typeof c.changes === "boolean") ? "changes"
    : !Array.isArray(c.entries) || c.entries.length > 200 || !c.entries.every((e) => isObj(e) && str(e.id) && str(e.t) && str(e.by) && optStr(e.why) && str(e.tool)
        && typeof e.action === "string" && optStr(e.tier) && str(e.status) && [e.undo, e.undoneBy, e.undoes].every((v) => v === undefined || v === null || str(v))) ? "entries" : "",
  jobs: (c) =>
    !Array.isArray(c.jobs) || c.jobs.length > 300 || !optStr(c.title) || !optStr(c.cached) || (c.matched !== undefined && !bytes(c.matched))
      || (c.counts !== undefined && (!Array.isArray(c.counts) || !c.counts.every((n) => isObj(n) && str(n.label) && bytes(n.n))))
      || !c.jobs.every((j) => isObj(j) && str(j.id) && typeof j.title === "string" && typeof j.company === "string" && typeof j.status === "string"
        && (j.fit === undefined || (typeof j.fit === "number" && j.fit >= 0 && j.fit <= 100)) && optStr(j.salary) && optStr(j.nextAction) && optStr(j.url)
        && optStr(j.dateApplied) && optStr(j.dateFound) && optStr(j.applyBy) && (j.locations === undefined || (Array.isArray(j.locations) && j.locations.every(str)))) ? "jobs" : "",
  windows: (c) =>
    !Array.isArray(c.windows) || c.windows.length > 300 || !c.windows.every((w) => isObj(w) && str(w.address) && str(w.app) && typeof w.title === "string" && optStr(w.class)
        && optStr(w.workspace) && (w.tabs === undefined || bytes(w.tabs)) && (w.focused === undefined || typeof w.focused === "boolean")) ? "windows" : "",
  repos: (c) =>
    !Array.isArray(c.repos) || c.repos.length > 500 || !c.repos.every((r) => isObj(r) && str(r.id) && str(r.title) && optStr(r.path) && optStr(r.place) && optStr(r.upstream) && optStr(r.remote)
        && (r.branch === undefined || r.branch === null || str(r.branch)) && [r.ahead, r.behind, r.changed, r.week, r.size].every((n) => n === undefined || bytes(n))
        && (r.last === undefined || (isObj(r.last) && str(r.last.sha) && typeof r.last.subject === "string" && str(r.last.date)))) ? "repos" : "",
  sessions: (c) =>
    !optStr(c.at) ? "at"
    : !Array.isArray(c.sessions) || c.sessions.length > 200 || !c.sessions.every((s) => isObj(s) && str(s.id) && optStr(s.title) && optStr(s.task) && optStr(s.model) && optStr(s.account) && optStr(s.surface)
        && (s.state === undefined || oneOf(s.state, "working", "waiting", "idle")) && optStr(s.since) && optStr(s.lastAt) && (s.waiting === undefined || bytes(s.waiting))
        && (s.messageIds === undefined || (Array.isArray(s.messageIds) && s.messageIds.every(str)))) ? "sessions"
    : !(c.messages === undefined || (Array.isArray(c.messages) && c.messages.length <= 200 && c.messages.every((m) => isObj(m) && str(m.id) && str(m.text) && str(m.from) && str(m.to)
        && oneOf(m.state, "held", "queued", "delivered", "failed", "cancelled") && optStr(m.at) && optStr(m.note)))) ? "messages" : "",
  messages: (c) =>
    !Array.isArray(c.messages) || c.messages.length > 200 || !c.messages.every((m) => isObj(m) && str(m.id) && str(m.text) && str(m.from) && str(m.to)
        && oneOf(m.state, "held", "queued", "delivered", "failed", "cancelled") && optStr(m.at) && optStr(m.note)) ? "messages" : "",
  handoff: (c) =>
    !isObj(c.task) || !str(c.task.id) ? "task" : !(c.surface === null || str(c.surface)) ? "surface"
    : !optStr(c.how) || !optStr(c.why) || !optStr(c.conversation) ? "how/why/conversation" : "",
  drives: (c) =>
    !optStr(c.focus) ? "focus"
    : !Array.isArray(c.drives) || c.drives.length > 64 || !c.drives.every((d) => isObj(d) && str(d.name) && str(d.path) && bytes(d.size) && optStr(d.model) && optStr(d.tran) && optStr(d.healthNote)
        && (d.health === undefined || oneOf(d.health, "good", "warn", "bad"))
        && Array.isArray(d.parts) && d.parts.length <= 128 && d.parts.every((p) => isObj(p) && str(p.name) && str(p.path) && bytes(p.size) && optStr(p.fstype) && optStr(p.label) && Array.isArray(p.mounts) && strList(p.mounts) && (p.used === undefined || bytes(p.used)))) ? "drives" : "",
  updates: (c) =>
    !optStr(c.checkedAt) ? "checkedAt" : c.upgrade != null && !oneOf(c.upgrade, "offered", "started") ? "upgrade"
    : !Array.isArray(c.entries) || c.entries.length > 100 || !c.entries.every((x) => isObj(x) && str(x.group) && str(x.name) && str(x.installed) && str(x.available) && optStr(x.kind) && optStr(x.note)) ? "entries" : "",
  generations: (c) =>
    c.rollingBackTo != null && typeof c.rollingBackTo !== "number" ? "rollingBackTo"
    : !Array.isArray(c.generations) || !c.generations.length || c.generations.length > 500 || !c.generations.every((g) => isObj(g) && typeof g.number === "number" && str(g.date) && str(g.version)
        && (g.tasks === undefined || (Array.isArray(g.tasks) && g.tasks.every((t) => isObj(t) && str(t.id) && str(t.title))))) ? "generations" : "",
  sources: (c) =>
    !optStr(c.query) || !optStr(c.by) || !optStr(c.answer) ? "query/by/answer"
    : !Array.isArray(c.sources) || !c.sources.length || c.sources.length > 50 || !c.sources.every((x) => isObj(x) && str(x.title) && str(x.url) && /^https?:\/\//.test(x.url as string)) ? "sources" : "",
  browser: (c) =>
    !oneOf(c.state, "running", "done", "failed") ? "state" : !optStr(c.url) || !optStr(c.title) ? "url/title"
    : !Array.isArray(c.steps) || c.steps.length > 200 || !c.steps.every((x) => isObj(x) && str(x.id) && str(x.tool) && str(x.text) && typeof x.ok === "boolean" && optStr(x.detail) && optStr(x.url)) ? "steps" : "",
  event: (c) => (!optStr(c.title) || !optStr(c.app) ? "title/app" : !Array.isArray(c.events) || !c.events.length ? "events" : checkEvents(c.events)),
  agenda: (c) =>
    !optStr(c.title) || !optStr(c.app) ? "title/app" : !str(c.from) || !/^\d{4}-\d{2}-\d{2}$/.test(c.from as string) ? "from"
    : typeof c.days !== "number" || c.days < 1 || c.days > 62 ? "days" : checkEvents(c.entries),
  build: (c) =>
    !str(c.job) || !c.job ? "job" : !str(c.label) || !optStr(c.doneLabel) || !optStr(c.result) ? "label" : !oneOf(c.state, "queued", "running", "done", "failed") ? "state"
    : !Array.isArray(c.steps) || !c.steps.every((s) => isObj(s) && str(s.id) && str(s.title) && oneOf(s.status, "pending", "running", "done", "failed")) ? "steps"
    : c.progress !== undefined && c.progress !== null && !(typeof c.progress === "number" && c.progress >= 0 && c.progress <= 1) ? "progress"
    : !strList(c.restarted) || !strList(c.apps) ? "restarted/apps"
    : !(c.needs === undefined || c.needs === null || oneOf(c.needs, "log out", "restart")) ? "needs"
    : c.tasks !== undefined ? checkTasks(c.tasks) : "",
  table: (c) =>
    !Array.isArray(c.columns) || !c.columns.length || !c.columns.every((k) => isObj(k) && str(k.key) && str(k.label)) ? "columns"
    : !Array.isArray(c.rows) || !c.rows.every((r) => isObj(r) && Object.values(r).every(cell)) ? "rows" : "",
  status: (c) =>
    !str(c.title) ? "title" : !str(c.state) ? "state" : !optTone(c.tone) ? "tone"
    : c.facts !== undefined && !(Array.isArray(c.facts) && c.facts.every((f) => isObj(f) && str(f.label) && str(f.value) && optTone(f.tone))) ? "facts" : "",
  diff: (c) => (!str(c.path) ? "path" : !str(c.before) || !str(c.after) ? "before/after" : ""),
  question: (c) =>
    !str(c.question) ? "question"
    : c.choices !== undefined && !(Array.isArray(c.choices) && c.choices.every((k) => isObj(k) && str(k.id) && str(k.label))) ? "choices"
    : c.choices === undefined && !isObj(c.input) ? "choices or input" : "",
  progress: (c) =>
    !str(c.title) ? "title" : !oneOf(c.state, "running", "done", "failed", "cancelled") ? "state"
    : c.steps !== undefined && !(Array.isArray(c.steps) && c.steps.every((s) => isObj(s) && str(s.id) && str(s.title) && oneOf(s.status, "pending", "running", "done", "failed", "skipped"))) ? "steps"
    : (c.value !== undefined && typeof c.value !== "number") || (c.max !== undefined && typeof c.max !== "number") ? "value/max" : "",
  list: (c) => (!optStr(c.title) ? "title" : c.ordered !== undefined && typeof c.ordered !== "boolean" ? "ordered" : checkEntries(c.items)),
  tasks: (c) => (!optStr(c.title) || !optStr(c.app) ? "title/app" : !Array.isArray(c.tasks) || !c.tasks.length ? "tasks" : c.readOnly !== undefined && typeof c.readOnly !== "boolean" ? "readOnly" : checkTasks(c.tasks)),
  show: (c) => (!str(c.label) ? "label" : !str(c.app) || !str(c.target) ? "app/target" : ""),
  chart: (c) =>
    !str(c.title) ? "title" : !oneOf(c.chart, "line", "bar") ? "chart"
    : !Array.isArray(c.series) || !c.series.length || !c.series.every((s) => isObj(s) && str(s.id) && Array.isArray(s.data) && s.data.every((p) => isObj(p) && (str(p.x) || typeof p.x === "number") && typeof p.y === "number" && Number.isFinite(p.y))) ? "series" : "",
};

/** Long strings cut to MAX_TEXT (marked), rows to MAX_ROWS; everything else as sent. */
function trim<T>(v: T): T {
  if (typeof v === "string") return (v.length > MAX_TEXT ? v.slice(0, MAX_TEXT) + "\n… (cut)" : v) as T;
  if (Array.isArray(v)) return v.map(trim) as T;
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trim(x)])) as T;
  return v;
}

/** One card, or the reason it isn't one. */
const HEX = /^#[0-9a-fA-F]{6}$/;
const bytes = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isLayout = (v: unknown) => isObj(v) && bytes(v.size) && optStr(v.label) && Array.isArray(v.parts) && v.parts.length <= 128
  && v.parts.every((p) => isObj(p) && bytes(p.size) && optStr(p.name) && optStr(p.fs));

export function parseCard(v: unknown): { card: AgentCard } | { error: string } {
  if (!isObj(v)) return { error: "not an object" };
  if (!str(v.kind) || !Object.hasOwn(CHECKS, v.kind)) return { error: `unknown kind ${JSON.stringify(v.kind)}` };
  if (!str(v.id) || !v.id) return { error: `${v.kind}: no id` };
  const wrong = CHECKS[v.kind as AgentCardKind](v);
  if (wrong) return { error: `${v.kind} ${v.id}: bad ${wrong}` };
  const card = trim(v) as Obj;
  if (card.kind === "table" && Array.isArray(card.rows) && card.rows.length > MAX_ROWS) {
    card.total ??= card.rows.length;
    card.rows = card.rows.slice(0, MAX_ROWS);
  }
  return { card: card as AgentCard };
}

/** A list of cards: the ones that fit, and why the others were dropped. Duplicate ids keep the last. */
export function parseCards(v: unknown): { cards: AgentCard[]; dropped: string[] } {
  const list = Array.isArray(v) ? v : [v];
  const byId = new Map<string, AgentCard>();
  const dropped: string[] = [];
  for (const x of list) {
    const r = parseCard(x);
    if ("card" in r) {
      byId.delete(r.card.id);
      byId.set(r.card.id, r.card);
    } else dropped.push(r.error);
  }
  return { cards: [...byId.values()], dropped };
}
