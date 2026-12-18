import { test } from "node:test";
import assert from "node:assert/strict";
import { fft, amplitudes } from "./fft.ts";
import { sumOfSines } from "./sines.ts";
import { wavePath, spikePath } from "./paths.ts";
import { sineMixPaths } from "./sine-mix.ts";

test("fft matches a naive DFT", () => {
  const n = 64;
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const re = Float64Array.from({ length: n }, rand);
  const im = Float64Array.from({ length: n }, rand);
  const want = Array.from({ length: n }, (_, k) => {
    let r = 0, i = 0;
    for (let t = 0; t < n; t++) {
      const a = (-2 * Math.PI * k * t) / n;
      r += re[t] * Math.cos(a) - im[t] * Math.sin(a);
      i += re[t] * Math.sin(a) + im[t] * Math.cos(a);
    }
    return [r, i];
  });
  fft(re, im);
  for (let k = 0; k < n; k++) {
    assert.ok(Math.abs(re[k] - want[k][0]) < 1e-9 && Math.abs(im[k] - want[k][1]) < 1e-9, `bin ${k}`);
  }
});

test("fft rejects a length that is not a power of two", () => {
  assert.throws(() => fft(new Float64Array(12), new Float64Array(12)), RangeError);
});

test("amplitudes recover three sines on exact bins", () => {
  const x = sumOfSines(
    [{ amp: 1, freq: 220, phase: 0 }, { amp: 0.5, freq: 440, phase: 1 }, { amp: 0.25, freq: 660, phase: 2 }],
    8192,
    8192,
  );
  const a = amplitudes(x);
  assert.equal(a.length, 4097);
  assert.ok(Math.abs(a[220] - 1) < 1e-9 && Math.abs(a[440] - 0.5) < 1e-9 && Math.abs(a[660] - 0.25) < 1e-9);
  assert.ok(Math.max(...a.filter((_, k) => ![220, 440, 660].includes(k))) < 1e-9);
});

test("sumOfSines with phase pi/2 starts at amp", () => {
  assert.ok(Math.abs(sumOfSines([{ amp: 0.7, freq: 100, phase: Math.PI / 2 }], 4, 8000)[0] - 0.7) < 1e-12);
});

test("all-zero amplitudes give a flat, finite path", () => {
  const d = wavePath(sumOfSines([{ amp: 0, freq: 300, phase: 0 }], 960, 48000), 600, 200, 0);
  assert.ok(!d.includes("NaN") && d.startsWith("M0.0,100.0"));
});

test("wavePath maps +yMax to the top and -yMax to the bottom", () => {
  assert.equal(wavePath([1, -1], 10, 20, 1), "M0.0,0.0L10.0,20.0");
});

test("spikePath draws one line per bin above the floor", () => {
  assert.equal(spikePath([0, 0.5, 0, 1, 0], 8, 10, 1), "M2.0,10V5.0M6.0,10V0.0");
});

test("sineMixPaths puts a full spike at 220 Hz and a half one at 440 Hz", () => {
  const { spectrum } = sineMixPaths([{ amp: 1, freq: 220, phase: 0 }, { amp: 0.5, freq: 440, phase: 0 }]);
  assert.ok(spectrum.includes("M110.0,140V0.0") && spectrum.includes("M220.0,140V70.0"), spectrum);
});

test("sineMixPaths keeps the wave scale fixed, so a louder sine draws taller", () => {
  const top = (amp: number) => sineMixPaths([{ amp, freq: 440, phase: Math.PI / 2 }]).sum.split("L")[0];
  assert.equal(top(1), "M0.0,0.0");
  assert.equal(top(0.5), "M0.0,50.0");
});

test("sineMixPaths draws one faint part per sine only when there are several", () => {
  assert.equal(sineMixPaths([{ amp: 1, freq: 440, phase: 0 }]).parts.length, 0);
  assert.equal(sineMixPaths([{ amp: 1, freq: 220, phase: 0 }, { amp: 1, freq: 330, phase: 0 }]).parts.length, 2);
});

test("sineMixPaths keeps a doubled bar inside the box when two sines share a frequency", () => {
  const { spectrum } = sineMixPaths([{ amp: 1, freq: 440, phase: 0 }, { amp: 1, freq: 440, phase: 0 }, { amp: 0.5, freq: 220, phase: 0 }]);
  assert.ok(spectrum.includes("M220.0,140V0.0") && spectrum.includes("M110.0,140V105.0"), spectrum);
});
