import { cn } from "../../lib/cn";

export type ScoreMeterProps = { value: number | null; /** Accessible name, e.g. "Fit". */ label?: string; className?: string };

/** A 0-100 score as a thin bar plus the number: 80+ good, 60+ primary, 40+ warn, else bad. `null` shows a dash. */
export function ScoreMeter({ value, label = "Score", className }: ScoreMeterProps) {
  if (value === null) return <span className={cn("text-xs text-muted-foreground", className)}>-</span>;
  const color = value >= 80 ? "bg-good" : value >= 60 ? "bg-primary" : value >= 40 ? "bg-warn" : "bg-bad";
  return (
    <span className={cn("inline-flex items-center gap-2", className)} aria-label={`${label} ${value}`}>
      <span className="h-1.5 w-14 overflow-hidden bg-secondary">
        <span className={cn("block h-full", color)} style={{ width: `${Math.min(100, value)}%` }} />
      </span>
      <span className="w-6 text-xs tabular-nums text-muted-foreground">{value}</span>
    </span>
  );
}
