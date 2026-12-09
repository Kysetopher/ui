import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

/**
 * Joins adjacent buttons/inputs/selects into one segmented control: inner corners and the doubled
 * border between neighbours are removed. A group that contains other groups spaces them with a gap.
 */
export function ButtonGroup({ orientation = "horizontal", className, ...props }: ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" }) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(
        "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 [&>input]:flex-1",
        orientation === "horizontal"
          ? "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:first-child)]:border-l-0 [&>*:not(:last-child)]:rounded-r-none"
          : "flex-col [&>*:not(:first-child)]:rounded-t-none [&>*:not(:first-child)]:border-t-0 [&>*:not(:last-child)]:rounded-b-none",
        className,
      )}
      {...props}
    />
  );
}

/** A non-interactive segment (label, unit, prefix) sitting flush with the buttons. */
export function ButtonGroupText({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex items-center gap-2 rounded-md bg-muted px-4 text-sm font-medium text-muted-foreground", className)} {...props} />;
}
