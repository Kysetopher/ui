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

/**
 * The theme's desktop colour (`--color-background`) as numbers, and whether it is a light theme. Splashes use it as
 * their ground, so they sit seamlessly on the desktop in every theme. On light grounds `tone()` darkens a palette
 * colour so it still reads, and splashes should blend normally instead of adding light.
 */
export function readGround(): { rgb: Rgb; light: boolean; tone: (c: Rgb, out: Rgb) => Rgb } {
  let rgb: Rgb = [8, 12, 16];
  if (typeof document !== "undefined") {
    const probe = document.createElement("span");
    probe.style.color = "var(--color-background)";
    document.body.appendChild(probe);
    const m = getComputedStyle(probe).color.match(/[\d.]+/g);
    probe.remove();
    if (m && m.length >= 3) rgb = [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  const light = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140;
  const tone = (c: Rgb, out: Rgb) => {
    const k = light ? 0.62 : 1;
    out[0] = c[0] * k;
    out[1] = c[1] * k;
    out[2] = c[2] * k;
    return out;
  };
  return { rgb, light, tone };
}
