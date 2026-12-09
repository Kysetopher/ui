import { useMemo } from "react";
import { area as d3Area, curveMonotoneX, line as d3Line } from "d3";
import { CHART_COLORS, withAlpha } from "./colors";
import { GraphTooltip, TooltipRow } from "./graph-tooltip";
import { TimeSeriesFrame } from "./time-frame";

export type AreaPoint = {
  x: Date | number | string;
  y: number;
  label?: string;
};

export type AreaChartProps = {
  data: AreaPoint[];
  /** "area" fills under the line; "line" is the line alone. */
  variant?: "area" | "line";
  height?: number;
  /** Follow the host's height instead of `height`. */
  fillHeight?: boolean;
  /** Any CSS colour. Default: the first chart grey. */
  color?: string;
  /** Caption above the y axis; also the tooltip's metric name. */
  yLabel?: string;
  /** Dots on every point (the hovered point always gets one). */
  showPoints?: boolean;
  formatX?: (d: Date) => string;
  formatY?: (v: number) => string;
  className?: string;
};

const fullDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/** One series over time, as a line or a filled area, with a hover guide and tooltip. */
export function AreaChart({ data, variant = "area", height = 240, fillHeight, color = CHART_COLORS[0], yLabel, showPoints = false, formatX, formatY, className }: AreaChartProps) {
  const pts = useMemo(
    () => data.map((d) => ({ date: new Date(d.x), value: Number.isFinite(d.y) ? d.y : 0 })).sort((a, b) => a.date.getTime() - b.date.getTime()),
    [data],
  );
  const dates = useMemo(() => pts.map((p) => p.date), [pts]);
  const yMax = useMemo(() => Math.max(0, ...pts.map((p) => p.value)), [pts]);

  return (
    <TimeSeriesFrame
      dates={dates}
      yMax={yMax}
      height={height}
      fillHeight={fillHeight}
      yLabel={yLabel}
      formatX={formatX}
      formatY={formatY}
      className={className}
      overlay={({ x, y, iw, ih, hover }) => {
        const p = hover != null ? pts[hover] : null;
        if (!p) return null;
        const px = x(p.date);
        const py = y(p.value);
        return (
          <>
            <circle cx={px} cy={py} r={4} fill={color} stroke="var(--color-background)" strokeWidth={2} />
            <GraphTooltip x={px + 8} y={py - 56} width={170} height={70} containerWidth={iw} containerHeight={ih}>
              <div className="font-semibold">{yLabel ?? "Count"}</div>
              <div className="text-muted-foreground">{fullDate(p.date)}</div>
              <TooltipRow label="" value={formatY ? formatY(p.value) : p.value.toLocaleString()} />
            </GraphTooltip>
          </>
        );
      }}
    >
      {({ x, y, ih }) => {
        const line = d3Line<(typeof pts)[number]>().x((d) => x(d.date)).y((d) => y(d.value)).curve(curveMonotoneX)(pts) ?? undefined;
        const fill = d3Area<(typeof pts)[number]>().x((d) => x(d.date)).y0(ih).y1((d) => y(d.value)).curve(curveMonotoneX)(pts) ?? undefined;
        return (
          <>
            {variant === "area" && <path d={fill} fill={withAlpha(color, 0.22)} />}
            <path d={line} fill="none" stroke={color} strokeWidth={2} />
            {showPoints && pts.map((p) => <circle key={p.date.getTime()} cx={x(p.date)} cy={y(p.value)} r={3} fill={color} stroke="var(--color-background)" strokeWidth={1.5} />)}
          </>
        );
      }}
    </TimeSeriesFrame>
  );
}

export default AreaChart;
