import type { SVGProps } from "react";
import { cn } from "./cn";
import { icons, type IconName } from "./icons";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  name: IconName;
  /** md = 16px (default), sm = 14px. Sizes and stroke come from the design tokens. */
  size?: "md" | "sm";
};

/** A Lucide icon at the shared size and stroke. Decorative unless given an aria-label. */
export function Icon({ name, size = "md", className, style, ...props }: IconProps) {
  const Svg = icons[name];
  return (
    <Svg
      aria-hidden={props["aria-label"] ? undefined : true}
      className={cn("shrink-0", size === "sm" ? "size-icon-sm" : "size-icon", className)}
      style={{ strokeWidth: "var(--icon-stroke)", ...style }}
      {...props}
    />
  );
}
