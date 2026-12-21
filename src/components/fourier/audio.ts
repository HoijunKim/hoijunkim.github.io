// One AudioContext for every live figure on the page, and one sound at a time.

let ctx: AudioContext | undefined;
let current: (() => void) | undefined;

/** call from a click: browsers only start audio inside a user gesture */
export function audio(): AudioContext {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

/** start sounding: whatever sounded before is stopped through the stop it registered */
export function claim(stop: () => void) {
  const before = current;
  current = stop;
  if (before && before !== stop) before();
}

export function release(stop: () => void) {
  if (current === stop) current = undefined;
}

/** a one-shot clip at a fixed gain, faded in and out so it does not click */
export function playClip(x: Float32Array, gain: number) {
  const c = audio();
  const fade = Math.round(0.02 * c.sampleRate);
  const buf = c.createBuffer(1, x.length, c.sampleRate);
  buf.copyToChannel(
    Float32Array.from(x, (v, i) => v * gain * Math.min(1, i / fade, (x.length - 1 - i) / fade)),
    0,
  );
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(c.destination);
  const stop = () => src.stop();
  src.onended = () => release(stop);
  claim(stop);
  src.start();
}

const FADE = 0.02;

/**
 * A looping sound that can be swapped while it plays: each new loop fades in
 * over the last and starts where the last one had got to, so a slider can
 * reshape the sound without a click. onStop runs however it stops - by its own
 * button or because another figure started.
 */
export class Loop {
  private voice?: { src: AudioBufferSourceNode; gain: GainNode };
  private t0 = 0;
  private readonly halt = () => {
    this.fade();
    this.onStop();
  };

  constructor(private readonly onStop: () => void) {}

  get playing() {
    return !!this.voice;
  }

  start(x: Float32Array) {
    claim(this.halt);
    this.t0 = audio().currentTime;
    this.put(x);
  }

  stop() {
    this.fade();
    release(this.halt);
    this.onStop();
  }

  /** replace what is playing; does nothing when nothing is */
  swap(x: Float32Array) {
    if (this.voice) this.put(x);
  }

  private put(x: Float32Array) {
    const c = audio();
    const t = c.currentTime;
    const buf = c.createBuffer(1, x.length, c.sampleRate);
    buf.copyToChannel(x, 0);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + FADE);
    src.connect(gain).connect(c.destination);
    src.start(t, (t - this.t0) % buf.duration);
    this.fade();
    this.voice = { src, gain };
  }

  private fade() {
    if (!this.voice) return;
    const { src, gain } = this.voice;
    const t = audio().currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + FADE);
    src.stop(t + FADE);
    this.voice = undefined;
  }
}
