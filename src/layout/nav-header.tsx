"use client";

import { useCallback, useState, type ReactNode } from "react";
import type { BreadcrumbItem } from "../primitives/navigation/breadcrumb";
import { PathBar } from "../widgets/inputs/path-bar";
import { Button } from "../primitives/action/button";
import { cn } from "../lib/cn";
import { Icon } from "../primitives/display/icon";
import { AppHeader } from "./page";

/** Back/forward history over any list of locations (page ids, paths). */
export function useNavHistory<T>(initial: T) {
  const [state, setState] = useState({ stack: [initial], index: 0 });
  const current = state.stack[state.index];
  const go = useCallback((to: T) => {
    setState((s) => (s.stack[s.index] === to ? s : { stack: [...s.stack.slice(0, s.index + 1), to], index: s.index + 1 }));
  }, []);
  const back = useCallback(() => setState((s) => ({ ...s, index: Math.max(0, s.index - 1) })), []);
  const forward = useCallback(() => setState((s) => ({ ...s, index: Math.min(s.stack.length - 1, s.index + 1) })), []);
  return { current, go, back, forward, canBack: state.index > 0, canForward: state.index < state.stack.length - 1 };
}

export type NavHeaderProps = {
  /** Trail from the root to the current location. */
  crumbs: BreadcrumbItem[];
  onBack?: () => void;
  onForward?: () => void;
  onUp?: () => void;
  onRefresh?: () => void;
  canBack?: boolean;
  canForward?: boolean;
  /** Right side: buttons, status. */
  actions?: ReactNode;
  /** Replaces the crumbs' bar with e.g. a search box. */
  children?: ReactNode;
  className?: string;
};

/** A browser-style header: back / forward / up / refresh, then the location as a breadcrumb bar. */
export function NavHeader({ crumbs, onBack, onForward, onUp, onRefresh, canBack = true, canForward = true, actions, children, className }: NavHeaderProps) {
  const btn = (label: string, icon: "arrow-left" | "arrow-right" | "arrow-up" | "rotate-cw", on?: () => void, disabled?: boolean) =>
    on ? (
      <Button variant="ghost" size="icon" aria-label={label} title={label} disabled={disabled} onClick={on}>
        <Icon name={icon} />
      </Button>
    ) : null;
  return (
    <AppHeader
      className={cn("py-1.5", className)}
      leading={
        <div className="flex items-center">
          {btn("Back", "arrow-left", onBack, !canBack)}
          {btn("Forward", "arrow-right", onForward, !canForward)}
          {btn("Up", "arrow-up", onUp)}
          {btn("Refresh", "rotate-cw", onRefresh)}
        </div>
      }
      actions={actions}
    >
      {children ?? <PathBar items={crumbs} value="" />}
    </AppHeader>
  );
}
