import type { ReactNode } from "react";
import { GanttDependencies } from "./gantt-dependencies";
import { GanttNonWorkingTime } from "./gantt-nonworking-time";
import { GanttTodayLine } from "./gantt-today-line";
import type { GanttScale } from "./time-scale";
import type { GanttDependency, GanttRow } from "./types";

export type GanttBackgroundProps = {
  scale: GanttScale;
  rows: GanttRow[];
  dependencies: GanttDependency[];
  rowHeight: number;
  top: number;
  left: number;
  isNonWorking: (d: Date) => boolean;
  today?: Date | false;
  /** Each row's top and the rows' whole height, when rows differ in height (see GanttDependencies). */
  tops?: number[];
  height?: number;
  /** More SVG drawn over the links (e.g. deadlines, a baseline). */
  children?: ReactNode;
};

/** The layer under the bars: non-working days, the today line and the dependency arrows. */
export function GanttBackground({ scale, rows, dependencies, rowHeight, top, left, isNonWorking, today, tops, height: heightProp, children }: GanttBackgroundProps) {
  const height = heightProp ?? rows.length * rowHeight;
  return (
    <svg className="pointer-events-none absolute" style={{ left, top }} width={scale.width} height={height}>
      <GanttNonWorkingTime scale={scale} height={height} isNonWorking={isNonWorking} />
      {today !== false && <GanttTodayLine scale={scale} height={height} date={today} />}
      <GanttDependencies scale={scale} rows={rows} dependencies={dependencies} rowHeight={rowHeight} tops={tops} />
      {children}
    </svg>
  );
}
