"use client";

import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { cn } from "../../lib/cn";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./button-class";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";
import { useControl } from "../../registry/use-control";
import { labelOf } from "../../registry/label-of";

export type { ButtonVariant, ButtonSize } from "./button-class";

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon. */
  icon?: IconName;
  /** Force the busy state (spinner, disabled). Not needed when `onClick` is async: the button tracks that itself. */
  loading?: boolean;
  /** Force the failed state (error icon, destructive look) for `errorMs`. Also set automatically when an async `onClick` rejects. */
  error?: boolean;
  /** How long the failed state lasts. Default 1500ms. */
  errorMs?: number;
  /** Called when an async `onClick` rejects. Without it the error is logged to the console. */
  onError?: (error: unknown) => void;
  /** The declared tool (defineTool name in the app's help.ts) this button runs. Only then can an agent press it. */
  tool?: string;
};

/**
 * If `onClick` returns a promise the button shows a spinner and ignores clicks until it settles; if it
 * rejects, the button flashes the error icon and turns destructive for `errorMs`, then goes back to normal.
 */
export function Button({ variant, size, icon, loading, error, errorMs = 1500, onError, tool, disabled, className, children, onClick, ...props }: ButtonProps) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const flashError = () => {
    setFailed(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => alive.current && setFailed(false), errorMs);
  };
  useEffect(() => {
    if (error) flashError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const busy = loading || pending;
  // Announce the button to the live control registry (the agent reads it; the name is what a screen reader says).
  const controlId = useControl({
    role: "button",
    name: props["aria-label"] ?? labelOf(children),
    state: { disabled: !!disabled, busy },
    ...(tool ? { tool, actions: ["press"] } : {}),
  });
  const showError = failed && !busy;

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (busy) return;
    const result: unknown = onClick?.(e);
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setPending(true);
      (result as Promise<unknown>).then(
        () => alive.current && setPending(false),
        (err) => {
          if (!alive.current) return;
          setPending(false);
          flashError();
          if (onError) onError(err);
          else console.error(err);
        },
      );
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      data-state={showError ? "error" : undefined}
      data-control={controlId}
      className={cn(buttonClass({ variant: showError ? "danger" : variant, size }), className)}
      onClick={handleClick}
      {...props}
    >
      {busy ? <Icon name="loader-circle" className="animate-spin" /> : showError ? <Icon name="circle-alert" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
