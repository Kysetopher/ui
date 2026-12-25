// An open window on the desktop (the `ui-window list` command): its app, title, workspace and tab strip.
// Plain data, JSON-safe: one row of `ui-window list --json`. The `window` kind of the ref system draws it.
// A window ref lives only as long as the window: its id is the compositor's address (0x…), gone once it closes.
import type { DragRef } from "../../lib/drag-ref";

export type WindowData = {
  /** The compositor's address, "0x…": the ref's id, what `ui-window focus` takes. */
  address: string;
  /** The app's name: a favourite's name when one matches its class, else the class. */
  app: string;
  /** The window class (Wayland app id). */
  class?: string;
  title: string;
  /** Its workspace's name: a number, or "special:NAME" for a hidden one. */
  workspace?: string;
  /** How many windows share its tab strip (0 or left out: not in one). */
  tabs?: number;
  /** The window that has the keyboard now. */
  focused?: boolean;
};

/** The title without the app's name repeated at its end ("auth - Google Sheets - Google Chrome" → "auth - Google
 *  Sheets"); null when the title says nothing the app's name doesn't. */
export function windowTitleText(w: Pick<WindowData, "app" | "title">): string | null {
  const t = w.title.replace(/\s+[-—–]\s+(Google Chrome|Chromium|Mozilla Firefox|Visual Studio Code)$/, "").trim();
  return !t || t.toLowerCase() === w.app.toLowerCase() ? null : t;
}

/** "workspace 2 · a tab of 5 · focused", or "hidden (obs)" for a special workspace. */
export function windowPlaceText(w: Pick<WindowData, "workspace" | "tabs" | "focused">): string {
  const ws = w.workspace?.startsWith("special:") ? `hidden (${w.workspace.slice(8)})` : w.workspace ? `workspace ${w.workspace}` : null;
  return [ws, w.tabs && w.tabs > 1 ? `a tab of ${w.tabs}` : null, w.focused ? "focused" : null].filter(Boolean).join(" · ");
}

/** A window as a drag ref (`window:0x… "App — title"`). */
export function windowRef(w: WindowData): DragRef {
  const t = windowTitleText(w);
  return { kind: "window", id: w.address, title: t ? `${w.app} — ${t}` : w.app, data: w };
}
