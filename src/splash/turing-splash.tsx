"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp, seededRandom } from "./lib/math";
import { makeRing, parseRgb, readGround, ringColor, type Rgb } from "./lib/palette-ring";
import { fcos, fsin } from "./lib/trig";

/**
 * Turing: a live reaction–diffusion simulation (Gray–Scott). Two chemicals diffuse and react; depending on the feed
 * and kill rates the surface grows spots, stripes, labyrinths or worms, like animal coats and coral. The rates change
 * smoothly across the screen (and slowly over time), so every pattern family is on show at once and the borders
 * between them keep moving. Occasional drops of the second chemical keep it alive. Lit as a soft relief.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const CELL = 4.2; // screen pixels per simulation cell (smaller = finer, slower)
const STEPS = 7; // simulation steps per frame (faster growth)
const DROP_EVERY = 70; // frames between new drops

export function TuringSplash({ color = "#5dd6ff" }: { color?: string }) {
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
    const random = seededRandom(1618);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let u = new Float32Array(0);
    let v = new Float32Array(0);
    let u2 = new Float32Array(0);
    let v2 = new Float32Array(0);
    let feed = new Float32Array(0);
    let kill = new Float32Array(0);
    let xm = new Int32Array(0);
    let xp = new Int32Array(0);
    let off: HTMLCanvasElement | null = null;
    let offCtx: CanvasRenderingContext2D | null = null;
    let image: ImageData | null = null;
    let frameCount = 0;

    const drop = (cx: number, cy: number, r: number) => {
      for (let y = -r; y <= r; y += 1) {
        for (let x = -r; x <= r; x += 1) {
          if (x * x + y * y > r * r) continue;
          const i = ((cy + y + rows) % rows) * cols + ((cx + x + cols) % cols);
          u[i] = 0.5;
          v[i] = 0.25 + random() * 0.05;
        }
      }
    };

    const step = () => {
      for (let y = 0; y < rows; y += 1) {
        const ym = ((y - 1 + rows) % rows) * cols;
        const yp = ((y + 1) % rows) * cols;
        const yc = y * cols;
        for (let x = 0; x < cols; x += 1) {
          const l = xm[x];
          const r = xp[x];
          const i = yc + x;
          const U = u[i];
          const V = v[i];
          const lapU = 0.2 * (u[yc + l] + u[yc + r] + u[ym + x] + u[yp + x]) + 0.05 * (u[ym + l] + u[ym + r] + u[yp + l] + u[yp + r]) - U;
          const lapV = 0.2 * (v[yc + l] + v[yc + r] + v[ym + x] + v[yp + x]) + 0.05 * (v[ym + l] + v[ym + r] + v[yp + l] + v[yp + r]) - V;
          const uvv = U * V * V;
          u2[i] = U + (1.0 * lapU - uvv + feed[i] * (1 - U));
          v2[i] = V + (0.5 * lapV + uvv - (feed[i] + kill[i]) * V);
        }
      }
      let t1 = u;
      u = u2;
      u2 = t1;
      t1 = v;
      v = v2;
      v2 = t1;
    };

    /**
     * Feed / kill rates across the screen. Patterns only live in a narrow wedge of this plane (too little feed or too
     * much kill and everything dies; the opposite and everything fills in), so feed runs left to right along the
     * wedge and kill runs top to bottom across it: spots, mitosis, stripes, worms and coral all appear in one frame.
     */
    const setRates = (t: number) => {
      for (let y = 0; y < rows; y += 1) {
        // 0 at the edges, 1 in the middle: the simulation wraps around, so the rates must match across the seam
        const fy = 0.5 - 0.5 * fcos((y / rows) * Math.PI * 2);
        for (let x = 0; x < cols; x += 1) {
          const fx = 0.5 - 0.5 * fcos((x / cols) * Math.PI * 2);
          const i = y * cols + x;
          const f = 0.024 + 0.04 * fx + 0.0025 * fsin(t * 0.07 + fy * 3.1);
          feed[i] = f;
          kill[i] = 0.061 + 0.15 * (f - 0.04) + 0.0026 * (fy * 2 - 1.1) + 0.0015 * fsin(t * 0.05 + fx * 2.7 + 1);
        }
      }
    };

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
      cols = Math.max(48, Math.round(w / CELL));
      rows = Math.max(32, Math.round(h / CELL));
      const n = cols * rows;
      u = new Float32Array(n).fill(1);
      v = new Float32Array(n);
      u2 = new Float32Array(n);
      v2 = new Float32Array(n);
      feed = new Float32Array(n);
      kill = new Float32Array(n);
      xm = new Int32Array(cols);
      xp = new Int32Array(cols);
      for (let x = 0; x < cols; x += 1) {
        xm[x] = (x - 1 + cols) % cols;
        xp[x] = (x + 1) % cols;
      }
      setRates(0);
      // seed: scattered drops, then let it grow before the first frame is shown
      const drops = Math.round((cols * rows) / 320);
      for (let i = 0; i < drops; i += 1) drop(Math.floor(random() * cols), Math.floor(random() * rows), 3 + Math.floor(random() * 3));
      for (let i = 0; i < 800; i += 1) step();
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
        const t = nowMs * 0.001;
        frameCount += 1;
        if (frameCount % 12 === 0) setRates(t);
        if (frameCount % DROP_EVERY === 0) drop(Math.floor(random() * cols), Math.floor(random() * rows), 2 + Math.floor(random() * 3));
        for (let s = 0; s < STEPS; s += 1) step();

        const d = image.data;
        for (let y = 0; y < rows; y += 1) {
          const ym = ((y - 1 + rows) % rows) * cols;
          const yp = ((y + 1) % rows) * cols;
          for (let x = 0; x < cols; x += 1) {
            const i = y * cols + x;
            const V = v[i];
            // lit as relief: the gradient of V, lit from the top left
            const gx = v[y * cols + xp[x]] - v[y * cols + xm[x]];
            const gy = v[yp + x] - v[ym + x];
            const lit = clamp(0.62 - (gx + gy) * 2.6, 0.2, 1.6);
            const body = clamp(V * 3.4, 0, 1);
            ringColor(ring, V * 7 + (x / cols + y / rows) * 1.8 + t * 0.04, tone);
            const o = i * 4;
            // background (where V is ~0): the dark ground, tinted faintly by U
            const gr = shadow[0] + (deep[0] - shadow[0]) * (1 - u[i]) * 0.6;
            const gg = shadow[1] + (deep[1] - shadow[1]) * (1 - u[i]) * 0.6;
            const gb = shadow[2] + (deep[2] - shadow[2]) * (1 - u[i]) * 0.6;
            const spec = Math.max(0, lit - 1.0) * 0.5 * body;
            const r = gr + (tone[0] * lit - gr) * body + hi[0] * spec;
            const g = gg + (tone[1] * lit - gg) * body + hi[1] * spec;
            const b = gb + (tone[2] * lit - gb) * body + hi[2] * spec;
            d[o] = r > 255 ? 255 : r < 0 ? 0 : r;
            d[o + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
            d[o + 2] = b > 255 ? 255 : b < 0 ? 0 : b;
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
