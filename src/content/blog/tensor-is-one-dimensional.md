---
title: "텐서는 사실 1차원이다"
description: "reshape 은 왜 공짜이고 transpose 는 왜 데이터를 옮기지 않는가. 배열이 메모리에 어떻게 놓여 있는지 한 번 보고 나면, 나중에 만날 에러 메시지 절반이 미리 설명된다."
date: 2025-07-29
lang: ko
kind: guide
series:
  id: seeing-deep-learning
  part: 1
---

`(3, 4)` 짜리 배열을 `(4, 3)` 으로 바꾸는 데 얼마나 걸릴까. 12개를 옮겨 담아야
하니 12번쯤 걸릴 것 같지만, 실제로는 **아무것도 옮기지 않는다**. 왜 그런지
보려면 배열이 메모리에 어떻게 누워 있는지부터 봐야 한다.

## 다차원 배열 같은 건 없다

메모리는 1차원이다. 주소가 0, 1, 2 로 이어지는 한 줄이고, 그 위에 2차원이나
3차원을 올려놓을 방법은 없다. NumPy 배열도 예외가 아니다. 값들은 한 줄로
놓여 있고, "2차원"은 그 줄을 **어떤 보폭으로 읽을지** 정한 규칙일 뿐이다.

그 보폭을 stride 라고 부른다.

```python
import numpy as np

a = np.arange(12, dtype=np.int32)
b = a.reshape(3, 4)

print(a.strides)          # (4,)
print(b.shape, b.strides) # (3, 4) (16, 4)
print(np.shares_memory(a, b))
```

```
(4,)
(3, 4) (16, 4)
True
```

`int32` 하나가 4바이트다. `b` 의 stride 가 `(16, 4)` 라는 건, **행을 하나 내려가려면
16바이트를 건너뛰고, 열을 하나 옮기려면 4바이트를 건너뛰라**는 뜻이다. 16은
4바이트 × 4열이다. 그게 전부다. `reshape` 은 값을 만지지 않았다. 숫자 두 개를
바꿔 적었을 뿐이고, `shares_memory` 가 True 인 이유가 그것이다.

같은 버퍼를 읽으니, 한쪽을 고치면 다른 쪽에서도 보인다.

```python
b[0, 0] = 100
print(a[0])      # 100
b[0, 0] = 0      # 뒤의 예제를 위해 되돌려 둔다
```

```
100
```

<figure class="fig">
<svg viewBox="0 0 460 214" role="img" aria-label="한 줄로 놓인 12개 값 위에서, 서로 다른 stride 두 개가 같은 버퍼를 다르게 읽는 그림">
  <g class="guide"><line x1="19" y1="54" x2="19" y2="204"/><line x1="57" y1="54" x2="57" y2="204"/><line x1="95" y1="54" x2="95" y2="204"/><line x1="133" y1="54" x2="133" y2="204"/><line x1="171" y1="54" x2="171" y2="204"/><line x1="209" y1="54" x2="209" y2="204"/><line x1="247" y1="54" x2="247" y2="204"/><line x1="285" y1="54" x2="285" y2="204"/><line x1="323" y1="54" x2="323" y2="204"/><line x1="361" y1="54" x2="361" y2="204"/><line x1="399" y1="54" x2="399" y2="204"/><line x1="437" y1="54" x2="437" y2="204"/></g>
  <text class="cap" x="0" y="14">메모리 (버퍼 하나, 4바이트씩 12칸)</text>
  <g class="cells">
    <rect x="0" y="24" width="456" height="30" rx="5"/>
    <g class="tick">
      <line x1="38" y1="24" x2="38" y2="54"/><line x1="76" y1="24" x2="76" y2="54"/>
      <line x1="114" y1="24" x2="114" y2="54"/><line x1="152" y1="24" x2="152" y2="54"/>
      <line x1="190" y1="24" x2="190" y2="54"/><line x1="228" y1="24" x2="228" y2="54"/>
      <line x1="266" y1="24" x2="266" y2="54"/><line x1="304" y1="24" x2="304" y2="54"/>
      <line x1="342" y1="24" x2="342" y2="54"/><line x1="380" y1="24" x2="380" y2="54"/>
      <line x1="418" y1="24" x2="418" y2="54"/>
    </g>
  </g>
  <g class="val">
    <text x="19" y="44">0</text><text x="57" y="44">1</text><text x="95" y="44">2</text>
    <text x="133" y="44">3</text><text x="171" y="44">4</text><text x="209" y="44">5</text>
    <text x="247" y="44">6</text><text x="285" y="44">7</text><text x="323" y="44">8</text>
    <text x="361" y="44">9</text><text x="399" y="44">10</text><text x="437" y="44">11</text>
  </g>
  <text class="cap" x="0" y="92">b, strides (16, 4) - 옆으로 4씩</text>
  <g class="hop a">
    <path d="M 19 100 L 57 100 L 95 100 L 133 100"/><circle cx="19" cy="100" r="3.2"/><circle cx="57" cy="100" r="3.2"/><circle cx="95" cy="100" r="3.2"/><circle cx="133" cy="100" r="3.2"/>
    <path d="M 171 100 L 209 100 L 247 100 L 285 100"/><circle cx="171" cy="100" r="3.2"/><circle cx="209" cy="100" r="3.2"/><circle cx="247" cy="100" r="3.2"/><circle cx="285" cy="100" r="3.2"/>
    <path d="M 323 100 L 361 100 L 399 100 L 437 100"/><circle cx="323" cy="100" r="3.2"/><circle cx="361" cy="100" r="3.2"/><circle cx="399" cy="100" r="3.2"/><circle cx="437" cy="100" r="3.2"/>
  </g>
  <g class="row-lbl">
    <text x="76" y="122">행 0</text><text x="228" y="122">행 1</text><text x="380" y="122">행 2</text>
  </g>
  <text class="cap" x="0" y="150">b.T, strides (4, 16) - 두 숫자를 맞바꿨을 뿐</text>
  <g class="hop c">
    <path d="M 19 162 L 171 162 L 323 162"/><circle cx="19" cy="162" r="3.2"/><circle cx="171" cy="162" r="3.2"/><circle cx="323" cy="162" r="3.2"/>
    <path d="M 57 174 L 209 174 L 361 174"/><circle cx="57" cy="174" r="3.2"/><circle cx="209" cy="174" r="3.2"/><circle cx="361" cy="174" r="3.2"/>
    <path d="M 95 186 L 247 186 L 399 186"/><circle cx="95" cy="186" r="3.2"/><circle cx="247" cy="186" r="3.2"/><circle cx="399" cy="186" r="3.2"/>
    <path d="M 133 198 L 285 198 L 437 198"/><circle cx="133" cy="198" r="3.2"/><circle cx="285" cy="198" r="3.2"/><circle cx="437" cy="198" r="3.2"/>
  </g>
<g class="pulses"><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--ink-2)"><animateMotion dur="3.8s" begin="0.0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.125;1" path="M 19 100 L 57 100 L 95 100 L 133 100"/><animate attributeName="opacity" dur="3.8s" begin="0.0s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.01;0.115;0.125;1"/></circle><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--ink-2)"><animateMotion dur="3.8s" begin="0.55s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.125;1" path="M 171 100 L 209 100 L 247 100 L 285 100"/><animate attributeName="opacity" dur="3.8s" begin="0.55s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.01;0.115;0.125;1"/></circle><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--ink-2)"><animateMotion dur="3.8s" begin="1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.125;1" path="M 323 100 L 361 100 L 399 100 L 437 100"/><animate attributeName="opacity" dur="3.8s" begin="1.1s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.01;0.115;0.125;1"/></circle><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--accent)"><animateMotion dur="3.8s" begin="0.0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.33333;1" path="M 19 162 L 171 162 L 323 162"/><animate attributeName="opacity" dur="3.8s" begin="0.0s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.02667;0.30666;0.33333;1"/></circle><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--accent)"><animateMotion dur="3.8s" begin="0.55s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.33333;1" path="M 57 174 L 209 174 L 361 174"/><animate attributeName="opacity" dur="3.8s" begin="0.55s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.02667;0.30666;0.33333;1"/></circle><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--accent)"><animateMotion dur="3.8s" begin="1.1s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.33333;1" path="M 95 186 L 247 186 L 399 186"/><animate attributeName="opacity" dur="3.8s" begin="1.1s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.02667;0.30666;0.33333;1"/></circle><circle class="pulse-dot" r="3.6" cx="0" cy="0" fill="var(--accent)"><animateMotion dur="3.8s" begin="1.65s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.33333;1" path="M 133 198 L 285 198 L 437 198"/><animate attributeName="opacity" dur="3.8s" begin="1.65s" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.02667;0.30666;0.33333;1"/></circle></g>
</svg>
<figcaption>같은 버퍼, 같은 12개 값. 바뀐 것은 읽는 보폭뿐이다.</figcaption>
</figure>

## 전치는 숫자 두 개를 맞바꾸는 일이다

```python
c = b.T
print(c.shape, c.strides)          # (4, 3) (4, 16)
print(np.shares_memory(a, c))      # True
```

```
(4, 3) (4, 16)
True
```

`(16, 4)` 가 `(4, 16)` 이 됐다. 그것뿐이다. 값은 그대로 두고 "행으로 갈 때 4,
열로 갈 때 16" 이라고 다시 적으니, 같은 메모리가 전치된 행렬로 읽힌다.
100만 × 100만 행렬을 전치해도 이 비용은 똑같다.

모양이 같다고 같은 배열은 아니다. `b.reshape(4, 3)` 도 `(4, 3)` 이지만 stride 가
`(12, 4)` 라서 첫 행이 `0, 1, 2` 이고, `b.T` 의 첫 행은 `0, 4, 8` 이다. 둘 다
공짜지만 버퍼를 읽는 규칙이 다르다.

주소 계산은 한 줄짜리 공식이다.

```
offset = index[0]*stride[0] + index[1]*stride[1] + ...
```

확인해 보자. `b[2, 1]` 의 오프셋은 `2×16 + 1×4 = 36` 바이트고, 4로 나누면 버퍼의
9번 칸이다.

```python
print(b[2, 1])                                    # 9
print(2 * b.strides[0] + 1 * b.strides[1])        # 36
```

```
9
36
```

인덱싱은 곱셈 두 번과 덧셈 한 번이다. 슬라이스도 마찬가지여서, `b[:, 1:3]` 은
시작 오프셋만 옮기고 stride 는 그대로 물려받는다. `b[:, ::2]` 처럼 건너뛰면
그 보폭이 stride 에 곱해져 `(16, 8)` 이 된다. 이것도 복사는 아니다.

## 공짜가 아닌 순간

여기까지만 보면 모든 게 공짜 같지만, 아니다. stride 로 표현할 수 없는 요구가
들어오면 그때 복사가 일어난다.

```python
c = b.T                       # (4, 3), strides (4, 16)
print(np.shares_memory(a, c.reshape(12)))
print(np.shares_memory(a, c.ravel()))
```

```
False
False
```

`c` 를 한 줄로 펴려면 값들이 `0, 4, 8, 1, 5, 9, ...` 순서로 나와야 하는데, 이
순서를 **하나의 일정한 보폭**으로 훑을 방법이 없다. 그래서 NumPy 는 새 버퍼에
옮겨 담는다. 이때 걸리는 비용이 진짜 O(n) 이다.

이게 딥러닝 프레임워크에서 만나는 그 메시지의 정체다. PyTorch 는 같은 상황에서
`view size is not compatible with input tensor's size and stride` 라고 거절한다.
`view` 는 "stride 만 고쳐서 되는 일"만 하겠다는 약속이고, `reshape` 은 안 되면
복사까지 하겠다는 뜻이다. 이름이 다른 이유가 성능이었다. 다만 PyTorch 의
`stride()` 는 바이트가 아니라 원소 개수로 센다. 같은 `(3, 4)` 텐서라면 `(16, 4)` 가
아니라 `(4, 1)` 이 나온다.

복사가 늘 손해인 것도 아니다. 큰 배열에서 `c` 처럼 한 행의 원소들이 멀리 떨어져
있으면, 행을 따라 읽을 때마다 다른 캐시 줄로 뛰어야 해서 함께 올라온 이웃 값을 쓰지
못한다. `.contiguous()` (NumPy 에서는 `np.ascontiguousarray`) 로 한 번 옮겨 담으면
그다음부터는 메모리를 앞에서부터 차례로 읽는다. 같은 배열을 여러 번 훑을수록 그 한
번의 복사가 값을 한다.

`ravel` 과 `flatten` 의 차이도 여기서 갈린다. `ravel` 은 가능하면 뷰를 주고,
`flatten` 은 언제나 복사한다. 위 예에서는 `c` 가 C 순서(행 우선)로 연속이 아니라서
둘 다 복사했다. `c` 는 열 우선으로는 연속이라, `c.ravel(order='F')` 로 펴 달라고
하면 복사 없이 뷰가 나온다.

## 브로드캐스팅의 정체는 stride 0 이다

마지막으로 하나 더. `(2, 3)` 배열을 `(4, 2, 3)` 으로 늘리면 메모리가 4배로
늘어날 것 같지만,

```python
e = np.arange(6, dtype=np.int32).reshape(2, 3)
print(np.broadcast_to(e, (4, 2, 3)).strides)
```

```
(0, 12, 4)
```

첫 축의 stride 가 **0** 이다. "그 축으로 한 칸 가도 주소는 그대로" 라는 뜻이고,
그래서 같은 6개 값을 네 번 읽는다. 복사는 없다. 브로드캐스팅에 메모리가 들지 않는 이유는
영리한 알고리즘이 아니라, 그냥 0을 적어둔 것이다.

`broadcast_to` 가 돌려주는 것은 이렇게 stride 만 바꾼 뷰다. 새 메모리가 드는 것은
그 뷰로 계산한 결과 쪽이다.

```python
f = np.broadcast_to(e, (4, 2, 3))
g = f + 1
print(np.shares_memory(e, f), np.shares_memory(e, g), g.nbytes)
```

```
True False 96
```

`f` 는 `e` 의 6칸을 그대로 쓰지만, `g` 는 24칸, 96바이트를 새로 잡는다.

## 그래서

배열은 값의 격자가 아니라 **버퍼 하나 + 읽는 규칙**이다. 이 그림을 갖고 있으면
다음이 전부 같은 이야기로 보인다.

- `reshape`, `transpose`, 슬라이스가 왜 즉시 끝나는가
- 왜 어떤 연산은 "contiguous 하지 않다" 며 거절하는가
- 왜 `.contiguous()` 를 한 번 부르면 그다음이 빨라지는가
- 왜 브로드캐스팅은 입력을 늘리는 데 메모리가 안 드는가

다음 편에서는 값이 아니라 **손실**을 볼 차례다. 파라미터 두 개짜리 문제의 손실
지형을 그려놓고, 경사하강법이 그 위에서 정확히 어떤 걸음을 걷는지 따라간다.
