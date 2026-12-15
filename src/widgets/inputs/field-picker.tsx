"use client";

import { useMemo, useState } from "react";
import { cn } from "../../lib/cn";
import { ScrollArea } from "../../primitives/scroll/scroll-area";
import { Icon } from "../../primitives/display/icon";
import type { IconName } from "../../lib/icons";
import { Popover, PopoverContent, PopoverTrigger } from "../../primitives/overlay/popover";

export type FieldOption = {
  id: string;
  label: string;
  /** Section heading inside the list. */
  group: string;
  /** Which folder tab it belongs to. */
  tab?: string;
  /** A small badge before the count, e.g. "#" for numeric fields. */
  badge?: string;
  /** How many records have a value in this field. 0 greys it and sorts it last. Omit to hide counts. */
  count?: number;
};

export type FieldTab = {
  value: string;
  label: string;
  icon?: IconName;
  /** Any CSS colour: tints the chosen tab and its list. Omit for neutral. */
  color?: string;
};

export type FieldPickerProps = {
  fields: readonly FieldOption[];
  value: string | undefined;
  onChange: (id: string) => void;
  /** Folder tabs over the list. Without them there is one flat list. */
  tabs?: readonly FieldTab[];
  /** How many records there are: the denominator of each field's count ("12/40"). */
  total?: number;
  placeholder?: string;
  className?: string;
};

const tint = (color: string | undefined, pct: number) => (color ? `color-mix(in srgb, ${color} ${pct}%, transparent)` : `color-mix(in srgb, var(--color-foreground) ${Math.round(pct / 3)}%, transparent)`);

/** Choose one field (a column, a metric) from a searchable list with sections, optional folder tabs, and how filled each one is. */
export function FieldPicker({ fields, value, onChange, tabs, total, placeholder = "Choose a field…", className }: FieldPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<string>("all");
  const selected = fields.find((f) => f.id === value);
  const tabCount = (t: string) => fields.filter((f) => f.tab === t).length;
  const activeColor = tabs?.find((t) => t.value === tab)?.color;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const inTab = tab === "all" ? fields : fields.filter((f) => f.tab === tab);
    const shown = q ? inTab.filter((f) => f.label.toLowerCase().includes(q) || f.group.toLowerCase().includes(q)) : inTab;
    const by = new Map<string, FieldOption[]>();
    for (const f of shown) by.set(f.group, [...(by.get(f.group) ?? []), f]);
    return [...by].map(([g, list]) => [g, [...list].sort((a, b) => Number((b.count ?? 1) > 0) - Number((a.count ?? 1) > 0))] as const);
  }, [fields, query, tab]);

  const Tab = ({ v, label, count, icon, color }: { v: string; label: string; count: number; icon?: IconName; color?: string }) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === v}
      onClick={() => setTab(v)}
      style={tab === v ? { backgroundColor: tint(color, 14) } : undefined}
      className={cn("flex shrink-0 items-center gap-1 whitespace-nowrap rounded-t-md px-2.5 py-1.5 text-[11px] font-medium outline-none transition-colors", tab === v ? "text-foreground" : "text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none")}
    >
      {icon && <Icon name={icon} size="sm" style={color ? { color } : undefined} />}
      {label}
      <span className="tabular-nums opacity-70">{count}</span>
    </button>
  );

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}>
      <PopoverTrigger asChild>
        <button type="button" className={cn("flex h-7 w-full items-center gap-2 rounded-md bg-secondary px-2 text-left transition-colors hover:bg-accent active:bg-pressed active:transition-none text-sm text-secondary-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring", className)}>
          {selected?.badge && <Badge>{selected.badge}</Badge>}
          <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground")}>{selected?.label ?? placeholder}</span>
          <Icon name="chevron-down" className="opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="w-(--radix-popover-trigger-width) min-w-72 p-0">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Icon name="search" className="text-muted-foreground" />
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${tab === "all" ? fields.length : tabCount(tab)} fields…`} className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </div>
        {tabs && (
          <div role="tablist" className="flex gap-0.5 overflow-x-auto px-2 pt-2 [scrollbar-width:none]">
            <Tab v="all" label="All" count={fields.length} />
            {tabs.map((t) => (tabCount(t.value) ? <Tab key={t.value} v={t.value} label={t.label} count={tabCount(t.value)} icon={t.icon} color={t.color} /> : null))}
          </div>
        )}
        <ScrollArea role="tabpanel" className="mx-2 mb-2 max-h-[min(22rem,calc(var(--radix-popover-content-available-height)-7rem))] rounded-b-md" style={{ backgroundColor: tint(activeColor, 14) }}>
          <div className="p-1">
          {groups.length === 0 && <p className="px-2 py-3 text-center text-xs text-muted-foreground">No field matches.</p>}
          {groups.map(([group, list]) => (
            <div key={group}>
              <p className="sticky top-0 bg-popover px-2 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground" style={{ backgroundImage: `linear-gradient(${tint(activeColor, 14)}, ${tint(activeColor, 14)})` }}>
                {group}
              </p>
              {list.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => { onChange(f.id); setOpen(false); setQuery(""); }}
                  className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent active:bg-pressed active:transition-none", f.count === 0 && "opacity-45")}
                >
                  <span className="min-w-0 flex-1 truncate">{f.label}</span>
                  {f.badge && <Badge>{f.badge}</Badge>}
                  {f.count != null && <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{f.count ? (total ? `${f.count}/${total}` : f.count) : "no data"}</span>}
                  {f.id === value && <Icon name="check" className="text-primary" />}
                </button>
              ))}
            </div>
          ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="shrink-0 rounded-sm bg-accent px-1 text-[10px] font-semibold text-muted-foreground">{children}</span>;
}
