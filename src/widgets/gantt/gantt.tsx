"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { startOfDay } from "date-fns";
import { cn } from "../../lib/cn";
import { GanttBackground } from "./gantt-background";
import { GanttRow } from "./gantt-row";
import { GanttTaskListHeader } from "./gantt-task-list";
import { fittingColumns } from "./columns";
import { GanttTimeHeader } from "./gantt-time-header";
import { GanttZoomControls } from "./gantt-zoom-controls";
import { createScale, isWeekend, rangeOf, toDate } from "./time-scale";
import { useGanttZoom } from "./use-gantt-zoom";
import { useTaskTree, type TaskTreeOptions } from "./use-task-tree";
import type { GanttColumn, GanttDate, GanttDependency, GanttRow as Row, GanttTask } from "./types";

export type GanttProps = TaskTreeOptions & {
  tasks: GanttTask[];
  dependencies?: GanttDependency[];
  /** Extra columns (duration, slack, warnings…), in the details pane right of the task names: its own divider
   * resizes it (only whole columns are shown) and collapses it to the left (dragged narrower than
   * `minDetailsWidth`, or its header button). */
  columns?: GanttColumn[];
  onTaskClick?: (row: Row) => void;
  /** Click on a task's status icon: the icon becomes a button (a checkbox when its status can be checked off,
   * `canToggle`), and the app decides what it does (check it off, confirm a user check, open the task). */
  onStatusClick?: (row: Row) => void;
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
  /** The task list's width in px (default 280). The user can drag the divider between the list and the chart; the
   * width they set is reported through `onListWidthChange` (keep it to restore it next time). */
  listWidth?: number;
  onListWidthChange?: (width: number) => void;
  /** Bounds for dragging the divider (px). */
  minListWidth?: number;
  maxListWidth?: number;
  /** The details pane's width in px (default: room for every column); reported through `onDetailsWidthChange`. */
  detailsWidth?: number;
  onDetailsWidthChange?: (width: number) => void;
  /** Narrower than this when let go, the pane collapses (default 60). */
  minDetailsWidth?: number;
  /** The details pane folded away to the left; the change is reported through `onDetailsCollapsedChange`. */
  detailsCollapsed?: boolean;
  onDetailsCollapsedChange?: (collapsed: boolean) => void;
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
 * the app maps its own model to tasks and handles `onTaskClick` (and `onStatusClick`, `onTaskContextMenu`). */
export function Gantt({
  tasks,
  dependencies = [],
  columns,
  onTaskClick,
  onStatusClick,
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
  listWidth: listWidthProp = 280,
  onListWidthChange,
  minListWidth = 160,
  maxListWidth = 900,
  detailsWidth: detailsWidthProp,
  onDetailsWidthChange,
  minDetailsWidth = 60,
  detailsCollapsed: detailsCollapsedProp = false,
  onDetailsCollapsedChange,
  listTitle,
  dayWidth: defaultDayWidth = 34,
  maxDayWidth = 2400,
  focus,
  className,
  ...tree
}: GanttProps) {
  const { rows, toggle } = useTaskTree(tasks, tree);
  const [listWidth, setListWidth] = useState(listWidthProp);
  useEffect(() => setListWidth(listWidthProp), [listWidthProp]);
  // the details pane: room for every column unless the app (the user, earlier) chose a width
  const cols = columns ?? [];
  const fullDetails = fittingColumns(cols, Infinity, 20).reduce((w, c, i) => w + c.width + (i ? 6 : 0), 36);
  const defaultDetails = detailsWidthProp ?? fullDetails;
  const [detailsWidth, setDetailsWidth] = useState(defaultDetails);
  const lastOpen = useRef(defaultDetails); // the width to restore after a drag that collapses
  useEffect(() => {
    setDetailsWidth(defaultDetails);
    lastOpen.current = defaultDetails;
  }, [defaultDetails]);
  const [detailsCollapsed, setDetailsCollapsed] = useState(detailsCollapsedProp);
  useEffect(() => setDetailsCollapsed(detailsCollapsedProp), [detailsCollapsedProp]);
  const lastToggle = useRef(0);
  const collapse = (c: boolean) => {
    lastToggle.current = Date.now();
    setDetailsCollapsed(c);
    onDetailsCollapsedChange?.(c);
  };
  const paneWidth = cols.length === 0 || detailsCollapsed ? 0 : detailsWidth;
  const shownColumns = useMemo(() => fittingColumns(cols, paneWidth, 20), [cols, paneWidth]);
  const left = listWidth + paneWidth; // where the timeline starts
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

  const zoom = useGanttZoom({ scroller, days: range.days, listWidth: left, defaultDayWidth, maxDayWidth, focus: focusDays });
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
        <div className="relative min-h-0 flex-1">
        <div ref={setScroller} className="h-full overflow-auto">
          <div className="relative" style={{ width: left + scale.width, height: headerHeight + rows.length * rowHeight }}>
            <div className="sticky top-0 z-20 flex border-b border-border bg-background" style={{ width: left + scale.width, height: headerHeight }}>
              <GanttTaskListHeader
                width={listWidth}
                columns={shownColumns}
                title={listTitle}
                detailsWidth={cols.length ? paneWidth : undefined}
                onDetailsToggle={cols.length ? () => collapse(!detailsCollapsed) : undefined}
              />
              <GanttTimeHeader scale={scale} isNonWorking={isNonWorking} stickyLeft={left} {...zoom.headerHandlers} />
            </div>
            <GanttBackground scale={scale} rows={rows} dependencies={dependencies} rowHeight={rowHeight} top={headerHeight} left={left} isNonWorking={isNonWorking} today={today} />
            {rows.map((row) => (
              <GanttRow
                key={row.task.id}
                row={row}
                scale={scale}
                top={headerHeight + row.index * rowHeight}
                rowHeight={rowHeight}
                listWidth={listWidth}
                detailsWidth={cols.length ? paneWidth : undefined}
                columns={shownColumns}
                onToggle={toggle}
                onTaskClick={onTaskClick}
                onStatusClick={onStatusClick}
                onTaskContextMenu={onTaskContextMenu}
                dataDate={dataDate ?? (today || now)}
              />
            ))}
          </div>
        </div>
        <GanttDivider
          width={listWidth}
          min={minListWidth}
          max={Math.min(maxListWidth, Math.max(minListWidth, (scroller?.clientWidth ?? maxListWidth) - 120 - paneWidth))}
          reset={listWidthProp}
          label="the task list"
          onChange={setListWidth}
          onCommit={(w) => onListWidthChange?.(w)}
          // with the details folded away this line is where they were: a click brings them back
          onToggle={cols.length && detailsCollapsed ? () => collapse(false) : undefined}
          toggleLabel="show the details"
          resetBlocked={() => Date.now() - lastToggle.current < 600}
        />
        {paneWidth > 0 && (
          <GanttDivider
            at={left}
            width={detailsWidth}
            min={0}
            max={Math.max(minDetailsWidth, (scroller?.clientWidth ?? 900) - 120 - listWidth)}
            reset={fullDetails}
            label="the details (far left: hide them)"
            onToggle={() => collapse(true)}
            toggleLabel="hide the details"
            onChange={setDetailsWidth}
            onCommit={(w) => {
              if (w < minDetailsWidth) {
                setDetailsWidth(lastOpen.current);
                collapse(true);
              } else {
                lastOpen.current = w;
                onDetailsWidthChange?.(w);
              }
            }}
          />
        )}
        </div>
      )}
    </div>
  );
}

/** A draggable edge (task list | details | chart): pointer drag (captured), double-click resets, arrow keys nudge.
 * It sits over the scroller at `at` (default `width`: the panes are pinned to the left, so their edges stay put). */
function GanttDivider({ width, at = width, min, max, reset, label, onChange, onCommit, onToggle, toggleLabel, resetBlocked }: {
  width: number; at?: number; min: number; max: number; reset: number; label: string;
  onChange: (w: number) => void; onCommit: (w: number) => void;
  /** A click (no drag) on the line, or Enter/Space: e.g. fold or unfold the details. Replaces double-click reset. */
  onToggle?: () => void;
  toggleLabel?: string;
  /** Skip a double-click reset (the second click of a click that just toggled the pane next to it). */
  resetBlocked?: () => boolean;
}) {
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [active, setActive] = useState(false);
  const clamp = (w: number) => Math.round(Math.min(max, Math.max(min, w)));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label}`}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title={onToggle ? `Click: ${toggleLabel} · drag: resize ${label}` : `Drag to resize ${label} (double-click: default width)`}
      className="group absolute top-0 bottom-0 z-30 flex w-2 -translate-x-1/2 cursor-col-resize touch-none justify-center focus-visible:outline-none"
      style={{ left: at }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width };
        setActive(true);
      }}
      onPointerMove={(e) => {
        if (drag.current) onChange(clamp(drag.current.w + e.clientX - drag.current.x));
      }}
      onPointerUp={(e) => {
        if (!drag.current) return;
        const start = drag.current;
        drag.current = null;
        setActive(false);
        if (onToggle && Math.abs(e.clientX - start.x) < 3) {
          // a click, not a drag: toggle instead of resizing
          onChange(start.w);
          onToggle();
          return;
        }
        const w = clamp(start.w + e.clientX - start.x);
        onChange(w);
        onCommit(w);
      }}
      onDoubleClick={() => {
        if (onToggle || resetBlocked?.()) return;
        const w = clamp(reset);
        onChange(w);
        onCommit(w);
      }}
      onKeyDown={(e) => {
        if (onToggle && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onToggle();
          return;
        }
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const w = clamp(width + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 64 : 16));
        onChange(w);
        onCommit(w);
      }}
    >
      <span className={cn("h-full w-px transition-colors group-hover:bg-foreground/40 group-focus-visible:bg-foreground/60", active ? "bg-foreground/60" : "bg-transparent")} />
    </div>
  );
}
