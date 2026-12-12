import { Icon as Iconify, type IconProps as IconifyProps } from "@iconify/react";
import { cn } from "../../lib/cn";
import "../../lib/icons";
import type { AnimatedIconName, IconName } from "../../lib/icons";

export type IconProps = Omit<IconifyProps, "icon" | "width" | "height"> & {
  name: IconName;
  /** md = 16px (default), sm = 14px. Sizes and stroke come from the design tokens. */
  size?: "md" | "sm";
};

/** A Lucide icon (via Iconify) at the shared size and stroke. Decorative unless given an aria-label. */
export function Icon({ name, size = "md", className, style, ...props }: IconProps) {
  return (
    <Iconify
      icon={`lucide:${name}`}
      aria-hidden={props["aria-label"] ? undefined : true}
      className={cn("shrink-0 [&_*]:[stroke-width:var(--icon-stroke)]", size === "sm" ? "size-icon-sm" : "size-icon", className)}
      style={style}
      {...props}
    />
  );
}

export type AnimatedIconProps = Omit<IconifyProps, "icon" | "width" | "height"> & {
  name: AnimatedIconName;
  size?: "md" | "sm";
};

/** An icon in motion (an Iconify animated set, e.g. svg-spinners), at the shared size and stroke: for something that is
 * happening now, like an agent working on a task. */
export function AnimatedIcon({ name, size = "md", className, style, ...props }: AnimatedIconProps) {
  return (
    <Iconify
      icon={name}
      aria-hidden={props["aria-label"] ? undefined : true}
      className={cn("shrink-0 [&_*]:[stroke-width:var(--icon-stroke)]",
        size === "sm" ? "size-icon-sm" : "size-icon", className)}
      style={style}
      {...props}
    />
  );
}
