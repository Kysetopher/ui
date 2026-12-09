import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type InputProps = ComponentProps<"input"> & {
  /** Leading icon (e.g. "search"). */
  icon?: IconName;
};

/** A filled text field, no border. `className` styles the wrapper. */
export function Input({ icon, className, ...props }: InputProps) {
  return (
    <div className={cn("relative flex items-center", className)}>
      {icon && <Icon name={icon} className="pointer-events-none absolute left-2 text-muted-foreground" />}
      <input
        className={cn(
          "h-7 w-full rounded-md pointer-coarse:h-10 pointer-coarse:text-base bg-secondary px-2 text-sm text-foreground outline-none placeholder:text-muted-foreground",
          "focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50",
          icon && "pl-7",
        )}
        {...props}
      />
    </div>
  );
}
