import { useMemo, useState, type ReactNode } from "react";
import { startOfDay } from "date-fns";
import { cn } from "../../lib/cn";
import { GanttBackground } from "./gantt-background";
import { GanttRow } from "./gantt-row";
import { GanttTaskListHeader } from "./gantt-task-list";
import { GanttTimeHeader } from "./gantt-time-header";
import { GanttZoomControls } from "./gantt-zoom-controls";
import { createScale, isWeekend, rangeOf, toDate } from "./time-scale";
import { useGanttZoom } from "./use-gantt-zoom";
import { useTaskTree, type TaskTreeOptions } from "./use-task-tree";
import type { GanttColumn, GanttDate, GanttDependency, GanttRow as Row, GanttTask } from "./types";

export type GanttProps = TaskTreeOptions & {
  tasks: GanttTask[];
  dependencies?: GanttDependency[];
  /** Extra task-list columns after the name (duration, slack, warnings…). */
  columns?: GanttColumn[];
  onTaskClick?: (row: Row) => void;
  /** Left side of the toolbar (title, legend). The right side holds the zoom controls. `toolbar={false}` hides it. */
  toolbar?: ReactNode | false;
  /** Shown instead of the chart when there are no tasks. */
  empty?: ReactNode;
  /** Axis range; default: every task date and today (+ two weeks), padded. */
  startDate?: GanttDate;
  endDate?: GanttDate;
  /** Today line position; `false` hides it. */
  today?: Date | false;
  isNonWorking?: (d: Date) => boolean;
  rowHeight?: number;
  headerHeight?: number;
  listWidth?: number;
  listTitle?: ReactNode;
  /** px per day before zooming; never narrower than fitting the window. */
  dayWidth?: number;
  maxDayWidth?: number;
  className?: string;
};

/** A Gantt chart: task tree on the left, bars on a zoomable time axis, dependency arrows, today line.
 * Fills its parent; the body scrolls both ways with the task list and the dates pinned. Data only, no editing:
 * the app maps its own model to tasks and handles `onTaskClick`. */
export function Gantt({
  tasks,
  dependencies = [],
  columns,
  onTaskClick,
  toolbar,
  empty,
  startDate,
  endDate,
  today,
  isNonWorking = isWeekend,
  rowHeight = 30,
  headerHeight = 36,
  listWidth = 280,
  listTitle,
  dayWidth: defaultDayWidth = 34,
  maxDayWidth = 400,
  className,
  ...tree
}: GanttProps) {
  const { rows, toggle } = useTaskTree(tasks, tree);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);

  const range = useMemo(() => {
    const now = startOfDay(today || new Date());
    const auto = rangeOf(rows.flatMap((r) => [r.start, r.slackEnd ?? r.end]), now);
    const s = toDate(startDate);
    const e = toDate(endDate);
    if (!s && !e) return auto;
    const first = s ? startOfDay(s) : auto.first;
    const last = e ? startOfDay(e) : new Date(auto.first.getTime() + (auto.days - 1) * 864e5);
    return { first, days: Math.max(1, Math.round((last.getTime() - first.getTime()) / 864e5) + 1) };
  }, [rows, startDate, endDate, today]);

  const zoom = useGanttZoom({ scroller, days: range.days, listWidth, defaultDayWidth, maxDayWidth });
  const scale = useMemo(() => createScale(range.first, range.days, zoom.dayWidth), [range, zoom.dayWidth]);

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      {toolbar !== false && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-4">{toolbar}</div>
          <GanttZoomControls onFit={zoom.fit} />
        </div>
      )}
      {rows.length === 0 ? (
        empty ?? <p className="py-8 text-center text-sm text-muted-foreground">Nothing to show.</p>
      ) : (
        <div ref={setScroller} className="min-h-0 flex-1 overflow-auto">
          <div className="relative" style={{ width: listWidth + scale.width, height: headerHeight + rows.length * rowHeight }}>
            <div className="sticky top-0 z-20 flex border-b border-border bg-background" style={{ width: listWidth + scale.width, height: headerHeight }}>
              <GanttTaskListHeader width={listWidth} columns={columns} title={listTitle} />
              <GanttTimeHeader scale={scale} isNonWorking={isNonWorking} {...zoom.headerHandlers} />
            </div>
            <GanttBackground scale={scale} rows={rows} dependencies={dependencies} rowHeight={rowHeight} top={headerHeight} left={listWidth} isNonWorking={isNonWorking} today={today} />
            {rows.map((row) => (
              <GanttRow
                key={row.task.id}
                row={row}
                scale={scale}
                top={headerHeight + row.index * rowHeight}
                rowHeight={rowHeight}
                listWidth={listWidth}
                columns={columns}
                onToggle={toggle}
                onTaskClick={onTaskClick}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
