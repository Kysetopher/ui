// Calendar events as plain data, for EventItem / the agent's event and agenda cards. No date library: a time is
// "YYYY-MM-DD" (a whole day) or "YYYY-MM-DDTHH:mm" (local wall time) or a full ISO time. Pure: safe on a server.
import type { DragRef } from "../../lib/drag-ref";

/** One calendar event (or a task's deadline, `kind: "due"`, in an agenda). */
export type EventItemData = {
  id: string;
  title: string;
  /** "YYYY-MM-DD" (all day), "YYYY-MM-DDTHH:mm" (local) or ISO 8601. */
  start: string;
  /** All day: the last day (inclusive); timed: the end time. */
  end?: string | null;
  allDay?: boolean;
  location?: string | null;
  /** How it repeats, in words ("every week on mon, wed"). */
  repeat?: string | null;
  /** Minutes before the start. */
  reminders?: number[];
  /** A quieter line under it (notes, who). */
  detail?: string | null;
  /** Shown struck through: it was removed. */
  removed?: boolean;
  /** In an agenda: an event (default), a task's deadline, or a scheduled task. */
  kind?: "event" | "due" | "task";
  /** A task's: checked off. */
  done?: boolean;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The moment a time means, on this machine's clock (a bare day is its local midnight). */
export function eventDate(text: string): Date {
  if (DAY.test(text)) {
    const [y, m, d] = text.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(text) ? text : text.length === 16 ? `${text}:00` : text);
}

/** The local day of a time, "YYYY-MM-DD". */
export function eventDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const sameDay = (a: Date, b: Date) => eventDayKey(a) === eventDayKey(b);
const time = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const short = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** A day in words: Today, Tomorrow, Yesterday, else "Fri Dec 25" (with the year when it isn't this one). */
export function eventDayText(d: Date, today = new Date()): string {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - t.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() !== t.getFullYear() ? { year: "numeric" } : {}) });
}

/** When an event is, in words: its day ("Tomorrow"), its time ("10:00–10:45", "All day", "10:00 → Sat 09:00",
 *  "Dec 20 → Dec 22"), and whether it's over. */
export function eventWhen(e: EventItemData, today = new Date(), now = new Date()) {
  const start = eventDate(e.start);
  const end = e.end ? eventDate(e.end) : null;
  const day = eventDayText(start, today);
  let range: string;
  if (e.allDay || DAY.test(e.start)) {
    range = end && !sameDay(start, end) ? `${short(start)} → ${short(end)}` : "All day";
  } else if (e.kind === "due") {
    range = `due ${time(start)}`;
  } else if (!end) {
    range = time(start);
  } else if (sameDay(start, end)) {
    range = `${time(start)}–${time(end)}`;
  } else {
    range = `${time(start)} → ${end.toLocaleDateString("en-US", { weekday: "short" })} ${time(end)}`;
  }
  const last = end ?? start;
  const over = (e.allDay || DAY.test(e.start) ? new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1) : last) <= now;
  return { day, range, over, start };
}

/** A reminder in words: "15 min", "1 h", "1 day" (before the start). */
export function reminderText(min: number): string {
  if (min % 1440 === 0 && min) return `${min / 1440} ${min === 1440 ? "day" : "days"}`;
  if (min % 60 === 0 && min) return `${min / 60} h`;
  return `${min} min`;
}

/** An event as a drag ref (`event:<id> "<title>"`): what dragging an EventItem carries (a task's deadline: `task:<id>`). */
export function eventRef(event: EventItemData): DragRef {
  return { kind: event.kind === "due" || event.kind === "task" ? "task" : "event", id: event.id, title: event.title, data: event };
}
