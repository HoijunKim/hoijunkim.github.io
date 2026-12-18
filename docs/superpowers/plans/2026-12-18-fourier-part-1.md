# 만져 보는 푸리에: 기반 + 1편 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 인터랙티브 푸리에 시리즈의 기반(MDX, 공용 계산 코드, 그림 컴포넌트 구조, 시리즈 등록)을 만들고, 1편 "소리는 사인파의 합이다"를 한글판과 영어판으로 낸다.

**Architecture:** 이 시리즈 글만 `.mdx`로 쓰고 Astro 컴포넌트를 import한다. 컴포넌트는 빌드 때 같은 TypeScript 계산 코드로 기본 상태를 정적 SVG로 그린다. 그다음 커스텀 엘리먼트 스크립트가 슬라이더 입력에 맞춰 같은 SVG의 `d` 속성을 다시 쓴다. 색은 전부 CSS 변수라서 테마가 바뀌어도 다시 그릴 필요가 없다.

**Tech Stack:** Astro 5.18, `@astrojs/mdx` 4.3.14, TypeScript(의존성 없는 FFT), Web Audio, `node --test`

**Spec:** `docs/superpowers/specs/2026-12-18-fourier-series-design.md`

## Global Constraints

- 그림 안의 모든 글자는 390px 화면에서 11px 이상이다. 한글은 정적 HTML 텍스트 노드로만 쓴다. SVG, 캔버스, JS가 만드는 글자는 숫자와 라틴 문자만 쓴다.
- 색은 CSS 변수(`--ink`, `--ink-2`, `--muted`, `--line`, `--line-strong`, `--accent`, `--surface`)만 쓴다.
- JavaScript가 없으면 정적 SVG 그림과 캡션만 보이고, 조작 UI는 숨긴다.
- 본문 숫자는 모두 실제로 실행한 출력과 같다. 그림의 기본값과 본문 숫자도 같다.
- 커밋의 author와 committer는 `Hoijun.Kim <hoijun.kim00@gmail.com>` 하나뿐이다. Co-Authored-By 줄을 넣지 않는다.
- 기존 URL과 기존 `.md` 글은 바꾸지 않는다.
- `npm run build`와 `npm run check:fonts`가 exit 0이어야 한다.

## Review Focus

- **진폭을 모두 0으로 둔 경우:** 파형은 평평한 선이고, 경로에 `NaN`이 없다. 재생 버튼을 눌러도 오류 없이 소리가 나지 않는다. (Task 1 테스트, Task 3 확인)
- **320px 화면:** 조작 UI가 줄을 바꿔 가로로 넘치지 않는다. (Task 3 확인)
- **재생 중에 재생을 다시 누른 경우:** 소리가 겹쳐 커지지 않는다. 이전 소리가 멈추고 새로 시작한다. (Task 3 확인)
- **JavaScript가 꺼진 경우:** 기본 상태의 SVG와 캡션이 보이고, 슬라이더는 보이지 않는다. (Task 3 확인)
- **보는 중에 다크 테마로 바꾼 경우:** 선과 막대 색이 테마를 따라간다. (Task 3 확인)

---

### Task 1: 공용 계산 코드와 검사

**Files:**
- Create: `src/lib/fourier/fft.ts`, `src/lib/fourier/sines.ts`, `src/lib/fourier/paths.ts`
- Test: `src/lib/fourier/fourier.test.ts`
- Modify: `package.json` (scripts), `.github/workflows/deploy.yml` (`npm ci` 다음에 `- run: npm test`)
- Add to commit: `docs/superpowers/specs/2026-12-18-fourier-series-design.md`, 이 계획 파일

**Interfaces:**
- Produces:
  - `fft(re: Float64Array, im: Float64Array): void`: 제자리 radix-2 FFT. 길이가 2의 거듭제곱이 아니면 `RangeError`를 던진다.
  - `amplitudes(x: ArrayLike<number>): Float64Array`: 길이 `N/2+1`인 한쪽 진폭 스펙트럼. `[0] = |X0|/N`, `0<k<N/2`에서 `[k] = 2|Xk|/N`, `[N/2] = |X_{N/2}|/N`이다.
  - `type Sine = { amp: number; freq: number; phase: number }`: `phase`의 단위는 라디안이다.
  - `sumOfSines(sines: readonly Sine[], n: number, fs: number): Float64Array`: `x[t] = Σ amp·sin(2π·freq·t/fs + phase)`
  - `wavePath(x: ArrayLike<number>, w: number, h: number, yMax: number): string`: SVG `d`. x축으로 `w`만큼 고르게 펼치고, `+yMax`는 y=0, `-yMax`는 y=h에 둔다. `yMax <= 0`이면 1로 본다. 좌표는 소수 한 자리다.
  - `spikePath(a: ArrayLike<number>, w: number, h: number, yMax: number, floor = 1e-3): string`: `a[k] > floor`인 칸마다 `M{x},{h}V{y}` 수직선 하나를 그린다. `x = k·w/(a.length-1)`이다.

- [ ] **Step 1: 실패하는 테스트 작성** (`node:test`, `node:assert/strict`, `./fft.ts` 등 확장자 포함 import)

```ts
test("fft matches a naive DFT", () => { /* N=64, 시드 고정 난수, 실수·허수 모두 |차이| < 1e-9 */ });
test("fft rejects a length that is not a power of two", () => {
  assert.throws(() => fft(new Float64Array(12), new Float64Array(12)), RangeError);
});
test("amplitudes recover three sines on exact bins", () => {
  const x = sumOfSines([{ amp: 1, freq: 220, phase: 0 }, { amp: 0.5, freq: 440, phase: 1 }, { amp: 0.25, freq: 660, phase: 2 }], 8192, 8192);
  const a = amplitudes(x);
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
```

- [ ] **Step 2: 실패 확인**

Run: `npm test`
Expected: FAIL. `fft.ts`를 찾을 수 없다는 오류가 난다.

- [ ] **Step 3: 세 파일을 구현하고, `package.json`에 `"test": "node --experimental-strip-types --test src/lib/fourier/fourier.test.ts"`를 추가한다.** 파일 안의 import도 `.ts` 확장자를 붙인다. enum 같은 TS 전용 문법은 쓰지 않는다(타입 제거만 가능하므로).

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 7개 모두 pass, exit 0

- [ ] **Step 5: deploy.yml의 `- run: npm ci` 바로 다음에 `- run: npm test`를 넣고 커밋**

```bash
git add src/lib/fourier package.json .github/workflows/deploy.yml docs/superpowers
git commit -m "fourier: FFT, sine sums and SVG paths shared by build and browser, with checks"
```

### Task 2: MDX와 시리즈 등록

**Files:**
- Modify: `package.json`, `package-lock.json` (`npm install @astrojs/mdx@4.3.14`)
- Modify: `astro.config.mjs` (`integrations: [sitemap(), mdx()]`)
- Modify: `src/content.config.ts` (glob을 `"**/*.{md,mdx}"`로 변경)
- Modify: `src/data/series.ts` (기존 세 시리즈 뒤에 추가)

**Interfaces:**
- Produces: 시리즈 id `"fourier-hands-on"`, `.mdx` 글이 컬렉션 `blog`에 들어감

- [ ] **Step 1: 시리즈 항목을 추가한다** (문구는 아래 그대로)

```ts
"fourier-hands-on": {
  name: "만져 보는 푸리에",
  description:
    "값을 직접 바꿔 보며 푸리에 변환을 익힌다. 소리에서 시작해 사진, MRI, 3D 모양까지 - 주파수로 쪼개고, 일부만 남기고, 다시 합친다 - 같은 일을 차원만 바꿔 본다.",
  audience: "고등학교 수학이면 된다. 복소수와 적분은 필요한 자리에서 그림으로 짚는다.",
  lang: "ko",
  en: {
    name: "Fourier, hands on",
    description:
      "Learning the Fourier transform by changing the numbers yourself. From sound to photographs, MRI and 3D shapes - split into frequencies, keep some, add back - the same move, one dimension further each time.",
    audience: "High-school maths is enough. Complex numbers and integrals are drawn where they are needed.",
  },
},
```

- [ ] **Step 2: MDX 설치와 설정**

- [ ] **Step 3: 회귀 확인**

Run: `npm run build && npm run check:fonts`
Expected: 둘 다 exit 0, `91 page(s) built`. 글이 없는 시리즈는 `seriesIndex`가 걸러내므로 페이지 수는 바뀌지 않는다.

- [ ] **Step 4: 커밋**

```bash
git add package.json package-lock.json astro.config.mjs src/content.config.ts src/data/series.ts
git commit -m "site: MDX for interactive posts, and the Fourier series registered"
```

### Task 3: `SineMix` 그림 컴포넌트

**Files:**
- Create: `src/components/fourier/SineMix.astro`

**Interfaces:**
- Consumes: Task 1의 `Sine`, `sumOfSines`, `amplitudes`, `wavePath`, `spikePath`
- Produces: `<SineMix sines={Sine[]} lang="ko" | "en" label="..." >캡션</SineMix>`
  - `sines`는 1~3개이다.
  - `label`은 그림 전체를 설명하는 `aria-label`이다.
  - slot 내용은 `<figcaption>`에 들어간다.

정해진 값:
- **파형:** `fs = 48000`, `n = 960`(20 ms), viewBox `0 0 600 200`. 합은 `class="sum"`(`--accent`, 2px), 성분은 `class="part"`(`--line-strong`, 1px)로 그린다. `yMax`는 `Σ amp`이다.
- **스펙트럼:** `fs = N = 8192`(1 Hz 칸), 0~1200 Hz 구간(`amplitudes(x).slice(0, 1201)`), viewBox `0 0 600 140`, `yMax = 1`. 아래에 HTML로 축 라벨 `0 Hz`, `600 Hz`, `1200 Hz`를 둔다.
- **슬라이더(성분마다):**
  - 진폭 0~1, 간격 0.05
  - 주파수 100~1000 Hz, 간격 10. 정수 Hz라서 항상 칸에 정확히 맞는다.
  - 위상 0~360°, 간격 15
  - 슬라이더마다 `<output>`으로 값을 보여 준다.
  - 라벨 문구: ko "진폭", "주파수", "위상", "성분 1~3", "재생". en "amplitude", "frequency", "phase", "part 1~3", "play".
- **재생:** 첫 클릭에서 `AudioContext`를 만든다. 1.5 s 버퍼를 `ctx.sampleRate`로 채우고 `Σ amp`로 나눠 정규화한다(합이 0이면 재생하지 않는다). 이득은 0.2, 앞뒤 20 ms는 선형 페이드이다. 재생 중이던 소스는 `stop()`한 뒤 새로 시작한다.
- **구조:** `<sine-mix>`가 `<figure class="fig">`를 감싼다. `sine-mix:not(:defined) .controls { display: none }`로 둔다. 입력 처리는 `requestAnimationFrame` 한 번으로 모은다.

- [ ] **Step 1: 컴포넌트 작성.** frontmatter에서 기본 상태의 `d`를 계산한다. `<script>`는 같은 lib 함수를 import해서 `customElements.define("sine-mix", ...)`을 정의한다. 초기 `sines`는 `data-sines` 속성(JSON)으로 넘긴다.

- [ ] **Step 2: 임시 확인 글로 동작 확인.** `src/content/blog/_sinemix-check.mdx`(`draft: true`)에 컴포넌트를 1개짜리와 3개짜리로 하나씩 넣고 `npm run dev`로 연다. Playwright로 다음을 확인한다.
  - **390px:** `document.documentElement.scrollWidth - innerWidth <= 0`, 그림 안 요소들의 최소 computed `font-size >= 11`
  - **320px:** 가로 넘침 없음
  - **슬라이더:** 성분 2의 진폭을 0.5에서 1로 바꾸면 `.sum`의 `d`가 바뀌고, 스펙트럼 경로에서 440 Hz 수직선 길이가 두 배가 된다
  - **진폭 전부 0:** `.sum`의 `d`에 `NaN`이 없고, 재생을 눌러도 콘솔 오류가 없다
  - **재생 두 번 연속:** 콘솔 오류가 없다. 활성 소스는 컴포넌트가 가진 참조 하나뿐이다
  - **다크 테마:** `data-theme="dark"`로 바꾸면 `.sum`의 computed `stroke`가 다크 `--accent`(`#57CDB6`)가 된다
  - **JavaScript 끔**(`javaScriptEnabled: false` 컨텍스트, 또는 `dist` HTML 검사): SVG `d`가 비어 있지 않고 `.controls`가 보이지 않는다
  - **키보드:** Tab으로 슬라이더에 포커스가 가고, 화살표 키로 값이 바뀐다

- [ ] **Step 3: 임시 확인 글을 지운다.** 그다음 `npm run build`가 exit 0인지 확인한다.

- [ ] **Step 4: 커밋**

```bash
git add src/components/fourier/SineMix.astro
git commit -m "fourier: SineMix, sines you can drag and hear, with their spectrum"
```

### Task 4: 1편 한글판과 영어판

**Files:**
- Create: `docs/blog-voice.md` (기존 글에서 뽑은 말투 규칙, 30줄 이내, 이후 모든 편이 쓴다)
- Create: `src/content/blog/sound-is-a-sum-of-sines.mdx`, `src/content/blog/en/sound-is-a-sum-of-sines.mdx`

**Interfaces:**
- Consumes: Task 3의 `SineMix`(import 경로는 ko `../../components/fourier/SineMix.astro`, en `../../../components/fourier/SineMix.astro`), Task 2의 시리즈 id

정해진 값:
- **frontmatter:** ko 제목 "소리는 사인파의 합이다", en 제목 "A sound is a sum of sine waves", `kind: guide`, `series: { id: fourier-hands-on, part: 1 }`, `date: 2026-12-18`(공개 커밋 날짜와 다르면 공개하는 날로 바꾼다), `lang` 각각 지정
- **그림 1:** 사인파 하나, `{ amp: 1, freq: 440, phase: 0 }`. 진폭은 크기, 주파수는 높이라는 것을 보여 준다.
- **그림 2:** 세 개, `220/1/0`, `440/0.5/0`, `660/0.25/0`. 합친 파형은 복잡해 보이지만 스펙트럼은 막대 셋이다.
- **위상 단락:** 위상을 바꾸면 파형 모양은 바뀌어도 진폭 스펙트럼은 그대로다. 들어서 확인해 보라고 권한다. 귀로 차이를 못 느낀다고 단정하지 않는다.
- **글 끝 NumPy:** 그림 2와 같은 세 성분을 `fs = N = 8192`로 만들고 `np.fft.rfft`로 진폭 세 개를 되찾는다. 코드를 실제로 실행해서 출력을 그대로 붙인다.
- **마지막:** "## 그래서" 요약(en "## So")과 2편(푸리에 급수) 예고 한 줄

- [ ] **Step 1: `docs/blog-voice.md` 작성.** 기존 세 시리즈의 한글판과 영어판을 각각 3편 이상 읽고 규칙을 적는다(종결 어미, 문장 길이, 숫자 쓰는 법, 굵게 쓰는 기준, 요약 구성, 영어판의 ` - ` 대시).
- [ ] **Step 2: 한글판 작성.** 규칙을 따르고, NumPy 코드를 실행해 출력을 붙인다.
- [ ] **Step 3: `humanize-korean:humanize-scan`으로 한글판 검사.** 지적된 표현만 고치고 내용과 숫자는 그대로 둔다. 남긴 지적이 있으면 이유를 적어 둔다.
- [ ] **Step 4: 영어판 작성.** 한글판과 같은 숫자, 같은 그림 기본값을 쓰고 기존 영어판 말투를 따른다.
- [ ] **Step 5: 검증**

Run: `npm run build && npm run check:fonts`
Expected: 둘 다 exit 0, `95 page(s) built`. 글 2편과 시리즈 목차 2개(`/blog/series/fourier-hands-on/`, `/blog/en/series/fourier-hands-on/`)가 추가된다.

두 글을 Playwright로 열어 Task 3의 확인 항목을 다시 돌린다. `/blog/`와 `/blog/en/`의 Recent 맨 위에 1편이 있는지, 시리즈 목차에 "만져 보는 푸리에"가 있는지도 본다. 본문의 NumPy 출력이 다시 실행한 출력과 같은지 비교한다.

- [ ] **Step 6: 커밋(푸시하지 않음)**

```bash
git add docs/blog-voice.md src/content/blog/sound-is-a-sum-of-sines.mdx src/content/blog/en/sound-is-a-sum-of-sines.mdx
git commit -m "feat: Fourier part 1, a sound is a sum of sine waves"
```

### Task 5: 사용자에게 보여 주고 공개

- [ ] **Step 1:** 로컬 미리보기에서 1편 ko/en 데스크톱 스크린샷과 390px 모바일 스크린샷을 찍어 보여 준다. 슬라이더를 조작한 상태도 하나 찍는다. 확인을 기다린다.
- [ ] **Step 2:** 승인을 받으면 `git push origin main`을 한다. deploy run이 success인지, 라이브 URL이 200인지 확인한다.
- [ ] **Step 3:** 스크린샷 파일을 지운다(저장소 루트에 남기지 않는다).
