"use client";

import type { MouseEvent, ReactNode } from "react";
import { GanttRowBar } from "./gantt-bars";
import { GanttRunBand, GanttTaskCell } from "./gantt-task-list";
import type { GanttScale } from "./time-scale";
import type { GanttColumn, GanttEditing, GanttRow as Row } from "./types";

export type GanttRowProps = {
  row: Row;
  scale: GanttScale;
  top: number;
  rowHeight: number;
  /** The live band's height under the row (0: none): the run panel, two lines. */
  band?: number;
  listWidth: number;
  /** The details pane's width (see GanttTaskCell); the timeline starts after it. */
  detailsWidth?: number;
  columns?: GanttColumn[];
  onToggle: (id: string) => void;
  onTaskClick?: (row: Row) => void;
  onStatusClick?: (row: Row) => void | Promise<void>;
  renderParentMark?: (row: Row) => ReactNode;
  dataDate?: Date;
  /** Right-click (anywhere on the row: its name or its bar). */
  onTaskContextMenu?: (row: Row, e: MouseEvent) => void;
  /** Dragging the bar: move, resize, link (see GanttEditing). */
  editing?: GanttEditing;
};

/** One line of the chart: the task cell (pinned left) and its bar on the timeline; a live task's band under them. */
export function GanttRow({ row, scale, top, rowHeight, band = 0, listWidth, detailsWidth, columns, onToggle, onTaskClick, onStatusClick, renderParentMark, dataDate, onTaskContextMenu, editing }: GanttRowProps) {
  const click = onTaskClick ? () => onTaskClick(row) : undefined;
  const left = listWidth + (detailsWidth ?? 0);
  return (
    <div
      data-gantt-row={row.task.id}
      className="group absolute left-0 flex flex-col hover:bg-muted/30 active:bg-pressed active:transition-none data-[link-target]:bg-muted"
      style={{ top, height: rowHeight + band, width: left + scale.width }}
      onContextMenu={onTaskContextMenu ? (e) => (e.preventDefault(), onTaskContextMenu(row, e)) : undefined}
    >
      <GanttTaskCell row={row} width={listWidth} detailsWidth={detailsWidth} columns={columns} onToggle={onToggle} onTaskClick={onTaskClick} onStatusClick={onStatusClick} renderParentMark={renderParentMark} height={rowHeight} />
      {band > 0 && <GanttRunBand row={row} height={band} width={listWidth} detailsWidth={detailsWidth} />}
      <div className="absolute" style={{ left, top: 0, height: rowHeight, width: scale.width }}>
        <GanttRowBar row={row} scale={scale} rowHeight={rowHeight} onClick={click} dataDate={dataDate} editing={editing} />
      </div>
    </div>
  );
}
