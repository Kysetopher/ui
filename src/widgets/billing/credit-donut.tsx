import type { ReactNode } from "react";

/** One section of the donut: a colour and how much it is. */
export type DonutSegment = { color: string; value: number };

type Arc = { color: string; start: number; length: number };

/** Lays sections end to end against `total` per ring: what fits is the outer ring, the rest overflows onto the inner ring. */
function layOut(segments: DonutSegment[], total: number) {
  const outer: Arc[] = [];
  const inner: Arc[] = [];
  if (total <= 0) return { outer, inner };
  let pos = 0;
  for (const { color, value } of segments) {
    let remaining = Math.max(value, 0) / total;
    while (remaining > 0 && pos < 2) {
      const end = pos < 1 ? 1 : 2;
      const length = Math.min(remaining, end - pos);
      (pos < 1 ? outer : inner).push({ color, start: pos % 1, length });
      pos += length;
      remaining -= length;
    }
  }
  return { outer, inner };
}

export type CreditDonutProps = {
  segments: DonutSegment[];
  /** A full ring is this much (the allowance). More than this continues on a thinner inner ring. */
  total: number;
  size?: number;
  strokeWidth?: number;
  /** The middle. Default: the sum as a percentage of `total`. */
  label?: ReactNode;
};

/** A gas-gauge reading (full = all left), not a progress bar: sections end to end on one ring, overflow on an inner ring. Static SVG. */
export function CreditDonut({ segments, total, size = 88, strokeWidth = 10, label }: CreditDonutProps) {
  const { outer, inner } = layOut(segments, total);
  const c = size / 2;
  const outerR = (size - strokeWidth) / 2;
  const innerW = strokeWidth * 0.6;
  const innerR = outerR - strokeWidth / 2 - innerW / 2 - 2;
  const sum = segments.reduce((s, x) => s + Math.max(x.value, 0), 0);
  const ring = (arcs: Arc[], r: number, w: number) => {
    const circ = 2 * Math.PI * r;
    // Last section first, so each rounded end sits on top of the next one's start.
    return [...arcs].reverse().map((a, i) =>
      a.length > 0 ? <circle key={i} cx={c} cy={c} r={r} fill="none" stroke={a.color} strokeWidth={w} strokeDasharray={`${a.length * circ} ${circ}`} strokeDashoffset={-a.start * circ} strokeLinecap="round" className="transition-[stroke-dasharray,stroke-dashoffset] duration-200 ease-out" /> : null,
    );
  };
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={c} cy={c} r={outerR} fill="none" stroke="var(--color-muted)" strokeWidth={strokeWidth} />
        {ring(outer, outerR, strokeWidth)}
        {inner.length > 0 && (
          <>
            <circle cx={c} cy={c} r={innerR} fill="none" stroke="var(--color-muted)" strokeWidth={innerW} />
            {ring(inner, innerR, innerW)}
          </>
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold">{label ?? `${Math.round(total > 0 ? (sum / total) * 100 : 0)}%`}</div>
    </div>
  );
}
