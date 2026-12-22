"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { buildCubeMoireBands, type CubeMoireBand } from "./lib/cube-moire-texture";
import { fsin, fcos } from "./lib/lappet-field";
import { clamp } from "./lib/math";

/**
 * Strata: a topographic relief of the lappet bands, seen from far away. Two scales of bands are layered (broad
 * landforms plus a finer crinkle, tiled to fill the screen), sampled on a fine grid, drawn as stepped terraces with
 * a contour line at every level (every fourth one heavier).
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const GRID_DIV = 82; // grid cells across the screen's short side (higher = finer)
const LEVELS = 22; // terraces
const BOLD_EVERY = 4; // every Nth contour is heavier
const FINE_TILES = 2; // the fine band set is the broad one shrunk by this and tiled FINE_TILES × FINE_TILES
const FINE_WEIGHT = 0.7;
const RIPPLE = 1.5; // terraces' worth of fine ripple on top
const SPEED = 0.2;

function parseRgb(input: string): [number, number, number] {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return [r, g, b];
}

// A band reaches where shelf² = local²·0.5184 + cross²·1.3924 is under this (past it, its gate is < 0.4%).
const S2MAX = 6.2;
const EXP_N = 2048;
const EXP = new Float32Array(EXP_N);
for (let i = 0; i < EXP_N; i += 1) EXP[i] = Math.exp(-((i / (EXP_N - 1)) * S2MAX) * 0.92);
const EXP_K = (EXP_N - 1) / S2MAX;

/** Adds every band's contribution to `field` (a grid of cells `step` px apart, origin half a cell before 0,0): each band only paints the cells it reaches. */
function splatBands(bands: CubeMoireBand[], field: Float32Array, cols: number, rows: number, step: number, t: number) {
  field.fill(0);
  const invStep = 1 / step;
  for (let i = 0; i < bands.length; i += 1) {
    const band = bands[i];
    const crossDenom = Math.max(1, band.radius * band.stretch);
    const cx = band.baseX + fsin(t * 0.08 + band.phase) * band.radius * 0.14;
    const cy = band.baseY + fcos(t * 0.06 + band.phase * 0.83) * band.radius * 0.1;
    const cosS = Math.cos(band.skew);
    const sinS = Math.sin(band.skew);
    const invR = 1 / band.radius;
    const invC = 1 / crossDenom;
    // bounding box of the band's reach (a rotated ellipse-ish rectangle)
    const hx = 3.46 * band.radius * Math.abs(cosS) + 2.11 * crossDenom * Math.abs(sinS);
    const hy = 3.46 * band.radius * Math.abs(sinS) + 2.11 * crossDenom * Math.abs(cosS);
    const c0 = Math.max(0, Math.floor((cx - hx) * invStep + 0.5));
    const c1 = Math.min(cols - 1, Math.ceil((cx + hx) * invStep + 0.5));
    const r0 = Math.max(0, Math.floor((cy - hy) * invStep + 0.5));
    const r1 = Math.min(rows - 1, Math.ceil((cy + hy) * invStep + 0.5));
    const ph = band.phase;
    const boost = band.boost;
    const tRidge = t * 0.22 + ph * 0.9;
    const tCut = -t * 0.18 - ph * 0.35;
    const tTerr = t * 0.12 + ph;
    const tBand = -t * 0.16 + ph * 0.6;
    for (let r = r0; r <= r1; r += 1) {
      const dy = (r - 0.5) * step - cy;
      const rowOff = r * cols;
      for (let c = c0; c <= c1; c += 1) {
        const dx = (c - 0.5) * step - cx;
        const local = (dx * cosS - dy * sinS) * invR;
        const cross = (dx * sinS + dy * cosS) * invC;
        const shelf2 = local * local * 0.5184 + cross * cross * 1.3924;
        if (shelf2 > S2MAX) continue;
        const ridge = fsin(local * 3.2 + tRidge);
        const cut = fcos(cross * 2.1 + tCut);
        const terraces = 0.5 + 0.5 * fsin((local + cross * 0.5) * Math.PI * 1.8 + tTerr);
        const banding = 0.5 + 0.5 * fcos((local - cross) * Math.PI * 1.25 + tBand);
        field[rowOff + c] += (terraces * 0.54 + banding * 0.34 + Math.abs(ridge * cut) * 0.12) * EXP[(shelf2 * EXP_K) | 0] * boost;
      }
    }
  }
}

export function StrataSplash({ color = "#5dd6ff" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const deep = parseRgb(palette.deep);
    const hi = parseRgb(palette.highlight);
    const tones = [palette.primary, palette.secondary, palette.tertiary, palette.accent].map(parseRgb);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let bands: CubeMoireBand[] = [];
    let step = 10;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);
    let off: HTMLCanvasElement | null = null;
    let offCtx: CanvasRenderingContext2D | null = null;
    let image: ImageData | null = null;
    const BINS = 512;
    const hist = new Float32Array(BINS);
    const cdf = new Float32Array(BINS);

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

      // broad landforms + a finer set (the same bands, smaller, tiled over the whole screen)
      bands = buildCubeMoireBands(w, h);
      const tw = w / FINE_TILES;
      const th = h / FINE_TILES;
      for (let ty = 0; ty < FINE_TILES; ty += 1) {
        for (let tx = 0; tx < FINE_TILES; tx += 1) {
          for (const b of buildCubeMoireBands(tw, th)) {
            bands.push({ ...b, baseX: b.baseX + tx * tw, baseY: b.baseY + ty * th, boost: b.boost * FINE_WEIGHT, phase: b.phase + (ty * FINE_TILES + tx) * 1.7 });
          }
        }
      }
      step = Math.max(5, Math.min(w, h) / GRID_DIV);
      cols = Math.ceil(w / step) + 2;
      rows = Math.ceil(h / step) + 2;
      field = new Float32Array(cols * rows);
      off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      offCtx = off.getContext("2d");
      image = offCtx ? offCtx.createImageData(cols, rows) : null;
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !image || !offCtx || !off) return;
        const t = nowMs * 0.001 * SPEED;
        splatBands(bands, field, cols, rows, step, t);

        let mn = Infinity;
        let mx = -Infinity;
        for (let r = 0; r < rows; r += 1) {
          const y = (r - 0.5) * step;
          const sweepY = 0.05 * fcos(y * 0.0024 - t);
          for (let c = 0; c < cols; c += 1) {
            const x = (c - 0.5) * step;
            const i = r * cols + c;
            const v = field[i] + 0.06 * fsin(x * 0.0021 + t * 1.2) + sweepY;
            field[i] = v;
            if (v < mn) mn = v;
            if (v > mx) mx = v;
          }
        }
        // Equalise: map each value to its rank (the field's own histogram), so every terrace covers about the same
        // area. The raw field is very lopsided (a few huge peaks, lots of low ground); any min/max or mean/spread
        // stretch leaves one level taking over most of the screen. The ranks move smoothly as the field does.
        const n = cols * rows;
        const span = Math.max(1e-6, mx - mn);
        hist.fill(0);
        for (let i = 0; i < n; i += 1) hist[Math.min(BINS - 1, ((field[i] - mn) / span * BINS) | 0)] += 1;
        let acc = 0;
        for (let b = 0; b < BINS; b += 1) {
          acc += hist[b];
          cdf[b] = acc / n;
        }
        for (let i = 0; i < n; i += 1) {
          const u = (field[i] - mn) / span * BINS;
          const b = Math.min(BINS - 1, u | 0);
          const lowEdge = b === 0 ? 0 : cdf[b - 1];
          field[i] = lowEdge + (cdf[b] - lowEdge) * (u - b);
        }
        // a fine ripple on top, in rank units (about one terrace), so even the flat plateaus get contour lines
        for (let r = 0; r < rows; r += 1) {
          const y = (r - 0.5) * step;
          for (let c = 0; c < cols; c += 1) {
            const x = (c - 0.5) * step;
            const ripple = 0.65 * fsin(x * 0.051 + y * 0.029 + t * 1.6) * fcos(y * 0.057 - x * 0.021 - t * 1.3) + 0.35 * fsin((x - y) * 0.083 + t * 2.1);
            field[r * cols + c] = clamp(field[r * cols + c] + (RIPPLE / LEVELS) * ripple, 0, 0.9999);
          }
        }

        // ---- terraces: each level one flat tone with a lit-from-above ramp across it ----
        const d = image.data;
        for (let i = 0; i < cols * rows; i += 1) {
          const v = field[i];
          const k = Math.floor(v * LEVELS);
          const within = v * LEVELS - k;
          const tone = tones[k % tones.length];
          const lum = 0.1 + 0.78 * (k / LEVELS);
          const shade = (0.72 + 0.28 * within) * lum;
          const o = i * 4;
          d[o] = deep[0] + (tone[0] - deep[0]) * shade;
          d[o + 1] = deep[1] + (tone[1] - deep[1]) * shade;
          d[o + 2] = deep[2] + (tone[2] - deep[2]) * shade;
          d[o + 3] = 255;
        }
        offCtx.putImageData(image, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(off, -step * 0.5 - step * 0.5, -step * 0.5 - step * 0.5, cols * step, rows * step);

        // ---- contour lines: marching squares, one line per level, every BOLD_EVERY-th heavier ----
        const thin = new Path2D();
        const bold = new Path2D();
        for (let r = 0; r < rows - 1; r += 1) {
          const y0 = (r - 0.5) * step;
          for (let c = 0; c < cols - 1; c += 1) {
            const a = field[r * cols + c];
            const b = field[r * cols + c + 1];
            const e = field[(r + 1) * cols + c];
            const dd = field[(r + 1) * cols + c + 1];
            const cmin = Math.min(a, b, e, dd);
            const cmax = Math.max(a, b, e, dd);
            const kFrom = Math.floor(cmin * LEVELS) + 1;
            const kTo = Math.floor(cmax * LEVELS);
            if (kTo < kFrom) continue;
            const x0 = (c - 0.5) * step;
            for (let k = kFrom; k <= kTo; k += 1) {
              const T = k / LEVELS;
              const idx = (a > T ? 8 : 0) | (b > T ? 4 : 0) | (dd > T ? 2 : 0) | (e > T ? 1 : 0);
              if (idx === 0 || idx === 15) continue;
              const path = k % BOLD_EVERY === 0 ? bold : thin;
              const topX = x0 + (step * (T - a)) / (b - a);
              const botX = x0 + (step * (T - e)) / (dd - e);
              const leftY = y0 + (step * (T - a)) / (e - a);
              const rightY = y0 + (step * (T - b)) / (dd - b);
              const y1 = y0 + step;
              const x1 = x0 + step;
              const seg = (ax: number, ay: number, bx: number, by: number) => {
                path.moveTo(ax, ay);
                path.lineTo(bx, by);
              };
              switch (idx) {
                case 1: case 14: seg(x0, leftY, botX, y1); break;
                case 2: case 13: seg(botX, y1, x1, rightY); break;
                case 3: case 12: seg(x0, leftY, x1, rightY); break;
                case 4: case 11: seg(topX, y0, x1, rightY); break;
                case 5: seg(x0, leftY, topX, y0); seg(botX, y1, x1, rightY); break;
                case 6: case 9: seg(topX, y0, botX, y1); break;
                case 7: case 8: seg(x0, leftY, topX, y0); break;
                case 10: seg(topX, y0, x1, rightY); seg(x0, leftY, botX, y1); break;
              }
            }
          }
        }
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.strokeStyle = `rgba(${hi[0] | 0},${hi[1] | 0},${hi[2] | 0},0.22)`;
        ctx.lineWidth = 0.9;
        ctx.stroke(thin);
        ctx.strokeStyle = `rgba(${hi[0] | 0},${hi[1] | 0},${hi[2] | 0},0.5)`;
        ctx.lineWidth = 1.6;
        ctx.stroke(bold);
        ctx.globalCompositeOperation = "source-over";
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
