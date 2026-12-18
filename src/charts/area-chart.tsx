"use client";

import { useMemo } from "react";
import { area as d3Area, curveMonotoneX, line as d3Line } from "d3";
import { CHART_COLORS, withAlpha } from "./colors";
import { Dot, GraphTooltip, TooltipRow } from "./graph-tooltip";
import { TimeSeriesFrame } from "./time-frame";

export type AreaPoint = {
  x: Date | number | string;
  y: number;
  label?: string;
};

export type AreaSeries = {
  id: string;
  /** Shown in the legend and tooltip. Default: the id. */
  label?: string;
  /** Any CSS colour. Default: cycles the chart greys. */
  color?: string;
  data: AreaPoint[];
};

type Shared = {
  /** "area" fills under each line; "line" is lines alone. */
  variant?: "area" | "line";
  height?: number;
  /** Follow the host's height instead of `height`. */
  fillHeight?: boolean;
  /** Caption above the y axis; also the tooltip's metric name for a single series. */
  yLabel?: string;
  /** Dots on every point (the hovered point always gets one). */
  showPoints?: boolean;
  /** Legend under the chart (default: shown when there is more than one series). */
  legend?: boolean;
  formatX?: (d: Date) => string;
  formatY?: (v: number) => string;
  className?: string;
};

export type AreaChartProps = Shared &
  (
    | {
        /** One series. */
        data: AreaPoint[];
        color?: string;
        series?: undefined;
      }
    | {
        /** Several series on one time axis (the multi-line chart). */
        series: AreaSeries[];
        data?: undefined;
        color?: undefined;
      }
  );

const fullDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/** One or several series over time, as lines or filled areas, with a hover guide and a tooltip listing every series at that date. */
export function AreaChart(props: AreaChartProps) {
  const { variant = "area", height = 240, fillHeight, yLabel, showPoints = false, formatX, formatY, className } = props;
  const list: AreaSeries[] = useMemo(() => (props.series ?? [{ id: "value", label: yLabel, color: props.color, data: props.data ?? [] }]), [props.series, props.data, props.color, yLabel]);
  const multi = !!props.series;
  const showLegend = props.legend ?? (multi && list.length > 1);

  const prepared = useMemo(
    () =>
      list.map((s, i) => ({
        id: s.id,
        label: s.label ?? s.id,
        color: s.color ?? CHART_COLORS[i % CHART_COLORS.length],
        pts: s.data.map((d) => ({ date: new Date(d.x), value: Number.isFinite(d.y) ? d.y : 0 })).sort((a, b) => a.date.getTime() - b.date.getTime()),
      })),
    [list],
  );
  const dates = useMemo(() => {
    const set = new Map<number, Date>();
    prepared.forEach((s) => s.pts.forEach((p) => set.set(p.date.getTime(), p.date)));
    return [...set.values()].sort((a, b) => a.getTime() - b.getTime());
  }, [prepared]);
  const yMax = useMemo(() => Math.max(0, ...prepared.flatMap((s) => s.pts.map((p) => p.value))), [prepared]);
  /** The hovered date and each series' point on it (null when nothing is hovered or no series has a point there). */
  const at = (hover: number | null) => {
    const date = hover != null ? dates[hover] : null;
    if (!date) return null;
    const rows = prepared.map((s) => ({ s, p: s.pts.find((p) => p.date.getTime() === date.getTime()) })).filter((r) => r.p);
    return rows.length ? { date, rows } : null;
  };

  return (
    <div className="w-full">
      <TimeSeriesFrame
        dates={dates}
        yMax={yMax}
        height={height}
        fillHeight={fillHeight}
        yLabel={yLabel}
        formatX={formatX}
        formatY={formatY}
        className={className}
        overlay={({ x, y, hover }) => {
          const hit = at(hover);
          if (!hit) return null;
          return (
            <>
              {hit.rows.map(({ s, p }) => (
                <circle key={s.id} cx={x(hit.date)} cy={y(p!.value)} r={4} fill={s.color} stroke="var(--color-background)" strokeWidth={2} />
              ))}
            </>
          );
        }}
        tooltip={({ x, y, iw, ih, hover }) => {
          const hit = at(hover);
          if (!hit) return null;
          const top = Math.min(...hit.rows.map((r) => y(r.p!.value)));
          return (
            <GraphTooltip x={x(hit.date) + 8} y={top - 56} width={190} containerWidth={iw} containerHeight={ih}>
              <div className="font-semibold">{multi ? fullDate(hit.date) : (yLabel ?? "Count")}</div>
              {!multi && <div className="text-muted-foreground">{fullDate(hit.date)}</div>}
              {hit.rows.map(({ s, p }) => (
                <TooltipRow key={s.id} marker={multi ? <Dot color={s.color} /> : undefined} label={multi ? s.label : ""} value={formatY ? formatY(p!.value) : p!.value.toLocaleString()} />
              ))}
            </GraphTooltip>
          );
        }}
      >
        {({ x, y, ih }) => (
          <>
            {prepared.map((s) => {
              const line = d3Line<(typeof s.pts)[number]>().x((d) => x(d.date)).y((d) => y(d.value)).curve(curveMonotoneX)(s.pts) ?? undefined;
              const fill = d3Area<(typeof s.pts)[number]>().x((d) => x(d.date)).y0(ih).y1((d) => y(d.value)).curve(curveMonotoneX)(s.pts) ?? undefined;
              return (
                <g key={s.id}>
                  {variant === "area" && <path d={fill} fill={withAlpha(s.color, multi ? 0.12 : 0.22)} />}
                  <path d={line} fill="none" stroke={s.color} strokeWidth={2} />
                  {showPoints && s.pts.map((p) => <circle key={p.date.getTime()} cx={x(p.date)} cy={y(p.value)} r={3} fill={s.color} stroke="var(--color-background)" strokeWidth={1.5} />)}
                </g>
              );
            })}
          </>
        )}
      </TimeSeriesFrame>
      {showLegend && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {prepared.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <Dot color={s.color} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default AreaChart;
