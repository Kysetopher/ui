"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { fcos, fsin } from "./lib/lappet-field";

/**
 * Mercury: the screen is one sheet of liquid metal. A height field of crossing swells (bent by a slow warp) and a few
 * travelling ripple rings is lit and reflected per pixel: the surface normal picks a colour from the palette out of
 * a streaky "sky" it mirrors, with a hard highlight and a bright rim where the surface tilts. No particles, no
 * contours: just one smooth, flowing surface that keeps changing shape.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const MAX_PIXELS = 100000; // shaded pixels (the result is scaled up smooth)
const SPEED = 0.22; // how fast the surface flows
const SLOPE = 1.05; // how steep the surface looks (more = more reflection streaks)
const SHEEN = 70; // sharpness of the highlight

type Rgb = [number, number, number];

function parseRgb(input: string): Rgb {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return [r, g, b];
}

const SWELLS = 7;
const RINGS = 4;

type Swell = { dx: number; dy: number; k: number; w: number; a: number; ph: number };
type Ring = { cx: number; cy: number; vx: number; vy: number; k: number; w: number; a: number; ph: number };

function buildSwells(): Swell[] {
  const out: Swell[] = [];
  for (let i = 0; i < SWELLS; i += 1) {
    const ang = i * 2.399 + 0.4; // golden angle: directions spread evenly
    const k = 3.2 + ((i * 5) % 7) * 1.55;
    out.push({ dx: fcos(ang), dy: fsin(ang), k, w: (0.55 + (i % 3) * 0.3) * (i % 2 ? 1 : -1), a: 1.6 / k, ph: i * 1.7 });
  }
  return out;
}

function buildRings(): Ring[] {
  const out: Ring[] = [];
  for (let i = 0; i < RINGS; i += 1) {
    out.push({ cx: 0.2 + i * 0.28, cy: 0.3 + ((i * 37) % 10) * 0.05, vx: 0.03 * (i % 2 ? 1 : -1), vy: 0.024 * (i < 2 ? 1 : -1), k: 14 + i * 3, w: 2.2 + i * 0.35, a: 0.11, ph: i * 2.1 });
  }
  return out;
}

export function MercurySplash({ color = "#5dd6ff" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const deep = parseRgb(palette.deep);
    const hiC = parseRgb(palette.highlight);
    const ring = [palette.primary, palette.secondary, palette.tertiary, palette.accent, palette.quaternary, palette.secondary].map(parseRgb);
    const RN = ring.length;
    const swells = buildSwells();
    const rings = buildRings();

    let w = 0;
    let h = 0;
    let dpr = 1;
    let pw = 0;
    let ph = 0;
    let off: HTMLCanvasElement | null = null;
    let offCtx: CanvasRenderingContext2D | null = null;
    let image: ImageData | null = null;
    // per-frame invariants (see onFrame)
    const rgX = new Float64Array(RINGS);
    const rgY = new Float64Array(RINGS);
    const rgPh = new Float64Array(RINGS);
    const swDxk = new Float64Array(SWELLS);
    const swDyk = new Float64Array(SWELLS);
    const swTh = new Float64Array(SWELLS);
    const swAdx = new Float64Array(SWELLS);
    const swAdy = new Float64Array(SWELLS);
    let colWy = new Float64Array(0);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nw = Math.max(1, Math.floor(rect.width));
      const nh = Math.max(1, Math.floor(rect.height));
      const nd = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      if (nw === w && nh === h && nd === dpr) return;
      w = nw;
      h = nh;
      dpr = nd;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (w * h)));
      pw = Math.max(2, Math.round(w * scale));
      ph = Math.max(2, Math.round(h * scale));
      colWy = new Float64Array(pw);
      off = document.createElement("canvas");
      off.width = pw;
      off.height = ph;
      offCtx = off.getContext("2d");
      image = offCtx ? offCtx.createImageData(pw, ph) : null;
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !image || !offCtx || !off) return;
        const t = nowMs * 0.001 * SPEED;
        const unit = 1 / Math.min(pw, ph); // pixel → short-side units
        const d = image.data;

        // Everything that depends only on time or on a row / column is worked out once per frame, not per pixel.
        const aspect = pw / ph;
        for (let i = 0; i < RINGS; i += 1) {
          const r = rings[i];
          // ring centres drift (and wrap)
          const cx = ((r.cx + r.vx * t * 5) % 1.8 + 1.8) % 1.8 - 0.1;
          const cy = ((r.cy + r.vy * t * 5) % 1.2 + 1.2) % 1.2 - 0.1;
          rgX[i] = cx * (aspect > 1 ? aspect * 0.55 : 1);
          rgY[i] = cy;
          rgPh[i] = -t * r.w * 5 + r.ph;
        }
        for (let i = 0; i < SWELLS; i += 1) {
          const s = swells[i];
          swDxk[i] = s.dx * s.k;
          swDyk[i] = s.dy * s.k;
          swTh[i] = t * s.w * 6 + s.ph;
          swAdx[i] = s.a * s.k * s.dx;
          swAdy[i] = s.a * s.k * s.dy;
        }
        // the warp's wy term depends only on the column
        for (let px = 0; px < pw; px += 1) {
          const x = px * unit;
          colWy[px] = 0.16 * fcos(x * 2.0 - t * 0.8) + 0.07 * fcos(x * 4.7 + t * 1.5);
        }

        for (let py = 0; py < ph; py += 1) {
          const y = py * unit;
          // the warp's wx term depends only on the row
          const rowWx = 0.16 * fsin(y * 2.3 + t * 0.9) + 0.07 * fsin(y * 5.1 - t * 1.7);
          for (let px = 0; px < pw; px += 1) {
            const x = px * unit;
            // slow warp that bends the swells so the surface flows instead of sliding
            const wx = x + rowWx;
            const wy = y + colWy[px];
            let hx = 0;
            let hy = 0;
            for (let i = 0; i < SWELLS; i += 1) {
              const dh = fcos(wx * swDxk[i] + wy * swDyk[i] + swTh[i]);
              hx += swAdx[i] * dh;
              hy += swAdy[i] * dh;
            }
            for (let i = 0; i < RINGS; i += 1) {
              const ddx = x - rgX[i];
              const ddy = y - rgY[i];
              const dist = Math.sqrt(ddx * ddx + ddy * ddy + 0.004); // softened: no sharp point at a ring's centre
              const r = rings[i];
              // (dh · ddx) / dist, with dh = fall · k · cos(...)
              const g = ((r.a / (1 + dist * 5)) * r.k * fcos(dist * r.k + rgPh[i])) / dist;
              hx += g * ddx;
              hy += g * ddy;
            }

            // normal and mirror direction
            let nx = -hx * SLOPE;
            let ny = -hy * SLOPE;
            const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
            nx *= inv;
            ny *= inv;
            const nz = inv;
            const rx = 2 * nz * nx;
            const ry = 2 * nz * ny;

            // the "sky" it mirrors: soft streaky bands, so the metal looks poured
            const band = 0.5 + 0.5 * fsin(ry * 4.3 + rx * 1.7 + 1.3 + t * 0.25);
            const band2 = 0.5 + 0.5 * fsin(ry * 9.5 - rx * 3.1 + t * 0.4);
            const env = band * 0.72 + band2 * 0.28;
            const pos = env * 3.2 + nx * 1.1 + t * 0.22;
            const f = ((pos % RN) + RN) % RN;
            const i0 = Math.floor(f);
            const m = f - i0;
            const e = m * m * (3 - 2 * m);
            const ca = ring[i0];
            const cb = ring[(i0 + 1) % RN];
            const bright = 0.1 + 1.0 * env * env;
            const rim = (1 - nz) * (1 - nz) * 2.4;
            // highlight (light from the top left)
            const hv = nx * -0.33 + ny * -0.42 + nz * 0.84;
            const spec = hv > 0 ? Math.pow(hv, SHEEN) : 0;
            const o = (py * pw + px) * 4;
            for (let c = 0; c < 3; c += 1) {
              const tone = ca[c] + (cb[c] - ca[c]) * e;
              const v = deep[c] + (tone - deep[c]) * Math.min(1.3, bright + rim * 0.5) + (hiC[c] - tone) * 0.1 * rim + hiC[c] * spec * 0.9;
              d[o + c] = v > 255 ? 255 : v;
            }
            d[o + 3] = 255;
          }
        }
        offCtx.putImageData(image, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(off, 0, 0, w, h);
      },
    });

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [palette]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden" />;
}
