import type { Sine } from "./sines.ts";
import { wavePath } from "./paths.ts";

/** the HarmonicStack figure: a 110 Hz wave and its first 40 harmonics, up to 8800 Hz */
export type Wave = "square" | "sawtooth";
export const F0 = 110;
export const MAX_TERMS = 40;
export const TOP_HZ = 80 * F0;
export const Y_MAX = 1.4;

const kOf = (wave: Wave, i: number) => (wave === "square" ? 2 * i + 1 : i + 1);

/**
 * The first terms of the wave's Fourier series. A square wave of height ±1 has
 * only odd harmonics, at 4/(πk); a sawtooth climbing from -1 to 1 has every
 * harmonic at 2/(πk), the even ones turned over.
 */
export function seriesSines(wave: Wave, terms: number): Sine[] {
  return Array.from({ length: terms }, (_, i) => {
    const k = kOf(wave, i);
    return wave === "square"
      ? { amp: 4 / (Math.PI * k), freq: k * F0, phase: 0 }
      : { amp: 2 / (Math.PI * k), freq: k * F0, phase: k % 2 ? 0 : Math.PI };
  });
}

/** the wave the series is heading for, at u periods */
const target = (wave: Wave, u: number) => (wave === "square" ? (u % 1 < 0.5 ? 1 : -1) : 2 * ((u + 0.5) % 1) - 1);

const at = (sines: readonly Sine[], u: number) =>
  sines.reduce((sum, s) => sum + s.amp * Math.sin(2 * Math.PI * (s.freq / F0) * u + s.phase), 0);

/**
 * The highest point of the partial sum over one period: a grid fine enough to
 * land on the right lobe of the top harmonic, then ternary search inside it.
 */
export function partialPeak(wave: Wave, terms: number): number {
  const sines = seriesSines(wave, terms);
  const n = 16 * kOf(wave, terms - 1) + 64;
  let best = 0;
  for (let j = 1; j < n; j++) if (at(sines, j / n) > at(sines, best / n)) best = j;
  let lo = (best - 1) / n, hi = (best + 1) / n;
  for (let i = 0; i < 60; i++) {
    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
    if (at(sines, m1) < at(sines, m2)) lo = m1;
    else hi = m2;
  }
  return at(sines, (lo + hi) / 2);
}

const W = 600, H = 200, SPEC_H = 140;
// over two periods, 15 points a cycle of the 40th square harmonic: enough to draw its ripple
const POINTS = 1200;

const bars = (sines: readonly Sine[]) =>
  sines.map((s) => `M${((s.freq / TOP_HZ) * W).toFixed(1)},${SPEC_H}V${(SPEC_H - (s.amp / (4 / Math.PI)) * SPEC_H).toFixed(1)}`).join("");

/** two periods of the target and of the partial sum, every bar up to MAX_TERMS, and the added ones */
export function stackPaths(wave: Wave, terms: number) {
  const sines = seriesSines(wave, terms);
  const u = Array.from({ length: POINTS }, (_, j) => (2 * j) / (POINTS - 1));
  return {
    target: wavePath(u.map((v) => target(wave, v)), W, H, Y_MAX),
    sum: wavePath(u.map((v) => at(sines, v)), W, H, Y_MAX),
    comb: bars(seriesSines(wave, MAX_TERMS)),
    added: bars(sines),
    peak: partialPeak(wave, terms),
  };
}
