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
