"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";

export type CopyableCellProps = {
  /** The text shown, and copied. */
  value: string;
  /** Tooltip. Default "Copy". */
  label?: string;
  /** Copy something other than what is shown (a full id for a shortened one). */
  copyValue?: string;
  disabled?: boolean;
  className?: string;
};

/** Text that copies itself on click, with a copy icon on hover that turns into a check. For table cells, ids, tokens. */
export function CopyableCell({ value, label = "Copy", copyValue, disabled, className }: CopyableCellProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    if (disabled) return;
    await navigator.clipboard.writeText(copyValue ?? value);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button type="button" onClick={copy} disabled={disabled} title={label} className={cn("group inline-flex max-w-full items-center gap-1 overflow-hidden rounded-md px-2 py-1 text-left outline-none hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring active:bg-pressed active:transition-none", className)}>
      <span className="min-w-0 truncate">{value}</span>
      <Icon name={copied ? "check" : "copy"} size="sm" className={cn("transition-opacity", copied ? "text-good opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")} />
    </button>
  );
}
