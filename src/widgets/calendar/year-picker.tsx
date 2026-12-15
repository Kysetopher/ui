"use client";

import { SelectField } from "../../primitives/form/select";

export type YearPickerProps = {
  value: number | undefined;
  onChange: (year: number | undefined) => void;
  minYear?: number;
  /** Default: the current year, read at render so a long-running app doesn't keep a stale ceiling. */
  maxYear?: number;
  placeholder?: string;
  className?: string;
};

/** A year from a bounded list (newest first). Choose "Any year" to clear. */
export function YearPicker({ value, onChange, minYear = 1900, maxYear = new Date().getFullYear(), placeholder = "Any year", className }: YearPickerProps) {
  const options = [{ value: "", label: placeholder }];
  for (let y = maxYear; y >= minYear; y--) options.push({ value: String(y), label: String(y) });
  return <SelectField value={value ? String(value) : ""} onValueChange={(v) => onChange(v ? Number(v) : undefined)} options={options} placeholder={placeholder} className={className} />;
}
