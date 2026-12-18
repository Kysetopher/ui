"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { bisector } from "d3";
import { scaleLinear, scaleTime, type ScaleLinear, type ScaleTime } from "d3";
import { ChartLayer } from "./graph-tooltip";
import { useChartSize } from "./use-chart-size";

export type TimeFrameContext = {
  x: ScaleTime<number, number>;
  y: ScaleLinear<number, number>;
  /** Inner width / height (inside the margins). */
  iw: number;
  ih: number;
  /** Index into `dates` under the pointer, or null. */
  hover: number | null;
};

export type TimeFrameProps = {
  /** Sorted, unique dates of the data points. */
  dates: Date[];
  /** Largest y the data reaches (the axis adds headroom). */
  yMax: number;
  height?: number;
  fillHeight?: boolean;
  /** Small caption above the y axis. */
  yLabel?: string;
  formatX?: (d: Date) => string;
  formatY?: (v: number) => string;
  /** The marks: lines, areas. Drawn above the grid, below the hover layer. */
  children: (ctx: TimeFrameContext) => ReactNode;
  /** Drawn last inside the SVG (hover dots, guides). */
  overlay?: (ctx: TimeFrameContext) => ReactNode;
  /** The hover card: HTML in a layer over the chart's inner area (same coordinates as the marks), shown while
   *  hovering. Use `GraphTooltip` here, not in `overlay` (see graph-tooltip.tsx for why). */
  tooltip?: (ctx: TimeFrameContext) => ReactNode;
  className?: string;
};

const defaultX = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** The shared frame of the time charts: size, scales, grid, ticks, hover guide. AreaChart and StackedAreaChart are marks inside it. */
export function TimeSeriesFrame({ dates, yMax, height = 240, fillHeight, yLabel, formatX = defaultX, formatY, children, overlay, tooltip, className }: TimeFrameProps) {
  const { ref, width, height: h } = useChartSize(height, fillHeight, 320);
  const [hover, setHover] = useState<number | null>(null);
  const margin = { top: yLabel ? 32 : 12, right: 0, bottom: 28, left: 0 };
  const iw = Math.max(0, width - margin.left - margin.right);
  const ih = Math.max(0, h - margin.top - margin.bottom);
  const has = dates.length > 0;

  const x = useMemo(() => {
    const now = Date.now();
    const domain: [Date, Date] = has ? [dates[0], dates[dates.length - 1]] : [new Date(now - 864e5), new Date(now)];
    return scaleTime<number, number>().domain(domain).range([0, iw]);
  }, [dates, has, iw]);
  const y = useMemo(() => scaleLinear<number, number>().domain([0, Math.max(1, yMax * 1.05)]).range([ih, 0]).nice(), [ih, yMax]);

  const ticksX = useMemo(() => {
    if (!has) return x.ticks(6);
    const n = Math.min(6, dates.length);
    if (n <= 1) return [dates[0]];
    const seen = new Set<number>();
    const out: Date[] = [];
    for (let i = 0; i < n; i++) {
      const d = dates[Math.round((i * (dates.length - 1)) / (n - 1))];
      if (d && !seen.has(d.getTime())) {
        seen.add(d.getTime());
        out.push(d);
      }
    }
    return out;
  }, [dates, has, x]);
  const ticksY = useMemo(() => y.ticks(5), [y]);

  const center = useMemo(() => bisector<Date, Date>((d) => d).center, []);
  const onMove = useCallback(
    (e: React.PointerEvent<SVGRectElement>) => {
      const svg = e.currentTarget.ownerSVGElement;
      const ctm = svg?.getScreenCTM();
      if (!svg || !ctm || !has) return;
      const p = svg.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      const cursor = p.matrixTransform(ctm.inverse());
      const ix = cursor.x - margin.left;
      if (ix < 0 || ix > iw) return setHover(null);
      const i = center(dates, x.invert(ix));
      setHover(Number.isNaN(i) ? null : Math.max(0, Math.min(dates.length - 1, i)));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [center, dates, has, iw, x],
  );

  const ctx: TimeFrameContext = { x, y, iw, ih, hover };
  const hx = hover != null && dates[hover] ? x(dates[hover]) : null;

  return (
    <div ref={ref} className={`relative h-full w-full ${className ?? ""}`}>
      {!has ? (
        <div className="grid w-full place-items-center text-sm text-muted-foreground" style={{ height: h }}>
          No data
        </div>
      ) : (
        <svg width={width} height={h} role="img">
          <g transform={`translate(${margin.left},${margin.top})`}>
            {yLabel && (
              <text x={4} y={-14} fill="var(--color-muted-foreground)" fontSize={11}>
                {yLabel}
              </text>
            )}
            {ticksY.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x1={0} x2={iw} stroke="var(--color-border)" strokeOpacity={0.6} />
                {t !== 0 && (
                  <text x={4} y={4} dominantBaseline="hanging" fill="var(--color-muted-foreground)" fontSize={11}>
                    {formatY ? formatY(t) : t}
                  </text>
                )}
              </g>
            ))}
            <g transform={`translate(0,${ih})`}>
              {ticksX.map((t, i) => (
                <text key={t.getTime()} x={x(t)} y={16} fill="var(--color-muted-foreground)" textAnchor={ticksX.length > 1 && i === 0 ? "start" : ticksX.length > 1 && i === ticksX.length - 1 ? "end" : "middle"} fontSize={11}>
                  {formatX(t)}
                </text>
              ))}
            </g>
            {children(ctx)}
            <rect x={0} y={0} width={iw} height={ih} fill="transparent" pointerEvents="all" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
            {hx != null && <line x1={hx} x2={hx} y1={0} y2={ih} stroke="var(--color-muted-foreground)" strokeDasharray="3 3" shapeRendering="crispEdges" />}
            {hover != null && overlay?.(ctx)}
          </g>
        </svg>
      )}
      {has && hover != null && tooltip && (
        <ChartLayer left={margin.left} top={margin.top} width={iw} height={ih}>
          {tooltip(ctx)}
        </ChartLayer>
      )}
    </div>
  );
}
