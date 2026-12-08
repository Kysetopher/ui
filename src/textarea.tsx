import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { cn } from "./cn";

export type TextareaProps = ComponentProps<"textarea"> & {
  /** Grow with the content instead of scrolling. */
  autoGrow?: boolean;
};

/** A filled multi-line field, styled like Input. */
export function Textarea({ autoGrow, className, value, rows = 3, ...props }: TextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!autoGrow || !el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [autoGrow, value]);
  return (
    <textarea
      ref={ref}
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
