// The button look, for things that aren't a <button> (a router link, a label). Plain module: safe on a server.
import { cn } from "../../lib/cn";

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
