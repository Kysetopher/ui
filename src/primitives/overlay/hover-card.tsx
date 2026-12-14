import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";

export const HoverCard = HoverCardPrimitive.Root;
export const HoverCardTrigger = HoverCardPrimitive.Trigger;

/** A richer preview than a tooltip, shown on hover or focus of its trigger. Same surface as Popover. */
export function HoverCardContent({ className, align = "center", sideOffset = 8, ...props }: ComponentProps<typeof HoverCardPrimitive.Content>) {
  return (
    <HoverCardPrimitive.Portal>
      <HoverCardPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn("z-50 w-72 rounded-md bg-popover p-3 text-sm text-popover-foreground shadow-popup outline-none data-[state=open]:animate-[ui-fade-in_120ms_ease-out]", className)}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  );
}

/** A small external-link row for the bottom of a HoverCardContent. */
export function HoverCardLink({ href, children = "Open link", className }: { href: string; children?: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn("inline-flex items-center gap-1.5 rounded-md bg-secondary px-2 py-1 text-xs font-medium transition-colors hover:bg-accent active:bg-pressed active:transition-none", className)}>
      {children}
      <Icon name="external-link" size="sm" />
    </a>
  );
}
