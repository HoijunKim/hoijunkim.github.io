/** a point on the drawing, in the figure's 0..400 box */
export type Pt = { x: number; y: number };
/** one rotating arrow: turns k times a lap, starting at (re, im), of length r */
export type Arrow = { k: number; re: number; im: number; r: number };

/** a five-pointed star, the figure's opening shape */
export function star(): Pt[] {
  return Array.from({ length: 10 }, (_, j) => {
    const a = -Math.PI / 2 + (j * Math.PI) / 5;
    const r = j % 2 ? 62 : 150;
    return { x: 200 + r * Math.cos(a), y: 200 + r * Math.sin(a) };
  });
}

/** n points at equal steps along the closed line through poly */
export function resample(poly: readonly Pt[], n: number): Pt[] {
  const seg = poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length];
    return Math.hypot(q.x - p.x, q.y - p.y);
  });
  const total = seg.reduce((a, b) => a + b, 0);
  if (total === 0) return Array.from({ length: n }, () => ({ ...poly[0] }));
  const out: Pt[] = [];
  let i = 0, start = 0;
  for (let j = 0; j < n; j++) {
    const d = (j * total) / n;
    while (start + seg[i] < d) start += seg[i++];
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const f = seg[i] ? (d - start) / seg[i] : 0;
    out.push({ x: p.x + f * (q.x - p.x), y: p.y + f * (q.y - p.y) });
  }
  return out;
}

/**
 * The line as rotating arrows: the DFT of the points read as complex numbers.
 * The arrow at frequency k starts at X_k / N and turns k times while the
 * points go round once; negative k turns the other way. The centre (k = 0)
 * comes first, then the arrows by length, so keeping the first few keeps the
 * biggest. Direct DFT: N is a few hundred, and the length need not be a power of two.
 */
export function arrows(pts: readonly Pt[]): Arrow[] {
  const N = pts.length;
  const out: Arrow[] = [];
  for (let m = 0; m < N; m++) {
    const k = m <= N / 2 ? m : m - N;
    let re = 0, im = 0;
    for (let j = 0; j < N; j++) {
      const a = (-2 * Math.PI * k * j) / N;
      re += pts[j].x * Math.cos(a) - pts[j].y * Math.sin(a);
      im += pts[j].x * Math.sin(a) + pts[j].y * Math.cos(a);
    }
    out.push({ k, re: re / N, im: im / N, r: Math.hypot(re, im) / N });
  }
  return [out[0], ...out.slice(1).sort((a, b) => b.r - a.r)];
}

/** the centre and the n biggest arrows */
export const keep = (all: readonly Arrow[], n: number) => all.slice(0, n + 1);

/** where each arrow's tail and the last arrow's tip sit after t laps */
export function joints(arrows: readonly Arrow[], t: number): Pt[] {
  let x = 0, y = 0;
  const out: Pt[] = [];
  for (const { k, re, im } of arrows) {
    const c = Math.cos(2 * Math.PI * k * t), s = Math.sin(2 * Math.PI * k * t);
    x += re * c - im * s;
    y += re * s + im * c;
    out.push({ x, y });
  }
  return out;
}

/** the line the tip draws, m points over one lap */
export const trace = (arrows: readonly Arrow[], m: number): Pt[] =>
  Array.from({ length: m }, (_, j) => joints(arrows, j / m).at(-1)!);

/** how far the kept arrows miss the line: RMS distance over the line's RMS radius from its centre, in % */
export function missPercent(pts: readonly Pt[], arrows: readonly Arrow[]): number {
  const N = pts.length;
  const got = trace(arrows, N);
  const cx = pts.reduce((s, p) => s + p.x, 0) / N, cy = pts.reduce((s, p) => s + p.y, 0) / N;
  let miss = 0, size = 0;
  pts.forEach((p, j) => {
    miss += (p.x - got[j].x) ** 2 + (p.y - got[j].y) ** 2;
    size += (p.x - cx) ** 2 + (p.y - cy) ** 2;
  });
  return size ? 100 * Math.sqrt(miss / size) : 0;
}

export const polyPath = (pts: readonly Pt[], closed = true) =>
  pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("") + (closed && pts.length ? "Z" : "");

/** one circle per arrow, centred on its tail, skipping the centre itself */
export function circlesPath(arrows: readonly Arrow[], tails: readonly Pt[]): string {
  let d = "";
  for (let i = 1; i < arrows.length; i++) {
    const { x, y } = tails[i - 1], r = arrows[i].r;
    if (r < 0.5) continue;
    d += `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r.toFixed(1)},${r.toFixed(1)} 0 1,0 ${(2 * r).toFixed(1)},0a${r.toFixed(1)},${r.toFixed(1)} 0 1,0 ${(-2 * r).toFixed(1)},0`;
  }
  return d;
}
