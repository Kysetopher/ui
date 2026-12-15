"use client";

import { useMemo, type ReactNode } from "react";
import { area as d3Area, curveMonotoneX, stack } from "d3";
import { CHART_COLORS, withAlpha } from "./colors";
import { Dot, GraphTooltip, TooltipRow } from "./graph-tooltip";
import { TimeSeriesFrame } from "./time-frame";

export type StackedSeries = {
  key: string;
  /** Shown in the tooltip. Default: the key. */
  label?: string;
  /** Any CSS colour. Default: cycles the chart greys. */
  color?: string;
  /** Replaces the colour dot in the tooltip: a flag, an `<Icon>`, anything small. */
  marker?: ReactNode;
};

/** One row per date: `{ x: "2026-03-01", web: 12, api: 4 }`. */
export type StackedRow = { x: Date | string | number } & Record<string, unknown>;

export type StackedAreaChartProps = {
  data: StackedRow[];
  /** The stacked series, bottom to top. Plain strings are fine. */
  series: (StackedSeries | string)[];
  height?: number;
  fillHeight?: boolean;
  yLabel?: string;
  /** Hide tooltip rows at or below this value. Default 0 (hide zeros). */
  tooltipMin?: number;
  formatX?: (d: Date) => string;
  formatY?: (v: number) => string;
  className?: string;
};

const fullDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/** Several series stacked over time. Built on the same frame as AreaChart; series carry their own colour, label and tooltip marker. */
export function StackedAreaChart({ data, series, height = 240, fillHeight, yLabel, tooltipMin = 0, formatX, formatY, className }: StackedAreaChartProps) {
  const defs = useMemo(() => series.map((s, i) => ({ ...(typeof s === "string" ? { key: s } : s), fallback: CHART_COLORS[i % CHART_COLORS.length] }) as StackedSeries & { fallback: string }), [series]);
  const keys = useMemo(() => defs.map((s) => s.key), [defs]);

  const rows = useMemo(() => {
    const byTime = new Map<number, Record<string, number | Date> & { date: Date }>();
    for (const r of data) {
      const date = new Date(r.x);
      const row = byTime.get(date.getTime()) ?? ({ date } as Record<string, number | Date> & { date: Date });
      for (const k of keys) if (typeof r[k] === "number") row[k] = r[k] as number;
      byTime.set(date.getTime(), row);
    }
    return [...byTime.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [data, keys]);

  const layers = useMemo(() => stack<(typeof rows)[number], string>().keys(keys).value((d, k) => (typeof d[k] === "number" ? (d[k] as number) : 0))(rows), [keys, rows]);
  const dates = useMemo(() => rows.map((r) => r.date), [rows]);
  const yMax = useMemo(() => Math.max(0, ...layers.flatMap((l) => l.map((p) => p[1]))), [layers]);
  const colorOf = (k: string) => defs.find((s) => s.key === k)?.color ?? defs.find((s) => s.key === k)?.fallback ?? CHART_COLORS[0];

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
        const row = hover != null ? rows[hover] : null;
        if (!row) return null;
        const shown = defs.filter((s) => ((row[s.key] as number) ?? 0) > tooltipMin);
        const total = defs.reduce((sum, s) => sum + ((row[s.key] as number) ?? 0), 0);
        const px = x(row.date);
        return (
          <GraphTooltip x={px + 8} y={y(total) - 64} width={190} height={Math.max(72, 28 + shown.length * 18)} containerWidth={iw} containerHeight={ih}>
            <div className="font-semibold">{fullDate(row.date)}</div>
            {shown.map((s) => (
              <TooltipRow key={s.key} marker={s.marker ?? <Dot color={colorOf(s.key)} />} label={s.label ?? s.key} value={(row[s.key] as number).toLocaleString()} />
            ))}
          </GraphTooltip>
        );
      }}
    >
      {({ x, y }) => {
        const a = d3Area<(typeof layers)[number][number]>().x((p) => x((p.data as { date: Date }).date)).y0((p) => y(p[0])).y1((p) => y(p[1])).curve(curveMonotoneX);
        return (
          <>
            {layers.map((l) => (
              <path key={l.key} d={a(l) ?? undefined} fill={withAlpha(colorOf(l.key), 0.45)} stroke={colorOf(l.key)} strokeWidth={1} />
            ))}
          </>
        );
      }}
    </TimeSeriesFrame>
  );
}

export default StackedAreaChart;
