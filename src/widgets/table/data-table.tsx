"use client";

// Full-height data table: the table body is the scroll area, the header sticks, columns sort on click.
// Give it a parent with a fixed height (flex-1 min-h-0 in a flex column) and it fills it.
// With `contextMenu`, rows are selectable: drag across rows, Ctrl-click to toggle, Shift-click for a range,
// Esc to clear; right-click opens the menu for the selection.
import { useCallback, useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { PointMenu, type MenuItem } from "../../primitives/overlay/menu";
import { ScrollArea } from "../../primitives/scroll/scroll-area";
import { SortHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../primitives/display/table";
import { useRowSelection } from "../../lib/selection";
import { cn } from "../../lib/cn";

export type { ColumnDef } from "@tanstack/react-table";

/** Per-column extras: `meta: { className, headerClassName }` sets width/alignment on both cells. */
type ColumnMeta = { className?: string; headerClassName?: string };

export type { MenuItem };

export function DataTable<T>({
  columns,
  data,
  onRowClick,
  initialSort = [],
  empty = "Nothing here.",
  className,
  getRowId,
  contextMenu,
}: {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  onRowClick?: (row: T) => void;
  initialSort?: SortingState;
  empty?: React.ReactNode;
  className?: string;
  getRowId?: (row: T) => string;
  /** Items for a right-click on the selected rows. Turns on row selection. */
  contextMenu?: (rows: T[]) => MenuItem[];
}) {
  const [sorting, setSorting] = useState<SortingState>(initialSort);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const selectable = Boolean(contextMenu);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId,
  });
  const rows = table.getRowModel().rows;
  const ids = useMemo(() => rows.map((r) => r.id), [rows]);
  const onEscape = useCallback(() => setMenu(null), []);
  const sel = useRowSelection(ids, { enabled: selectable, onEscape });
  const { selected } = sel;
  const rowClick = (row: T) => {
    if (!sel.consumeClick()) onRowClick?.(row);
  };
  const rowContextMenu = (e: React.MouseEvent, i: number) => {
    if (!selectable) return;
    e.preventDefault();
    sel.selectForMenu(i);
    setMenu({ x: e.clientX, y: e.clientY });
  };
  const picked = menu ? rows.filter((r) => selected.has(r.id)).map((r) => r.original) : [];

  return (
    <ScrollArea className={cn("relative min-h-0 flex-1 rounded-lg border border-border bg-card", className)}>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const meta = header.column.columnDef.meta as ColumnMeta | undefined;
                const sortable = header.column.getCanSort();
                return (
                  <TableHead key={header.id} className={meta?.headerClassName ?? meta?.className}>
                    <SortHeader
                      direction={header.column.getIsSorted()}
                      onClick={sortable ? header.column.getToggleSortingHandler() : undefined}
                    >
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </SortHeader>
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((row, i) => (
              <TableRow
                key={row.id}
                interactive={Boolean(onRowClick)}
                selected={selectable ? selected.has(row.id) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onMouseDown={(e) => sel.onRowMouseDown(e, i)}
                onMouseEnter={() => sel.onRowMouseEnter(i)}
                onContextMenu={(e) => rowContextMenu(e, i)}
                onClick={onRowClick || selectable ? () => rowClick(row.original) : undefined}
                onKeyDown={onRowClick ? (e) => e.key === "Enter" && onRowClick(row.original) : undefined}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta as ColumnMeta | undefined;
                  return (
                    <TableCell key={cell.id} className={meta?.className}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="border-b-0 py-16 text-center text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {selectable && selected.size > 1 && (
        <div className="pointer-events-none sticky bottom-3 flex justify-center">
          <span className="rounded-full bg-popover px-3 py-1 text-xs text-popover-foreground shadow-popup">
            {selected.size} selected · right-click for actions · Esc to clear
          </span>
        </div>
      )}
      {menu && contextMenu && <PointMenu at={menu} items={contextMenu(picked)} onClose={() => setMenu(null)} />}
    </ScrollArea>
  );
}
