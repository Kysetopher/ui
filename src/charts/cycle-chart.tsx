"use client";

import { useId, useMemo, useState } from "react";
import { area as d3Area, curveLinear, line as d3Line, scaleLinear, scaleTime, stack } from "d3";
import { CHART_COLORS, withAlpha } from "./colors";
import { Dot, TooltipRow } from "./graph-tooltip";
import type { StackedRow, StackedSeries } from "./stacked-area-chart";
import { useChartSize } from "./use-chart-size";

export type CycleChartProps = {
  /** Levels (not increments) at each time, stacked bottom to top: `{ x: date, planner: 3.2e9, jobs: 1e8 }`. */
  data: StackedRow[];
  /** The stacked series, bottom to top. Plain strings are fine. */
  series: (StackedSeries | string)[];
  /** The cycle: the x axis runs from its start to its end (the reset), both labelled. */
  start: Date;
  end: Date;
  /** Where "now" sits (a marker line). Default: the current time; hidden when outside the cycle. */
  now?: Date;
  /** The allowance: a dashed line across the cycle. */
  limit?: number;
  limitLabel?: string;
  /** A part that wasn't measured point by point: from the cycle's start to `until` the chart draws a hatched ramp
   *  up to the level at `until` instead of a filled area, so it doesn't pretend to know the shape. */
  estimate?: { until: Date; label?: string };
  /** Dashed lines at points inside the cycle (an earlier reset, a change), each with an optional label. */
  marks?: { at: Date; label?: string }[];
  height?: number;
  formatX?: (d: Date) => string;
  formatY?: (v: number) => string;
  /** Hide the x labels (start, end, now): for a small chart beside other content. */
  compact?: boolean;
  className?: string;
};

const TIP_W = 200;
const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fullDate = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/**
 * Use against an allowance over one cycle (a billing month, a weekly limit): stacked running levels across the whole
 * cycle with its ends labelled, a dashed limit line, a "now" marker, and the empty rest of the cycle still ahead.
 * Series carry their own colour (default: the chart greys, so a monochrome theme tells them apart by shade).
 */
export function CycleChart({ data, series, start, end, now = new Date(), limit, limitLabel, estimate, marks = [], height = 200, formatX = shortDate, formatY, compact, className }: CycleChartProps) {
  const { ref, width, height: h } = useChartSize(height, false, 160);
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/:/g, "");
  const defs = useMemo(() => series.map((s, i) => ({ ...(typeof s === "string" ? { key: s } : s), fallback: CHART_COLORS[i % CHART_COLORS.length] }) as StackedSeries & { fallback: string }), [series]);
  const keys = useMemo(() => defs.map((s) => s.key), [defs]);
  const colorOf = (k: string) => defs.find((s) => s.key === k)?.color ?? defs.find((s) => s.key === k)?.fallback ?? CHART_COLORS[0];

  // rows sorted by time, starting from zero at the cycle's start
  const rows = useMemo(() => {
    const out = data
      .map((r) => ({ date: new Date(r.x), v: Object.fromEntries(keys.map((k) => [k, typeof r[k] === "number" ? (r[k] as number) : 0])) as Record<string, number> }))
      .filter((r) => r.date >= start && r.date <= end)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    if (!out.length || out[0].date > start) out.unshift({ date: start, v: Object.fromEntries(keys.map((k) => [k, 0])) });
    return out;
  }, [data, keys, start, end]);
  const layers = useMemo(() => stack<(typeof rows)[number], string>().keys(keys).value((d, k) => d.v[k] ?? 0)(rows), [rows, keys]);
  const top = Math.max(0, ...layers.flatMap((l) => l.map((p) => p[1])));

  const margin = { top: 14, right: 1, bottom: compact ? 2 : 22, left: 1 };
  const iw = Math.max(0, width - margin.left - margin.right);
  const ih = Math.max(0, h - margin.top - margin.bottom);
  const x = useMemo(() => scaleTime<number, number>().domain([start, end]).range([0, iw]), [start, end, iw]);
  const y = useMemo(() => scaleLinear<number, number>().domain([0, Math.max(top, limit ?? 0, 1e-9) * 1.08]).range([ih, 0]), [top, limit, ih]);

  const a = d3Area<(typeof layers)[number][number]>().x((p) => x(p.data.date)).y0((p) => y(p[0])).y1((p) => y(p[1])).curve(curveLinear);
  const l = d3Line<(typeof layers)[number][number]>().x((p) => x(p.data.date)).y((p) => y(p[1])).curve(curveLinear);
  const split = estimate ? Math.max(0, Math.min(iw, x(estimate.until))) : 0;
  const nowX = now >= start && now <= end ? x(now) : null;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const t = x.invert(e.clientX - box.left).getTime();
    let best = 0;
    rows.forEach((r, i) => Math.abs(r.date.getTime() - t) < Math.abs(rows[best].date.getTime() - t) && (best = i));
    setHover((h) => (h === best ? h : best)); // re-render only when the hovered point changes
  };
  const row = hover != null ? rows[hover] : null;
  const fmt = (v: number) => (formatY ? formatY(v) : v.toLocaleString());
  const label = (text: string, px: number, anchor: "start" | "middle" | "end") => (
    <text x={px} y={ih + 15} textAnchor={anchor} fill="var(--color-muted-foreground)" fontSize={11}>
      {text}
    </text>
  );

  return (
    <div ref={ref} className={`relative w-full ${className ?? ""}`}>
      <svg width={width} height={h} role="img" aria-label={`${shortDate(start)} to ${shortDate(end)}: ${fmt(top)}${limit != null ? ` of ${fmt(limit)}` : ""}`}>
        <defs>
          <pattern id={`hatch-${uid}`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={6} stroke="var(--color-muted-foreground)" strokeWidth={1.5} strokeOpacity={0.6} />
          </pattern>
          <clipPath id={`est-${uid}`}>
            <rect x={0} y={-margin.top} width={split} height={h} />
          </clipPath>
          <clipPath id={`real-${uid}`}>
            <rect x={split} y={-margin.top} width={Math.max(0, iw - split)} height={h} />
          </clipPath>
        </defs>
        <g transform={`translate(${margin.left},${margin.top})`}>
          <g clipPath={estimate ? `url(#real-${uid})` : undefined}>
            {layers.map((ly) => (
              <g key={ly.key}>
                <path d={a(ly) ?? undefined} fill={withAlpha(colorOf(ly.key), 0.7)} />
                <path d={l(ly) ?? undefined} fill="none" stroke={colorOf(ly.key)} strokeWidth={1.5} />
              </g>
            ))}
          </g>
          {estimate && split > 0 && (
            <g clipPath={`url(#est-${uid})`}>
              <path d={a(layers[layers.length - 1].map((p) => Object.assign([0, p[1]], { data: p.data }) as typeof p)) ?? undefined} fill={`url(#hatch-${uid})`} />
              <path d={l(layers[layers.length - 1]) ?? undefined} fill="none" stroke="var(--color-muted-foreground)" strokeDasharray="3 3" />
              {estimate.label && !compact && split > 70 && (
                <text x={split / 2} y={ih - 6} textAnchor="middle" fill="var(--color-muted-foreground)" fontSize={11}>
                  {estimate.label}
                </text>
              )}
            </g>
          )}
          {limit != null && (
            <g>
              <line x1={0} x2={iw} y1={y(limit)} y2={y(limit)} stroke="var(--color-foreground)" strokeOpacity={0.7} strokeDasharray="6 4" />
              {limitLabel && (
                <text x={4} y={y(limit) - 5} fill="var(--color-muted-foreground)" fontSize={11}>
                  {limitLabel}
                </text>
              )}
            </g>
          )}
          <line x1={0} x2={iw} y1={ih} y2={ih} stroke="var(--color-border)" />
          {marks.map((m) => (
            <g key={m.at.getTime()}>
              <line x1={x(m.at)} x2={x(m.at)} y1={-4} y2={ih} stroke="var(--color-muted-foreground)" strokeDasharray="3 3" />
              {m.label && !compact && label(m.label, x(m.at), "middle")}
            </g>
          ))}
          {nowX != null && (
            <g>
              <line x1={nowX} x2={nowX} y1={-4} y2={ih} stroke="var(--color-muted-foreground)" />
              {!compact && nowX > 60 && nowX < iw - 70 && marks.every((m) => Math.abs(x(m.at) - nowX) > 60) && label("now", nowX, "middle")}
            </g>
          )}
          {!compact && label(formatX(start), 0, "start")}
          {!compact && label(formatX(end), iw, "end")}
          <rect x={0} y={0} width={iw} height={ih} fill="transparent" pointerEvents="all" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
          {row && (
            <>
              <line x1={x(row.date)} x2={x(row.date)} y1={0} y2={ih} stroke="var(--color-muted-foreground)" strokeDasharray="3 3" pointerEvents="none" />
            </>
          )}
        </g>
      </svg>
      {/* The tooltip is plain HTML over the chart, not an SVG foreignObject: WebKitGTK (the Tauri apps) leaves ghost
          copies of a moving foreignObject behind. */}
      {row && (
        <div
          className="pointer-events-none absolute rounded-md bg-popover p-2 text-[11px] text-popover-foreground shadow-popup"
          style={{ top: margin.top + 4, width: TIP_W, ...(margin.left + x(row.date) + 8 + TIP_W <= width ? { left: margin.left + x(row.date) + 8 } : { left: Math.max(0, margin.left + x(row.date) - 8 - TIP_W) }) }}
        >
          <div className="font-semibold">{fullDate(row.date)}</div>
          {defs.map((s) => (
            <TooltipRow key={s.key} marker={s.marker ?? <Dot color={colorOf(s.key)} />} label={s.label ?? s.key} value={fmt(row.v[s.key] ?? 0)} />
          ))}
          {defs.length > 1 && <TooltipRow label="Total" value={fmt(keys.reduce((n, k) => n + (row.v[k] ?? 0), 0))} />}
        </div>
      )}
    </div>
  );
}

export default CycleChart;
