import type { ReactNode } from "react";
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
  return (
    <ScrollArea className={cn(horizontal ? "w-full" : "h-full", className)}>
      <div role="group" aria-label={ariaLabel} className={cn("flex gap-1 p-1.5", horizontal ? "flex-row" : "flex-col")}>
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
