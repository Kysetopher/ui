import type { SplashPalette } from "./color";

export type Rgb = [number, number, number];

/** "r, g, b" (the splash palette's strings) → numbers. */
export function parseRgb(input: string): Rgb {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return [r, g, b];
}

/** The palette's colours in a ring, for picking a colour from a continuous position. */
export function makeRing(palette: SplashPalette): Rgb[] {
  return [palette.primary, palette.secondary, palette.tertiary, palette.accent, palette.quaternary].map(parseRgb);
}

/** The colour at `pos` on the ring (wraps; neighbouring colours blend smoothly). */
export function ringColor(ring: Rgb[], pos: number, out: Rgb) {
  const n = ring.length;
  const f = ((pos % n) + n) % n;
  const i = Math.floor(f);
  const a = ring[i];
  const b = ring[(i + 1) % n];
  const m = f - i;
  const e = m * m * (3 - 2 * m);
  out[0] = a[0] + (b[0] - a[0]) * e;
  out[1] = a[1] + (b[1] - a[1]) * e;
  out[2] = a[2] + (b[2] - a[2]) * e;
}

import { isLight, readDesktop } from "./ground";

/**
 * The theme's desktop colour (`--color-background`) as numbers, and whether it is a light theme. For splashes that
 * theme themselves (they are not inverted by the `Splash` wrapper): ground is the desktop colour, and on light
 * grounds `tone()` darkens a palette colour so it still reads (splashes should blend normally, not add light).
 */
export function readGround(): { rgb: Rgb; light: boolean; tone: (c: Rgb, out: Rgb) => Rgb } {
  const rgb = readDesktop();
  const light = isLight(rgb);
  const tone = (c: Rgb, out: Rgb) => {
    const k = light ? 0.62 : 1;
    out[0] = c[0] * k;
    out[1] = c[1] * k;
    out[2] = c[2] * k;
    return out;
  };
  return { rgb, light, tone };
}
