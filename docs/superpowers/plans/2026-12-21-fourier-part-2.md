# Fourier part 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Part 2 of "만져 보는 푸리에" (ko + en): a square and a sawtooth wave built by stacking sines, the Gibbs overshoot read off live, and a star or any drawn line redrawn by rotating arrows.

**Architecture:** Same pattern as part 1. Pure geometry in `src/lib/fourier/` shared by the build (static SVG) and the browser (custom element redraw), checked with `node --test`. Sound goes through `src/components/fourier/audio.ts`.

**Tech Stack:** Astro 5 + MDX, TypeScript, Web Audio, SVG. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-18-fourier-series-design.md` (row 2 of the part table).

## Global Constraints

- Figure text at 390 px is 11 px or larger; no horizontal overflow at 390 px and 320 px.
- Every Korean string a figure shows is a text node in the built HTML (font subsetting); JS only toggles visibility.
- With no JS, each figure shows its default state as static SVG; controls are hidden.
- Every number in the prose is printed by code that ran (NumPy block, node, or read back from the rendered figure).
- `prefers-reduced-motion`: nothing moves by itself. The arrows only spin after the reader presses spin.
- Commits: author and committer `Hoijun.Kim <hoijun.kim00@gmail.com>`, no Co-Authored-By.
- Push when the checks pass (user, 2026-12-21: "일단 계속 푸시해").
- No dev-log post about this work.

## Review Focus

1. A drawn stroke that is a dot or a short scribble: no NaN, no empty figure; the stroke is refused with a note and the previous shape stays.
2. Drawing on a phone must not scroll the page; outside draw mode the figure must not block scrolling.
3. 40 terms redrawn on every slider step stays smooth.
4. Starting any sound stops the sound of any other figure.
5. The spin stops when paused and does no work while off screen.

---

### Task 1: Series and epicycle geometry, with checks

**Files:** Create `src/lib/fourier/series.ts`, `src/lib/fourier/epicycles.ts`. Modify `src/lib/fourier/sine-mix.ts` (`loopSamples(sines, rate, full = sines.length)`), `src/lib/fourier/fourier.test.ts`.

**Produces:**
- `type Wave = "square" | "sawtooth"`, `F0 = 110`, `MAX_TERMS = 40`, `TOP_HZ = 8800`
- `seriesSines(wave, terms): Sine[]` - square: odd k, amp `4/(πk)`; sawtooth: every k, amp `2/(πk)`, phase `π` for even k; freq `k * F0`
- `partialPeak(wave, terms): number` - highest point of the partial sum, coarse grid then ternary refinement
- `stackPaths(wave, terms)` - `{ target, sum, comb, added, peak }`: two periods of target and partial sum (yMax 1.4), every bar up to `MAX_TERMS` faint, the added bars, and the peak
- `type Pt = { x: number; y: number }`, `type Arrow = { k: number; re: number; im: number; r: number }`
- `star(): Pt[]`, `resample(poly, n): Pt[]` (closed, equal arc length), `arrows(pts): Arrow[]` (centre first, then by radius), `keep(arrows, k)`, `joints(arrows, t): Pt[]`, `trace(arrows, m): Pt[]`, `missPercent(pts, arrows): number` (RMS distance over RMS radius, in %), `polyPath(pts)`, `circlesPath(arrows, joints)`

**Tests (write first, watch fail):**
- square 3 terms: 110, 330, 550 Hz with amps `4/π, 4/3π, 4/5π`; sawtooth 3 terms: amps `2/π, 1/π, 2/3π`, phases `0, π, 0`
- `partialPeak`: square 1 = 1.2732, square 3 = 1.1884, square 40 = 1.1790, sawtooth 40 = 1.1545 (each within 1e-4; values from `part2.py`, 200001 samples a period)
- `stackPaths` draws `terms` added bars and `MAX_TERMS` comb bars
- `resample` of a unit square to 8 points lands on corners and midpoints; a stroke that never moves gives n copies of its point
- `arrows` of a circle (radius 2, centre (1, 1)): centre (1, 1), largest arrow k = 1, r = 2
- all arrows retrace the resampled points within 1e-9; `missPercent` falls as more arrows are kept
- `loopSamples(sines, rate, 1.4)` peaks at `0.2 * peak / 1.4`

### Task 2: HarmonicStack figure

**Files:** Create `src/components/fourier/HarmonicStack.astro`. Radio for square / sawtooth, terms slider 1-40 (default 5), peak readout, wave panel (target faint, sum accent), spectrum panel (comb faint, added accent, 0 / 4400 / 8800 Hz), play toggle through `audio.ts`.

### Task 3: Epicycles figure

**Files:** Create `src/components/fourier/Epicycles.astro`. Star by default; arrow-count slider 1-100 (default 10); miss readout; spin toggle; draw mode (one stroke, `touch-action: none` only while drawing, degenerate strokes refused with a note); back to the star.

### Task 4: Posts

**Files:** Create `src/content/blog/circles-into-shapes.mdx` and `src/content/blog/en/circles-into-shapes.mdx` (series part 2). NumPy block with real output. humanize-scan on the Korean draft. Build (`97 page(s) built`), `check:fonts`, Playwright at 390 / 320 / 1280, dark theme, numbers read back from the figures. Commit and push, verify the deploy and the live pages.
