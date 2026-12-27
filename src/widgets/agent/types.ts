// The agent card protocol: what an agent attaches to a reply, as plain JSON. Every card has a `kind` and an `id`;
// <AgentCards> draws them and reports what the user pressed through one `onAction`. Most cards come straight from the
// agent's tools (agentd's answers), not from the model's words: a figure on a card should be data, never a guess.
// Plain module (types + data): safe on a server and in Node (parse.ts is tested there).
import type { SessionData } from "../../primitives/display/session-data";
import type { VideoData } from "../../primitives/display/video-data";
import type { RepoData } from "../../primitives/display/repo-data";
import type { JobData } from "../../primitives/display/job-data";
import type { WindowData } from "../../primitives/display/window-data";
import type { TaskRun } from "../../primitives/display/task-data";
import type { TaskStatus } from "../../primitives/display/task-status";

/** agentd's risk tiers (docs/system-map.md): read/show run, do runs and is logged, apply/pay wait for the owner. */
export type AgentTier = "read" | "show" | "do" | "apply" | "pay";
export type AgentTone = "neutral" | "good" | "warn" | "bad" | "info";

/** An action waiting for the owner: the plan, the tier, what it touches, Approve/Deny and the time left. */
export type ApprovalCard = {
  kind: "approval";
  id: string;
  /** The tool and its arguments, as agentd will run it. */
  tool: string;
  args?: string[];
  tier: AgentTier;
  /** Why the agent wants it, in its words. */
  reason?: string;
  /** The tool's dry-run plan (what will happen), shown as is. */
  plan?: string;
  /** For a partition or format plan: the disk as it is and as it will be, drawn as two partition bars. */
  layout?: { before: PartitionLayout; after: PartitionLayout };
  /** What it touches ("disks", "network", "money"). */
  touches?: string[];
  /** Who asked ("local agent", "claude"). */
  by?: string;
  /** ISO time it is denied by if nobody answers. */
  expiresAt?: string;
  state: "waiting" | "approved" | "denied" | "expired";
  /** Where the answer came from ("here", "notification", "terminal"). */
  answeredVia?: string;
};

/** What a tool returned. */
export type ResultCard = {
  kind: "result";
  id: string;
  tool: string;
  args?: string[];
  ok: boolean;
  exit?: number;
  output: string;
  /** Output that stays on this machine (never sent to a cloud model). */
  localOnly?: boolean;
  ms?: number;
};

/** A change that was made, with Undo when it can be undone. */
export type DoneCard = {
  kind: "done";
  id: string;
  summary: string;
  tool?: string;
  /** agentd's audit id: what Undo undoes. */
  auditId?: string;
  /** The command Undo runs (from the tool's declaration); null = it can't be undone. */
  undo?: string | null;
  undone?: boolean;
};

export type TableCell = string | number | boolean | null;
/** Rows from a read: drives, services, files, search results. */
export type TableCard = {
  kind: "table";
  id: string;
  title?: string;
  columns: { key: string; label: string; align?: "left" | "right"; mono?: boolean }[];
  rows: Record<string, TableCell>[];
  /** The real count when `rows` is cut short. */
  total?: number;
};

/** One thing's state: a drive, a service, a build. */
export type StatusCard = {
  kind: "status";
  id: string;
  title: string;
  subtitle?: string;
  /** Its state in a word ("active", "failed", "mounted"). */
  state: string;
  tone?: AgentTone;
  facts?: { label: string; value: string; tone?: AgentTone }[];
};

/** Before and after: a setting, a config line, a file. */
export type DiffCard = {
  kind: "diff";
  id: string;
  path: string;
  before: string;
  after: string;
};

/** The agent needs the owner to pick or say something. */
export type QuestionCard = {
  kind: "question";
  id: string;
  question: string;
  choices?: { id: string; label: string; detail?: string }[];
  /** Also (or only) a free answer. */
  input?: { placeholder?: string };
  /** The answer, once given. */
  answer?: string;
};

export type ProgressStep = { id: string; title: string; status: "pending" | "running" | "done" | "failed" | "skipped"; detail?: string };
/** Something long running: a build, a format, a download. */
export type ProgressCard = {
  kind: "progress";
  id: string;
  title: string;
  state: "running" | "done" | "failed" | "cancelled";
  /** A line under it (the current step, the error). */
  detail?: string;
  steps?: ProgressStep[];
  /** A measured amount (bytes, items) when there is one. */
  value?: number;
  max?: number;
  cancellable?: boolean;
};

/** Open the right app at the right place. */
export type ShowMeCard = {
  kind: "show";
  id: string;
  label: string;
  description?: string;
  /** The app ("settings", "browse", "planner") and where in it (a page, a path, a task id). */
  app: string;
  target: string;
};

/** Numbers over time (line) or across categories (bar). */
export type ChartCard = {
  kind: "chart";
  id: string;
  title: string;
  chart: "line" | "bar";
  yLabel?: string;
  /** line: x is an ISO date or a number. bar: x is the category. */
  series: { id: string; label?: string; data: { x: string | number; y: number }[] }[];
};

/** A task as an agent sends it (the planner's fields; see TaskItemData in @chris/ui). */
export type AgentTask = {
  id: string;
  title: string;
  done?: boolean;
  /** The planner's status ("in progress", "user check", "build failed"…); default from `done`. */
  status?: TaskStatus;
  statusDetail?: string | null;
  working?: boolean;
  /** 0 (none) … 1 (urgent). */
  priority?: number;
  /** "YYYY-MM-DD" or an ISO date-time. */
  due?: string | null;
  assignee?: string | null;
  detail?: string | null;
  /** The agent on it now (model, account, its latest steps): a live panel under the title. */
  run?: TaskRun | null;
  children?: AgentTask[];
};

/** Tasks the owner can check off right in the reply: one on its own, or a hierarchy. */
export type TasksCard = {
  kind: "tasks";
  id: string;
  /** A line over them ("Plan for the backup", "Due this week"); none for a lone task. */
  title?: string;
  tasks: AgentTask[];
  /** Where the title opens them (default "planner"; the target is the task id). */
  app?: string;
  /** Shown, not checkable (a summary of what was done). */
  readOnly?: boolean;
};

/** One item of a list card: a line of text (with `code` and **bold**), a command to copy, or a whole card; any of
 * them, and items under it. */
export type ListEntry = {
  text?: string;
  /** A quieter line under it. */
  detail?: string;
  /** A shell command, shown in mono with a copy button. */
  command?: string;
  /** Any agent card, drawn inside the item (a status, a show-me link, a result). */
  card?: AgentCard;
  /** Quiet bits on the right ("2.1 GB", "3 min"). */
  aside?: string;
  children?: ListEntry[];
  /** Number the children (default: the list's own). */
  ordered?: boolean;
};

/** Information as a list, bulleted or numbered, flat or a hierarchy, drawn like the task tree. */
export type ListCard = {
  kind: "list";
  id: string;
  title?: string;
  ordered?: boolean;
  items: ListEntry[];
};

/** A common action (create a task, update one) shown as what it does, not as a command: it starts as a running
 * command line, and once done the command folds away and what it made or changed takes its place (`card`, e.g. the
 * new task), with Undo. The command and its output stay one click away. The agent sends it again, same id, as the
 * state moves on. */
export type ActionCard = {
  kind: "action";
  id: string;
  /** What it does, while running ("Creating a task"). */
  label: string;
  /** What it did, once done ("Created a task"); default: the label. */
  doneLabel?: string;
  /** What failed says ("Couldn't create the task"); default: the label + "failed". */
  failedLabel?: string;
  state: "running" | "done" | "failed";
  tool: string;
  args?: string[];
  output?: string;
  exit?: number;
  ms?: number;
  /** While running, how far it is (0–1), and in words ("1.2G of 3.4G · big.iso"): a bar under the command. */
  progress?: number;
  detail?: string;
  /** What it made or changed, shown in the command's place once done (a tasks card, a status…). */
  card?: AgentCard;
  /** agentd's audit id: what Undo undoes. */
  auditId?: string;
  /** The command Undo runs; null = it can't be undone. */
  undo?: string | null;
  undone?: boolean;
};

/** One step of a system build, in the order the build service runs them. */
export type BuildStep = { id: string; title: string; status: "pending" | "running" | "done" | "failed" };
/** A system build, upgrade, rollback or clean-up (the build service's job), live: queued, then its steps with a bar
 * while Nix builds, then what came of it (the generation it switched to, what was restarted, what still needs the
 * owner) with Restart apps and Roll back. The agent, or the window asking the agent, sends it again as the job moves. */
export type BuildCard = {
  kind: "build";
  id: string;
  /** The build service's job id. */
  job: string;
  /** What it does, while it runs ("Building the system", "Upgrading NixOS"). */
  label: string;
  state: "queued" | "running" | "done" | "failed";
  /** Place in the queue while queued (1 = next). */
  position?: number;
  steps: BuildStep[];
  /** The current step's detail ("12/17 built"). */
  detail?: string | null;
  /** How far the current step is, 0…1, when known (Nix's own counts). */
  progress?: number | null;
  /** What came of it, in a line ("Switched to generation 391", "Rolled back to generation 383"). */
  doneLabel?: string;
  /** The service's whole result text (the error, when it failed). */
  result?: string;
  before?: number;
  generation?: number;
  rolledBack?: boolean;
  /** Services and parts restarted by the build. */
  restarted?: string[];
  /** Open apps that run old code until restarted (the bar's "System updated" click). */
  apps?: string[];
  appsRestarted?: boolean;
  /** The desktop needs a log out (Hyprland or a plugin changed) or a restart (kernel) to finish. */
  needs?: "log out" | "restart" | null;
  /** The planner tasks this build was for. */
  tasks?: AgentTask[];
  /** ISO times. */
  startedAt?: string;
  finishedAt?: string;
  /** Offer Roll back (to `before`). */
  canRollBack?: boolean;
};

/** A calendar event as a card shows it (EventItem): a time and a place, no checkbox. */
export type AgentEvent = {
  id: string;
  title: string;
  /** "YYYY-MM-DD" (all day), "YYYY-MM-DDTHH:mm" (local) or ISO 8601. */
  start: string;
  /** All day: the last day (inclusive); timed: the end. */
  end?: string | null;
  allDay?: boolean;
  location?: string | null;
  /** How it repeats, in words ("every week on mon, wed"). */
  repeat?: string | null;
  /** Minutes before the start. */
  reminders?: number[];
  detail?: string | null;
  removed?: boolean;
  /** In an agenda: an event (default), a task's deadline, or a scheduled task (checkable). */
  kind?: "event" | "due" | "task";
  done?: boolean;
};

/** One or a few calendar events (what was added or changed): a date tile, title, time, place, repeat, reminder. */
export type EventCard = {
  kind: "event";
  id: string;
  title?: string;
  events: AgentEvent[];
  /** Where the title opens them (default "planner"; the target is the event id). */
  app?: string;
};

/** What's on over some days: each day's events by time, with task deadlines (checkable) among them. */
export type AgendaCard = {
  kind: "agenda";
  id: string;
  title?: string;
  /** The first day, "YYYY-MM-DD". */
  from: string;
  /** How many days it covers (1 = one day). */
  days: number;
  entries: AgentEvent[];
  app?: string;
};

/** A file or folder an action touched: where it is now (or was, when it went to the trash). */
export type FileChip = {
  path: string;
  kind?: "file" | "folder";
  /** Bytes (a folder: all it holds). */
  size?: number;
  /** In the trash now (Open and Show in folder don't apply). */
  trashed?: boolean;
  /** Where it came from (a copy's source, a move's or rename's old path). */
  from?: string;
  /** ISO: when it last changed (a search shows how long ago). */
  mtime?: string;
  /** It is a picture, video or sound (by its extension). */
  media?: "image" | "video" | "audio";
};

/** Files as chips: icon, name, folder, size, Open and Show in folder (a trashed one struck through). A search's result
 *  (the files command) also says what was looked for and how many matched: `query`, `total`, `searched` (the kind). */
export type FilesCard = { kind: "files"; id: string; files: FileChip[]; query?: string; total?: number; searched?: string };

/** A disk's partitions as a bar: each one's share of the disk, its name and filesystem. */
export type PartitionLayout = {
  /** The disk (or image) it is, e.g. "/dev/sdb · 2.0T". */
  label?: string;
  size: number;
  parts: { name?: string; size: number; fs?: string; erased?: boolean; isNew?: boolean }[];
};

/** A partition of a drive. Sizes in bytes. */
export type DrivePart = {
  name: string;
  path: string;
  size: number;
  fstype?: string;
  label?: string;
  mounts: string[];
  /** Bytes in use, when it's mounted. */
  used?: number;
};

/** A drive: its partitions, whether it's the system disk (never changed), removable, and its health. */
export type Drive = {
  name: string;
  path: string;
  size: number;
  model?: string;
  /** How it's attached: nvme, sata, usb… */
  tran?: string;
  removable?: boolean;
  system?: boolean;
  health?: "good" | "warn" | "bad";
  /** Health in a few words ("41 °C · 10% worn · 1.1 years on"). */
  healthNote?: string;
  parts: DrivePart[];
};

/** The drives: each with a partition bar, then a line per partition (label, filesystem, size, how full, where it's
 *  mounted: that opens in Files). The system disk is marked off limits. */
export type DrivesCard = {
  kind: "drives";
  id: string;
  drives: Drive[];
  /** A partition to mark (the one just mounted or unmounted). */
  focus?: string;
};

/** One thing newer than what runs (system-updates): the OS channel, an app's library pin, Hyprland… */
export type UpdateEntry = {
  group: string;
  name: string;
  installed: string;
  available: string;
  /** "release" (the OS channel), "commits", "upstream"… */
  kind?: string;
  note?: string;
};

/** What's newer than what this machine runs. The OS release leads, with Upgrade (answer `upgrade`: it asks for the
 *  owner's OK, then a build card follows it); the rest are grouped lines. */
export type UpdatesCard = {
  kind: "updates";
  id: string;
  checkedAt?: string;
  entries: UpdateEntry[];
  /** offered: Upgrade can be pressed; started: an upgrade was asked for from this card. */
  upgrade?: "offered" | "started" | null;
};

/** A kept system version (a NixOS generation). */
export type Generation = {
  number: number;
  date: string;
  /** The NixOS version it runs ("26.11.937.dd3cfcafd316"). */
  version: string;
  current?: boolean;
  booted?: boolean;
  /** The planner tasks it was built for. */
  tasks?: { id: string; title: string }[];
};

/** The kept system versions, newest first: each with its date, the tasks it was built for and Roll back
 *  (answer `rollback:N`: it asks for the owner's OK, then a build card follows it). */
export type GenerationsCard = {
  kind: "generations";
  id: string;
  generations: Generation[];
  canRollBack?: boolean;
  /** The generation a rollback was asked for from this card. */
  rollingBackTo?: number | null;
};

/** A page a web search answered from. */
export type SourceLink = { title: string; url: string };

/** What a web search answered from: numbered chips (site, title on hover) that open the page; the search's own
 *  answer folded under them (the model's reply says what matters). */
export type SourcesCard = {
  kind: "sources";
  id: string;
  query?: string;
  /** Which model searched ("gemini:gemini-3.8-flash"). */
  by?: string;
  sources: SourceLink[];
  /** The search's answer as it came (shown folded). */
  answer?: string;
};

/** One step of a browser task, in words ("Opened Claude Help Center", "Read 12 form fields"). */
export type BrowserStep = {
  id: string;
  /** The browser tool (browser_open, browser_fields…). */
  tool: string;
  text: string;
  detail?: string;
  /** The page it was on, when known. */
  url?: string;
  ok: boolean;
  running?: boolean;
};

/** A browser task as one trail: a line saying where it is (Browsing / Browsed the site), its steps one per line under
 *  it while it runs, folded once it's done. Replaces a result card of JSON per browser call. */
export type BrowserCard = {
  kind: "browser";
  id: string;
  state: "running" | "done" | "failed";
  steps: BrowserStep[];
  /** The page it ended on. */
  url?: string;
  title?: string;
};

/** A line of a service's log. */
export type ServiceLog = { at?: string; text: string; level?: "error" | "warn" };

/** A background service (systemd): its state in a word, since when, what it is, its last log lines, and Restart (Start
 *  when it isn't running): answer `restart` / `start`, which the agent runs through agentd. */
export type ServiceCard = {
  kind: "service";
  id: string;
  /** The unit's name without .service ("agent", "ollama"). */
  name: string;
  /** Yours (systemctl --user) or the system's. */
  scope?: "user" | "system";
  description?: string;
  state: "running" | "stopped" | "failed" | "starting" | "stopping";
  /** When it entered that state. */
  since?: string;
  pid?: number;
  /** Bytes of memory in use. */
  memory?: number;
  logs?: ServiceLog[];
  /** Restart / Start can be pressed (never for the agent's own gateway and the build service). */
  canRestart?: boolean;
  /** The owner pressed one: what for, until the card is replaced. */
  pressed?: "restart" | "start" | null;
};

/** One health check: a line saying what was checked and how it is. */
export type HealthCheck = {
  label: string;
  state: "pass" | "warn" | "fail";
  /** The finding in a few words ("15 GB free (14%)"). */
  detail?: string;
  /** What to do or look at ("systemctl status ollama"). */
  hint?: string;
  /** A heading the check sits under ("System", "Desktop"). */
  group?: string;
};

/** A health check run (system-check, sysbuild check): one line each, pass / warn / fail; problems unfolded with what
 *  to do, the passes folded under a count when there are problems. */
export type ChecksCard = {
  kind: "checks";
  id: string;
  title?: string;
  checks: HealthCheck[];
  checkedAt?: string;
};

/** A theme as swatches: its name and a few of its colours (background, surface, text, accent, then good / warn / bad /
 *  info), taken from the theme's own file. Data, not styling: the card shows each theme in its own colours. */
export type ThemeSwatch = { name: string; colors: string[]; dark?: boolean };

/** Themes. A change (inside an action card, with Undo): `before` → `current`, as two swatches. A list: every theme
 *  as a swatch to pick (answer `theme:NAME`, which the agent applies through agentd), the current one marked. */
export type ThemeCard = {
  kind: "theme";
  id: string;
  themes: ThemeSwatch[];
  current?: string;
  /** The theme before a change. */
  before?: string;
  /** The swatches can be pressed (a list the owner can pick from). */
  canPick?: boolean;
  /** A theme the owner pressed, until the card is replaced. */
  picking?: string | null;
};

/** A screenshot or a screen recording: its thumbnail (a small data: URL the agent made), size and length, Copy / Open
 *  / Show in folder. While recording: a timer from `startedAt` and Stop (answer `stop`). */
export type MediaCard = {
  kind: "media";
  id: string;
  media: "image" | "video";
  state?: "recording" | "done";
  path?: string;
  /** A data:image/… URL, a few hundred pixels wide. */
  thumb?: string;
  width?: number;
  height?: number;
  /** Bytes. */
  size?: number;
  /** A video's length. */
  seconds?: number;
  startedAt?: string;
  /** What was captured ("the whole screen", "the focused window", "a region"). */
  of?: string;
  canStop?: boolean;
  stopping?: boolean;
};

/** Text read off the screen (OCR) or heard (voice input), quoted as it came, with Copy. */
export type QuoteCard = {
  kind: "quote";
  id: string;
  text: string;
  source?: "screen" | "window" | "region" | "image" | "mic";
  /** An image it was read from. */
  from?: string;
};

/** One allowance window of a model or account: how much is used (a ring) and when it resets. */
export type UsageWindow = {
  window: string;
  /** 0–100, when known. */
  pct?: number | null;
  used?: number;
  total?: number;
  unit?: string;
  resets?: string;
  /** The reset time is a guess (marked ~). */
  estimated?: boolean;
};

/** A model or account work can go to: its windows, whether it can take work now (else when). */
export type UsageSurface = {
  surface: string;
  kind: string;
  account?: string | null;
  available: boolean;
  until?: string | null;
  stale?: boolean;
  note?: string;
  windows: UsageWindow[];
};

/** What every model and account has left (usage now): a ring per window, grouped by kind. With `pick`: which one a
 *  task should go to and why, the others folded with why not. */
export type UsageCard = {
  kind: "usage";
  id: string;
  surfaces: UsageSurface[];
  at?: string;
  pick?: { surface: string | null; why: string; considered?: { surface: string; fit: boolean; why: string }[]; tokens?: number };
  task?: { id: string; title?: string };
};

/** A task handed to a model or account (handoff): the task (opens in the planner), where it went and how, and the
 *  conversation it became when the agent took it (opens in the Assistant). */
export type HandoffCard = {
  kind: "handoff";
  id: string;
  task: { id: string; title?: string };
  /** The surface ("claude:cli:main", "gemini:gemini-3.8-flash"); null: none had room. */
  surface: string | null;
  /** How it was delivered: thread (typed into a Claude thread), desktop (a notification for that app), agent (a
   *  conversation or coding job here), none. */
  how?: string;
  why?: string;
  conversation?: string;
  tokens?: number;
  /** A dry run: where it would go. */
  wouldGo?: boolean;
};

/** The conversations agents are having now (the sessions command): one row each, with its state, model and account, the
 *  task it is on; each row is a session ref (hover for its latest steps, click to open it). */
export type SessionsCard = {
  kind: "sessions";
  id: string;
  sessions: SessionData[];
  /** The waiting messages the rows name (`messageIds`), once: a row's "N waiting" opens its own, with Cancel. */
  messages?: MessagesCard["messages"];
  /** ISO: when it was read. */
  at?: string;
};

/** The messages waiting (the message command's inbox): a row each, a message ref with where it goes and why it waits;
 *  Cancel on a waiting one asks for the owner's OK. `cancelled` is a row the owner just cancelled. */
export type MessagesCard = {
  kind: "messages";
  id: string;
  messages: {
    id: string;
    text: string;
    from: string;
    /** `task:ID`, `session:ID` or `thread:ACCOUNT`. */
    to: string;
    state: "held" | "queued" | "delivered" | "failed" | "cancelled";
    /** ISO: when it was sent. */
    at?: string;
    /** Why it waits, or how it was delivered. */
    note?: string;
  }[];
};

/** Studio's projects (the studio command): a row each, a video ref (format, song, clips; hover for more, click to open
 *  it in Studio). */
export type VideosCard = {
  kind: "videos";
  id: string;
  videos: VideoData[];
};

/** The git checkouts on this machine (the repos command): a row each, a repo ref (branch, uncommitted, ahead/behind; hover
 *  for its last commit, click to open its folder). */
export type ReposCard = {
  kind: "repos";
  id: string;
  repos: RepoData[];
};

/** The windows open on the desktop (ui-window list): grouped by workspace, last used first, a window ref each (app,
 *  title; hover for its workspace and tab strip, click to bring it to the front). */
export type WindowsCard = {
  kind: "windows";
  id: string;
  windows: WindowData[];
};

/** Leads and applications in the job search (jobsearch ls / summary): a job ref a row (status, fit, when, what waits;
 *  hover for more, click to open the posting). `counts` heads a summary (leads per group, applied this week…); `matched`
 *  is how many matched in all when only some are shown. */
export type JobsCard = {
  kind: "jobs";
  id: string;
  /** "Waiting on you", "Applied in the last 7 days"… (left out: "Jobs"). */
  title?: string;
  counts?: { label: string; n: number }[];
  matched?: number;
  /** The app wasn't running: its cache's time (ISO). */
  cached?: string;
  jobs: JobData[];
};

/** One action from agentd's log (what ran through the gate), as the history card shows it. */
export type HistoryEntry = {
  /** agentd's audit id: what Undo sends. */
  id: string;
  /** When it ran (ISO). */
  t: string;
  /** Who asked: agent:local, owner:agent window, mcp, cli, … */
  by: string;
  /** The caller's one sentence for the owner. */
  why?: string;
  tool: string;
  /** The call as a command line ("ui-theme oasis"). */
  action: string;
  tier?: string;
  /** ok | failed | refused | denied */
  status: string;
  /** The undo agentd worked out, as a command line; null or left out: it can't be undone. */
  undo?: string | null;
  /** The audit id of the action that undid this one. */
  undoneBy?: string | null;
  /** This action was an undo: the audit id it put back. */
  undoes?: string | null;
};

/** What the agents did through agentd, newest first (the agent's history tool): a row each (why, the call, when,
 *  who), with Undo on what can be undone; `changes`: reads left out. */
export type HistoryCard = {
  kind: "history";
  id: string;
  changes?: boolean;
  entries: HistoryEntry[];
};

export type AgentCard = ApprovalCard | ResultCard | DoneCard | ActionCard | BuildCard | EventCard | AgendaCard | SourcesCard | BrowserCard | UpdatesCard | GenerationsCard | DrivesCard | FilesCard | ServiceCard | ChecksCard | ThemeCard | MediaCard | QuoteCard | UsageCard | HandoffCard | SessionsCard | MessagesCard | VideosCard | ReposCard | WindowsCard | JobsCard | HistoryCard | TableCard | StatusCard | DiffCard | QuestionCard | ProgressCard | ShowMeCard | ChartCard | TasksCard | ListCard;
export type AgentCardKind = AgentCard["kind"];

/** What the owner pressed on a card. The app answers it (agentd approve/deny/undo, the agent, the app opener). */
export type AgentCardAction =
  | { type: "approve"; id: string }
  | { type: "deny"; id: string }
  | { type: "undo"; id: string; auditId: string }
  | { type: "answer"; id: string; value: string }
  | { type: "cancel"; id: string }
  | { type: "open"; id: string; app: string; target: string }
  /** A task checked off (done) or back on, in a tasks card. */
  | { type: "check"; id: string; taskId: string; done: boolean };

/** Every kind, with what it is for: the list an agent's prompt can carry, and the gallery's index. */
export const AGENT_CARD_KINDS: Record<AgentCardKind, string> = {
  approval: "an action waiting for the owner: plan, tier, what it touches, Approve/Deny, time left",
  result: "what a tool returned: output (collapsible, copyable), ok or failed",
  done: "a change that was made, with Undo when it can be undone",
  files: "files an action touched or a search found, as chips: name, folder, size (and how long ago it changed), Open and Show in folder",
  service: "a background service: state, since when, last log lines, Restart",
  checks: "health checks, one line each: pass / warn / fail, problems unfolded with what to do",
  theme: "themes as swatches: a change old → new (with Undo), or every theme to pick from",
  media: "a screenshot or recording: thumbnail, size, Copy / Open / Show in folder; a timer and Stop while recording",
  quote: "text read off the screen or heard, quoted, with Copy",
  usage: "what each model and account has left: a ring per window, when it resets; which one a task should go to",
  handoff: "a task handed to a model or account: the task, where it went, how, and its conversation",
  messages: "the messages waiting for a task or session: a row each (where it goes, why it waits) with Cancel, which asks for the owner's OK",
  history: "what ran through the gate, newest first: a row each (why, the call, when, who, ok or failed), with Undo on what can be undone",
  jobs: "leads and applications in the job search: a job ref a row (status, fit, when applied, what waits), with counts on a summary; click one to open the posting",
  windows: "the windows open on the desktop, by workspace: a row each (app, title, tab strip), last used first; click one to bring it to the front",
  repos: "the git checkouts on this machine: a row each (branch, uncommitted, ahead/behind, last commit); hover for more, click to open its folder",
  videos: "Studio's video projects: a row each (format, song, clips, open notes); hover for more, click to open it in Studio",
  sessions: "the agent conversations going on now: a row each (state, title, model, account, its task); hover for its latest steps, click to open",
  drives: "the drives: partition bars, each partition's label, filesystem, size, usage and mount point; health",
  updates: "what's newer than what runs: the OS release with Upgrade, then app and library lines",
  generations: "the kept system versions: date, version, the tasks each was built for, Roll back",
  sources: "the pages a web search answered from: numbered chips that open them, the search's answer folded",
  browser: "a browser task as one trail: one line per step (opened, read, filled, clicked), folded once done",
  event: "calendar events (what was added or changed): date, time, place, repeat, reminder; the title opens it",
  agenda: "what's on over some days: events by time, task deadlines among them (checkable)",
  build: "a system build, upgrade, rollback or clean-up, live: its steps and a bar, then the generation it switched to, with Restart apps and Roll back (answers restart-apps / rollback)",
  action: "a common action (create or update a task) shown as what it does: a running command that turns into what it made, with Undo",
  table: "rows from a read (drives, services, files, results)",
  status: "one thing's state with a few facts (a drive, a service, a build)",
  diff: "before and after (a setting, a config line, a file)",
  question: "the agent needs the owner to pick or say something",
  progress: "something long running, live (a build, a format)",
  show: "open the right app at the right place",
  chart: "numbers over time or across categories",
  list: "information as a list, bulleted or numbered, nested; an item is text, a command to copy, or another card",
  tasks: "tasks the owner can check off: one on its own, or a hierarchy (the planner's tasks)",
};
