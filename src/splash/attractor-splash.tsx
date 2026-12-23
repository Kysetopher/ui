"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { fcos, fsin } from "./lib/lappet-field";
import { clamp, fastAtan2, seededRandom } from "./lib/math";
import { makeRing, parseRgb, readGround, ringColor, type Rgb } from "./lib/palette-ring";

/**
 * Attractor: a Clifford strange attractor, x′ = sin(a·y) + c·cos(a·x), y′ = sin(b·x) + d·cos(b·y). Thousands of
 * points are iterated every frame and their positions piled into a density grid that fades slowly, so the orbit
 * shows up as a glowing cloud of silk-thin filaments (the fractal structure of the attractor, built point by point).
 * The four parameters glide between several well-known settings, so the shape keeps melting into new ones. Colour
 * follows the direction the points are travelling; brightness follows how often they land.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const GRID_W = 560; // density grid columns (rows follow the screen's shape)
const POINTS = 1600; // orbits followed at once
const STEPS = 64; // iterations per orbit per frame
const FADE = 0.93; // density kept per frame (lower = shorter trails)
const GAIN = 0.5; // brightness
const MORPH_SECONDS = 17; // time to glide to the next parameter set

/** Brightness 1 - e^(-n·GAIN) as a table over n (1/LUM_SCALE steps; saturates well before the last entry). */
const LUM_SCALE = 256;
const LUM_LAST = 4095;
const LUM = new Float32Array(LUM_LAST + 1);
for (let i = 0; i <= LUM_LAST; i += 1) LUM[i] = 1 - Math.exp(-(i / LUM_SCALE) * GAIN);

// well-known Clifford attractor settings (a, b, c, d)
const SETS: [number, number, number, number][] = [
  [-1.4, 1.6, 1.0, 0.7],
  [1.6, -0.6, -1.2, 1.6],
  [1.7, 1.7, 0.6, 1.2],
  [-1.7, 1.3, -0.1, -1.21],
  [-1.8, -2.0, -0.5, -0.9],
];

export function AttractorSplash({ color = "#5dd6ff" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const ground0 = readGround();
    const deep = ground0.rgb;
    const shadow = ground0.rgb;
    const hi: Rgb = ground0.light ? [0, 0, 0] : parseRgb(palette.highlight);
    const ground = readGround();
    const ring = makeRing(palette).map((c) => ground.tone(c, [0, 0, 0]));
    const tone: Rgb = [0, 0, 0];
    const random = seededRandom(31337);
    const px = new Float32Array(POINTS);
    const py = new Float32Array(POINTS);
    for (let i = 0; i < POINTS; i += 1) {
      px[i] = (random() - 0.5) * 2;
      py[i] = (random() - 0.5) * 2;
    }

    let w = 0;
    let h = 0;
    let dpr = 1;
    let gw = GRID_W;
    let gh = 300;
    let dens = new Float32Array(0);
    let hue = new Float32Array(0);
    let off: HTMLCanvasElement | null = null;
    let offCtx: CanvasRenderingContext2D | null = null;
    let image: ImageData | null = null;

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
      gw = GRID_W;
      gh = Math.max(64, Math.round((GRID_W * h) / w));
      dens = new Float32Array(gw * gh);
      hue = new Float32Array(gw * gh);
      off = document.createElement("canvas");
      off.width = gw;
      off.height = gh;
      offCtx = off.getContext("2d");
      image = offCtx ? offCtx.createImageData(gw, gh) : null;
      // let the density build up before the first frame is shown
      for (let i = 0; i < 45; i += 1) simulate(i / 30);
    };

    let minX = -1.5;
    let maxX = 1.5;
    let minY = -1.5;
    let maxY = 1.5;

    /** Advance the orbits one frame at time t (parameters glide, the view fits the attractor, density fades and refills). */
    const simulate = (t: number) => {
      // glide through the parameter sets (smoothly, one after the next)
      const pos = t / MORPH_SECONDS;
      const i0 = Math.floor(pos);
      const m = pos - i0;
      const e = m * m * (3 - 2 * m);
      const A = SETS[i0 % SETS.length];
      const B = SETS[(i0 + 1) % SETS.length];
      const a = A[0] + (B[0] - A[0]) * e;
      const b = A[1] + (B[1] - A[1]) * e;
      const c = A[2] + (B[2] - A[2]) * e;
      const dd = A[3] + (B[3] - A[3]) * e;

      // fit the view to where the points are (smoothed), so the attractor always fills the screen
      const padX = (maxX - minX) * 0.06;
      const padY = (maxY - minY) * 0.06;
      const sx = gw / (maxX - minX + padX * 2);
      const sy = gh / (maxY - minY + padY * 2);
      const ox = -(minX - padX) * sx;
      const oy = -(minY - padY) * sy;

      for (let i = 0; i < dens.length; i += 1) {
        dens[i] *= FADE;
        hue[i] *= FADE;
      }
      let nMinX = Infinity;
      let nMaxX = -Infinity;
      let nMinY = Infinity;
      let nMaxY = -Infinity;
      for (let p = 0; p < POINTS; p += 1) {
        let x = px[p];
        let y = py[p];
        for (let s = 0; s < STEPS; s += 1) {
          const nx = fsin(a * y) + c * fcos(a * x);
          const ny = fsin(b * x) + dd * fcos(b * y);
          const gx = (nx * sx + ox) | 0;
          const gy = (ny * sy + oy) | 0;
          if (gx >= 0 && gx < gw && gy >= 0 && gy < gh) {
            const gi = gy * gw + gx;
            dens[gi] += 1;
            // direction of travel → colour (smooth along a filament)
            hue[gi] += (fastAtan2(ny - y, nx - x) / (Math.PI * 2) + 0.5) % 1;
          }
          x = nx;
          y = ny;
        }
        px[p] = x;
        py[p] = y;
        if (x < nMinX) nMinX = x;
        if (x > nMaxX) nMaxX = x;
        if (y < nMinY) nMinY = y;
        if (y > nMaxY) nMaxY = y;
      }
      const k = 0.06;
      minX += (nMinX - minX) * k;
      maxX += (nMaxX - maxX) * k;
      minY += (nMinY - minY) * k;
      maxY += (nMaxY - maxY) * k;
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !image || !offCtx || !off) return;
        const t = nowMs * 0.001;
        simulate(t);

        const d = image.data;
        for (let i = 0; i < dens.length; i += 1) {
          const n = dens[i];
          const o = i * 4;
          if (n < 0.02) {
            d[o] = shadow[0];
            d[o + 1] = shadow[1];
            d[o + 2] = shadow[2];
            d[o + 3] = 255;
            continue;
          }
          const lum = LUM[n * LUM_SCALE < LUM_LAST ? (n * LUM_SCALE) | 0 : LUM_LAST];
          ringColor(ring, (hue[i] / n) * 5 + t * 0.05, tone);
          const core = lum * lum;
          const r = shadow[0] + (deep[0] - shadow[0]) * 0.6 + (tone[0] - deep[0]) * lum * 1.15 + hi[0] * core * 0.5;
          const g = shadow[1] + (deep[1] - shadow[1]) * 0.6 + (tone[1] - deep[1]) * lum * 1.15 + hi[1] * core * 0.5;
          const bl = shadow[2] + (deep[2] - shadow[2]) * 0.6 + (tone[2] - deep[2]) * lum * 1.15 + hi[2] * core * 0.5;
          d[o] = clamp(r, 0, 255);
          d[o + 1] = clamp(g, 0, 255);
          d[o + 2] = clamp(bl, 0, 255);
          d[o + 3] = 255;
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
