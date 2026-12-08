import type { ComponentProps, ReactNode } from "react";
import { cn } from "../cn";

export type AppShellProps = ComponentProps<"div"> & {
  /** Usually a <Sidebar>. */
  sidebar?: ReactNode;
};

/** Full-height app frame: sidebar on the left, the rest fills the remaining space. */
export function AppShell({ sidebar, className, children, ...props }: AppShellProps) {
  return (
    <div className={cn("flex h-full min-h-0", className)} {...props}>
      {sidebar}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
