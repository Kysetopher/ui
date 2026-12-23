"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp, seededRandom } from "./lib/math";

/**
 * Nebula: Atlas Drift's mechanism (a 3D scene seen through a slowly orbiting perspective camera, additive light) used
 * for a gas cloud. Several hundred soft puffs are scattered through a volume wherever a warped, multi-octave noise
 * is dense: emission gas in a few palette colours that add up where they overlap, dark dust puffs that carve lanes
 * through it, and hot cores. Around it sits a parallax starfield with a few bright, spiked stars. The camera drifts and
 * yaws slowly, so the cloud turns and its layers slide past each other.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Look controls. */
const PUFFS = 1150; // gas puffs
const DUST = 260; // dark dust puffs
const STARS = 850;
const BRIGHT_STARS = 14;
const GAS_SCALE = 0.5; // the gas is rendered at this fraction of the screen, then scaled up (it is all soft anyway)
const GAS_GAIN = 2.0; // overall brightness of the gas
const DRIFT = 0.55; // speed of the camera and the slow churn of the gas

type Rgb = [number, number, number];

function parseRgb(input: string): Rgb {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return [r, g, b];
}

// ---- 3D value noise (fbm), for where the gas is ----
function hash3(x: number, y: number, z: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function fade(t: number) {
  return t * t * (3 - 2 * t);
}
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = fade(x - xi);
  const yf = fade(y - yi);
  const zf = fade(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), xf), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), xf), yf),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), xf), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), xf), yf),
    zf,
  );
}
function fbm(x: number, y: number, z: number) {
  let sum = 0;
  let amp = 0.5;
  let f = 1;
  for (let o = 0; o < 5; o += 1) {
    sum += amp * noise3(x * f, y * f, z * f);
    amp *= 0.5;
    f *= 2.05;
  }
  return sum;
}
/** Density of gas at a point (unit-ish coordinates): warped, then thresholded into filaments and sheets. */
function density(x: number, y: number, z: number) {
  const wx = fbm(x * 0.9 + 3.1, y * 0.9, z * 0.9) - 0.5;
  const wy = fbm(x * 0.9, y * 0.9 + 7.7, z * 0.9) - 0.5;
  const wz = fbm(x * 0.9 + 5.3, y * 0.9 + 1.9, z * 0.9 + 9.1) - 0.5;
  const v = fbm(x * 1.5 + wx * 2.4, y * 1.5 + wy * 2.4, z * 1.5 + wz * 2.4);
  return clamp((v - 0.38) / 0.34, 0, 1);
}

type Puff = { x: number; y: number; z: number; size: number; rot: number; squash: number; tone: number; alpha: number; phase: number; dust: boolean; core: boolean };
type Star = { x: number; y: number; z: number; size: number; tone: number; phase: number };

function buildPuffs(S: number, toneCount: number) {
  const random = seededRandom(90210);
  const puffs: Puff[] = [];
  let tries = 0;
  while (puffs.length < PUFFS && tries < PUFFS * 80) {
    tries += 1;
    const x = (random() * 2 - 1) * 1.7;
    const y = (random() * 2 - 1) * 1.05;
    const z = (random() * 2 - 1) * 1.1;
    // fade toward the edges of the volume so the cloud has a shape and the screen edges stay dim
    const edge = clamp(1.25 - Math.hypot(x / 1.7, y / 1.05, z / 1.1), 0, 1);
    const d = density(x, y, z) * Math.min(1, edge * 1.6);
    if (random() > d) continue;
    const hue = fbm(x * 0.8 + 11, y * 0.8 + 4, z * 0.8 + 2);
    puffs.push({
      x: x * S,
      y: y * S,
      z: z * S,
      size: S * (0.07 + Math.pow(random(), 1.6) * 0.3) * (0.6 + d * 0.6),
      // oriented along a smooth flow direction, so neighbouring puffs line up into wisps and filaments
      rot: fbm(x * 1.3 + 20, y * 1.3 + 6, z * 1.3) * Math.PI * 5,
      squash: 0.16 + random() * 0.4,
      tone: Math.min(toneCount - 1, Math.floor(hue * 1.9 * toneCount) % toneCount),
      alpha: 0.03 + d * d * 0.16,
      phase: random() * 6.28,
      dust: false,
      core: d > 0.62 && random() < 0.55,
    });
  }
  // dust: where the gas is thick, a few dark lanes in front of it
  tries = 0;
  let dust = 0;
  while (dust < DUST && tries < DUST * 120) {
    tries += 1;
    const x = (random() * 2 - 1) * 1.5;
    const y = (random() * 2 - 1) * 0.95;
    const z = (random() * 2 - 1) * 0.9;
    const d = density(x * 1.1 + 4, y * 1.1, z * 1.1 + 2);
    if (random() > d * 0.9) continue;
    dust += 1;
    puffs.push({
      x: x * S,
      y: y * S,
      z: z * S,
      size: S * (0.06 + random() * 0.17),
      rot: fbm(x * 1.3 + 20, y * 1.3 + 6, z * 1.3) * Math.PI * 5,
      squash: 0.14 + random() * 0.3,
      tone: 0,
      alpha: 0.16 + d * 0.22,
      phase: random() * 6.28,
      dust: true,
      core: false,
    });
  }
  return puffs;
}

function buildStars(S: number) {
  const random = seededRandom(4242);
  const stars: Star[] = [];
  for (let i = 0; i < STARS; i += 1) {
    const bright = i < BRIGHT_STARS;
    stars.push({
      x: (random() * 2 - 1) * 2.6 * S,
      y: (random() * 2 - 1) * 1.6 * S,
      z: (random() * 2 - 1) * 2.2 * S,
      size: bright ? 1.8 + random() * 1.4 : 0.5 + Math.pow(random(), 3) * 1.2,
      tone: Math.floor(random() * 4),
      phase: random() * 6.28,
    });
  }
  return stars;
}

function makeSprite(rgb: Rgb, dark = false) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const col = `${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])}`;
  // a soft, slightly wispy falloff (not a hard disc)
  grad.addColorStop(0, `rgba(${col},${dark ? 1 : 1})`);
  grad.addColorStop(0.18, `rgba(${col},0.62)`);
  grad.addColorStop(0.45, `rgba(${col},0.2)`);
  grad.addColorStop(0.75, `rgba(${col},0.05)`);
  grad.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function NebulaSplash({ color = "#5dd6ff" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const deep = parseRgb(palette.deep);
    const shadow = parseRgb(palette.shadow);
    const hot = parseRgb(palette.highlight);
    const toneRgb = [palette.primary, palette.secondary, palette.tertiary, palette.accent, palette.quaternary].map(parseRgb);
    const sprites = toneRgb.map((c) => makeSprite(c));
    const hotSprite = makeSprite([hot[0], hot[1], hot[2]]);
    const dustSprite = makeSprite([Math.max(0, deep[0] * 0.45), Math.max(0, deep[1] * 0.45), Math.max(0, deep[2] * 0.45)], true);
    const starColors = [palette.highlight, palette.soft, palette.secondary, palette.accent].map(parseRgb);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let S = 600;
    let puffs: Puff[] = [];
    let stars: Star[] = [];
    let gas: HTMLCanvasElement | null = null;
    let gasCtx: CanvasRenderingContext2D | null = null;
    let order: number[] = [];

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
      S = Math.max(w, h) * 0.5;
      puffs = buildPuffs(S, toneRgb.length);
      stars = buildStars(S);
      order = puffs.map((_, i) => i);
      gas = document.createElement("canvas");
      gas.width = Math.max(2, Math.round(w * GAS_SCALE));
      gas.height = Math.max(2, Math.round(h * GAS_SCALE));
      gasCtx = gas.getContext("2d");
    };

    const projected = new Float32Array(PUFFS * 4 + DUST * 4 + 64); // x, y, scale, depth per puff

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !gas || !gasCtx) return;
        const time = nowMs * 0.001 * DRIFT;

        // camera: slow yaw/pitch around the cloud plus a drifting pan (Atlas Drift's orbit)
        const yaw = time * 0.03 + Math.sin(time * 0.017) * 0.35;
        const pitch = Math.sin(time * 0.021) * 0.14;
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);
        const panX = Math.sin(time * 0.026) * w * 0.05;
        const panY = Math.cos(time * 0.019) * h * 0.04;
        const camD = S * 2.7;
        const focal = S * 2.7;
        const cx = w * 0.5 + panX;
        const cyy = h * 0.5 + panY;

        // --- project every puff, sort far → near ---
        for (let i = 0; i < puffs.length; i += 1) {
          const p = puffs[i];
          // the gas churns slowly in place
          const ox = Math.sin(time * 0.35 + p.phase) * S * 0.035;
          const oy = Math.cos(time * 0.29 + p.phase * 1.3) * S * 0.03;
          const px = p.x + ox;
          const py = p.y + oy;
          const x1 = px * cy - p.z * sy;
          const z1 = px * sy + p.z * cy;
          const y1 = py * cp - z1 * sp;
          const z2 = py * sp + z1 * cp;
          const depth = z2 + camD;
          const k = depth > S * 0.4 ? focal / depth : 0;
          projected[i * 4] = cx + x1 * k;
          projected[i * 4 + 1] = cyy + y1 * k;
          projected[i * 4 + 2] = k;
          projected[i * 4 + 3] = depth;
        }
        order.sort((a, b) => projected[b * 4 + 3] - projected[a * 4 + 3]);

        // --- gas, at reduced resolution ---
        const g = gasCtx;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
        const bg = g.createLinearGradient(0, 0, gas.width, gas.height);
        bg.addColorStop(0, `rgb(${deep[0] | 0},${deep[1] | 0},${deep[2] | 0})`);
        bg.addColorStop(1, `rgb(${shadow[0] | 0},${shadow[1] | 0},${shadow[2] | 0})`);
        g.fillStyle = bg;
        g.fillRect(0, 0, gas.width, gas.height);

        const sc = GAS_SCALE;
        for (let oi = 0; oi < order.length; oi += 1) {
          const i = order[oi];
          const k = projected[i * 4 + 2];
          if (k <= 0) continue;
          const p = puffs[i];
          const r = p.size * k;
          const x = projected[i * 4];
          const y = projected[i * 4 + 1];
          if (x < -r * 1.6 || x > w + r * 1.6 || y < -r * 1.6 || y > h + r * 1.6) continue;
          const breathe = 0.78 + 0.22 * Math.sin(time * 0.9 + p.phase);
          const rot = p.rot + yaw * 0.6;
          g.setTransform(Math.cos(rot) * r * sc / 64, Math.sin(rot) * r * sc / 64, -Math.sin(rot) * r * p.squash * sc / 64, Math.cos(rot) * r * p.squash * sc / 64, x * sc, y * sc);
          if (p.dust) {
            g.globalCompositeOperation = "source-over";
            g.globalAlpha = Math.min(0.9, p.alpha * breathe * 1.6);
            g.drawImage(dustSprite, -64, -64);
          } else {
            g.globalCompositeOperation = "lighter";
            const nearFade = clamp((projected[i * 4 + 3] - S * 0.5) / (S * 0.8), 0, 1);
            g.globalAlpha = Math.min(1, p.alpha * breathe * GAS_GAIN * nearFade);
            g.drawImage(sprites[p.tone], -64, -64);
            if (p.core) {
              g.globalAlpha = Math.min(1, p.alpha * 0.9 * breathe * nearFade);
              g.setTransform(Math.cos(rot) * r * 0.45 * sc / 64, Math.sin(rot) * r * 0.45 * sc / 64, -Math.sin(rot) * r * 0.45 * p.squash * sc / 64, Math.cos(rot) * r * 0.45 * p.squash * sc / 64, x * sc, y * sc);
              g.drawImage(hotSprite, -64, -64);
            }
          }
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(gas, 0, 0, w, h);

        // --- stars (parallax: they sit at their own depths and turn with the same camera) ---
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < stars.length; i += 1) {
          const s = stars[i];
          const x1 = s.x * cy - s.z * sy;
          const z1 = s.x * sy + s.z * cy;
          const y1 = s.y * cp - z1 * sp;
          const z2 = s.y * sp + z1 * cp;
          const depth = z2 + camD;
          if (depth < S * 0.4) continue;
          const k = focal / depth;
          const x = cx + x1 * k;
          const y = cyy + y1 * k;
          if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
          const twinkle = 0.7 + 0.3 * Math.sin(time * 2.2 + s.phase);
          const c = starColors[s.tone];
          const rad = s.size * Math.min(1.6, k);
          const bright = i < BRIGHT_STARS;
          ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(bright ? 0.95 : 0.35 + 0.4 * twinkle) * clamp(k, 0.4, 1)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
          if (bright) {
            const glow = ctx.createRadialGradient(x, y, 0, x, y, rad * 9);
            glow.addColorStop(0, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0.35)`);
            glow.addColorStop(1, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0)`);
            ctx.fillStyle = glow;
            ctx.fillRect(x - rad * 9, y - rad * 9, rad * 18, rad * 18);
            // diffraction spikes
            const len = rad * (12 + 4 * twinkle);
            ctx.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0.4)`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(x - len, y);
            ctx.lineTo(x + len, y);
            ctx.moveTo(x, y - len);
            ctx.lineTo(x, y + len);
            ctx.stroke();
          }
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
