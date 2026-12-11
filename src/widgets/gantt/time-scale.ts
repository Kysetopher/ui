import { addDays, differenceInCalendarDays, startOfDay } from "date-fns";
import type { GanttDate } from "./types";

export const DAY_MS = 864e5;

export function toDate(value: GanttDate | null | undefined): Date | null {
  if (value == null || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/** The time axis: whole days from `first`, `dayWidth` px each. */
export type GanttScale = {
  first: Date;
  days: number;
  dayWidth: number;
  width: number;
  /** px from the axis start */
  x: (d: Date) => number;
  /** the i-th day */
  day: (i: number) => Date;
};

export function createScale(first: Date, days: number, dayWidth: number): GanttScale {
  const t0 = first.getTime();
  return {
    first,
    days,
    dayWidth,
    width: days * dayWidth,
    x: (d) => ((d.getTime() - t0) / DAY_MS) * dayWidth,
    day: (i) => addDays(first, i),
  };
}

/** The days to show: everything in `dates` and today (+ two weeks), with a little padding either side. */
export function rangeOf(dates: (Date | null)[], today: Date, padBefore = 2, padAfter = 3): { first: Date; days: number } {
  const times = dates.filter((d): d is Date => !!d).map((d) => d.getTime());
  const first = addDays(startOfDay(new Date(Math.min(today.getTime(), ...times))), -padBefore);
  const last = addDays(startOfDay(new Date(Math.max(today.getTime() + 14 * DAY_MS, ...times))), padAfter);
  return { first, days: differenceInCalendarDays(last, first) + 1 };
}
