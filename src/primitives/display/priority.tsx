import { cn } from "../../lib/cn";
import { ChevronStackShapes } from "./chevron-stack";

/** A priority is a number from 0 (none) to 1 (urgent); any value between is allowed. Its tier is the nearest preset. */
export const PRIORITY_TIERS = [
  { value: 0, label: "None" },
  { value: 0.25, label: "Low" },
  { value: 0.5, label: "Medium" },
  { value: 0.75, label: "High" },
  { value: 1, label: "Urgent" },
] as const;

export type PriorityTier = 0 | 1 | 2 | 3 | 4;

/** The tier (0 none … 4 urgent) of a priority from 0 to 1: the nearest preset. */
export function priorityTier(value: number): PriorityTier {
  if (!(value > 0)) return 0;
  return Math.max(1, Math.min(4, Math.round(value * 4))) as PriorityTier;
}

/** "High", or "High (0.70)" when the value sits between presets. */
export function priorityText(value: number): string {
  const tier = PRIORITY_TIERS[priorityTier(value)];
  return !(value > 0) || Math.abs(tier.value - value) < 0.001 ? tier.label : `${tier.label} (${value.toFixed(2)})`;
}

// Theme tokens only: the higher the tier, the louder (muted, text, warn, bad).
const TONE: Record<PriorityTier, { tile: string; mark: string }> = {
  0: { tile: "bg-secondary", mark: "text-muted-foreground" },
  1: { tile: "bg-secondary", mark: "text-muted-foreground" },
  2: { tile: "bg-secondary", mark: "text-foreground" },
  3: { tile: "bg-warn/15", mark: "text-warn" },
  4: { tile: "bg-bad/15", mark: "text-bad" },
};

const SIZE = {
  sm: { box: "h-5 text-[11px]", tile: "w-5", label: "px-1.5", mark: 11 },
  md: { box: "h-6 text-xs", tile: "w-6", label: "px-2", mark: 13 },
  lg: { box: "h-8 text-sm", tile: "w-8", label: "px-2.5", mark: 17 },
} as const;

export type PriorityMarkProps = {
  /** 0 (none) … 1 (urgent). */
  value: number;
  /** px (default 12). */
  size?: number;
  /** Tier colour (default); false keeps the surrounding text colour. */
  tone?: boolean;
  className?: string;
};

/** A priority's chevron stack on its own: one ^ for Low up to four for Urgent, a hollow dot for none. */
export function PriorityMark({ value, size = 12, tone = true, className }: PriorityMarkProps) {
  const tier = priorityTier(value);
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className={cn("shrink-0", tone && TONE[tier].mark, className)}>
      <ChevronStackShapes chevrons={tier} />
    </svg>
  );
}

export type PriorityBadgeProps = {
  /** 0 (none) … 1 (urgent). */
  value: number;
  size?: keyof typeof SIZE;
  /** Show the tier's name beside the tile (default true); false leaves the tile alone (narrow columns). */
  label?: boolean;
  /** Hover text; default "Priority High" (with the value when it sits between presets). */
  title?: string;
  className?: string;
};

/** A priority badge, like a plan badge: a tile tinted by tier holding its chevron stack, then the tier's name. */
export function PriorityBadge({ value, size = "sm", label = true, title, className }: PriorityBadgeProps) {
  const d = SIZE[size];
  const tier = priorityTier(value);
  const text = priorityText(value);
  return (
    <span
      role="img"
      aria-label={`Priority ${text}`}
      title={title ?? `Priority ${text}`}
      className={cn("inline-flex shrink-0 items-stretch overflow-hidden whitespace-nowrap rounded-md border border-border bg-secondary font-semibold text-foreground", d.box, className)}
    >
      <span className={cn("flex items-center justify-center", d.tile, TONE[tier].tile, TONE[tier].mark)}>
        <PriorityMark value={value} size={d.mark} tone={false} />
      </span>
      {label && <span className={cn("flex items-center", d.label)}>{PRIORITY_TIERS[tier].label}</span>}
    </span>
  );
}
