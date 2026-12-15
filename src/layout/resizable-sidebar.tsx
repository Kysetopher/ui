"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Icon } from "../primitives/display/icon";
import { Sidebar, type SidebarProps } from "./sidebar";

export type ResizableSidebarProps = {
  /** The sidebar's content (SidebarHeader, SidebarSection, ...). */
  children: ReactNode;
  /** Width in px. Controlled with `onWidthChange`; otherwise starts at `defaultWidth`. */
  width?: number;
  onWidthChange?: (width: number) => void;
  defaultWidth?: number;
  min?: number;
  max?: number;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  defaultCollapsed?: boolean;
  /** Remember width + collapsed state in localStorage under this key. */
  storageKey?: string;
  className?: string;
  /** Passed to the inner <aside>: role, aria-label, data attributes. */
  sidebarProps?: Omit<SidebarProps, "width" | "children">;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function load(key: string | undefined): { width?: number; collapsed?: boolean } {
  if (!key || typeof localStorage === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(`sidebar:${key}`) ?? "{}");
  } catch {
    return {};
  }
}

/**
 * The sidebar every app uses, with its right border as the control:
 * drag the border to resize, click it (or press Enter) to collapse, click the thin strip at the window edge to bring it back.
 * Hover the border and a chevron shows what a click will do. No separate buttons, no gap between sidebar and content.
 */
export function ResizableSidebar({
  children,
  width: widthProp,
  onWidthChange,
  defaultWidth = 224,
  min = 160,
  max = 480,
  collapsed: collapsedProp,
  onCollapsedChange,
  defaultCollapsed = false,
  storageKey,
  className,
  sidebarProps,
}: ResizableSidebarProps) {
  const saved = useRef(load(storageKey)).current;
  const [widthState, setWidthState] = useState(saved.width ?? defaultWidth);
  const [collapsedState, setCollapsedState] = useState(saved.collapsed ?? defaultCollapsed);
  const [dragging, setDragging] = useState(false);
  const width = widthProp ?? widthState;
  const collapsed = collapsedProp ?? collapsedState;

  const setWidth = (w: number) => {
    const next = clamp(w, min, max);
    setWidthState(next);
    onWidthChange?.(next);
  };
  const setCollapsed = (c: boolean) => {
    setCollapsedState(c);
    onCollapsedChange?.(c);
  };

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(`sidebar:${storageKey}`, JSON.stringify({ width, collapsed }));
    } catch {
      /* storage unavailable */
    }
  }, [storageKey, width, collapsed]);

  // click vs drag: a press that moves less than 4px is a click
  const press = useRef<{ x: number; w: number; moved: boolean } | null>(null);
  const onDown = (e: PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { x: e.clientX, w: width, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    const p = press.current;
    if (!p || collapsed) return;
    if (!p.moved && Math.abs(e.clientX - p.x) < 4) return;
    p.moved = true;
    setDragging(true);
    setWidth(p.w + e.clientX - p.x);
  };
  const onUp = (e: PointerEvent) => {
    const p = press.current;
    press.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (p && !p.moved) setCollapsed(!collapsed);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setCollapsed(!collapsed);
    } else if (!collapsed && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      setWidth(width + (e.key === "ArrowRight" ? 16 : -16));
    }
  };

  return (
    <div
      className={cn("relative shrink-0 max-md:!w-full", !dragging && "transition-[width] duration-200 ease-out", className)}
      style={{ width: collapsed ? 0 : width }}
    >
      {/* The frame clips; the content keeps its own width, so nothing reflows while it animates. */}
      <div className="absolute inset-0 overflow-hidden" inert={collapsed || undefined}>
        <div className="h-full max-md:!w-full" style={{ width }}>
          <Sidebar {...sidebarProps} width="100%" className={cn("h-full", sidebarProps?.className)}>
            {children}
          </Sidebar>
        </div>
      </div>

      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={collapsed ? "Show sidebar" : "Resize or hide sidebar"}
        aria-valuenow={collapsed ? 0 : width}
        aria-valuemin={min}
        aria-valuemax={max}
        title={collapsed ? "Show sidebar" : "Drag to resize, click to hide"}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        className={cn(
          "group absolute inset-y-0 z-20 touch-none outline-none max-md:hidden",
          // a 12px grab strip centred on the border (or flush with the window edge when collapsed)
          collapsed ? "left-0 w-2 cursor-e-resize" : "-right-1.5 w-3 cursor-col-resize",
        )}
      >
        <span
          className={cn(
            "absolute inset-y-0 w-px bg-transparent transition-all group-hover:w-0.5 group-hover:bg-primary/50 group-focus-visible:w-0.5 group-focus-visible:bg-primary/50",
            dragging && "w-0.5 bg-primary/70",
            collapsed ? "left-0 bg-border" : "left-1/2 -translate-x-1/2",
          )}
        />
        <Icon
          name={collapsed ? "chevron-right" : "chevron-left"}
          size="sm"
          className={cn(
            "absolute top-1/2 -translate-y-1/2 rounded-sm bg-secondary text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
            dragging && "!opacity-0",
            collapsed ? "left-0" : "left-1/2 -translate-x-1/2",
          )}
        />
      </div>
    </div>
  );
}
