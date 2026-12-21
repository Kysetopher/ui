"use client";

import { useEffect, useState } from "react";
import { cn } from "../lib/cn";

export type ClockProps = {
  /** Show the date line under the time. Default true. */
  date?: boolean;
  /** 12-hour clock. Default: the locale's. */
  hour12?: boolean;
  /** A fixed time (a mock, a test). Leave out for the real one. */
  now?: Date;
  className?: string;
};

/** The time (and the date) in large, quiet type. Ticks on the minute; works offline. */
export function Clock({ date = true, hour12, now, className }: ClockProps) {
  const [t, setT] = useState<Date | null>(now ?? null);
  useEffect(() => {
    if (now) return setT(now);
    const tick = () => setT(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [now]);
  // First render has no time (server and client agree), the effect fills it in.
  const time = t?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12 }) ?? "";
  const day = t?.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }) ?? "";
  return (
    <div className={cn("select-none leading-none", className)} aria-live="off">
      <div className="whitespace-nowrap text-4xl font-light tabular-nums tracking-tight text-foreground">{time || " "}</div>
      {date && <div className="mt-2 whitespace-nowrap text-sm text-muted-foreground">{day || " "}</div>}
    </div>
  );
}
