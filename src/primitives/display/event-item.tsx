"use client";

// A calendar event as a line (EventItem) with its date as a small tile (EventDateTile): the counterpart of TaskItem
// for things that happen at a time rather than get done. No checkbox; the title opens it in its app.

import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import { eventDate, eventRef, eventWhen, reminderText, type EventItemData } from "./event-data";
import { dragRefProps } from "../../lib/drag-ref";

export type EventDateTileProps = {
  /** The day: "YYYY-MM-DD", a local or ISO time, or a Date. */
  date: string | Date;
  /** Dimmed (over, or removed). */
  muted?: boolean;
  className?: string;
};

/** A day as a small tile: the month above, the day's number under it. */
export function EventDateTile({ date, muted, className }: EventDateTileProps) {
  const d = typeof date === "string" ? eventDate(date) : date;
  return (
    <span
      className={cn("flex w-9 shrink-0 flex-col items-center rounded-sm border border-border bg-card py-0.5 leading-none", muted && "opacity-60", className)}
      aria-hidden="true"
    >
      <span className="text-[0.625rem] font-medium uppercase tracking-wide text-muted-foreground">{d.toLocaleDateString("en-US", { month: "short" })}</span>
      <span className="mt-0.5 text-sm font-medium tabular-nums">{d.getDate()}</span>
    </span>
  );
}

export type EventItemProps = {
  event: EventItemData;
  /** The title opens it (in the calendar). */
  onOpen?: (event: EventItemData) => void;
  /** Without the date tile (in an agenda, under its day). */
  noTile?: boolean;
  /** Quiet things on the right. */
  aside?: ReactNode;
  today?: Date;
  /** It can be dragged (default true): it carries `event:<id> "<title>"` as text and the event as JSON. */
  draggable?: boolean;
  className?: string;
};

/** One event: its date tile, the title (opens it), and under it the day and time, the place, how it repeats and its
 *  reminder. Wraps when narrow; a removed one is struck through, a past one dimmed. */
export function EventItem({ event: e, onOpen, noTile, aside, today, draggable = true, className }: EventItemProps) {
  const w = eventWhen(e, today);
  const quiet = e.removed || w.over;
  const title = <span className={cn("font-medium", e.removed && "line-through")}>{e.title}</span>;
  return (
    <div {...(draggable ? dragRefProps(() => eventRef(e)) : {})} className={cn("flex min-w-0 items-start gap-2.5 text-sm leading-relaxed", quiet && "text-muted-foreground", className)}>
      {!noTile && <EventDateTile date={w.start} muted={quiet} className="mt-0.5" />}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-start gap-2">
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            {onOpen ? (
              <button type="button" className="text-left hover:underline active:opacity-70 active:transition-none" title="Open in the calendar" onClick={() => onOpen(e)}>
                {title}
              </button>
            ) : title}
          </span>
          {aside && <span className="flex h-[1.625em] shrink-0 items-center gap-2 text-xs text-muted-foreground">{aside}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs leading-relaxed text-muted-foreground">
          <span className="tabular-nums">{noTile ? w.range : `${w.day} · ${w.range}`}</span>
          {e.location && (
            <span className="flex min-w-0 items-center gap-1"><Icon name="map-pin" size="sm" />{e.location}</span>
          )}
          {e.repeat && (
            <span className="flex items-center gap-1"><Icon name="repeat" size="sm" />{e.repeat}</span>
          )}
          {!!e.reminders?.length && (
            <span className="flex items-center gap-1" title="Reminders before it starts"><Icon name="bell" size="sm" />{e.reminders.map(reminderText).join(", ")} before</span>
          )}
        </div>
        {e.detail && <div className="text-xs leading-snug text-muted-foreground [overflow-wrap:anywhere]">{e.detail}</div>}
      </div>
    </div>
  );
}
