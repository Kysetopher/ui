"use client";

import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import type { IconName } from "../../lib/icons";

export type StatProps = { label: string; value: ReactNode; hint?: string; icon?: IconName; onClick?: () => void; className?: string };

/** A stat tile: small label, big number, optional hint. Becomes a button when `onClick` is given. */
export function Stat({ label, value, hint, icon, onClick, className }: StatProps) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={cn(
        "flex flex-col gap-1 border border-border bg-card p-4 text-left",
        onClick && "transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:bg-pressed active:transition-none",
        className,
      )}
    >
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon && <Icon name={icon} className="size-3.5" aria-hidden />}
        {label}
      </span>
      <span className="text-2xl font-semibold tabular-nums tracking-tight">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </Tag>
  );
}
