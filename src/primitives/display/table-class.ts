// Table row/cell classes, for lists that aren't a <table> (CSS grid, virtualised rows). Plain module: safe on a server.
import { cn } from "../../lib/cn";

export const tableHeadClass = "whitespace-nowrap border-b border-border bg-muted px-3 py-2 text-left text-xs font-medium text-muted-foreground";

export const tableCellClass = "border-b border-border px-3 py-2.5 align-middle";

export function tableRowClass({ selected, interactive }: { selected?: boolean; interactive?: boolean } = {}) {
  return cn(
    interactive && "cursor-pointer transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none active:bg-pressed active:transition-none",
    selected && "bg-primary/10 hover:bg-primary/15 active:bg-primary/25 active:transition-none",
  );
}
