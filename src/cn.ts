import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// `size-icon` / `size-icon-sm` are our token sizes: tell the merger they are `size-*` classes, so an explicit
// `size-10` or `h-4 w-4` on an <Icon> overrides the default instead of fighting it.
const twMerge = extendTailwindMerge({ extend: { classGroups: { size: [{ size: ["icon", "icon-sm"] }] } } });

/** Join class names; later Tailwind classes win over earlier conflicting ones. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
