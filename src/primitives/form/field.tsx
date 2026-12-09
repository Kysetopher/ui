import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type FieldProps = {
  label: ReactNode;
  required?: boolean;
  /** Muted helper text under the label (stacked) or beside it (inline). */
  hint?: ReactNode;
  /** Error text in red under the control. */
  error?: ReactNode;
  /** Label on the left, control on the right (settings rows). Default: label above the control. */
  inline?: boolean;
  className?: string;
  /** The control: Input, Textarea, SelectField, Switch ... */
  children: ReactNode;
};

/** A labelled form control. The whole thing is a <label>, so clicking the text focuses the control. */
export function Field({ label, required, hint, error, inline, className, children }: FieldProps) {
  const text = (
    <span className="flex flex-col gap-0.5">
      <span className="text-sm font-medium leading-snug">
        {label}
        {required && (
          <span className="ml-1 text-bad" aria-label="required">
            *
          </span>
        )}
      </span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </span>
  );
  return (
    <label className={cn(inline ? "grid items-center gap-1 sm:grid-cols-[1fr_8rem] sm:gap-4" : "flex flex-col gap-1.5", className)}>
      {text}
      <span className="flex flex-col gap-1">
        {children}
        {error && <span className="text-xs text-bad">{error}</span>}
      </span>
    </label>
  );
}
