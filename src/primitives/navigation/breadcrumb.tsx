"use client";

import { Fragment, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

export type BreadcrumbItem = {
  /** Stable key (a path or id). */
  id: string;
  label: ReactNode;
  icon?: IconName;
  /** Hover text (e.g. the full path). */
  title?: string;
  /** Accessible name when the label is not plain text. */
  ariaLabel?: string;
  onSelect?: () => void;
};

export type BreadcrumbProps = {
  items: BreadcrumbItem[];
  /** Extra controls after the last crumb (an edit button ...). */
  trailing?: ReactNode;
  className?: string;
};

/** A path trail: crumbs separated by chevrons, the last one is the current location. */
export function Breadcrumb({ items, trailing, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm [scrollbar-width:none]", className)}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <Fragment key={item.id}>
            {i > 0 && <Icon name="chevron-right" size="sm" className="shrink-0 text-muted-foreground opacity-60" />}
            <button
              type="button"
              title={item.title}
              aria-label={item.ariaLabel}
              aria-current={last ? "location" : undefined}
              onClick={item.onSelect}
              className={cn(
                "flex max-w-40 shrink-0 items-center gap-1 truncate rounded px-1.5 py-0.5 transition-colors hover:bg-accent active:bg-pressed active:transition-none",
                last ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground active:opacity-70 active:transition-none",
              )}
            >
              {item.icon && <Icon name={item.icon} size="sm" />}
              {item.label}
            </button>
          </Fragment>
        );
      })}
      {trailing}
    </nav>
  );
}
