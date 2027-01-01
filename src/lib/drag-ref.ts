// Drag anything that has an id (a task, an event…) out of one place and into another: an input bar in any app, a
// terminal, the assistant, a list in this or another of the desktop's apps. One drag carries the thing twice:
//
//   application/x-ui-ref+json  the refs as JSON (kind, id, title, data): what our own apps read, losslessly
//   text/plain                 one line per ref, `task:5b54b2db "Job search: triage step stalls"`: what everything
//                              else gets (a terminal or a chat box inserts it as typed text; an agent reading it
//                              looks the id up: `planner show 5b54b2db`)
//
// The text form parses back (`parseRefs`), so a drop that only kept the text (another toolkit, a paste) still finds
// the refs. A component makes itself draggable with `dragRefProps`; a drop target uses `useRefDrop` (lib/use-ref-drop).

import type { DragEvent } from "react";

/** One draggable thing. `kind` is a lower-case word ("task", "event", "project"); `id` its id in that kind's app. */
export type DragRef = {
  kind: string;
  id: string;
  /** What a person reads ("Job search: triage step stalls"). */
  title?: string;
  /** More about it, JSON-safe (a task's data, an event's times): for drops into our own apps. */
  data?: unknown;
};

/** The MIME type of the JSON form (an array of DragRef). */
export const REF_MIME = "application/x-ui-ref+json";

/** The kinds the text form is parsed for (so `https://…` or `note: …` in a paste aren't read as refs). Add yours
 * with `registerRefKind`. */
const KINDS = new Set(["task", "event", "project", "model", "session", "build", "commit", "generation", "file", "media", "service", "message", "video", "repo", "window", "job", "github", "changelog"]);

export function registerRefKind(kind: string) {
  if (!/^[a-z][a-z0-9-]*$/.test(kind)) throw new Error(`A ref kind is a lower-case word: ${kind}`);
  KINDS.add(kind);
}

// an id that needs no escaping in the text form (a model's "qwen3:8b", a commit's "system@15b3555", a file's path);
// anything else is percent-encoded. It ends in a letter or digit, so a sentence's full stop isn't taken in.
const ID = /^[A-Za-z0-9/~](?:[\w.@:/~-]*[A-Za-z0-9_])?$/;

/** A ref as text: `task:5b54b2db "Title"` (the title's own double quotes become single ones). */
export function refText(ref: DragRef): string {
  const id = ID.test(ref.id) ? ref.id : encodeURIComponent(ref.id);
  const title = ref.title?.replace(/\s+/g, " ").trim().replace(/"/g, "'");
  return title ? `${ref.kind}:${id} "${title}"` : `${ref.kind}:${id}`;
}

/** Every ref in a text (`task:5b54b2db "Title"`, or just `task:5b54b2db`), of the known kinds (or `kinds`). */
export function parseRefs(text: string, kinds?: readonly string[]): DragRef[] {
  const known = kinds ? new Set(kinds) : KINDS;
  const out: DragRef[] = [];
  for (const m of text.matchAll(/(?<![\w/])([a-z][a-z0-9-]*):([A-Za-z0-9%/~](?:[\w.@%:/~-]*[A-Za-z0-9_%])?)(?: "([^"\n]*)")?/g)) {
    if (!known.has(m[1])) continue;
    let id = m[2];
    try {
      id = decodeURIComponent(id);
    } catch {
      /* not encoded after all */
    }
    out.push(m[3] ? { kind: m[1], id, title: m[3] } : { kind: m[1], id });
  }
  return out;
}

/** A text cut at its refs: strings between, refs where they were. */
export function splitRefs(text: string, kinds?: readonly string[]): (string | DragRef)[] {
  const refs = parseRefs(text, kinds);
  if (!refs.length) return [text];
  const out: (string | DragRef)[] = [];
  let at = 0;
  for (const r of refs) {
    // find this ref's text: with its title, or bare
    const full = refText(r);
    let i = text.indexOf(full, at);
    let len = full.length;
    if (i < 0) {
      const bare = refText({ kind: r.kind, id: r.id });
      i = text.indexOf(bare, at);
      len = bare.length;
    }
    if (i < 0) continue;
    if (i > at) out.push(text.slice(at, i));
    out.push(r);
    at = i + len;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** Put refs on a drag (both forms). */
export function setDragRefs(dt: DataTransfer, refs: readonly DragRef[]) {
  dt.setData(REF_MIME, JSON.stringify(refs));
  dt.setData("text/plain", refs.map(refText).join("\n"));
  // a file or a picture also goes as the file itself (a file manager, a browser upload, Discord take that)
  const files = refs.filter((r) => (r.kind === "file" || r.kind === "media") && r.id.startsWith("/")).map((r) => `file://${encodeURI(r.id)}`);
  // …and a GitHub repo as its page, so dropping it in a browser's address bar or another site opens it
  const pages = refs.filter((r) => r.kind === "github" && /^[A-Za-z0-9][A-Za-z0-9-]*\/(?!\.\.?$)[\w.-]+$/.test(r.id)).map((r) => `https://github.com/${r.id}`);
  if (files.length || pages.length) dt.setData("text/uri-list", [...files, ...pages].join("\r\n"));
  dt.effectAllowed = "copyLink";
}

/** Whether a drag (while it's over you: only the types are readable then) may carry refs. */
export function hasDragRefs(dt: DataTransfer | null): boolean {
  return !!dt && (dt.types.includes(REF_MIME) || dt.types.includes("text/plain"));
}

/** The refs a drop carries: the JSON form when it's there, else parsed from its text. Empty when none. */
export function readDragRefs(dt: DataTransfer | null, kinds?: readonly string[]): DragRef[] {
  if (!dt) return [];
  const json = dt.getData(REF_MIME);
  if (json) {
    try {
      const refs = JSON.parse(json) as DragRef[];
      if (Array.isArray(refs)) return kinds ? refs.filter((r) => kinds.includes(r.kind)) : refs;
    } catch {
      /* fall back to the text */
    }
  }
  return parseRefs(dt.getData("text/plain"), kinds);
}

export type DragRefSource = DragRef | readonly DragRef[] | (() => DragRef | readonly DragRef[]);

/** Props that make an element draggable as these refs. A function is called when the drag starts (to drag a whole
 * selection). Spread them on the element: `<div {...dragRefProps({ kind: "task", id, title })}>`. */
export function dragRefProps(source: DragRefSource) {
  return {
    draggable: true as const,
    "data-drag-ref": "",
    onDragStart: (e: DragEvent<HTMLElement>) => {
      e.stopPropagation(); // the innermost draggable wins (a task in a draggable card)
      const v = typeof source === "function" ? source() : source;
      setDragRefs(e.dataTransfer, Array.isArray(v) ? v : [v as DragRef]);
    },
  };
}

