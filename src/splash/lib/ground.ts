/**
 * The theme's desktop colour, for splashes to sit on seamlessly.
 *
 * Splashes are designed on a dark ground. On a light theme the `Splash` wrapper inverts the finished picture
 * (invert + hue-rotate keeps the hues, turns glows into ink), so inside it the ground is the *inverse* of the
 * desktop colour: after the inversion it equals the desktop exactly.
 */

export type GroundRgb = [number, number, number];

let invertMode = false;
/** Set by the `Splash` wrapper just before its splash renders: true while the picture will be inverted. */
export function setInvertMode(on: boolean) {
  invertMode = on;
}

/** `--color-background` as numbers (a dark default when there is no document / theme). */
export function readDesktop(): GroundRgb {
  if (typeof document === "undefined" || !document.body) return [8, 12, 16];
  const probe = document.createElement("span");
  probe.style.color = "var(--color-background)";
  document.body.appendChild(probe);
  const m = getComputedStyle(probe).color.match(/[\d.]+/g);
  probe.remove();
  return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : [8, 12, 16];
}

export function isLight(rgb: GroundRgb) {
  return rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140;
}

/** The ground colour a splash should paint where it has no content, as "r, g, b" strings: [deep, shadow]. */
export function groundStrings(): [string, string] {
  const d = readDesktop();
  const base: GroundRgb = invertMode ? [255 - d[0], 255 - d[1], 255 - d[2]] : d;
  const dark = base[0] * 0.299 + base[1] * 0.587 + base[2] * 0.114 < 128;
  const k = dark ? 7 : -7; // the "shadow" ground differs a touch from "deep" (lighter on dark grounds)
  const c = (v: number) => Math.round(Math.max(0, Math.min(255, v)));
  return [`${c(base[0])}, ${c(base[1])}, ${c(base[2])}`, `${c(base[0] + k)}, ${c(base[1] + k)}, ${c(base[2] + k)}`];
}
