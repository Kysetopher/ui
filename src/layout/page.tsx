"use client";

import { useEffect, type ComponentProps, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { ScrollArea } from "../primitives/scroll/scroll-area";
import { useShell } from "./shell-context";
import { Icon } from "../primitives/display/icon";

/**
 * The one header bar: leading slot, title (+ subtitle), a centre slot for search/filters, and actions on the right.
 * On narrow screens, inside an `AppShell`, it also carries the menu button that opens the sidebar drawer.
 */
export type AppHeaderProps = Omit<ComponentProps<"header">, "title"> & {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Before the title: back/forward buttons, a breadcrumb, a sidebar toggle. */
  leading?: ReactNode;
  /** Right side: status, buttons. */
  actions?: ReactNode;
  /** Centre / filling the middle: a search box, tabs. */
  children?: ReactNode;
};

export function AppHeader({ title, subtitle, leading, actions, children, className, ...props }: AppHeaderProps) {
  const shell = useShell();
  const register = shell?.registerHeader;
  useEffect(() => register?.(), [register]);
  return (
    <header className={cn("flex min-h-12 shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-2", className)} {...props}>
      {shell?.hasDrawer && (
        <button
          type="button"
          aria-label="Open menu"
          onClick={shell.openMenu}
          className="-ml-2 flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground md:hidden active:bg-pressed active:transition-none"
        >
          <Icon name="menu" />
        </button>
      )}
      {leading}
      {(title || subtitle) && (
        <div className="min-w-0">
          {title && <h1 className="truncate text-base font-semibold tracking-tight">{title}</h1>}
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      )}
      {children && <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>}
      {actions && <div className={cn("flex items-center gap-3", !children && "ml-auto")}>{actions}</div>}
    </header>
  );
}

export type PageProps = {
  /** Usually an <AppHeader>. */
  header?: ReactNode;
  /**
   * Who scrolls. `auto` (default): the page body scrolls as a whole.
   * `fill`: the body gets the full height and its content (a table, a virtual list, a chat) scrolls itself.
   * Nothing inside a Page should add another scroll box except the one `fill` content owns.
   */
  scroll?: "auto" | "fill";
  /** Inner padding of the body. Default "md"; use "none" for edge-to-edge content (maps, editors, lists). */
  padding?: "md" | "none";
  className?: string;
  children: ReactNode;
};

/** A screen: optional header, then a body with exactly one scroll owner. Put it directly inside `AppShell`. */
export function Page({ header, scroll = "auto", padding = "md", className, children }: PageProps) {
  const pad = padding === "md" ? "px-6 py-5" : "";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {header}
      {scroll === "fill" ? (
        <div className={cn("flex min-h-0 flex-1 flex-col", pad, className)}>{children}</div>
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <div className={cn(pad, className)}>{children}</div>
        </ScrollArea>
      )}
    </div>
  );
}
