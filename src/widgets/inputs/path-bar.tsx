"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Breadcrumb, type BreadcrumbItem } from "../../primitives/navigation/breadcrumb";
import { cn } from "../../lib/cn";
import { ScrollArea } from "../../primitives/scroll/scroll-area";
import { Icon } from "../../primitives/display/icon";
import type { IconName } from "../../lib/icons";

export type PathSuggestion = {
  id: string;
  label: ReactNode;
  /** Text put in the field when picked (a full path). */
  value: string;
  /** Muted text at the right (the full path). */
  detail?: ReactNode;
  icon?: IconName;
};

export type PathBarStatus = "idle" | "checking" | "valid" | "invalid";

export type PathBarProps = {
  /** The location as crumbs; click one to go there. */
  items: BreadcrumbItem[];
  /** Replaces the crumbs for locations that are not a path ("Home", "Trash"). */
  display?: ReactNode;
  /** The editable text (the full path). Click anywhere on the bar to edit it. */
  value: string;
  onValueChange?: (value: string) => void;
  /** Enter, or leaving the field while `status` is "valid". Omit to make the bar read-only. */
  onSubmit?: (value: string) => void;
  /** Whether the typed text exists: shows a dot and colours the border. */
  status?: PathBarStatus;
  statusLabel?: string;
  suggestions?: PathSuggestion[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
};

const STATUS_DOT: Record<PathBarStatus, string> = { idle: "", checking: "bg-warn", valid: "bg-good", invalid: "bg-bad" };
const STATUS_RING: Record<PathBarStatus, string> = {
  idle: "border-ring",
  checking: "border-warn",
  valid: "border-good",
  invalid: "border-bad",
};

/**
 * The location bar: shows the path as crumbs; clicking it (anywhere) turns it into a text field with
 * suggestions. Enter goes, Escape cancels, Tab/arrows pick a suggestion. No edit button.
 */
export function PathBar({
  items,
  display,
  value,
  onValueChange,
  onSubmit,
  status = "idle",
  statusLabel,
  suggestions = [],
  placeholder,
  ariaLabel = "Path",
  className,
}: PathBarProps) {
  const editable = !!onSubmit;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(true);
  const [index, setIndex] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);
  useEffect(() => {
    if (editing) {
      input.current?.focus();
      input.current?.select();
    }
  }, [editing]);
  useEffect(() => setIndex(-1), [suggestions]);
  useEffect(() => {
    list.current?.querySelectorAll("[role=option]")[index]?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const shown = editing && open && suggestions.length > 0;
  const close = () => {
    setEditing(false);
    setOpen(true);
    setIndex(-1);
  };
  const cancel = () => {
    close();
    setDraft(value);
  };
  const submit = () => {
    close();
    const v = draft.trim();
    if (v && v !== value) onSubmit?.(v);
  };
  const type = (v: string) => {
    setDraft(v);
    setOpen(true);
    onValueChange?.(v);
  };
  const pick = (s: PathSuggestion) => {
    setDraft(s.value);
    setIndex(-1);
    onValueChange?.(s.value);
    input.current?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (shown) setOpen(false);
      else cancel();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown && suggestions[index]) pick(suggestions[index]);
      else submit();
    } else if (e.key === "Tab" && shown) {
      e.preventDefault();
      pick(suggestions[Math.max(index, 0)]);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const n = suggestions.length;
      if (n) setIndex((i) => (e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n));
    }
  };

  return (
    <div
      data-slot="path-bar"
      className={cn(
        "relative flex h-9 min-w-0 flex-1 items-center rounded-md border bg-secondary px-2.5 text-sm transition-colors",
        editing ? cn("bg-background", STATUS_RING[status]) : "border-border",
        editable && !editing && "cursor-text hover:border-muted-foreground/40 active:opacity-70 active:transition-none",
        className,
      )}
      onClick={(e) => editable && !editing && !(e.target as HTMLElement).closest("button") && setEditing(true)}
    >
      {editing ? (
        <>
          {status !== "idle" && <span title={statusLabel} className={cn("mr-2 size-1.5 shrink-0 rounded-full", STATUS_DOT[status])} />}
          <input
            ref={input}
            value={draft}
            onChange={(e) => type(e.target.value)}
            onKeyDown={onKey}
            onBlur={(e) => {
              if (list.current?.contains(e.relatedTarget as Node)) return;
              // a click on a suggestion fires mousedown first (prevented below), so this is a real blur
              if (status === "valid") submit();
              else cancel();
            }}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-autocomplete="list"
            aria-expanded={shown}
            aria-controls={shown ? listId : undefined}
            aria-activedescendant={index >= 0 ? `${listId}-${index}` : undefined}
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          />
          {shown && (
            // SimpleBar's own CSS sets position: relative on its root (unlayered, so it beats `absolute`):
            // the wrapper is what floats under the bar, or the list collapses into the row
            <div className="absolute inset-x-0 top-full z-50 mt-1 rounded-md border border-border bg-card shadow-popup">
            <ScrollArea className="max-h-72">
            <div ref={list} id={listId} role="listbox" className="p-1">
              {suggestions.map((s, i) => (
                <div
                  key={s.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === index}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(s);
                  }}
                  onMouseEnter={() => setIndex(i)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded px-2 py-1.5",
                    i === index ? "bg-accent text-foreground" : "text-muted-foreground",
                  )}
                >
                  <Icon name={s.icon ?? "folder"} size="sm" className="shrink-0" />
                  <span className="truncate">{s.label}</span>
                  {s.detail && <span className="ml-auto max-w-[50%] shrink-0 truncate text-xs opacity-60">{s.detail}</span>}
                </div>
              ))}
            </div>
            </ScrollArea>
            </div>
          )}
        </>
      ) : display ? (
        <div className="flex min-w-0 items-center gap-2 px-1.5 font-medium">{display}</div>
      ) : (
        <Breadcrumb items={items} className="min-w-0 flex-1" />
      )}
    </div>
  );
}
