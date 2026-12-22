"use client";

import * as React from "react";

import { createSplashPalette } from "./lib/color";
import { startLappetField, type LappetFieldHooks } from "./lib/lappet-field";

/** Vortex controls. */
const SPIN = 0.35; // rad/s the whole field turns (clockwise)
const TWIST = 3.2; // extra turn at the very centre (so the arms trail into a spiral)
const PULL = 0.11; // how strongly rings of the field are drawn inward
const INFLOW = 0.055; // particles' inward speed, as a fraction of the screen's short side per second

/**
 * Undertow: a spinning full-screen vortex. The same lappet field and particle system as Iridescence, but the space the
 * field is read from is twisted around the centre (turning faster the nearer it is), and the particles spiral in.
 */
function vortexHooks(): LappetFieldHooks {
  const centre = (w: number, h: number) => ({ cx: w * 0.5, cy: h * 0.5, reach: Math.min(w, h) * 0.55 });
  return {
    contours: 7.5,
    speed: 0.6,
    warp(x, y, time, w, h, out) {
      const { cx, cy, reach } = centre(w, h);
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy) + 0.001;
      const inner = Math.exp(-r / reach);
      // rings drift inward; the centre turns faster than the rim
      const rr = r * (1 + PULL * Math.sin(r * 0.012 + time * 1.6));
      const k = rr / r;
      const a = time * SPIN + inner * TWIST;
      const c = Math.cos(a);
      const s = Math.sin(a);
      out.x = cx + (dx * k * c + dy * k * s);
      out.y = cy + (-dx * k * s + dy * k * c);
    },
    velocity(x, y, _time, gx, gy, _f, w, h, out) {
      const { cx, cy, reach } = centre(w, h);
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy) + 0.001;
      const inner = Math.exp(-r / reach);
      const omega = SPIN * (1 + 2.2 * inner); // rad/s, the same turn the field has
      const inward = Math.min(w, h) * INFLOW * (0.35 + inner);
      const mag = Math.hypot(gx, gy) + 0.02;
      const along = Math.min(w, h) * 0.012; // a little drift along the field's contours
      out.x = (-dy / r) * omega * r - (dx / r) * inward + (-gy / mag) * along;
      out.y = (dx / r) * omega * r - (dy / r) * inward + (gx / mag) * along;
      out.respawn = r < Math.min(w, h) * 0.035;
    },
    spawn(random, w, h, out) {
      const { cx, cy } = centre(w, h);
      const rmax = Math.hypot(w, h) * 0.5;
      const a = random() * Math.PI * 2;
      const r = rmax * (0.3 + 0.7 * random());
      out.x = cx + Math.cos(a) * r;
      out.y = cy + Math.sin(a) * r;
    },
  };
}

export function UndertowSplash({ color = "#5dd6ff" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);
  React.useEffect(() => {
    const canvas = canvasRef.current;
    return canvas ? startLappetField(canvas, palette, vortexHooks()) : undefined;
  }, [palette]);
  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden" />;
}
