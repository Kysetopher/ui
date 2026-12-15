"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "../../lib/cn";

export type ResizeHandleProps = {
  /** `horizontal` = a vertical bar you drag left/right (resizes widths). `vertical` = a bar you drag up/down (heights). */
  direction?: "horizontal" | "vertical";
  /** Called with the movement in px since the last call (positive = right / down). */
  onResize: (delta: number) => void;
  onResizeEnd?: () => void;
  /** Arrow-key step in px. Default 16. */
  step?: number;
  className?: string;
  "aria-label"?: string;
};

/** A thin draggable divider between two panes. Works with mouse, touch and arrow keys. Position it yourself (it is just a bar). */
export function ResizeHandle({ direction = "horizontal", onResize, onResizeEnd, step = 16, className, "aria-label": ariaLabel = "Resize" }: ResizeHandleProps) {
  const last = useRef<number | null>(null);
  const horizontal = direction === "horizontal";

  const move = (e: PointerEvent) => {
    if (last.current === null) return;
    const pos = horizontal ? e.clientX : e.clientY;
    const delta = pos - last.current;
    last.current = pos;
    if (delta) onResize(delta);
  };
  const end = (e: PointerEvent) => {
    if (last.current === null) return;
    last.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
    onResizeEnd?.();
  };
  const key = (e: KeyboardEvent) => {
    const dec = horizontal ? "ArrowLeft" : "ArrowUp";
    const inc = horizontal ? "ArrowRight" : "ArrowDown";
    if (e.key !== dec && e.key !== inc) return;
    e.preventDefault();
    onResize(e.key === inc ? step : -step);
    onResizeEnd?.();
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-orientation={horizontal ? "vertical" : "horizontal"}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = horizontal ? e.clientX : e.clientY;
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={key}
      className={cn(
        "relative shrink-0 touch-none bg-transparent outline-none transition-colors hover:bg-primary/30 active:bg-primary/50 focus-visible:bg-primary/30",
        // a wider invisible grab area than the visible 4px bar
        "after:absolute after:content-['']",
        horizontal ? "w-1 cursor-col-resize after:-inset-x-1.5 after:inset-y-0" : "h-1 cursor-row-resize after:-inset-y-1.5 after:inset-x-0",
        className,
      )}
    />
  );
}
