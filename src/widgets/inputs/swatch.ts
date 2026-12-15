// A colour swatch's style. Plain module: safe on a server.
import type { CSSProperties } from "react";

/** A swatch for a colour: softened fill with a firmer ring, so it previews how the colour looks washed over a dark surface. */
export function swatchStyle(color: string): CSSProperties {
  return { backgroundColor: `color-mix(in srgb, ${color} 35%, transparent)`, ["--tw-ring-color" as string]: `color-mix(in srgb, ${color} 67%, transparent)` };
}
