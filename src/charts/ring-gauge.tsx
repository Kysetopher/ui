import type { ReactNode } from "react";
import { CHART_COLORS } from "./colors";

export type RingSegment = {
  value: number;
  /** Any CSS colour. Default: cycles the chart greys. */
  color?: string;
  label?: string;
};

export type RingGaugeProps = {
  /** Sections laid end to end around the ring, in order (plan credits, top-ups, a preview ...). */
  segments: RingSegment[];
  /** What a full ring is. Anything past it continues on a thinner inner ring (overflow). */
  total: number;
  size?: number;
  strokeWidth?: number;
  /** The track behind the segments. Any CSS colour. */
  trackColor?: string;
  /** Centre content. Default: the used share as a percentage. */
  label?: ReactNode;
  /** Small line under the centre label. */
  caption?: ReactNode;
  /** A legend under the ring. */
  legend?: boolean;
  className?: string;
};

type Arc = { index: number; start: number; length: number };

/** Lays segments end to end: the first full ring goes outside, the rest wraps onto the inner ring (capped at one more lap). */
function layOut(segments: RingSegment[], total: number) {
  const outer: Arc[] = [];
  const inner: Arc[] = [];
  if (total <= 0) return { outer, inner };
  let pos = 0;
  segments.forEach((s, index) => {
    let rest = Math.max(s.value, 0) / total;
    while (rest > 0 && pos < 2) {
      const end = pos < 1 ? 1 : 2;
      const length = Math.min(rest, end - pos);
      (pos < 1 ? outer : inner).push({ index, start: pos % 1, length });
      pos += length;
      rest -= length;
    }
  });
  return { outer, inner };
}

/**
 * A usage ring: one or several coloured sections around a track, a gas-gauge reading
 * (a full ring is the allowance). Rounded ends, an overflow ring when usage passes the
 * allowance, a centre label. One segment is the plain used/total donut.
 */
export function RingGauge({ segments, total, size = 96, strokeWidth = 10, trackColor = "var(--color-muted)", label, caption, legend, className }: RingGaugeProps) {
  const { outer, inner } = layOut(segments, total);
  const c = size / 2;
  const r = (size - strokeWidth) / 2;
  const innerStroke = strokeWidth * 0.6;
  const ri = r - strokeWidth / 2 - innerStroke / 2 - 2;
  const used = segments.reduce((s, x) => s + Math.max(x.value, 0), 0);
  const colorOf = (i: number) => segments[i].color ?? CHART_COLORS[i % CHART_COLORS.length];

  const ring = (arcs: Arc[], radius: number, width: number) => {
    const circ = 2 * Math.PI * radius;
    // Drawn last-first so each section's rounded end sits over the next one's start.
    return [...arcs].reverse().map((a, k) =>
      a.length > 0 ? (
        <circle
          key={`${a.index}-${k}`}
          cx={c}
          cy={c}
          r={radius}
          fill="none"
          stroke={colorOf(a.index)}
          strokeWidth={width}
          strokeDasharray={`${a.length * circ} ${circ}`}
          strokeDashoffset={-a.start * circ}
          strokeLinecap="round"
          className="transition-[stroke-dasharray,stroke-dashoffset] duration-200 ease-out"
        />
      ) : null,
    );
  };

  return (
    <div className={`inline-flex flex-col items-center gap-3 ${className ?? ""}`}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
          <circle cx={c} cy={c} r={r} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
          {ring(outer, r, strokeWidth)}
          {inner.length > 0 && (
            <>
              <circle cx={c} cy={c} r={ri} fill="none" stroke={trackColor} strokeWidth={innerStroke} />
              {ring(inner, ri, innerStroke)}
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {label ?? <span className="text-sm font-semibold tabular-nums">{total > 0 ? Math.round((used / total) * 100) : 0}%</span>}
          {caption && <span className="text-[10px] text-muted-foreground">{caption}</span>}
        </div>
      </div>
      {legend && (
        <ul className="flex flex-col gap-1 text-xs">
          {segments.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colorOf(i) }} />
              <span className="text-foreground">{s.label ?? `Segment ${i + 1}`}</span>
              <span className="tabular-nums text-muted-foreground">{s.value.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
