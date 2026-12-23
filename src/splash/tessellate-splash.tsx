"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp } from "./lib/math";

/**
 * Tessellate: the faceted moire texture of the portfolio's talking-agent mask, over the whole screen, with every
 * shape at once. Everything is a union of triangles of one triangle lattice: a hexagon is 6, a trapezoid 3, a
 * rhombus 2, a triangle 1. Each hexagon of the lattice keeps a layout (whole, two trapezoids, three rhombi, six
 * triangles, or mixes); where the structure field says so it splits, its pieces merge again, or it becomes a
 * plain hexagon. Every piece is one flat colour from the same moire field.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const HEX_FRACTION = 0.075; // hexagon radius as a fraction of the screen's short side
const TRANSITION_S = 1.3; // how long a split / merge takes
const HOLD_S = 2.2; // a hexagon keeps a layout at least this long
const FIELD_SPEED = 0.16; // how fast the moire and the structure fields move
const COVERAGE = 0.8; // how much of the surface is lit (the rest is gaps)
const K1 = 9; // moire wave numbers (per short side)
const K2 = 7;

type Rgb = [number, number, number];
type Hex = { x: number; y: number; id: number; layout: number; prev: number; t0: number; n: number };

const SQRT3 = Math.sqrt(3);
const VX = new Float32Array(6);
const VY = new Float32Array(6);
for (let k = 0; k < 6; k += 1) {
  const a = ((60 * k - 30) * Math.PI) / 180;
  VX[k] = Math.cos(a);
  VY[k] = Math.sin(a);
}

function hash(a: number, b = 0, c = 0) {
  const n = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453123;
  return n - Math.floor(n);
}
function smooth(e0: number, e1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
function parseRgb(input: string): Rgb {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return [r, g, b];
}

/** A layout is runs of consecutive triangles [start, length] around the hexagon. level 0 = whole … 5 = six triangles. */
const LEVELS = 6;
function layoutRuns(layout: number): Array<[number, number]> {
  const level = layout >> 3;
  const v = layout & 7;
  switch (level) {
    case 0:
      return [[0, 6]];
    case 1: {
      const o = v % 3;
      return [[o, 3], [o + 3, 3]];
    }
    case 2: {
      const o = v % 2;
      return [[o, 2], [o + 2, 2], [o + 4, 2]];
    }
    case 3: {
      const o = v % 3;
      return [[o, 3], [o + 3, 1], [o + 4, 1], [o + 5, 1]];
    }
    case 4: {
      const o = v % 2;
      return [[o, 2], [o + 2, 2], [o + 4, 1], [o + 5, 1]];
    }
    default:
      return [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]];
  }
}
const RUNS: Array<Array<[number, number]>> = [];
for (let l = 0; l < LEVELS * 8; l += 1) RUNS.push(layoutRuns(l));

export function TessellateSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const deep = parseRgb(palette.deep);
    const shadow = parseRgb(palette.shadow);
    const hi = parseRgb(palette.highlight);
    // one tone per shape: hexagon, trapezoid, rhombus, triangle
    const shapeTone: Rgb[] = [palette.primary, palette.secondary, palette.tertiary, palette.accent].map(parseRgb);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let R = 60;
    let hexes: Hex[] = [];
    let ref = 600;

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
      ref = Math.min(w, h);
      R = clamp(ref * HEX_FRACTION, 30, 90);
      hexes = [];
      const stepX = SQRT3 * R;
      const stepY = 1.5 * R;
      const cols = Math.ceil(w / stepX) + 4;
      const rows = Math.ceil(h / stepY) + 4;
      for (let r = -2; r < rows; r += 1) {
        for (let c = -2; c < cols; c += 1) {
          hexes.push({ x: c * stepX + (r & 1 ? stepX / 2 : 0), y: r * stepY, id: (r + 50) * 977 + (c + 50), layout: 0, prev: 0, t0: -100, n: 0 });
        }
      }
    };

    /** The moire field (the mask shader's bodyFromCenter), read at a point in short-side units. */
    const moire = (nx: number, ny: number, t: number) => {
      const seed = 0.37;
      const waveAngle = seed * 6.28318 + t * 0.05;
      const turn = waveAngle * 0.37 + Math.sin(t * 0.02 + seed * 2.1) * 0.82;
      const dx = Math.cos(waveAngle);
      const dy = Math.sin(waveAngle);
      const cx = Math.cos(turn + 1.5707963);
      const cy = Math.sin(turn + 1.5707963);
      const x = nx + Math.sin(t * 0.04 + seed * 3.1) * 0.17;
      const y = ny + Math.cos(t * 0.045 + seed * 2.7) * 0.17;
      const rp = Math.sin((x * dx + y * dy) * K1 + seed * 5.6 + t * 0.1);
      const breath = 0.5 + 0.5 * Math.sin(t * 0.03 + seed * 1.9);
      const radial = rp * (1 - 2 * breath);
      const diagonal = Math.cos((x * cx + y * cy) * K2 + seed * 3.4 - t * 0.09);
      const m = Math.pow(Math.max(0, Math.min(1, 0.5 + 0.5 * (0.56 * radial + 0.44 * diagonal))), 0.86);
      return m;
    };

    /** The structure field: how finely this part of the surface is cut (0 = whole hexagons … 1 = all triangles). */
    const structure = (nx: number, ny: number, t: number, jitter: number) => {
      const a = Math.sin((nx * 0.8 + ny * 0.6) * 6.2 + t * 0.7);
      const b = Math.sin((nx * -0.5 + ny * 0.9) * 4.1 - t * 0.55 + 1.3);
      const c = Math.sin(Math.hypot(nx - 0.9, ny - 0.5) * 7.5 - t * 0.6);
      return clamp(0.5 + 0.28 * a + 0.22 * b + 0.2 * c + (jitter - 0.5) * 0.18, 0, 0.999);
    };

    const px = new Float32Array(8);
    const py = new Float32Array(8);

    const drawLayout = (hx: Hex, layout: number, alpha: number, scaleIn: number, t: number, ox: number, oy: number) => {
      if (alpha <= 0.01) return;
      const runs = RUNS[layout];
      for (let i = 0; i < runs.length; i += 1) {
        const k = runs[i][0];
        const n = runs[i][1];
        let m = 0;
        let shape = 0;
        if (n === 6) {
          for (let j = 0; j < 6; j += 1) {
            px[j] = hx.x + VX[j] * R;
            py[j] = hx.y + VY[j] * R;
          }
          m = 6;
        } else if (n === 3) {
          for (let j = 0; j < 4; j += 1) {
            px[j] = hx.x + VX[(k + j) % 6] * R;
            py[j] = hx.y + VY[(k + j) % 6] * R;
          }
          m = 4;
          shape = 1;
        } else if (n === 2) {
          px[0] = hx.x;
          py[0] = hx.y;
          for (let j = 0; j < 3; j += 1) {
            px[j + 1] = hx.x + VX[(k + j) % 6] * R;
            py[j + 1] = hx.y + VY[(k + j) % 6] * R;
          }
          m = 4;
          shape = 2;
        } else {
          px[0] = hx.x;
          py[0] = hx.y;
          px[1] = hx.x + VX[k % 6] * R;
          py[1] = hx.y + VY[k % 6] * R;
          px[2] = hx.x + VX[(k + 1) % 6] * R;
          py[2] = hx.y + VY[(k + 1) % 6] * R;
          m = 3;
          shape = 3;
        }
        let gx = 0;
        let gy = 0;
        for (let j = 0; j < m; j += 1) {
          gx += px[j];
          gy += py[j];
        }
        gx /= m;
        gy /= m;
        const field = moire((gx + ox) / ref, (gy + oy) / ref, t);
        const lit = smooth(COVERAGE - 0.48, COVERAGE - 0.02, field);
        const a = lit * alpha;
        if (a <= 0.015) continue;

        // inset so pieces read as separate facets; new pieces grow into place
        const gap = Math.max(1.1, R * 0.03);
        const shrink = clamp(1 - gap / (R * (n === 6 ? 0.95 : n >= 3 ? 0.7 : 0.5)), 0.72, 0.99) * scaleIn;
        const shade = 0.86 + 0.24 * hash(hx.id, k, n);
        const tone = shapeTone[shape];
        const mix = (0.3 + 0.7 * field) * shade;
        const glow = smooth(0.72, 1, field) * 0.4;
        const r = deep[0] + (tone[0] - deep[0]) * mix + hi[0] * glow * 0.4;
        const g = deep[1] + (tone[1] - deep[1]) * mix + hi[1] * glow * 0.4;
        const b = deep[2] + (tone[2] - deep[2]) * mix + hi[2] * glow * 0.4;
        ctx.fillStyle = `rgba(${r > 255 ? 255 : r | 0},${g > 255 ? 255 : g | 0},${b > 255 ? 255 : b | 0},${(a * 0.96).toFixed(3)})`;
        ctx.beginPath();
        for (let j = 0; j < m; j += 1) {
          const X = gx + (px[j] - gx) * shrink;
          const Y = gy + (py[j] - gy) * shrink;
          if (j === 0) ctx.moveTo(X, Y);
          else ctx.lineTo(X, Y);
        }
        ctx.closePath();
        ctx.fill();
      }
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h) return;
        const time = nowMs * 0.001;
        const t = time * FIELD_SPEED * 3; // field time
        const ox = Math.sin(time * 0.05) * R * 0.9; // the whole lattice drifts a little
        const oy = Math.cos(time * 0.043) * R * 0.7;

        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, `rgb(${deep[0] | 0},${deep[1] | 0},${deep[2] | 0})`);
        bg.addColorStop(1, `rgb(${shadow[0] | 0},${shadow[1] | 0},${shadow[2] | 0})`);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(-ox, -oy);
        for (const hx of hexes) {
          // This hexagon's layout comes from the structure field, held for HOLD_S (each hexagon on its own beat).
          // A pure function of time (no state kept between frames), so the same moment always draws the same picture.
          const phase = hash(hx.id) * HOLD_S;
          const epoch = Math.floor((time + phase) / HOLD_S);
          const epochStart = epoch * HOLD_S - phase;
          const layoutAtEpoch = (ep: number) => {
            const tEp = (ep * HOLD_S - phase) * FIELD_SPEED * 3;
            const lvl = Math.floor(structure(hx.x / ref, hx.y / ref, tEp, hash(hx.id)) * LEVELS);
            return lvl * 8 + Math.floor(hash(hx.id, lvl) * 6);
          };
          const layout = layoutAtEpoch(epoch);
          const prev = layoutAtEpoch(epoch - 1);
          const k = layout === prev ? 1 : smooth(0, 1, (time - epochStart) / TRANSITION_S);
          if (k < 1) drawLayout(hx, prev, 1 - k, 1, t, 0, 0);
          drawLayout(hx, layout, k < 1 ? k : 1, 0.8 + 0.2 * k, t, 0, 0);
        }
        ctx.restore();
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
