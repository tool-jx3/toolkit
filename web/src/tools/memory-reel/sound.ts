/** 整支影片的聲音：配樂（循環到夠長、頭尾漸弱）＋放映機的喀喀聲。純計算 */
import type { PcmAudio } from '@/core/audio';
import { createRandom } from '@/core/timeline/random';

export interface TrackOptions {
  seconds: number;
  music: PcmAudio | null;
  /** 內建配樂頭尾接得起來；自己的音檔放完就停 */
  loop: boolean;
  /** 從音檔的第幾秒開始 */
  start: number;
  /** 0～1.5 */
  volume: number;
  /** 放映機的聲音 0～1 */
  projector: number;
  fadeOut?: number;
}
export function mixTrack(o: TrackOptions): PcmAudio {
  const rate = o.music?.sampleRate ?? 44100;
  const n = Math.max(1, Math.ceil(o.seconds * rate));
  const channels = [new Float32Array(n), new Float32Array(n)];
  const src = o.music?.channels ?? [];
  const len = src[0]?.length ?? 0;
  if (len && o.volume > 0) {
    const from = Math.min(len - 1, Math.round(o.start * rate));
    channels.forEach((c, k) => {
      const s = src[k] ?? src[0]!;
      for (let i = 0; i < n; i++) {
        const at = from + i;
        if (at >= len && !o.loop) break;
        c[i] = s[at % len]! * o.volume;
      }
    });
  }
  /* 頭 0.6 秒漸強、尾漸弱 */
  const [head, tail] = [0.6 * rate, Math.min(o.fadeOut ?? 3, o.seconds / 3) * rate];
  for (const c of channels)
    for (let i = 0; i < n; i++) c[i] = c[i]! * Math.min(1, i / head, (n - i) / tail);
  if (o.projector > 0) {
    const r = createRandom('projector');
    /* 一秒 16 格，每格喀一下；底下有風扇聲 */
    const step = rate / 16;
    const click = Math.round(rate * 0.018);
    for (let at = 0; at < n; at += step) {
      const a = Math.floor(at + r.range(0, rate * 0.002));
      const loud = o.projector * r.range(0.1, 0.17);
      let low = 0;
      for (let i = 0; i < click && a + i < n; i++) {
        low += (r.signed() - low) * 0.35;
        const v = low * loud * (1 - i / click) ** 2.5;
        channels[0]![a + i]! += v;
        channels[1]![a + i]! += v * 0.85;
      }
    }
    let hum = 0;
    for (let i = 0; i < n; i++) {
      hum += (Math.random() * 2 - 1 - hum) * 0.05;
      const v = hum * o.projector * 0.05;
      channels[0]![i]! += v;
      channels[1]![i]! += v;
    }
  }
  let peak = 0;
  for (const c of channels) for (const v of c) peak = Math.max(peak, Math.abs(v));
  if (peak > 0.98) for (const c of channels) for (let i = 0; i < n; i++) c[i]! *= 0.98 / peak;
  return { sampleRate: rate, channels };
}
