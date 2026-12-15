"use client";

import { Icon } from "../../primitives/display/icon";
import { cn } from "../../lib/cn";

export type GanttZoomControlsProps = { onFit: () => void; hint?: string | false; className?: string };

/** A Fit button (its tooltip says how to zoom); an optional visible hint. */
export function GanttZoomControls({ onFit, hint = false, className }: GanttZoomControlsProps) {
  return (
    <div className={cn("flex items-center gap-3 text-xs text-muted-foreground", className)}>
      {hint && <span>{hint}</span>}
      <button type="button" className="flex items-center gap-1 hover:text-foreground active:opacity-70 active:transition-none" onClick={onFit} title="Fit everything in the window (zoom: drag the dates or Ctrl + scroll)">
        <Icon name="zoom-out" size="sm" />
        Fit
      </button>
    </div>
  );
}
