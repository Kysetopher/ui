"use client";

import * as React from "react";
import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";
import { clamp, rgba } from "./lib/math";
import {
  BAND_FRAME_STRIDE,
  buildCubeMoireBands,
  computeBandFrameCache,
  sampleBandValueCached,
  type CubeMoireBand,
} from "./lib/cube-moire-texture";

// A two-color print halftone: a regular dot grid where each cell's *tone*
// comes from the shared cube-moire field (so the light/dark regions drift
// and ripple organically instead of sitting on a flat gradient). Two
// complementary inks (palette.primary / palette.accent — accent is the
// palette's ~176° hue-shift, i.e. roughly the opposite color) each grow
// from that cell's tone: near tone 0 one ink is a small dot on the other's
// field, near tone 1 it's the other way around, and near tone 0.5 both
// inks' dots are mid-sized and overlap — the classic halftone "one color's
// dots become the gaps in the other" transition, with real dot-on-dot
// interpolation in the middle band rather than a hard swap.

type Dot = { x: number; y: number };

function buildDots(width: number, height: number, spacing: number) {
  const dots: Dot[] = [];
  const cols = Math.ceil(width / spacing) + 1;
  const rows = Math.ceil(height / spacing) + 1;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      dots.push({ x: (col + 0.5) * spacing, y: (row + 0.5) * spacing });
    }
  }
  return dots;
}

export function HalftoneFieldSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let logicalWidth = 0;
    let logicalHeight = 0;
    let logicalDpr = 1;
    let dots: Dot[] = [];
    let bands: CubeMoireBand[] = [];
    let frame = new Float32Array(0);
    let spacing = 20;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.floor(rect.width));
      const nextHeight = Math.max(1, Math.floor(rect.height));
      const nextDpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      if (nextWidth === logicalWidth && nextHeight === logicalHeight && nextDpr === logicalDpr) return;

      logicalWidth = nextWidth;
      logicalHeight = nextHeight;
      logicalDpr = nextDpr;
      canvas.width = Math.floor(logicalWidth * logicalDpr);
      canvas.height = Math.floor(logicalHeight * logicalDpr);
      ctx.setTransform(logicalDpr, 0, 0, logicalDpr, 0, 0);

      spacing = Math.max(9, Math.min(logicalWidth, logicalHeight) * 0.032);
      dots = buildDots(logicalWidth, logicalHeight, spacing);
      bands = buildCubeMoireBands(logicalWidth, logicalHeight);
      frame = new Float32Array(bands.length * BAND_FRAME_STRIDE);
    };

    const maxRadius = () => spacing * 0.66;

    const stopLoop = startAnimationLoop({
      visibilityTarget: canvas,
      frameBudgetMs: 1000 / 24,
      onFrame(nowMs) {
        if (!logicalWidth || !logicalHeight || dots.length === 0) return;
        const t = nowMs * 0.001;
        computeBandFrameCache(bands, t, frame);

        ctx.clearRect(0, 0, logicalWidth, logicalHeight);
        const radiusCap = maxRadius();

        for (let i = 0; i < dots.length; i += 1) {
          const dot = dots[i];
          let field = 0;
          for (let b = 0; b < bands.length; b += 1) {
            field += sampleBandValueCached(bands[b], frame, b * BAND_FRAME_STRIDE, dot.x, dot.y, t);
          }
          const toneA = clamp(field / 1.6, 0, 1);
          const toneB = 1 - toneA;

          const radiusB = radiusCap * toneB * 1.05;
          if (radiusB > 0.35) {
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, radiusB, 0, Math.PI * 2);
            ctx.fillStyle = rgba(palette.accent, 0.92);
            ctx.fill();
          }

          const radiusA = radiusCap * toneA * 1.05;
          if (radiusA > 0.35) {
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, radiusA, 0, Math.PI * 2);
            ctx.fillStyle = rgba(palette.primary, 0.92);
            ctx.fill();
          }
        }
      },
    });

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    resize();

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [palette]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden"
    />
  );
}
