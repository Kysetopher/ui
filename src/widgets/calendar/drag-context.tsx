"use client";

import { createContext, useContext, type ReactNode } from "react";
import { dragRefProps, type DragRef } from "../../lib/drag-ref";
import type { CalendarEvent } from "./types";
import { calendarEventRef } from "./utils";

type EventRefOf = (event: CalendarEvent<any>) => DragRef | null; // eslint-disable-line @typescript-eslint/no-explicit-any

const DragContext = createContext<EventRefOf>(calendarEventRef);

/** Lets a host app say what dragging an event carries (a task's deadline as `task:<id>`, the series and not the
 * occurrence); return null to make an event not draggable. Without it: `calendarEventRef`. */
export function CalendarDragProvider({ eventRef, children }: { eventRef: EventRefOf; children: ReactNode }) {
  return <DragContext.Provider value={eventRef}>{children}</DragContext.Provider>;
}

/** Props that make an event's chip draggable (spread on it). */
export function useEventDragProps() {
  const refOf = useContext(DragContext);
  return (event: CalendarEvent<any>) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const ref = refOf(event);
    return ref ? dragRefProps(ref) : {};
  };
}
