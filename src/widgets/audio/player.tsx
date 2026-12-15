"use client";

import { cn } from "../../lib/cn";
import { PlayButton, TimeLabel } from "./controls";
import { type Peaks } from "./engine";
import { useAudioElement } from "./hooks";
import { AudioScrubber, type ScrubberVariant } from "./scrubber";

export type AudioPlayerProps = {
  src: string;
  title?: string;
  subtitle?: string;
  /** The seek control: `line`, `bars` (default) or `waveform` (tall, zoomable, real peaks). */
  variant?: ScrubberVariant;
  /** For `bars`: decode the file's real peaks instead of a pattern. */
  real?: boolean;
  /** Ready-made peaks, if the app has them. */
  peaks?: Peaks | null;
  className?: string;
};

/**
 * One sound, inline: a voice note, a recording, a file preview. Has its own playback (starting it pauses any other
 * player). For a playlist with a now-playing bar, use AudioProvider instead.
 */
export function AudioPlayer({ src, title, subtitle, variant = "bars", real, peaks, className }: AudioPlayerProps) {
  const a = useAudioElement(src);
  const scrubber = (
    <AudioScrubber variant={variant} time={a.time} duration={a.duration} onSeek={a.seek} src={src} real={real} peaks={peaks} seed={src} label={title ? `Seek ${title}` : undefined} />
  );
  const heading = (title || subtitle) && (
    <div className="min-w-0">
      {title && <p className="truncate text-sm font-medium">{title}</p>}
      {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  );

  if (variant === "waveform") {
    return (
      <div className={cn("w-full space-y-2", className)}>
        <div className="flex items-center gap-3">
          <PlayButton playing={a.playing} onToggle={a.toggle} title={title} loading={a.loading} disabled={a.error} />
          <div className="min-w-0 flex-1">{heading}</div>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            <TimeLabel seconds={a.time} /> / <TimeLabel seconds={a.duration} />
          </span>
        </div>
        {scrubber}
        {a.error && <p className="text-xs text-destructive">This file can't be played.</p>}
      </div>
    );
  }

  return (
    <div className={cn("w-full space-y-1", className)}>
      <div className="flex items-center gap-3">
        <PlayButton playing={a.playing} onToggle={a.toggle} title={title} loading={a.loading} disabled={a.error} />
        {heading && <div className="w-40 min-w-0 shrink">{heading}</div>}
        <TimeLabel seconds={a.time} className="w-10 text-right" />
        <div className="min-w-0 flex-1">{scrubber}</div>
        <TimeLabel seconds={a.duration} className="w-10" />
      </div>
      {a.error && <p className="text-xs text-destructive">This file can't be played.</p>}
    </div>
  );
}
