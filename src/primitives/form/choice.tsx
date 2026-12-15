"use client";

import { cn } from "../../lib/cn";

export type ChoiceProps = { value: string; onChange: (v: string) => void; options: string[]; className?: string };

/** Up to about five options as one row of buttons (Yes / No, a short list). For more, use Select. */
export function Choice({ value, onChange, options, className }: ChoiceProps) {
  return (
    <div role="radiogroup" className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={cn(
            "border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            value === o ? "border-primary bg-accent text-accent-foreground" : "border-border bg-input text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
