"use client";

import { format } from "date-fns";
import { useRef, useState, type PointerEvent } from "react";
import { cn } from "../../lib/cn";
import { DAY_MS, type GanttScale } from "./time-scale";
import type { GanttEditing, GanttRow } from "./types";
import { GanttLinkHandle } from "./gantt-link";

type BarProps = {
  row: GanttRow;
  scale: GanttScale;
  rowHeight: number;
  onClick?: () => void;
  /** The data date: actual work is drawn up to it while a task is in progress. */
  dataDate?: Date;
  /** Dragging: move, resize, link (see GanttEditing). */
  editing?: GanttEditing;
};

const DRAG_PX = 3; // less than this is a click, not a drag
const canEditRow = (row: GanttRow, editing?: GanttEditing) => !!editing && !row.hasChildren && !row.task.done && (editing.canEdit?.(row) ?? true);

/** A bar's drag: `mode` move (the body) or resize (its right edge); `dx` px so far. The click that ends a drag is eaten. */
function useBarDrag(row: GanttRow, scale: GanttScale, editing?: GanttEditing) {
  const [drag, setDrag] = useState<{ mode: "move" | "resize"; dx: number } | null>(null);
  const state = useRef<{ mode: "move" | "resize"; x: number; moved: boolean } | null>(null);
  const eat = useRef(false);
  const handlers = (mode: "move" | "resize") => ({
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      state.current = { mode, x: e.clientX, moved: false };
    },
    onPointerMove: (e: PointerEvent) => {
      const s = state.current;
      if (!s) return;
      const dx = e.clientX - s.x;
      if (Math.abs(dx) >= DRAG_PX) s.moved = true;
      if (s.moved) setDrag({ mode: s.mode, dx });
    },
    onPointerUp: (e: PointerEvent) => {
      const s = state.current;
      state.current = null;
      setDrag(null);
      if (!s?.moved) return;
      eat.current = true;
      window.setTimeout(() => (eat.current = false), 0);
      const ms = ((e.clientX - s.x) / scale.dayWidth) * DAY_MS;
      if (s.mode === "move" && row.start) void editing?.onBarMove?.(row, new Date(row.start.getTime() + ms));
      if (s.mode === "resize" && row.end) void editing?.onBarResize?.(row, new Date(row.end.getTime() + ms));
    },
    onPointerCancel: () => {
      state.current = null;
      setDrag(null);
    },
  });
  return { drag, handlers, eaten: () => eat.current };
}

const when = (d: Date | null) => (d ? format(d, "EEE MMM d HH:mm") : "");
const tooltipOf = (row: GanttRow) => row.task.tooltip ?? `${row.task.name}: ${when(row.start)}${row.milestone ? "" : ` → ${when(row.end)}`}`;

/** The part of a bar that is actual work: from the actual start to the actual finish, or to the data date. */
function actualSpan(row: GanttRow, dataDate?: Date): [Date, Date] | null {
  if (!row.actualStart) return null;
  const end = row.actualEnd ?? (dataDate && row.end ? new Date(Math.min(dataDate.getTime(), row.end.getTime())) : dataDate);
  return end && end > row.actualStart ? [row.actualStart, end] : null;
}

/** A task's bar: actual work (before the data date) solid, the forecast after it in the task colour; without
 * actuals, its percent done shaded in. */
export function GanttTaskBar({ row, scale, rowHeight, onClick, dataDate, editing }: BarProps) {
  const { drag, handlers, eaten } = useBarDrag(row, scale, editing);
  if (!row.start) return null;
  const movable = canEditRow(row, editing) && !!editing?.onBarMove;
  const resizable = canEditRow(row, editing) && !!editing?.onBarResize;
  const shift = drag?.mode === "move" ? drag.dx : 0;
  const grow = drag?.mode === "resize" ? drag.dx : 0;
  const left = scale.x(row.start) + shift;
  const right = (row.end ? scale.x(row.end) : scale.x(row.start)) + shift + grow;
  const { critical, done, percentDone = 0 } = row.task;
  const actual = actualSpan(row, dataDate);
  return (
    <>
    <button
      type="button"
      data-gantt-bar={row.task.id}
      onClick={() => !eaten() && onClick?.()}
      className={cn("absolute h-4 overflow-hidden rounded-sm transition-[filter] hover:brightness-110 active:brightness-90 active:transition-none", critical ? "bg-destructive" : "bg-primary", done && "opacity-60", movable && "touch-none cursor-grab", drag && "cursor-grabbing brightness-110")}
      style={{ left, width: Math.max(right - left, 3), top: rowHeight / 2 - 8 }}
      title={drag ? undefined : tooltipOf(row)}
      {...(movable ? handlers("move") : {})}
    >
      {resizable && <span aria-hidden="true" title="Drag to set its length" className="absolute inset-y-0 right-0 z-10 w-1.5 cursor-ew-resize touch-none bg-foreground/0 hover:bg-foreground/40" {...handlers("resize")} />}
      {actual ? (
        <span className="absolute inset-y-0 bg-foreground/60" style={{ left: scale.x(actual[0]) - left, width: Math.max(scale.x(actual[1]) - scale.x(actual[0]), 1) }} />
      ) : (
        percentDone > 0 && <span className="block h-full bg-black/25" style={{ width: `${Math.min(percentDone, 1) * 100}%` }} />
      )}
    </button>
      {drag && <DragTip row={row} scale={scale} dx={drag.dx} mode={drag.mode} left={left} top={rowHeight / 2 - 26} />}
    </>
  );
}

/** What a drag in progress would set, above the bar. */
function DragTip({ row, scale, dx, mode, left, top }: { row: GanttRow; scale: GanttScale; dx: number; mode: "move" | "resize"; left: number; top: number }) {
  const base = mode === "move" ? row.start : row.end;
  if (!base) return null;
  const at = new Date(base.getTime() + (dx / scale.dayWidth) * DAY_MS);
  return (
    <span className="pointer-events-none absolute z-20 whitespace-nowrap rounded-sm bg-popover px-1 text-xs text-popover-foreground shadow" style={{ left, top }}>
      {mode === "move" ? "not before " : "ends "}
      {when(at)}
    </span>
  );
}

/** The baseline: a thin bar under the task's bar, where the saved plan had it. */
export function GanttBaselineBar({ row, scale, rowHeight }: Omit<BarProps, "onClick">) {
  if (!row.baselineStart) return null;
  const left = scale.x(row.baselineStart);
  const right = row.baselineEnd ? scale.x(row.baselineEnd) : left;
  const when2 = `${when(row.baselineStart)}${row.baselineEnd && !row.milestone ? ` → ${when(row.baselineEnd)}` : ""}`;
  return (
    <div
      className="absolute h-1 rounded-sm bg-foreground/35"
      style={{ left, width: Math.max(right - left, 3), top: rowHeight / 2 + 9 }}
      title={`Baseline: ${when2}`}
    />
  );
}

/** A summary: a thin bracket over its children's span. */
export function GanttSummaryBar({ row, scale, rowHeight, onClick }: BarProps) {
  if (!row.start) return null;
  const left = scale.x(row.start);
  const right = row.end ? scale.x(row.end) : left;
  return (
    <div
      onClick={onClick}
      className={cn("absolute h-2 rounded-sm transition-[filter] hover:brightness-110 active:brightness-90 active:transition-none", row.task.critical ? "bg-destructive" : "bg-foreground/70")}
      style={{ left, width: Math.max(right - left, 2), top: rowHeight / 2 - 4 }}
      title={tooltipOf(row)}
    />
  );
}

/** A milestone: a diamond at its date. */
export function GanttMilestone({ row, scale, rowHeight, onClick, editing }: BarProps) {
  const { drag, handlers, eaten } = useBarDrag(row, scale, editing);
  if (!row.start) return null;
  const movable = canEditRow(row, editing) && !!editing?.onBarMove;
  return (
    <>
    <button
      type="button"
      data-gantt-bar={row.task.id}
      {...(movable ? handlers("move") : {})}
      onClick={() => !eaten() && onClick?.()}
      className={cn("absolute size-3 rotate-45 transition-[filter] hover:brightness-110 active:brightness-90 active:transition-none", row.task.critical ? "bg-destructive" : "bg-primary", row.task.done && "opacity-50")}
      style={{ left: scale.x(row.start) - 6 + (drag?.dx ?? 0), top: rowHeight / 2 - 6 }}
      title={drag ? undefined : tooltipOf(row)}
    />
      {drag && <DragTip row={row} scale={scale} dx={drag.dx} mode="move" left={scale.x(row.start) + drag.dx} top={rowHeight / 2 - 26} />}
    </>
  );
}

/** Total slack: a thin tail from the end of the bar to the latest finish. */
export function GanttSlackTail({ row, scale, rowHeight }: Omit<BarProps, "onClick">) {
  if (!row.end || !row.slackEnd) return null;
  const right = scale.x(row.end);
  const end = scale.x(row.slackEnd);
  if (end <= right + 1) return null;
  return <div className="absolute h-1 bg-muted-foreground/50" style={{ left: right, width: end - right, top: rowHeight / 2 - 2 }} />;
}

/** Whichever of the above the row needs. */
export function GanttRowBar(props: BarProps) {
  const { row, scale } = props;
  const bar = row.hasChildren ? (
    <GanttSummaryBar {...props} />
  ) : row.milestone ? (
    <GanttMilestone {...props} />
  ) : (
    <>
      <GanttSlackTail {...props} />
      <GanttTaskBar {...props} />
    </>
  );
  const link = canEditRow(row, props.editing) && props.editing?.onLink && row.start ? <GanttLinkHandle row={row} scale={scale} rowHeight={props.rowHeight} editing={props.editing} /> : null;
  return (
    <>
      <GanttBaselineBar {...props} />
      {bar}
      {link}
    </>
  );
}
