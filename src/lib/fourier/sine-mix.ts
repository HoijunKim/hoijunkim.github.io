import { amplitudes } from "./fft.ts";
import { sumOfSines, type Sine } from "./sines.ts";
import { wavePath, spikePath } from "./paths.ts";

/** the SineMix figure: 20 ms of wave, and the spectrum from 0 to 1200 Hz */
export const WAVE = { w: 600, h: 200, fs: 48000, n: 960 } as const;
export const SPECTRUM = { w: 600, h: 140, fs: 8192, n: 8192, top: 1200 } as const;

export function sineMixPaths(sines: readonly Sine[]) {
  // A fixed scale - the loudest the sliders allow - so turning a sine up draws
  // it taller instead of rescaling the box around it.
  const yMax = sines.length;
  const wave = (s: readonly Sine[]) => wavePath(sumOfSines(s, WAVE.n, WAVE.fs), WAVE.w, WAVE.h, yMax);
  const a = amplitudes(sumOfSines(sines, SPECTRUM.n, SPECTRUM.fs)).subarray(0, SPECTRUM.top + 1);
  return {
    sum: wave(sines),
    parts: sines.length > 1 ? sines.map((s) => wave([s])) : [],
    // 1 fits any single sine; two sliders on one frequency add, so grow only then
    spectrum: spikePath(a, SPECTRUM.w, SPECTRUM.h, Math.max(1, ...a)),
  };
}
