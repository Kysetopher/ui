"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { fcos } from "./lib/lappet-field";
import { makeRing, parseRgb, readGround, ringColor, type Rgb } from "./lib/palette-ring";
import { fsin } from "./lib/trig";

/**
 * Quasicrystal: seven plane waves at equal angles added together. Their interference is a quasi-periodic pattern:
 * 14-fold symmetric, ordered but never repeating, like a Penrose tiling made of light. Each wave's phase drifts at
 * its own rate, so the pattern breathes and its pieces migrate; the whole thing slowly turns and zooms. Brightness
 * and palette position come from the summed height, with a bright glow along the nodal lines where the waves cancel.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const WAVES = 7; // odd numbers give the 2N-fold symmetry (5 → 10-fold, 7 → 14-fold, 9 → 18-fold)
const MAX_PIXELS = 120000;
const SCALE = 21; // waves across the short side (more = finer)
const DRIFT = 0.55; // phase drift speed

export function QuasicrystalSplash({ color = "#5dd6ff" }: { color?: string }) {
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
    const kx = new Float32Array(WAVES);
    const ky = new Float32Array(WAVES);
    const phase = new Float32Array(WAVES);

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

        const turn = t * 0.02;
        const k = ((Math.PI * 2 * SCALE) / Math.min(pw, ph)) * (1 + 0.22 * fsin(t * 0.05));
        for (let i = 0; i < WAVES; i += 1) {
          const a = turn + (i * Math.PI) / WAVES;
          kx[i] = fcos(a) * k;
          ky[i] = fsin(a) * k;
          phase[i] = t * DRIFT * (0.35 + 0.17 * i) * (i % 2 ? 1 : -1) + i * 1.9;
        }
        const spin = t * 0.04;

        for (let py = 0; py < ph; py += 1) {
          const y = py - ph * 0.5;
          for (let px = 0; px < pw; px += 1) {
            const x = px - pw * 0.5;
            let v = 0;
            for (let i = 0; i < WAVES; i += 1) v += fcos(x * kx[i] + y * ky[i] + phase[i]);
            v /= WAVES; // -1 … 1, mostly within ±0.6
            const u = 0.5 + v * 0.85;
            ringColor(ring, u * 2.6 + spin * 3 + (x / pw) * 0.6, tone);
            const lum = 0.14 + 0.95 * u * u;
            const node = Math.exp(-(v * v) / 0.012) * 0.55; // glow where the waves cancel
            const o = (py * pw + px) * 4;
            const r = deep[0] + (tone[0] - deep[0]) * lum + hi[0] * node;
            const g = deep[1] + (tone[1] - deep[1]) * lum + hi[1] * node;
            const b = deep[2] + (tone[2] - deep[2]) * lum + hi[2] * node;
            d[o] = r > 255 ? 255 : r;
            d[o + 1] = g > 255 ? 255 : g;
            d[o + 2] = b > 255 ? 255 : b;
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
