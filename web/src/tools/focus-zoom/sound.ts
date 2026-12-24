/** 每一下的聲音：太鼓、撞擊、咻咚。全部用程式算出來（決定性亂數） */
import type { PcmAudio } from '@/core/audio';
import { createRandom } from '@/core/timeline/random';
import type { SoundKind } from './model';

export const RATE = 44100;
/** 咻的一聲從打中之前多久開始 */
const RISE = 0.22;

/** 一下；`from` 是打中的那一刻在第幾個取樣 */
function oneHit(
  kind: SoundKind,
  power: number,
  seed: number,
): { wave: Float32Array; from: number } {
  const r = createRandom(`hit:${kind}:${seed}`);
  const from = kind === 'whoosh' ? Math.round(RISE * RATE) : 0;
  const long = kind === 'crash' ? 1.3 : 0.8;
  const wave = new Float32Array(from + Math.round(long * RATE));
  /* 鼓：音高很快往下掉的低音＋皮的一聲啪 */
  let phase = 0;
  let skin = 0;
  const [high, low, fall] = kind === 'crash' ? [150, 40, 0.05] : [190, 58, 0.045];
  for (let i = from; i < wave.length; i++) {
    const t = (i - from) / RATE;
    phase += (2 * Math.PI * (low + (high - low) * Math.exp(-t / fall))) / RATE;
    skin += (r.signed() - skin) * 0.28;
    wave[i]! += Math.sin(phase) * Math.exp(-t / (kind === 'crash' ? 0.26 : 0.19));
    wave[i]! += skin * 1.1 * Math.exp(-t / 0.018);
  }
  if (kind === 'crash') {
    /* 碎開的雜訊，越來越悶，再加一點金屬的餘音 */
    let a = 0;
    const ring = [523, 811, 1187, 1733, 2411].map((f) => ({ f: f * r.range(0.98, 1.02), p: 0 }));
    for (let i = from; i < wave.length; i++) {
      const t = (i - from) / RATE;
      a += (r.signed() - a) * (0.06 + 0.7 * Math.exp(-t / 0.09));
      wave[i]! += a * 0.95 * Math.exp(-t / 0.17);
      for (const m of ring) {
        m.p += (2 * Math.PI * m.f) / RATE;
        wave[i]! += Math.sin(m.p) * 0.05 * Math.exp(-t / 0.32);
      }
    }
  }
  if (kind === 'whoosh') {
    /* 風聲：越來越亮、越來越大聲，打中就停 */
    let [l, b] = [0, 0];
    for (let i = 0; i < from; i++) {
      const u = i / from;
      const g = 2 * Math.sin((Math.PI * (350 + 3200 * u * u)) / RATE);
      l += g * b;
      b += g * (r.signed() - l - 0.55 * b);
      wave[i]! += b * 0.4 * u ** 2.2 * Math.min(1, (from - i) / 300);
    }
  }
  /* 最後 30 毫秒收乾淨 */
  const tail = Math.round(0.03 * RATE);
  for (let i = 0; i < wave.length; i++) wave[i]! *= power * Math.min(1, (wave.length - i) / tail);
  return { wave, from };
}

/** 整段的聲音；一輪裡越後面的越大聲（`round`：一輪幾下）。沒有聲音時是 null */
export function hitTrack(
  kind: SoundKind,
  hits: readonly number[],
  seconds: number,
  round: number = hits.length,
): PcmAudio | null {
  if (kind === 'none' || !hits.length) return null;
  const out = new Float32Array(Math.max(1, Math.ceil(seconds * RATE)));
  hits.forEach((at, nth) => {
    const k = nth % round;
    const last = k === round - 1;
    const { wave, from } = oneHit(kind, last ? 1 : 0.62 + (0.2 * k) / round, k);
    const start = Math.round(at * RATE) - from;
    for (let i = Math.max(0, -start); i < wave.length && start + i < out.length; i++)
      out[start + i]! += wave[i]!;
  });
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const k = peak > 0 ? 0.89 / peak : 1;
  /* 影片播完接回開頭時不要有啪的一聲 */
  const tail = Math.min(out.length, Math.round(0.02 * RATE));
  for (let i = 0; i < out.length; i++) out[i]! *= k * Math.min(1, (out.length - 1 - i) / tail);
  return { sampleRate: RATE, channels: [out, out.slice()] };
}
/** 連播幾次的打中時間 */
export const repeatHits = (hits: readonly number[], period: number, times: number): number[] =>
  Array.from({ length: times }, (_, i) => hits.map((h) => h + i * period)).flat();
