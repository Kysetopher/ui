// The audio engine behind every @chris/ui/audio component: one <audio> element per hook (streams, seeks, no
// extra dependency), peaks for the waveforms (real ones decoded in the browser, or a cheap pattern from a seed),
// and the theme colours the canvases draw with.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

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
// Playback

/** Only one sound plays at a time across the app: starting one pauses whichever was playing. */
let active: HTMLAudioElement | null = null;

export type AudioElementState = {
  playing: boolean;
  /** Seconds. */
  time: number;
  /** Seconds; 0 until the file's metadata has loaded. */
  duration: number;
  /** Waiting for data (first load, or a seek past what's buffered). */
  loading: boolean;
  error: boolean;
};

export type AudioElementControls = {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** Jump to a time in seconds. */
  seek: (seconds: number) => void;
};

/**
 * Plays `src` through a private <audio> element. `time` updates ~12 times a second while playing (enough for a
 * smooth playhead without re-rendering every frame). Changing `src` loads the new file; with `autoPlay` it starts
 * playing as soon as it can. `null` unloads.
 */
export function useAudioElement(
  src: string | null,
  { autoPlay = false, onEnded }: { autoPlay?: boolean; onEnded?: () => void } = {},
): AudioElementState & AudioElementControls {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<AudioElementState>({ playing: false, time: 0, duration: 0, loading: false, error: false });
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  // One element for the hook's lifetime.
  if (!ref.current && typeof Audio !== "undefined") ref.current = new Audio();

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const set = (patch: Partial<AudioElementState>) => setState((s) => ({ ...s, ...patch }));
    const onPlay = () => set({ playing: true });
    const onPause = () => set({ playing: false, time: a.currentTime });
    const onMeta = () => set({ duration: Number.isFinite(a.duration) ? a.duration : 0 });
    const onTime = () => set({ time: a.currentTime });
    const onWaiting = () => set({ loading: true });
    const onReady = () => set({ loading: false });
    const onError = () => set({ error: true, loading: false, playing: false });
    const onEnd = () => {
      set({ playing: false });
      onEndedRef.current?.();
    };
    const events: [string, () => void][] = [
      ["play", onPlay], ["pause", onPause], ["loadedmetadata", onMeta], ["durationchange", onMeta], ["seeked", onTime],
      ["waiting", onWaiting], ["canplay", onReady], ["playing", onReady], ["error", onError], ["ended", onEnd],
    ];
    events.forEach(([e, f]) => a.addEventListener(e, f));
    return () => {
      events.forEach(([e, f]) => a.removeEventListener(e, f));
      a.pause();
      if (active === a) active = null;
    };
  }, []);

  const play = useCallback(() => {
    const a = ref.current;
    if (!a || !a.src) return;
    if (active && active !== a) active.pause();
    active = a;
    void a.play().catch(() => setState((s) => ({ ...s, playing: false })));
  }, []);
  const pause = useCallback(() => ref.current?.pause(), []);
  const toggle = useCallback(() => (ref.current?.paused ? play() : pause()), [play, pause]);
  const seek = useCallback((seconds: number) => {
    const a = ref.current;
    if (!a) return;
    const d = Number.isFinite(a.duration) ? a.duration : Infinity;
    a.currentTime = Math.max(0, Math.min(d, seconds));
    setState((s) => ({ ...s, time: a.currentTime }));
  }, []);

  // Load a new file.
  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    a.pause();
    setState({ playing: false, time: 0, duration: 0, loading: !!src, error: false });
    if (!src) {
      a.removeAttribute("src");
      a.load();
      return;
    }
    a.preload = autoPlay ? "auto" : "metadata";
    a.src = src;
    if (autoPlay) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // Playhead while playing (timeupdate alone only fires ~4 times a second).
  useEffect(() => {
    if (!state.playing) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last >= 80 && ref.current) {
        last = now;
        const t = ref.current.currentTime;
        setState((s) => (s.time === t ? s : { ...s, time: t }));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state.playing]);

  return { ...state, play, pause, toggle, seek };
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

/** `loadPeaks` as a hook. Does nothing while `src` is null. */
export function useAudioPeaks(src: string | null | undefined): { peaks: Peaks | null; status: PeaksStatus } {
  const [state, setState] = useState<{ src?: string | null; peaks: Peaks | null; status: PeaksStatus }>({ peaks: null, status: "idle" });
  useEffect(() => {
    if (!src) return setState({ src, peaks: null, status: "idle" });
    let live = true;
    setState({ src, peaks: null, status: "loading" });
    loadPeaks(src).then(
      (peaks) => live && setState({ src, peaks, status: "ready" }),
      () => live && setState({ src, peaks: null, status: "error" }),
    );
    return () => {
      live = false;
    };
  }, [src]);
  return state.src === src ? state : { peaks: null, status: src ? "loading" : "idle" };
}

// ---------------------------------------------------------------------------------------------------------------
// Canvas helpers

export type CanvasColors = { foreground: string; muted: string; primary: string; selection: string; border: string };

const COLOR_VARS: Record<keyof CanvasColors, string> = {
  foreground: "--color-foreground",
  muted: "--color-muted-foreground",
  primary: "--color-primary",
  selection: "--color-selection",
  border: "--color-border",
};

function readColors(host: HTMLElement): CanvasColors {
  const probe = document.createElement("span");
  probe.style.display = "none";
  host.appendChild(probe);
  const out = {} as CanvasColors;
  for (const [k, v] of Object.entries(COLOR_VARS) as [keyof CanvasColors, string][]) {
    probe.style.color = `var(${v})`;
    out[k] = getComputedStyle(probe).color;
  }
  probe.remove();
  return out;
}

/** The theme's colours as values a canvas understands; follows theme switches (`data-theme`, class or style on <html>). */
export function useCanvasColors(host: RefObject<HTMLElement | null>): CanvasColors | null {
  const [colors, setColors] = useState<CanvasColors | null>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const update = () => setColors(readColors(el));
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener("change", update);
    return () => {
      mo.disconnect();
      mq?.removeEventListener("change", update);
    };
  }, [host]);
  return colors;
}

/** The element's CSS width in px, kept current. */
export function useWidth(el: RefObject<HTMLElement | null>): number {
  const [w, setW] = useState(0);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(node);
    return () => ro.disconnect();
  }, [el]);
  return w;
}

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
