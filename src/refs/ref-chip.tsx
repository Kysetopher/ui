"use client";

// Any ref drawn from just its kind and id: a chip with a small card on hover (RefChip), a row (RefRow), running text
// with its refs as chips (RefText). An app's RefProvider says how to open one and how to fetch what a bare
// `task:5b54b2db` doesn't carry.

import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { dragRefProps, splitRefs, type DragRef } from "../lib/drag-ref";
import { Badge } from "../primitives/display/badge";
import { buttonClass, type ButtonSize, type ButtonVariant } from "../primitives/action/button-class";
import { Icon } from "../primitives/display/icon";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../primitives/overlay/hover-card";
import { ReferenceCard } from "../widgets/cards/reference-chip";
import { kindOf, refData } from "./kinds";

type RefContext = {
  /** Open it (in its app). Without it a chip only shows its card. */
  onOpen?: (ref: DragRef) => void;
  /** Fetch the data of a ref that came without it (dropped as text, named in a reply). */
  resolve?: (ref: DragRef) => Promise<unknown | null>;
};

const Ctx = createContext<RefContext>({});

/** How refs open and where their data comes from, for every RefChip / RefRow / RefText inside. */
export function RefProvider({ onOpen, resolve, children }: RefContext & { children: ReactNode }) {
  return <Ctx.Provider value={{ onOpen, resolve }}>{children}</Ctx.Provider>;
}

/** How refs open here (the RefProvider's onOpen), or undefined outside one: for a control that isn't a RefChip but
 *  opens a ref on click (a task row's agent chip opens its session). */
export function useRefOpen(): RefContext["onOpen"] {
  return useContext(Ctx).onOpen;
}

// A fetched ref is kept a few seconds, so a row of the same ref asks once, but a status (a task, a build) is read again
// the next time a chip shows it.
const FRESH_MS = 8000;
const cache = new Map<string, { at: number; data: Promise<unknown | null> }>();

/** A ref's data: what it carries, else what the provider's `resolve` fetches (once per kind:id every few seconds). */
export function useRefData(value: DragRef): unknown {
  const { resolve } = useContext(Ctx);
  const own = refData(value);
  const [fetched, setFetched] = useState<unknown>(null);
  const key = `${value.kind}:${value.id}`;
  const needs = !value.data && !!resolve;
  useEffect(() => {
    if (!needs) return;
    let live = true;
    let hit = cache.get(key);
    if (!hit || Date.now() - hit.at > FRESH_MS) cache.set(key, (hit = { at: Date.now(), data: resolve!(value).catch(() => null) }));
    void hit.data.then((d) => live && d && setFetched(d));
    return () => void (live = false);
  }, [key, needs]); // eslint-disable-line react-hooks/exhaustive-deps
  return fetched ? refData({ ...value, data: fetched }) : own;
}

export type RefChipProps = {
  value: DragRef;
  /** Shows an ✕ that calls this (a ref in the message box). */
  onRemove?: () => void;
  className?: string;
};

/** A ref's small card (its kind's own, else the tip as a ReferenceCard): what RefChip, RefButton and RefHover show. */
function RefCard({ value, data }: { value: DragRef; data: unknown }) {
  const def = kindOf(value.kind);
  return def.card ? <def.card data={data} value={value} /> : <ReferenceCard reference={def.tip(data, value)} showFavicon={false} className="border-0 bg-popover" />;
}

export type RefHoverProps = {
  value: DragRef;
  /** The element the card opens from (one element: it becomes the trigger). */
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
};

/** A ref's small card on hover, over any element that isn't a RefChip (a task row's agent chip shows its session's). */
export function RefHover({ value, children, side = "bottom" }: RefHoverProps) {
  const data = useRefData(value);
  return (
    <HoverCard openDelay={250} closeDelay={80}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent side={side} className="w-72 max-w-[90vw] overflow-hidden rounded-lg border-0 p-0">
        <RefCard value={value} data={data} />
      </HoverCardContent>
    </HoverCard>
  );
}

/** Any ref as an inline chip: its kind's look (a task's status, a model's name), its small card on hover, a click
 *  opens it (RefProvider), and it drags as itself. */
export function RefChip({ value, onRemove, className }: RefChipProps) {
  const { onOpen } = useContext(Ctx);
  const def = kindOf(value.kind);
  const data = useRefData(value);
  const Chip = def.chip;
  const tip = def.tip(data, value);
  return (
    <HoverCard openDelay={250} closeDelay={80}>
      <HoverCardTrigger asChild>
        <Badge
          size="md"
          interactive
          onClick={onOpen ? () => onOpen(value) : undefined}
          onRemove={onRemove}
          removeLabel={`Remove ${value.title ?? value.id}`}
          aria-label={`${def.noun}: ${value.title ?? value.id}`}
          className={cn("max-w-[18rem] gap-1 align-middle text-foreground", className)}
          {...dragRefProps({ ...value, title: value.title ?? tip.title, data: value.data ?? data ?? undefined })}
        >
          {Chip ? <Chip data={data} value={value} /> : (
            <>
              <Icon name={def.icon} size="sm" />
              <span className="truncate">{value.title ?? value.id}</span>
            </>
          )}
        </Badge>
      </HoverCardTrigger>
      <HoverCardContent side="bottom" className="w-72 max-w-[90vw] overflow-hidden rounded-lg border-0 p-0">
        <RefCard value={value} data={data} />
      </HoverCardContent>
    </HoverCard>
  );
}

export type RefButtonProps = {
  value: DragRef;
  /** A link to follow when no RefProvider opens refs (a website): the button is then a real <a>, so middle-click,
   *  copy link and crawlers work. With a provider's onOpen, a click opens it there instead. */
  href?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** What the button says (default: the kind's chip: icon, title and what its kind adds, like a repo's licence). */
  children?: ReactNode;
  /** Where its card opens. */
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
};

/** Any ref as a button: the same ref as RefChip (its kind's look, its small card on hover, a click opens it, it drags as
 *  itself), at button size, for a page's calls to action ("Code" → `github:hull-os/hull`). */
export function RefButton({ value, href, variant = "default", size, children, side = "bottom", className }: RefButtonProps) {
  const { onOpen } = useContext(Ctx);
  const def = kindOf(value.kind);
  const data = useRefData(value);
  const Chip = def.chip;
  const tip = def.tip(data, value);
  const link = href ?? tip.href;
  const label = children ?? (Chip ? <Chip data={data} value={value} /> : (<><Icon name={def.icon} size="sm" /><span className="truncate">{value.title ?? value.id}</span></>));
  const shared = {
    "aria-label": children ? undefined : `${def.noun}: ${value.title ?? value.id}`,
    className: cn(buttonClass({ variant, size }), "gap-1.5", className),
    ...dragRefProps({ ...value, title: value.title ?? tip.title, data: value.data ?? data ?? undefined }),
  };
  return (
    <HoverCard openDelay={250} closeDelay={80}>
      <HoverCardTrigger asChild>
        {onOpen || !link ? (
          <button type="button" onClick={onOpen ? () => onOpen(value) : undefined} {...shared}>
            {label}
          </button>
        ) : (
          <a href={link} {...shared}>
            {label}
          </a>
        )}
      </HoverCardTrigger>
      <HoverCardContent side={side} className="w-72 max-w-[90vw] overflow-hidden rounded-lg border-0 p-0">
        <RefCard value={value} data={data} />
      </HoverCardContent>
    </HoverCard>
  );
}

/** Any ref as a list row: its kind's row (a TaskItem, a ModelRow), or its chip when it has none or no data yet. */
export function RefRow({ value, className }: { value: DragRef; className?: string }) {
  const def = kindOf(value.kind);
  const data = useRefData(value);
  const Row = def.row;
  if (!Row || !data) return <div className={className}><RefChip value={value} /></div>;
  return <div {...dragRefProps(value)} className={className}><Row data={data} value={value} /></div>;
}

/** Text with its refs (`task:5b54b2db "Title"`) drawn as chips; the rest as it is. */
export function RefText({ children, kinds }: { children: string; kinds?: readonly string[] }) {
  const parts = splitRefs(children, kinds);
  if (parts.length === 1 && typeof parts[0] === "string") return <>{children}</>;
  return <>{parts.map((p, i) => (typeof p === "string" ? <Fragment key={i}>{p}</Fragment> : <RefChip key={i} value={p} />))}</>;
}
