"use client";

import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../../primitives/action/button";
import { Icon } from "../../primitives/display/icon";
import { Menu, type MenuItem } from "../../primitives/overlay/menu";
import { formatTime } from "./engine";
import { useAudioPlayback, type AudioTrack } from "./queue";

export type TrackRowProps = {
  /** 1-based number shown at the start. */
  index: number;
  title: string;
  subtitle?: string;
  /** Small muted text before the duration (languages, BPM, a date ...). */
  meta?: ReactNode;
  /** Seconds; blank when unknown. */
  duration?: number;
  current?: boolean;
  playing?: boolean;
  /** Without it the row is a plain numbered line (nothing to play). */
  onPlay?: () => void;
  /** Makes the title a button (open the track's page or details). */
  onOpen?: () => void;
  /** The ⋯ menu. */
  menu?: MenuItem[];
  className?: string;
};

/** One line of a track list. Hovering (or being the current track) turns the number into play/pause. */
export function TrackRow({ index, title, subtitle, meta, duration, current, playing, onPlay, onOpen, menu, className }: TrackRowProps) {
  return (
    <div className={cn("group flex h-11 items-center gap-3 border-b border-border px-1 last:border-b-0", current && "bg-secondary", className)}>
      <div className="flex size-7 shrink-0 items-center justify-center">
        {onPlay ? (
          <Button variant="ghost" size="icon" onClick={onPlay} aria-label={current && playing ? `Pause ${title}` : `Play ${title}`} className="relative">
            <span className={cn("text-xs tabular-nums text-muted-foreground group-hover:opacity-0 group-focus-within:opacity-0", current && "opacity-0")}>{index}</span>
            <Icon
              name={current && playing ? "pause" : "play"}
              className={cn("absolute inset-0 m-auto opacity-0 group-hover:opacity-100 group-focus-within:opacity-100", current && "text-foreground opacity-100")}
            />
          </Button>
        ) : (
          <span className="text-xs tabular-nums text-muted-foreground">{index}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button type="button" onClick={onOpen} className={cn("block max-w-full truncate text-left text-sm hover:underline active:opacity-70 active:transition-none", current && "font-medium")}>
            {title}
          </button>
        ) : (
          <p className={cn("truncate text-sm", current && "font-medium")}>{title}</p>
        )}
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {meta && <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{meta}</span>}
      <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{duration !== undefined ? formatTime(duration) : ""}</span>
      {menu && menu.length > 0 ? (
        <Menu items={menu}>
          <Button variant="ghost" size="icon" aria-label={`More for ${title}`} className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100">
            <Icon name="ellipsis" />
          </Button>
        </Menu>
      ) : null}
    </div>
  );
}

export type TrackListProps = {
  /** Default: every track in the AudioProvider. */
  tracks?: AudioTrack[];
  meta?: (t: AudioTrack) => ReactNode;
  menu?: (t: AudioTrack) => MenuItem[];
  onOpen?: (t: AudioTrack) => void;
  className?: string;
};

/** The provider's tracks (or a subset, e.g. one album) as rows wired to the player. Must be inside <AudioProvider>. */
export function TrackList({ tracks, meta, menu, onOpen, className }: TrackListProps) {
  const p = useAudioPlayback();
  const list = tracks ?? p.tracks;
  return (
    <div role="list" className={cn("w-full", className)}>
      {list.map((t, i) => (
        <div role="listitem" key={t.id}>
          <TrackRow
            index={i + 1}
            title={t.title}
            subtitle={t.subtitle}
            meta={meta?.(t)}
            duration={t.duration}
            current={p.current?.id === t.id}
            playing={p.playing}
            onPlay={() => p.play(t.id)}
            onOpen={onOpen && (() => onOpen(t))}
            menu={menu?.(t)}
          />
        </div>
      ))}
    </div>
  );
}
