import { Icon } from "../../primitives/display/icon";
import { cn } from "../../lib/cn";

export type GanttZoomControlsProps = { onFit: () => void; hint?: string | false; className?: string };

/** "Drag the dates…" hint and a Fit button. */
export function GanttZoomControls({ onFit, hint = "Drag the dates or Ctrl + scroll to zoom", className }: GanttZoomControlsProps) {
  return (
    <div className={cn("flex items-center gap-3 text-xs text-muted-foreground", className)}>
      {hint && <span>{hint}</span>}
      <button type="button" className="flex items-center gap-1 hover:text-foreground" onClick={onFit} title="Fit everything in the window">
        <Icon name="zoom-out" size="sm" />
        Fit
      </button>
    </div>
  );
}
