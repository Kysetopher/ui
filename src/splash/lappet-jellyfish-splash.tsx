"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { drawSpline } from "./lib/geometry";
import { clamp, rgba, seededRandom } from "./lib/math";

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
const TENTACLE_POINTS = 26;
const DOME_POINTS = 28;

type Jelly = {
  x: number;
  y: number;
  depth: number; // 0 near … 1 far
  size: number;
  phase: number;
  speed: number; // pulse rate (rad/s)
  rise: number; // bob amplitude (px)
  drift: number;
  tentacles: number;
  length: number;
  colorIndex: number;
  twist: number;
};

type Palette = ReturnType<typeof createSplashPalette>;

function buildJellies(width: number, height: number, paletteSize: number) {
  const random = seededRandom(Math.round(width * 17 + height * 29));
  const count = clamp(Math.round(width / 240) + 3, 5, 12);
  const base = Math.min(width, height);
  const jellies: Jelly[] = [];
  for (let i = 0; i < count; i += 1) {
    const depth = Math.pow(random(), 0.9);
    const scale = 1 - depth * 0.62;
    jellies.push({
      x: ((i + 0.5 + (random() - 0.5) * 0.7) / count) * width,
      y: height * (0.2 + random() * 0.45),
      depth,
      size: base * (0.07 + random() * 0.06) * scale,
      phase: random() * Math.PI * 2,
      speed: 0.7 + random() * 0.6,
      rise: height * (0.05 + random() * 0.06) * scale,
      drift: 0.05 + random() * 0.08,
      tentacles: 5 + Math.floor(random() * 4),
      length: base * (0.3 + random() * 0.22) * scale,
      colorIndex: Math.floor(random() * paletteSize),
      twist: 1.2 + random() * 1.6,
    });
  }
  return jellies.sort((a, b) => b.depth - a.depth);
}

function renderBackdrop(width: number, height: number, palette: Palette) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, rgba(palette.shadow, 1));
  sky.addColorStop(0.5, rgba(palette.deep, 1));
  sky.addColorStop(1, rgba(palette.shadow, 1));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

function fillPolygon(ctx: CanvasRenderingContext2D, left: Float32Array, right: Float32Array, n: number, style: string) {
  ctx.beginPath();
  ctx.moveTo(left[0], left[1]);
  for (let i = 1; i < n; i += 1) ctx.lineTo(left[i * 2], left[i * 2 + 1]);
  for (let i = n - 1; i >= 0; i -= 1) ctx.lineTo(right[i * 2], right[i * 2 + 1]);
  ctx.closePath();
  ctx.fillStyle = style;
  ctx.fill();
}

const leftBuf = new Float32Array(TENTACLE_POINTS * 2);
const rightBuf = new Float32Array(TENTACLE_POINTS * 2);
const domeBuf = new Float32Array((DOME_POINTS + 2) * 2);

function paintJelly(ctx: CanvasRenderingContext2D, j: Jelly, time: number, palette: Palette, color: string, alphaScale: number) {
  const p = time * j.speed + j.phase;
  // Pulse: contraction c (0 relaxed … 1 squeezed) drives the bell and thrusts it upward.
  const c = Math.pow(Math.max(0, Math.sin(p)), 1.4);
  const cx = j.x + Math.sin(time * j.drift + j.phase) * j.size * 1.4;
  const cy = j.y - Math.sin(p - 0.9) * j.rise + Math.sin(time * j.drift * 0.7 + j.phase * 1.3) * j.rise * 1.6;
  const W = j.size * (1 - 0.24 * c);
  const H = j.size * 0.72 * (1 + 0.3 * c);
  const accent = j.colorIndex % 2 === 0 ? palette.highlight : palette.soft;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Tentacles: each a lappet volume (shell between two folded edges), trailing the bell with a phase lag.
  for (let k = 0; k < j.tentacles; k += 1) {
    const u = j.tentacles === 1 ? 0.5 : k / (j.tentacles - 1);
    const anchorX = cx + (u - 0.5) * 2 * W * 0.82;
    const seed = k * 1.7 + j.phase;
    const reach = j.length * (0.7 + 0.3 * Math.sin(seed * 2.3) ** 2) * (1 + 0.12 * c);
    const radius = j.size * (0.1 + 0.05 * Math.sin(seed * 1.9) ** 2);
    for (let i = 0; i < TENTACLE_POINTS; i += 1) {
      const t = i / (TENTACLE_POINTS - 1);
      const lagged = p - t * 1.5;
      const swing = Math.sin(t * Math.PI * j.twist + lagged + seed) * j.size * 0.42 * t;
      const whip = Math.cos(t * Math.PI * 3.1 - time * 0.9 + seed) * j.size * 0.12 * t;
      const x = anchorX + (u - 0.5) * W * 0.5 * t * (1 - c * 0.6) + swing + whip;
      const y = cy + H * 0.1 + t * reach * (1 - c * 0.08 * Math.sin(t * Math.PI));
      const foldA = 0.5 + 0.5 * Math.sin(t * Math.PI * 4.2 + time * 1.3 + seed);
      const foldB = 0.5 + 0.5 * Math.cos(t * Math.PI * 7.4 - time * 0.9 + seed * 0.7);
      const r = radius * (0.25 + foldA * 0.7 + foldB * 0.35) * (1 - t * 0.7) + 0.4;
      leftBuf[i * 2] = x - r;
      leftBuf[i * 2 + 1] = y;
      rightBuf[i * 2] = x + r;
      rightBuf[i * 2 + 1] = y;
    }
    const a = alphaScale * (0.9 - 0.3 * u * (1 - u));
    fillPolygon(ctx, leftBuf, rightBuf, TENTACLE_POINTS, rgba(color, 0.07 * a));
    drawSpline(ctx, leftBuf, TENTACLE_POINTS, rgba(accent, 0.1 * a), 2.6 * (1 - j.depth * 0.5));
    drawSpline(ctx, rightBuf, TENTACLE_POINTS, rgba(accent, 0.1 * a), 2.6 * (1 - j.depth * 0.5));
    drawSpline(ctx, leftBuf, TENTACLE_POINTS, rgba(color, 0.32 * a), 0.9);
    drawSpline(ctx, rightBuf, TENTACLE_POINTS, rgba(color, 0.3 * a), 0.9);
  }

  // Bell: nested dome volumes with a fluttering rim, like the lappet volume study.
  for (let layer = 0; layer < 3; layer += 1) {
    const shrink = 1 - layer * 0.17;
    for (let i = 0; i <= DOME_POINTS; i += 1) {
      const u = i / DOME_POINTS;
      const theta = Math.PI * u;
      const edge = Math.pow(Math.abs(u - 0.5) * 2, 3);
      const flutter = Math.sin(u * Math.PI * 9 + time * 2.1 + j.phase + layer) * j.size * 0.045 * edge;
      domeBuf[i * 2] = cx - Math.cos(theta) * W * shrink;
      domeBuf[i * 2 + 1] = cy - Math.sin(theta) * H * shrink + flutter + layer * H * 0.05;
    }
    // rim returns along a gently sagging line
    const n = DOME_POINTS + 1;
    ctx.beginPath();
    ctx.moveTo(domeBuf[0], domeBuf[1]);
    for (let i = 1; i < n; i += 1) ctx.lineTo(domeBuf[i * 2], domeBuf[i * 2 + 1]);
    ctx.quadraticCurveTo(cx, cy + H * (0.28 - 0.2 * c) * shrink, domeBuf[0], domeBuf[1]);
    ctx.closePath();
    ctx.fillStyle = rgba(layer % 2 ? accent : color, (0.07 - layer * 0.012) * alphaScale);
    ctx.fill();
    if (layer === 0) drawSpline(ctx, domeBuf, n, rgba(color, 0.5 * alphaScale), 1.1);
  }

  // Veins from crown to rim.
  const veins = 7;
  for (let v = 1; v < veins; v += 1) {
    const u = v / veins;
    const theta = Math.PI * u;
    const wob = Math.sin(time * 1.4 + v + j.phase) * j.size * 0.03;
    ctx.beginPath();
    ctx.moveTo(cx, cy - H * 0.98);
    ctx.quadraticCurveTo(cx - Math.cos(theta) * W * 0.75 + wob, cy - Math.sin(theta) * H * 0.55, cx - Math.cos(theta) * W * 0.98, cy + H * 0.02);
    ctx.strokeStyle = rgba(accent, 0.13 * alphaScale);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.restore();
}

export function LappetJellyfishSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);
  const tones = React.useMemo(
    () => [palette.primary, palette.secondary, palette.tertiary, palette.quaternary, palette.accent, palette.highlight],
    [palette],
  );

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let jellies: Jelly[] = [];
    let backdrop: HTMLCanvasElement | null = null;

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
      jellies = buildJellies(w, h, tones.length);
      backdrop = renderBackdrop(w, h, palette);
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !backdrop) return;
        const time = nowMs * 0.001;
        ctx.drawImage(backdrop, 0, 0, w, h);
        for (const j of jellies) {
          paintJelly(ctx, j, time, palette, tones[j.colorIndex % tones.length], clamp(1 - j.depth * 0.6, 0.3, 1));
        }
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
  }, [palette, tones]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden" />;
}
