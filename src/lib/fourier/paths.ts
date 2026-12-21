import type { Sine } from "./sines.ts";

/** SVG path of a signal across w; +yMax at the top, -yMax at the bottom */
export function wavePath(x: ArrayLike<number>, w: number, h: number, yMax: number): string {
  const m = yMax > 0 ? yMax : 1;
  const step = x.length > 1 ? w / (x.length - 1) : 0;
  let d = "";
  for (let i = 0; i < x.length; i++) {
    const y = h / 2 - (x[i] / m) * (h / 2);
    d += `${i ? "L" : "M"}${(i * step).toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}

/** one vertical line per bin standing above the floor, rising from the baseline at h */
export function spikePath(a: ArrayLike<number>, w: number, h: number, yMax: number, floor = 1e-3): string {
  const step = a.length > 1 ? w / (a.length - 1) : 0;
  let d = "";
  for (let k = 0; k < a.length; k++) {
    if (a[k] > floor) d += `M${(k * step).toFixed(1)},${h}V${(h - (a[k] / yMax) * h).toFixed(1)}`;
  }
  return d;
}

/** one bar per sine, at its frequency on an axis running from 0 to topHz */
export const barPath = (sines: readonly Sine[], topHz: number, w: number, h: number, yMax: number): string =>
  sines.map((s) => `M${((s.freq / topHz) * w).toFixed(1)},${h}V${(h - (s.amp / yMax) * h).toFixed(1)}`).join("");
