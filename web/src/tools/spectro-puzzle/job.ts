/** Worker 與主執行緒共用的一次計算：聲音 → 頻譜圖 → 看不看得清楚 */
import type { renderAmbience } from '@/core/audio/ambience';
import {
  type Band,
  clarity,
  type Mask,
  paintSpectrogram,
  RATE,
  renderPuzzle,
  spectrogram,
  VIEW_COLS,
  VIEW_ROWS,
} from './dsp';

export interface JobInput {
  mask: Mask;
  band: Band;
  seconds: number;
  lead: number;
  tail: number;
  level: number;
  coverLevel: number;
  /** 環境音的 id，或自己的音檔 */
  cover: string | Float32Array<ArrayBuffer> | null;
  /** 頻譜圖最上面是多少 Hz */
  maxHz: number;
}
export interface JobResult {
  pcm: Float32Array<ArrayBuffer>;
  image: Uint8ClampedArray<ArrayBuffer>;
  clarity: number;
}

let bed: { id: string; pcm: Float32Array } | null = null;

export function job(p: JobInput, ambience: typeof renderAmbience): JobResult {
  let cover: Float32Array | null = null;
  if (typeof p.cover === 'string') {
    if (bed?.id !== p.cover) {
      const a = ambience(p.cover, {}, { duration: 24, sampleRate: RATE, seed: 1 });
      const left = (a.channels[0] as Float32Array).slice();
      const right = a.channels[1];
      if (right)
        for (let i = 0; i < left.length; i++)
          left[i] = ((left[i] as number) + (right[i] as number)) / 2;
      bed = { id: p.cover, pcm: left };
    }
    cover = bed.pcm;
  } else cover = p.cover;
  const pcm = renderPuzzle({
    ...p,
    cover,
    loop: typeof p.cover === 'string',
  }) as Float32Array<ArrayBuffer>;
  const s = spectrogram(pcm, VIEW_COLS);
  return {
    pcm,
    image: paintSpectrogram(s, VIEW_ROWS, p.maxHz, -72),
    clarity: clarity(s, p, pcm.length / RATE),
  };
}
