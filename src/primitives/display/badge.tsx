import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import type { IconName } from "../../lib/icons";

const TONES = {
  neutral: "bg-secondary text-muted-foreground",
  // status tones carry meaning only (good / warn / bad / info)
  good: "bg-good/10 text-good",
  warn: "bg-warn/10 text-warn",
  bad: "bg-bad/10 text-bad",
  info: "bg-info/10 text-info",
} as const;

export type BadgeTone = keyof typeof TONES;

export type BadgeProps = {
  tone?: BadgeTone;
  icon?: IconName;
  /** Makes it a removable tag: adds an ✕ button that calls this. */
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
  children: ReactNode;
};

/** A small label. Neutral by default; the coloured tones are for status. */
export function Badge({ tone = "neutral", icon, onRemove, removeLabel = "Remove", className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-md pl-1.5 text-xs font-medium whitespace-nowrap",
        onRemove ? "pr-0" : "pr-1.5",
        TONES[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} size="sm" />}
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          className="flex size-5 items-center justify-center transition-colors hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none"
        >
          <Icon name="x" size="sm" />
        </button>
      )}
    </span>
  );
}
