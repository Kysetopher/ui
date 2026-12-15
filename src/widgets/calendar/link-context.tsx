"use client";

import { createContext, useContext, type MouseEvent, type ReactNode } from "react";

type LinkHandler = (e: MouseEvent, url: string) => void;

const LinkContext = createContext<LinkHandler | null>(null);

/** Lets a host app decide how external event links open (e.g. a Tauri app hands them to the system browser). */
export function CalendarLinkProvider({ onOpen, children }: { onOpen: LinkHandler; children: ReactNode }) {
  return <LinkContext.Provider value={onOpen}>{children}</LinkContext.Provider>;
}

export const useCalendarLinkHandler = () => useContext(LinkContext);
