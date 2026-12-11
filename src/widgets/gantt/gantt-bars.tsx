import { format } from "date-fns";
import { cn } from "../../lib/cn";
import type { GanttScale } from "./time-scale";
import type { GanttRow } from "./types";

type BarProps = { row: GanttRow; scale: GanttScale; rowHeight: number; onClick?: () => void };

const when = (d: Date | null) => (d ? format(d, "EEE MMM d HH:mm") : "");
const tooltipOf = (row: GanttRow) => row.task.tooltip ?? `${row.task.name}: ${when(row.start)}${row.milestone ? "" : ` → ${when(row.end)}`}`;

/** A task's bar, with its percent done shaded in. */
export function GanttTaskBar({ row, scale, rowHeight, onClick }: BarProps) {
  if (!row.start) return null;
  const left = scale.x(row.start);
  const right = row.end ? scale.x(row.end) : left;
  const { critical, done, percentDone = 0 } = row.task;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("absolute h-4 overflow-hidden rounded-sm", critical ? "bg-destructive" : "bg-primary", done && "opacity-50")}
      style={{ left, width: Math.max(right - left, 3), top: rowHeight / 2 - 8 }}
      title={tooltipOf(row)}
    >
      {percentDone > 0 && <span className="block h-full bg-black/25" style={{ width: `${Math.min(percentDone, 1) * 100}%` }} />}
    </button>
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
      className={cn("absolute h-2 rounded-sm", row.task.critical ? "bg-destructive" : "bg-foreground/70")}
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
      className={cn("absolute size-3 rotate-45", row.task.critical ? "bg-destructive" : "bg-primary", row.task.done && "opacity-50")}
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
  if (row.hasChildren) return <GanttSummaryBar {...props} />;
  if (row.milestone) return <GanttMilestone {...props} />;
  return (
    <>
      <GanttSlackTail {...props} />
      <GanttTaskBar {...props} />
    </>
  );
}
