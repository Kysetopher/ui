// A task as plain data and what follows from it: no React state, safe on a server (TaskItem / TaskTree draw it).
import { isBuildActive, type TaskStatus } from "./task-status";
import type { DragRef } from "../../lib/drag-ref";

/** A task as plain data (JSON-safe, so an agent can send it). */
export type TaskItemData = {
  id: string;
  title: string;
  /** Done or not; `status` (when given) says more. */
  done?: boolean;
  status?: TaskStatus;
  statusDetail?: string | null;
  /** Someone (an agent) is working on it right now: the status icon animates. */
  working?: boolean;
  /** 0 (none) … 1 (urgent). */
  priority?: number;
  /** "YYYY-MM-DD" or an ISO date-time. */
  due?: string | null;
  /** Who does it ("claude", "alex", "opencode:gemini…"). */
  assignee?: string | null;
  /** A line under the title (a note, the result, why it is blocked). */
  detail?: string | null;
  /** Who (which model, on which account) is on it right now and what it is doing; a build's progress comes from
   * `status` / `statusDetail`. While it is live the row grows a panel under it (TaskRunPanel). */
  run?: TaskRun | null;
  /** Messages waiting for it (queued or held in the `message` inbox). */
  messages?: number;
  children?: TaskItemData[];
};

/** One thing an agent did, newest last: a tool it ran (a command, a file it read or edited) or what it said. */
export type TaskActivity = {
  /** ISO time. */
  at?: string;
  kind?: "tool" | "say" | "command";
  text: string;
};

/** An agent working a task: its model and account, since when, its state and its latest steps. JSON-safe. */
export type TaskRun = {
  /** The model's id ("claude-opus-5-5") or a name ("qwen3:8b"); shown as "Opus 5.5" (modelName). */
  model?: string | null;
  /** The account it runs on ("Main", "Work"). */
  account?: string | null;
  /** Where it runs ("thread": the persistent Claude thread; "app": the desktop app; "local"; any word). */
  surface?: string | null;
  /** working: mid-turn now; waiting: it stopped and waits for you; idle: no sign of life for a while. */
  state?: "working" | "waiting" | "idle";
  /** ISO: when it took the task. */
  since?: string | null;
  /** ISO: its latest sign of life. */
  lastAt?: string | null;
  /** Its latest steps, newest last (a few: the panel shows the last three). */
  activity?: TaskActivity[];
  /** The session it runs in (for a tooltip, or to open it). */
  session?: string | null;
  /** While waiting: what for. approval: a permission prompt (it asks for your OK); reply: its turn ended. */
  waitingFor?: "approval" | "reply" | null;
};

const FAMILIES: [RegExp, string][] = [[/fable/i, "Fable"], [/opus/i, "Opus"], [/sonnet/i, "Sonnet"], [/haiku/i, "Haiku"]];

/** A model id in words: "claude-opus-5-5" → "Opus 5.5", "claude-sonnet-4-5-20250929" → "Sonnet 4.5"; anything else
 * as given ("qwen3:8b"). */
export function modelName(id: string | null | undefined): string {
  if (!id) return "";
  const fam = FAMILIES.find(([re]) => re.test(id));
  if (!fam) return id;
  const v = id.replace(/\[.*$/, "").match(/(?:fable|opus|sonnet|haiku)[-_ ]?(\d+)(?:[-_.](\d{1,2}))?(?!\d)/i);
  return v ? `${fam[1]} ${v[1]}${v[2] ? "." + v[2] : ""}` : fam[1];
}

/** The steps of a system build, in order (sysbuild's), and the statuses that mean each one is running. */
export const BUILD_STEPS = [
  { id: "check", title: "Check", statuses: ["queued", "checking"] },
  { id: "build", title: "Build", statuses: ["building", "fixing hashes"] },
  { id: "switch", title: "Switch", statuses: ["switching"] },
  { id: "restart", title: "Restart", statuses: ["restarting"] },
  { id: "verify", title: "Verify", statuses: ["verifying", "rolling back"] },
] as const;

/** Which build step a status is at (index in BUILD_STEPS), or -1. */
export const buildStepOf = (status: TaskStatus | null | undefined): number => BUILD_STEPS.findIndex((s) => (s.statuses as readonly string[]).includes(status ?? ""));

/** Nix's counts in a build's detail ("34/120 built") as a fraction, or null. */
export function buildFraction(detail: string | null | undefined): number | null {
  const m = detail?.match(/(\d+)\s*\/\s*(\d+)/);
  if (!m || !+m[2]) return null;
  return Math.min(1, +m[1] / +m[2]);
}

/** A run worth a panel: an agent mid-turn or waiting on you. */
export const isRunLive = (run: TaskRun | null | undefined): boolean => !!run && (run.state === "working" || run.state === "waiting");

/** Its status: the given one, else done / not started. */
export const taskStatusOf = (t: Pick<TaskItemData, "done" | "status" | "working">): TaskStatus => t.status ?? (t.done ? "done" : t.working ? "in progress" : "not started");

/** Leaves under a task (itself when it has none): how many, how many done. */
export function taskRollup(t: TaskItemData): { done: number; total: number } {
  if (!t.children?.length) return { done: t.done || t.status === "done" ? 1 : 0, total: 1 };
  return t.children.map(taskRollup).reduce((a, b) => ({ done: a.done + b.done, total: a.total + b.total }), { done: 0, total: 0 });
}

/** A due date in words: "today", "tomorrow", "yesterday", "Dec 21" (with the time when it has one), and whether it
 * has passed. `due` is "YYYY-MM-DD" or an ISO date-time. */
export function taskDueText(due: string, today: Date = new Date()): { text: string; overdue: boolean } {
  const day = due.slice(0, 10);
  const d = new Date(`${day}T00:00:00`);
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((d.getTime() - t0.getTime()) / 864e5);
  const word = days === 0 ? "today" : days === 1 ? "tomorrow" : days === -1 ? "yesterday" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const time = due.length > 10 ? ` ${due.slice(11, 16)}` : "";
  return { text: word + time, overdue: days < 0 };
}

/** The band a live row grows in a fixed-row view (the Gantt), in px: two lines of small text. */
export const TASK_RUN_BAND = 40;

/** Whether a task is live (an agent on it now, or a build running): its row grows the run panel. */
export const isTaskLive = (t: { run?: TaskRun | null; status?: TaskStatus; done?: boolean }): boolean =>
  !t.done && (isRunLive(t.run) || isBuildActive(t.status));

/** "0:42", "12:05", "1h 12m", "2d 3h". */
export function elapsedText(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const h = Math.floor(s / 3600);
  return h < 48 ? `${h}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}

const SURFACE: Record<string, string> = { thread: "the Claude thread", app: "the desktop app", cli: "Claude Code", local: "this computer" };

/** The run in words, for a tooltip: "Claude Opus 5.5 on the Main account, in the Claude thread (session 1a2b3c4d)". */
export function taskRunText(run: TaskRun): string {
  const m = modelName(run.model);
  return [
    m ? (/^(Fable|Opus|Sonnet|Haiku)/.test(m) ? `Claude ${m}` : m) : "An agent",
    run.account && `on the ${run.account} account`,
    run.surface && `in ${SURFACE[run.surface] ?? run.surface}`,
    run.session && `(session ${run.session.slice(0, 8)})`,
  ].filter(Boolean).join(" ");
}

/** A task as a drag ref (`task:<id> "<title>"`): what dragging a TaskItem carries. */
export function taskRef(task: TaskItemData): DragRef {
  return { kind: "task", id: task.id, title: task.title, data: task };
}
