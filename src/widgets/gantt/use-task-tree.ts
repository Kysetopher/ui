"use client";

import { useCallback, useMemo, useState } from "react";
import { toDate } from "./time-scale";
import type { GanttRow, GanttTask } from "./types";

export type TaskTreeOptions = {
  /** Controlled: ids of collapsed summaries. */
  collapsed?: Set<string>;
  onCollapsedChange?: (next: Set<string>) => void;
  defaultCollapsed?: Iterable<string>;
};

/** The tasks as visible rows, in tree order (siblings keep the order they're given in), with summaries rolled up. */
export function useTaskTree(tasks: GanttTask[], { collapsed: controlled, onCollapsedChange, defaultCollapsed }: TaskTreeOptions = {}) {
  const [own, setOwn] = useState<Set<string>>(() => new Set(defaultCollapsed));
  const collapsed = controlled ?? own;

  const toggle = useCallback(
    (id: string) => {
      const next = new Set(collapsed);
      next.has(id) ? next.delete(id) : next.add(id);
      if (!controlled) setOwn(next);
      onCollapsedChange?.(next);
    },
    [collapsed, controlled, onCollapsedChange],
  );

  const rows = useMemo(() => {
    const byId = new Map(tasks.map((t) => [t.id, t]));
    const children = new Map<string, GanttTask[]>();
    const roots: GanttTask[] = [];
    for (const t of tasks) {
      if (t.parentId && byId.has(t.parentId)) children.set(t.parentId, [...(children.get(t.parentId) ?? []), t]);
      else roots.push(t);
    }

    // own dates, or for a summary without them the span of its descendants
    const span = new Map<string, [Date | null, Date | null]>();
    const spanOf = (t: GanttTask): [Date | null, Date | null] => {
      const hit = span.get(t.id);
      if (hit) return hit;
      let s = toDate(t.start);
      let e = toDate(t.end) ?? s;
      if (!s) {
        for (const c of children.get(t.id) ?? []) {
          const [cs, ce] = spanOf(c);
          if (cs && (!s || cs < s)) s = cs;
          if (ce && (!e || ce > e)) e = ce;
        }
      }
      const out: [Date | null, Date | null] = [s, e];
      span.set(t.id, out);
      return out;
    };

    // the baseline the same way: own dates, or a summary's children's span
    const base = new Map<string, [Date | null, Date | null]>();
    const baseOf = (t: GanttTask): [Date | null, Date | null] => {
      const hit = base.get(t.id);
      if (hit) return hit;
      let s = toDate(t.baselineStart);
      let e = toDate(t.baselineEnd) ?? s;
      if (!s) {
        for (const c of children.get(t.id) ?? []) {
          const [cs, ce] = baseOf(c);
          if (cs && (!s || cs < s)) s = cs;
          if (ce && (!e || ce > e)) e = ce;
        }
      }
      const result: [Date | null, Date | null] = [s, e];
      base.set(t.id, result);
      return result;
    };

    const out: GanttRow[] = [];
    const walk = (list: GanttTask[], depth: number) => {
      for (const task of list) {
        const kids = children.get(task.id) ?? [];
        const [start, end] = spanOf(task);
        const [baselineStart, baselineEnd] = baseOf(task);
        const isCollapsed = collapsed.has(task.id);
        out.push({
          task,
          index: out.length,
          depth,
          hasChildren: kids.length > 0,
          collapsed: isCollapsed,
          start,
          end,
          slackEnd: toDate(task.slackEnd),
          milestone: task.milestone ?? (kids.length === 0 && !!start && !!end && start.getTime() === end.getTime()),
          actualStart: toDate(task.actualStart),
          actualEnd: toDate(task.actualEnd),
          baselineStart,
          baselineEnd,
        });
        if (!isCollapsed) walk(kids, depth + 1);
      }
    };
    walk(roots, 0);
    return out;
  }, [tasks, collapsed]);

  return { rows, collapsed, toggle };
}
