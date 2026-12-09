import { cn } from "../../lib/cn";

/** How one plan looks. The app owns the table of these; every component below takes one. */
export type PlanStyle = {
  label: string;
  /** Stacked ^ chevrons, one per tier. 0 draws a hollow dot (a free trial). */
  chevrons: 0 | 1 | 2 | 3;
  /** The tile / coin face. */
  color: string;
  /** A darker shade of it: the coin's rim. */
  deep: string;
  /** Marks and text that sit on `color`. */
  ink: string;
};

function Shapes({ chevrons }: { chevrons: 0 | 1 | 2 | 3 }) {
  if (chevrons === 0) return <circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />;
  const step = 3.5;
  const top = (12 - (4 + step * (chevrons - 1))) / 2;
  return (
    <>
      {Array.from({ length: chevrons }, (_, i) => {
        const y = top + i * step;
        return <path key={i} d={`M2.5 ${y + 4} L6 ${y + 0.5} L9.5 ${y + 4}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </>
  );
}

/** The plan's mark on its own, in the surrounding text colour. */
export function PlanMark({ chevrons, size = 12 }: { chevrons: 0 | 1 | 2 | 3; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
      <Shapes chevrons={chevrons} />
    </svg>
  );
}

/** A plan as a flat coin: rim, face, fine inner ring, the mark pressed in, a small sheen. */
export function PlanCoin({ plan, size = 48, className }: { plan: PlanStyle; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={cn("shrink-0", className)}>
      <circle cx="24" cy="24" r="23" fill={plan.deep} />
      <circle cx="24" cy="24" r="20.5" fill={plan.color} />
      <circle cx="24" cy="24" r="16.5" fill="none" stroke={plan.deep} strokeOpacity="0.55" strokeWidth="1" />
      <g transform="translate(12 12) scale(2)" style={{ color: plan.deep }}>
        <Shapes chevrons={plan.chevrons} />
      </g>
      <path d="M11.5 19 A14 14 0 0 1 19.5 11" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const SIZE = {
  sm: { box: "h-5 text-[11px]", tile: "w-5", label: "gap-1 px-2", mark: 11, ring: 11 },
  md: { box: "h-6 text-xs", tile: "w-6", label: "gap-1.5 px-2.5", mark: 13, ring: 13 },
  lg: { box: "h-8 text-sm", tile: "w-8", label: "gap-2 px-3", mark: 17, ring: 17 },
} as const;

function MeterRing({ fraction, size }: { fraction: number; size: number }) {
  const stroke = Math.max(2, size / 6);
  const radius = (size - stroke) / 2;
  const c = 2 * Math.PI * radius;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} strokeDasharray={`${fraction * c} ${c}`} strokeLinecap="round" />
    </svg>
  );
}

export type PlanBadgeProps = {
  plan: PlanStyle;
  size?: keyof typeof SIZE;
  /** Add a small usage ring and percentage: the share of the allowance left (0 to 1). */
  meter?: number;
  className?: string;
};

/** A plan badge: a tile in the plan's colour holding its mark, then its name. With `meter`, a usage ring and percent. */
export function PlanBadge({ plan, size = "md", meter, className }: PlanBadgeProps) {
  const d = SIZE[size];
  const pct = meter === undefined ? null : `${Math.round(Math.min(Math.max(meter, 0), 1) * 100)}%`;
  return (
    <span className={cn("inline-flex shrink-0 items-stretch overflow-hidden whitespace-nowrap rounded-md border border-border bg-secondary font-semibold text-foreground", d.box, className)} title={pct ? `${plan.label}: ${pct} left` : plan.label}>
      <span className={cn("flex items-center justify-center", d.tile)} style={{ backgroundColor: plan.color, color: plan.ink }}>
        <PlanMark chevrons={plan.chevrons} size={d.mark} />
      </span>
      <span className={cn("flex items-center", d.label)}>
        {plan.label}
        {pct && (
          <>
            <span className="mx-0.5 h-3 w-px bg-current opacity-25" aria-hidden="true" />
            <MeterRing fraction={Math.min(Math.max(meter!, 0), 1)} size={d.ring} />
            <span className="font-medium tabular-nums">{pct}<span className="sr-only"> left</span></span>
          </>
        )}
      </span>
    </span>
  );
}
