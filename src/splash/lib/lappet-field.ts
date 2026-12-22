import { startAnimationLoop } from "./animation";
import type { createSplashPalette } from "./color";
import { buildCubeMoireBands } from "./cube-moire-texture";
import { clamp, seededRandom } from "./math";

/**
 * The lappet field engine: the lappets volume effect (overlapping folded, veined bands) as one giant full-screen field.
 * Each band carries a palette colour; the field is drawn as soft contour patterns, ripples (from the pointer, and by
 * themselves) bend the field and light it, and particles flow along its contours.
 */

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Field resolution: one sample per `cell` px (bilinear in between). Chosen from the screen size to keep a frame's work constant. */
const CELL_MIN = 10;
const MAX_CELLS = 9000;
/** The picture is shaded per pixel at a fraction of the screen (at most this many pixels), then scaled up (soft and cheap). */
const SCALE_MAX = 0.36;
const MAX_SHADED_PIXELS = 95000;
/** Look controls. */
const DEFAULT_CONTOURS = 6.5; // contour lines per unit of field
const DEFAULT_SPEED = 0.55; // how fast the field evolves
const RIPPLE_EVERY = 2.6; // seconds between self-made ripples while nobody is touching it
const BAND_CUTOFF = 4.5; // a band is ignored where its falloff exceeds this (speed)

// Sine table: the per-pixel shading would otherwise spend its whole frame in Math.sin.
const LUT = 2048;
const SIN = new Float32Array(LUT);
for (let i = 0; i < LUT; i += 1) SIN[i] = Math.sin((i / LUT) * Math.PI * 2);
const K = LUT / (Math.PI * 2);
export const fsin = (x: number) => SIN[(x * K) & (LUT - 1)];
export const fcos = (x: number) => SIN[(x * K + LUT / 4) & (LUT - 1)];

type Rgb = [number, number, number];
type Ripple = { x: number; y: number; t0: number; amp: number; speed: number; width: number; life: number };
type Particle = { x: number; y: number; life: number; age: number; size: number; tone: number };

function parseRgb(input: string): Rgb {
  const [r, g, b] = input.split(",").map((s) => Number.parseFloat(s));
  return [r, g, b];
}

function smooth(e0: number, e1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}


export type Vec = { x: number; y: number };
export type Palette = ReturnType<typeof createSplashPalette>;

/** What makes one lappet field different from another. Everything is optional: no hooks = the Iridescence look. */
export type LappetFieldHooks = {
  /** Contour lines per unit of field. */
  contours?: number;
  /** How fast the field evolves. */
  speed?: number;
  /** Where the field is read from for a screen point: twist the space (a vortex) by writing the new point to `out`. `time` is real seconds. */
  warp?: (x: number, y: number, time: number, w: number, h: number, out: Vec) => void;
  /** A particle's velocity (px/s) at (x, y); the field's gradient there is given. Set `out.respawn` to send it back to `spawn`. */
  velocity?: (x: number, y: number, time: number, gx: number, gy: number, f: number, w: number, h: number, out: Vec & { respawn: boolean }) => void;
  /**
   * Per-pixel shading, replacing the default contour pattern: given the field value `f` at screen point (x, y), write
   * how lit the pixel is (`light`, 0..1) and an extra highlight (`glow`). `i` is the pixel's index of `n` (stable per
   * size, so per-pixel constants can be cached); `time` is real seconds.
   */
  shade?: (f: number, x: number, y: number, i: number, n: number, time: number, w: number, h: number, out: { light: number; glow: number }) => void;
  /** Where a particle (re)starts. */
  spawn?: (random: () => number, w: number, h: number, out: Vec) => void;
  /** Ripples (pointer and self-made). Default on. */
  ripples?: boolean;
};

/** Starts the field on `canvas`; returns the function that stops it. */
export function startLappetField(canvas: HTMLCanvasElement, palette: Palette, hooks: LappetFieldHooks = {}): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const CONTOURS = hooks.contours ?? DEFAULT_CONTOURS;
  const SPEED = hooks.speed ?? DEFAULT_SPEED;
  const useRipples = hooks.ripples !== false;
  const wout: Vec = { x: 0, y: 0 };
  const shaded = { light: 0, glow: 0 };
  const vel: Vec & { respawn: boolean } = { x: 0, y: 0, respawn: false };
  const sp: Vec = { x: 0, y: 0 };
  const spawn = (random: () => number, w: number, h: number, out: Vec) => {
    if (hooks.spawn) hooks.spawn(random, w, h, out);
    else {
      out.x = random() * w;
      out.y = random() * h;
    }
  };

  const tones: Rgb[] = [palette.primary, palette.secondary, palette.tertiary, palette.quaternary, palette.accent].map(parseRgb);
  const deep = parseRgb(palette.deep);
  const highlight = parseRgb(palette.highlight);

  let w = 0;
  let h = 0;
  let dpr = 1;
  let cell = CELL_MIN;
  let scale = SCALE_MAX;
  let gw = 0;
  let gh = 0;
  let pw = 0;
  let ph = 0;
  let bands = buildCubeMoireBands(1, 1);
  let bandTone: Rgb[] = [];
  let F = new Float32Array(0);
  let CR = new Float32Array(0);
  let CG = new Float32Array(0);
  let CB = new Float32Array(0);
  let off: HTMLCanvasElement | null = null;
  let offCtx: CanvasRenderingContext2D | null = null;
  let image: ImageData | null = null;
  let px32: Uint32Array | null = null;
  let colIdx = new Int32Array(0);
  let colW = new Float32Array(0);
  const ripples: Ripple[] = [];
  let particles: Particle[] = [];
  let nextRipple = 1;
  let lastPointer = { x: -1e9, y: -1e9, t: 0 };
  const random = seededRandom(4242);
  const bandCache = new Float32Array(64 * 8);

  const spawnRipple = (x: number, y: number, t: number, big: boolean) => {
    ripples.push({
      x,
      y,
      t0: t,
      amp: (big ? 70 : 38) * (Math.min(w, h) / 900 + 0.35),
      speed: (big ? 260 : 190) * (Math.min(w, h) / 900 + 0.35),
      width: (big ? 90 : 60) * (Math.min(w, h) / 900 + 0.35),
      life: big ? 5 : 4,
    });
    if (ripples.length > 7) ripples.shift();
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
    cell = Math.max(CELL_MIN, Math.sqrt((w * h) / MAX_CELLS));
    scale = Math.min(SCALE_MAX, Math.sqrt(MAX_SHADED_PIXELS / (w * h)));
    gw = Math.ceil(w / cell) + 2;
    gh = Math.ceil(h / cell) + 2;
    F = new Float32Array(gw * gh);
    CR = new Float32Array(gw * gh);
    CG = new Float32Array(gw * gh);
    CB = new Float32Array(gw * gh);
    pw = Math.max(2, Math.ceil(w * scale));
    ph = Math.max(2, Math.ceil(h * scale));
    off = document.createElement("canvas");
    off.width = pw;
    off.height = ph;
    offCtx = off.getContext("2d");
    image = offCtx ? offCtx.createImageData(pw, ph) : null;
    px32 = image ? new Uint32Array(image.data.buffer) : null;
    colIdx = new Int32Array(pw);
    colW = new Float32Array(pw);
    for (let x = 0; x < pw; x += 1) {
      const g = (x + 0.5) / scale / cell - 0.5 + 1; // grid is offset by one cell so edges interpolate
      const i = Math.max(0, Math.min(gw - 2, Math.floor(g)));
      colIdx[x] = i;
      colW[x] = clamp(g - i, 0, 1);
    }
    // a field of bands: more, and larger, than the single-body version
    bands = buildCubeMoireBands(w, h);
    bandTone = bands.map((_, i) => tones[(i + bands[i].hue) % tones.length]);
    const count = clamp(Math.round((w * h) / 4800), 120, 420);
    particles = Array.from({ length: count }, () => (spawn(random, w, h, sp), {
      x: sp.x,
      y: sp.y,
      life: 3 + random() * 5,
      age: random() * 4,
      size: 0.6 + random() * 1.5,
      tone: Math.floor(random() * tones.length),
    }));
  };

  const onMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    const now = performance.now() * 0.001;
    if (Math.hypot(x - lastPointer.x, y - lastPointer.y) > 50 && now - lastPointer.t > 0.12) {
      if (useRipples) spawnRipple(x, y, now * SPEED, false);
      lastPointer = { x, y, t: now };
      nextRipple = now * SPEED + RIPPLE_EVERY * 1.6; // someone is here: the field stays quiet by itself for a while
    }
  };
  const onDown = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (useRipples) spawnRipple(e.clientX - rect.left, e.clientY - rect.top, performance.now() * 0.001 * SPEED, true);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerdown", onDown);

  let lastMs = performance.now();

  const stopLoop = startAnimationLoop({
    visibilityTarget: canvas,
    frameBudgetMs: FRAME_INTERVAL_MS,
    onFrame(nowMs) {
      if (!w || !h || !image || !px32 || !offCtx || !off) return;
      const dt = clamp((nowMs - lastMs) * 0.001, 0, 0.1);
      lastMs = nowMs;
      const t = nowMs * 0.001 * SPEED;

      // Ripples: its own now and then, so it is alive without a pointer.
      if (useRipples && t > nextRipple) {
        spawnRipple(random() * w, random() * h, t, random() < 0.25);
        nextRipple = t + RIPPLE_EVERY * (0.6 + random() * 0.9);
      }
      for (let i = ripples.length - 1; i >= 0; i -= 1) if (t - ripples[i].t0 > ripples[i].life) ripples.splice(i, 1);

      // ---- 1. the field on a coarse grid: lappet bands (fold / flare / vein), warped and lit by ripples ----
      const nb = Math.min(bands.length, 64);
      for (let b = 0; b < nb; b += 1) {
        const band = bands[b];
        const o = b * 8;
        bandCache[o] = band.baseX + fsin(t * 0.1 * band.drift + band.phase * 0.8) * band.radius * 0.3;
        bandCache[o + 1] = band.baseY + fcos(t * 0.08 * band.drift + band.phase * 0.55) * band.radius * 0.24;
        bandCache[o + 2] = Math.cos(band.skew * 0.82);
        bandCache[o + 3] = Math.sin(band.skew * 0.82);
        bandCache[o + 4] = 1 / band.radius;
        bandCache[o + 5] = 1 / Math.max(1, band.radius * band.stretch);
      }
      for (let gy = 0; gy < gh; gy += 1) {
        const py0 = (gy - 1 + 0.5) * cell;
        for (let gx = 0; gx < gw; gx += 1) {
          const px0 = (gx - 1 + 0.5) * cell;
          // ripples bend the space the field is read from, and add a bright ring
          let qx = px0;
          let qy = py0;
          let ringGlow = 0;
          for (let r = 0; r < ripples.length; r += 1) {
            const rp = ripples[r];
            const age = t - rp.t0;
            const dx = px0 - rp.x;
            const dy = py0 - rp.y;
            const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
            const rad = rp.speed * age;
            const u = (d - rad) / rp.width;
            if (u > 3 || u < -3) continue;
            const fade = 1 - age / rp.life;
            const ring = Math.exp(-u * u) * fade * fade;
            const push = ring * rp.amp * fsin(u * 1.6);
            qx += (dx / d) * push;
            qy += (dy / d) * push;
            ringGlow += ring;
          }
          if (hooks.warp) {
            hooks.warp(qx, qy, nowMs * 0.001, w, h, wout);
            qx = wout.x;
            qy = wout.y;
          }

          let value = 0;
          let wr = 0;
          let wg = 0;
          let wb = 0;
          let ws = 0;
          for (let b = 0; b < nb; b += 1) {
            const o = b * 8;
            const dx = qx - bandCache[o];
            const dy = qy - bandCache[o + 1];
            const cosS = bandCache[o + 2];
            const sinS = bandCache[o + 3];
            const local = (dx * cosS - dy * sinS) * bandCache[o + 4];
            const cross = (dx * sinS + dy * cosS) * bandCache[o + 5];
            const fr2 = local * local * 0.5184 + cross * cross * 1.5376;
            if (fr2 > BAND_CUTOFF) continue;
            const band = bands[b];
            const f = Math.exp(-fr2 * 0.82) * band.boost;
            const fold = 0.5 + 0.5 * fsin(local * 4.8 + t * 0.28 + band.phase * 1.1);
            const flare = 0.5 + 0.5 * fcos(cross * 7.2 - t * 0.16 - band.phase * 0.6);
            const vein = fsin((local + cross) * Math.PI * 1.3 + t * 0.14 + band.phase);
            value += (fold * 0.42 + flare * 0.34 + Math.abs(vein) * 0.24) * f;
            const tone = bandTone[b];
            wr += tone[0] * f;
            wg += tone[1] * f;
            wb += tone[2] * f;
            ws += f;
          }
          const gi = gy * gw + gx;
          F[gi] = value + ringGlow * 0.55;
          if (ws > 1e-4) {
            CR[gi] = wr / ws;
            CG[gi] = wg / ws;
            CB[gi] = wb / ws;
          } else {
            // no band reaches here: a neutral mid tone (not black), so shading hooks that light this area don't show a stair-stepped edge
            CR[gi] = tones[0][0] * 0.7 + deep[0] * 0.3;
            CG[gi] = tones[0][1] * 0.7 + deep[1] * 0.3;
            CB[gi] = tones[0][2] * 0.7 + deep[2] * 0.3;
          }
        }
      }

      // ---- 2. per-pixel shading: contour patterning over the interpolated field ----
      const data = px32;
      const deepR = deep[0];
      const deepG = deep[1];
      const deepB = deep[2];
      const hiR = highlight[0];
      const hiG = highlight[1];
      const hiB = highlight[2];
      const inv = 1 / scale;
      for (let y = 0; y < ph; y += 1) {
        const g = (y + 0.5) * inv / cell - 0.5 + 1;
        const j = Math.max(0, Math.min(gh - 2, Math.floor(g)));
        const wy = clamp(g - j, 0, 1);
        const row0 = j * gw;
        const row1 = row0 + gw;
        const yAbs = (y + 0.5) * inv;
        for (let x = 0; x < pw; x += 1) {
          const i = colIdx[x];
          const wx = colW[x];
          const a = row0 + i;
          const b = row1 + i;
          const w00 = (1 - wx) * (1 - wy);
          const w10 = wx * (1 - wy);
          const w01 = (1 - wx) * wy;
          const w11 = wx * wy;
          const f = F[a] * w00 + F[a + 1] * w10 + F[b] * w01 + F[b + 1] * w11;
          const cr = CR[a] * w00 + CR[a + 1] * w10 + CR[b] * w01 + CR[b + 1] * w11;
          const cg = CG[a] * w00 + CG[a + 1] * w10 + CG[b] * w01 + CG[b + 1] * w11;
          const cb = CB[a] * w00 + CB[a + 1] * w10 + CB[b] * w01 + CB[b + 1] * w11;

          const xAbs = (x + 0.5) * inv;
          let light: number;
          let glow: number;
          if (hooks.shade) {
            hooks.shade(f, xAbs, yAbs, y * pw + x, pw * ph, nowMs * 0.001, w, h, shaded);
            light = shaded.light;
            glow = shaded.glow;
          } else {
            // contours of the field, with a slow moire shimmer riding across them
            const s = 0.5 + 0.5 * fsin(f * CONTOURS * Math.PI * 2 + t * 0.9);
            const ridge = s * s * s;
            const shimmer = 0.5 + 0.5 * fsin((xAbs + yAbs) * 0.05 + f * 9 - t * 1.4);
            const body = smooth(0.05, 1.1, f * 0.85);
            light = body * (0.22 + 0.55 * s + 0.23 * shimmer);
            glow = ridge * body * 0.55;
          }

          let r = deepR + (cr - deepR) * Math.min(1.1, light * 1.3) + hiR * glow * 0.35;
          let gg = deepG + (cg - deepG) * Math.min(1.1, light * 1.3) + hiG * glow * 0.35;
          let bb = deepB + (cb - deepB) * Math.min(1.1, light * 1.3) + hiB * glow * 0.35;
          r = r < 0 ? 0 : r > 255 ? 255 : r;
          gg = gg < 0 ? 0 : gg > 255 ? 255 : gg;
          bb = bb < 0 ? 0 : bb > 255 ? 255 : bb;
          data[y * pw + x] = (255 << 24) | ((bb | 0) << 16) | ((gg | 0) << 8) | (r | 0);
        }
      }
      offCtx.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(off, 0, 0, w, h);

      // ---- 3. particles: they ride the contours (perpendicular to the field's gradient) and are shoved by ripples ----
      ctx.globalCompositeOperation = "lighter";
      const speedPx = Math.min(w, h) * 0.05;
      for (const p of particles) {
        p.age += dt;
        if (p.age > p.life) {
          spawn(random, w, h, sp);
          p.x = sp.x;
          p.y = sp.y;
          p.age = 0;
          p.life = 3 + random() * 5;
        }
        const gx = clamp(Math.floor(p.x / cell) + 1, 1, gw - 2);
        const gy = clamp(Math.floor(p.y / cell) + 1, 1, gh - 2);
        const gi = gy * gw + gx;
        const dFx = F[gi + 1] - F[gi - 1];
        const dFy = F[gi + gw] - F[gi - gw];
        const mag = Math.hypot(dFx, dFy) + 0.02;
        if (hooks.velocity) {
          vel.respawn = false;
          hooks.velocity(p.x, p.y, nowMs * 0.001, dFx, dFy, F[gi], w, h, vel);
          p.x += vel.x * dt;
          p.y += vel.y * dt;
          if (vel.respawn) {
            spawn(random, w, h, sp);
            p.x = sp.x;
            p.y = sp.y;
          }
        } else {
          // default: ride the contours (perpendicular to the field's gradient)
          p.x += (-dFy / mag) * speedPx * dt * (0.4 + Math.min(1.2, F[gi] * 0.5));
          p.y += (dFx / mag) * speedPx * dt * (0.4 + Math.min(1.2, F[gi] * 0.5));
        }
        for (let r = 0; r < ripples.length; r += 1) {
          const rp = ripples[r];
          const age = t - rp.t0;
          const dx = p.x - rp.x;
          const dy = p.y - rp.y;
          const d = Math.hypot(dx, dy) + 0.001;
          const u = (d - rp.speed * age) / rp.width;
          if (u > 2.5 || u < -2.5) continue;
          const kick = Math.exp(-u * u) * (1 - age / rp.life) * rp.amp * 2.2 * dt;
          p.x += (dx / d) * kick;
          p.y += (dy / d) * kick;
        }
        if (p.x < -4) p.x += w + 8;
        else if (p.x > w + 4) p.x -= w + 8;
        if (p.y < -4) p.y += h + 8;
        else if (p.y > h + 4) p.y -= h + 8;
        const life = Math.sin((p.age / p.life) * Math.PI);
        const a = clamp(0.12 + F[gi] * 0.22, 0, 0.7) * life;
        ctx.fillStyle = `rgba(${(CR[gi] * 0.5 + hiR * 0.5) | 0},${(CG[gi] * 0.5 + hiG * 0.5) | 0},${(CB[gi] * 0.5 + hiB * 0.5) | 0},${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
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
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
  };
}
