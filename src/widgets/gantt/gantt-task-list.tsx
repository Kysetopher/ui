"use client";

import { useMemo, type ReactNode } from "react";
import { TaskItem } from "../../primitives/display/task-item";
import { TaskAgentChip, TaskRunPanel } from "../../primitives/display/task-run";
import { isRunLive } from "../../primitives/display/task-data";
import { isBuildActive } from "../../primitives/display/task-status";
import type { TaskItemData } from "../../primitives/display/task-data";
import { Icon } from "../../primitives/display/icon";
import { cn } from "../../lib/cn";
import type { GanttColumn, GanttRow } from "./types";

/** The details pane's columns slide left by the pane's own horizontal scroll (set once on the Gantt as
 * `--gantt-details-x`, so scrolling it doesn't re-render every row). */
const detailsShift = { transform: "translateX(calc(-1 * var(--gantt-details-x, 0px)))" };

const alignClass = { left: "justify-start text-left", right: "justify-end text-right", center: "justify-center text-center" };

export type GanttTaskListHeaderProps = {
  width: number;
  columns?: GanttColumn[];
  title?: ReactNode;
  /** The details pane's width: when given, the columns sit in their own pane right of the names (0: collapsed). */
  detailsWidth?: number;
};

/** The header cell over the task list ("Task" + the extra columns' headers, or the details pane's). Pinned left. */
export function GanttTaskListHeader({ width, columns = [], title = "Task", detailsWidth }: GanttTaskListHeaderProps) {
  const split = detailsWidth !== undefined;
  const heads = columns.map((c) => (
    <span key={c.id} className={cn("flex shrink-0 truncate", alignClass[c.align ?? "left"])} style={{ width: c.width }}>
      {c.header}
    </span>
  ));
  return (
    <div className="sticky left-0 z-30 flex h-full shrink-0 bg-background text-xs text-muted-foreground" style={{ width: width + (detailsWidth ?? 0) }}>
      <div className="flex h-full shrink-0 items-center gap-1.5 border-r border-border pl-3 pr-2" style={{ width }}>
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {!split && heads}
      </div>
      {split && detailsWidth > 0 && (
        <div className="flex h-full shrink-0 items-center overflow-hidden border-r border-border px-2" style={{ width: detailsWidth }}>
          <div className="flex h-full min-w-0 flex-1 items-center overflow-hidden">
            <div className="flex shrink-0 items-center gap-1.5" style={detailsShift}>{heads}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export type GanttTreeToggleProps = { row: GanttRow; onToggle: (id: string) => void };

/** Expand/collapse chevron for a summary; a same-width spacer for a leaf, so names line up. */
export function GanttTreeToggle({ row, onToggle }: GanttTreeToggleProps) {
  if (!row.hasChildren) return <span className="w-4 shrink-0" />;
  return (
    <button type="button" className="shrink-0 text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none" aria-label={row.collapsed ? "Expand" : "Collapse"} onClick={() => onToggle(row.task.id)}>
      <Icon name={row.collapsed ? "chevron-right" : "chevron-down"} size="sm" />
    </button>
  );
}

export type GanttTaskCellProps = {
  row: GanttRow;
  width: number;
  columns?: GanttColumn[];
  indent?: number;
  onToggle: (id: string) => void;
  onTaskClick?: (row: GanttRow) => void;
  /** Makes the status icon a button (see Gantt's `onStatusClick`). */
  onStatusClick?: (row: GanttRow) => void | Promise<void>;
  /** A summary's mark in place of its progress ring (see Gantt's `renderParentMark`). */
  renderParentMark?: (row: GanttRow) => ReactNode;
  /** The details pane's width: when given, the columns sit in their own pane right of the name (0: collapsed). */
  detailsWidth?: number;
  /** The cell's height (default: the row's). */
  height?: number;
};

/** One task in the list: indent and guide lines, then the shared task row (fold arrow, status checkbox or a summary's
 * progress ring and done/total, name), then the extra columns (inline, or in the details pane when
 * `detailsWidth` is given). Pinned left while the timeline scrolls. */
export function GanttTaskCell({ row, width, columns = [], indent = 16, onToggle, onTaskClick, onStatusClick, renderParentMark, detailsWidth, height }: GanttTaskCellProps) {
  const { task } = row;
  const split = detailsWidth !== undefined;
  // the shared task row draws it; same object while the task is, so its optimistic check holds until new data
  const item = useMemo<TaskItemData>(
    () => ({ id: task.id, title: task.name, done: task.done, status: task.status, statusDetail: task.statusDetail, working: task.working }),
    [task],
  );
  const cells = (small: boolean) =>
    columns.map((c) => (
      <span key={c.id} className={cn("flex shrink-0 items-center tabular-nums text-muted-foreground", small ? "text-[10px]" : "text-xs", alignClass[c.align ?? "left"])} style={{ width: c.width }}>
        {c.render(row)}
      </span>
    ));
  return (
    <div className="sticky left-0 z-10 flex shrink-0 bg-background text-sm" style={{ width: width + (detailsWidth ?? 0), height: height ?? "100%" }}>
    <div
      className="relative flex h-full shrink-0 items-center gap-1.5 border-r border-border pr-2 group-hover:bg-muted"
      style={{ width, paddingLeft: 8 + row.depth * indent }}
    >
      {/* a guide line down each open branch, under its parent's fold arrow (as TaskTree draws them) */}
      {Array.from({ length: row.depth }, (_, d) => (
        <span key={d} aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: 8 + d * indent + 7.5 }} />
      ))}
      <TaskItem
        dense
        bare
        inTree
        className="min-w-0 flex-1"
        task={item}
        rollup={row.rollup}
        parentStatus={task.statusOnParent}
        parentMark={row.hasChildren ? renderParentMark?.(row) : undefined}
        expanded={row.hasChildren ? !row.collapsed : undefined}
        onExpandedChange={() => onToggle(task.id)}
        onToggle={onStatusClick ? () => onStatusClick(row) : undefined}
        onOpen={onTaskClick ? () => onTaskClick(row) : undefined}
        // the model by the title, unless the band under the row names it already
        aside={task.run && !task.done && !(isRunLive(task.run) && !isBuildActive(task.status)) ? <TaskAgentChip run={task.run} task={{ id: task.id, title: task.name }} compact /> : undefined}
      />
      {!split && cells(true)}
    </div>
    {split && detailsWidth > 0 && (
      <div className="flex h-full shrink-0 items-center overflow-hidden border-r border-border px-2 group-hover:bg-muted" style={{ width: detailsWidth }}>
        <div className="flex h-full min-w-0 flex-1 items-center overflow-hidden">
          <span className={cn("flex shrink-0 items-center gap-1.5", task.done && "opacity-50")} style={detailsShift}>{cells(false)}</span>
        </div>
      </div>
    )}
    </div>
  );
}

const INDENT = 16;

export type GanttRunBandProps = {
  row: GanttRow;
  height: number;
  width: number;
  detailsWidth?: number;
};

/** The band under a live task's row, pinned left with the task list: the agent on it (model · account · how long)
 * and its latest step, or the build's steps and bar (TaskRunPanel, two lines), lined up under the title with the
 * branch's guide lines running through it. */
export function GanttRunBand({ row, height, width, detailsWidth }: GanttRunBandProps) {
  const { task } = row;
  // fold arrow (16) + gap (6) + status icon (16) + gap (6): the title's left edge
  const pad = 8 + row.depth * INDENT + 44;
  return (
    <div className="sticky left-0 z-10 flex shrink-0 bg-background group-hover:bg-muted" style={{ height, width: width + (detailsWidth ?? 0) }}>
      <div className="relative flex h-full shrink-0 items-start border-r border-border pr-2" style={{ width, paddingLeft: pad }}>
        {Array.from({ length: row.depth + (row.hasChildren && !row.collapsed ? 1 : 0) }, (_, d) => (
          <span key={d} aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: 8 + d * INDENT + 7.5 }} />
        ))}
        <TaskRunPanel variant="band" run={task.run} status={task.status} statusDetail={task.statusDetail} task={{ id: task.id, title: task.name }} className="min-w-0 flex-1 animate-[ui-fade-in_0.3s_ease-out]" />
      </div>
      {detailsWidth !== undefined && detailsWidth > 0 && <div className="h-full shrink-0 border-r border-border" style={{ width: detailsWidth }} />}
    </div>
  );
}
