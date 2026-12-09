import type { CSSProperties, ReactNode } from "react";
import { cn } from "../../lib/cn";

export type ProgressBarProps = {
  label?: string;
  value: number;
  max: number;
  /** A change such as "+12%" or "-3", shown beside the percentage. */
  delta?: string;
  /** Fill colour: any CSS colour. Default: the primary. */
  color?: string;
  /** A marker line at the current position. */
  showHandle?: boolean;
  /** Slim, label-less (just the bar). */
  thin?: boolean;
  /** Replaces the default "label: value  pct%  delta" overlay. */
  children?: ReactNode;
  className?: string;
};

/** A labelled bar with the text over the fill. The value is clamped to 0..max. `thin` gives a plain 6px bar. */
export function ProgressBar({ label, value, max, delta, color, showHandle, thin, children, className }: ProgressBarProps) {
  const ratio = Math.min(Math.max(value / (max > 0 ? max : 1), 0), 1);
  const pct = ratio * 100;
  const content = children ?? (
    <>
      <span className="truncate">
        {label ? `${label}: ` : null}
        {value.toLocaleString()}
      </span>
      <span className="ml-2 flex items-center gap-2 tabular-nums">
        {Math.round(pct)}%
        {delta && <span>{delta}</span>}
      </span>
    </>
  );
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn("relative w-full overflow-hidden rounded-sm bg-secondary", thin ? "h-1.5" : "h-7", className)}
    >
      <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%`, ...(color ? { backgroundColor: color } : null) }} />
      {showHandle && <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${pct}%` }} />}
      {!thin && (
        <>
          {/* The label is drawn twice: in the text colour over the track, and again in the on-fill colour clipped to the fill, so it reads on both. */}
          <Overlay className="text-foreground">{content}</Overlay>
          <Overlay className="text-primary-foreground" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)`, ...(color ? { color: "var(--color-background)" } : null) }}>
            {content}
          </Overlay>
        </>
      )}
    </div>
  );
}

function Overlay({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 flex items-center justify-between px-3 text-xs font-medium", className)} style={style}>
      {children}
    </div>
  );
}
