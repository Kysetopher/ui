"use client";

import { TaskStatusIcon, canToggle, taskStatusLabel } from "../../primitives/display/task-status";
import type { ReactNode } from "react";
import { AnimatedIcon, Icon } from "../../primitives/display/icon";
import { cn } from "../../lib/cn";
import type { GanttColumn, GanttRow } from "./types";

const alignClass = { left: "justify-start text-left", right: "justify-end text-right", center: "justify-center text-center" };

export type GanttTaskListHeaderProps = {
  width: number;
  columns?: GanttColumn[];
  title?: ReactNode;
  /** The details pane's width: when given, the columns sit in their own pane right of the names (0: collapsed). */
  detailsWidth?: number;
  /** Shows a button that hides (details open) or shows (collapsed) the details pane. */
  onDetailsToggle?: () => void;
};

/** The header cell over the task list ("Task" + the extra columns' headers, or the details pane's). Pinned left. */
export function GanttTaskListHeader({ width, columns = [], title = "Task", detailsWidth, onDetailsToggle }: GanttTaskListHeaderProps) {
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
        {split && detailsWidth === 0 && onDetailsToggle && (
          <DetailsToggle open={false} onClick={onDetailsToggle} />
        )}
      </div>
      {split && detailsWidth > 0 && (
        <div className="flex h-full shrink-0 items-center gap-1.5 overflow-hidden border-r border-border px-2" style={{ width: detailsWidth }}>
          {heads}
          <span className="flex-1" />
          {onDetailsToggle && <DetailsToggle open onClick={onDetailsToggle} />}
        </div>
      )}
    </div>
  );
}

function DetailsToggle({ open, onClick }: { open: boolean; onClick: () => void }) {
  const label = open ? "Hide the details" : "Show the details";
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} className="flex shrink-0 text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none">
      <Icon name={open ? "chevrons-left" : "chevrons-right"} size="sm" />
    </button>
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
  onStatusClick?: (row: GanttRow) => void;
  /** The details pane's width: when given, the columns sit in their own pane right of the name (0: collapsed). */
  detailsWidth?: number;
};

/** One task in the list: indent, toggle, name, then the extra columns (inline, or in the details pane when
 * `detailsWidth` is given). Pinned left while the timeline scrolls. */
export function GanttTaskCell({ row, width, columns = [], indent = 16, onToggle, onTaskClick, onStatusClick, detailsWidth }: GanttTaskCellProps) {
  const { task } = row;
  const split = detailsWidth !== undefined;
  const cells = (small: boolean) =>
    columns.map((c) => (
      <span key={c.id} className={cn("flex shrink-0 items-center tabular-nums text-muted-foreground", small ? "text-[10px]" : "text-xs", alignClass[c.align ?? "left"])} style={{ width: c.width }}>
        {c.render(row)}
      </span>
    ));
  return (
    <div className="sticky left-0 z-10 flex h-full shrink-0 bg-background text-sm" style={{ width: width + (detailsWidth ?? 0) }}>
    <div
      className="flex h-full shrink-0 items-center gap-1.5 border-r border-border pr-2 group-hover:bg-muted"
      style={{ width, paddingLeft: 8 + row.depth * indent }}
    >
      <GanttTreeToggle row={row} onToggle={onToggle} />
      {task.status ? (
        // detail tasks always; a parent only when the app passes a status (e.g. its children's roll-up needs attention)
        (!row.hasChildren || task.statusOnParent) &&
        (onStatusClick && !row.hasChildren ? (
          <GanttStatusButton row={row} onClick={onStatusClick} />
        ) : (
          <span className="flex shrink-0 text-muted-foreground" title={taskStatusLabel(task.status, task.statusDetail)}>
            <TaskStatusIcon status={task.status} detail={task.statusDetail} working={task.working} />
          </span>
        ))
      ) : (
        task.working && !task.done && <AnimatedIcon name="svg-spinners:3-dots-bounce" size="sm" aria-label="In progress now" />
      )}
      <button
        type="button"
        onClick={() => onTaskClick?.(row)}
        className={cn("min-w-0 flex-1 truncate text-left underline-offset-2 hover:underline active:opacity-70 active:transition-none", row.hasChildren && "font-semibold", task.done && "line-through opacity-50")}
      >
        {task.name}
      </button>
      {!split && cells(true)}
    </div>
    {split && detailsWidth > 0 && (
      <div className="flex h-full shrink-0 items-center gap-1.5 overflow-hidden border-r border-border px-2 group-hover:bg-muted" style={{ width: detailsWidth }}>
        <span className={cn("flex min-w-0 items-center gap-1.5", task.done && "opacity-50")}>{cells(false)}</span>
      </div>
    )}
    </div>
  );
}

/** A detail task's status icon as a button: a checkbox when the status can be checked off (`canToggle`), otherwise
 * a plain button (during a build or after a failed one the app should open the task, not check it off). */
function GanttStatusButton({ row, onClick }: { row: GanttRow; onClick: (row: GanttRow) => void }) {
  const { task } = row;
  const toggles = canToggle(task.status);
  const label = taskStatusLabel(task.status!, task.statusDetail);
  return (
    <button
      type="button"
      {...(toggles ? { role: "checkbox", "aria-checked": !!task.done } : {})}
      title={toggles ? `${label} (click: ${task.done ? "not done" : "done"})` : label}
      aria-label={toggles ? (task.done ? `Mark ${task.name} not done` : `Mark ${task.name} done`) : `${task.name}: ${label}`}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail > 1) return; // the rest of a double-click: one click checks off, a second mustn't undo it
        onClick(row);
      }}
      className="flex shrink-0 text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none"
    >
      <TaskStatusIcon status={task.status!} detail={task.statusDetail} working={task.working} />
    </button>
  );
}
