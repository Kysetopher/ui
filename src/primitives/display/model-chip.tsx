// A model wherever it's named: inline as a chip (ModelChip), in a list as a row with a ring per allowance window
// (ModelRow), and the ring itself (UsageRing). Monochrome; a window turns warn at 80 %, bad at 95 %.

import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import { modelLabel, modelWhere, type ModelData, type ModelWindow } from "./model-data";

/** A time as short as it can be: "14:05" today, else "Dec 23". */
export const shortTime = (d: Date) =>
  d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" });

/** A window in words: "week: 43% used (resets ~Dec 23)". */
export const windowText = (w: ModelWindow) => {
  const pct = typeof w.pct === "number" ? `${Math.round(w.pct)}% used` : w.used !== undefined ? `${w.used} ${w.unit ?? ""} used`.replace("  ", " ") : "not known";
  const of = typeof w.pct === "number" && w.used !== undefined && w.total ? ` (${w.used} of ${w.total} ${w.unit ?? ""})`.replace(" )", ")") : "";
  return `${w.window}: ${pct}${of}${w.resets ? ` · resets ${w.estimated ? "~" : ""}${shortTime(new Date(w.resets))}` : ""}`;
};

/** How full a window is, as a ring with the window's name under it. */
export function UsageRing({ w, label = true, className }: { w: ModelWindow; label?: boolean; className?: string }) {
  const pct = Math.min(100, Math.max(0, w.pct ?? 0));
  const r = 7;
  const len = 2 * Math.PI * r;
  return (
    <span className={cn("flex flex-col items-center", className)} title={windowText(w)}>
      <svg viewBox="0 0 18 18" className={cn("size-5 -rotate-90", pct >= 95 ? "text-bad" : pct >= 80 ? "text-warn" : "text-foreground")} aria-hidden>
        <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2.5" className="stroke-border" />
        <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2.5" stroke="currentColor" strokeLinecap="round" strokeDasharray={`${(pct / 100) * len} ${len}`} />
      </svg>
      {label && <span className="text-[0.625rem] leading-tight text-muted-foreground">{w.window}</span>}
    </span>
  );
}

/** The model's mark: a monitor when it runs here, a cloud for a free cloud one, a bot otherwise. */
const markOf = (m: ModelData) => (m.local ? "monitor" : m.provider && m.provider !== "anthropic" ? "cloud" : "bot");

export type ModelChipProps = { model: ModelData; /** Name only (where and what's left in the tooltip). */ compact?: boolean; className?: string };

/** A model inline: its mark, its name, where it runs, and what's left (a figure, or "free at 14:05" when it's out). */
export function ModelChip({ model: m, compact, className }: ModelChipProps) {
  const where = modelWhere(m);
  const out = m.available === false;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", (out || m.stale) && "text-muted-foreground", className)}>
      <Icon name={markOf(m)} size="sm" className="shrink-0 text-muted-foreground" />
      <span className="truncate font-medium">{modelLabel(m)}</span>
      {compact && m.account && <span className="shrink-0 text-muted-foreground">{m.account}</span>}
      {!compact && where && <span className="shrink-0 text-muted-foreground">{where}</span>}
      {!compact && (out ? <span className="shrink-0 text-warn">{m.until ? `free at ${shortTime(new Date(m.until))}` : "no room"}</span>
        : m.left && <span className="shrink-0 tabular-nums text-muted-foreground">{m.left}</span>)}
    </span>
  );
}

/** A model in a list: name and where on the left, a ring per window (or what's been used) on the right. */
export function ModelRow({ model: m, className }: { model: ModelData; className?: string }) {
  const rings = (m.windows ?? []).filter((w) => typeof w.pct === "number");
  const counts = (m.windows ?? []).filter((w) => typeof w.pct !== "number" && w.used !== undefined);
  const out = m.available === false;
  return (
    <div className={cn("flex min-w-0 items-center gap-2 text-sm", (out || m.stale) && "text-muted-foreground", className)} title={[m.model || m.id, m.note].filter(Boolean).join(" · ")}>
      <Icon name={markOf(m)} size="sm" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate">
        {modelLabel(m)}
        {modelWhere(m) && <span className="ml-2 text-xs text-muted-foreground">{modelWhere(m)}</span>}
      </span>
      {out && <span className="shrink-0 text-xs text-warn">{m.until ? `free at ${shortTime(new Date(m.until))}` : "no room"}</span>}
      {counts.map((w) => (
        <span key={w.window} className="shrink-0 text-xs tabular-nums text-muted-foreground">{w.used} {w.unit ?? ""} {w.window === "day" ? "today" : `this ${w.window}`}</span>
      ))}
      {rings.length > 0 && <span className="flex shrink-0 items-end gap-1.5">{rings.map((w) => <UsageRing key={w.window} w={w} />)}</span>}
      {!rings.length && !counts.length && !out && m.left && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{m.left}</span>}
    </div>
  );
}
