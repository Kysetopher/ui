"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp } from "./lib/math";
import { makeRing, parseRgb, readGround, ringColor, type Rgb } from "./lib/palette-ring";
import { fsin } from "./lib/trig";

/**
 * Truchet: a multi-scale Truchet weave. Every tile holds two quarter-circle arcs on opposite corners; wherever two
 * tiles meet the arcs join, so the lines run on into long looping ribbons that never end. Some tiles are split into
 * four smaller ones (down to two levels), so the weave has coarse and fine regions. Tiles flip over now and then, each
 * turning a quarter turn on its own beat, which makes the loops reconnect and drift. Drawn as glowing tubes, coloured
 * by position along the palette. A pure function of time.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const TILE = 120; // base tile size in px (at 1080 high; scales with the screen)
const SPLIT = 0.55; // chance a tile is split into four smaller ones
const MAX_LEVEL = 2;
const FLIP_EVERY = 6; // seconds between a tile's flips (each tile on its own beat)
const FLIP_TIME = 1.2; // seconds a flip takes
const DRIFT = 8; // px per second the whole weave slides
const COLOR_SPIN = 0.035; // palette cycles per second

function hash(a: number, b: number, c = 0, d = 0) {
  const n = fsin(a * 127.1 + b * 311.7 + c * 74.7 + d * 191.3) * 43758.5453123;
  return n - Math.floor(n);
}
function ease(x: number) {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

export function TruchetSplash({ color = "#5dd6ff" }: { color?: string }) {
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
    const light = ground0.light;
    const hi: Rgb = light ? [20, 20, 30] : parseRgb(palette.highlight);
    const ground = readGround();
    const ring = makeRing(palette).map((c) => ground.tone(c, [0, 0, 0]));
    const tone: Rgb = [0, 0, 0];
    const css = (c: Rgb | number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let base = TILE;
    let time = 0;
    let wash: CanvasGradient | null = null;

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
      base = Math.max(80, (TILE * Math.min(w, h)) / 1080);
      wash = ctx.createLinearGradient(0, 0, w, h);
      wash.addColorStop(0, css(deep, 1));
      wash.addColorStop(1, css(shadow, 1));
    };

    /** One tile at world cell (i, j) of its level: split into four, or draw its two arcs as a glowing tube. */
    const tile = (i: number, j: number, level: number, size: number, x: number, y: number) => {
      if (x > w + size || y > h + size || x < -size || y < -size) return;
      if (level < MAX_LEVEL && hash(i, j, level, 7) < SPLIT * (level === 0 ? 1 : 0.7)) {
        const half = size / 2;
        for (let q = 0; q < 4; q += 1) tile(i * 2 + (q & 1), j * 2 + (q >> 1), level + 1, half, x + (q & 1) * half, y + (q >> 1) * half);
        return;
      }
      // orientation 0 or 1, re-rolled each epoch on this tile's own beat; a change turns the tile a quarter turn
      const phase = hash(i, j, level, 3) * FLIP_EVERY;
      const epoch = Math.floor((time + phase) / FLIP_EVERY);
      const since = time + phase - epoch * FLIP_EVERY;
      const cur = hash(i, j, level, epoch + 11) < 0.5 ? 0 : 1;
      const prev = hash(i, j, level, epoch + 10) < 0.5 ? 0 : 1;
      const turn = cur !== prev ? (1 - ease(since / FLIP_TIME)) * (Math.PI / 2) * (cur === 1 ? -1 : 1) : 0;
      const angle = (cur * Math.PI) / 2 + turn;

      const half = size / 2;
      const cx = x + half;
      const cy = y + half;
      ringColor(ring, cx * 0.0011 + cy * 0.0016 + level * 0.55 + time * COLOR_SPIN * 5, tone);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      // two quarter arcs centred on opposite corners (radius half a tile: they meet the neighbours' arcs mid-edge)
      ctx.moveTo(-half, 0);
      ctx.arc(-half, -half, half, Math.PI / 2, 0, true);
      ctx.moveTo(half, 0);
      ctx.arc(half, half, half, -Math.PI / 2, Math.PI, true);
      ctx.lineCap = "round";
      ctx.lineWidth = size * 0.3;
      ctx.strokeStyle = css(tone, 0.16);
      ctx.stroke();
      ctx.lineWidth = size * 0.15;
      ctx.strokeStyle = css(tone, 0.6);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, size * 0.045);
      ctx.strokeStyle = css(hi, 0.7);
      ctx.stroke();
      ctx.restore();
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !wash) return;
        time = nowMs * 0.001;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = light ? "source-over" : "lighter";
        const ox = time * DRIFT;
        const oy = time * DRIFT * 0.55;
        const i0 = Math.floor(ox / base) - 1;
        const j0 = Math.floor(oy / base) - 1;
        const cols = Math.ceil(w / base) + 3;
        const rows = Math.ceil(h / base) + 3;
        for (let j = j0; j < j0 + rows; j += 1) {
          for (let i = i0; i < i0 + cols; i += 1) tile(i, j, 0, base, i * base - ox, j * base - oy);
        }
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
