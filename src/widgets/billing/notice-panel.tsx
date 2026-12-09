import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type NoticePanelProps = {
  title: ReactNode;
  body?: ReactNode;
  /** Plans to pick, buttons: whatever the way out is. */
  children?: ReactNode;
  /** A tighter, left-aligned version for inside a page section. */
  compact?: boolean;
  className?: string;
};

/** A paused / blocked account: why, and the way out right there. The app picks the wording and what the buttons do. */
export function NoticePanel({ title, body, children, compact, className }: NoticePanelProps) {
  return (
    <div className={cn("flex w-full flex-col gap-4", compact && "bg-secondary p-3 md:p-4", className)}>
      <div className={cn("flex flex-col gap-1", !compact && "items-center text-center")}>
        <h2 className={cn("font-semibold", compact ? "text-sm" : "text-lg")}>{title}</h2>
        {body && <p className="text-sm text-muted-foreground">{body}</p>}
      </div>
      {children}
    </div>
  );
}
