import type { ComponentProps } from "react";
import { cn } from "./cn";
import { Icon } from "./icon";
import type { IconName } from "./icons";

const VARIANTS = {
  /** Filled grey: the normal button. */
  default: "bg-secondary text-foreground hover:bg-accent",
  /** Near-white fill: the one main action on a screen. */
  primary: "bg-primary text-primary-foreground hover:opacity-90",
  /** No fill: toolbars and inline controls. */
  ghost: "text-muted-foreground hover:bg-accent hover:text-foreground",
  /** Irreversible actions. */
  danger: "bg-destructive text-destructive-foreground hover:opacity-90",
} as const;

const SIZES = {
  md: "h-7 gap-2 px-3",
  /** Square, icon only (give it an aria-label). */
  icon: "size-7",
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
  /** Awaiting a request: shows a spinner instead of the icon and disables the button. */
  loading?: boolean;
};

export function Button({ variant, size, icon, loading, disabled, className, children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClass({ variant, size }), className)}
      {...props}
    >
      {loading ? <Icon name="loader-circle" className="animate-spin" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
