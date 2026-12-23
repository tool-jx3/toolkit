/**
 * 一個音的波形（程式算出來的）：匯出的音檔與玩家網頁用同一個函式。用 `toString()` 放進 HTML，不可以用到函式外面的東西。
 */
export type Voice = 'piano' | 'box' | 'organ' | 'bell';
export function tone(voice: Voice, midi: number, seconds: number, rate: number): Float32Array {
  const f = 440 * 2 ** ((midi - 69) / 12);
  /* [倍率, 音量, 衰減（每秒；風琴是 0）] */
  const parts: [number, number, number][] = {
    piano: [1, 2, 3, 4, 5, 6, 7].map((n): [number, number, number] => [
      n * (1 + 0.00025 * n * n),
      0.62 / n ** 1.25,
      (1.6 + n * 0.75) * (f / 330) ** 0.45,
    ]),
    box: [
      [1, 0.6, 2.4],
      [2, 0.12, 4],
      [3.98, 0.22, 7],
      [6.9, 0.08, 14],
    ] as [number, number, number][],
    organ: [
      [0.5, 0.16, 0],
      [1, 0.4, 0],
      [2, 0.24, 0],
      [3, 0.12, 0],
      [4, 0.1, 0],
      [6, 0.05, 0],
      [8, 0.04, 0],
    ] as [number, number, number][],
    bell: [
      [0.5, 0.2, 0.9],
      [1, 0.42, 1.3],
      [1.19, 0.2, 1.8],
      [1.5, 0.14, 2.2],
      [2, 0.24, 2.4],
      [2.74, 0.1, 4],
      [3.76, 0.07, 6],
    ] as [number, number, number][],
  }[voice];
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  for (const [ratio, amp, fall] of parts) {
    const w = (2 * Math.PI * f * ratio) / rate;
    if (w > 2.9) continue;
    /* 遞迴算 sin，比每個取樣都呼叫 Math.sin 快很多 */
    const k = 2 * Math.cos(w);
    let a = 0;
    let b = Math.sin(w);
    const drop = Math.exp(-fall / rate);
    let gain = amp * 0.42;
    for (let i = 0; i < n; i++) {
      out[i]! += a * gain;
      gain *= drop;
      const c = k * b - a;
      a = b;
      b = c;
    }
  }
  const up = Math.min(n, Math.round(rate * (voice === 'organ' ? 0.03 : 0.002)));
  const down = Math.min(n, Math.round(rate * (voice === 'organ' ? 0.08 : 0.12)));
  for (let i = 0; i < up; i++) out[i]! *= i / up;
  for (let i = 0; i < down; i++) out[n - 1 - i]! *= i / down;
  return out;
}
