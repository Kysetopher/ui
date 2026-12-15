"use client";

import { format } from "date-fns";
import { cn } from "../../lib/cn";
import type { GanttScale } from "./time-scale";
import type { GanttRow } from "./types";

type BarProps = {
  row: GanttRow;
  scale: GanttScale;
  rowHeight: number;
  onClick?: () => void;
  /** The data date: actual work is drawn up to it while a task is in progress. */
  dataDate?: Date;
};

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
export function GanttTaskBar({ row, scale, rowHeight, onClick, dataDate }: BarProps) {
  if (!row.start) return null;
  const left = scale.x(row.start);
  const right = row.end ? scale.x(row.end) : left;
  const { critical, done, percentDone = 0 } = row.task;
  const actual = actualSpan(row, dataDate);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("absolute h-4 overflow-hidden rounded-sm transition-[filter] hover:brightness-110 active:brightness-90 active:transition-none", critical ? "bg-destructive" : "bg-primary", done && "opacity-60")}
      style={{ left, width: Math.max(right - left, 3), top: rowHeight / 2 - 8 }}
      title={tooltipOf(row)}
    >
      {actual ? (
        <span className="absolute inset-y-0 bg-foreground/60" style={{ left: scale.x(actual[0]) - left, width: Math.max(scale.x(actual[1]) - scale.x(actual[0]), 1) }} />
      ) : (
        percentDone > 0 && <span className="block h-full bg-black/25" style={{ width: `${Math.min(percentDone, 1) * 100}%` }} />
      )}
    </button>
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
export function GanttMilestone({ row, scale, rowHeight, onClick }: BarProps) {
  if (!row.start) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("absolute size-3 rotate-45 transition-[filter] hover:brightness-110 active:brightness-90 active:transition-none", row.task.critical ? "bg-destructive" : "bg-primary", row.task.done && "opacity-50")}
      style={{ left: scale.x(row.start) - 6, top: rowHeight / 2 - 6 }}
      title={tooltipOf(row)}
    />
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
  const { row } = props;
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
  return (
    <>
      <GanttBaselineBar {...props} />
      {bar}
    </>
  );
}
