// A video project in Studio (the `studio` command): one edit of a song: its format, the song, its clips. Plain data,
// JSON-safe: what `studio show --json` gives. The `video` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";

export type VideoRender = {
  /** running | done | failed (none: never rendered, left out). */
  status: string;
  /** 0–1 while running. */
  progress?: number;
  /** The rendered file. */
  output?: string;
};

export type VideoData = {
  /** The project's id (its file name): lower case words with hyphens, e.g. `dream-thief-short`. */
  id: string;
  title: string;
  width?: number;
  height?: number;
  fps?: number;
  /** "16:9", "9:16", "1:1". */
  aspect?: string;
  /** The song it is cut to. */
  song?: string;
  /** Its length in beats of the song. */
  beats?: number;
  tracks?: number;
  clips?: number;
  /** Notes on the timeline not checked off yet. */
  notes?: number;
  /** ISO: when the project last changed. */
  updated?: string;
  /** The last render (from Studio's backend, when it runs). */
  render?: VideoRender | null;
};

/** "9:16 · 1080×1920 · 30 fps" */
export function videoFormat(v: Pick<VideoData, "aspect" | "width" | "height" | "fps">): string {
  return [v.aspect, v.width && v.height ? `${v.width}×${v.height}` : null, v.fps ? `${v.fps} fps` : null].filter(Boolean).join(" · ");
}

/** "Dream Thief · 45 clips" */
export function videoContents(v: Pick<VideoData, "song" | "clips">): string {
  return [v.song, v.clips != null ? `${v.clips} clip${v.clips === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ");
}

/** A video as a drag ref (`video:<id> "<title>"`). */
export function videoRef(v: VideoData): DragRef {
  return { kind: "video", id: v.id, title: v.title, data: v };
}
