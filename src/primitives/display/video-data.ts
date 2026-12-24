// A video project in Studio (the `studio` command): one edit of a song: its format, the song, its clips. Plain data,
// JSON-safe: what `studio show --json` gives. The `video` kind of the ref system draws it.
import type { DragRef } from "../../lib/drag-ref";

export type VideoRender = {
  /** running | done | failed (none: never rendered, left out). */
  status: string;
  /** While running: 0–1, or Studio's own words ("300/1800 frames"). */
  progress?: number | string;
  /** The rendered file. */
  output?: string;
  /** ISO: when the rendered file was written. */
  at?: string;
  /** The project changed after this render: the file is out of date. */
  stale?: boolean;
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

/** Where a video's render stands, in a few words: "rendering 300/1800 frames", "rendered, changed since", "render failed". */
export function videoRenderText(r: VideoRender | null | undefined): string | null {
  if (!r) return null;
  if (r.status === "running") {
    const p = typeof r.progress === "number" ? `${Math.round(r.progress * 100)}%` : r.progress;
    return p ? `rendering ${p}` : "rendering";
  }
  if (r.status === "failed") return "render failed";
  if (r.status === "done") return r.stale ? "rendered, changed since" : "rendered";
  return r.status;
}

/** The render dot's tone: running info (pulsing), done good, out of date warn, failed bad; null: no dot (never rendered). */
export function videoRenderTone(r: VideoRender | null | undefined): "info" | "good" | "warn" | "bad" | null {
  if (!r) return null;
  return r.status === "running" ? "info" : r.status === "failed" ? "bad" : r.status === "done" ? (r.stale ? "warn" : "good") : null;
}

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
