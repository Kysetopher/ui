import { cn } from "../../lib/cn";

export type GanttLegendItem = { kind: "task" | "critical" | "summary" | "milestone" | "slack" | "actual" | "baseline"; label: string };

export const DEFAULT_GANTT_LEGEND: GanttLegendItem[] = [
  { kind: "task", label: "planned" },
  { kind: "critical", label: "critical" },
  { kind: "slack", label: "float" },
];

const swatch: Record<GanttLegendItem["kind"], string> = {
  task: "h-2.5 w-5 rounded-sm bg-primary",
  critical: "h-2.5 w-5 rounded-sm bg-destructive",
  summary: "h-1.5 w-5 rounded-sm bg-foreground/70",
  milestone: "mx-1 size-2.5 rotate-45 bg-primary",
  slack: "h-1 w-5 bg-muted-foreground/50",
  actual: "h-2.5 w-5 rounded-sm bg-foreground/60",
  baseline: "h-1 w-5 rounded-sm bg-foreground/35",
};

/** What the marks mean, drawn with the same styles as the chart. */
export function GanttLegend({ items = DEFAULT_GANTT_LEGEND, className }: { items?: GanttLegendItem[]; className?: string }) {
  return (
    <div className={cn("flex items-center gap-4 text-xs text-muted-foreground", className)}>
      {items.map((it) => (
        <span key={it.kind + it.label} className="flex items-center gap-1.5">
          <span className={swatch[it.kind]} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
