"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp } from "./lib/math";
import { makeRing, parseRgb, readGround, ringColor, type Rgb } from "./lib/palette-ring";
import { fcos, fsin } from "./lib/trig";

/**
 * Julia: the filled Julia set z → z² + c, drawn per pixel. The constant c slides slowly along the edge of the
 * Mandelbrot set's main cardioid, where the sets are most intricate, so the whole picture continuously grows
 * spirals, rabbits and filaments. Outside the set the colour comes from the smooth escape time (no banding);
 * inside it, from an orbit trap (how close the orbit wandered to the axes and to a ring).
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const MAX_PIXELS = 76000; // shaded pixels (scaled up smooth)
const MAX_ITER = 60;
const SPEED = 1; // how fast c travels
const COLOR_SPIN = 0.05; // palette cycles per second

export function JuliaSplash({ color = "#5dd6ff" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const ground0 = readGround();
    const deep = ground0.rgb;
    const hi: Rgb = ground0.light ? [0, 0, 0] : parseRgb(palette.highlight);
    const ground = readGround();
    const ring = makeRing(palette).map((c) => ground.tone(c, [0, 0, 0]));
    const tone: Rgb = [0, 0, 0];
    const tone2: Rgb = [0, 0, 0];

    let w = 0;
    let h = 0;
    let dpr = 1;
    let pw = 0;
    let ph = 0;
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
      const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (w * h)));
      pw = Math.max(2, Math.round(w * scale));
      ph = Math.max(2, Math.round(h * scale));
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
        const t = nowMs * 0.001;
        const d = image.data;

        // c rides the cardioid boundary (slightly inside / outside it), so the set keeps changing character
        const th = t * 0.05 * SPEED + 0.9;
        const rr = 1 + 0.012 * fsin(t * 0.31);
        const cr = (0.5 * fcos(th) - 0.25 * fcos(2 * th)) * rr;
        const ci = (0.5 * fsin(th) - 0.25 * fsin(2 * th)) * rr;

        // the view slowly breathes and turns
        const zoom = 1.15 + 0.3 * fsin(t * 0.06);
        const rot = t * 0.025;
        const unit = 2.6 / (Math.min(pw, ph) * zoom);
        const cs = fcos(rot) * unit;
        const sn = fsin(rot) * unit;
        const mid = t * COLOR_SPIN;

        for (let py = 0; py < ph; py += 1) {
          const fy = py - ph * 0.5;
          for (let px = 0; px < pw; px += 1) {
            const fx = px - pw * 0.5;
            let zr = fx * cs - fy * sn;
            let zi = fx * sn + fy * cs;
            let n = 0;
            let trapAxis = 1e9;
            let trapRing = 1e9;
            let r2 = zr * zr + zi * zi;
            while (n < MAX_ITER && r2 < 64) {
              const nr = zr * zr - zi * zi + cr;
              zi = 2 * zr * zi + ci;
              zr = nr;
              r2 = zr * zr + zi * zi;
              const ax = Math.min(Math.abs(zr), Math.abs(zi));
              if (ax < trapAxis) trapAxis = ax;
              const rg = Math.abs(Math.sqrt(r2) - 0.85);
              if (rg < trapRing) trapRing = rg;
              n += 1;
            }
            const o = (py * pw + px) * 4;
            let lr: number;
            let lg: number;
            let lb: number;
            if (n >= MAX_ITER) {
              // inside the set: coloured by how close the orbit came to the traps
              ringColor(ring, 2.2 + trapAxis * 3.2 + mid * 2, tone);
              ringColor(ring, 0.4 + trapRing * 4 - mid, tone2);
              const glow = Math.exp(-trapAxis * 5) * 0.55 + Math.exp(-trapRing * 7) * 0.5;
              lr = deep[0] + (tone[0] - deep[0]) * (0.22 + 0.6 * glow) + (tone2[0] - deep[0]) * 0.18 * glow;
              lg = deep[1] + (tone[1] - deep[1]) * (0.22 + 0.6 * glow) + (tone2[1] - deep[1]) * 0.18 * glow;
              lb = deep[2] + (tone[2] - deep[2]) * (0.22 + 0.6 * glow) + (tone2[2] - deep[2]) * 0.18 * glow;
            } else {
              // outside: smooth escape time → palette position (continuous, no bands)
              const mu = n + 1 - Math.log(Math.log(r2) * 0.5) / Math.LN2;
              ringColor(ring, mu * 0.09 + mid * 3, tone);
              const lum = Math.pow(clamp(mu / 24, 0, 1), 0.6);
              const edge = Math.exp(-trapAxis * 6) * 0.35;
              lr = deep[0] + (tone[0] - deep[0]) * lum * 1.05 + hi[0] * edge * lum;
              lg = deep[1] + (tone[1] - deep[1]) * lum * 1.05 + hi[1] * edge * lum;
              lb = deep[2] + (tone[2] - deep[2]) * lum * 1.05 + hi[2] * edge * lum;
            }
            d[o] = lr > 255 ? 255 : lr;
            d[o + 1] = lg > 255 ? 255 : lg;
            d[o + 2] = lb > 255 ? 255 : lb;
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
