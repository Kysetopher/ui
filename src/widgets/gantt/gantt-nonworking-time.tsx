import type { GanttScale } from "./time-scale";

export type GanttNonWorkingTimeProps = { scale: GanttScale; height: number; isNonWorking: (d: Date) => boolean };

/** Shades the non-working days (weekends by default) down the timeline. SVG; place inside the background layer. */
export function GanttNonWorkingTime({ scale, height, isNonWorking }: GanttNonWorkingTimeProps) {
  return (
    <g>
      {Array.from({ length: scale.days }, (_, i) =>
        isNonWorking(scale.day(i)) ? <rect key={i} x={i * scale.dayWidth} y={0} width={scale.dayWidth} height={height} className="fill-muted/40" /> : null,
      )}
    </g>
  );
}
