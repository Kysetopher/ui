import type { ComponentProps, ReactNode } from "react";
import { Card, CardHeader, CardTitle } from "../../primitives/display/card";
import { cn } from "../../lib/cn";
import { ScrollArea } from "../../primitives/scroll/scroll-area";

export type ScrollableCardProps = Omit<ComponentProps<typeof Card>, "children" | "title"> & {
  /** Title in the fixed header above the scrolling body. */
  title: ReactNode;
  /** Right side of the header: actions, filters, a search field. */
  actions?: ReactNode;
  bodyClassName?: string;
  children?: ReactNode;
};

/** A Card with a fixed header and a scrolling body that fills the rest. Give it (or its parent) a height. */
export function ScrollableCard({ title, actions, children, className, bodyClassName, ...props }: ScrollableCardProps) {
  return (
    <Card className={cn("flex h-full min-h-0 flex-col", className)} {...props}>
      <CardHeader className="shrink-0 items-center gap-4 border-b border-border px-4 py-2.5">
        <CardTitle className="select-none">{title}</CardTitle>
        {actions}
      </CardHeader>
      <ScrollArea className="min-h-0 flex-1">
        <div className={cn("space-y-4 p-4 text-sm", bodyClassName)}>{children}</div>
      </ScrollArea>
    </Card>
  );
}
