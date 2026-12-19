// The agent card protocol: what an agent attaches to a reply, as plain JSON. Every card has a `kind` and an `id`;
// <AgentCards> draws them and reports what the user pressed through one `onAction`. Most cards come straight from the
// agent's tools (agentd's answers), not from the model's words: a figure on a card should be data, never a guess.
// Plain module (types + data): safe on a server and in Node (parse.ts is tested there).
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
  /** What it made or changed, shown in the command's place once done (a tasks card, a status…). */
  card?: AgentCard;
  /** agentd's audit id: what Undo undoes. */
  auditId?: string;
  /** The command Undo runs; null = it can't be undone. */
  undo?: string | null;
  undone?: boolean;
};

export type AgentCard = ApprovalCard | ResultCard | DoneCard | ActionCard | TableCard | StatusCard | DiffCard | QuestionCard | ProgressCard | ShowMeCard | ChartCard | TasksCard | ListCard;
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
