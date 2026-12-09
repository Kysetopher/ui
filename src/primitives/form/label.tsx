import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

export type LabelProps = ComponentProps<"label"> & { required?: boolean };

/** A form field label; `required` adds a red asterisk. */
export function Label({ required, className, children, ...props }: LabelProps) {
  return (
    <label className={cn("text-sm font-medium leading-snug", className)} {...props}>
      {children}
      {required && (
        <span className="ml-1 text-bad" aria-label="required">
          *
        </span>
      )}
    </label>
  );
}
