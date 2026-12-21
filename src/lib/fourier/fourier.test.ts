import { test } from "node:test";
import assert from "node:assert/strict";
import { fft, amplitudes } from "./fft.ts";
import { sumOfSines } from "./sines.ts";
import { wavePath, spikePath } from "./paths.ts";
import { sineMixPaths, fromKnob, loopSamples } from "./sine-mix.ts";
import { linearBins, triggered, triggerAt, topSines, energyShare, spectrumOf } from "./mic.ts";
import { barPath } from "./paths.ts";
import { seriesSines, partialPeak, stackPaths, MAX_TERMS } from "./series.ts";
import { star, resample, arrows, keep, joints, trace, missPercent } from "./epicycles.ts";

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

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test("sineMixPaths puts each sine's knob on top of its own bar", () => {
  const p = sineMixPaths([{ amp: 1, freq: 220, phase: 0 }, { amp: 0.5, freq: 440, phase: 0 }]);
  assert.deepEqual(p.knobs, [{ x: 110, y: 0 }, { x: 220, y: 70 }]);
});

test("fromKnob reads a knob back as its sine, even on a doubled bar", () => {
  const p = sineMixPaths([{ amp: 1, freq: 440, phase: 0 }, { amp: 0.5, freq: 440, phase: 0 }]);
  const s = fromKnob(p.knobs[1], p.specMax);
  near(s.freq, 440, 1e-9);
  near(s.amp, 0.5, 1e-3);
});

test("loopSamples is 0.1 s that repeats without a seam", () => {
  const sines = [{ amp: 1, freq: 220, phase: 0.3 }, { amp: 0.5, freq: 990, phase: 0 }];
  const x = loopSamples(sines, 48000);
  assert.equal(x.length, 4800);
  near(x[0], sumOfSines(sines, 4801, 48000)[4800] * (0.2 / sines.length));
});

test("loopSamples falls back to a whole second when the rate has no tenth", () => {
  assert.equal(loopSamples([{ amp: 1, freq: 440, phase: 0 }], 11025).length, 11025);
});

test("loopSamples gets quieter when the amplitude slider does", () => {
  const peak = (amp: number) => Math.max(...loopSamples([{ amp, freq: 440, phase: 0 }], 48000).map(Math.abs));
  near(peak(0.5) / peak(1), 0.5, 1e-3);
});

test("linearBins turns decibels into amplitudes up to the top frequency", () => {
  const db = new Float32Array(4096).fill(-Infinity);
  db[10] = -20;
  const a = linearBins(db, 5, 100);
  assert.equal(a.length, 21);
  near(a[10], 0.1);
  assert.equal(a[0], 0);
});

test("triggered starts on a rising zero crossing, so the wave holds still", () => {
  const x = Float32Array.from({ length: 1000 }, (_, i) => Math.sin((2 * Math.PI * i) / 100 + 2));
  const y = triggered(x, 200);
  assert.equal(y.length, 200);
  assert.ok(y[0] >= 0 && y[0] < 0.1 && y[1] > y[0], `${y[0]}, ${y[1]}`);
});

test("triggered falls back to the start when nothing crosses zero", () => {
  assert.equal(triggered(new Float32Array(500).fill(0.3), 200).length, 200);
});

// a held vowel stand-in: off-bin harmonics, as a real voice would give
const VOICE = [
  { amp: 0.5, freq: 150.3, phase: 0.4 },
  { amp: 0.3, freq: 300.6, phase: 2.0 },
  { amp: 0.1, freq: 450.9, phase: -1.0 },
];
const voiceAt = (rate: number) => Float32Array.from(sumOfSines(VOICE, 32768, rate));

test("topSines finds off-bin sines with their amplitude and phase, loudest first", () => {
  const got = topSines(voiceAt(48000), 48000, 2000, 3);
  assert.equal(got.length, 3);
  got.forEach((s, i) => {
    near(s.freq, VOICE[i].freq, 0.05);
    near(s.amp, VOICE[i].amp, VOICE[i].amp * 0.01);
    near(Math.atan2(Math.sin(s.phase - VOICE[i].phase), Math.cos(s.phase - VOICE[i].phase)), 0, 0.05);
  });
});

test("topSines rebuilds the wave it was given", () => {
  const x = voiceAt(44100);
  const y = sumOfSines(topSines(x, 44100, 2000, 3), x.length, 44100);
  const err = Math.max(...x.map((v, i) => Math.abs(v - y[i])));
  assert.ok(err < 0.02, `max error ${err}`);
});

test("topSines ignores what lies above the top frequency and returns nothing for silence", () => {
  const x = Float32Array.from(sumOfSines([{ amp: 1, freq: 3000, phase: 0 }, ...VOICE], 32768, 48000));
  assert.ok(topSines(x, 48000, 2000, 10).every((s) => s.freq < 2000));
  assert.deepEqual(topSines(new Float32Array(32768), 48000, 2000, 10), []);
});

test("energyShare says how much of the sound the kept sines carry", () => {
  const x = voiceAt(48000);
  near(energyShare(VOICE, x), 1, 0.01);
  near(energyShare(VOICE.slice(0, 1), x), 0.125 / 0.175, 0.01);
  assert.equal(energyShare(VOICE, new Float32Array(100)), 0);
});

test("triggerAt gives the index triggered starts from", () => {
  const x = Float32Array.from({ length: 1000 }, (_, i) => Math.sin((2 * Math.PI * i) / 100 + 2));
  assert.equal(triggered(x, 200)[0], x[triggerAt(x, 200)]);
});

test("barPath stands one bar per sine at its frequency", () => {
  assert.equal(barPath([{ amp: 1, freq: 500, phase: 0 }, { amp: 0.5, freq: 1000, phase: 0 }], 2000, 600, 140, 1), "M150.0,140V0.0M300.0,140V70.0");
});

test("spectrumOf reads a sine on an exact bin at its own amplitude, up to the top frequency", () => {
  const rate = 32768;
  const a = spectrumOf(Float32Array.from(sumOfSines([{ amp: 0.4, freq: 500, phase: 1 }], 32768, rate)), rate, 2000);
  assert.equal(a.length, 2001);
  near(a[500], 0.4, 1e-6);
  near(Math.max(...a), 0.4, 1e-6);
});

test("topSines does not pass rounding noise off as sines", () => {
  assert.equal(topSines(voiceAt(48000), 48000, 2000, 10).length, 3);
});

test("seriesSines: a square wave is odd multiples at 4/(πk), a sawtooth every multiple at 2/(πk) with alternating sign", () => {
  const sq = seriesSines("square", 3);
  assert.deepEqual(sq.map((s) => s.freq), [110, 330, 550]);
  sq.forEach((s, i) => near(s.amp, 4 / (Math.PI * (2 * i + 1))));
  const saw = seriesSines("sawtooth", 3);
  assert.deepEqual(saw.map((s) => s.freq), [110, 220, 330]);
  [2 / Math.PI, 1 / Math.PI, 2 / (3 * Math.PI)].forEach((a, i) => near(saw[i].amp, a));
  assert.deepEqual(saw.map((s) => s.phase), [0, Math.PI, 0]);
});

test("partialPeak matches the dense NumPy sums, and the square's horn does not shrink", () => {
  near(partialPeak("square", 1), 1.2732, 1e-4);
  near(partialPeak("square", 3), 1.1884, 1e-4);
  near(partialPeak("square", 40), 1.1790, 1e-4);
  near(partialPeak("sawtooth", 40), 1.1545, 1e-4);
});

test("stackPaths draws every bar faintly and the added ones on top", () => {
  const p = stackPaths("square", 5);
  assert.equal(p.added.match(/M/g)!.length, 5);
  assert.equal(p.comb.match(/M/g)!.length, MAX_TERMS);
  near(p.peak, partialPeak("square", 5));
});

test("loopSamples can be scaled to a fixed full scale", () => {
  const s = seriesSines("square", 1);
  const x = loopSamples(s, 48000, 1.4);
  near(Math.max(...x), (0.2 * (4 / Math.PI)) / 1.4, 1e-4);
});

test("resample walks a closed line at equal steps, and a stroke that never moves stays a point", () => {
  const sq = resample([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], 8);
  const want = [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]];
  sq.forEach((p, i) => { near(p.x, want[i][0]); near(p.y, want[i][1]); });
  assert.deepEqual(resample([{ x: 3, y: 4 }, { x: 3, y: 4 }], 4), Array(4).fill({ x: 3, y: 4 }));
});

test("arrows of a circle: the centre, then one arrow turning once", () => {
  const pts = Array.from({ length: 64 }, (_, j) => ({ x: 1 + 2 * Math.cos((2 * Math.PI * j) / 64), y: 1 + 2 * Math.sin((2 * Math.PI * j) / 64) }));
  const a = arrows(pts);
  assert.equal(a[0].k, 0);
  near(a[0].re, 1); near(a[0].im, 1);
  assert.equal(a[1].k, 1);
  near(a[1].r, 2);
  const tip = joints(keep(a, 1), 0.25).at(-1)!;
  near(tip.x, 1); near(tip.y, 3);
});

test("all the arrows retrace the line, and fewer miss it by more", () => {
  const pts = resample(star(), 256);
  const a = arrows(pts);
  trace(a, 256).forEach((p, j) => { near(p.x, pts[j].x, 1e-9); near(p.y, pts[j].y, 1e-9); });
  near(missPercent(pts, a), 0, 1e-9);
  const miss = [1, 3, 10, 30].map((k) => missPercent(pts, keep(a, k)));
  miss.slice(1).forEach((m, i) => assert.ok(m < miss[i], `${miss}`));
});
