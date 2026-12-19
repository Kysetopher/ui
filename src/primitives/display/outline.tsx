"use client";

// The library's list: bulleted or numbered, flat or a hierarchy, in the same rows as the task tree (TaskTree): same
// size and line height as chat text, a marker column, fold arrows and guide lines for nested lists. An item's content
// is anything (text, a command, a chip, a card), so a list can hold whatever an agent or an app lists. Markdown lists
// are drawn with it (@chris/ui/markdown).

import { Children, createContext, isValidElement, useContext, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";

type ListCtx = { ordered: boolean; foldable: boolean; depth: number };
const List = createContext<ListCtx>({ ordered: false, foldable: false, depth: -1 });
const Index = createContext(1);

const ICON_LINE = "flex h-[1.625em] shrink-0 items-center"; // markers sit on the first line of text, however many follow

export type OutlineListProps = {
  /** Numbered (1., 2., …) instead of bullets. */
  ordered?: boolean;
  /** The first number (ordered). */
  start?: number;
  /** Leave a fold-arrow column (default: when an item has a `sub` list). Set it when items are wrapped in your own
   * components, so the column can't be seen from here. */
  foldable?: boolean;
  /** OutlineItems. */
  children?: ReactNode;
  className?: string;
};

/** A list of OutlineItems: numbered or bulleted; nested lists go in an item's `sub`. */
export function OutlineList({ ordered = false, start = 1, foldable, children, className }: OutlineListProps) {
  const parent = useContext(List);
  const items = Children.toArray(children).filter(isValidElement);
  const fold = foldable ?? items.some((c) => !!(c.props as { sub?: ReactNode }).sub);
  const Tag = ordered ? "ol" : "ul";
  return (
    <List.Provider value={{ ordered, foldable: fold, depth: parent.depth + 1 }}>
      <Tag className={cn("m-0 flex min-w-0 list-none flex-col p-0", className)} start={ordered ? start : undefined}>
        {items.map((c, i) => (
          <Index.Provider key={c.key ?? i} value={start + i}>
            {c}
          </Index.Provider>
        ))}
      </Tag>
    </List.Provider>
  );
}

export type OutlineItemProps = {
  /** What the item is: text, or any element (a command, a chip, a card). */
  children?: ReactNode;
  /** A nested OutlineList: the item gets a fold arrow and the list hangs under it on a guide line. */
  sub?: ReactNode;
  /** In place of the bullet or number: an icon name or any element (a status icon, a checkbox). */
  marker?: ReactNode;
  /** Quiet bits on the right (a count, a size, a time). */
  aside?: ReactNode;
  /** The nested list starts open (default true). */
  defaultOpen?: boolean;
  className?: string;
};

/** One item of an OutlineList: marker (bullet, number, or your own), its content, then its nested list. */
export function OutlineItem({ children, sub, marker, aside, defaultOpen = true, className }: OutlineItemProps) {
  const { ordered, foldable, depth } = useContext(List);
  const n = useContext(Index);
  const [open, setOpen] = useState(defaultOpen);
  const bullet = (
    <span
      aria-hidden="true"
      className={cn("size-[5px] rounded-full", depth > 0 ? "border border-current" : "bg-current")}
    />
  );
  return (
    <li className={cn("min-w-0", className)}>
      <div className="flex min-w-0 items-start gap-2 text-sm leading-relaxed">
        {foldable &&
          (sub ? (
            <button
              type="button"
              className={cn(ICON_LINE, "w-4 justify-center text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none")}
              aria-expanded={open}
              aria-label={open ? "Collapse" : "Expand"}
              onClick={() => setOpen(!open)}
            >
              <Icon name={open ? "chevron-down" : "chevron-right"} size="sm" />
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          ))}
        <span className={cn(ICON_LINE, "min-w-4 text-muted-foreground", ordered && marker == null ? "justify-end text-xs tabular-nums" : "justify-center")}>
          {marker ?? (ordered ? `${n}.` : bullet)}
        </span>
        {/* margins inside an item (markdown paragraphs) shrink to the row's rhythm */}
        <div className="min-w-0 flex-1 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&>p]:my-1">{children}</div>
        {aside && <span className={cn(ICON_LINE, "gap-2 text-xs tabular-nums text-muted-foreground")}>{aside}</span>}
      </div>
      {sub && open && (
        // under a fold arrow the guide line runs from it, as in the task tree; without one, a plain step in
        <div className={cn("[&>*]:my-0", foldable ? "ml-[7.5px] border-l border-border pl-[14.5px]" : "ml-2 border-l border-border pl-3")}>{sub}</div>
      )}
    </li>
  );
}

/** A list item as data: what it says (any element), its own marker and aside, and nested items. */
export type OutlineEntry = {
  id?: string;
  content: ReactNode;
  marker?: ReactNode;
  aside?: ReactNode;
  children?: OutlineEntry[];
  /** Nested ordered (default: the parent's). */
  ordered?: boolean;
};

export type OutlineProps = {
  items: OutlineEntry[];
  ordered?: boolean;
  start?: number;
  /** How many levels start open (default: all). */
  openDepth?: number;
  className?: string;
};

/** An OutlineList from data: `items` and their `children`, any depth. */
export function Outline({ items, ordered, start, openDepth = Infinity, className }: OutlineProps) {
  const draw = (list: OutlineEntry[], ord: boolean | undefined, depth: number, cls?: string): ReactNode => (
    <OutlineList ordered={ord} start={depth === 0 ? start : 1} className={cls}>
      {list.map((e, i) => (
        <OutlineItem
          key={e.id ?? i}
          marker={e.marker}
          aside={e.aside}
          defaultOpen={depth + 1 < openDepth}
          sub={e.children?.length ? draw(e.children, e.ordered ?? ord, depth + 1) : undefined}
        >
          {e.content}
        </OutlineItem>
      ))}
    </OutlineList>
  );
  return <>{draw(items, ordered, 0, className)}</>;
}

/** A marker from an icon name (muted, the size of a bullet line). */
export function OutlineIcon({ name, className }: { name: Parameters<typeof Icon>[0]["name"]; className?: string }) {
  return <Icon name={name} size="sm" className={className} />;
}
