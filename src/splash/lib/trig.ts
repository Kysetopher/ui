// Sine table: per-pixel and per-point shading would otherwise spend its whole frame in Math.sin / Math.cos.
// Nearest-entry lookup (2048 steps per turn): error under 0.0016, far below what the eye can see.
const LUT = 2048;
const SIN = new Float32Array(LUT);
for (let i = 0; i < LUT; i += 1) SIN[i] = Math.sin((i / LUT) * Math.PI * 2);
const K = LUT / (Math.PI * 2);
export const fsin = (x: number) => SIN[(x * K) & (LUT - 1)];
export const fcos = (x: number) => SIN[(x * K + LUT / 4) & (LUT - 1)];
