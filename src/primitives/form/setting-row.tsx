import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Field } from "./field";

export type SettingRowProps = {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** The control fills the column (Slider, SelectField, Input). Default: sized by content and right-aligned (Switch, Button, Badge). */
  fill?: boolean;
  className?: string;
  /** The trailing control: Switch, Slider, SelectField, Button ... */
  children: ReactNode;
};

/** One line of a settings card: label + hint on the left, the control on the right. Built on `Field inline`. */
export function SettingRow({ label, hint, error, fill, className, children }: SettingRowProps) {
  return (
    <Field
      inline
      label={label}
      hint={hint}
      error={error}
      className={cn("py-2", fill ? "sm:grid-cols-[1fr_14rem]" : "sm:grid-cols-[1fr_auto]", className)}
    >
      <span className={cn("flex items-center", fill ? "w-full" : "justify-end gap-2")}>{children}</span>
    </Field>
  );
}
