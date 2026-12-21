import { cn } from "../../lib/cn";
import type { GanttScale } from "./time-scale";
import type { GanttDependency, GanttRow } from "./types";

export type GanttDependenciesProps = {
  scale: GanttScale;
  rows: GanttRow[];
  dependencies: GanttDependency[];
  rowHeight: number;
  /** Each row's top (by `row.index`) when rows differ in height (a live row's band); default index × rowHeight. */
  tops?: number[];
};

/** Predecessor → successor arrows, from the end/start the link type uses. Links between two critical tasks are drawn
 * in the danger colour. Links to a hidden (collapsed) task are left out. SVG. */
export function GanttDependencies({ scale, rows, dependencies, rowHeight, tops }: GanttDependenciesProps) {
  const topOf = (i: number) => tops?.[i] ?? i * rowHeight;
  const rowOf = new Map(rows.map((r) => [r.task.id, r]));
  return (
    <g>
      {dependencies.map((dep) => {
        const a = rowOf.get(dep.from);
        const b = rowOf.get(dep.to);
        if (!a?.start || !b?.start) return null;
        const type = dep.type ?? "FS";
        const fromEnd = type === "FS" || type === "FF";
        const toEnd = type === "FF" || type === "SF";
        const x1 = scale.x(fromEnd ? (a.end ?? a.start) : a.start);
        const x2 = scale.x(toEnd ? (b.end ?? b.start) : b.start);
        const y1 = topOf(a.index) + rowHeight / 2;
        const y2 = topOf(b.index) + rowHeight / 2;
        const mid = Math.max(x1 + 6, Math.min(x2 - 6, x1 + 10));
        const critical = a.task.critical && b.task.critical;
        return (
          <g key={`${dep.from}-${dep.to}-${type}`} className={cn(critical ? "fill-destructive stroke-destructive" : "fill-muted-foreground stroke-muted-foreground")}>
            <path d={`M${x1} ${y1} H${mid} V${y2} H${x2 - 1}`} fill="none" strokeWidth={1.2} />
            <path d={`M${x2} ${y2} l-5 -3.5 v7 z`} strokeWidth={0} />
          </g>
        );
      })}
    </g>
  );
}
