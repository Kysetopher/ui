import { cn } from "../../lib/cn";

const TONES = {
  neutral: "bg-muted-foreground",
  good: "bg-good",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-info",
} as const;

export type StatusDotTone = keyof typeof TONES;

/** A small dot for connection state. Colour carries meaning only; pass `label` for screen readers. */
export function StatusDot({ tone = "neutral", label, className }: { tone?: StatusDotTone; label?: string; className?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      title={label}
      className={cn("inline-block size-2 shrink-0 rounded-full", TONES[tone], className)}
    />
  );
}
