"use client";

// The audio engine's hooks: one <audio> element per hook (streams, seeks, no extra dependency), peaks as state,
// and the theme colours the canvases draw with. The plain parts are in ./engine.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { loadPeaks, type CanvasColors, type Peaks, type PeaksStatus } from "./engine";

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
