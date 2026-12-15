"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "../../primitives/action/button";
import { cn } from "../../lib/cn";
import { ScrollArea } from "../../primitives/scroll/scroll-area";

export type SlideSelectorItem = { value: string; label: ReactNode };

export type SlideSelectorProps = {
  items: SlideSelectorItem[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  /** "square": fixed tiles (numbers). "pill": rounded, width follows the label. */
  variant?: "pill" | "square";
  className?: string;
  "aria-label"?: string;
};

/** A scrolling strip of single-choice buttons: the hour, minute and year columns of the date-time picker. */
export function SlideSelector({ items, selectedValue, onSelect, orientation = "vertical", variant = "square", className, "aria-label": ariaLabel }: SlideSelectorProps) {
  const horizontal = orientation === "horizontal";
  const group = useRef<HTMLDivElement>(null);
  // open on the chosen item (e.g. hour 8 of 12), not at the top: centre it in the nearest scroller, once
  // (a frame later: in a popover the scroller has no size yet while it mounts)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const on = group.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      let box = group.current?.parentElement ?? null;
      while (box && !(horizontal ? box.scrollWidth > box.clientWidth : box.scrollHeight > box.clientHeight)) box = box.parentElement;
      if (!on || !box) return;
      const a = on.getBoundingClientRect();
      const r = box.getBoundingClientRect();
      if (horizontal) box.scrollLeft += a.left - r.left - (r.width - a.width) / 2;
      else box.scrollTop += a.top - r.top - (r.height - a.height) / 2;
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ScrollArea className={cn(horizontal ? "w-full" : "h-full", className)}>
      <div ref={group} role="group" aria-label={ariaLabel} className={cn("flex gap-1 p-1.5", horizontal ? "flex-row" : "flex-col")}>
        {items.map((it) => {
          const on = selectedValue === it.value;
          return (
            <Button key={it.value} aria-pressed={on} variant={on ? "primary" : "ghost"} className={cn("shrink-0", variant === "pill" ? "rounded-full px-4" : "min-w-9 px-0")} onClick={() => onSelect(it.value)}>
              {it.label}
            </Button>
          );
        })}
      </div>
    </ScrollArea>
  );
}
