import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type GraphTooltipProps = {
  /** Wanted top-left corner, in the chart's inner coordinates; the box is kept inside the container. */
  x: number;
  y: number;
  containerWidth: number;
  containerHeight: number;
  width?: number;
  height?: number;
  children: ReactNode;
  className?: string;
};

/** A hover card for inside an `<svg>` (a foreignObject): clamps itself to the chart and never steals the pointer. */
export function GraphTooltip({ x, y, containerWidth, containerHeight, width = 180, height = 72, children, className }: GraphTooltipProps) {
  const cx = Math.min(Math.max(x, 0), Math.max(0, containerWidth - width));
  const cy = Math.min(Math.max(y, 0), Math.max(0, containerHeight - height));
  return (
    <foreignObject x={cx} y={cy} width={width} height={height} className="pointer-events-none overflow-visible">
      <div className={cn("rounded-md bg-popover p-2 text-[11px] text-popover-foreground shadow-popup", className)}>{children}</div>
    </foreignObject>
  );
}

/** A label + value row for tooltips: `<TooltipRow marker={<Dot color=… />} label="Events" value="12" />`. */
export function TooltipRow({ marker, label, value }: { marker?: ReactNode; label: ReactNode; value: ReactNode }) {
  return (
    <div className="mt-1 flex items-center justify-between gap-3">
      <span className="flex items-center gap-2">
        {marker}
        {label}
      </span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

/** The round colour marker for a TooltipRow. */
export function Dot({ color }: { color: string }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />;
}
