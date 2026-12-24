/**
 * 歌聲 → 音高曲線 → 音符，還有這首歌是什麼調。純函式。
 * 做法參考 UTAMITAI 的 dsp.js：YIN 找基頻、Krumhansl 的調性輪廓加音階的吻合度猜調、偏好音階的 Viterbi 切音符。
 */
import { decimate, HOP, HOP_SECONDS, median } from './signal';
import { hzToMidi, inScale, MAJOR, midiToHz, pc } from './theory';

/** 起訖是格數（10 毫秒一格） */
export interface Note {
  start: number;
  end: number;
  midi: number;
}
export interface PitchTrack {
  /** 每一格的基頻（Hz）；沒有音高是 0 */
  f0: Float32Array<ArrayBuffer>;
  rms: Float32Array<ArrayBuffer>;
}
type Progress = (ratio: number) => void;

const LOW = 70;
const HIGH = 1000;

/** YIN 法：每 10 毫秒找一次基頻 */
export function trackPitch(x: Float32Array, onProgress?: Progress): PitchTrack {
  const { y, rate } = decimate(x, 16000);
  const hop = rate * HOP_SECONDS;
  const size = Math.round(rate * 0.032);
  const shortest = Math.floor(rate / HIGH);
  const longest = Math.ceil(rate / LOW);
  const n = Math.floor(x.length / HOP);
  const raw = new Float32Array(n);
  const rms = new Float32Array(n);
  /* 前後補零，迴圈裡不用檢查邊界 */
  const pad = size + longest;
  const buf = new Float32Array(y.length + pad * 2);
  buf.set(y, pad);
  const diff = new Float32Array(longest + 2);
  let loudest = 0;
  for (let i = 0; i < n; i++) {
    if (onProgress && i % 200 === 0) onProgress(i / n);
    const at = pad + Math.round(i * hop - (size + longest) / 2);
    const mid = at + (longest >> 1);
    let energy = 0;
    for (let j = 0; j < size; j++) energy += (buf[mid + j] as number) ** 2;
    const level = Math.sqrt(energy / size);
    rms[i] = level;
    loudest = Math.max(loudest, level);
    if (level < 0.003) continue;
    /* 累積平均正規化的差：波形和「晚 tau 個取樣的自己」差多少 */
    let run = 0;
    diff[0] = 1;
    for (let tau = 1; tau <= longest; tau++) {
      let s = 0;
      for (let j = at; j < at + size; j++) {
        const d = (buf[j] as number) - (buf[j + tau] as number);
        s += d * d;
      }
      run += s;
      diff[tau] = run ? (s * tau) / run : 1;
    }
    const d = (tau: number) => diff[tau] as number;
    let best = -1;
    for (let tau = shortest; tau < longest; tau++)
      if (d(tau) < 0.15) {
        while (tau + 1 < longest && d(tau + 1) < d(tau)) tau++;
        best = tau;
        break;
      }
    if (best < 0) {
      let least = 0.3;
      for (let tau = shortest; tau < longest; tau++)
        if (d(tau) < least) {
          least = d(tau);
          best = tau;
        }
    }
    if (best > 0) {
      const curve = d(best - 1) - 2 * d(best) + d(best + 1);
      const off = curve ? (0.5 * (d(best - 1) - d(best + 1))) / curve : 0;
      raw[i] = rate / (best + Math.max(-1, Math.min(1, off)));
    }
  }
  /* 比最大聲小 37 dB 以上的當作沒在唱 */
  for (let i = 0; i < n; i++) if ((rms[i] as number) < loudest * 0.015) raw[i] = 0;
  return { f0: tidyPitch(raw), rms };
}

/** 修掉差八度與單獨跳開的格子，補很短的洞，丟掉太短的聲音 */
function tidyPitch(raw: Float32Array): Float32Array<ArrayBuffer> {
  const n = raw.length;
  const out = Float32Array.from(raw);
  for (let i = 0; i < n; i++) {
    const f = raw[i] as number;
    if (!f) continue;
    const near: number[] = [];
    for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++)
      if (raw[j]) near.push(raw[j] as number);
    if (near.length < 3) {
      out[i] = 0;
      continue;
    }
    const m = median(near);
    const ratio = f / m;
    if (ratio > 1.8 && ratio < 2.2) out[i] = f / 2;
    else if (ratio > 0.45 && ratio < 0.56) out[i] = f * 2;
    else if (ratio > 1.25 || ratio < 0.8) out[i] = m;
  }
  eachRun(
    out,
    (v) => !v,
    (a, b) => {
      if (a === 0 || b === n || b - a > 2) return;
      const [from, to] = [out[a - 1] as number, out[b] as number];
      for (let k = a; k < b; k++) out[k] = from * (to / from) ** ((k - a + 1) / (b - a + 1));
    },
  );
  eachRun(
    out,
    (v) => !!v,
    (a, b) => {
      if (b - a < 3) out.fill(0, a, b);
    },
  );
  return out;
}

/** 連續符合條件的每一段 [a, b) */
export function eachRun(
  list: ArrayLike<number>,
  test: (v: number) => boolean,
  visit: (from: number, to: number) => void,
): void {
  for (let i = 0; i < list.length; i++) {
    if (!test(list[i] as number)) continue;
    let j = i + 1;
    while (j < list.length && test(list[j] as number)) j++;
    visit(i, j);
    i = j;
  }
}

/* ---------- 伴奏裡有哪些音 ---------- */

/** 每 0.1 秒一次：12 個音各有多強（Goertzel） */
export function chromaOf(x: Float32Array, onProgress?: Progress): Float32Array[] {
  const { y, rate } = decimate(x, 8000);
  const size = 2048;
  const hop = Math.round(rate * 0.1);
  const win = Float32Array.from(
    { length: size },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size),
  );
  const buf = new Float32Array(y.length + size);
  buf.set(y, size / 2);
  const out: Float32Array[] = [];
  for (let p = 0; p < y.length; p += hop) {
    const c = new Float32Array(12);
    for (let midi = 40; midi <= 83; midi++) {
      const k = 2 * Math.cos((2 * Math.PI * midiToHz(midi)) / rate);
      let [a, b] = [0, 0];
      for (let i = 0; i < size; i++) {
        const s = (buf[p + i] as number) * (win[i] as number) + k * a - b;
        b = a;
        a = s;
      }
      c[midi % 12] = (c[midi % 12] as number) + Math.sqrt(Math.max(0, a * a + b * b - k * a * b));
    }
    out.push(c);
    if (onProgress && out.length % 50 === 0) onProgress(p / y.length);
  }
  return out;
}

/* ---------- 調 ---------- */

export interface KeyGuess {
  key: number;
  /** 唱的人整體偏高或偏低多少（半音） */
  offset: number;
  score: number;
}
/* Krumhansl-Kessler 的調性輪廓：大調、小調裡每個音聽起來有多「合」 */
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function correlation(a: readonly number[], b: readonly number[]): number {
  const mean = (v: readonly number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const [ma, mb] = [mean(a), mean(b)];
  let [ab, aa, bb] = [0, 0, 0];
  a.forEach((v, i) => {
    const [p, q] = [v - ma, (b[i] as number) - mb];
    ab += p * q;
    aa += p * p;
    bb += q * q;
  });
  return ab / Math.sqrt(aa * bb || 1);
}

/** 12 個調由最像排到最不像 */
export function guessKeys(f0: Float32Array, chroma: readonly Float32Array[] | null): KeyGuess[] {
  const all: number[] = [];
  const steady: number[] = [];
  for (let i = 0; i < f0.length; i++) {
    if (!f0[i]) continue;
    const m = hzToMidi(f0[i] as number);
    all.push(m);
    const [a, b] = [f0[i - 2], f0[i + 2]];
    if (a && b && Math.abs(hzToMidi(a) - hzToMidi(b)) < 0.5) steady.push(m);
  }
  const pitches = steady.length > 50 ? steady : all;
  const count = pitches.length || 1;
  /* 先數「一個半音切成 20 份」的分布，後面試 17 種偏差就很快 */
  const fine = new Float64Array(240);
  for (const p of pitches) {
    const at = Math.round(pc(p) * 20) % 240;
    fine[at] = (fine[at] as number) + 1;
  }
  let backing: number[] | null = null;
  if (chroma?.length) {
    const sum = new Array<number>(12).fill(0);
    for (const f of chroma)
      f.forEach((v, i) => {
        sum[i] = (sum[i] as number) + v;
      });
    const total = sum.reduce((s, v) => s + v, 0) || 1;
    backing = sum.map((v) => v / total);
  }
  const roll = (p: readonly number[], k: number) => p.map((_, i) => p[pc(i - k)] as number);
  const out: KeyGuess[] = [];
  for (let key = 0; key < 12; key++) {
    let [fit, offset] = [-9, 0];
    for (let s = -8; s <= 8; s++) {
      const o = s * 0.05;
      let sum = 0;
      fine.forEach((c, i) => {
        if (!c) return;
        const p = i / 20 - o - key;
        const away = Math.min(...MAJOR.map((m) => Math.abs(pc(p - m + 6) - 6)));
        sum += c * Math.exp((-away * away) / 0.08);
      });
      const v = sum / count - 0.35 * o * o;
      if (v > fit) [fit, offset] = [v, o];
    }
    let hist = new Array<number>(12).fill(0);
    for (const p of pitches) {
      const at = pc(Math.round(p - offset));
      hist[at] = (hist[at] as number) + 1 / count;
    }
    if (backing) hist = hist.map((v, i) => 0.4 * v + 0.6 * (backing[i] as number));
    const mood = Math.max(
      correlation(roll(MAJOR_PROFILE, key), hist),
      correlation(roll(MINOR_PROFILE, pc(key + 9)), hist),
    );
    const inside = hist.reduce((s, v, i) => s + (inScale(i, key) ? v : 0), 0);
    out.push({ key, offset, score: fit + 0.25 * mood + (backing ? 0.8 * inside : 0) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/* ---------- 音符 ---------- */

const FIRST = 36;
const COUNT = 61;
/** 換一個音要付的代價：越大音符越長、越不會被抖音切碎 */
const CHANGE = 3.5;

export function notesOf(f0: Float32Array, offset: number, key: number): Note[] {
  const outside = Float32Array.from({ length: COUNT }, (_, i) =>
    inScale(FIRST + i, key) ? 0 : 0.6,
  );
  const notes: Note[] = [];
  eachRun(
    f0,
    (v) => v > 0,
    (from, to) => {
      let cost = new Float64Array(COUNT);
      let next = new Float64Array(COUNT);
      const back = new Uint8Array((to - from) * COUNT);
      for (let i = from; i < to; i++) {
        const m = hzToMidi(f0[i] as number) - offset;
        let best = 0;
        for (let k = 1; k < COUNT; k++) if ((cost[k] as number) < (cost[best] as number)) best = k;
        const jump = (cost[best] as number) + CHANGE;
        for (let k = 0; k < COUNT; k++) {
          const stay = cost[k] as number;
          const miss = Math.min(3, Math.abs(m - FIRST - k) ** 1.3) + (outside[k] as number);
          const from0 = i === from ? 0 : Math.min(stay, jump);
          back[(i - from) * COUNT + k] = i === from || stay <= jump ? k : best;
          next[k] = from0 + miss;
        }
        [cost, next] = [next, cost];
      }
      let k = 0;
      for (let i = 1; i < COUNT; i++) if ((cost[i] as number) < (cost[k] as number)) k = i;
      const run: Note[] = [];
      let end = to;
      for (let i = to - 1; i >= from; i--) {
        const before = back[(i - from) * COUNT + k] as number;
        if (i === from || before !== k) {
          run.push({ start: i, end, midi: FIRST + k });
          end = i;
        }
        k = before;
      }
      notes.push(...run.reverse());
    },
  );
  return notes;
}
