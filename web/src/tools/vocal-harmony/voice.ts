/**
 * 用原本的歌聲合成和聲：一個週期一個週期剪下來，照新的音高重新排（TD-PSOLA），音色不變、只有音高變。純函式。
 * 做法與數值參考 UTAMITAI 的 dsp.js（MIT）。
 */
import { createRandom } from '@/core/timeline/random';
import type { Note } from './pitch';
import { HOP, RATE, smooth } from './signal';
import { hzToMidi } from './theory';

/** 每個週期的位置與長度（取樣） */
export interface Marks {
  at: Int32Array<ArrayBuffer>;
  period: Float32Array<ArrayBuffer>;
}

export function pitchMarks(x: Float32Array, f0: Float32Array): Marks {
  const at: number[] = [];
  const period: number[] = [];
  const hz = (p: number) => f0[Math.min(f0.length - 1, Math.round(p / HOP))] ?? 0;
  let p = 0;
  while (p < x.length) {
    let f = hz(p);
    if (!f) {
      p += HOP / 2;
      continue;
    }
    /* 第一個記號放在這個週期最高的地方 */
    let m = p;
    for (let i = p; i < Math.min(x.length, p + RATE / f); i++)
      if ((x[i] as number) > (x[m] as number)) m = i;
    /* 之後找和前一個週期最像的位置 */
    while (m < x.length) {
      f = hz(m);
      if (!f) break;
      const T = RATE / f;
      at.push(m);
      period.push(T);
      const half = Math.round(T * 0.4);
      const to = Math.min(x.length - half - 1, Math.round(m + T * 1.15));
      let next = Math.round(m + T);
      let best = Number.NEGATIVE_INFINITY;
      for (let c = Math.round(m + T * 0.85); c <= to; c++) {
        let [dot, power] = [0, 1e-12];
        for (let k = -half; k <= half; k += 2) {
          const b = x[c + k] as number;
          dot += (x[m + k] ?? 0) * b;
          power += b * b;
        }
        const like = dot / Math.sqrt(power);
        if (like > best) {
          best = like;
          next = c;
        }
      }
      m = next;
    }
    p = Math.max(m, p + HOP / 2);
  }
  return { at: Int32Array.from(at), period: Float32Array.from(period) };
}

/** 純律和平均律的差（半音）：和聲往純律靠，才不會有拍音 */
const PURE: Readonly<Record<number, number>> = {
  3: 0.156,
  4: -0.137,
  5: -0.02,
  7: 0.02,
  8: 0.137,
  9: -0.156,
};
export function intervalOf(from: number, to: number): number {
  const d = to - from;
  return d + 0.6 * Math.sign(d) * (PURE[Math.abs(d)] ?? 0);
}

export interface TakeOptions {
  /** 0～1：越高越圓滑、越不像同一個人複製出來的 */
  mellow: number;
  /** 第幾次唱；第二次晃得多一點 */
  take: 1 | 2;
  seed: number;
  /** 聲道的長短：正的聽起來比較小隻 */
  formant: number;
  delayMs: number;
}

/** 一部和聲唱一次。targets 是 null 的音不唱 */
export function sing(
  x: Float32Array,
  f0: Float32Array,
  marks: Marks,
  notes: readonly Note[],
  targets: readonly (number | null)[],
  { mellow, take, seed, formant, delayMs }: TakeOptions,
): Float32Array<ArrayBuffer> {
  const n = f0.length;
  const out = new Float32Array(x.length);
  if (!n) return out;

  /* 原本的音高（沒聲音的地方連起來）拆成慢慢的走向與抖音 */
  const line = new Float32Array(n);
  let prev = -1;
  for (let i = 0; i < n; i++) {
    if (!f0[i]) continue;
    const m = hzToMidi(f0[i] as number);
    line[i] = m;
    if (prev < 0) line.fill(m, 0, i);
    else {
      const a = line[prev] as number;
      for (let j = prev + 1; j < i; j++) line[j] = a + ((m - a) * (j - prev)) / (i - prev);
    }
    prev = i;
  }
  if (prev >= 0) line.fill(line[prev] as number, prev + 1);
  const calm = smooth(line, 6);

  /* 每一格要移幾個半音 */
  const step = new Float32Array(n);
  const open = new Float32Array(n).fill(1);
  const first = notes.findIndex((_, i) => targets[i] != null);
  const gap = (i: number) => intervalOf((notes[i] as Note).midi, targets[i] as number);
  let now = first < 0 ? 0 : gap(first);
  let k = 0;
  for (let i = 0; i < n; i++) {
    while (k < notes.length && i >= (notes[k] as Note).end) k++;
    const note = notes[k];
    if (note && i >= note.start) {
      if (targets[k] == null) open[i] = 0;
      else now = gap(k);
    }
    step[i] = now;
  }
  const shift = smooth(step, 0.5 + 4.5 * mellow);

  /* 很慢的飄動：兩個人不會永遠一樣準 */
  const rng = createRandom(seed);
  const noise = new Float32Array(n);
  for (let i = 0; i < n; i++)
    noise[i] = Math.sqrt(-2 * Math.log(rng.next() + 1e-9)) * Math.cos(2 * Math.PI * rng.next());
  const drift = smooth(noise, 30);
  const spread = Math.sqrt(drift.reduce((s, v) => s + v * v, 0) / n) || 1;
  const amount = mellow / 0.65;
  const depth = ((take === 1 ? 0.035 : 0.06) * amount) / spread;
  const calmer = (take === 1 ? 0.12 : 0.25) * amount;
  const semis = shift.map(
    (v, i) =>
      v + (drift[i] as number) * depth - ((line[i] as number) - (calm[i] as number)) * calmer,
  );

  /* 有音高的比例：和氣音之間慢慢換 */
  const voiced = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = -2; j <= 2; j++) if (f0[i + j]) s++;
    voiced[i] = s / 5;
  }

  /* 一顆一顆疊上去 */
  const weight = new Float32Array(x.length);
  const count = marks.at.length;
  const ratio = 1 + formant * mellow;
  let mi = 0;
  let t = count ? (marks.at[0] as number) : x.length;
  while (t < x.length) {
    const away = (i: number) => Math.abs((marks.at[i] as number) - t);
    while (mi + 1 < count && away(mi + 1) <= away(mi)) mi++;
    const T = marks.period[mi] as number;
    if (away(mi) > T * 2) {
      /* 中間沒在唱：跳到下一個記號 */
      if (mi + 1 >= count) break;
      t = Math.max(t + 1, marks.at[mi + 1] as number);
      continue;
    }
    const from = marks.at[mi] as number;
    const half = Math.round(T / ratio);
    const c = Math.round(t);
    for (let j = Math.max(-half, -c); j <= half && c + j < x.length; j++) {
      const p = from + j * ratio;
      const a = Math.floor(p);
      const v0 = x[a] ?? 0;
      const w = 0.5 + 0.5 * Math.cos((Math.PI * j) / (half + 1));
      out[c + j] = (out[c + j] as number) + (v0 + ((x[a + 1] ?? 0) - v0) * (p - a)) * w;
      weight[c + j] = (weight[c + j] as number) + w;
    }
    t += T / 2 ** ((semis[Math.min(n - 1, Math.round(t / HOP))] as number) / 12);
  }

  /* 子音、氣音沒有音高：混一點原本的聲音 */
  const breath = 0.6 - 0.35 * mellow;
  const gate = open.includes(0) ? smooth(open, 1.5) : null;
  const delay = Math.round((RATE * delayMs) / 1000);
  const result = new Float32Array(x.length);
  for (let i = 0; i + delay < x.length; i++) {
    const p = i / HOP;
    const a = Math.min(n - 1, Math.floor(p));
    const b = Math.min(n - 1, a + 1);
    const u = p - Math.floor(p);
    const v = (voiced[a] as number) * (1 - u) + (voiced[b] as number) * u;
    const w = weight[i] as number;
    const tone = w > 0.05 ? (out[i] as number) / Math.max(w, 0.6) : 0;
    const g = gate ? (gate[a] as number) * (1 - u) + (gate[b] as number) * u : 1;
    result[i + delay] = (tone * v + (x[i] as number) * (1 - v) * breath) * g;
  }
  return result;
}
