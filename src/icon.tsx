import { Icon as Iconify, type IconProps as IconifyProps } from "@iconify/react";
import { cn } from "./cn";
import "./icons";
import type { IconName } from "./icons";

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
      className={cn("shrink-0 [&_g]:[stroke-width:var(--icon-stroke)]", size === "sm" ? "size-icon-sm" : "size-icon", className)}
      style={style}
      {...props}
    />
  );
}
