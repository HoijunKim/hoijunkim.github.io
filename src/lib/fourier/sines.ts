/** one sine: amplitude, frequency in Hz, phase in radians */
export type Sine = { amp: number; freq: number; phase: number };

/** n samples at fs of the sum of the sines */
export function sumOfSines(sines: readonly Sine[], n: number, fs: number): Float64Array {
  const x = new Float64Array(n);
  for (const { amp, freq, phase } of sines) {
    const w = (2 * Math.PI * freq) / fs;
    for (let t = 0; t < n; t++) x[t] += amp * Math.sin(w * t + phase);
  }
  return x;
}
