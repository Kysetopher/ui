"use client";

import * as React from "react";
import { startAnimationLoop } from "./lib/animation";
import { createSplashPalette } from "./lib/color";

// Shards: the portfolio home page's hero (CubeHexMorph's "shards" scene, before the box assembles). Small iso cubes
// sit on an even, staggered mesh; a warped moire drifts across it and opens each cube's three faces apart (out from the
// cube and turned) and closes them again, so cubes form and dissolve in waves. No line work: the faces read by light
// alone (top lit, left half, right shaded), in the theme's colour. Units are the original 1600x1000 stage, scaled to
// cover the canvas; the mesh repeats to fill any size.

const TARGET_FPS = 30;
/** Faces a little quieter than on the portfolio page: here it sits behind windows. */
const FACE_ALPHA = 0.72;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

const VIEW_W = 1600;
const VIEW_H = 1000;
const CX = VIEW_W / 2;
const CY = VIEW_H / 2;

const MESH_SPACING_X = 200;
const MESH_SPACING_Y = 140;
/** A cube's edge, how far each face moves out when its cube is fully apart, and how far it turns. */
const SHARD_EDGE = 44;
const SHARD_REACH = 30;
const SHARD_TURN = 0.5;
/** The moire that opens and closes the cubes; bands sized to the mesh so neighbours sit at different stages. */
const SHARD_PERIOD_R = 200;
const SHARD_PERIOD_D = 280;
const SHARD_JITTER = 0.17;
const SHARD_TRAVEL = 0.28;
const SHARD_FORM_AT = 0.12;
const SHARD_FORM_BAND = 0.7;
/** Warps: the field's sampling coordinates, the mesh positions, each cube's depth (nearer = larger). */
const SHARD_FIELD_WARP = 60;
const SHARD_MESH_WARP = 14;
const SHARD_DEPTH = 0.12;
const MOIRE_DRIFT_R = 0.045;
const MOIRE_DRIFT_D = 0.035;

type Pt = [number, number];
type AxisName = "x" | "y" | "z";
const COS30 = Math.cos(Math.PI / 6);
const ISO: Record<AxisName, Pt> = { x: [COS30, 0.5], y: [0, -1], z: [-COS30, 0.5] };
/** Each visible face: its normal axis and the two axes spanning it. */
const FACE_AXES: [AxisName, AxisName, AxisName][] = [
  ["y", "x", "z"],
  ["x", "y", "z"],
  ["z", "y", "x"],
];
const TURN: Record<AxisName, number> = { y: 0, x: 1, z: -1 };
const CORNERS: Pt[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** How closed the cube on mesh slot (x, y) is right now, 0 (apart) .. 1. */
function shardField(x: number, y: number, s: number) {
  const fx = x + SHARD_FIELD_WARP * (Math.sin(y / 340 + s * 0.31) + 0.6 * Math.sin((x + y) / 520 - s * 0.23));
  const fy = y + SHARD_FIELD_WARP * (Math.sin(x / 410 - s * 0.27) + 0.6 * Math.cos((x - y) / 480 + s * 0.19));
  const periodR = SHARD_PERIOD_R * (1 + SHARD_JITTER * Math.sin(s * MOIRE_DRIFT_R * Math.PI * 2));
  const periodD = SHARD_PERIOD_D * (1 + SHARD_JITTER * Math.sin(s * MOIRE_DRIFT_D * Math.PI * 2));
  const dx = fx - CX;
  const dy = fy - CY;
  const travel = s * SHARD_TRAVEL;
  const radial = Math.cos((Math.hypot(dx, dy) + CX) / periodR - travel);
  const diagonal = Math.cos((dx + dy) / periodD + travel * 0.7);
  const inverted = 1 - (0.5 * (radial + diagonal) + 1) / 2;
  return smoothstep(clamp01((inverted - SHARD_FORM_AT) / SHARD_FORM_BAND));
}

/** Where the cube on mesh slot (x, y) has drifted to, and its depth as a scale. */
function meshWarp(x: number, y: number, s: number) {
  return {
    dx: SHARD_MESH_WARP * Math.sin(y / 620 + s * 0.23 + 1.3),
    dy: SHARD_MESH_WARP * 0.7 * Math.sin(x / 780 - s * 0.19),
    scale: 1 + SHARD_DEPTH * Math.sin((x + 0.6 * y) / 900 + s * 0.15),
  };
}

const parseRgb = (s: string): [number, number, number] => s.split(",").map((v) => Number(v.trim())) as [number, number, number];
const mixRgb = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(", ");

export function ShardsSplash({ color = "#38bdf8" }: { color?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Face colours by how lit the face is (light alone, one hue): shaded faces near the theme colour, the lit top
    // towards its soft tint.
    const dark = parseRgb(palette.primary);
    const light = parseRgb(palette.soft);
    const faceColor = (lit: number) => mixRgb(dark, light, 0.25 + 0.75 * lit);
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let mesh: Pt[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const d = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      if (w === width && h === height && d === dpr) return;
      width = w;
      height = h;
      dpr = d;
      canvas.width = Math.floor(w * d);
      canvas.height = Math.floor(h * d);
      // The stage's even mesh, repeated until it covers the visible part of the stage (plus a slot of margin).
      const k = Math.max(w / VIEW_W, h / VIEW_H);
      const halfW = w / k / 2 + MESH_SPACING_X;
      const halfH = h / k / 2 + MESH_SPACING_Y;
      const rows = Math.ceil(halfH / MESH_SPACING_Y);
      const cols = Math.ceil(halfW / MESH_SPACING_X);
      mesh = [];
      for (let r = -rows; r <= rows; r++) {
        for (let c = -cols; c <= cols; c++) {
          mesh.push([CX + c * MESH_SPACING_X + (r % 2 ? MESH_SPACING_X / 2 : 0) - MESH_SPACING_X / 4, CY + r * MESH_SPACING_Y + MESH_SPACING_Y / 2]);
        }
      }
    };

    const draw = (nowMs: number) => {
      if (!width || !height) return;
      const seconds = reduceMotion ? 12 : nowMs / 1000;
      const k = Math.max(width / VIEW_W, height / VIEW_H);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = `rgb(${palette.deep})`;
      ctx.fillRect(0, 0, width, height);
      // Stage space, centred and scaled to cover (preserveAspectRatio "slice").
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (width / 2 - CX * k), dpr * (height / 2 - CY * k));

      for (const [mx, my] of mesh) {
        const warp = meshWarp(mx, my, seconds);
        const apart = 1 - shardField(mx, my, seconds);
        const cx = mx + warp.dx;
        const cy = my + warp.dy;
        const e = SHARD_EDGE * warp.scale;
        const depthAlpha = 1 + Math.max(-0.35, Math.min(0.25, (warp.scale - 1) * 2.2));
        for (const [n, b, d] of FACE_AXES) {
          const an = ISO[n];
          const ab = ISO[b];
          const ad = ISO[d];
          // The face's corners on the cube, then moved straight out from the cube and turned.
          const fcx = cx + (an[0] * e) / 2;
          const fcy = cy + (an[1] * e) / 2;
          const ol = Math.hypot(an[0], an[1]) || 1;
          const turn = TURN[n] * SHARD_TURN * apart;
          const cos = Math.cos(turn);
          const sin = Math.sin(turn);
          const reach = SHARD_REACH * warp.scale * apart;
          const ox = (an[0] / ol) * reach;
          const oy = (an[1] / ol) * reach;
          ctx.beginPath();
          CORNERS.forEach(([sb, sd], i) => {
            const dx = ((ab[0] * sb + ad[0] * sd) * e) / 2;
            const dy = ((ab[1] * sb + ad[1] * sd) * e) / 2;
            const x = fcx + dx * cos - dy * sin + ox;
            const y = fcy + dx * sin + dy * cos + oy;
            if (i) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          });
          ctx.closePath();
          // Lit from above, the left side brighter than the right.
          const shade = 0.22 + 0.34 * clamp01(-an[1] / ol) + 0.14 * clamp01(-an[0] / ol);
          const lit = clamp01((shade - 0.22) / 0.48);
          const alpha = Math.min(1, (0.55 + 0.35 * lit) * depthAlpha) * FACE_ALPHA;
          ctx.fillStyle = `rgba(${faceColor(lit)}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    const stopLoop = startAnimationLoop({ visibilityTarget: canvas, frameBudgetMs: FRAME_INTERVAL_MS, onFrame: draw });
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    draw(performance.now());

    return () => {
      stopLoop();
      observer.disconnect();
    };
  }, [palette]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full select-none pointer-events-none overflow-hidden" />;
}
