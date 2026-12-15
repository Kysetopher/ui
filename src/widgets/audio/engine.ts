// The audio engine's plain parts (no React): time format, waveform peaks (decoded in the browser, or a cheap
// pattern from a seed) and canvas setup. Safe to import on a server; the hooks live in ./hooks.

/** "3:07", or "1:02:09" past an hour. */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds % 60);
  const m = Math.floor(seconds / 60) % 60;
  const h = Math.floor(seconds / 3600);
  const ss = s.toString().padStart(2, "0");
  return h ? `${h}:${m.toString().padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Peaks

/** Loudness (0..1) in evenly spaced buckets across a whole track. */
export type Peaks = Float32Array;

function hashSeed(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) || 1;
}

/** A plausible-looking waveform made up from a string (a track id): free, instant, the same every time. Not real audio. */
export function seededPeaks(seed: string, count = 512): Peaks {
  const k = hashSeed(seed);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const slow = Math.sin(t * Math.PI * (1.2 + (k % 5) * 0.22));
    const fast = Math.sin(t * Math.PI * (8 + (k % 7)));
    const ripple = Math.cos((t + (k % 97) / 97) * Math.PI * 22);
    const micro = Math.sin((t + (k % 71) / 71) * Math.PI * 76);
    out[i] = Math.max(0.08, Math.min(0.95, 0.48 + slow * 0.2 + fast * 0.12 + ripple * 0.07 + micro * 0.045));
  }
  return out;
}

/** The loudest value in each of `n` equal slices of `peaks[from..to)` (fractional bucket indices). */
export function resample(peaks: ArrayLike<number>, from: number, to: number, n: number): Float32Array {
  const out = new Float32Array(Math.max(0, n));
  const span = (to - from) / n;
  for (let i = 0; i < n; i += 1) {
    const a = from + i * span;
    const ia = Math.max(0, Math.floor(a));
    const ib = Math.min(peaks.length, Math.max(ia + 1, Math.ceil(a + span)));
    let m = 0;
    for (let j = ia; j < ib; j += 1) if (peaks[j] > m) m = peaks[j];
    out[i] = m;
  }
  return out;
}

const peakCache = new Map<string, Promise<Peaks>>();

async function decodePeaks(src: string): Promise<Peaks> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const bytes = await res.arrayBuffer();
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  let audio: AudioBuffer;
  try {
    audio = await ctx.decodeAudioData(bytes);
  } finally {
    void ctx.close();
  }
  // ~10 ms per bucket: fine enough to find a click or a clipped syllable when zoomed in.
  const n = Math.max(256, Math.min(30000, Math.round(audio.duration * 100)));
  const out = new Float32Array(n);
  const per = audio.length / n;
  for (let ch = 0; ch < audio.numberOfChannels; ch += 1) {
    const data = audio.getChannelData(ch);
    for (let i = 0; i < n; i += 1) {
      const end = Math.min(data.length, Math.floor((i + 1) * per));
      let m = out[i];
      for (let j = Math.floor(i * per); j < end; j += 1) {
        const v = data[j] < 0 ? -data[j] : data[j];
        if (v > m) m = v;
      }
      out[i] = Math.min(1, m);
    }
  }
  return out;
}

/** Real peaks of an audio file, decoded in the browser once per `src` (downloads the whole file; a cross-origin `src` needs CORS). */
export function loadPeaks(src: string): Promise<Peaks> {
  let p = peakCache.get(src);
  if (!p) {
    p = decodePeaks(src);
    p.catch(() => peakCache.delete(src));
    peakCache.set(src, p);
    if (peakCache.size > 24) peakCache.delete(peakCache.keys().next().value!);
  }
  return p;
}

export type PeaksStatus = "idle" | "loading" | "ready" | "error";

// ---------------------------------------------------------------------------------------------------------------
// Canvas helpers

export type CanvasColors = { foreground: string; muted: string; primary: string; selection: string; border: string };

/** Size a canvas for crisp drawing at the screen's pixel ratio and return its 2D context in CSS pixels. */
export function prepareCanvas(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D | null {
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * dpr)) canvas.width = Math.round(width * dpr);
  if (canvas.height !== Math.round(height * dpr)) canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}
