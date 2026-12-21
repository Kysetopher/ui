"use client";

import { Icon } from "../../primitives/display/icon";

import type { CalendarCategories, CalendarEvent, CalendarLabels } from "./types";
import {
  DEFAULT_CALENDAR_LABELS,
  formatEventWhen,
  getCategoryColorClass,
  getEventColorClasses,
  isExternalUrl,
} from "./utils";
import { useCalendarLinkHandler } from "./link-context";
import { useEventDragProps } from "./drag-context";
import { cn } from "../../lib/cn";

export type EventCardProps<TMeta = unknown> = {
  event: CalendarEvent<TMeta>;
  categories?: CalendarCategories;
  labels?: Partial<CalendarLabels>;
  /** Show the image (or icon placeholder) banner. Defaults to true when the event has an image. */
  showMedia?: boolean;
  className?: string;
};

/** Read-only event details: media, when, title, category, description, location and link. */
export function EventCard<TMeta = unknown>({ event, categories, labels, showMedia, className }: EventCardProps<TMeta>) {
  const text = { ...DEFAULT_CALENDAR_LABELS, ...labels };
  const category = event.category ? categories?.[event.category] : undefined;
  const colors = getEventColorClasses(event, categories);
  const external = event.url ? isExternalUrl(event.url) : false;
  const openLink = useCalendarLinkHandler();
  const dragProps = useEventDragProps();
  const media = showMedia ?? !!event.imageUrl;
  const linkClass = "inline-flex w-fit items-center gap-1 text-sm font-medium text-primary hover:underline active:opacity-70 active:transition-none";
  const linkContent = (
    <>
      {event.urlLabel ?? text.learnMore}
      <Icon size="sm" name={external ? "arrow-up-right" : "arrow-right"} aria-hidden="true" />
    </>
  );

  return (
    <article {...dragProps(event)} className={cn("flex flex-col gap-3", className)}>
      {media && (
        <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
          {event.imageUrl ? (
            <img src={event.imageUrl} alt={event.imageAlt ?? ""} loading="lazy" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Icon name="calendar" className="size-10" aria-hidden="true" />
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{formatEventWhen(event, { withYear: true })}</p>
        <h3 className="text-lg font-semibold leading-snug text-foreground">{event.title}</h3>
        {category && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <span className={cn("size-2 rounded-full", event.color ? colors.bar : getCategoryColorClass(category))} />
            {category.label}
          </p>
        )}
      </div>

      {event.location && (
        <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
          <Icon name="map-pin" className="mt-0.5 shrink-0" aria-hidden="true" />
          {event.location}
        </p>
      )}

      {event.description && <p className="whitespace-pre-line text-sm text-foreground">{event.description}</p>}

      {event.url && (
        <a
          href={event.url}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          onClick={external && openLink ? (e) => openLink(e, event.url!) : undefined}
          className={linkClass}
        >
          {linkContent}
        </a>
      )}
    </article>
  );
}
