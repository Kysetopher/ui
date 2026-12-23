"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/cn";

const Provided = createContext(false);

/** Wrap the app once: <TooltipProvider delayDuration={300}> (tooltips then share one delay: moving between them is
 * instant). Optional: a tooltip outside one brings its own, so a page without it can't crash. */
export function TooltipProvider({ children, ...props }: ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider {...props}>
      <Provided.Provider value={true}>{children}</Provided.Provider>
    </TooltipPrimitive.Provider>
  );
}

export type TooltipProps = {
  content: ReactNode;
  /** The element to hint on (must accept a ref: a button, a span ...). */
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
};

/** A hover/focus hint. No content, no tooltip. */
export function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  const provided = useContext(Provided);
  if (!content) return <>{children}</>;
  const tip = (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className={cn("z-50 max-w-xs rounded-md px-2.5 py-1.5 text-xs text-popover-foreground shadow-popup", className, "bg-popover")}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
  return provided ? tip : <TooltipPrimitive.Provider delayDuration={300}>{tip}</TooltipPrimitive.Provider>;
}
