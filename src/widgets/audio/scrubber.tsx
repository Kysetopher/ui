"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../../primitives/action/button";
import { Slider } from "../../primitives/form/slider";
import { formatTime, prepareCanvas, resample, seededPeaks, type Peaks } from "./engine";
import { useAudioPeaks, useCanvasColors, useWidth } from "./hooks";

export type ScrubberVariant = "line" | "bars" | "waveform";

export type AudioScrubberProps = {
  /**
   * - `line`: a plain seek bar (no waveform).
   * - `bars`: compact waveform bars, played part lit (default).
   * - `waveform`: tall detailed trace; click to seek, drag across a stretch to zoom into it (finding one glitch).
   */
  variant?: ScrubberVariant;
  /** Seconds. */
  time: number;
  /** Seconds. */
  duration: number;
  onSeek: (seconds: number) => void;
  /** Ready-made peaks (e.g. computed on a server). Wins over `src` and `seed`. */
  peaks?: Peaks | null;
  /** The audio file: its real peaks are decoded in the browser. Used by `waveform` always, by `bars` when `real`. */
  src?: string;
  /** Decode real peaks for `bars` too (downloads the whole file). Default false: `bars` draws a pattern from `seed`. */
  real?: boolean;
  /** Makes the pattern when there are no real peaks (a track id). */
  seed?: string;
  /** Height in px. Default 32 (bars), 96 (waveform). */
  height?: number;
  /** Accessible name. Default "Seek". */
  label?: string;
  className?: string;
};

/** Seek with the keyboard: arrows ±5 s (Shift ±15 s), Page ±30 s, Home/End. */
function seekKey(e: KeyboardEvent, time: number, duration: number, onSeek: (s: number) => void) {
  const step = e.shiftKey ? 15 : 5;
  const to: Record<string, number> = { ArrowLeft: time - step, ArrowDown: time - step, ArrowRight: time + step, ArrowUp: time + step, PageDown: time - 30, PageUp: time + 30, Home: 0, End: duration };
  if (!(e.key in to)) return;
  e.preventDefault();
  onSeek(Math.max(0, Math.min(duration, to[e.key])));
}

const fraction = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  return r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0;
};

/** The one seek control for audio, in three looks. */
export function AudioScrubber({ variant = "bars", peaks, src, real, seed, ...rest }: AudioScrubberProps) {
  const wantsReal = !peaks && !!src && (variant === "waveform" || (variant === "bars" && real));
  const decoded = useAudioPeaks(wantsReal ? src : null);
  const fallback = useMemoSeed(seed ?? src ?? "", variant !== "line");
  const data = peaks ?? decoded.peaks ?? (wantsReal ? null : fallback);

  if (variant === "line") {
    return (
      <Slider
        value={rest.time}
        max={rest.duration || 1}
        step={0.1}
        label={rest.label ?? "Seek"}
        disabled={!rest.duration}
        onChange={rest.onSeek}
        className={rest.className}
      />
    );
  }
  if (variant === "bars") return <Bars {...rest} peaks={data} status={wantsReal ? decoded.status : "ready"} />;
  return <Waveform {...rest} peaks={data} status={wantsReal ? decoded.status : "ready"} />;
}

function useMemoSeed(seed: string, on: boolean) {
  const [cache] = useState(() => new Map<string, Peaks>());
  if (!on) return null;
  let p = cache.get(seed);
  if (!p) cache.set(seed, (p = seededPeaks(seed)));
  return p;
}

type DrawProps = Omit<AudioScrubberProps, "variant" | "peaks" | "src" | "real" | "seed"> & { peaks: Peaks | null; status: string };

function Bars({ time, duration, onSeek, peaks, status, height = 32, label = "Seek", className }: DrawProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = useWidth(box);
  const colors = useCanvasColors(box);
  const at = duration ? time / duration : 0;

  useEffect(() => {
    const c = canvas.current;
    if (!c || !width || !colors) return;
    const ctx = prepareCanvas(c, width, height);
    if (!ctx) return;
    const BAR = 2;
    const GAP = 1;
    const n = Math.max(1, Math.floor((width + GAP) / (BAR + GAP)));
    const values = peaks ? resample(peaks, 0, peaks.length, n) : new Float32Array(n).fill(0.12);
    const playedTo = at * width;
    for (let i = 0; i < n; i += 1) {
      const x = i * (BAR + GAP);
      const h = Math.max(2, values[i] * height);
      ctx.fillStyle = x + BAR <= playedTo ? colors.primary : colors.muted;
      ctx.globalAlpha = x + BAR <= playedTo ? 1 : 0.45;
      ctx.fillRect(x, (height - h) / 2, BAR, h);
    }
    ctx.globalAlpha = 1;
    if (duration) {
      ctx.fillStyle = colors.foreground;
      ctx.fillRect(Math.min(width - 1, Math.round(playedTo)), 0, 1, height);
    }
  }, [width, height, colors, peaks, at, duration]);

  const seekTo = (e: PointerEvent<HTMLDivElement>) => duration && onSeek(fraction(e) * duration);
  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
      aria-busy={status === "loading" || undefined}
      className={cn("relative w-full min-w-0 cursor-pointer touch-none outline-none focus-visible:ring-1 focus-visible:ring-ring", status === "loading" && "animate-pulse", className)}
      style={{ height }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        seekTo(e);
      }}
      onPointerMove={(e) => e.buttons === 1 && seekTo(e)}
      onKeyDown={(e) => seekKey(e, time, duration, onSeek)}
    >
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}

function Waveform({ time, duration, onSeek, peaks, status, height = 96, label = "Seek", className }: DrawProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = useWidth(box);
  const colors = useCanvasColors(box);
  /** Visible stretch in seconds; null = the whole track. */
  const [zoom, setZoom] = useState<[number, number] | null>(null);
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const [v0, v1] = zoom ?? [0, duration];

  useEffect(() => setZoom(null), [peaks]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !width || !colors) return;
    const ctx = prepareCanvas(c, width, height);
    if (!ctx) return;
    const mid = height / 2;
    ctx.fillStyle = colors.border;
    ctx.fillRect(0, Math.floor(mid), width, 1);
    if (peaks && duration) {
      const b0 = (v0 / duration) * peaks.length;
      const b1 = (v1 / duration) * peaks.length;
      const values = resample(peaks, b0, b1, width);
      const playedTo = ((time - v0) / (v1 - v0)) * width;
      for (let x = 0; x < width; x += 1) {
        const h = Math.max(1, values[x] * (height - 4));
        ctx.fillStyle = x < playedTo ? colors.primary : colors.muted;
        ctx.globalAlpha = x < playedTo ? 1 : 0.6;
        ctx.fillRect(x, mid - h / 2, 1, h);
      }
      ctx.globalAlpha = 1;
      if (time >= v0 && time <= v1) {
        ctx.fillStyle = colors.foreground;
        ctx.fillRect(Math.min(width - 2, Math.round(playedTo)), 0, 2, height);
      }
    }
    if (drag) {
      ctx.fillStyle = colors.selection;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(Math.min(drag[0], drag[1]), 0, Math.abs(drag[1] - drag[0]), height);
      ctx.globalAlpha = 1;
    }
  }, [width, height, colors, peaks, time, duration, v0, v1, drag]);

  const px = (e: PointerEvent<HTMLElement>) => fraction(e) * width;
  const toTime = (x: number) => v0 + (x / (width || 1)) * (v1 - v0);

  if (status === "error") {
    return (
      <div className={cn("space-y-1", className)}>
        <Slider value={time} max={duration || 1} step={0.1} label={label} disabled={!duration} onChange={onSeek} />
        <p className="text-xs text-muted-foreground">Waveform unavailable (the file couldn't be decoded here).</p>
      </div>
    );
  }

  return (
    <div className={cn("w-full min-w-0 space-y-1", className)}>
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
        aria-busy={status === "loading" || undefined}
        className="relative w-full cursor-crosshair touch-none bg-secondary outline-none focus-visible:ring-1 focus-visible:ring-ring"
        style={{ height }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const x = px(e);
          setDrag([x, x]);
        }}
        onPointerMove={(e) => drag && setDrag([drag[0], px(e)])}
        onPointerUp={(e) => {
          if (!drag) return;
          const [a, b] = [drag[0], px(e)];
          setDrag(null);
          if (!duration) return;
          if (Math.abs(b - a) < 5) return onSeek(toTime(b));
          const [t0, t1] = [toTime(Math.min(a, b)), toTime(Math.max(a, b))];
          if (t1 - t0 > 0.05) setZoom([t0, t1]);
        }}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && zoom) return setZoom(null);
          seekKey(e, time, duration, onSeek);
        }}
      >
        <canvas ref={canvas} className="absolute inset-0 size-full" />
        {status === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">Reading waveform…</div>
        )}
      </div>
      <div className="flex h-7 items-center justify-between gap-2 text-xs tabular-nums text-muted-foreground">
        <span>
          {formatTime(v0)} – {formatTime(v1)}
          {!zoom && duration > 0 && <span className="ml-2 opacity-70">drag across to zoom</span>}
        </span>
        {zoom && (
          <Button variant="ghost" icon="zoom-out" onClick={() => setZoom(null)}>
            Whole track
          </Button>
        )}
      </div>
    </div>
  );
}
