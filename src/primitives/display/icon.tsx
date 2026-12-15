"use client";

import { addCollection, Icon as Iconify, type IconProps as IconifyProps } from "@iconify/react";
import { cn } from "../../lib/cn";
import { iconSets, type AnimatedIconName, type IconName } from "../../lib/icons";

// the bundled icons, registered once wherever the Icon component loads (browser, and Next.js's render of client code)
for (const set of iconSets) addCollection(set);

export type IconProps = Omit<IconifyProps, "icon" | "width" | "height"> & {
  name: IconName;
  /** md = 16px (default), sm = 14px. Sizes and stroke come from the design tokens. */
  size?: "md" | "sm";
};

/** A Lucide icon (via Iconify) at the shared size and stroke. Decorative unless given an aria-label. */
export function Icon({ name, size = "md", className, style, ...props }: IconProps) {
  return (
    <Iconify
      // the icons are bundled, so draw them on the first render (also on a server: no blank space until hydration)
      ssr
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
      ssr
      icon={name}
      aria-hidden={props["aria-label"] ? undefined : true}
      className={cn("shrink-0 [&_*]:[stroke-width:var(--icon-stroke)]",
        size === "sm" ? "size-icon-sm" : "size-icon", className)}
      style={style}
      {...props}
    />
  );
}
