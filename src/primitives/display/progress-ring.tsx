import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type ProgressRingSegment = {
  value: number;
  /** Any CSS colour (a token, e.g. `var(--color-destructive)`). Default: the primary. */
  color?: string;
  label?: string;
};

export type ProgressRingProps = {
  /** Sections laid end to end clockwise from the top (e.g. done, in progress, overdue, late). */
  segments: ProgressRingSegment[];
  /** What a full ring is (anything past it is cut off). */
  total: number;
  /** px (default 16: fits a table or task-list row). */
  size?: number;
  strokeWidth?: number;
  /** Any CSS colour behind the segments. */
  trackColor?: string;
  /** Hover text; default: each labelled segment's share. */
  title?: string;
  /** Shown right of the ring (e.g. the percentage). */
  children?: ReactNode;
  className?: string;
};

/** A small segmented donut for one row's progress: square ends so thin sections stay exact at icon size. For a
 * large usage gauge with a centre label and overflow ring, use RingGauge (@chris/ui/charts). */
export function ProgressRing({ segments, total, size = 16, strokeWidth = 3, trackColor = "var(--color-muted)", title, children, className }: ProgressRingProps) {
  const c = size / 2;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  let pos = 0;
  const arcs = segments.map((s, i) => {
    const length = total > 0 ? Math.max(0, Math.min(s.value / total, 1 - pos)) : 0;
    const arc = { i, start: pos, length };
    pos += length;
    return arc;
  });
  const hover =
    title ??
    segments
      .filter((s) => s.label && s.value > 0)
      .map((s) => `${s.label}: ${Math.round((s.value / (total || 1)) * 100)}%`)
      .join(" · ");
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} title={hover || undefined}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90" aria-hidden="true">
        <circle cx={c} cy={c} r={r} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
        {arcs.map((a) =>
          a.length > 0 ? (
            <circle
              key={a.i}
              cx={c}
              cy={c}
              r={r}
              fill="none"
              stroke={segments[a.i].color ?? "var(--color-primary)"}
              strokeWidth={strokeWidth}
              strokeDasharray={`${a.length * circ} ${circ}`}
              strokeDashoffset={-a.start * circ}
            />
          ) : null,
        )}
      </svg>
      {children}
    </span>
  );
}
