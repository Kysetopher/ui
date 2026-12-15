"use client";

import { TaskStatusIcon, taskStatusLabel } from "../../primitives/display/task-status";
import type { ReactNode } from "react";
import { AnimatedIcon, Icon } from "../../primitives/display/icon";
import { cn } from "../../lib/cn";
import type { GanttColumn, GanttRow } from "./types";

const alignClass = { left: "justify-start text-left", right: "justify-end text-right", center: "justify-center text-center" };

export type GanttTaskListHeaderProps = { width: number; columns?: GanttColumn[]; title?: ReactNode };

/** The header cell over the task list ("Task" + the extra columns' headers). Pinned left. */
export function GanttTaskListHeader({ width, columns = [], title = "Task" }: GanttTaskListHeaderProps) {
  return (
    <div className="sticky left-0 z-30 flex h-full shrink-0 items-center gap-1.5 border-r border-border bg-background pl-3 pr-2 text-xs text-muted-foreground" style={{ width }}>
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {columns.map((c) => (
        <span key={c.id} className={cn("flex shrink-0", alignClass[c.align ?? "left"])} style={{ width: c.width }}>
          {c.header}
        </span>
      ))}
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
};

/** One task in the list: indent, toggle, name, then the extra columns. Pinned left while the timeline scrolls. */
export function GanttTaskCell({ row, width, columns = [], indent = 16, onToggle, onTaskClick }: GanttTaskCellProps) {
  const { task } = row;
  return (
    <div
      className="sticky left-0 z-10 flex h-full shrink-0 items-center gap-1.5 border-r border-border bg-background pr-2 text-sm group-hover:bg-muted"
      style={{ width, paddingLeft: 8 + row.depth * indent }}
    >
      <GanttTreeToggle row={row} onToggle={onToggle} />
      {task.status ? (
        // detail tasks always; a parent only when the app passes a status (e.g. its children's roll-up needs attention)
        (!row.hasChildren || task.statusOnParent) && (
          <span className="flex shrink-0 text-muted-foreground" title={taskStatusLabel(task.status, task.statusDetail)}>
            <TaskStatusIcon status={task.status} detail={task.statusDetail} working={task.working} />
          </span>
        )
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
      {columns.map((c) => (
        <span key={c.id} className={cn("flex shrink-0 items-center text-[10px] tabular-nums text-muted-foreground", alignClass[c.align ?? "left"])} style={{ width: c.width }}>
          {c.render(row)}
        </span>
      ))}
    </div>
  );
}
