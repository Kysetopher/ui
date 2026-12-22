"use client";

import * as React from "react";

import { createSplashPalette } from "./lib/color";
import { startLappetField } from "./lib/lappet-field";

/** Iridescence: the lappet field with its default look (contours, ripples, particles riding the contours). */
export function IridescenceSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);
  React.useEffect(() => {
    const canvas = canvasRef.current;
    return canvas ? startLappetField(canvas, palette) : undefined;
  }, [palette]);
  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden" />;
}
