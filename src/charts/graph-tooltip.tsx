"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";

export type GraphTooltipProps = {
  /** Where the box wants its top-left corner, in the layer's coordinates (the chart's inner area). */
  x: number;
  y: number;
  /** The layer's size: the box is kept inside it, and flips to the left of `x` when it would run off the right. */
  containerWidth: number;
  containerHeight: number;
  /** Fixed width; default: as wide as its content. */
  width?: number;
  /** Ignored: the box takes its content's height. Kept so older callers still type-check. */
  height?: number;
  children: ReactNode;
  className?: string;
};

/**
 * A chart's hover card. Plain HTML, drawn in a layer over the chart's SVG (see `ChartLayer`), never inside it: an SVG
 * foreignObject leaves ghost copies behind as it moves in WebKitGTK (the Tauri apps' engine on Linux). It sizes to its
 * content, keeps inside the layer and never steals the pointer.
 */
export function GraphTooltip({ x, y, containerWidth, containerHeight, width, children, className }: GraphTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: width ?? 180, h: 60 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && (el.offsetWidth !== size.w || el.offsetHeight !== size.h)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  const left = x + size.w <= containerWidth ? x : x - 16 - size.w; // 16: back past the anchor's 8 px gap, to its left side
  const cx = Math.min(Math.max(left, 0), Math.max(0, containerWidth - size.w));
  const cy = Math.min(Math.max(y, 0), Math.max(0, containerHeight - size.h));
  return (
    <div ref={ref} className={cn("pointer-events-none absolute z-10 rounded-md bg-popover p-2 text-[11px] text-popover-foreground shadow-popup", className)} style={{ left: cx, top: cy, width, minWidth: width ? undefined : 140 }}>
      {children}
    </div>
  );
}

/** The HTML layer for a chart's tooltips: put it beside the `<svg>` inside a `relative` wrapper, at the chart's inner
 *  area (the same offset as the SVG's margin group), so tooltip coordinates are the marks' coordinates. */
export function ChartLayer({ left, top, width, height, children }: { left: number; top: number; width: number; height: number; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute" style={{ left, top, width, height }}>
      {children}
    </div>
  );
}

/** A label + value row for tooltips: `<TooltipRow marker={<Dot color=… />} label="Events" value="12" />`.
 *  `note` sits muted after the value (a change, a unit); `active` highlights the row (the series under the pointer). */
export function TooltipRow({ marker, label, value, note, active, className }: { marker?: ReactNode; label: ReactNode; value: ReactNode; note?: ReactNode; active?: boolean; className?: string }) {
  return (
    <div className={cn("mt-1 flex items-center justify-between gap-3", active && "-mx-1 rounded-sm bg-accent px-1 text-accent-foreground", className)}>
      <span className="flex items-center gap-2">
        {marker}
        {label}
      </span>
      <span className="flex items-baseline gap-2">
        <span className="font-medium tabular-nums">{value}</span>
        {note != null && <span className="min-w-8 text-right tabular-nums text-muted-foreground">{note}</span>}
      </span>
    </div>
  );
}

/** The round colour marker for a TooltipRow. */
export function Dot({ color }: { color: string }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />;
}
