"use client";

import { useRef, useState, type ComponentProps, type MouseEvent, type ReactNode, type TouchEvent } from "react";
import { PointMenu, type MenuItem } from "./menu";

export type ContextMenuProps = Omit<ComponentProps<"div">, "onContextMenu"> & {
  items: MenuItem[];
  /** Skip the menu while false (e.g. nothing selected). */
  enabled?: boolean;
  children: ReactNode;
};

/** How long a finger must stay down to count as a right-click, in ms. */
const LONG_PRESS_MS = 500;

/**
 * Right-click (or long-press on touch) anywhere inside opens `items` at the pointer. The same `MenuItem`s as
 * `Menu` and `PointMenu`, so one list serves a button menu and a context menu. Wraps its children in a div.
 */
export function ContextMenu({ items, enabled = true, children, ...props }: ContextMenuProps) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const cancel = () => window.clearTimeout(timer.current);

  const onContextMenu = (e: MouseEvent) => {
    if (!enabled) return;
    e.preventDefault();
    setAt({ x: e.clientX, y: e.clientY });
  };
  const onTouchStart = (e: TouchEvent) => {
    if (!enabled) return;
    const t = e.touches[0];
    cancel();
    timer.current = window.setTimeout(() => setAt({ x: t.clientX, y: t.clientY }), LONG_PRESS_MS);
  };

  return (
    <div {...props} onContextMenu={onContextMenu} onTouchStart={onTouchStart} onTouchEnd={cancel} onTouchMove={cancel} onTouchCancel={cancel}>
      {children}
      {at && <PointMenu at={at} items={items} onClose={() => setAt(null)} />}
    </div>
  );
}
