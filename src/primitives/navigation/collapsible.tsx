"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";

export type CollapsibleProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A built-in header button with a chevron. Omit to drive `open` from your own control. */
  label?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Classes for the header button (when `label` is given). */
  headerClassName?: string;
};

/**
 * Content that folds away, with a short slide (grid rows 0fr → 1fr: no height measuring).
 * Controlled (`open` + `onOpenChange`) or uncontrolled (`defaultOpen`).
 */
export function Collapsible({ open, defaultOpen = false, onOpenChange, label, children, className, headerClassName }: CollapsibleProps) {
  const [inner, setInner] = useState(defaultOpen);
  const id = useId();
  const isOpen = open ?? inner;
  const set = (v: boolean) => {
    if (open === undefined) setInner(v);
    onOpenChange?.(v);
  };
  return (
    <div className={className}>
      {label != null && (
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => set(!isOpen)}
          className={cn("flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-accent active:bg-pressed active:transition-none", headerClassName)}
        >
          <Icon name="chevron-right" size="sm" className={cn("transition-transform duration-200", isOpen && "rotate-90")} />
          {label}
        </button>
      )}
      <div
        id={id}
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-out", isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
