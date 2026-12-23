"use client";

import * as React from "react";

import { createSplashPalette } from "./lib/color";
import { fsin, startLappetField, type LappetFieldHooks } from "./lib/lappet-field";
import { fcos } from "./lib/trig";

/** Vortex controls. */
const SPIN = 0.35; // rad/s the whole field turns (clockwise)
const TWIST = 3.2; // extra turn at the very centre (so the arms trail into a spiral)
const PULL = 0.11; // how strongly rings of the field are drawn inward
const ARMS = 3; // spiral arms
const WIND = 2.4; // how tightly the arms wind (turns per decade of radius)
const ARM_SPIN = 0.5; // rad/s the arms turn
const INFLOW = 0.055; // particles' inward speed, as a fraction of the screen's short side per second

/**
 * Undertow: a spinning full-screen vortex. The same lappet field (colour) and particle system as Iridescence, but the
 * space the field is read from is twisted around the centre, the particles spiral in, and it is shaded as its own
 * thing: logarithmic spiral arms with fine filaments, a dark void at the centre and a glowing ring around it
 * (Iridescence is shaded as marbled contour lines).
 */
function vortexHooks(): LappetFieldHooks {
  // per-pixel constants (the centre is fixed), filled on first use after each resize
  let cache = new Float32Array(0);
  let ready = new Uint8Array(0);
  const centre = (w: number, h: number) => ({ cx: w * 0.5, cy: h * 0.5, reach: Math.min(w, h) * 0.55 });
  return {
    speed: 0.6,
    shade(f, x, y, i, n, time, w, h, out) {
      if (cache.length !== n * 4) {
        cache = new Float32Array(n * 4);
        ready = new Uint8Array(n);
      }
      const o = i * 4;
      if (!ready[i]) {
        ready[i] = 1;
        const ref = Math.min(w, h);
        const dx = x - w * 0.5;
        const dy = y - h * 0.5;
        const r = Math.sqrt(dx * dx + dy * dy) + 0.001;
        const theta = Math.atan2(dy, dx);
        cache[o] = ARMS * theta + WIND * 2.302585 * Math.log(r / ref) * ARMS * 0.5; // arm phase (log spiral)
        cache[o + 1] = r * 0.045; // filament phase
        // brighter toward the centre, a void in the middle, a ring around it
        const void_ = Math.max(0, Math.min(1, (r - ref * 0.045) / (ref * 0.1)));
        cache[o + 2] = (0.42 + 0.9 * Math.exp(-r / (ref * 0.55))) * (void_ * void_ * (3 - 2 * void_));
        const ringU = (r - ref * 0.15) / (ref * 0.035);
        cache[o + 3] = Math.exp(-ringU * ringU);
      }
      const phase = cache[o] - time * ARM_SPIN;
      let arm = 0.5 + 0.5 * fsin(phase);
      arm = arm * arm * (3 - 2 * arm);
      const arm3 = arm * arm * arm;
      const filament = 0.5 + 0.5 * fsin(phase * 5 + cache[o + 1] - time * 1.2);
      const tint = 0.55 + 0.45 * Math.min(1, f * 0.7); // the field's own variation, kept subtle
      out.light = (0.1 + 0.9 * arm3) * (0.6 + 0.4 * filament) * cache[o + 2] * tint + cache[o + 3] * 0.55;
      out.glow = arm3 * filament * cache[o + 2] * 0.55 + cache[o + 3] * 0.9;
    },
    warp(x, y, time, w, h, out) {
      const { cx, cy, reach } = centre(w, h);
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.sqrt(dx * dx + dy * dy) + 0.001;
      const inner = Math.exp(-r / reach);
      // rings drift inward; the centre turns faster than the rim
      const rr = r * (1 + PULL * fsin(r * 0.012 + time * 1.6));
      const k = rr / r;
      const a = time * SPIN + inner * TWIST;
      const c = fcos(a);
      const s = fsin(a);
      out.x = cx + (dx * k * c + dy * k * s);
      out.y = cy + (-dx * k * s + dy * k * c);
    },
    velocity(x, y, _time, gx, gy, _f, w, h, out) {
      const { cx, cy, reach } = centre(w, h);
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.sqrt(dx * dx + dy * dy) + 0.001;
      const inner = Math.exp(-r / reach);
      const omega = SPIN * (1 + 2.2 * inner); // rad/s, the same turn the field has
      const inward = Math.min(w, h) * INFLOW * (0.35 + inner);
      const mag = Math.sqrt(gx * gx + gy * gy) + 0.02;
      const along = Math.min(w, h) * 0.012; // a little drift along the field's contours
      out.x = (-dy / r) * omega * r - (dx / r) * inward + (-gy / mag) * along;
      out.y = (dx / r) * omega * r - (dy / r) * inward + (gx / mag) * along;
      out.respawn = r < Math.min(w, h) * 0.035;
    },
    spawn(random, w, h, out) {
      const { cx, cy } = centre(w, h);
      const rmax = Math.sqrt(w * w + h * h) * 0.5;
      const a = random() * Math.PI * 2;
      const r = rmax * (0.3 + 0.7 * random());
      out.x = cx + fcos(a) * r;
      out.y = cy + fsin(a) * r;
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
