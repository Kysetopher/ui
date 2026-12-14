import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "../display/icon";
import type { IconName } from "../../lib/icons";

const VARIANTS = {
  /** Filled grey: the normal button. */
  default: "bg-secondary text-foreground hover:bg-accent active:bg-pressed active:transition-none",
  /** Near-white fill: the one main action on a screen. */
  primary: "bg-primary text-primary-foreground hover:opacity-90 active:opacity-80 active:transition-none",
  /** No fill: toolbars and inline controls. */
  ghost: "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none",
  /** Irreversible actions. */
  danger: "bg-destructive text-destructive-foreground hover:opacity-90 active:opacity-80 active:transition-none",
} as const;

const SIZES = {
  md: "h-7 gap-2 px-3 pointer-coarse:h-10 pointer-coarse:px-4",
  /** Square, icon only (give it an aria-label). */
  icon: "size-7 pointer-coarse:size-10",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

/** The button classes, for things that aren't <button> (e.g. a router link). */
export const buttonClass = ({ variant = "default", size = "md" }: { variant?: ButtonVariant; size?: ButtonSize } = {}) =>
  cn(
    "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
  );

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
};

/**
 * If `onClick` returns a promise the button shows a spinner and ignores clicks until it settles; if it
 * rejects, the button flashes the error icon and turns destructive for `errorMs`, then goes back to normal.
 */
export function Button({ variant, size, icon, loading, error, errorMs = 1500, onError, disabled, className, children, onClick, ...props }: ButtonProps) {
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
      className={cn(buttonClass({ variant: showError ? "danger" : variant, size }), className)}
      onClick={handleClick}
      {...props}
    >
      {busy ? <Icon name="loader-circle" className="animate-spin" /> : showError ? <Icon name="circle-alert" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
