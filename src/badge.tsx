import type { ReactNode } from "react";
import { cn } from "./cn";
import { Icon } from "./icon";
import type { IconName } from "./icons";

const TONES = {
  neutral: "bg-secondary text-muted-foreground",
  // status tones carry meaning only (good / warn / bad / info)
  good: "bg-good/10 text-good",
  warn: "bg-warn/10 text-warn",
  bad: "bg-bad/10 text-bad",
  info: "bg-info/10 text-info",
} as const;

export type BadgeTone = keyof typeof TONES;

/** A small label. Neutral by default; the coloured tones are for status. */
export function Badge({ tone = "neutral", icon, className, children }: { tone?: BadgeTone; icon?: IconName; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-5 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap", TONES[tone], className)}>
      {icon && <Icon name={icon} size="sm" />}
      {children}
    </span>
  );
}
