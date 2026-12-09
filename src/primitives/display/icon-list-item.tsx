import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import type { IconName } from "../../lib/icons";

export type IconListItemProps = ComponentProps<"li"> & {
  /** A Lucide name, or your own element. */
  icon: IconName | ReactNode;
  iconClassName?: string;
};

/** A list item with a leading icon, for feature lists, checklists and contact details. Use inside a `<ul>`. */
export function IconListItem({ icon, iconClassName, children, className, ...props }: IconListItemProps) {
  return (
    <li className={cn("flex items-start gap-2", className)} {...props}>
      <span className={cn("mt-0.5 shrink-0 text-primary", iconClassName)}>{typeof icon === "string" ? <Icon name={icon as IconName} aria-hidden /> : icon}</span>
      <div className="flex-1 space-y-1">{children}</div>
    </li>
  );
}
