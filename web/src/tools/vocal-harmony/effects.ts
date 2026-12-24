/**
 * 聲音的後製：降噪、EQ、齒音、壓縮、飽和、延遲、讓伴奏讓開、殘響、整體音量。純函式，直接改傳進來的陣列。
 * 全部是 0 時不會改到聲音。種類與數值參考 UTAMITAI 的 fx.js、app.js（MIT）。
 */
import { fftInPlace } from '@/core/audio/analysis';
import { createRandom } from '@/core/timeline/random';
import type { Fx } from './fx';
import { filter, follower, RATE } from './signal';
import { db } from './theory';

/** 小聲的地方再小一點（amount 1＝關掉） */
function gate(x: Float32Array, threshold: number, amount: number): void {
  const level = follower(0.003, 0.08);
  const ease = follower(0.005, 0.12);
  const limit = db(threshold);
  for (let i = 0; i < x.length; i++) {
    const v = x[i] as number;
    x[i] = v * (1 - amount * (1 - ease(level(Math.abs(v)) > limit ? 1 : 0)));
  }
}

/** 兩段輕輕的壓縮：先慢後快 */
function compress(x: Float32Array, amount: number): void {
  for (const [threshold, ratio, attack, release] of [
    [-20, 1 + 2 * amount, 0.012, 0.18],
    [-14, 1 + 3 * amount, 0.003, 0.07],
  ] as const) {
    const level = follower(attack, release);
    const slope = 1 - 1 / ratio;
    const makeup = db(-threshold * slope * 0.45);
    for (let i = 0; i < x.length; i++) {
      const v = x[i] as number;
      const e = level(Math.abs(v));
      const over = e > 0 ? 20 * Math.log10(e) - threshold : 0;
      x[i] = v * makeup * (over > 0 ? db(-over * slope) : 1);
    }
  }
}

/** 齒音：高音突然比整體大時，只在那一瞬間把高音壓下去 */
function deess(x: Float32Array, freq: number, amount: number): void {
  /* 正著、倒著各濾一次，高音的位置才不會跑掉（後面要拿來相減） */
  const high = filter(Float32Array.from(x), 'highpass', freq).reverse();
  filter(high, 'highpass', freq).reverse();
  const [a, b] = [follower(0.001, 0.05), follower(0.001, 0.05)];
  for (let i = 0; i < x.length; i++) {
    const v = x[i] as number;
    const h = high[i] as number;
    const [hiss, all] = [a(Math.abs(h)), b(Math.abs(v))];
    const over = all > 1e-4 ? Math.max(0, Math.min(1, (hiss / all - 0.25) / 0.45)) : 0;
    x[i] = v - h * over * amount * 0.85;
  }
}

function saturate(x: Float32Array, amount: number): void {
  const drive = 1 + amount * 3;
  const top = Math.tanh(drive);
  for (let i = 0; i < x.length; i++) {
    const v = x[i] as number;
    x[i] = v * (1 - amount) + (Math.tanh(v * drive) / top) * amount;
  }
}

function echo(x: Float32Array, amount: number, ms: number, repeat: number): void {
  const line = new Float32Array(Math.max(1, Math.round((RATE * ms) / 1000)));
  let [p, dull] = [0, 0];
  for (let i = 0; i < x.length; i++) {
    const back = line[p] as number;
    /* 每回來一次就悶一點 */
    dull += 0.45 * (back - dull);
    line[p] = (x[i] as number) + dull * repeat;
    x[i] = (x[i] as number) + back * amount;
    p = (p + 1) % line.length;
  }
}

/** 一條人聲依序過一遍 */
export function treatVoice(x: Float32Array, fx: Fx): Float32Array {
  if (fx.gate) gate(x, fx.gateDb, fx.gate / 100);
  if (fx.lowCut) filter(x, 'highpass', fx.lowCut);
  if (fx.mud) filter(x, 'peaking', 400, { gain: fx.mud, q: 1 });
  if (fx.presence) filter(x, 'peaking', 3500, { gain: fx.presence, q: 0.9 });
  if (fx.air) filter(x, 'highshelf', 8000, { gain: fx.air });
  if (fx.deess) deess(x, Number(fx.deessHz), fx.deess / 100);
  if (fx.comp) compress(x, fx.comp / 100);
  if (fx.warm) saturate(x, fx.warm / 100);
  if (fx.echo) echo(x, fx.echo / 100, fx.echoMs, fx.echoRepeat / 100);
  return x;
}

/** 唱的時候，伴奏在 3 kHz 附近讓開一點。offset＝伴奏的第 0 個取樣對到歌聲的第幾個 */
export function makeRoom(
  inst: Float32Array,
  voice: Float32Array,
  amount: number,
  offset: number,
): void {
  if (!amount) return;
  const band = filter(Float32Array.from(inst), 'bandpass', 3000, { q: 0.8 });
  const level = follower(0.02, 0.2);
  for (let i = 0; i < inst.length; i++) {
    const on = Math.min(1, level(Math.abs(voice[i + offset] ?? 0)) / 0.05);
    inst[i] = (inst[i] as number) - (band[i] as number) * amount * on;
  }
}

/* ---------- 殘響 ---------- */

/** 房間的回音：晚 23 毫秒開始，高音先消失；兩耳不一樣 */
function roomResponse(seconds: number, ear: number): Float64Array {
  const rng = createRandom(`room-${ear}`);
  const pre = Math.round(RATE * 0.023);
  const out = new Float64Array(Math.round(RATE * (seconds + 0.4)));
  let [low, energy] = [0, 0];
  for (let i = pre; i < out.length; i++) {
    const w = rng.signed();
    const t = (i - pre) / RATE;
    low += 0.28 * (w - low);
    const v =
      (low * 10 ** ((-3 * t) / seconds) + 0.6 * (w - low) * 10 ** ((-3 * t) / seconds / 0.62)) *
      (1 - Math.exp(-t / 0.012));
    out[i] = v;
    energy += v * v;
  }
  const k = 1 / Math.sqrt(energy || 1);
  for (let i = 0; i < out.length; i++) out[i] = (out[i] as number) * k;
  return out;
}

/** 左右一起過殘響（FFT 一段一段算），回傳長度 length 的兩條 */
export function reverb(
  left: Float32Array,
  right: Float32Array,
  seconds: number,
  length: number,
): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const responses = [roomResponse(seconds, 0), roomResponse(seconds, 1)] as const;
  const size = 262144;
  const block = size - responses[0].length;
  /* 兩條實數訊號疊成一條複數，一次 FFT 就夠；之後再拆開 */
  const spectrum = (a: Float64Array, b: Float64Array) => {
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    re.set(a);
    im.set(b);
    fftInPlace(re, im);
    return [re, im] as const;
  };
  const [Hr, Hi] = spectrum(responses[0], responses[1]);
  const out = [new Float32Array(length), new Float32Array(length)] as const;
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  const n = Math.min(length, Math.max(left.length, right.length));
  for (let p = 0; p < n; p += block) {
    const end = Math.min(p + block, n);
    re.fill(0);
    im.fill(0);
    let quiet = true;
    for (let i = p; i < end; i++) {
      const [a, b] = [left[i] ?? 0, right[i] ?? 0];
      re[i - p] = a;
      im[i - p] = b;
      if (a || b) quiet = false;
    }
    if (quiet) continue;
    fftInPlace(re, im);
    for (let k = 0; k <= size / 2; k++) {
      const m = (size - k) % size;
      const pair = (r: Float64Array, q: Float64Array) => {
        const [ar, ai, br, bi] = [r[k], q[k], r[m], q[m]] as [number, number, number, number];
        return [(ar + br) / 2, (ai - bi) / 2, (ai + bi) / 2, (br - ar) / 2] as const;
      };
      const [lr, li, rr, ri] = pair(re, im);
      const [hr, hi, gr, gi] = pair(Hr, Hi);
      const yr = lr * hr - li * hi;
      const yi = lr * hi + li * hr;
      const zr = rr * gr - ri * gi;
      const zi = rr * gi + ri * gr;
      /* 合回去時順便取共軛：再做一次 FFT 就是反轉換 */
      re[k] = yr - zi;
      im[k] = -(yi + zr);
      re[m] = yr + zi;
      im[m] = yi - zr;
    }
    fftInPlace(re, im);
    const stop = Math.min(size, length - p);
    for (let i = 0; i < stop; i++) {
      out[0][p + i] = (out[0][p + i] as number) + (re[i] as number) / size;
      out[1][p + i] = (out[1][p + i] as number) - (im[i] as number) / size;
    }
  }
  /* 只留中間：低音不會糊、高音不會刺 */
  for (const c of out) filter(filter(c, 'highpass', 320), 'lowpass', 6000);
  return [out[0], out[1]];
}

/* ---------- 整體音量 ---------- */

export function peakOf(channels: readonly Float32Array[]): number {
  let peak = 0;
  for (const c of channels)
    for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i] as number));
  return peak;
}

/** 整體推大聲 boost dB，超過的瞬間提早 5 毫秒壓下去（兩邊一起） */
export function louder(channels: readonly Float32Array[], boost: number): void {
  const peak = peakOf(channels);
  if (!(boost > 0) || !peak) return;
  const TOP = 0.89;
  const k = (db(boost) * TOP) / peak;
  const n = channels[0]?.length ?? 0;
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let p = 0;
    for (const c of channels) p = Math.max(p, Math.abs((c[i] as number) * k));
    need[i] = p > TOP ? TOP / p : 1;
  }
  const look = 1 / (RATE * 0.005);
  for (let i = n - 2; i >= 0; i--)
    need[i] = Math.min(need[i] as number, (need[i + 1] as number) + look);
  const release = Math.exp(-1 / (RATE * 0.08));
  let g = 1;
  for (let i = 0; i < n; i++) {
    const want = need[i] as number;
    g = want < g ? want : want + (g - want) * release;
    for (const c of channels) c[i] = (c[i] as number) * k * g;
  }
}
