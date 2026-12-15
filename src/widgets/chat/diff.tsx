"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button } from "../../primitives/action/button";
import { cn } from "../../lib/cn";
import { Icon } from "../../primitives/display/icon";
import { diffLines } from "./diff-lines";

const LINE = {
  same: "text-foreground",
  add: "bg-good/10 text-good",
  remove: "bg-bad/10 text-bad",
} as const;
const GUTTER = { same: " ", add: "+", remove: "−" } as const;

export type DiffViewProps = {
  /** File path or name, shown in the header. */
  path: string;
  before: string;
  after: string;
  /** Start expanded. Default true. */
  defaultOpen?: boolean;
  /** Right side of the header (accept / reject buttons, a status). */
  actions?: ReactNode;
  className?: string;
};

/** One file's changes: a header with +added −removed, and the lines with old/new numbers. Click the header to collapse. */
export function DiffView({ path, before, after, defaultOpen = true, actions, className }: DiffViewProps) {
  const [open, setOpen] = useState(defaultOpen);
  const { lines, added, removed, truncated } = useMemo(() => diffLines(before, after), [before, after]);
  const name = path.split(/[\\/]/).pop() || path;
  return (
    <div className={cn("overflow-hidden rounded-md border border-border bg-card", className)}>
      <div className="flex items-center gap-2 px-3 py-1.5 text-xs">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left hover:bg-accent active:bg-pressed active:transition-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
          <Icon name={open ? "chevron-down" : "chevron-right"} size="sm" className="text-muted-foreground" />
          <span className="truncate font-medium" title={path}>{name}</span>
          <span className="tabular-nums text-good">+{added}</span>
          <span className="tabular-nums text-bad">−{removed}</span>
        </button>
        {actions}
      </div>
      {open && (
        <div className="max-h-80 overflow-auto border-t border-border font-mono text-xs leading-5" role="table" aria-label={`Changes to ${name}`}>
          {lines.map((l, k) => (
            <div key={k} role="row" className={cn("flex whitespace-pre", LINE[l.type])}>
              <span className="w-9 shrink-0 select-none pr-1 text-right tabular-nums text-muted-foreground">{l.oldNo ?? ""}</span>
              <span className="w-9 shrink-0 select-none pr-1 text-right tabular-nums text-muted-foreground">{l.newNo ?? ""}</span>
              <span className="w-4 shrink-0 select-none text-center">{GUTTER[l.type]}</span>
              <span className="min-w-0 flex-1">{l.text}</span>
            </div>
          ))}
          {truncated && <div className="px-3 py-1 text-muted-foreground">Only the first 400 lines are compared.</div>}
        </div>
      )}
    </div>
  );
}

export type DiffReviewFile = { path: string; before: string; after: string };
export type DiffDecision = "pending" | "accepted" | "rejected";

export type DiffReviewProps = {
  files: DiffReviewFile[];
  onAccept: (path: string) => void;
  onReject: (path: string) => void;
  onAcceptAll?: () => void;
  onRejectAll?: () => void;
  /** Open the file in an editor (adds a button per file). */
  onEdit?: (path: string) => void;
  className?: string;
};

/**
 * Everything an agent changed, in one list, with Accept / Reject per file and for all of them: look before
 * you keep the work. The component only tracks what you decided; the app does the keeping or the reverting.
 */
export function DiffReview({ files, onAccept, onReject, onAcceptAll, onRejectAll, onEdit, className }: DiffReviewProps) {
  const [decisions, setDecisions] = useState<Record<string, DiffDecision>>({});
  const decide = (path: string, d: DiffDecision) => {
    setDecisions((m) => ({ ...m, [path]: d }));
    (d === "accepted" ? onAccept : onReject)(path);
  };
  const decideAll = (d: DiffDecision) => {
    setDecisions(Object.fromEntries(files.map((f) => [f.path, d])));
    (d === "accepted" ? onAcceptAll : onRejectAll)?.();
  };
  const left = files.filter((f) => (decisions[f.path] ?? "pending") === "pending").length;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2 text-xs">
        <span className="flex-1 text-muted-foreground">{files.length} file{files.length === 1 ? "" : "s"} changed · {left} to review</span>
        {onRejectAll && <Button onClick={() => decideAll("rejected")} disabled={left === 0}>Reject all</Button>}
        {onAcceptAll && <Button variant="primary" onClick={() => decideAll("accepted")} disabled={left === 0}>Accept all</Button>}
      </div>
      {files.map((f) => {
        const d = decisions[f.path] ?? "pending";
        return (
          <DiffView
            key={f.path}
            path={f.path}
            before={f.before}
            after={f.after}
            actions={
              d === "pending" ? (
                <div className="flex shrink-0 items-center gap-1">
                  {onEdit && <Button variant="ghost" size="icon" icon="pencil" aria-label="Edit" onClick={() => onEdit(f.path)} />}
                  <Button variant="ghost" size="icon" icon="x" aria-label="Reject" onClick={() => decide(f.path, "rejected")} />
                  <Button variant="ghost" size="icon" icon="check" aria-label="Accept" onClick={() => decide(f.path, "accepted")} />
                </div>
              ) : (
                <span className={cn("shrink-0", d === "accepted" ? "text-good" : "text-bad")}>{d === "accepted" ? "Accepted" : "Rejected"}</span>
              )
            }
          />
        );
      })}
    </div>
  );
}
