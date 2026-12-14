import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";

/* Shared look for lists of rows. Two ways to use it:
   - a real <table>: Table, TableHeader, TableBody, TableRow, TableHead, TableCell
   - your own layout (CSS grid, virtualised rows): the class helpers below + SortIndicator / SortHeader */

export const tableHeadClass = "whitespace-nowrap border-b border-border bg-muted px-3 py-2 text-left text-xs font-medium text-muted-foreground";
export const tableCellClass = "border-b border-border px-3 py-2.5 align-middle";
export function tableRowClass({ selected, interactive }: { selected?: boolean; interactive?: boolean } = {}) {
  return cn(
    interactive && "cursor-pointer transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none active:bg-pressed active:transition-none",
    selected && "bg-primary/10 hover:bg-primary/15 active:bg-primary/25 active:transition-none",
  );
}

export type SortDirection = "asc" | "desc" | false;

/** The little chevron next to a sortable column title. */
export function SortIndicator({ direction }: { direction?: SortDirection }) {
  return (
    <Icon
      name={direction === "asc" ? "chevron-up" : direction === "desc" ? "chevron-down" : "chevrons-up-down"}
      size="sm"
      className={cn(!direction && "opacity-40")}
      aria-hidden
    />
  );
}

export type SortHeaderProps = Omit<ComponentProps<"button">, "children"> & {
  children: React.ReactNode;
  direction?: SortDirection;
  /** Omit onClick to render a plain, non-sortable title. */
};

/** A column title that sorts on click: title + SortIndicator, for grid layouts. */
export function SortHeader({ children, direction, className, onClick, ...props }: SortHeaderProps) {
  if (!onClick) return <span className={cn("inline-flex items-center", className)}>{children}</span>;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("inline-flex select-none items-center gap-1 hover:text-foreground active:opacity-70 active:transition-none", direction && "text-foreground", className)}
      {...props}
    >
      {children}
      <SortIndicator direction={direction} />
    </button>
  );
}

export function Table({ className, ...props }: ComponentProps<"table">) {
  return <table className={cn("w-full border-separate border-spacing-0 text-sm", className)} {...props} />;
}
export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={cn("sticky top-0 z-10", className)} {...props} />;
}
export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />;
}
export function TableRow({ selected, interactive, className, ...props }: ComponentProps<"tr"> & { selected?: boolean; interactive?: boolean }) {
  return <tr aria-selected={selected} className={cn(tableRowClass({ selected, interactive }), className)} {...props} />;
}
export function TableHead({ className, ...props }: ComponentProps<"th">) {
  return <th className={cn(tableHeadClass, "first:pl-4 last:pr-4", className)} {...props} />;
}
export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn(tableCellClass, "first:pl-4 last:pr-4", className)} {...props} />;
}
