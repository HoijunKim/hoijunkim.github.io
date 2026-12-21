import { fft } from "./fft.ts";
import type { Sine } from "./sines.ts";

/** the analyser's decibels as amplitudes, from 0 Hz up to topHz */
export function linearBins(db: ArrayLike<number>, binHz: number, topHz: number): Float32Array {
  const n = Math.min(db.length, Math.round(topHz / binHz) + 1);
  return Float32Array.from({ length: n }, (_, k) => 10 ** (db[k] / 20));
}

/** index of the first rising zero crossing that leaves n samples after it, else 0 */
export function triggerAt(x: Float32Array, n: number): number {
  for (let i = 1; i + n <= x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) return i;
  return 0;
}

/** n samples starting at the first rising zero crossing, so successive frames line up */
export const triggered = (x: Float32Array, n: number) => x.subarray(triggerAt(x, n), triggerAt(x, n) + n);

// below this, mains hum rather than a voice
const LOW_HZ = 70;
// a peak more than 60 dB under the loudest is the window's sidelobe or rounding, not a sine
const DEPTH = 1e-3;

/**
 * The loudest sines in x below topHz, loudest first, each with the amplitude,
 * frequency and phase that rebuild it from x's first sample. x.length must be
 * a power of two. A Hann window keeps one peak from bleeding into the next;
 * Grandke's two-bin ratio then places a peak between bins exactly, for that
 * window, and the window's own shape gives back the amplitude it took.
 */
export function topSines(x: Float32Array, rate: number, topHz: number, n: number): Sine[] {
  const N = x.length;
  const { re, im, mag } = hann(x);
  const binHz = rate / N;
  const peaks: Sine[] = [];
  for (let k = Math.max(2, Math.ceil(LOW_HZ / binHz)); k < Math.min(N / 2 - 1, topHz / binHz); k++) {
    if (mag[k] === 0 || mag[k] < mag[k - 1] || mag[k] <= mag[k + 1]) continue;
    const right = mag[k + 1] > mag[k - 1];
    const a = (right ? mag[k + 1] : mag[k - 1]) / mag[k];
    const d = ((right ? 1 : -1) * (2 * a - 1)) / (a + 1);
    const sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
    const freq = (k + d) * binHz;
    if (freq >= topHz) continue;
    peaks.push({
      freq,
      amp: (4 * mag[k]) / N / (sinc / (1 - d * d)),
      phase: Math.atan2(im[k], re[k]) + Math.PI / 2 - (Math.PI * d * (N - 1)) / N,
    });
  }
  peaks.sort((p, q) => q.amp - p.amp);
  return peaks.filter((p) => p.amp >= peaks[0].amp * DEPTH).slice(0, n);
}

function hann(x: Float32Array) {
  const N = x.length;
  const re = Float64Array.from(x, (v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)));
  const im = new Float64Array(N);
  fft(re, im);
  return { re, im, mag: Float64Array.from({ length: N / 2 }, (_, k) => Math.hypot(re[k], im[k])) };
}

/** x's amplitude at each bin up to topHz, through the same window topSines uses; a sine on a bin reads true */
export function spectrumOf(x: Float32Array, rate: number, topHz: number): Float32Array {
  const { mag } = hann(x);
  return Float32Array.from(mag.subarray(0, Math.round((topHz * x.length) / rate) + 1), (m) => (4 * m) / x.length);
}

/** the share of x's energy the sines carry: a sine of amplitude a has mean square a²/2 */
export function energyShare(sines: readonly Sine[], x: ArrayLike<number>): number {
  let total = 0;
  for (let i = 0; i < x.length; i++) total += x[i] * x[i];
  if (total === 0) return 0;
  return sines.reduce((sum, s) => sum + (s.amp * s.amp) / 2, 0) / (total / x.length);
}
