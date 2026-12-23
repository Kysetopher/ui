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
