"use client";

import { useMemo, useState } from "react";
import { ChartLayer, GraphTooltip } from "./graph-tooltip";
import { useChartSize } from "./use-chart-size";

export type HeatmapDatum = { /** Column index into xLabels. */ x: number; /** Row index into yLabels. */ y: number; value: number };

export type HeatmapProps = {
  data: HeatmapDatum[];
  xLabels: string[];
  yLabels: string[];
  height?: number;
  fillHeight?: boolean;
  /** The colour of the highest value; lower values fade toward the card. Any CSS colour. Default: the first chart grey. */
  color?: string;
  valueFormatter?: (v: number) => string;
  className?: string;
};

/** A grid of cells coloured by value (hour × weekday, event × day ...). */
export function Heatmap({ data, xLabels, yLabels, height = 320, fillHeight, color = "var(--color-chart-1)", valueFormatter = (v) => v.toLocaleString(), className }: HeatmapProps) {
  const { ref, width, height: h } = useChartSize(height, fillHeight, 320);
  const [hot, setHot] = useState<{ c: number; r: number } | null>(null);
  const values = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of data) m.set(`${d.x}|${d.y}`, Number.isFinite(d.value) ? Math.max(0, d.value) : 0);
    return m;
  }, [data]);
  const max = useMemo(() => Math.max(0, ...values.values()), [values]);
  const margin = { top: 8, right: 8, bottom: 28, left: 72 };
  const iw = Math.max(1, width - margin.left - margin.right);
  const ih = Math.max(1, h - margin.top - margin.bottom);
  const cw = iw / Math.max(1, xLabels.length);
  const ch = ih / Math.max(1, yLabels.length);
  const skip = Math.ceil(28 / Math.max(1, cw));

  return (
    <div ref={ref} className={`relative h-full w-full ${className ?? ""}`}>
      <svg width={width} height={h} role="img" aria-label="Heatmap">
        <g transform={`translate(${margin.left},${margin.top})`}>
          {yLabels.map((_, r) =>
            xLabels.map((_, c) => {
              const v = values.get(`${c}|${r}`) ?? 0;
              const share = max > 0 ? Math.round((v / max) * 100) : 0;
              return (
                <rect
                  key={`${c}-${r}`}
                  x={c * cw}
                  y={r * ch}
                  width={Math.max(0, cw - 1)}
                  height={Math.max(0, ch - 1)}
                  fill={v === 0 ? "var(--color-secondary)" : `color-mix(in srgb, ${color} ${Math.max(12, share)}%, var(--color-card))`}
                  onPointerEnter={() => setHot({ c, r })}
                  onPointerLeave={() => setHot(null)}
                />
              );
            }),
          )}
          {yLabels.map((l, r) => (
            <text key={l} x={-8} y={r * ch + ch / 2} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--color-muted-foreground)">
              {l}
            </text>
          ))}
          {xLabels.map((l, c) =>
            c % skip === 0 ? (
              <text key={l} x={c * cw + cw / 2} y={ih + 8} textAnchor="middle" dominantBaseline="hanging" fontSize={11} fill="var(--color-muted-foreground)">
                {l}
              </text>
            ) : null,
          )}
        </g>
      </svg>
      {hot && (
        <ChartLayer left={margin.left} top={margin.top} width={iw} height={ih}>
          <GraphTooltip x={hot.c * cw + cw + 6} y={hot.r * ch - 8} width={150} containerWidth={iw} containerHeight={ih}>
            <div className="font-semibold">{`${yLabels[hot.r]}, ${xLabels[hot.c]}`}</div>
            <div className="tabular-nums">{valueFormatter(values.get(`${hot.c}|${hot.r}`) ?? 0)}</div>
          </GraphTooltip>
        </ChartLayer>
      )}
    </div>
  );
}
