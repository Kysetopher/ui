import type { ReactNode } from "react";

/**
 * The text a control shows, for its accessible name in the registry: plain strings and numbers, joined. Anything
 * else (icons, nested markup) gives "" so the control is listed without a name rather than a guessed one.
 */
export function labelOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(labelOf).join("").trim();
  return "";
}
