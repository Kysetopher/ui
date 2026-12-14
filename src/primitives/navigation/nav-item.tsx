import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type NavItemProps = ComponentProps<"button"> & {
  icon?: IconName;
  /** The current place: filled, full-strength text. */
  active?: boolean;
  /** Trailing number (unread, items ...). */
  count?: number | string;
};

/** A row in a sidebar or quick-access list: icon, label, optional count. */
export function NavItem({ icon, active, count, className, children, ...props }: NavItemProps) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-7 pointer-coarse:h-10 w-full select-none items-center gap-2 px-2 text-left text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none",
        className,
      )}
      {...props}
    >
      {icon && <Icon name={icon} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {count != null && <span className="text-xs tabular-nums text-muted-foreground">{count}</span>}
    </button>
  );
}
