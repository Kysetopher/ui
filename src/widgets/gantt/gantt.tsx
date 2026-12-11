import { useMemo, useState, type MouseEvent, type ReactNode } from "react";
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
  /** Right-click on a row (name or bar): open your own menu at `e.clientX/Y`. */
  onTaskContextMenu?: (row: Row, e: MouseEvent) => void;
  /** Left side of the toolbar (title, legend). The right side holds the zoom controls. `toolbar={false}` hides it. */
  toolbar?: ReactNode | false;
  /** Shown instead of the chart when there are no tasks. */
  empty?: ReactNode;
  /** Axis range; default: every task date and today (+ two weeks), padded. */
  startDate?: GanttDate;
  endDate?: GanttDate;
  /** Today line position; `false` hides it. */
  today?: Date | false;
  /** The data date (status date): actual work is drawn up to it. Default: `today`, else now. */
  dataDate?: Date;
  isNonWorking?: (d: Date) => boolean;
  rowHeight?: number;
  headerHeight?: number;
  listWidth?: number;
  listTitle?: ReactNode;
  /** px per day before zooming; never narrower than fitting the window. */
  dayWidth?: number;
  /** What to show first, zoomed to fill the timeline. Default: the tasks not yet done (all of them when every
   * task is done); `false`: the axis at `dayWidth`. "Fit" always zooms out to everything. */
  focus?: { start: GanttDate; end: GanttDate } | false;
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
  onTaskContextMenu,
  toolbar,
  empty,
  startDate,
  endDate,
  today,
  dataDate,
  isNonWorking = isWeekend,
  rowHeight = 30,
  headerHeight = 36,
  listWidth = 280,
  listTitle,
  dayWidth: defaultDayWidth = 34,
  maxDayWidth = 2400,
  focus,
  className,
  ...tree
}: GanttProps) {
  const { rows, toggle } = useTaskTree(tasks, tree);
  const now = useMemo(() => new Date(), [tasks]); // eslint-disable-line react-hooks/exhaustive-deps -- refreshed with the data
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

  const focusDays = useMemo(() => {
    if (focus === false) return null;
    let times: number[];
    if (focus) times = [toDate(focus.start), toDate(focus.end)].flatMap((d) => (d ? [d.getTime()] : []));
    else {
      const bars = rows.filter((r) => r.start && (!r.hasChildren || r.collapsed));
      const active = bars.filter((r) => !r.task.done);
      times = (active.length ? active : bars).flatMap((r) => [r.start!.getTime(), (r.end ?? r.start)!.getTime()]);
    }
    if (times.length === 0) return null;
    const t0 = range.first.getTime();
    const from = (Math.min(...times) - t0) / 864e5;
    const to = (Math.max(...times) - t0) / 864e5;
    const pad = Math.max((to - from) * 0.08, 1 / 24); // a little room either side, at least an hour
    return { from: Math.max(0, from - pad), to: Math.min(range.days, to + pad) };
  }, [focus, rows, range]);

  const zoom = useGanttZoom({ scroller, days: range.days, listWidth, defaultDayWidth, maxDayWidth, focus: focusDays });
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
              <GanttTimeHeader scale={scale} isNonWorking={isNonWorking} stickyLeft={listWidth} {...zoom.headerHandlers} />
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
                onTaskContextMenu={onTaskContextMenu}
                dataDate={dataDate ?? (today || now)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
