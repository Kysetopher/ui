import * as PopoverPrimitive from "@radix-ui/react-popover";
import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;
export const PopoverClose = PopoverPrimitive.Close;

/** A floating panel anchored to its trigger. */
export function PopoverContent({
  className,
  align = "start",
  sideOffset = 4,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 rounded-md p-3 text-sm text-popover-foreground shadow-popup outline-none",
          "data-[state=open]:animate-[ui-fade-in_120ms_ease-out]",
          className,
          "bg-popover", // always opaque, whatever the caller passes
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
