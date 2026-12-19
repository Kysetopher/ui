// A task as plain data and what follows from it: no React state, safe on a server (TaskItem / TaskTree draw it).
import type { TaskStatus } from "./task-status";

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
  /** Who does it ("claude", "chris", "opencode:gemini…"). */
  assignee?: string | null;
  /** A line under the title (a note, the result, why it is blocked). */
  detail?: string | null;
  children?: TaskItemData[];
};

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
