/**
 * 錄音道具的聲音處理（純函式：同樣的輸入每次一樣，Node 也能跑）。單聲道，−1～1。
 * 參考 Awaaz 的效果種類與數值範圍（變調、機器人的環形調變與降位元、無線電的頻段與底噪、柔和飽和）；
 * 處理的程式是本站寫的，沒有用原作打包的 rubberband 與 soundtouch。
 */
import { type BiquadKind, biquad, filterOnce } from '@/core/audio/ambience/dsp';
import { createRandom } from '@/core/timeline/random';
import type { Cue, Fx, NoiseKind, Region } from './model';

export const RATE = 44100;

/** 4 點內插（Catmull-Rom）；出界是 0 */
export function readAt(x: Float32Array, p: number): number {
  const i = Math.floor(p);
  const t = p - i;
  const a = x[i - 1] ?? 0;
  const b = x[i] ?? 0;
  const c = x[i + 1] ?? 0;
  const d = x[i + 2] ?? 0;
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** 用 speed 倍的速度讀（音高跟著變） */
export function resampleBy(x: Float32Array, speed: number): Float32Array {
  if (Math.abs(speed - 1) < 1e-6) return x.slice();
  const src = speed > 1 ? lowpass(x.slice(), (RATE * 0.45) / speed, RATE) : x;
  const out = new Float32Array(Math.max(1, Math.round(x.length / speed)));
  for (let i = 0; i < out.length; i++) out[i] = readAt(src, i * speed);
  return out;
}

const lowpass = (x: Float32Array, f: number, rate: number) =>
  filterOnce(x, [biquad('lowpass', f, 0.54, rate), biquad('lowpass', f, 1.31, rate)]);
const highpass = (x: Float32Array, f: number, rate: number) =>
  filterOnce(x, [biquad('highpass', f, 0.54, rate), biquad('highpass', f, 1.31, rate)]);

/**
 * 長度變成 factor 倍、音高不變（WSOLA：一段一段重疊相加，每段在附近找波形最接得上的位置）。
 */
export function stretch(x: Float32Array, factor: number): Float32Array {
  if (Math.abs(factor - 1) < 1e-3 || x.length < 4000) return x.slice();
  const frame = 1764;
  const hop = frame / 2;
  const seek = 520;
  const n = Math.round(x.length * factor);
  const out = new Float32Array(n + frame);
  const win = new Float32Array(frame);
  for (let i = 0; i < frame; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frame);
  let pos = 0;
  const frames = Math.ceil(n / hop);
  for (let k = 0; k <= frames; k++) {
    const want = Math.round((k * hop) / factor);
    let best = want;
    if (k > 0) {
      /* 上一段自然接下去的波形，和候選位置比相關 */
      const ref = pos + hop;
      const score = (at: number, step: number): number => {
        let dot = 0;
        let e = 1e-6;
        for (let i = 0; i < hop; i += step) {
          const v = x[at + i] ?? 0;
          dot += v * (x[ref + i] ?? 0);
          e += v * v;
        }
        return dot / Math.sqrt(e);
      };
      let top = Number.NEGATIVE_INFINITY;
      for (let d = -seek; d <= seek; d += 8) {
        const s = score(want + d, 6);
        if (s > top) {
          top = s;
          best = want + d;
        }
      }
      const mid = best;
      top = Number.NEGATIVE_INFINITY;
      for (let d = -8; d <= 8; d++) {
        const s = score(mid + d, 3);
        if (s > top) {
          top = s;
          best = mid + d;
        }
      }
    }
    pos = best;
    const at = k * hop;
    for (let i = 0; i < frame && at + i < out.length; i++)
      out[at + i] = (out[at + i] as number) + (x[pos + i] ?? 0) * (win[i] as number);
  }
  /* 第一個半窗沒有前一段可以疊，補回來 */
  for (let i = 0; i < hop && i < n; i++) {
    const w = win[i] as number;
    out[i] = (out[i] as number) + (x[i] ?? 0) * (1 - w);
  }
  return out.subarray(0, n).slice();
}

/** 變調（半音）與變速（倍），互不影響 */
export function pitchAndSpeed(x: Float32Array, semitones: number, speed: number): Float32Array {
  const r = 2 ** (semitones / 12);
  return resampleBy(stretch(x, r / speed), r);
}

export const peakOf = (x: Float32Array): number => {
  let p = 0;
  for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i] as number));
  return p;
};
function gain(x: Float32Array, k: number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i] = (x[i] as number) * k;
  return x;
}
/** 最大聲調到 target */
function normalize(x: Float32Array, target: number): Float32Array {
  const p = peakOf(x);
  return p > 1e-5 ? gain(x, target / p) : x;
}

/** 環形調變＋很短的回授：機器人 */
function robot(x: Float32Array, amount: number, hz: number): Float32Array {
  const d = Math.round(RATE / Math.max(40, hz * 2));
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const ring = (x[i] as number) * Math.sin((2 * Math.PI * hz * i) / RATE) * 1.4;
    const wet = ring + 0.45 * (out[i - d] ?? 0) * amount;
    out[i] = (x[i] as number) * (1 - amount) + wet * amount;
  }
  return out;
}

/** 降位元與降取樣率 */
function crush(x: Float32Array, amount: number): Float32Array {
  const levels = 2 ** (12 - 8.5 * amount);
  const hold = 1 + Math.round(11 * amount);
  let v = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % hold === 0) v = Math.round((x[i] as number) * levels) / levels;
    x[i] = v;
  }
  return x;
}

/** 錄音帶轉速不穩：慢的抖動＋快的抖動 */
function wobble(x: Float32Array, amount: number, seed: number): Float32Array {
  const rng = createRandom(`wobble${seed}`);
  const a = rng.next() * 6;
  const b = rng.next() * 6;
  const wow = 0.0062 * RATE * amount;
  const flutter = 0.0005 * RATE * amount;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const t = i / RATE;
    const w =
      Math.sin(2 * Math.PI * 0.55 * t + a) * 0.6 + Math.sin(2 * Math.PI * 0.83 * t + b) * 0.4;
    out[i] = readAt(x, i + w * wow + Math.sin(2 * Math.PI * 7.3 * t + b) * flutter);
  }
  return out;
}

/** 收訊中斷：隨機變小聲或斷掉；回傳每個取樣的音量，底噪可以在斷掉時變大 */
function dropoutGate(n: number, amount: number, seed: number): Float32Array {
  const g = new Float32Array(n).fill(1);
  const rng = createRandom(`drop${seed}`);
  let t = 0.15 + rng.next() * 0.5;
  const total = n / RATE;
  while (t < total) {
    const len = 0.03 + rng.next() * (0.08 + 0.3 * amount);
    const depth = rng.next() < 0.6 ? 0 : 0.25;
    const a = Math.round(t * RATE);
    const b = Math.min(n, Math.round((t + len) * RATE));
    for (let i = a; i < b; i++) {
      const edge = Math.min(1, (i - a) / 120, (b - i) / 120);
      g[i] = 1 - (1 - depth) * edge;
    }
    t += len + (0.12 + rng.next() * 1.6) * (1.25 - amount);
  }
  return g;
}

function echo(x: Float32Array, amount: number, ms: number): Float32Array {
  const d = Math.max(1, Math.round((ms / 1000) * RATE));
  const fb = 0.2 + 0.5 * amount;
  const repeats = Math.min(12, Math.ceil(Math.log(0.01) / Math.log(fb)));
  const out = new Float32Array(x.length + d * repeats);
  const wet = new Float32Array(out.length);
  let lp = 0;
  for (let i = 0; i < out.length; i++) {
    const v = (x[i - d] ?? 0) + (wet[i - d] ?? 0) * fb;
    /* 每次回來都悶一點 */
    lp += (v - lp) * 0.45;
    wet[i] = lp;
    out[i] = (x[i] ?? 0) + lp * (0.35 + 0.55 * amount);
  }
  return out;
}

/** 殘響：8 個梳狀濾波器＋4 個全通（Schroeder） */
export function reverb(x: Float32Array, amount: number, size: number): Float32Array {
  const seconds = 0.4 + 4.2 * size;
  const out = new Float32Array(x.length + Math.round(seconds * RATE));
  const wet = new Float32Array(out.length);
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const k = 0.7 + 0.9 * size;
  for (const base of combs) {
    const d = Math.round(base * k);
    const g = 10 ** ((-3 * d) / RATE / seconds);
    const buf = new Float32Array(d);
    let p = 0;
    let lp = 0;
    for (let i = 0; i < wet.length; i++) {
      const y = buf[p] as number;
      lp = y * 0.72 + lp * 0.28;
      buf[p] = (x[i] ?? 0) + lp * g;
      p = p + 1 === d ? 0 : p + 1;
      wet[i] = (wet[i] as number) + y * 0.12;
    }
  }
  for (const d of [556, 441, 341, 225]) {
    const buf = new Float32Array(d);
    let p = 0;
    for (let i = 0; i < wet.length; i++) {
      const b = buf[p] as number;
      const v = wet[i] as number;
      wet[i] = b - v * 0.5;
      buf[p] = v + b * 0.5;
      p = p + 1 === d ? 0 : p + 1;
    }
  }
  const w = amount * 1.5;
  const dry = 1 - amount * 0.55;
  for (let i = 0; i < out.length; i++) out[i] = (x[i] ?? 0) * dry + (wet[i] as number) * w;
  return out;
}

const flipped = (x: Float32Array): Float32Array => x.slice().reverse();

/* ---------- 底噪與提示音 ---------- */

export function noiseBed(kind: NoiseKind, n: number, seed: number): Float32Array {
  const out = new Float32Array(n);
  if (kind === 'none') return out;
  const rng = createRandom(`noise-${kind}${seed}`);
  const f = (k: BiquadKind, hz: number, q = 0.7) => biquad(k, hz, q, RATE);
  if (kind === 'hum') {
    for (let i = 0; i < n; i++) {
      const p = (2 * Math.PI * 60 * i) / RATE;
      out[i] =
        Math.sin(p) * 0.5 +
        Math.sin(p * 2) * 0.35 +
        Math.sin(p * 3) * 0.12 +
        Math.sin(p * 5) * 0.06;
      out[i] = (out[i] as number) + (rng.next() - 0.5) * 0.04;
    }
    return out;
  }
  if (kind === 'crackle') {
    for (let i = 0; i < n; i++) out[i] = (rng.next() - 0.5) * 0.05;
    let i = 0;
    while (i < n) {
      i += Math.round(-Math.log(1 - rng.next()) * RATE * 0.055);
      const amp = 0.15 + rng.next() ** 6 * 1.2;
      const sign = rng.next() < 0.5 ? -1 : 1;
      for (let j = 0; j < 40 && i + j < n; j++)
        out[i + j] = (out[i + j] as number) + sign * amp * Math.exp(-j / 6) * Math.cos(j * 0.8);
    }
    return filterOnce(out, [f('highpass', 500), f('lowpass', 7000)]);
  }
  for (let i = 0; i < n; i++) out[i] = rng.next() - 0.5;
  if (kind === 'hiss') return filterOnce(out, [f('highpass', 2500), f('lowpass', 11000)]);
  /* 收音機的沙沙聲：忽大忽小，加一點哨音 */
  filterOnce(out, [f('highpass', 400), f('lowpass', 5000)]);
  const a = rng.next() * 6;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const swell =
      0.65 + 0.35 * Math.sin(2 * Math.PI * 0.31 * t + a) * Math.sin(2 * Math.PI * 1.7 * t);
    const whistle =
      0.05 * Math.sin(2 * Math.PI * (900 * t + 60 * Math.sin(2 * Math.PI * 0.13 * t + a)));
    out[i] = (out[i] as number) * swell * 1.6 + whistle;
  }
  return out;
}

const tone = (seconds: number, freqs: readonly number[], amp: number): Float32Array => {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const edge = Math.min(1, i / 200, (n - i) / 200);
    let v = 0;
    for (const f of freqs) v += Math.sin((2 * Math.PI * f * i) / RATE);
    out[i] = (v / freqs.length) * amp * edge;
  }
  return out;
};
const silence = (seconds: number) => new Float32Array(Math.round(seconds * RATE));
/** 按鍵聲：悶的一下＋卡榫 */
function clunk(seed: number): Float32Array {
  const rng = createRandom(`clunk${seed}`);
  const out = silence(0.28);
  for (const [at, amp, low] of [
    [0, 0.7, 95],
    [0.07, 0.35, 160],
  ] as const) {
    const s = Math.round(at * RATE);
    for (let i = 0; s + i < out.length; i++) {
      const t = i / RATE;
      out[s + i] =
        (out[s + i] as number) +
        amp * Math.exp(-t * 60) * Math.sin(2 * Math.PI * low * t) +
        amp * 0.6 * Math.exp(-t * 220) * (rng.next() - 0.5) * 2;
    }
  }
  return out;
}
const squelch = (seconds: number, seed: number): Float32Array => {
  const n = noiseBed('static', Math.round(seconds * RATE), seed);
  for (let i = 0; i < n.length; i++)
    n[i] = (n[i] as number) * 0.8 * Math.min(1, i / 100, (n.length - i) / 60);
  return n;
};
export const concat = (parts: readonly Float32Array[]): Float32Array => {
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

/** 開頭與結尾的提示音 */
export function cueParts(cue: Cue, seed: number): { head: Float32Array; tail: Float32Array } {
  if (cue === 'phone')
    return {
      head: concat([tone(1, [440, 480], 0.35), silence(0.5), clunk(seed), silence(0.35)]),
      tail: concat([
        silence(0.25),
        clunk(seed + 1),
        silence(0.4),
        ...[0, 1, 2].flatMap(() => [tone(0.5, [480, 620], 0.35), silence(0.5)]),
      ]),
    };
  if (cue === 'machine')
    return {
      head: concat([clunk(seed), silence(0.5), tone(0.85, [1000], 0.4), silence(0.35)]),
      tail: concat([silence(0.35), tone(0.3, [1000], 0.4), silence(0.15), clunk(seed + 1)]),
    };
  if (cue === 'radio')
    return {
      head: concat([squelch(0.16, seed), silence(0.05)]),
      tail: concat([silence(0.06), tone(0.12, [1750], 0.35), squelch(0.3, seed + 1)]),
    };
  if (cue === 'tape')
    return {
      head: concat([clunk(seed), silence(0.5)]),
      tail: concat([silence(0.45), clunk(seed + 1), silence(0.1)]),
    };
  return { head: silence(0), tail: silence(0) };
}

/* ---------- 整條 ---------- */

export interface RenderInput {
  source: Float32Array;
  fx: Fx;
  trim: { from: number; to: number };
  regions: readonly Region[];
  /** 背景的環境音（單聲道、可以循環；取樣率 RATE） */
  ambience: Float32Array | null;
  ambienceLevel: number;
}

export function renderVoice(input: RenderInput): Float32Array {
  const { fx } = input;
  const total = input.source.length;
  const a = Math.min(total, Math.max(0, Math.round(input.trim.from * RATE)));
  const end = input.trim.to > 0 ? Math.round(input.trim.to * RATE) : total;
  const b = Math.min(total, Math.max(a + 1, end));
  let x = normalize(input.source.slice(a, b), 0.8);
  if (fx.reverse) x.reverse();
  x = pitchAndSpeed(x, fx.pitch, fx.speed);

  /* 疊聲：低八度、好幾個人 */
  const n0 = x.length;
  if (fx.octave > 0) {
    const low = pitchAndSpeed(x, -12, 1);
    const k = fx.octave / 100;
    for (let i = 0; i < n0; i++) x[i] = (x[i] as number) * (1 - 0.35 * k) + (low[i] ?? 0) * k;
  }
  if (fx.choir > 0) {
    const k = fx.choir / 100;
    const base = x.slice();
    for (const [semi, ms] of [
      [0.4, 19],
      [-0.45, 31],
      [0.2, 47],
    ] as const) {
      const v = pitchAndSpeed(base, semi, 1);
      const d = Math.round((ms / 1000) * RATE);
      for (let i = d; i < n0; i++) x[i] = (x[i] as number) + (v[i - d] ?? 0) * k * 0.7;
    }
  }

  /* 消音：位置照原本的錄音算，換到變速、倒轉之後 */
  const span = (b - a) / RATE;
  const at = (t: number) => {
    const r = Math.min(1, Math.max(0, (t - a / RATE) / span));
    return Math.round((fx.reverse ? 1 - r : r) * n0);
  };
  const covers: { from: number; to: number; kind: Region['kind'] }[] = [];
  for (const r of input.regions) {
    const p = [at(r.from), at(r.to)].sort((q, w) => q - w) as [number, number];
    if (p[1] - p[0] < 2) continue;
    for (let i = p[0]; i < p[1]; i++) x[i] = 0;
    covers.push({ from: p[0], to: p[1], kind: r.kind });
  }

  if (fx.robot > 0) x = robot(x, fx.robot / 100, fx.robotHz);
  if (fx.drive > 0) {
    const k = 1 + (fx.drive / 100) ** 2 * 24;
    const m = Math.tanh(k * 0.8);
    normalize(x, 0.8);
    for (let i = 0; i < x.length; i++) x[i] = (Math.tanh((x[i] as number) * k) / m) * 0.8;
  }
  if (fx.lowCut > 25) highpass(x, fx.lowCut, RATE);
  if (fx.highCut < 19000) lowpass(x, fx.highCut, RATE);
  normalize(x, 0.7);
  if (fx.crush > 0) crush(x, fx.crush / 100);
  if (fx.wobble > 0) x = wobble(x, fx.wobble / 100, 1);
  let gate: Float32Array | null = null;
  if (fx.dropout > 0) {
    gate = dropoutGate(x.length, fx.dropout / 100, 2);
    for (let i = 0; i < x.length; i++) x[i] = (x[i] as number) * (gate[i] as number);
  }
  for (const c of covers) {
    if (c.kind === 'mute') continue;
    const cover =
      c.kind === 'beep'
        ? tone((c.to - c.from) / RATE, [1000], 0.42)
        : squelch((c.to - c.from) / RATE, 5);
    for (let i = 0; i < cover.length && c.from + i < x.length; i++)
      x[c.from + i] = cover[i] as number;
  }
  if (fx.echo > 0) x = echo(x, fx.echo / 100, fx.echoMs);
  let lead = 0;
  if (fx.reverb > 0) {
    if (fx.reverbBack) {
      /* 倒著的殘響：聲音還沒開始，尾音先到 */
      const len = x.length;
      const wet = flipped(reverb(flipped(x), fx.reverb / 100, fx.reverbSize / 100));
      lead = wet.length - len;
      x = wet;
    } else x = reverb(x, fx.reverb / 100, fx.reverbSize / 100);
    normalize(x, 0.75);
  }

  const cue = cueParts(fx.cue, 3);
  const edge = silence(0.06);
  const voice = concat([edge, cue.head, x, cue.tail, edge]);
  const start = edge.length + cue.head.length;
  if (fx.noise !== 'none' && fx.noiseLevel > 0) {
    const bed = noiseBed(fx.noise, voice.length, 4);
    const k = (fx.noiseLevel / 100) ** 2 * 0.9;
    for (let i = 0; i < voice.length; i++) {
      const g = gate ? (gate[i - start - lead] ?? 1) : 1;
      voice[i] = (voice[i] as number) + (bed[i] as number) * k * (1 + (1 - g) * 1.2);
    }
  }
  const amb = input.ambience;
  if (amb?.length && input.ambienceLevel > 0) {
    const k = (input.ambienceLevel / 100) ** 2 * (1.2 / Math.max(0.05, peakOf(amb)));
    for (let i = 0; i < voice.length; i++)
      voice[i] = (voice[i] as number) + (amb[i % amb.length] as number) * k;
  }
  /* 頭尾各 30 ms 淡入淡出（底噪、環境音不會「啪」一聲） */
  const fade = Math.min(Math.round(0.03 * RATE), voice.length >> 1);
  for (let i = 0; i < fade; i++) {
    voice[i] = ((voice[i] as number) * i) / fade;
    const j = voice.length - 1 - i;
    voice[j] = ((voice[j] as number) * i) / fade;
  }
  return normalize(voice, 0.89);
}
