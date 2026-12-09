import { cn } from "../../lib/cn";

const TONES = {
  neutral: "bg-muted-foreground",
  good: "bg-good",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-info",
} as const;

export type StatusDotTone = keyof typeof TONES;

/** A small dot for connection state. Colour carries meaning only; pass `label` for screen readers. `pulse` adds a ping ring for live state. */
export function StatusDot({ tone = "neutral", label, pulse, className }: { tone?: StatusDotTone; label?: string; pulse?: boolean; className?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      title={label}
      className={cn("relative inline-flex size-2 shrink-0", className)}
    >
      {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", TONES[tone])} />}
      <span className={cn("relative inline-block size-2 rounded-full", TONES[tone])} />
    </span>
  );
}
