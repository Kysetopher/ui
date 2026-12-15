"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";

export type GanttZoomOptions = {
  /** The scrolling element (the Gantt body). */
  scroller: HTMLElement | null;
  days: number;
  /** Width of the pinned task list, px. */
  listWidth: number;
  /** px per day before any zooming. */
  defaultDayWidth?: number;
  maxDayWidth?: number;
  /** Days from the axis start to show first (zoomed to fill the timeline, scrolled to it). Applied once, when the
   * chart first has a width; `fit()` still shows everything. */
  focus?: { from: number; to: number } | null;
};

/** Zoom = px per day. It never goes narrower than "every day fits the window"; wider scrolls sideways.
 * Dragging the date header stretches the scale (the date at the left edge stays, the grabbed date follows the
 * pointer); Ctrl + wheel zooms around the pointer; `fit()` zooms out to everything. */
export function useGanttZoom({ scroller, days, listWidth, defaultDayWidth = 34, maxDayWidth = 2400, focus }: GanttZoomOptions) {
  const [zoom, setZoom] = useState<number | null>(null);
  const [viewWidth, setViewWidth] = useState(0);
  const pendingScroll = useRef<number | null>(null);
  const drag = useRef<{ x0: number; d0: number; w0: number; leftDays: number } | null>(null);

  useEffect(() => {
    if (!scroller) return;
    const ro = new ResizeObserver(() => setViewWidth(scroller.clientWidth));
    ro.observe(scroller);
    return () => ro.disconnect();
  }, [scroller]);

  const fitWidth = viewWidth > listWidth && days > 0 ? (viewWidth - listWidth) / days : 0;
  const dayWidth = Math.min(maxDayWidth, Math.max(zoom ?? defaultDayWidth, fitWidth));
  const live = useRef({ dayWidth, fitWidth, maxDayWidth, listWidth });
  live.current = { dayWidth, fitWidth, maxDayWidth, listWidth };

  // keep the chosen date in place: the scroll position is applied once the new width has rendered
  useLayoutEffect(() => {
    if (scroller && pendingScroll.current != null) scroller.scrollLeft = pendingScroll.current;
    pendingScroll.current = null;
  }, [dayWidth, scroller]);

  const zoomTo = useCallback((w: number, scrollLeft: number) => {
    const { fitWidth: fit, maxDayWidth: max } = live.current;
    pendingScroll.current = Math.max(0, scrollLeft);
    setZoom(Math.min(max, Math.max(fit, w)));
  }, []);

  const fit = useCallback(() => zoomTo(0, 0), [zoomTo]);

  // the first view: the focus span across the timeline
  const focused = useRef(false);
  useLayoutEffect(() => {
    if (focused.current || !focus || viewWidth <= listWidth || focus.to <= focus.from) return;
    focused.current = true;
    const w = (viewWidth - listWidth) / (focus.to - focus.from);
    zoomTo(w, focus.from * Math.min(maxDayWidth, Math.max(fitWidth, w)));
  }, [focus, viewWidth, listWidth, fitWidth, maxDayWidth, zoomTo]);

  /** Zoom by a factor around the middle of the visible timeline. */
  const zoomBy = useCallback(
    (factor: number) => {
      if (!scroller) return;
      const { dayWidth: w0, fitWidth: fitW, maxDayWidth: max, listWidth: list } = live.current;
      const v = (scroller.clientWidth - list) / 2;
      const at = (scroller.scrollLeft + v) / w0;
      const w = Math.min(max, Math.max(fitW, w0 * factor));
      zoomTo(w, at * w - v);
    },
    [scroller, zoomTo],
  );

  // Ctrl + wheel (and trackpad pinch, which arrives as Ctrl + wheel)
  useEffect(() => {
    if (!scroller) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const { dayWidth: w0, fitWidth: fitW, maxDayWidth: max, listWidth: list } = live.current;
      const v = Math.max(e.clientX - scroller.getBoundingClientRect().left - list, 0);
      const at = (scroller.scrollLeft + v) / w0; // days from the start, under the pointer
      const w = Math.min(max, Math.max(fitW, w0 * Math.exp(-e.deltaY * 0.002)));
      zoomTo(w, at * w - v);
    };
    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => scroller.removeEventListener("wheel", onWheel);
  }, [scroller, zoomTo]);

  /** Spread onto the date header. */
  const headerHandlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !scroller) return;
      const v = e.clientX - scroller.getBoundingClientRect().left;
      if (v <= listWidth) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x0: e.clientX, d0: Math.max(v - listWidth, 40), w0: dayWidth, leftDays: scroller.scrollLeft / dayWidth };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d) return;
      const w = Math.min(maxDayWidth, Math.max(fitWidth, (d.w0 * Math.max(d.d0 + e.clientX - d.x0, 4)) / d.d0));
      zoomTo(w, d.leftDays * w);
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
    onDoubleClick: fit,
  };

  return { dayWidth, fitWidth, fit, zoomBy, zoomTo, headerHandlers };
}
