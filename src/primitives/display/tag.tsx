import type { CSSProperties, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Tooltip } from "../overlay/tooltip";

export type TagProps = {
  label: ReactNode;
  /** Any CSS colour: "#e06c75", "oklch(...)", "var(--color-info)". Tints the fill, border and text. Omit for neutral grey. */
  color?: string;
  /** Before the label: an `<Icon>` (any icon set). */
  icon?: ReactNode;
  /** Shown in a hover card; also the accessible description. */
  description?: ReactNode;
  /** Smaller. */
  compact?: boolean;
  /** Only the icon (the label becomes the accessible name). */
  iconOnly?: boolean;
  /** No fill or border, just coloured text. */
  borderless?: boolean;
  onClick?: () => void;
  className?: string;
};

/** A small coloured label (status, category, evidence level). Pass any colour; the tint is derived from it. */
export function Tag({ label, color, icon, description, compact, iconOnly, borderless, onClick, className }: TagProps) {
  const small = compact || iconOnly;
  const style = color
    ? ({
        color,
        borderColor: borderless ? "transparent" : `color-mix(in srgb, ${color} 35%, transparent)`,
        backgroundColor: borderless ? "transparent" : `color-mix(in srgb, ${color} 15%, transparent)`,
      } as CSSProperties)
    : undefined;
  const Root = onClick ? "button" : "span";
  const body = (
    <Root
      {...(onClick ? { type: "button" as const, onClick } : {})}
      aria-label={iconOnly ? (typeof label === "string" ? label : undefined) : undefined}
      style={style}
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border font-medium leading-none",
        !color && "border-border bg-secondary text-muted-foreground",
        iconOnly ? (compact ? "size-5 justify-center text-[10px]" : "size-6 justify-center text-[11px]") : small ? "h-5 gap-1 px-2 text-[10px]" : "h-6 gap-1.5 px-2.5 text-[11px]",
        onClick && "cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        className,
      )}
    >
      {icon}
      {!iconOnly && label}
    </Root>
  );
  return description ? (
    <Tooltip
      content={
        <span className="block space-y-1">
          <span className="block font-semibold" style={color ? { color } : undefined}>
            {label}
          </span>
          <span className="block text-muted-foreground">{description}</span>
        </span>
      }
    >
      {body}
    </Tooltip>
  ) : (
    body
  );
}
