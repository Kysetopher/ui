import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import type { IconName } from "../../lib/icons";

export type EmptyStateProps = { icon?: IconName; title?: string; children?: ReactNode; className?: string };

/**
 * "Nothing here yet". With a `title` it is a dashed box (icon, title, explanation or action);
 * without one it is a muted one-liner, also used for loading and error text.
 */
export function EmptyState({ icon = "inbox", title, children, className }: EmptyStateProps) {
  if (!title) return <p className={cn("py-2 text-sm text-muted-foreground", className)}>{children}</p>;
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 border border-dashed border-border px-6 py-14 text-center", className)}>
      <Icon name={icon} className="size-6 text-muted-foreground" aria-hidden />
      <p className="text-sm font-medium">{title}</p>
      {children && <div className="max-w-sm text-xs text-muted-foreground">{children}</div>}
    </div>
  );
}
