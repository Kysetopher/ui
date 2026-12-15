"use client";

import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../../primitives/action/button";
import { Icon } from "../../primitives/display/icon";
import { TimeLabel, TransportControls } from "./controls";
import { useAudioPlayback, useAudioProgress, type AudioTrack } from "./queue";
import { AudioScrubber, type ScrubberVariant } from "./scrubber";

/** A track's cover, or a plain tile with a music note. */
export function TrackCover({ track, className }: { track: AudioTrack; className?: string }) {
  return (
    <div className={cn("flex size-9 shrink-0 items-center justify-center overflow-hidden bg-secondary text-muted-foreground", className)}>
      {track.cover ?? <Icon name="music" />}
    </div>
  );
}

export type NowPlayingBarProps = {
  /** The seek control: `bars` (default), `line`, or `waveform` (tall, zoomable, real peaks). */
  scrubber?: ScrubberVariant;
  /** For `bars`: decode the real peaks of each track (downloads the whole file). */
  real?: boolean;
  /** Extra buttons on the right, before Close (share, queue, volume ...). */
  actions?: ReactNode;
  /** Hide the shuffle toggle. */
  noShuffle?: boolean;
  className?: string;
};

/**
 * The bar for the track that's playing: cover and title, transport, seek control with times, close. Lives in the
 * normal layout (put it at the bottom of the app shell); renders nothing while no track is loaded. Wide: three
 * columns; narrow (container under 42rem): controls on one row, seek control below.
 */
export function NowPlayingBar({ scrubber = "bars", real, actions, noShuffle, className }: NowPlayingBarProps) {
  const p = useAudioPlayback();
  const { time, duration } = useAudioProgress();
  const t = p.current;
  if (!t) return null;

  const info = (
    <div className="flex min-w-0 items-center gap-3">
      <TrackCover track={t} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{t.title}</p>
        {t.subtitle && <p className="truncate text-xs text-muted-foreground">{t.subtitle}</p>}
      </div>
    </div>
  );
  const transport = (
    <TransportControls
      playing={p.playing}
      loading={p.loading}
      onToggle={p.toggle}
      onPrevious={p.previous}
      onNext={p.tracks.length > 1 ? p.next : undefined}
      shuffle={p.shuffle}
      onShuffle={noShuffle || p.tracks.length < 3 ? undefined : p.setShuffle}
    />
  );
  const seek = (
    <div className={cn("flex w-full min-w-0 gap-2", scrubber === "waveform" ? "items-start" : "items-center")}>
      <TimeLabel seconds={time} className="w-10 text-right" />
      <div className="min-w-0 flex-1">
        <AudioScrubber variant={scrubber} time={time} duration={duration} onSeek={p.seek} src={t.src} real={real} peaks={t.peaks} seed={t.id} label={`Seek ${t.title}`} height={scrubber === "waveform" ? 64 : undefined} />
      </div>
      <TimeLabel seconds={duration} className="w-10" />
    </div>
  );
  const end = (
    <div className="flex shrink-0 items-center justify-end gap-1">
      {actions}
      <Button variant="ghost" size="icon" aria-label="Close player" onClick={p.stop}>
        <Icon name="x" />
      </Button>
    </div>
  );

  return (
    <div role="region" aria-label="Now playing" className={cn("@container border-t border-border bg-background", className)}>
      <div className="flex flex-col gap-2 px-4 py-2 @2xl:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">{info}</div>
          {transport}
          {end}
        </div>
        {seek}
      </div>
      <div className="hidden grid-cols-[1fr_2fr_1fr] items-center gap-4 px-4 py-2 @2xl:grid">
        {info}
        <div className="flex min-w-0 flex-col items-center gap-1">
          {transport}
          {seek}
        </div>
        {end}
      </div>
    </div>
  );
}
