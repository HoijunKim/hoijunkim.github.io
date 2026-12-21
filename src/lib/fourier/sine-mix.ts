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
  // 1 fits any single sine; two sliders on one frequency add, so grow only then
  const specMax = Math.max(1, ...a);
  return {
    sum: wave(sines),
    parts: sines.length > 1 ? sines.map((s) => wave([s])) : [],
    spectrum: spikePath(a, SPECTRUM.w, SPECTRUM.h, specMax),
    specMax,
    // one per sine at its own height, so a doubled bar still shows both
    knobs: sines.map((s) => ({ x: s.freq * PX_PER_HZ, y: SPECTRUM.h - (s.amp / specMax) * SPECTRUM.h })),
  };
}

const PX_PER_HZ = SPECTRUM.w / SPECTRUM.top;

/** where a dragged knob sits, read back as frequency and amplitude */
export const fromKnob = (k: { x: number; y: number }, specMax: number) => ({
  freq: k.x / PX_PER_HZ,
  amp: ((SPECTRUM.h - k.y) / SPECTRUM.h) * specMax,
});

/**
 * The mix as a loop for live playback. Every slider frequency is a multiple of
 * 10 Hz, so 0.1 s holds whole cycles of all of them and repeats without a seam.
 * Scaled like the wave picture - by the loudest the sliders allow, not by this
 * mix's own peak - so a quieter slider sounds quieter.
 */
export function loopSamples(sines: readonly Sine[], rate: number, full = sines.length): Float32Array {
  const n = rate % 10 === 0 ? rate / 10 : rate;
  const scale = 0.2 / full;
  return Float32Array.from(sumOfSines(sines, n, rate), (v) => v * scale);
}
