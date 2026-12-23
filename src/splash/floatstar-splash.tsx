"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp, rgba, seededRandom } from "./lib/math";
import { fcos, fsin } from "./lib/trig";

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Field controls (all in one place). */
const FLOW_SPEED = 0.05; // how fast the dots travel, as a fraction of the screen's short side per second
const FLOW_EVOLUTION = 0.35; // how quickly the field itself changes
const FOLLOW_RATE = 1.4; // how quickly a dot's velocity eases toward the field (lower = floatier)
const DOT_DENSITY = 1 / 5000; // dots per px²

// A swirling, divergence-free current (stream function), so dots circulate instead of piling up.
const WAVES = [
  { kx: 0.0052, ky: 0.0031, w: 0.21, p: 0.4, a: 1.0 },
  { kx: -0.0036, ky: 0.0061, w: -0.17, p: 2.1, a: 0.85 },
  { kx: 0.0022, ky: -0.0046, w: 0.13, p: 4.3, a: 0.7 },
  { kx: 0.0108, ky: 0.0074, w: 0.29, p: 1.2, a: 0.35 },
];

type Dot = { x: number; y: number; vx: number; vy: number; r: number; depth: number; phase: number; period: number; peak: number };

function flow(x: number, y: number, t: number, out: { x: number; y: number }) {
  let vx = 0;
  let vy = 0;
  for (const wv of WAVES) {
    const c = fcos(wv.kx * x + wv.ky * y + wv.w * t + wv.p) * wv.a;
    vx += wv.ky * c;
    vy -= wv.kx * c;
  }
  out.x = vx;
  out.y = vy;
}

function buildDots(width: number, height: number) {
  const random = seededRandom(Math.round(width * 13 + height * 7));
  const count = clamp(Math.round(width * height * DOT_DENSITY), 40, 320);
  return Array.from({ length: count }, (): Dot => {
    const depth = random(); // 0 near … 1 far: near dots are bigger, brighter and travel faster
    return {
      x: random() * width,
      y: random() * height,
      vx: 0,
      vy: 0,
      r: (0.5 + random() * 1.1) * (1.5 - depth * 0.8),
      depth,
      phase: random() * Math.PI * 2,
      period: 4.8 + random() * 6.2,
      peak: 0.6 + random() * 0.4,
    };
  });
}

export function FloatstarSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let dots: Dot[] = [];
    let lastMs = performance.now();
    const cur = { x: 0, y: 0 };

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
      dots = buildDots(w, h);
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h) return;
        const dt = clamp((nowMs - lastMs) * 0.001, 0, 0.1);
        lastMs = nowMs;
        const time = nowMs * 0.001 * FLOW_EVOLUTION;
        const speed = Math.min(w, h) * FLOW_SPEED * 190; // field units → px/s

        ctx.fillStyle = rgba(palette.deep, 1);
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = rgba(palette.highlight, 1);

        for (const d of dots) {
          flow(d.x, d.y, time, cur);
          const k = Math.min(1, dt * FOLLOW_RATE);
          const s = speed * (1.25 - d.depth * 0.6);
          d.vx += (cur.x * s - d.vx) * k;
          d.vy += (cur.y * s - d.vy) * k;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < -4) d.x += w + 8;
          else if (d.x > w + 4) d.x -= w + 8;
          if (d.y < -4) d.y += h + 8;
          else if (d.y > h + 4) d.y -= h + 8;

          const tw = 0.5 + 0.5 * fsin((nowMs * 0.001 / d.period) * Math.PI * 2 + d.phase);
          ctx.globalAlpha = d.peak * (0.25 + 0.75 * tw * tw) * (1 - d.depth * 0.5);
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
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
