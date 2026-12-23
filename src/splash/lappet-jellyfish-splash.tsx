"use client";

import * as React from "react";

import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { buildCubeMoireBands, type CubeMoireBand } from "./lib/cube-moire-texture";
import { clamp, rgba, seededRandom } from "./lib/math";

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
/** Jelly bodies are rendered per pixel at this fraction of screen resolution, then scaled up (soft, and cheap). */
const RENDER_SCALE = 0.55;

type Palette = ReturnType<typeof createSplashPalette>;
type Rgb = { r: number; g: number; b: number };
type ParsedPalette = { primary: Rgb; secondary: Rgb; highlight: Rgb; deep: Rgb };

const COLOR_CYCLE = 0.045; // palette steps per second: each jellyfish slowly drifts through the palette's colours

type Jelly = {
  x: number;
  y: number;
  depth: number; // 0 near … 1 far
  bw: number; // bell half-width
  phase: number;
  speed: number; // pulse rate (rad/s)
  rise: number; // bob amplitude (px)
  drift: number;
  colorIndex: number;
  hx: number; // home position (a weak spring keeps them spread out)
  hy: number;
  vx: number; // smoothed velocity (px/s)
  vy: number;
  flow: number[]; // smoothed local sideways current sampled down the whole body (BODY_SAMPLES points, crown to tail)
  drag: number; // local sideways velocity of the bell through the water (px/s)
  tilt: number; // radians clockwise: tentacles trail toward the lower left
  // Local pixel space the body is rendered in.
  boxW: number;
  boxH: number;
  cx: number;
  cy: number;
  tentacleLength: number;
  bands: CubeMoireBand[];
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  image: ImageData;
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}
function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function parseRgb(input: string): Rgb {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return { r, g, b };
}

// ---- the water: a moving, swirling current (stream function, so it circulates instead of pooling) ----

const WAVES = [
  { kx: 0.0105, ky: 0.0062, w: 0.21, p: 0.4, a: 1.0 },
  { kx: -0.0071, ky: 0.0123, w: -0.17, p: 2.1, a: 0.85 },
  { kx: 0.0044, ky: -0.0092, w: 0.13, p: 4.3, a: 0.7 },
  { kx: 0.0215, ky: 0.0148, w: 0.29, p: 1.2, a: 0.34 }, // small eddies, so the body can bend into an S
];
const BODY_SAMPLES = 8;
const bend = new Float32Array(BODY_SAMPLES);
const flowOut = { x: 0, y: 0 };
/** Current velocity (px/s) at a screen point. */
function sampleFlow(x: number, y: number, t: number, strength: number) {
  let vx = 0;
  let vy = 0;
  for (const wv of WAVES) {
    const c = Math.cos(wv.kx * x + wv.ky * y + wv.w * t * 6 + wv.p) * wv.a;
    vx += wv.ky * c;
    vy -= wv.kx * c;
  }
  flowOut.x = vx * strength;
  flowOut.y = vy * strength;
  return flowOut;
}

// ---- the lappets volume study effect (field, spine, bell, tone) ----

function sampleLappetField(bands: CubeMoireBand[], x: number, y: number, t: number) {
  let value = 0;
  for (let i = 0; i < bands.length; i += 1) {
    const band = bands[i];
    const cx = band.baseX + Math.sin(t * 0.1 + band.phase * 0.8) * band.radius * 0.16;
    const cy = band.baseY + Math.cos(t * 0.08 + band.phase * 0.55) * band.radius * 0.12;
    const dx = x - cx;
    const dy = y - cy;
    const cosS = Math.cos(band.skew * 0.82);
    const sinS = Math.sin(band.skew * 0.82);
    const local = (dx * cosS - dy * sinS) / band.radius;
    const cross = (dx * sinS + dy * cosS) / Math.max(1, band.radius * band.stretch);
    const fieldRadius = Math.hypot(local * 0.72, cross * 1.24);
    const field = Math.exp(-(fieldRadius * fieldRadius) * 0.82);
    const fold = 0.5 + 0.5 * Math.sin(local * 4.8 + t * 0.28 + band.phase * 1.1);
    const flare = 0.5 + 0.5 * Math.cos(cross * 7.2 - t * 0.16 - band.phase * 0.6);
    const vein = Math.sin((local + cross) * Math.PI * 1.3 + t * 0.14 + band.phase);
    value += (fold * 0.42 + flare * 0.34 + Math.abs(vein) * 0.24) * field * band.boost;
  }
  const sweep =
    0.06 * Math.sin(x * 0.0021 + t * 0.2) + 0.05 * Math.cos(y * 0.002 + t * 0.15) + 0.04 * Math.sin((x - y) * 0.0016 + t * 0.1);
  return value + sweep;
}

const FOLLOW = 1.8; // seconds of current the tentacles trail by
const SPINE_SEGMENTS = 48;
const spineX = new Float32Array(SPINE_SEGMENTS + 1);
const spineY = new Float32Array(SPINE_SEGMENTS + 1);

function buildSpine(centerX: number, originY: number, length: number, sway: number, frill: number, seed: number, t: number) {
  for (let i = 0; i <= SPINE_SEGMENTS; i += 1) {
    const u = i / SPINE_SEGMENTS;
    const taper = 1 - u * 0.92;
    const curlA = Math.sin(u * Math.PI * 2.35 + t * 0.78 + seed * 1.25) * sway * taper;
    const curlB = Math.cos(u * Math.PI * 5.4 + t * 0.62 + seed * 1.9) * frill * taper;
    const curlC = Math.sin(u * Math.PI * 8.8 + t * 0.29 + seed * 0.8) * frill * 0.35 * taper;
    const drift = Math.cos(u * Math.PI * 1.05 + t * 0.4 + seed) * sway * 0.22;
    spineX[i] = centerX + curlA + curlB * 0.45 + curlC * 0.3 + drift;
    spineY[i] = originY + length * u;
  }
}

let spineMidX = 0;
function sampleSpineX(u: number) {
  const c = clamp01(u) * SPINE_SEGMENTS;
  const i = Math.floor(c);
  const n = Math.min(SPINE_SEGMENTS, i + 1);
  const m = c - i;
  spineMidX = spineX[i] * (1 - m) + spineX[n] * m;
  return spineMidX;
}

const tone: Rgb = { r: 0, g: 0, b: 0 };
function computeTone(p: ParsedPalette, field: number, density: number, t: number) {
  const bT = clamp01(0.16 + density * 0.28);
  const baseR = p.deep.r + (p.primary.r - p.deep.r) * bT;
  const baseG = p.deep.g + (p.primary.g - p.deep.g) * bT;
  const baseB = p.deep.b + (p.primary.b - p.deep.b) * bT;
  const lT = clamp01(0.22 + field * 0.2);
  const liftR = baseR + (p.secondary.r - baseR) * lT;
  const liftG = baseG + (p.secondary.g - baseG) * lT;
  const liftB = baseB + (p.secondary.b - baseB) * lT;
  const tT = clamp01(0.1 + t * 0.08 + density * 0.1);
  tone.r = liftR + (p.highlight.r - liftR) * tT;
  tone.g = liftG + (p.highlight.g - liftG) * tT;
  tone.b = liftB + (p.highlight.b - liftB) * tT;
  return tone;
}

/** The palette's colours, in a ring, that every jellyfish drifts around (each starts at its own place). */
function buildRing(palette: Palette): Rgb[] {
  return [palette.primary, palette.secondary, palette.tertiary, palette.quaternary, palette.accent, palette.secondary].map(parseRgb);
}

function ringColor(ring: Rgb[], pos: number, out: Rgb) {
  const n = ring.length;
  const f = ((pos % n) + n) % n;
  const i = Math.floor(f);
  const a = ring[i];
  const b = ring[(i + 1) % n];
  const m = f - i;
  const e = m * m * (3 - 2 * m);
  out.r = a.r + (b.r - a.r) * e;
  out.g = a.g + (b.g - a.g) * e;
  out.b = a.b + (b.b - a.b) * e;
}

/** Renders one jellyfish body into its own offscreen canvas (local space), exactly the study's per-pixel effect. */
function renderBody(j: Jelly, time: number, pulse: number, parsed: ParsedPalette, gain: number, ring: Rgb[], at: number) {
  const data = j.image.data;
  data.fill(0);
  const bw = j.bw * 1.35; // study's bellWidth
  const bellWidth = bw * (1 - 0.22 * pulse);
  const bellHeight = bw * 0.69 * (1 + 0.28 * pulse);
  const tentacleLength = j.tentacleLength;
  const centerX = j.cx;
  const centerY = j.cy;
  const bands = j.bands;
  const t = time + j.phase * 3;

  buildSpine(centerX, centerY + bellHeight * 0.02, bellHeight * 2.6, bellWidth * 0.32, bellWidth * 0.18, 0.26 + j.phase, t);
  // The whole body (bell and tentacles) is drawn along a curve the water bends: the current sampled down its
  // length, relative to the bell, shifts each height sideways; the bell's motion through the water drags the tail.
  const totalLen = tentacleLength + bellHeight * 1.4;
  const uRef = (bellHeight * 1.2) / totalLen;
  const refPos = uRef * (BODY_SAMPLES - 1);
  const ri = Math.min(BODY_SAMPLES - 2, Math.floor(refPos));
  const fRef = j.flow[ri] * (1 - (refPos - ri)) + j.flow[ri + 1] * (refPos - ri);
  const maxBend = bw * 1.1;
  for (let k = 0; k < BODY_SAMPLES; k += 1) {
    const uk = k / (BODY_SAMPLES - 1);
    const behind = Math.max(0, uk - uRef);
    const off = (j.flow[k] - fRef) * FOLLOW - j.drag * behind * behind * FOLLOW * 2.2;
    bend[k] = Math.max(-maxBend, Math.min(maxBend, off));
  }

  const w = j.image.width;
  const h = j.image.height;
  const inv = 1 / RENDER_SCALE;
  const bellCenterY = centerY - bellHeight * 0.34;

  for (let y = 0; y < h; y += 1) {
    const yAbs = (y + 0.5) * inv;
    const u = clamp01((yAbs - (centerY - bellHeight * 1.2)) / (tentacleLength + bellHeight * 1.4));
    const bp = u * (BODY_SAMPLES - 1);
    const bi = Math.min(BODY_SAMPLES - 2, Math.floor(bp));
    const bendX = bend[bi] + (bend[bi + 1] - bend[bi]) * smoothstep(0, 1, bp - bi);
    const midX = sampleSpineX(u) + bendX;
    const field = sampleLappetField(bands, midX, yAbs, t);

    const bellT = clamp01((yAbs - (centerY - bellHeight * 1.1)) / (bellHeight * 1.7));
    const bellWidthAtY = bellWidth * (0.28 + 0.82 * Math.sin(bellT * Math.PI * 0.5)) * (1 + field * 0.12);
    const bellShape = 1 - smoothstep(0.45, 1.1, Math.abs((yAbs - bellCenterY) / Math.max(1, bellHeight)));
    const yTerm = (yAbs - bellCenterY) / Math.max(1, bellHeight * 0.92);
    const tail = 1 - smoothstep(0.55, 1.0, (yAbs - centerY) / (tentacleLength * 1.05));
    const tentWidth = Math.max(1, bellWidth * (0.18 + (1 - u) * 0.52 + field * 0.1));

    for (let x = 0; x < w; x += 1) {
      const xAbs = (x + 0.5) * inv;
      const dxBell = (xAbs - centerX - bendX) / Math.max(1, bellWidthAtY);
      const bell = 1 - smoothstep(0.5, 1.08, Math.hypot(dxBell * 0.96, yTerm));
      const dx = xAbs - midX;
      const tentacle = u > 0.18 ? 1 - smoothstep(0.38, 1.0, Math.abs(dx) / tentWidth) : 0;
      if (bell <= 0 && tentacle <= 0) continue;

      const flowA = Math.sin(dx * 0.1 - t * 2.2 + u * 6.2 + field * 2.1);
      const flowB = Math.cos((dx + yAbs) * 0.055 + t * 1.3 - u * 8.4);
      const flowC = Math.sin(dx * 0.07 + yAbs * 0.03 + t * 0.9 + field);
      const strand = 0.5 + 0.5 * Math.sin(flowA * 1.35 + flowB * 0.9 + flowC * 1.1);
      const body = Math.max(bell * (0.95 - u * 0.15), tentacle * tail * (0.7 + 0.3 * strand));
      if (body <= 0.01) continue;

      const opacityBase = u < 0.28 ? 0.12 : 0.06;
      const alpha = body * (opacityBase + field * 0.16) * (0.72 + 0.28 * strand) * (0.82 + 0.18 * bellShape) * gain;
      if (alpha <= 0.008) continue;

      // The body is a volume: a dome for the bell, a round cord for each tentacle. Work out the surface normal
      // at this pixel, wrap the texture around it (so the moire foreshortens toward the edges instead of lying
      // flat), and light it from the top right with a denser, brighter limb where we look through more jelly.
      const fromBell = bell * (0.95 - u * 0.15) >= tentacle * tail * (0.7 + 0.3 * strand);
      let nx: number;
      let ny: number;
      let texX: number;
      let texY: number;
      if (fromBell) {
        let bx = dxBell * 0.96;
        let by = yTerm;
        const rr = Math.hypot(bx, by);
        if (rr > 0.98) {
          bx *= 0.98 / rr;
          by *= 0.98 / rr;
        }
        nx = bx;
        ny = by;
        const nzb = Math.sqrt(Math.max(0.0001, 1 - nx * nx - ny * ny));
        const rad = bellWidth * 0.95;
        texX = Math.atan2(nx, nzb) * rad;
        texY = bellCenterY + Math.asin(ny) * rad;
      } else {
        nx = Math.max(-0.98, Math.min(0.98, dx / tentWidth));
        ny = 0;
        texX = Math.asin(nx) * tentWidth;
        texY = yAbs;
      }
      const nz = Math.sqrt(Math.max(0.0001, 1 - nx * nx - ny * ny));
      const lit = 0.4 + 0.95 * Math.max(0, 0.45 * nx - 0.55 * ny + 0.7 * nz);
      const limb = 1 + 1.0 * (1 - nz) * (1 - nz);

      // Multicoloured: two crossing waves (on the wrapped surface) make a moire; where it peaks or cancels picks
      // the colour from the palette ring, so every body is patterned in several colours that shift as it moves.
      const moire = Math.sin(texX * 0.09 + texY * 0.045 + t * 1.1 + field * 1.6) * Math.sin(texX * 0.047 - texY * 0.083 - t * 0.8 + u * 3);
      const pos = at + moire * 2.3 + u * 1.6 + field * 1.4;
      ringColor(ring, pos, parsed.primary);
      ringColor(ring, pos + 1.3, parsed.secondary);
      const c = computeTone(parsed, field, 0.32 + 0.68 * Math.max(strand, field), u);
      const idx = (y * w + x) * 4;
      data[idx] = Math.min(255, c.r * lit);
      data[idx + 1] = Math.min(255, c.g * lit);
      data[idx + 2] = Math.min(255, c.b * lit);
      data[idx + 3] = Math.min(255, Math.round(alpha * limb * 255));
    }
  }
  j.ctx.putImageData(j.image, 0, 0);
}

function buildJellies(width: number, height: number, paletteSize: number) {
  const random = seededRandom(Math.round(width * 17 + height * 29));
  const base = Math.min(width, height);
  // A sea, not a row: a jittered grid over the whole viewport (a little past its edges), one jellyfish per cell.
  const wanted = clamp(Math.round(Math.sqrt(width * height) / 125), 7, 16);
  const cols = Math.max(2, Math.round(Math.sqrt((wanted * width) / height)));
  const rows = Math.max(2, Math.ceil(wanted / cols));
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = (-0.04 + 1.08 * ((c + 0.5 + (random() - 0.5) * 0.7) / cols)) * width;
      const cy = (-0.04 + 1.08 * ((r + 0.5 + (random() - 0.5) * 0.7) / rows)) * height;
      cells.push([cx, cy]);
    }
  }
  const jellies: Jelly[] = [];
  for (const [bodyX, bodyY] of cells) {
    const diag = clamp((bodyX / width + (1 - bodyY / height)) / 2, 0, 1);
    const depth = clamp(1 - diag + (random() - 0.5) * 0.5, 0, 1);
    const scale = 1 - depth * 0.55;
    const bw = base * (0.075 + random() * 0.045) * scale;
    const study = bw * 1.35;
    const tentacleLength = study * (3.1 + random() * 1.4);
    const tilt = 0.55 + (random() - 0.5) * 0.2;
    // The anchor is the bell; the body hangs down the tilted axis, so place the anchor so the BODY's middle sits on the cell.
    const hang = tentacleLength * 0.42;
    const px = bodyX + Math.sin(tilt) * hang;
    const py = bodyY - Math.cos(tilt) * hang;
    const boxW = Math.ceil(study * 4.4);
    const boxTop = study * 0.69 * 1.6;
    const boxH = Math.ceil(boxTop + tentacleLength * 1.05);
    const pw = Math.max(1, Math.ceil(boxW * RENDER_SCALE));
    const ph = Math.max(1, Math.ceil(boxH * RENDER_SCALE));
    const canvas = document.createElement("canvas");
    canvas.width = pw;
    canvas.height = ph;
    const ctx = canvas.getContext("2d")!;
    jellies.push({
      x: px,
      y: py,
      hx: px,
      hy: py,
      vx: 0,
      vy: 0,
      flow: new Array(BODY_SAMPLES).fill(0),
      drag: 0,
      depth,
      bw,
      phase: random() * Math.PI * 2,
      speed: 0.6 + random() * 0.5,
      rise: height * (0.04 + random() * 0.05) * scale,
      drift: 0.05 + random() * 0.07,
      colorIndex: random() * paletteSize,
      tilt,
      boxW,
      boxH,
      cx: boxW / 2,
      cy: boxTop,
      tentacleLength,
      bands: buildCubeMoireBands(boxW, boxH),
      canvas,
      ctx,
      image: ctx.createImageData(pw, ph),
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

const jellyColors: ParsedPalette = { primary: { r: 0, g: 0, b: 0 }, secondary: { r: 0, g: 0, b: 0 }, highlight: { r: 0, g: 0, b: 0 }, deep: { r: 0, g: 0, b: 0 } };

export function LappetJellyfishSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);
  const ring = React.useMemo(() => buildRing(palette), [palette]);
  const parsed = React.useMemo<ParsedPalette>(
    () => ({ primary: parseRgb(palette.primary), secondary: parseRgb(palette.secondary), highlight: parseRgb(palette.highlight), deep: parseRgb(palette.deep) }),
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
    let lastMs = performance.now();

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
      jellies = buildJellies(w, h, 6);
      backdrop = renderBackdrop(w, h, palette);
    };

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: FRAME_INTERVAL_MS,
      onFrame(nowMs) {
        if (!w || !h || !backdrop) return;
        const time = nowMs * 0.001;
        const dt = clamp((nowMs - lastMs) * 0.001, 0, 0.1);
        lastMs = nowMs;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(backdrop, 0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        const strength = Math.min(w, h) * 3.2;
        for (const j of jellies) {
          const p = time * j.speed + j.phase;
          // Pulse: the bell squeezes (c→1) and thrusts along its axis, then relaxes and sinks.
          const c = Math.pow(Math.max(0, Math.sin(p)), 1.4);
          const gain = 1.7 * clamp(1 - j.depth * 0.55, 0.35, 1);
          const cosT = Math.cos(j.tilt);
          const sinT = Math.sin(j.tilt);
          const axisX = Math.sin(j.tilt); // "up the body" in screen space
          const axisY = -Math.cos(j.tilt);
          const thrust = (Math.sin(p - 0.9) * 0.5 + 0.5) * j.rise * 0.9;

          // The water carries it: advect through the current (+ the pulse's own thrust, + a weak pull home).
          const cur = sampleFlow(j.x, j.y, time, strength);
          const tvx = cur.x + axisX * thrust + (j.hx - j.x) * 0.15;
          const tvy = cur.y + axisY * thrust + (j.hy - j.y) * 0.15;
          j.vx += (tvx - j.vx) * Math.min(1, dt * 1.6);
          j.vy += (tvy - j.vy) * Math.min(1, dt * 1.6);
          j.x += j.vx * dt;
          j.y += j.vy * dt;
          const margin = j.boxH * 0.5;
          if (j.x < -margin) j.x += w + margin * 2;
          else if (j.x > w + margin) j.x -= w + margin * 2;
          if (j.y < -margin) j.y += h + margin * 2;
          else if (j.y > h + margin) j.y -= h + margin * 2;

          // Current down the whole body (screen space), expressed sideways in the body's frame.
          const study = j.bw * 1.35;
          const topLen = study * 0.69 * 1.2;
          const totalLen = j.tentacleLength + study * 0.69 * 1.4;
          for (let k = 0; k < BODY_SAMPLES; k += 1) {
            const d = (k / (BODY_SAMPLES - 1)) * totalLen - topLen; // down the body from the bell's anchor
            const f = sampleFlow(j.x - axisX * d, j.y - axisY * d, time, strength);
            const local = f.x * cosT + f.y * sinT; // component across the axis
            j.flow[k] += (local - j.flow[k]) * Math.min(1, dt * 2.2);
          }
          const dragLocal = j.vx * cosT + j.vy * sinT;
          j.drag += (dragLocal - j.drag) * Math.min(1, dt * 1.2);

          // multicoloured: this jellyfish's own place on the palette ring, drifting with time
          const at = j.colorIndex + time * COLOR_CYCLE * (0.7 + (j.phase % 1) * 0.6);
          jellyColors.highlight = parsed.highlight;
          jellyColors.deep = parsed.deep;
          renderBody(j, time * 0.5, c, jellyColors, gain, ring, at);
          // The camera looks diagonally down from the top right: the body's axis is tilted and foreshortened.
          const lean = clamp(j.flow[0] / (strength * 0.02), -1, 1) * 0.12;
          ctx.save();
          ctx.translate(j.x, j.y);
          ctx.rotate(j.tilt + lean);
          ctx.scale(1, 0.88);
          ctx.drawImage(j.canvas, -j.cx, -j.cy, j.boxW, j.boxH);
          ctx.restore();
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
  }, [palette, parsed, ring]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden" />;
}
