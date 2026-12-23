/** 樂器、鼓、點綴音 → 波形（純函式，同樣的輸入一樣的結果；Node 也能跑） */
import { createRandom, seedOf } from '@/core/timeline/random';
import type { DrumKey } from './patterns';
import { clamp } from './theory';
import type { AccentId, KitId, Tone } from './voices';

const TAU = Math.PI * 2;
export const hz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);
const SIZE = 2048;

/* ---------- 樂器 ---------- */

const harmonic = (h: Extract<Tone, { kind: 'wave' }>['harmonics'], n: number): number => {
  if (typeof h !== 'string') return h[n - 1] ?? 0;
  if (h === 'saw') return 1 / n;
  if (h === 'square') return n % 2 ? 1 / n : 0;
  if (h === 'pulse') return Math.sin(Math.PI * n * 0.125) / n;
  /* 階梯狀的三角波：奇數泛音，加一點高頻的毛邊 */
  return (
    (n % 2 ? (n % 4 === 1 ? 1 : -1) / (n * n) : 0) +
    (n % 32 === 31 ? 1 : n % 32 === 1 && n > 1 ? -1 : 0) / n
  );
};
const tables = new Map<string, Float32Array>();
/** 一個週期的波形，只放這個音高放得下的泛音（不會有折回來的雜音） */
function table(h: Extract<Tone, { kind: 'wave' }>['harmonics'], freq: number, rate: number) {
  const top = clamp(Math.floor((rate * 0.45) / freq), 1, 96);
  /* 接近的音高共用一張 */
  const n = top > 24 ? top - (top % 8) : top;
  const id = `${typeof h === 'string' ? h : h.join()}:${n}`;
  const old = tables.get(id);
  if (old) return old;
  const out = new Float32Array(SIZE + 1);
  for (let k = 1; k <= n; k++) {
    const a = harmonic(h, k);
    if (a) for (let i = 0; i < SIZE; i++) out[i]! += a * Math.sin((TAU * k * i) / SIZE);
  }
  out[SIZE] = out[0]!;
  tables.set(id, out);
  return out;
}
const saturate = (x: number, drive: number): number => Math.tanh(x * drive) / Math.tanh(drive);

function waveNote(
  t: Extract<Tone, { kind: 'wave' }>,
  freq: number,
  seconds: number,
  rate: number,
  wobble?: readonly [number, number],
): Float32Array {
  const [attack, decay, hold, release] = t.env;
  const up = Math.min(attack, Math.max(0.002, seconds * 0.6));
  const total = seconds + release;
  const n = Math.ceil(total * rate);
  const out = new Float32Array(n);
  const wave = table(t.harmonics, freq, rate);
  const layers = t.layers ?? [0];
  /* 起音快的從同一個相位開始，低音才紮實；慢的錯開，才像很多人 */
  const phase = layers.map((_, i) => (attack < 0.03 ? 0 : (i * 0.37 * SIZE) % SIZE));
  const vib = wobble ?? t.vibrato;
  const noise = createRandom(Math.round(freq * 100));
  /* 低的音衰減慢，高的音快 */
  const fall = hold === 0 ? decay * clamp((330 / freq) ** 0.5, 0.35, 2.2) : decay;
  let low1 = 0;
  let low2 = 0;
  let air = 0;
  let airLow = 0;
  const BLOCK = 32;
  const steps = layers.map(() => 0);
  for (let i = 0; i < n; i += BLOCK) {
    const time = i / rate;
    const depth = vib ? vib[0] * clamp((time - (wobble ? 0.02 : 0.18)) / 0.25, 0, 1) : 0;
    const bend =
      depth * Math.sin(TAU * (vib?.[1] ?? 0) * time) + (t.scoop ?? 0) * Math.exp(-time / 0.035);
    layers.forEach((c, k) => {
      steps[k] = (freq * 2 ** ((c + bend) / 1200) * SIZE) / rate;
    });
    let k1 = 1;
    if (t.cut) {
      const [a, b, tau] = t.cut;
      const f = freq * (b + (a - b) * Math.exp(-time / tau)) + 180;
      k1 = 1 - Math.exp((-TAU * Math.min(f, rate * 0.42)) / rate);
    }
    const kn = 1 - Math.exp((-TAU * Math.min(freq * 2.5, 9000)) / rate);
    for (let j = i; j < Math.min(n, i + BLOCK); j++) {
      let x = 0;
      for (let k = 0; k < phase.length; k++) {
        const p = phase[k]!;
        const q = p | 0;
        x += wave[q]! + (wave[q + 1]! - wave[q]!) * (p - q);
        const next = p + steps[k]!;
        phase[k] = next >= SIZE ? next - SIZE : next;
      }
      x /= phase.length;
      if (t.breath) {
        const w = noise.next() * 2 - 1;
        air += kn * (w - air);
        airLow += 0.05 * (air - airLow);
        x += (air - airLow) * t.breath * 6;
      }
      if (t.cut) {
        low1 += k1 * (x - low1);
        low2 += k1 * (low1 - low2);
        x = low2;
      }
      if (t.drive) x = saturate(x, t.drive);
      const s = j / rate;
      let e = s < up ? s / up : hold + (1 - hold) * Math.exp(-(s - up) / fall);
      if (s > seconds) e *= (1 - (s - seconds) / release) ** 2;
      out[j] = x * e;
    }
  }
  return out;
}
function pluckNote(
  t: Extract<Tone, { kind: 'pluck' }>,
  freq: number,
  seconds: number,
  rate: number,
): Float32Array {
  const release = 0.14;
  const ring = Math.max(seconds, Math.min(0.3, t.ring));
  const n = Math.ceil((ring + release) * rate);
  const out = new Float32Array(n);
  /* 延遲線的長度不是整數：用線性內插讀，音才準 */
  const delay = rate / freq - 0.5;
  const size = Math.ceil(delay) + 2;
  const line = new Float32Array(size);
  const r = createRandom(Math.round(freq * 7));
  let soft = 0;
  let mean = 0;
  for (let i = 0; i < size; i++) {
    soft += t.bright * (r.next() * 2 - 1 - soft);
    line[i] = soft;
    mean += soft / size;
  }
  let peak = 1e-6;
  for (let i = 0; i < size; i++) {
    line[i]! -= mean;
    peak = Math.max(peak, Math.abs(line[i]!));
  }
  for (let i = 0; i < size; i++) line[i]! /= peak;
  const ring60 = t.ring * clamp((330 / freq) ** 0.45, 0.35, 2.4);
  const keep = 0.001 ** (1 / (ring60 * freq));
  const body = 1 - Math.exp((-TAU * Math.min(freq * (t.body ?? 6) + 600, rate * 0.42)) / rate);
  let w = 0;
  let last = 0;
  let low = 0;
  for (let i = 0; i < n; i++) {
    const s = i / rate;
    const d = t.bend ? delay / (1 + (t.bend - 1) * Math.exp(-s / 0.05)) : delay;
    let p = w - d;
    if (p < 0) p += size;
    const q = p | 0;
    const x = line[q]! + (line[(q + 1) % size]! - line[q]!) * (p - q);
    line[w] = keep * (x + last) * 0.5;
    last = x;
    w = w + 1 === size ? 0 : w + 1;
    let y = x;
    if (t.drive) y = saturate(y, t.drive);
    low += body * (y - low);
    const e = s > ring ? (1 - (s - ring) / release) ** 2 : 1;
    out[i] = low * e;
  }
  return out;
}
function fmNote(
  t: Extract<Tone, { kind: 'fm' }>,
  freq: number,
  seconds: number,
  rate: number,
): Float32Array {
  const release = 0.35;
  const ring = Math.max(seconds, 0.5);
  const n = Math.ceil((ring + release) * rate);
  const out = new Float32Array(n);
  /* 高音的調變收小一點，免得刺耳、折回來 */
  const index = t.index * clamp((rate * 0.3) / (freq * (1 + t.ratio * t.index)), 0.05, 1);
  const fall = t.decay * clamp((440 / freq) ** 0.35, 0.5, 1.8);
  for (let i = 0; i < n; i++) {
    const s = i / rate;
    const m = index * (t.hold + (1 - t.hold) * Math.exp(-s / t.fall));
    let x = Math.sin(TAU * freq * s + m * Math.sin(TAU * freq * t.ratio * s)) * Math.exp(-s / fall);
    if (t.tine && freq * 4 < rate * 0.45)
      x += t.tine * Math.sin(TAU * freq * 4 * s) * Math.exp(-s / 0.06);
    out[i] = x * Math.min(1, s / 0.002) * (s > ring ? (1 - (s - ring) / release) ** 2 : 1);
  }
  return out;
}
function modesNote(
  t: Extract<Tone, { kind: 'modes' }>,
  freq: number,
  seconds: number,
  rate: number,
): Float32Array {
  const release = 0.4;
  const ring = Math.max(seconds, 0.6);
  const n = Math.ceil((ring + release) * rate);
  const out = new Float32Array(n);
  for (const [ratio, amp, tau] of t.parts) {
    const f = freq * ratio;
    if (f > rate * 0.45) continue;
    const drop = Math.exp(-1 / (tau * clamp((523 / freq) ** 0.4, 0.4, 2) * rate));
    /* 遞迴算 sin，比每個取樣都呼叫 Math.sin 快很多 */
    const k = 2 * Math.cos((TAU * f) / rate);
    let a = 0;
    let b = Math.sin((TAU * f) / rate);
    let g = amp;
    for (let i = 0; i < n && g > 1e-5; i++) {
      out[i]! += a * g;
      g *= drop;
      const c = k * b - a;
      a = b;
      b = c;
    }
  }
  if (t.click) {
    const r = createRandom(5);
    for (let i = 0; i < rate * 0.02; i++)
      out[i]! += r.signed() * t.click * Math.exp(-i / (rate * 0.004));
  }
  const from = Math.floor(ring * rate);
  for (let i = from; i < n; i++) out[i]! *= (1 - (i - from) / (n - from)) ** 2;
  return out;
}
/** 一個音（力度 1）；wobble 是這個音自己的抖音 */
export function playTone(
  tone: Tone,
  pitch: number,
  seconds: number,
  rate: number,
  wobble?: readonly [number, number],
): Float32Array {
  const f = hz(pitch);
  if (tone.kind === 'wave') return waveNote(tone, f, seconds, rate, wobble);
  if (tone.kind === 'pluck') return pluckNote(tone, f, seconds, rate);
  if (tone.kind === 'fm') return fmNote(tone, f, seconds, rate);
  return modesNote(tone, f, seconds, rate);
}
/** 一段聲音聽起來多大聲：最大的那 0.15 秒的方均根 */
export function loudness(x: Float32Array, rate: number): number {
  const win = Math.max(1, Math.round(rate * 0.15));
  let best = 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    sum += x[i]! ** 2 - (i >= win ? x[i - win]! ** 2 : 0);
    best = Math.max(best, sum);
  }
  return Math.sqrt(best / win);
}

/* ---------- 鼓與點綴音共用的小零件 ---------- */

class Sound {
  readonly data: Float32Array;
  private readonly noise = createRandom(11);
  constructor(
    seconds: number,
    readonly rate: number,
  ) {
    this.data = new Float32Array(Math.ceil(seconds * rate));
  }
  /** 頻率與音量都是時間的函式 */
  tone(
    at: number,
    len: number,
    f: (s: number) => number,
    a: (s: number) => number,
    soft = 1,
  ): this {
    const from = Math.round(at * this.rate);
    let p = 0;
    for (let i = 0; i < len * this.rate && from + i < this.data.length; i++) {
      const s = i / this.rate;
      p += (TAU * f(s)) / this.rate;
      const x = Math.sin(p);
      this.data[from + i]! +=
        (soft === 1 ? x : Math.tanh(x * soft)) * a(s) * Math.min(1, s / 0.001, (len - s) / 0.004);
    }
    return this;
  }
  /** 帶通的雜訊：中心頻率、寬度（Q） */
  hiss(
    at: number,
    len: number,
    f: number | ((s: number) => number),
    q: number,
    a: (s: number) => number,
  ): this {
    const from = Math.round(at * this.rate);
    let low = 0;
    let band = 0;
    for (let i = 0; i < len * this.rate && from + i < this.data.length; i++) {
      const s = i / this.rate;
      const c =
        2 *
        Math.sin(
          (Math.PI * Math.min(typeof f === 'number' ? f : f(s), this.rate / 6.5)) / this.rate,
        );
      const x = this.noise.signed();
      const high = x - low - band / q;
      band += c * high;
      low += c * band;
      this.data[from + i]! += band * a(s) * Math.min(1, s / 0.0008, (len - s) / 0.004);
    }
    return this;
  }
}
const fade =
  (amp: number, tau: number) =>
  (s: number): number =>
    amp * Math.exp(-s / tau);

/* ---------- 鼓 ---------- */

interface KitShape {
  /** 大鼓：開頭、最後的頻率、餘音 */
  kick: readonly [number, number, number];
  /** 小鼓：鼓皮的頻率、鼓皮與響線的比例、響線的餘音 */
  snare: readonly [number, number, number];
  /** 銅鈸的餘音（關、開）與亮度 */
  hat: readonly [number, number, number];
  tom: number;
  crash: number;
  wood: number;
  /** 低通（磁帶） */
  dull?: number;
  chip?: boolean;
}
const KITS: Readonly<Record<KitId, KitShape>> = {
  standard: {
    kick: [150, 50, 0.14],
    snare: [190, 0.45, 0.11],
    hat: [0.03, 0.22, 9000],
    tom: 1,
    crash: 0.7,
    wood: 1600,
  },
  light: {
    kick: [110, 62, 0.09],
    snare: [320, 0.6, 0.05],
    hat: [0.022, 0.12, 9800],
    tom: 1.5,
    crash: 0.35,
    wood: 1900,
  },
  brush: {
    kick: [90, 55, 0.12],
    snare: [220, 0.12, 0.13],
    hat: [0.09, 0.05, 7600],
    tom: 1.1,
    crash: 0.8,
    wood: 1500,
  },
  lofi: {
    kick: [120, 48, 0.16],
    snare: [180, 0.5, 0.09],
    hat: [0.025, 0.15, 6800],
    tom: 0.9,
    crash: 0.4,
    wood: 1200,
    dull: 4200,
  },
  electro: {
    kick: [210, 46, 0.2],
    snare: [210, 0.3, 0.13],
    hat: [0.025, 0.2, 10000],
    tom: 1,
    crash: 0.8,
    wood: 2300,
  },
  chip: {
    kick: [300, 60, 0.07],
    snare: [0, 0, 0.09],
    hat: [0.02, 0.09, 9000],
    tom: 1.4,
    crash: 0.3,
    wood: 1800,
    chip: true,
  },
  orchestral: {
    kick: [82, 42, 0.42],
    snare: [200, 0.25, 0.14],
    hat: [0.35, 0.8, 5200],
    tom: 0.62,
    crash: 1.5,
    wood: 1100,
  },
  taiko: {
    kick: [96, 58, 0.34],
    snare: [150, 0.95, 0.05],
    hat: [0.05, 0.3, 4200],
    tom: 0.8,
    crash: 0.9,
    wood: 900,
  },
  folk: {
    kick: [104, 66, 0.2],
    snare: [240, 0.8, 0.05],
    hat: [0.05, 0.16, 5600],
    tom: 1.05,
    crash: 0.5,
    wood: 1350,
  },
  sleigh: {
    kick: [120, 55, 0.12],
    snare: [200, 0.35, 0.09],
    hat: [0.03, 0.2, 9000],
    tom: 1.1,
    crash: 0.7,
    wood: 1700,
  },
};
/** 各件的大小（互相的比例） */
const HIT_LEVEL: Readonly<Record<DrumKey, number>> = {
  K: 1,
  S: 0.72,
  H: 0.2,
  O: 0.26,
  C: 0.42,
  T: 0.6,
  M: 0.62,
  L: 0.75,
  P: 0.5,
  W: 0.34,
  Z: 0.2,
};
const METAL = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];
function metal(x: Sound, len: number, base: number, amp: number, tau: number): Sound {
  for (const m of METAL) x.tone(0, len, () => base * m, fade(amp / 6, tau), 3);
  return x;
}
export function drum(kit: KitId, key: DrumKey, rate: number): Float32Array {
  const k = KITS[kit];
  const make = (): Sound => {
    if (key === 'K') {
      const [a, b, tau] = k.kick;
      return new Sound(tau * 6, rate)
        .tone(0, tau * 6, (s) => b + (a - b) * Math.exp(-s / 0.03), fade(1, tau), k.chip ? 4 : 1.3)
        .hiss(0, 0.02, 2600, 1, fade(kit === 'taiko' ? 0.5 : 0.25, 0.004));
    }
    if (key === 'S') {
      const [f, skin, tau] = k.snare;
      const x = new Sound(Math.max(0.3, tau * 6), rate);
      if (f) x.tone(0, 0.25, (s) => f * (1 + 0.6 * Math.exp(-s / 0.012)), fade(skin, 0.06));
      return x.hiss(0, tau * 6, k.chip ? 5200 : 3400, 0.7, fade(1 - skin * 0.7, tau));
    }
    if (key === 'H' || key === 'O') {
      const tau = k.hat[key === 'H' ? 0 : 1];
      const x = new Sound(tau * 6, rate).hiss(0, tau * 6, k.hat[2], 1.4, fade(0.8, tau));
      return k.chip || kit === 'taiko' ? x : metal(x, tau * 6, k.hat[2] * 0.42, 0.35, tau * 0.8);
    }
    if (key === 'C')
      return metal(
        new Sound(k.crash * 4, rate).hiss(0, k.crash * 4, 6400, 0.6, fade(1, k.crash * 0.75)),
        k.crash * 4,
        2100,
        0.4,
        k.crash,
      );
    if (key === 'T' || key === 'M' || key === 'L') {
      const f = { T: 190, M: 140, L: 92 }[key] * k.tom;
      const tau = (key === 'L' ? 0.22 : 0.15) / Math.sqrt(k.tom);
      return new Sound(tau * 6, rate)
        .tone(0, tau * 6, (s) => f * (1 + 0.5 * Math.exp(-s / 0.035)), fade(1, tau))
        .hiss(0, 0.05, 1800, 0.8, fade(0.25, 0.012));
    }
    if (key === 'P') {
      const x = new Sound(0.35, rate);
      for (const at of [0, 0.011, 0.023]) x.hiss(at, 0.02, 1500, 1.4, fade(0.8, 0.006));
      return x.hiss(0.032, 0.3, 1500, 1.2, fade(1, 0.055));
    }
    if (key === 'W')
      return new Sound(0.2, rate)
        .tone(0, 0.2, () => k.wood, fade(1, 0.022))
        .tone(0, 0.1, () => k.wood * 1.52, fade(0.4, 0.012));
    if (kit === 'sleigh') {
      const x = new Sound(0.3, rate).hiss(0, 0.2, 8000, 2, fade(0.4, 0.05));
      for (const f of [3520, 4310, 5170, 6230]) x.tone(0, 0.3, () => f, fade(0.2, 0.07));
      return x;
    }
    return new Sound(0.16, rate).hiss(
      0,
      0.16,
      7200,
      1.2,
      (s) => Math.min(1, s / 0.02) * Math.exp(-s / 0.03),
    );
  };
  const out = make().data;
  if (k.dull) {
    const c = 1 - Math.exp((-TAU * k.dull) / rate);
    let low = 0;
    for (let i = 0; i < out.length; i++) out[i] = low += c * (out[i]! - low);
  }
  return leveled(out, HIT_LEVEL[key]);
}
/** 最高點調到指定的大小 */
export function leveled(x: Float32Array, peak: number): Float32Array {
  let top = 1e-6;
  for (const n of x) top = Math.max(top, Math.abs(n));
  for (let i = 0; i < x.length; i++) x[i]! *= peak / top;
  return x;
}

/* ---------- 點綴音 ---------- */

/** tones：當下和弦的音名，亮晶晶的聲音會跟著和弦走 */
export function accent(
  id: AccentId,
  tones: readonly number[],
  down: boolean,
  rate: number,
): Float32Array {
  const r = createRandom(seedOf(`${id}${tones.join()}`));
  const ring = (n: number) => hz(72 + 12 * Math.floor(n / tones.length) + tones[n % tones.length]!);
  const way = (n: number, i: number) => (down ? n - 1 - i : i);
  const make = (): Sound => {
    switch (id) {
      case 'sparkle': {
        const x = new Sound(1.6, rate);
        for (let i = 0; i < 9; i++) {
          const f = ring(way(9, i) + 2);
          x.tone(i * 0.055, 0.9, () => f, fade(0.5, 0.16)).tone(
            i * 0.055,
            0.3,
            () => f * 2.76,
            fade(0.12, 0.04),
          );
        }
        return x;
      }
      case 'chimes': {
        const x = new Sound(3.2, rate);
        for (let i = 0; i < 16; i++) {
          const f = 1500 * 2 ** (way(16, i) / 11 + r.signed() * 0.015);
          x.tone(i * 0.075 + r.next() * 0.02, 1.8, () => f, fade(0.22, 0.45));
        }
        return x;
      }
      case 'jingle': {
        const x = new Sound(0.9, rate);
        for (const at of [0, 0.14, 0.28])
          for (const f of [3520, 4310, 5170, 6230, 7040]) x.tone(at, 0.5, () => f, fade(0.2, 0.09));
        return x;
      }
      case 'gong': {
        const x = new Sound(5, rate);
        [1, 1.52, 2.03, 2.41, 2.98, 3.7, 4.6].forEach((m, i) => {
          x.tone(
            0,
            5,
            () => 98 * m,
            (s) =>
              (Math.min(1, s / (0.02 + i * 0.05)) * Math.exp(-s / (1.6 / (1 + i * 0.25)))) /
              (1 + i * 0.5),
          );
        });
        return x;
      }
      case 'birds': {
        const x = new Sound(1.4, rate);
        const base = 2600 + r.next() * 900;
        let at = 0;
        for (let i = 0; i < 6; i++) {
          const f = base * (1 + r.signed() * 0.2);
          x.tone(
            at,
            0.09,
            (s) => f * (1 + 0.28 * Math.sin(s * 34)),
            (s) => 0.6 * Math.sin((Math.PI * s) / 0.09),
          );
          at += 0.1 + r.next() * 0.13;
        }
        return x;
      }
      case 'cuckoo': {
        const x = new Sound(1, rate);
        x.tone(
          0,
          0.22,
          () => 784,
          (s) => Math.sin((Math.PI * s) / 0.22),
        );
        return x.tone(
          0.36,
          0.34,
          () => 622,
          (s) => Math.sin((Math.PI * s) / 0.34),
        );
      }
      case 'pop':
        return new Sound(0.14, rate).tone(
          0,
          0.12,
          (s) => (down ? 900 - s * 5000 : 260 + s * 8000),
          fade(1, 0.03),
        );
      case 'spring':
        return new Sound(0.95, rate).tone(
          0,
          0.9,
          (s) =>
            (170 + (down ? -90 : 190) * s) * (1 + 0.4 * Math.exp(-s * 2) * Math.sin(TAU * 14 * s)),
          fade(1, 0.3),
          2.5,
        );
      case 'slide':
        return new Sound(0.75, rate).tone(
          0,
          0.7,
          (s) => (down ? 1500 * 2 ** (-1.7 * (s / 0.7)) : 480 * 2 ** (1.7 * (s / 0.7))),
          (s) => Math.sin(Math.PI * Math.min(1, s / 0.7)) ** 0.5,
        );
      case 'whistleFx':
        return new Sound(0.6, rate)
          .tone(
            0,
            0.55,
            (s) => 2350 + 90 * Math.sin(TAU * 28 * s),
            (s) => 0.8 * Math.min(1, s / 0.03) * (s > 0.45 ? (0.55 - s) * 10 : 1),
          )
          .hiss(0, 0.55, 2400, 4, () => 0.25);
      case 'blip':
        return new Sound(0.3, rate)
          .tone(
            0,
            0.07,
            () => (down ? 1319 : 988),
            () => 0.6,
            9,
          )
          .tone(0.07, 0.2, () => (down ? 988 : 1319), fade(0.6, 0.07), 9);
      case 'clappers': {
        const x = new Sound(0.9, rate);
        for (const [at, a] of [
          [0, 1],
          [0.34, 0.8],
        ] as const)
          x.tone(at, 0.2, () => 1180, fade(a, 0.03)).tone(
            at,
            0.12,
            () => 2470,
            fade(a * 0.5, 0.014),
          );
        return x;
      }
      case 'clock': {
        const x = new Sound(1.2, rate);
        for (let i = 0; i < 4; i++)
          x.tone(i * 0.28, 0.06, () => (i % 2 ? 1900 : 2500), fade(0.8, 0.008)).hiss(
            i * 0.28,
            0.03,
            5200,
            2,
            fade(0.5, 0.005),
          );
        return x;
      }
      case 'bubble': {
        const x = new Sound(1.3, rate);
        let at = 0;
        for (let i = 0; i < 7; i++) {
          const f = 260 + r.next() * 420;
          x.tone(at, 0.09, (s) => f * (1 + s * 9), fade(0.7, 0.03));
          at += 0.05 + r.next() * 0.17;
        }
        return x;
      }
      case 'wind':
        return new Sound(1.1, rate).hiss(
          0,
          1.05,
          (s) => 350 + 4200 * Math.sin((Math.PI * (down ? 1.05 - s : s)) / 1.3) ** 2,
          2.4,
          (s) => Math.sin((Math.PI * s) / 1.05) ** 1.6,
        );
      case 'ghost':
        return new Sound(1.9, rate)
          .tone(
            0,
            1.8,
            (s) =>
              (430 + 260 * Math.sin((Math.PI * s) / 1.8)) * (1 + 0.03 * Math.sin(TAU * 5.5 * s)),
            (s) => 0.8 * Math.sin((Math.PI * s) / 1.8),
          )
          .hiss(0, 1.8, 900, 5, (s) => 0.2 * Math.sin((Math.PI * s) / 1.8));
      default:
        return new Sound(3.6, rate).hiss(0, 0.5, 1500, 0.8, fade(1, 0.05)).hiss(
          0.04,
          3.4,
          (s) => 260 * Math.exp(-s) + 70,
          0.9,
          (s) => 1.8 * Math.exp(-s / 0.9) * (0.7 + 0.3 * Math.sin(TAU * 3.1 * s)),
        );
    }
  };
  return leveled(make().data, id === 'thunder' || id === 'gong' ? 0.5 : 0.34);
}
