"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { type Peaks } from "./engine";
import { useAudioElement } from "./hooks";

export type AudioTrack = {
  id: string;
  title: string;
  subtitle?: string;
  src: string;
  /** Album art or any small square element; a plain tile is drawn without it. */
  cover?: ReactNode;
  /** Seconds, if known before loading (shown in track lists). */
  duration?: number;
  /** Ready-made peaks for the waveform, if the app has them. */
  peaks?: Peaks | null;
};

export type AudioPlayback = {
  tracks: AudioTrack[];
  current: AudioTrack | null;
  playing: boolean;
  /** Waiting for data. */
  loading: boolean;
  error: boolean;
  shuffle: boolean;
  setShuffle: (on: boolean) => void;
  /** Play a track by id; the current track toggles play/pause. Without an id: resume, or start the first track. */
  play: (id?: string) => void;
  toggle: () => void;
  next: () => void;
  /** Back to the start of the track if more than 3 s in, otherwise the track before. */
  previous: () => void;
  seek: (seconds: number) => void;
  /** Stop and clear the current track (the now-playing bar hides). */
  stop: () => void;
};

export type AudioProgress = { time: number; duration: number };

const PlaybackContext = createContext<AudioPlayback | null>(null);
const ProgressContext = createContext<AudioProgress | null>(null);

/** Controls and state of the app's player. Doesn't re-render as playback progresses; use useAudioProgress for that. */
export function useAudioPlayback(): AudioPlayback {
  const v = useContext(PlaybackContext);
  if (!v) throw new Error("useAudioPlayback must be used inside <AudioProvider>");
  return v;
}

/** Time and duration of the current track; re-renders ~12 times a second while playing. */
export function useAudioProgress(): AudioProgress {
  const v = useContext(ProgressContext);
  if (!v) throw new Error("useAudioProgress must be used inside <AudioProvider>");
  return v;
}

/** One track's state and toggle, for a play button somewhere else on the page (e.g. a track's own page). */
export function useTrack(id: string) {
  const p = useAudioPlayback();
  const isCurrent = p.current?.id === id;
  return { exists: p.tracks.some((t) => t.id === id), isCurrent, playing: isCurrent && p.playing, toggle: () => p.play(id) };
}

const randomOther = (n: number, not: number) => {
  if (n < 2) return not;
  const i = Math.floor(Math.random() * (n - 1));
  return i >= not ? i + 1 : i;
};

/**
 * An app-wide player over a list of tracks: queue order, shuffle, next/previous, auto-advance. Put it near the
 * root; render <NowPlayingBar /> and <TrackList /> (or your own UI with the hooks) anywhere inside.
 */
export function AudioProvider({ tracks, children }: { tracks: AudioTrack[]; children: ReactNode }) {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const index = currentId ? tracks.findIndex((t) => t.id === currentId) : -1;
  const current = index >= 0 ? tracks[index] : null;

  const step = useCallback(
    (dir: 1 | -1, wrapToNull: boolean) => {
      if (index < 0 || !tracks.length) return;
      const i = shuffle ? randomOther(tracks.length, index) : index + dir;
      if (i >= 0 && i < tracks.length) setCurrentId(tracks[i].id);
      else if (wrapToNull) setCurrentId(null);
    },
    [index, tracks, shuffle],
  );

  const endedRef = useRef<() => void>(() => {});
  endedRef.current = () => step(1, false);
  const a = useAudioElement(current?.src ?? null, { autoPlay: true, onEnded: () => endedRef.current() });

  const play = useCallback(
    (id?: string) => {
      if (id === undefined || id === currentId) {
        if (current) return a.toggle();
        if (tracks[0]) setCurrentId(tracks[0].id);
        return;
      }
      setCurrentId(id);
    },
    [currentId, current, tracks, a.toggle],
  );
  const timeRef = useRef(0);
  timeRef.current = a.time;
  const previous = useCallback(() => (timeRef.current > 3 ? a.seek(0) : step(-1, false)), [a.seek, step]);

  const playback = useMemo<AudioPlayback>(
    () => ({
      tracks,
      current,
      playing: a.playing,
      loading: a.loading,
      error: a.error,
      shuffle,
      setShuffle,
      play,
      toggle: a.toggle,
      next: () => step(1, false),
      previous,
      seek: a.seek,
      stop: () => setCurrentId(null),
    }),
    [tracks, current, a.playing, a.loading, a.error, shuffle, play, a.toggle, step, previous, a.seek],
  );
  const progress = useMemo<AudioProgress>(() => ({ time: a.time, duration: a.duration || current?.duration || 0 }), [a.time, a.duration, current]);

  return (
    <PlaybackContext.Provider value={playback}>
      <ProgressContext.Provider value={progress}>{children}</ProgressContext.Provider>
    </PlaybackContext.Provider>
  );
}
