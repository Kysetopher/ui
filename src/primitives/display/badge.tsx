"use client";

import { forwardRef, type CSSProperties, type HTMLAttributes, type MouseEvent, type ReactNode, type Ref } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./icon";
import { Tooltip } from "../overlay/tooltip";
import type { IconName } from "../../lib/icons";

// The one small label of the library: status labels, tags, category chips, filter toggles, citation pills, removable
// entries in a tag input. Everything pill-shaped is a Badge, so they all change together (corners come from the
// theme's radius, like every control).

const TONES = {
  neutral: "bg-secondary text-muted-foreground",
  // status tones carry meaning only (good / warn / bad / info)
  good: "bg-good/10 text-good",
  warn: "bg-warn/10 text-warn",
  bad: "bg-bad/10 text-bad",
  info: "bg-info/10 text-info",
} as const;

const SIZES = {
  /** Inline labels (default). */
  sm: { box: "h-5 gap-1 px-1.5 text-xs", square: "size-5" },
  /** Chips you click or read on their own: filters, suggestions, citations. */
  md: { box: "h-6 gap-1.5 px-2 text-xs", square: "size-6" },
} as const;

export type BadgeTone = keyof typeof TONES;
export type BadgeSize = keyof typeof SIZES;

export type BadgeProps = Omit<HTMLAttributes<HTMLElement>, "color" | "onClick"> & {
  children: ReactNode;
  tone?: BadgeTone;
  /** Any CSS colour ("#e06c75", "var(--color-info)"): tints the fill and text. Wins over `tone`. For categories. */
  color?: string;
  icon?: IconName;
  /** Something else before the label: a favicon, a colour dot. */
  media?: ReactNode;
  size?: BadgeSize;
  /** soft: tinted fill (default) · outline: a border, no fill · text: no fill or border. */
  variant?: "soft" | "outline" | "text";
  /** A toggle chip (a filter): shown on or off, announced as pressed. Implies a button. */
  selected?: boolean;
  /** Only the icon or media; the label becomes the accessible name. */
  iconOnly?: boolean;
  /** Shown in a tooltip on hover/focus. */
  description?: ReactNode;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  /** A button even without onClick (the trigger of a hover card or popover, which adds its own handlers). */
  interactive?: boolean;
  /** Makes it a link (opens in a new tab). */
  href?: string;
  /** Makes it removable: adds an ✕ button that calls this (not with onClick/href: a button can't hold a button). */
  onRemove?: () => void;
  removeLabel?: string;
};

const interactive =
  "cursor-pointer outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring active:bg-pressed active:transition-none";

/** A small label. Neutral by default; the coloured tones are for status, `color` for categories. */
export const Badge = forwardRef<HTMLElement, BadgeProps>(function Badge(
  { children, tone = "neutral", color, icon, media, size = "sm", variant = "soft", selected, iconOnly, description, onClick, interactive: asButton, href, onRemove, removeLabel = "Remove", className, style, ...rest },
  ref,
) {
  const toggle = selected !== undefined;
  const clickable = !!(onClick || href || toggle || asButton);
  const tint: CSSProperties | undefined = color
    ? {
        color,
        backgroundColor: variant === "soft" ? `color-mix(in srgb, ${color} 15%, transparent)` : undefined,
        borderColor: variant === "outline" ? `color-mix(in srgb, ${color} 40%, transparent)` : undefined,
      }
    : undefined;
  const className_ = cn(
    "inline-flex shrink-0 items-center whitespace-nowrap rounded-md font-medium leading-none",
    iconOnly ? cn("justify-center", SIZES[size].square) : SIZES[size].box,
    onRemove && !iconOnly && "pr-0",
    variant === "outline" && "border border-border",
    variant === "text" && "bg-transparent px-0",
    !color && variant === "soft" && !toggle && TONES[tone],
    !color && variant !== "soft" && "text-muted-foreground",
    toggle && (selected ? "border border-primary bg-primary/10 text-foreground" : "border border-border text-muted-foreground"),
    clickable && interactive,
    className,
  );
  const content = (
    <>
      {icon && <Icon name={icon} size="sm" />}
      {media}
      {iconOnly ? <span className="sr-only">{children}</span> : children}
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={removeLabel}
          className={cn("flex items-center justify-center transition-colors hover:bg-accent hover:text-foreground active:bg-pressed active:transition-none", SIZES[size].square)}
        >
          <Icon name="x" size="sm" />
        </button>
      )}
    </>
  );
  const shared = { ...rest, className: className_, style: { ...tint, ...style } };
  const body = href ? (
    <a ref={ref as Ref<HTMLAnchorElement>} href={href} target="_blank" rel="noreferrer" onClick={onClick} {...shared}>
      {content}
    </a>
  ) : clickable ? (
    <button ref={ref as Ref<HTMLButtonElement>} type="button" onClick={onClick} aria-pressed={toggle ? selected : undefined} {...shared}>
      {content}
    </button>
  ) : (
    <span ref={ref as Ref<HTMLSpanElement>} {...shared}>
      {content}
    </span>
  );
  return description ? <Tooltip content={description}>{body}</Tooltip> : body;
});
