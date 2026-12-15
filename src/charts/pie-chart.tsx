"use client";

import { useMemo, useState } from "react";
import { arc as d3Arc, pie as d3Pie } from "d3";
import { CHART_COLORS } from "./colors";
import { Dot, GraphTooltip, TooltipRow } from "./graph-tooltip";
import { useChartSize } from "./use-chart-size";

export type PieDatum = { label: string; value: number; /** Any CSS colour. Default: cycles the chart greys. */ color?: string };

export type PieChartProps = {
  data: PieDatum[];
  /** 0 = a pie; 0.6 = a donut. Fraction of the radius. */
  innerRadius?: number;
  height?: number;
  /** Shown in the hole of a donut (the total, a title ...). */
  center?: React.ReactNode;
  /** A legend beside the chart. */
  legend?: boolean;
  /** Share labels on slices big enough to hold them. */
  showShare?: boolean;
  /** Name for the value in the tooltip. Default "Count". */
  valueLabel?: string;
  className?: string;
};

/** A pie or donut. Hovering a slice pulls it out and shows its value and share. */
export function PieChart({ data, innerRadius = 0, height = 260, center, legend = false, showShare = true, valueLabel = "Count", className }: PieChartProps) {
  const { ref, width } = useChartSize(height, false, 160);
  const [active, setActive] = useState<string | null>(null);
  const slices = useMemo(() => data.filter((d) => d.value > 0), [data]);
  const total = slices.reduce((s, d) => s + d.value, 0);
  const radius = Math.max(20, Math.min(legend ? width * 0.55 : width, height) / 2 - 12);
  const arcs = useMemo(() => d3Pie<PieDatum>().value((d) => d.value).sort(null)(slices), [slices]);
  const path = d3Arc<(typeof arcs)[number]>().innerRadius(radius * innerRadius).outerRadius(radius).padAngle(slices.length > 1 ? 0.01 : 0);
  const label = d3Arc<(typeof arcs)[number]>().innerRadius(radius * (1 + innerRadius) / 2).outerRadius(radius * (1 + innerRadius) / 2);
  const colorOf = (i: number) => slices[i].color ?? CHART_COLORS[i % CHART_COLORS.length];
  const pct = (v: number) => `${((v / total) * 100).toFixed(v / total >= 0.1 ? 0 : 1)}%`;
  const cx = legend ? radius + 12 : width / 2;
  const cy = height / 2;
  const hot = active ? arcs.findIndex((a) => a.data.label === active) : -1;

  return (
    <div ref={ref} className={`flex w-full items-center gap-6 ${className ?? ""}`} style={{ height }}>
      {total <= 0 ? (
        <p className="m-auto text-sm text-muted-foreground">No data</p>
      ) : (
        <>
          <svg width={legend ? radius * 2 + 24 : width} height={height} role="img" aria-label={`Pie chart: ${slices.map((d) => `${d.label} ${pct(d.value)}`).join(", ")}`} className="shrink-0">
            <g transform={`translate(${cx},${cy})`}>
              {arcs.map((a, i) => {
                const [mx, my] = path.centroid(a);
                const k = i === hot ? 8 / Math.hypot(mx, my || 1) : 0;
                return (
                  <path
                    key={a.data.label}
                    d={path(a) ?? undefined}
                    fill={colorOf(i)}
                    stroke="var(--color-background)"
                    strokeWidth={1}
                    transform={`translate(${mx * k},${my * k})`}
                    className="transition-transform duration-150"
                    onPointerEnter={() => setActive(a.data.label)}
                    onPointerLeave={() => setActive(null)}
                  />
                );
              })}
              {showShare &&
                arcs.map((a, i) => {
                  if (a.endAngle - a.startAngle < 0.45) return null;
                  const [lx, ly] = label.centroid(a);
                  return (
                    <text key={a.data.label} x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={500} fill="var(--color-background)" pointerEvents="none">
                      {pct(a.data.value)}
                    </text>
                  );
                })}
              {innerRadius > 0 && center != null && (
                <foreignObject x={-radius * innerRadius} y={-radius * innerRadius} width={radius * innerRadius * 2} height={radius * innerRadius * 2} pointerEvents="none">
                  <div className="flex size-full items-center justify-center text-center text-sm font-semibold tabular-nums">{center}</div>
                </foreignObject>
              )}
            </g>
            {hot >= 0 && (
              <GraphTooltip x={cx + path.centroid(arcs[hot])[0] + 14} y={cy + path.centroid(arcs[hot])[1] - 30} width={170} height={78} containerWidth={legend ? radius * 2 + 24 : width} containerHeight={height}>
                <div className="font-semibold">{arcs[hot].data.label}</div>
                <TooltipRow label={valueLabel} value={arcs[hot].data.value.toLocaleString()} />
                <TooltipRow label="Share" value={pct(arcs[hot].data.value)} />
              </GraphTooltip>
            )}
          </svg>
          {legend && (
            <ul className="flex min-w-0 flex-col gap-1.5 text-xs">
              {slices.map((d, i) => (
                <li key={d.label} className="flex items-center gap-2" onPointerEnter={() => setActive(d.label)} onPointerLeave={() => setActive(null)}>
                  <Dot color={colorOf(i)} />
                  <span className="truncate text-foreground">{d.label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {d.value.toLocaleString()} · {pct(d.value)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
