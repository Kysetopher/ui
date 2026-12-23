export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function rgba(rgb: string, alpha: number) {
  return `rgba(${rgb}, ${clamp(alpha, 0, 1)})`;
}

export function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * atan2 without the trig call (a minimax polynomial, error ~1e-5 rad). For per-point / per-pixel angles, where
 * `Math.atan2` dominates a frame. Same range as Math.atan2: (-π, π].
 */
export function fastAtan2(y: number, x: number): number {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const mx = ax > ay ? ax : ay;
  if (mx === 0) return 0;
  const mn = ax > ay ? ay : ax;
  const a = mn / mx;
  const s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
  if (ay > ax) r = Math.PI / 2 - r;
  if (x < 0) r = Math.PI - r;
  return y < 0 ? -r : r;
}

export function stableIndexFromNumber(value: number, mod: number) {
  if (mod <= 0) return 0;
  const hash = ((Math.floor(value * 1000) * 2654435761) >>> 0) >>> 0;
  return hash % mod;
}
