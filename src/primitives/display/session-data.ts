// A session: one conversation an agent is having (a Claude Code session, the tmux thread, the local agent's
// conversation, the Assistant's). Plain data, JSON-safe: what `usage live --json` gives per session, and what a task's
// `run` (TaskRun) says about the one on it. The `session` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";
import { modelName, type TaskActivity, type TaskRun } from "./task-data";

export type SessionData = Omit<TaskRun, "session"> & {
  /** Its id: a Claude transcript's uuid, "thread:nocap", a local conversation's id. */
  id: string;
  /** What it's about (its first message, or its task's title). */
  title?: string | null;
  /** The planner task it's on (an id or an 8-character prefix). */
  task?: string | null;
  /** Its transcript file. */
  transcript?: string | null;
  /** Messages waiting for it, its thread or its task (queued while it works, or held): the `message` inbox. */
  waiting?: number;
  /** Which messages (their ids) wait for it: the ones a card carries beside its rows. */
  messageIds?: string[];
  /** Tokens it has spent, from the usage ledger. */
  tokens?: number | null;
};

/** One session as `usage live --json` gives it ({session, task, account, surface, model, state, since, lastAt, activity, transcript}). */
export type LiveSessionRecord = Omit<SessionData, "id" | "activity"> & { session: string; activity?: (TaskActivity | { text: string })[] };

export function sessionFromLive(r: LiveSessionRecord): SessionData {
  const { session, activity, ...rest } = r;
  return { ...rest, id: session, activity: activity as TaskActivity[] | undefined };
}

/** The session a task's run is in (when the run names it). */
export function sessionFromRun(run: TaskRun, task?: { id: string; title?: string }): SessionData | null {
  if (!run.session) return null;
  const { session, ...rest } = run;
  return { ...rest, id: session, task: task?.id ?? null, title: task?.title ?? null };
}

const SURFACES: Record<string, string> = { thread: "Claude thread", cli: "Claude CLI", app: "desktop app", desktop: "desktop app", agent: "local agent", local: "local agent", assistant: "Assistant" };

/** Where it runs, in words ("Claude thread"). */
export const sessionWhere = (s: SessionData) => (s.surface ? (SURFACES[s.surface] ?? s.surface) : null);

/** What it's called: its title, else its model and where ("Opus 5.5 in the Claude thread"). */
export function sessionLabel(s: SessionData): string {
  if (s.title) return s.title;
  const m = modelName(s.model) || "Session";
  const w = sessionWhere(s);
  return w ? `${m} · ${w}` : `${m} ${s.id.slice(0, 8)}`;
}

/** A session as a drag ref (`session:<id> "<title>"`): dropped in a terminal, `claude --resume <id>` picks it up. */
export function sessionRef(s: SessionData): DragRef {
  return { kind: "session", id: s.id, title: sessionLabel(s), data: s };
}
