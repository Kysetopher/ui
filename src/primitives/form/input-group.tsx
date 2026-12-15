"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../action/button";

/**
 * One filled bar that holds an input plus addons (icon, text, `Kbd`, buttons) at either end.
 *
 *   <InputGroup>
 *     <InputGroupAddon><Icon name="search" /></InputGroupAddon>
 *     <InputGroupInput placeholder="Search" />
 *     <InputGroupAddon align="end"><InputGroupButton aria-label="Clear"><Icon name="x" /></InputGroupButton></InputGroupAddon>
 *   </InputGroup>
 */
export function InputGroup({ className, invalid, ...props }: ComponentProps<"div"> & { invalid?: boolean }) {
  return (
    <div
      role="group"
      data-slot="input-group"
      aria-invalid={invalid || undefined}
      className={cn(
        "flex h-7 w-full items-center pointer-coarse:h-10 pointer-coarse:text-base rounded-md bg-secondary text-sm text-foreground",
        "has-[[data-slot=input-group-control]:focus-visible]:ring-1 has-[[data-slot=input-group-control]:focus-visible]:ring-ring",
        "aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive",
        "has-[[data-slot=input-group-control]:disabled]:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function InputGroupAddon({ align = "start", className, onClick, ...props }: ComponentProps<"div"> & { align?: "start" | "end" }) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(
        "flex shrink-0 cursor-text items-center gap-1 px-2 text-muted-foreground select-none",
        align === "end" && "order-last",
        className,
      )}
      onClick={(e) => {
        onClick?.(e);
        if ((e.target as HTMLElement).closest("button")) return;
        e.currentTarget.parentElement?.querySelector<HTMLElement>("[data-slot=input-group-control]")?.focus();
      }}
      {...props}
    />
  );
}

/** A small ghost button that sits inside an addon (clear, show/hide, submit). Give icon-only ones an aria-label. */
export function InputGroupButton({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button variant="ghost" className={cn("h-5 px-1.5 text-xs pointer-coarse:h-8 pointer-coarse:px-2", className)} {...props} />;
}

export function InputGroupText({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("flex items-center gap-1 text-sm text-muted-foreground", className)} {...props} />;
}

export function InputGroupInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input-group-control"
      className={cn("h-full min-w-0 flex-1 bg-transparent px-2 outline-none placeholder:text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * A multi-line control for an InputGroup (a chat box). It grows with its text up to `maxHeight` px, then scrolls.
 * Give the group `className="h-auto min-h-8 items-end"` so the bar grows with it and the addons sit at the bottom.
 */
export function InputGroupTextarea({ className, value, maxHeight = 128, rows = 1, ref: outerRef, ...props }: ComponentProps<"textarea"> & { maxHeight?: number }) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, maxHeight]);
  return (
    <textarea
      data-slot="input-group-control"
      ref={(el) => {
        ref.current = el;
        if (typeof outerRef === "function") outerRef(el);
        else if (outerRef) (outerRef as { current: HTMLTextAreaElement | null }).current = el;
      }}
      value={value}
      rows={rows}
      className={cn("min-h-8 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-1.5 leading-5 outline-none placeholder:text-muted-foreground", className)}
      {...props}
    />
  );
}
