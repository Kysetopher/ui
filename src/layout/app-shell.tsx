"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Icon } from "../primitives/display/icon";
import { ShellCtx } from "./shell-context";

export type AppShellProps = ComponentProps<"div"> & {
  /** Usually a <Sidebar>. */
  sidebar?: ReactNode;
  /** Title in the slim top bar shown on narrow screens (where the sidebar becomes a slide-over drawer). */
  mobileTitle?: ReactNode;
};

/**
 * Full-height app frame: sidebar on the left, the rest fills the remaining space.
 * Below the `md` breakpoint the sidebar turns into a drawer opened from a small top bar, so apps work on phones.
 */
export function AppShell({ sidebar, mobileTitle, className, children, ...props }: AppShellProps) {
  const [open, setOpen] = useState(false);
  // an AppHeader inside the shell carries the menu button itself, so the fallback bar below is only for header-less screens
  const [headers, setHeaders] = useState(0);
  const registerHeader = useCallback(() => {
    setHeaders((n) => n + 1);
    return () => setHeaders((n) => n - 1);
  }, []);
  const ctx = useMemo(() => ({ hasDrawer: !!sidebar, openMenu: () => setOpen(true), registerHeader }), [sidebar, registerHeader]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <ShellCtx.Provider value={ctx}>
    <div className={cn("flex h-full min-h-0 flex-col overflow-hidden md:flex-row", className)} {...props}>
      {sidebar && (
        <>
          <div
            className={cn(
              "md:contents",
              "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:flex max-md:w-72 max-md:max-w-[85vw] max-md:shadow-popup max-md:transition-transform max-md:duration-200",
              "max-md:[&>aside]:!w-full",
              open ? "max-md:translate-x-0" : "max-md:-translate-x-full max-md:invisible",
            )}
            // picking something in the drawer closes it
            onClick={(e) => (e.target as HTMLElement).closest("button,a") && setOpen(false)}
          >
            {sidebar}
          </div>
          {open && <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
          {headers === 0 && <div className="flex h-10 shrink-0 items-center gap-2 bg-muted px-2 md:hidden">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none"
            >
              <Icon name="menu" />
            </button>
            {mobileTitle && <span className="truncate text-sm font-medium">{mobileTitle}</span>}
          </div>}
        </>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </div>
    </ShellCtx.Provider>
  );
}
