import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Badge } from "../display/badge";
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
        // always opaque, like a tooltip: bg-popover comes last, so no caller's className (a see-through wrapper around a
        // glass card, 2026-12-23) can make a hover card transparent
        className={cn("z-50 w-72 rounded-md p-3 text-sm text-popover-foreground shadow-popup outline-none data-[state=open]:animate-[ui-fade-in_120ms_ease-out]", className, "bg-popover")}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  );
}

/** A small external-link row for the bottom of a HoverCardContent. */
export function HoverCardLink({ href, children = "Open link", className }: { href: string; children?: ReactNode; className?: string }) {
  return (
    <Badge size="md" href={href} className={cn("text-foreground", className)}>
      {children}
      <Icon name="external-link" size="sm" />
    </Badge>
  );
}
