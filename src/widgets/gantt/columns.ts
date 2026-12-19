import type { GanttColumn } from "./types";

/** How many of `columns` fit, whole, in a details pane `width` px wide (gap and padding as drawn). */
export function fittingColumns(columns: GanttColumn[], width: number, reserve = 0): GanttColumn[] {
  const out: GanttColumn[] = [];
  let used = 16 + reserve; // px-2 either side, plus any room the caller keeps
  for (const c of columns) {
    used += c.width + (out.length ? 6 : 0);
    if (used > width) break;
    out.push(c);
  }
  return out;
}
