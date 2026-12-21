"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { GanttScale } from "./time-scale";
import type { GanttEditing, GanttLinkType, GanttRow } from "./types";

/** The row (and its bar's box) under a point, from the data attributes the rows and bars carry. */
function rowAt(x: number, y: number): { id: string; bar: DOMRect | null } | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-gantt-row]");
  const id = el?.dataset.ganttRow;
  if (!el || !id) return null;
  return { id, bar: el.querySelector<HTMLElement>("[data-gantt-bar]")?.getBoundingClientRect() ?? null };
}

const mark = (id: string | null) => {
  document.querySelectorAll("[data-link-target]").forEach((e) => e.removeAttribute("data-link-target"));
  if (id) document.querySelector(`[data-gantt-row="${CSS.escape(id)}"]`)?.setAttribute("data-link-target", "");
};

/** The link handle at a bar's end: drag it onto another row to make a link, finish → start (FS) when let go over the
 * left half of its bar, finish → finish (FF) over the right half. The arrow follows the pointer. */
export function GanttLinkHandle({ row, scale, rowHeight, editing }: { row: GanttRow; scale: GanttScale; rowHeight: number; editing: GanttEditing & { rowById?: (id: string) => GanttRow | undefined } }) {
  const [line, setLine] = useState<{ x1: number; y1: number; x2: number; y2: number; type: GanttLinkType | null } | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const kind = (e: PointerEvent): { to: string; type: GanttLinkType } | null => {
    const hit = rowAt(e.clientX, e.clientY);
    if (!hit || hit.id === row.task.id) return null;
    return { to: hit.id, type: hit.bar && e.clientX > hit.bar.left + hit.bar.width / 2 && hit.bar.width > 12 ? "FF" : "FS" };
  };
  const x = scale.x(row.end ?? row.start!) + (row.milestone ? 8 : 4);
  return (
    <>
      <span
        aria-hidden="true"
        title="Drag onto another task to make it wait for this one (left half: finish → start, right half: finish → finish)"
        className="absolute z-10 size-2.5 cursor-crosshair touch-none rounded-full border border-foreground/70 bg-background opacity-0 transition-opacity group-hover:opacity-100 hover:bg-foreground/70"
        style={{ left: x, top: rowHeight / 2 - 5, opacity: line ? 1 : undefined }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          from.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          setLine({ x1: from.current.x, y1: from.current.y, x2: e.clientX, y2: e.clientY, type: null });
        }}
        onPointerMove={(e) => {
          if (!from.current) return;
          const k = kind(e);
          mark(k?.to ?? null);
          setLine({ x1: from.current.x, y1: from.current.y, x2: e.clientX, y2: e.clientY, type: k?.type ?? null });
        }}
        onPointerUp={(e) => {
          if (!from.current) return;
          const k = kind(e);
          from.current = null;
          mark(null);
          setLine(null);
          if (!k) return;
          const to = editing.rowById?.(k.to);
          if (to) void editing.onLink?.(row, to, k.type);
        }}
        onPointerCancel={() => {
          from.current = null;
          mark(null);
          setLine(null);
        }}
      />
      {line && (
        <svg className="pointer-events-none fixed inset-0 z-50 size-full" aria-hidden="true">
          <defs>
            <marker id="gantt-link-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="fill-foreground" />
            </marker>
          </defs>
          <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} className="stroke-foreground" strokeWidth={1.5} strokeDasharray={line.type ? undefined : "4 3"} markerEnd="url(#gantt-link-head)" />
          {line.type && (
            <text x={line.x2 + 10} y={line.y2 - 8} className="fill-foreground text-xs">
              {line.type}
            </text>
          )}
        </svg>
      )}
    </>
  );
}
