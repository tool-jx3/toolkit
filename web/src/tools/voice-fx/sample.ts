/** 示範聲音：程式合成的人聲（不是真人錄音）。聽不出字，但有母音、語調與停頓，可以先試效果 */
import { biquad, filterOnce } from '@/core/audio/ambience/dsp';
import { createRandom } from '@/core/timeline/random';
import { RATE } from './dsp';

/** 母音的前三個共振峰（Hz） */
const VOWELS = {
  a: [780, 1250, 2600],
  i: [300, 2250, 3000],
  u: [340, 760, 2350],
  e: [520, 1850, 2550],
  o: [470, 900, 2500],
} as const;

/** 母音、開始、長度（秒）、音高（Hz，頭→尾） */
const SYLLABLES: readonly [keyof typeof VOWELS, number, number, number, number][] = [
  ['u', 0.1, 0.2, 150, 158],
  ['o', 0.33, 0.26, 160, 136],
  ['e', 0.72, 0.18, 150, 162],
  ['a', 0.92, 0.18, 158, 150],
  ['i', 1.14, 0.34, 150, 118],
  ['a', 1.78, 0.2, 172, 160],
  ['u', 2.0, 0.17, 156, 148],
  ['e', 2.2, 0.2, 146, 140],
  ['o', 2.44, 0.22, 142, 128],
  ['a', 2.7, 0.5, 126, 96],
];

export function sampleVoice(): Float32Array {
  const out = new Float32Array(Math.round(3.4 * RATE));
  const rng = createRandom('voice-sample');
  for (const [v, at, len, f0, f1] of SYLLABLES) {
    const n = Math.round(len * RATE);
    const src = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      phase += (f0 + (f1 - f0) * t + 2.5 * Math.sin(i * 0.0008)) / RATE;
      const p = phase % 1;
      /* 聲門脈衝：慢慢開、很快關 */
      const pulse = p < 0.6 ? Math.sin((Math.PI * p) / 0.6) ** 2 : 0;
      const d = p > 0.55 && p < 0.62 ? -1.4 : 0;
      src[i] = pulse * 0.7 + d + (rng.next() - 0.5) * 0.14;
    }
    const mix = new Float32Array(n);
    VOWELS[v].forEach((f, k) => {
      const band = filterOnce(src.slice(), biquad('bandpass', f, 7 + k * 2, RATE));
      for (let i = 0; i < n; i++)
        mix[i] = (mix[i] as number) + (band[i] as number) * [1, 0.75, 0.35][k]!;
    });
    const s = Math.round(at * RATE);
    /* 子音：母音前一小段氣音 */
    const c = Math.round(0.05 * RATE);
    const puff = new Float32Array(c);
    for (let i = 0; i < c; i++) puff[i] = (rng.next() - 0.5) * Math.sin((Math.PI * i) / c) * 0.5;
    filterOnce(puff, biquad('bandpass', 3800, 0.9, RATE));
    for (let i = 0; i < c; i++) {
      const j = s - c + i;
      if (j >= 0) out[j] = (out[j] as number) + (puff[i] as number);
    }
    for (let i = 0; i < n && s + i < out.length; i++) {
      const env = Math.min(1, i / 700, (n - i) / 1500);
      out[s + i] = (out[s + i] as number) + (mix[i] as number) * env * 0.6;
    }
  }
  return out;
}
