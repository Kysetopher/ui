"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import { CHART_COLORS } from "./colors";

type Margin = { top: number; right: number; bottom: number; left: number };

export type BarChartProps<T extends Record<string, unknown>> = {
  data: T[];
  categoryKey: keyof T;
  valueKey: keyof T;
  /** Splits each category into one bar (or stack segment) per group. */
  groupKey?: keyof T;
  /** Bars run left to right. */
  horizontal?: boolean;
  /** Stack the groups of a category on top of each other instead of side by side. */
  stacked?: boolean;
  /** A legend under the chart (shown for grouped data by default). */
  legend?: boolean;
  /** Axes and grid. Off, a stacked horizontal bar is a slim composition bar. */
  showAxes?: boolean;
  /** Colour per group name (any CSS colour). Default: cycles the chart greys. */
  colors?: Record<string, string>;
  height?: number;
  margin?: Margin;
  className?: string;
};

/**
 * Vertical or horizontal bars, grouped or stacked, optionally split by a group key.
 * The variants are props: `horizontal`, `stacked`, `showAxes={false}` (composition bar).
 */
export function BarChart<T extends Record<string, unknown>>({
  data,
  categoryKey,
  valueKey,
  groupKey,
  horizontal = false,
  stacked = false,
  legend,
  showAxes = true,
  colors,
  height = 280,
  margin: marginProp,
  className,
}: BarChartProps<T>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(0);
  const margin = marginProp ?? (showAxes ? { top: 20, right: 20, bottom: 44, left: 56 } : { top: 4, right: 0, bottom: 4, left: 0 });

  const groups = useMemo(() => (groupKey ? Array.from(new Set(data.map((d) => String(d[groupKey] ?? "")))).filter(Boolean) : ["__single__"]), [data, groupKey]);
  const colorOf = (g: string, i: number) => colors?.[g] ?? CHART_COLORS[i % CHART_COLORS.length];
  const showLegend = legend ?? (!!groupKey && groups.length > 1);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0]?.contentRect.width ?? 0);
      setWidth((prev) => (prev === w ? prev : w));
    });
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!svgRef.current || width <= 0 || height <= 0) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`).attr("preserveAspectRatio", "xMidYMid meet").style("color", "var(--color-muted-foreground)");
    if (!data.length) return;

    const iw = Math.max(width - margin.left - margin.right, 0);
    const ih = Math.max(height - margin.top - margin.bottom, 0);
    if (iw <= 0 || ih <= 0) return;

    const root = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const categories = Array.from(new Set(data.map((d) => String(d[categoryKey] ?? "")))).filter(Boolean);
    const valueOf = (category: string, group: string) => {
      const item = data.find((d) => String(d[categoryKey] ?? "") === category && (groupKey ? String(d[groupKey] ?? "") === group : true));
      const raw = item ? Number(item[valueKey]) : 0;
      return Number.isFinite(raw) ? raw : 0;
    };
    // Each bar: its category, group, value and where it starts along the value axis.
    const bars = categories.flatMap((category) => {
      let cum = 0;
      return groups.map((group, gi) => {
        const value = valueOf(category, group);
        const start = stacked ? cum : 0;
        cum += value;
        return { category, group, gi, value, start, end: start + value };
      });
    });
    const maxValue = d3.max(bars, (b) => b.end) ?? 0;
    if (maxValue <= 0) return;

    const cat = d3.scaleBand<string>().domain(categories).range(horizontal ? [0, ih] : [0, iw]).padding(stacked && !showAxes ? 0 : 0.2);
    const sub = d3.scaleBand<string>().domain(groups).range([0, cat.bandwidth()]).padding(0.12);
    const val = d3.scaleLinear().domain([0, maxValue]).nice().range(horizontal ? [0, iw] : [ih, 0]);
    const muted = (g: d3.Selection<SVGGElement, unknown, null, undefined>) => g.selectAll("text").attr("fill", "var(--color-muted-foreground)");

    if (showAxes) {
      const catAxis = horizontal ? d3.axisLeft(cat) : d3.axisBottom(cat);
      const valAxis = horizontal ? d3.axisBottom(val).ticks(5) : d3.axisLeft(val).ticks(5);
      root.append("g").attr("transform", horizontal ? null : `translate(0,${ih})`).call(catAxis.tickSizeOuter(0) as never).call(muted as never);
      root.append("g").attr("transform", horizontal ? `translate(0,${ih})` : null).call(valAxis as never).call(muted as never);
    }

    const r = stacked ? 0 : 4;
    root
      .append("g")
      .selectAll("rect")
      .data(bars.filter((b) => b.value > 0 || !stacked))
      .join("rect")
      .attr("rx", r)
      .attr("ry", r)
      .attr("fill", (b) => colorOf(b.group, b.gi))
      .attr("stroke", stacked ? "var(--color-card)" : null)
      .attr("stroke-width", stacked ? 1 : 0)
      .each(function (b) {
        const el = d3.select(this);
        const offset = (cat(b.category) ?? 0) + (stacked ? 0 : (sub(b.group) ?? 0));
        const thick = stacked ? cat.bandwidth() : sub.bandwidth();
        if (horizontal) el.attr("y", offset).attr("height", thick).attr("x", val(b.start)).attr("width", Math.max(0, val(b.end) - val(b.start)));
        else el.attr("x", offset).attr("width", thick).attr("y", val(b.end)).attr("height", Math.max(0, val(b.start) - val(b.end)));
        el.append("title").text(`${b.category}${groupKey ? ` · ${b.group}` : ""}: ${b.value.toLocaleString()}`);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryKey, colors, data, groupKey, groups, height, horizontal, margin.bottom, margin.left, margin.right, margin.top, showAxes, stacked, valueKey, width]);

  return (
    <div className={`w-full ${className ?? ""}`}>
      <div ref={hostRef} className="w-full">
        <svg ref={svgRef} className="block w-full" />
      </div>
      {showLegend && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {groups.map((g, i) => (
            <li key={g} className="flex items-center gap-1.5">
              <span className="size-2 shrink-0" style={{ backgroundColor: colorOf(g, i) }} />
              {g}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default BarChart;
