import type { ReactNode } from "react";
import { Card } from "../../primitives/display/card";
import { cn } from "../../lib/cn";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../primitives/overlay/hover-card";
import { Icon } from "../../primitives/display/icon";
import { Badge } from "../../primitives/display/badge";
import type { IconName } from "../../lib/icons";
import { dragRefProps, type DragRef } from "../../lib/drag-ref";

/** A label on a reference (evidence level, kind): a Badge. With an icon it shows only the icon (label on hover). */
export type ReferenceTag = { label: string; color?: string; icon?: IconName; description?: ReactNode };

export type ReferenceSection = {
  title: string;
  /** A paragraph (a string), or any block (a list). */
  text?: ReactNode;
  /** Short items shown as chips. */
  items?: readonly string[];
  /** A list of people: name, role, optional email (adds a mail button). */
  people?: readonly { name: string; role?: string; email?: string }[];
};

export type ReferenceRecord = {
  title: string;
  /** What the chip says (default: the first author and the year). */
  label?: ReactNode;
  /** The chip's icon when there's no favicon (no link). */
  icon?: IconName;
  /** "Last, F." or an organisation. The chip shows the part before the first comma. */
  authors: string;
  year?: string;
  href?: string;
  /** A quote or summary. */
  note?: string;
  tags?: readonly ReferenceTag[];
  /** Label / value pairs shown as a grid. */
  metadata?: Record<string, string>;
  /** Free-form blocks under the metadata. */
  sections?: readonly ReferenceSection[];
  photo?: { src: string; alt?: string };
};

export type ReferenceMap = Record<string, ReferenceRecord>;

const faviconOf = (href?: string) => {
  try {
    return href ? `https://www.google.com/s2/favicons?domain=${new URL(href).hostname}&sz=64` : null;
  } catch {
    return null;
  }
};

const Heading = ({ children }: { children: ReactNode }) => <span className="block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{children}</span>;

/** The detail card for one reference (also usable on its own, outside a hover). */
export function ReferenceCard({ reference: r, showFavicon = true, className }: { reference: ReferenceRecord; showFavicon?: boolean; className?: string }) {
  const favicon = showFavicon ? faviconOf(r.href) : null;
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border bg-secondary/40 p-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {favicon && <img src={favicon} alt="" className="size-8 shrink-0 rounded-md bg-secondary p-1" />}
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-tight">{r.title}</div>
            <div className="mt-0.5 truncate text-xs text-muted-foreground">
              {r.authors}
              {r.year ? ` · ${r.year}` : ""}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {r.tags?.map((t, i) => (
            <Badge key={i} variant="text" color={t.color} icon={t.icon} iconOnly={!!t.icon} description={t.description ?? (t.icon ? t.label : undefined)}>
              {t.label}
            </Badge>
          ))}
          {r.href && (
            <a href={r.href} target="_blank" rel="noreferrer" aria-label="Open" className="flex size-7 items-center justify-center rounded-md bg-secondary text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none">
              <Icon name="external-link" />
            </a>
          )}
        </div>
      </div>
      <div className="flex items-stretch">
        <div className="min-w-0 flex-1 space-y-4 p-4">
          {r.note && <p className="rounded-md bg-secondary/40 p-3 text-xs italic leading-relaxed text-muted-foreground">“{r.note}”</p>}
          {r.metadata && Object.keys(r.metadata).length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(r.metadata).map(([k, v]) => (
                <div key={k} className="rounded-md bg-secondary/40 p-2">
                  <Heading>{k}</Heading>
                  <span className="text-xs">{v}</span>
                </div>
              ))}
            </div>
          )}
          {r.sections?.map((s) => (
            <div key={s.title} className="space-y-2">
              <Heading>{s.title}</Heading>
              {s.text && (typeof s.text === "string" ? <p className="text-xs leading-relaxed">{s.text}</p> : <div className="text-xs leading-relaxed">{s.text}</div>)}
              {s.items && (
                <div className="flex flex-wrap gap-1.5">
                  {s.items.map((it) => (
                    <Badge key={it}>{it}</Badge>
                  ))}
                </div>
              )}
              {s.people && (
                <div className="space-y-1">
                  {s.people.map((p) => (
                    <div key={p.name} className="flex items-center justify-between gap-3 rounded-md bg-secondary/40 px-2 py-1.5">
                      <div className="min-w-0">
                        <div className="text-xs font-medium">{p.name}</div>
                        {p.role && <div className="truncate text-[11px] text-muted-foreground">{p.role}</div>}
                      </div>
                      {p.email && (
                        <a href={`mailto:${p.email}`} aria-label={`Email ${p.name}`} className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none">
                          <Icon name="link" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {r.photo?.src && <img src={r.photo.src} alt={r.photo.alt ?? r.title} loading="lazy" className="hidden w-40 shrink-0 border-l border-border object-cover sm:block" />}
      </div>
    </Card>
  );
}

export type ReferenceChipProps = (
  | { reference: ReferenceRecord; refs?: undefined; id?: undefined }
  | { refs: ReferenceMap; id: string; reference?: undefined }
) & {
  openDelay?: number;
  closeDelay?: number;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  showFavicon?: boolean;
  className?: string;
  /** Your own trigger instead of the pill (a dot on a graph, a shape): it opens the same card. Must be an element
   * that takes a ref and handlers, like a <button>. */
  children?: ReactNode;
  /** The pill drags as this (lib/drag-ref): a commit, a version. */
  dragRef?: DragRef;
};

/** An inline citation pill (favicon, author, year). Hovering it opens the full reference card. Give a record, or a map and an id. */
export function ReferenceChip({ openDelay = 120, closeDelay = 80, align = "center", side = "bottom", showFavicon = true, className, children, dragRef, ...rest }: ReferenceChipProps) {
  const r = rest.reference ?? rest.refs?.[rest.id as string];
  if (!r) return null;
  const favicon = showFavicon ? faviconOf(r.href) : null;
  return (
    <HoverCard openDelay={openDelay} closeDelay={closeDelay}>
      <HoverCardTrigger asChild>
        {children ?? (
        <Badge
          size="md"
          interactive
          aria-label={r.label ? r.title : `Reference: ${r.authors}${r.year ? ` (${r.year})` : ""}`}
          icon={favicon ? undefined : r.icon}
          media={favicon ? <img src={favicon} alt="" className="size-3.5" /> : undefined}
          className={cn("text-foreground", className)}
          {...(dragRef ? dragRefProps(dragRef) : {})}
        >
          {r.label ?? (
            <>
              <span className="max-w-[150px] truncate">{r.authors.split(",")[0].trim()}</span>
              {r.year && <span className="text-muted-foreground">{r.year}</span>}
            </>
          )}
        </Badge>
        )}
      </HoverCardTrigger>
      <HoverCardContent align={align} side={side} className="w-[26rem] max-w-[90vw] overflow-hidden rounded-lg border-0 p-0">
        <ReferenceCard reference={r} showFavicon={showFavicon} className="border-0 bg-popover" />
      </HoverCardContent>
    </HoverCard>
  );
}
