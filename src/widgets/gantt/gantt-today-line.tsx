import type { GanttScale } from "./time-scale";

export type GanttTodayLineProps = { scale: GanttScale; height: number; date?: Date };

/** A dashed line at now (or `date`). SVG. */
export function GanttTodayLine({ scale, height, date = new Date() }: GanttTodayLineProps) {
  const x = scale.x(date);
  if (x < 0 || x > scale.width) return null;
  return <line x1={x} x2={x} y1={0} y2={height} className="stroke-primary" strokeWidth={1.5} strokeDasharray="3 3" />;
}
