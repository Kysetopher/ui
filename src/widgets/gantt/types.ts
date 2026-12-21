import type { TaskStatus } from "../../primitives/display/task-status";
import type { TaskRun } from "../../primitives/display/task-data";
import type { ReactNode } from "react";

/** Dates may be Date objects or ISO strings ("2026-12-11" or "2026-12-11T09:00"). */
export type GanttDate = Date | string;

/** How a dependency ties its two tasks: Finish-to-Start (the usual), Start-to-Start, Finish-to-Finish, Start-to-Finish. */
export type GanttLinkType = "FS" | "SS" | "FF" | "SF";

export type GanttTask = {
  id: string;
  name: string;
  /** Parent task id: the Gantt draws the tasks as a tree; a task with children is a summary. */
  parentId?: string | null;
  /** The bar. A summary without dates spans its children. A task without a start has a row but no bar. */
  start?: GanttDate | null;
  end?: GanttDate | null;
  /** Drawn as a diamond at `start`. Default: a leaf whose start equals its end. */
  milestone?: boolean;
  /** 0…1, shaded inside the bar. */
  percentDone?: number;
  /** On the critical path: bar and links drawn in the danger colour. */
  critical?: boolean;
  /** Latest finish that doesn't delay the project (total slack), drawn as a thin tail after the bar. */
  slackEnd?: GanttDate | null;
  /** Finished: name struck through, bar faded. */
  done?: boolean;
  /** Someone (an agent) is working on it right now: an animated icon before its name. */
  working?: boolean;
  /** Its progress status (one icon before its name: TaskStatusIcon); when given, it replaces the working icon. */
  status?: TaskStatus;
  /** Detail for the status's label, e.g. "34/120 built". */
  statusDetail?: string | null;
  /** An agent on it now (model, account, its latest steps): the row grows a band under it while it is live (an agent
   * mid-turn or waiting, or a build step), and names the model by the title. */
  run?: TaskRun | null;
  /** Show `status` on this row even though it has children (a roll-up worth seeing: a build, a check, a failure). */
  statusOnParent?: boolean;
  /** What really happened (before the data date): the part of the bar from `actualStart` to `actualEnd` (or to
   * the data date, while in progress) is drawn as actual work; the rest is the forecast. */
  actualStart?: GanttDate | null;
  actualEnd?: GanttDate | null;
  /** The saved plan to compare against: a thin bar under the task's bar. Summaries without one span their
   * children's. */
  baselineStart?: GanttDate | null;
  baselineEnd?: GanttDate | null;
  /** Hover text for the bar; defaults to the name and the dates. */
  tooltip?: string;
};

export type GanttDependency = {
  /** Predecessor task id. */
  from: string;
  /** Successor task id. */
  to: string;
  type?: GanttLinkType;
};

/** A task as drawn: its place in the tree and its resolved dates. */
export type GanttRow = {
  task: GanttTask;
  index: number;
  depth: number;
  hasChildren: boolean;
  collapsed: boolean;
  /** A summary's leaves (all of them, folded or not): how many, how many done. Null for a leaf. */
  rollup: { done: number; total: number } | null;
  start: Date | null;
  end: Date | null;
  slackEnd: Date | null;
  milestone: boolean;
  actualStart: Date | null;
  actualEnd: Date | null;
  baselineStart: Date | null;
  baselineEnd: Date | null;
};

/** An extra column in the task list, after the name. */
export type GanttColumn = {
  id: string;
  header?: ReactNode;
  width: number;
  align?: "left" | "right" | "center";
  render: (row: GanttRow) => ReactNode;
};

/** What dragging on the chart changes. The Gantt only reports the gesture (raw times, in the chart's own time axis); the
 * app snaps it to working time, saves it and reschedules. A bar is draggable only for the callbacks given. */
export type GanttEditing = {
  /** The bar (or its start) dragged: where its start was dropped. The length stays. */
  onBarMove?: (row: GanttRow, start: Date) => void | Promise<void>;
  /** The bar's right edge dragged: where its end was dropped. */
  onBarResize?: (row: GanttRow, end: Date) => void | Promise<void>;
  /** A bar's link handle (at its end) dropped on another row. FS: dropped on the left half of its bar; FF: on the right
   * half. The app refuses what can't be linked (a summary, a loop) with its own message. */
  onLink?: (from: GanttRow, to: GanttRow, type: GanttLinkType) => void | Promise<void>;
  /** Whether a row's bar may be dragged at all (default: not a summary, not done). */
  canEdit?: (row: GanttRow) => boolean;
  /** Set by the Gantt (not by the app): a row by its task id, for a link dropped on it. */
  rowById?: (id: string) => GanttRow | undefined;
};
