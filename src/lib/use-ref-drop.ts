"use client";

import { useCallback, useRef, useState, type DragEvent } from "react";
import { hasDragRefs, readDragRefs, refText, type DragRef } from "./drag-ref";

export type RefDropOptions = {
  /** The refs dropped (only called when there is at least one). */
  onDrop: (refs: DragRef[], event: DragEvent<HTMLElement>) => void;
  /** Only these kinds (default: any). */
  kinds?: readonly string[];
  /** Also put the dropped text into a text field it lands on (the refs' text form, where the caret is). Default
   * false: the drop is taken (preventDefault) when it carried refs. The page does the inserting itself: WebKitGTK
   * (the desktop's apps) doesn't insert a drop from another window into a field a drag-over was accepted for. */
  passThrough?: boolean;
};

// a field a drop's text can go into
const isTextField = (t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement =>
  t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && /^(text|search|url|tel|email|)$/.test(t.type));

/** Insert text into a field the way typing would (at the caret, or at the end if it isn't focused), and tell React. */
function insertInto(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const focused = el.ownerDocument.activeElement === el;
  const at = focused ? el.selectionStart ?? el.value.length : el.value.length;
  el.setRangeText(text, at, focused ? el.selectionEnd ?? at : at, "end");
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** A drop target for refs: spread `props` on the element, style it with `over` (a drag is above it). A plain-text
 * drop with no refs in it is left alone, so a text field still takes ordinary text. */
export function useRefDrop({ onDrop, kinds, passThrough }: RefDropOptions) {
  const [over, setOver] = useState(false);
  const depth = useRef(0); // dragenter/leave fire for each child crossed: count them
  const enter = useCallback((e: DragEvent<HTMLElement>) => {
    if (!hasDragRefs(e.dataTransfer)) return;
    depth.current++;
    setOver(true);
  }, []);
  const leave = useCallback(() => {
    if (--depth.current <= 0) (depth.current = 0), setOver(false);
  }, []);
  const props = {
    onDragEnter: enter,
    onDragLeave: leave,
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (!hasDragRefs(e.dataTransfer)) return;
      e.preventDefault(); // say "drop here"
      e.dataTransfer.dropEffect = "copy";
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      depth.current = 0;
      setOver(false);
      const refs = readDragRefs(e.dataTransfer, kinds);
      if (!refs.length) return;
      if (!passThrough) e.preventDefault();
      else if (isTextField(e.target)) {
        e.preventDefault();
        insertInto(e.target, e.dataTransfer.getData("text/plain") || refs.map(refText).join(" "));
      }
      onDrop(refs, e);
    },
  };
  return { over, props };
}
