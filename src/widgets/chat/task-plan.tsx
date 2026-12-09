import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import type { IconName } from "../../lib/icons";
import { ProgressBar } from "../../primitives/display/progress-bar";

export type PlanStepStatus = "pending" | "running" | "done" | "failed" | "skipped";
export type PlanStep = { id: string; title: ReactNode; status: PlanStepStatus; /** A line under the title (the result, the error). */ detail?: ReactNode };

const ICON: Record<PlanStepStatus, { name: IconName; className: string }> = {
  pending: { name: "circle", className: "text-muted-foreground" },
  running: { name: "loader-circle", className: "animate-spin text-foreground" },
  done: { name: "circle-check", className: "text-good" },
  failed: { name: "x-circle", className: "text-bad" },
  skipped: { name: "minus", className: "text-muted-foreground" },
};

export type PlanCardProps = {
  title: ReactNode;
  steps: PlanStep[];
  /** Controls on the right of the header (pause, cancel). */
  actions?: ReactNode;
  className?: string;
};

/** A multi-step task plan: each step with its status, and an overall progress bar (done and skipped count). */
export function PlanCard({ title, steps, actions, className }: PlanCardProps) {
  const finished = steps.filter((s) => s.status === "done" || s.status === "skipped").length;
  return (
    <div className={cn("flex flex-col gap-2 rounded-md border border-border bg-card p-3 text-sm", className)}>
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        <span className="text-xs tabular-nums text-muted-foreground">{finished}/{steps.length}</span>
        {actions}
      </div>
      <ProgressBar thin value={finished} max={Math.max(steps.length, 1)} />
      <ol className="flex flex-col gap-1">
        {steps.map((s) => (
          <li key={s.id} className={cn("flex items-start gap-2 text-xs", s.status === "skipped" && "opacity-60")}>
            <Icon name={ICON[s.status].name} size="sm" aria-label={s.status} className={cn("mt-0.5", ICON[s.status].className)} />
            <span className="min-w-0 flex-1">
              <span className={cn(s.status === "running" && "font-medium")}>{s.title}</span>
              {s.detail && <span className={cn("block [overflow-wrap:anywhere]", s.status === "failed" ? "text-bad" : "text-muted-foreground")}>{s.detail}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
