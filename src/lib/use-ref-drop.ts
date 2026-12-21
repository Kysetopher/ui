"use client";

import { useCallback, useRef, useState, type DragEvent } from "react";
import { hasDragRefs, readDragRefs, type DragRef } from "./drag-ref";

export type RefDropOptions = {
  /** The refs dropped (only called when there is at least one). */
  onDrop: (refs: DragRef[], event: DragEvent<HTMLElement>) => void;
  /** Only these kinds (default: any). */
  kinds?: readonly string[];
  /** Let the element's own drop handling run too (a text field inserting the text). Default false: the drop is
   * taken (preventDefault) when it carried refs. */
  passThrough?: boolean;
};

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
      if (!passThrough) e.dataTransfer.dropEffect = "copy";
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      depth.current = 0;
      setOver(false);
      const refs = readDragRefs(e.dataTransfer, kinds);
      if (!refs.length) return;
      if (!passThrough) e.preventDefault();
      onDrop(refs, e);
    },
  };
  return { over, props };
}
