"use client";

import { useId, useMemo, useState } from "react";
import { area as d3Area, curveLinear, line as d3Line, scaleLinear, scaleTime, stack } from "d3";
import { CHART_COLORS, withAlpha } from "./colors";
import { ChartLayer, Dot, GraphTooltip, TooltipRow } from "./graph-tooltip";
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
  /** Past the limit: the part of the stack above `limit` hatched in the destructive colour with a destructive top edge,
   *  and the limit line and label turn destructive once the latest total crosses it. Default true. */
  overLimit?: boolean;
  /** Where the cycle is heading: a dashed line from now's total to the cycle's end. `true` projects the rate so far
   *  (once a twentieth of the cycle has passed and something is used); a number is the projected total to draw. */
  pace?: boolean | number;
  /** Label at the pace line's end. Default: "on pace for ~X". */
  paceLabel?: (v: number) => string;
  /** A second dashed line above the limit, such as what an extra allowance reaches. Its colour defaults to muted. */
  ceiling?: { value: number; label?: string; color?: string };
  /** A reset inside the range: the levels drop straight to 0 there and climb again, so the chart can show the
   *  cycle before (from `start`, drawn faded) and this one (to `end`). Pace runs from here. */
  resetAt?: Date;
  /** Label under the reset line. Default "reset". */
  resetLabel?: string;
  /** Called with a series' key when its section is clicked (the band under the pointer). */
  onSeriesClick?: (key: string) => void;
  /** A series to pick out: the others are dimmed (hovering a section picks it out too). */
  selected?: string | null;
  /** Show, in the tooltip, what each series added since the point before (`+N`) beside its level. */
  deltas?: boolean;
  className?: string;
};

type Row = { date: Date; v: Record<string, number>; added: Record<string, number> };

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fullDate = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/**
 * Use against an allowance over one cycle (a billing month, a weekly limit): stacked running levels across the whole
 * cycle with its ends labelled, a dashed limit line, a "now" marker, and the empty rest of the cycle still ahead.
 * Series carry their own colour (default: the chart greys, so a monochrome theme tells them apart by shade).
 */
export function CycleChart({
  data,
  series,
  start,
  end,
  now = new Date(),
  limit,
  limitLabel,
  estimate,
  marks = [],
  height = 200,
  formatX = shortDate,
  formatY,
  compact,
  overLimit = true,
  pace,
  paceLabel,
  ceiling,
  resetAt,
  resetLabel = "reset",
  onSeriesClick,
  selected,
  deltas,
  className,
}: CycleChartProps) {
  const { ref, width, height: h } = useChartSize(height, false, 160);
  const [hover, setHover] = useState<{ seg: number; i: number; key: string | null } | null>(null);
  const uid = useId().replace(/:/g, "");
  const defs = useMemo(() => series.map((s, i) => ({ ...(typeof s === "string" ? { key: s } : s), fallback: CHART_COLORS[i % CHART_COLORS.length] }) as StackedSeries & { fallback: string }), [series]);
  const keys = useMemo(() => defs.map((s) => s.key), [defs]);
  const colorOf = (k: string) => defs.find((s) => s.key === k)?.color ?? defs.find((s) => s.key === k)?.fallback ?? CHART_COLORS[0];

  // The cycles in the range (one, or the one before a reset and this one), each starting from zero, rows sorted by time.
  const reset = resetAt && resetAt > start && resetAt < end ? resetAt : null;
  const segments = useMemo(() => {
    const zero = () => Object.fromEntries(keys.map((k) => [k, 0])) as Record<string, number>;
    const all = data
      .map((r) => ({ date: new Date(r.x), v: Object.fromEntries(keys.map((k) => [k, typeof r[k] === "number" ? (r[k] as number) : 0])) as Record<string, number> }))
      .filter((r) => r.date >= start && r.date <= end)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    const bounds = reset ? [[start, reset], [reset, end]] : [[start, end]];
    return bounds.map(([from, to], si) => {
      const last = si === bounds.length - 1;
      const pts = all.filter((r) => r.date >= from && (last ? r.date <= to : r.date < to));
      if (!pts.length || pts[0].date > from) pts.unshift({ date: from, v: zero() });
      // before a reset, hold the level up to it, so the drop is straight down
      if (!last && pts[pts.length - 1].date < to) pts.push({ date: to, v: { ...pts[pts.length - 1].v } });
      const rows: Row[] = pts.map((r, i) => ({ ...r, added: Object.fromEntries(keys.map((k) => [k, i ? r.v[k] - pts[i - 1].v[k] : r.v[k]])) }));
      return { from, to, current: last, rows };
    });
  }, [data, keys, start, end, reset]);
  const stacks = useMemo(() => segments.map((sg) => stack<Row, string>().keys(keys).value((d, k) => d.v[k] ?? 0)(sg.rows)), [segments, keys]);
  const top = Math.max(0, ...stacks.flatMap((st) => st.flatMap((l) => l.map((p) => p[1]))));
  const totalOf = (r: Row) => keys.reduce((n, k) => n + (r.v[k] ?? 0), 0);

  // Now's total in this cycle, whether it's past the limit, and where it's heading.
  const cur = segments[segments.length - 1];
  const nowIn = now >= start && now <= end;
  const nowRows = cur.rows.filter((r) => r.date <= now);
  const used = nowRows.length ? totalOf(nowRows[nowRows.length - 1]) : 0;
  const over = overLimit && limit != null && used > limit;
  const elapsed = now.getTime() - cur.from.getTime();
  const span = end.getTime() - cur.from.getTime();
  const projected =
    typeof pace === "number" ? pace : pace && nowIn && used > 0 && elapsed >= span / 20 && now < end ? (used * span) / elapsed : null;
  const paceTo = projected != null && nowIn && now < end && projected > used ? projected : null;

  const margin = { top: 14, right: 1, bottom: compact ? 2 : 22, left: 1 };
  const iw = Math.max(0, width - margin.left - margin.right);
  const ih = Math.max(0, h - margin.top - margin.bottom);
  const x = useMemo(() => scaleTime<number, number>().domain([start, end]).range([0, iw]), [start, end, iw]);
  const y = useMemo(() => scaleLinear<number, number>().domain([0, Math.max(top, limit ?? 0, paceTo ?? 0, ceiling?.value ?? 0, 1e-9) * 1.08]).range([ih, 0]), [top, limit, paceTo, ceiling, ih]);

  type Pt = (typeof stacks)[number][number][number];
  const a = d3Area<Pt>().x((p) => x(p.data.date)).y0((p) => y(p[0])).y1((p) => y(p[1])).curve(curveLinear);
  const l = d3Line<Pt>().x((p) => x(p.data.date)).y((p) => y(p[1])).curve(curveLinear);
  const split = estimate ? Math.max(0, Math.min(iw, x(estimate.until))) : 0;
  const nowX = now >= start && now <= end ? x(now) : null;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const t = x.invert(e.clientX - box.left).getTime();
    let best = { seg: 0, i: 0, d: Infinity };
    segments.forEach((sg, si) => sg.rows.forEach((r, i) => Math.abs(r.date.getTime() - t) < best.d && (best = { seg: si, i, d: Math.abs(r.date.getTime() - t) })));
    // the section under the pointer: the series whose band holds the pointer's height at that point
    const v = y.invert(e.clientY - box.top);
    const hit = stacks[best.seg].find((ly) => ly[best.i][1] > ly[best.i][0] && v >= ly[best.i][0] && v <= ly[best.i][1]);
    const key = hit?.key ?? null;
    setHover((h) => (h && h.seg === best.seg && h.i === best.i && h.key === key ? h : { seg: best.seg, i: best.i, key })); // re-render only on change
  };
  const row = hover ? segments[hover.seg].rows[hover.i] : null;
  const picked = hover?.key ?? selected ?? null;
  const dimmed = (k: string) => picked != null && picked !== k;
  const hoverBand = hover?.key ? stacks[hover.seg].find((ly) => ly.key === hover.key) : undefined;
  const fmt = (v: number) => (formatY ? formatY(v) : v.toLocaleString());
  const label = (text: string, px: number, anchor: "start" | "middle" | "end") => (
    <text x={px} y={ih + 15} textAnchor={anchor} fill="var(--color-muted-foreground)" fontSize={11}>
      {text}
    </text>
  );

  // The whole stack's outline (zero to the top layer), for the estimate and over-the-limit hatches.
  const outline = (st: (typeof stacks)[number]) => a(st[st.length - 1].map((p) => Object.assign([0, p[1]], { data: p.data }) as Pt));
  const limitColor = over ? "var(--color-destructive)" : "var(--color-foreground)";

  return (
    <div ref={ref} className={`relative w-full ${className ?? ""}`}>
      <svg width={width} height={h} role="img" aria-label={`${shortDate(start)} to ${shortDate(end)}: ${fmt(used)}${limit != null ? ` of ${fmt(limit)}` : ""}`}>
        <defs>
          <pattern id={`hatch-${uid}`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={6} stroke="var(--color-muted-foreground)" strokeWidth={1.5} strokeOpacity={0.6} />
          </pattern>
          <pattern id={`over-${uid}`} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={5} height={5} fill={withAlpha("var(--color-destructive)", 0.35)} />
            <line x1={0} y1={0} x2={0} y2={5} stroke="var(--color-destructive)" strokeWidth={2} />
          </pattern>
          <clipPath id={`est-${uid}`}>
            <rect x={0} y={-margin.top} width={split} height={h} />
          </clipPath>
          <clipPath id={`real-${uid}`}>
            <rect x={split} y={-margin.top} width={Math.max(0, iw - split)} height={h} />
          </clipPath>
          {limit != null && (
            <clipPath id={`above-${uid}`}>
              <rect x={-1} y={-margin.top} width={iw + 2} height={Math.max(0, y(limit) + margin.top)} />
            </clipPath>
          )}
        </defs>
        <g transform={`translate(${margin.left},${margin.top})`}>
          {stacks.map((st, si) => (
            <g key={si} opacity={segments[si].current ? 1 : 0.55} pointerEvents="none">
              <g clipPath={estimate ? `url(#real-${uid})` : undefined}>
                {st.map((ly) => (
                  <g key={ly.key} style={{ opacity: dimmed(ly.key) ? 0.25 : 1, transition: "opacity 120ms" }}>
                    <path d={a(ly) ?? undefined} fill={withAlpha(colorOf(ly.key), 0.7)} />
                    <path d={l(ly) ?? undefined} fill="none" stroke={colorOf(ly.key)} strokeWidth={1.5} />
                  </g>
                ))}
              </g>
              {estimate && split > 0 && (
                <g clipPath={`url(#est-${uid})`}>
                  <path d={outline(st) ?? undefined} fill={`url(#hatch-${uid})`} />
                  <path d={l(st[st.length - 1]) ?? undefined} fill="none" stroke="var(--color-muted-foreground)" strokeDasharray="3 3" />
                </g>
              )}
              {overLimit && limit != null && (
                <g clipPath={`url(#above-${uid})`}>
                  <path d={outline(st) ?? undefined} fill={`url(#over-${uid})`} />
                  <path d={l(st[st.length - 1]) ?? undefined} fill="none" stroke="var(--color-destructive)" strokeWidth={2.5} />
                </g>
              )}
            </g>
          ))}
          {estimate?.label && !compact && split > 70 && (
            <text x={split / 2} y={ih - 6} textAnchor="middle" fill="var(--color-muted-foreground)" fontSize={11} pointerEvents="none">
              {estimate.label}
            </text>
          )}
          {paceTo != null && nowIn && (
            <g pointerEvents="none">
              <line x1={x(now)} y1={y(used)} x2={iw} y2={y(paceTo)} stroke="var(--color-muted-foreground)" strokeDasharray="4 4" />
              <circle cx={iw - 2.5} cy={y(paceTo)} r={2.5} fill="var(--color-muted-foreground)" />
              {!compact && (
                <text x={iw - 6} y={y(paceTo) - 6} textAnchor="end" fill="var(--color-muted-foreground)" fontSize={11}>
                  {paceLabel ? paceLabel(paceTo) : `on pace for ~${fmt(paceTo)}`}
                </text>
              )}
            </g>
          )}
          {ceiling && (
            <g pointerEvents="none">
              <line x1={0} x2={iw} y1={y(ceiling.value)} y2={y(ceiling.value)} stroke={ceiling.color ?? "var(--color-muted-foreground)"} strokeOpacity={0.7} strokeDasharray="2 4" />
              {ceiling.label && (
                <text x={4} y={y(ceiling.value) - 5} fill="var(--color-muted-foreground)" fontSize={11}>
                  {ceiling.label}
                </text>
              )}
            </g>
          )}
          {limit != null && (
            <g pointerEvents="none">
              <line x1={0} x2={iw} y1={y(limit)} y2={y(limit)} stroke={limitColor} strokeOpacity={over ? 0.9 : 0.7} strokeDasharray="6 4" />
              {limitLabel && (
                <text x={4} y={y(limit) - 5} fill={over ? "var(--color-destructive)" : "var(--color-muted-foreground)"} fontSize={11}>
                  {limitLabel}
                </text>
              )}
            </g>
          )}
          <line x1={0} x2={iw} y1={ih} y2={ih} stroke="var(--color-border)" />
          {[...marks, ...(reset ? [{ at: reset, label: resetLabel }] : [])].map((m) => (
            <g key={m.at.getTime()} pointerEvents="none">
              <line x1={x(m.at)} x2={x(m.at)} y1={-4} y2={ih} stroke="var(--color-muted-foreground)" strokeDasharray="3 3" />
              {m.label && !compact && label(m.label, x(m.at), "middle")}
            </g>
          ))}
          {nowX != null && (
            <g pointerEvents="none">
              <line x1={nowX} x2={nowX} y1={-4} y2={ih} stroke="var(--color-muted-foreground)" />
              {!compact && nowX > 60 && nowX < iw - 70 && [...marks.map((m) => m.at), ...(reset ? [reset] : [])].every((at) => Math.abs(x(at) - nowX) > 60) && label("now", nowX, "middle")}
            </g>
          )}
          {!compact && label(formatX(start), 0, "start")}
          {!compact && label(formatX(end), iw, "end")}
          {row && <line x1={x(row.date)} x2={x(row.date)} y1={0} y2={ih} stroke="var(--color-muted-foreground)" strokeDasharray="3 3" pointerEvents="none" />}
          {row && hover && hoverBand && (
            <circle cx={x(row.date)} cy={y(hoverBand[hover.i][1])} r={3.5} fill={colorOf(hoverBand.key)} stroke="var(--color-background)" strokeWidth={1.5} pointerEvents="none" />
          )}
          <rect
            x={0}
            y={0}
            width={iw}
            height={ih}
            fill="transparent"
            pointerEvents="all"
            style={{ cursor: hover?.key && onSeriesClick ? "pointer" : undefined }}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
            onClick={() => hover?.key && onSeriesClick?.(hover.key)}
          />
        </g>
      </svg>
      {row && hover && (
        <ChartLayer left={margin.left} top={margin.top} width={iw} height={ih}>
          <GraphTooltip x={x(row.date) + 8} y={4} width={deltas ? 230 : 200} containerWidth={iw} containerHeight={ih + margin.bottom}>
            <div className="font-semibold">{fullDate(row.date)}</div>
            {reset && <div className="text-muted-foreground">{segments[hover.seg].current ? "This cycle" : "Previous cycle"}</div>}
            {defs.map((s) => (
              <TooltipRow
                key={s.key}
                active={hover.key === s.key}
                marker={s.marker ?? <Dot color={colorOf(s.key)} />}
                label={s.label ?? s.key}
                value={fmt(row.v[s.key] ?? 0)}
                note={deltas ? (row.added[s.key] > 0 ? `+${fmt(row.added[s.key])}` : "") : undefined}
              />
            ))}
            {defs.length > 1 && <TooltipRow label="Total" value={fmt(totalOf(row))} note={deltas ? "" : undefined} />}
            {hover.key && onSeriesClick && <div className="mt-1 text-[10px] text-muted-foreground">Click to pick out {defs.find((d) => d.key === hover.key)?.label ?? hover.key}</div>}
          </GraphTooltip>
        </ChartLayer>
      )}
    </div>
  );
}

export default CycleChart;
