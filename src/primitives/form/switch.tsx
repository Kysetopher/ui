"use client";

import { cn } from "../../lib/cn";
import { useControl } from "../../registry/use-control";

export type SwitchProps = {
  checked: boolean;
  onChange: (v: boolean) => void;
  /** Accessible name (there is no visible label). */
  label: string;
  disabled?: boolean;
  /** Middle position: some on, some off. */
  mixed?: boolean;
  title?: string;
  /** DOM id (e.g. for a <label htmlFor>). */
  id?: string;
  /** The declared tool (defineTool name in the app's help.ts) this switch runs. Only then can an agent toggle it. */
  tool?: string;
};

/** An on/off toggle. Clicks don't reach a row or header behind it. */
export function Switch({ checked, onChange, label, disabled, mixed, title, id, tool }: SwitchProps) {
  const controlId = useControl({
    role: "switch",
    name: label,
    state: { checked: mixed ? "mixed" : checked, disabled: !!disabled },
    ...(tool ? { tool, actions: ["toggle"] } : {}),
  });
  return (
    <button
      id={id}
      type="button"
      role="switch"
      data-control={controlId}
      aria-checked={mixed ? "mixed" : checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cn(
        "group relative inline-flex h-5 w-9 shrink-0 pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-[''] items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        checked || mixed ? "bg-primary" : "bg-secondary",
        mixed && "opacity-60",
        disabled && "cursor-not-allowed opacity-30",
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full transition-transform group-active:scale-90",
          checked || mixed ? "bg-primary-foreground" : "bg-muted-foreground",
          checked ? "translate-x-[1.1rem]" : mixed ? "translate-x-[0.55rem]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
