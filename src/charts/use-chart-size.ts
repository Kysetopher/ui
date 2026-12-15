"use client";

import { useEffect, useRef, useState } from "react";

/** Measures the host element. Width follows the host; height is fixed unless `fillHeight` (then it follows the host too). */
export function useChartSize(height: number, fillHeight = false, minWidth = 240) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 600, height });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height: h } = entry.contentRect;
      setSize({ width: Math.max(minWidth, Math.floor(width) || 0), height: fillHeight ? Math.max(160, Math.floor(h) || height) : height });
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [fillHeight, height, minWidth]);
  return { ref, width: size.width, height: fillHeight ? size.height : height };
}
