"use client";

import { useEffect, useId } from "react";
import { registerControl, unregisterControl, type ControlSpec } from "./registry";

/**
 * A control announces itself while it is mounted. Call it from a primitive with what the control is right now:
 * `useControl({ role: "switch", name: "Do not disturb", state: { checked: true }, tool: "setDoNotDisturb" })`. It
 * re-announces when the spec changes and removes itself on unmount. Keep `name` the accessible name (what a screen
 * reader would say). Returns the control's id: put it on the element as `data-control={id}` so an agent's press
 * (actControl) clicks the real element and the app's own handler runs.
 */
export function useControl(spec: ControlSpec): string {
  const id = useId();
  // The spec's contents decide when it changed, so an unchanged control doesn't announce itself on every render.
  const key = JSON.stringify(spec);
  // Remove the record when the control unmounts.
  useEffect(() => {
    return () => unregisterControl(id);
  }, [id]);
  // Keep the record in step with the current spec (replaces in place, so the tree keeps its order).
  useEffect(() => {
    registerControl(id, JSON.parse(key) as ControlSpec);
  }, [id, key]);
  return id;
}
