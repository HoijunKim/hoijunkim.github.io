/**
 * An ordered run of posts. Keyed by the id each post's frontmatter names, so a
 * series can be renamed in one place without touching the posts.
 */

export type Series = {
  name: string;
  /** one line, used on the series index and in its search result */
  description: string;
  /** what the reader should already have, in their words not mine */
  audience: string;
  lang: "en" | "ko";
  /** the same three lines for the English index and the translated parts */
  en: { name: string; description: string; audience: string };
};

export const series: Record<string, Series> = {
  "seeing-deep-learning": {
    name: "보이는 딥러닝",
    description:
      "딥러닝 기초를 그림으로 다시 본다. 매 편이 눈에 안 보이던 것 하나 - 메모리 위의 텐서, 손실 지형 위의 한 걸음, 그래프를 거슬러 흐르는 미분 - 를 그려서 확인한다.",
    audience: "파이썬과 NumPy 를 읽을 수 있으면 충분하다. 미적분은 필요한 만큼만 그 자리에서 짚는다.",
    lang: "ko",
    en: {
      name: "Deep learning, drawn",
      description:
        "The basics of deep learning, seen again in pictures. Each part draws one thing you normally cannot see - a tensor in memory, one step across a loss surface, a derivative flowing back through the graph - and checks it.",
      audience: "Reading Python and NumPy is enough. Calculus comes in only where it is needed, and is explained there.",
    },
  },
  "after-training": {
    name: "훈련이 끝난 뒤",
    description:
      "학습이 끝난 모델을 실제로 돌릴 때 붙는 것들을 잰다. 다음 글자를 고르는 규칙, 두 번 계산하지 않는 법, 정밀도를 버리고 남는 것 - 앞 시리즈에서 만든 모델을 그대로 쓴다.",
    audience: "앞 시리즈 '보이는 딥러닝' 을 읽었거나, 트랜스포머가 무엇을 계산하는지 알면 된다.",
    lang: "ko",
    en: {
      name: "After training",
      description:
        "Measuring what gets added once a trained model actually runs: the rule for picking the next character, how not to compute the same thing twice, what is left after you throw precision away. It reuses the model from the previous series.",
      audience: "You have read 'Deep learning, drawn', or you know what a transformer computes.",
    },
  },
  "not-attention": {
    name: "재귀와 합성곱",
    description:
      "어텐션 전에 있던 것들을 하나씩 열어 본다. 재귀 한 걸음이 실제로 하는 계산, 게이트가 무엇을 여닫는지, 합성곱 커널이 어디를 보는지, 풀링이 무엇을 버리는지 - 그리고 마지막에 같은 예산으로 붙여 본다.",
    audience: "앞 시리즈 '보이는 딥러닝' 을 읽었거나, 트랜스포머가 무엇을 계산하는지 알면 된다.",
    lang: "ko",
    en: {
      name: "Recurrence and convolution",
      description:
        "Opening up what came before attention, one piece at a time: what a recurrent step actually computes, what the gates open and close, where a convolution kernel looks, what pooling throws away - and, at the end, all of them on the same budget.",
      audience: "You have read 'Deep learning, drawn', or you know what a transformer computes.",
    },
  },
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
};

export const seriesOf = (id: string): Series | undefined => series[id];
