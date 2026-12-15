"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { cn } from "../../lib/cn";

export type TextareaProps = ComponentProps<"textarea"> & {
  /** Grow with the content instead of scrolling. */
  autoGrow?: boolean;
};

/** A filled multi-line field, styled like Input. */
export function Textarea({ autoGrow, className, value, rows = 3, ref: outerRef, ...props }: TextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!autoGrow || !el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [autoGrow, value]);
  return (
    <textarea
      ref={(el) => {
        ref.current = el;
        if (typeof outerRef === "function") outerRef(el);
        else if (outerRef) (outerRef as { current: HTMLTextAreaElement | null }).current = el;
      }}
      value={value}
      rows={rows}
      className={cn(
        "w-full rounded-md bg-secondary px-2 py-1.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground",
        "focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50",
        autoGrow ? "resize-none" : "resize-y",
        className,
      )}
      {...props}
    />
  );
}
