"use client";

import type { ComponentProps, ReactNode } from "react";
import { Card, CardHeader, CardTitle } from "../../primitives/display/card";
import { cn } from "../../lib/cn";
import { ScrollArea } from "../../primitives/scroll/scroll-area";
import { Icon } from "../../primitives/display/icon";

export type ScrollableCardProps = Omit<ComponentProps<typeof Card>, "children" | "title"> & {
  /** Title in the fixed header above the scrolling body. */
  title: ReactNode;
  /** Right side of the header: actions, filters, a search field. */
  actions?: ReactNode;
  bodyClassName?: string;
  /** Shows a remove (trash) button in the header when given (dashboard tiles). */
  onRemove?: () => void;
  removeLabel?: string;
  /** Class on the header so a grid/drag library can use it as the drag handle (e.g. react-grid-layout's `draggableHandle`). */
  dragHandleClassName?: string;
  children?: ReactNode;
};

/** A Card with a fixed header and a scrolling body that fills the rest. Give it (or its parent) a height. */
export function ScrollableCard({ title, actions, children, className, bodyClassName, onRemove, removeLabel = "Remove", dragHandleClassName, ...props }: ScrollableCardProps) {
  return (
    <Card className={cn("flex h-full min-h-0 flex-col", className)} {...props}>
      <CardHeader className={cn("shrink-0 items-center gap-4 border-b border-border px-4 py-2.5", dragHandleClassName)}>
        <CardTitle className="select-none">{title}</CardTitle>
        {actions}
        {onRemove && (
          <button
            type="button"
            aria-label={removeLabel}
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            // keep a surrounding drag layout from starting a drag on the button
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="ml-auto flex size-6 items-center justify-center text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:opacity-70 active:transition-none"
          >
            <Icon name="trash-2" size="sm" />
          </button>
        )}
      </CardHeader>
      <ScrollArea className="min-h-0 flex-1">
        <div className={cn("space-y-4 p-4 text-sm", bodyClassName)}>{children}</div>
      </ScrollArea>
    </Card>
  );
}
