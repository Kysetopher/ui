import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

/** A keyboard shortcut hint: <Kbd>Ctrl K</Kbd>. */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return <kbd className={cn("rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-muted-foreground", className)} {...props} />;
}
