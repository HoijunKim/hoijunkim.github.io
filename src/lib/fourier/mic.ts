/** the analyser's decibels as amplitudes, from 0 Hz up to topHz */
export function linearBins(db: ArrayLike<number>, binHz: number, topHz: number): Float32Array {
  const n = Math.min(db.length, Math.round(topHz / binHz) + 1);
  return Float32Array.from({ length: n }, (_, k) => 10 ** (db[k] / 20));
}

/** n samples starting at the first rising zero crossing, so successive frames line up */
export function triggered(x: Float32Array, n: number): Float32Array {
  for (let i = 1; i + n <= x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) return x.subarray(i, i + n);
  return x.subarray(0, n);
}
