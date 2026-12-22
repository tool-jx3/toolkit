/** 處理聲音的 Worker：原本的錄音留在這裡，換設定時只傳設定 */
import { renderAmbience } from '@/core/audio/ambience';
import { exposeApi, transfer } from '@/core/worker';
import { RATE, renderVoice } from './dsp';
import type { VoiceDoc } from './model';

export type RenderDoc = Pick<VoiceDoc, 'fx' | 'trim' | 'regions' | 'ambience' | 'ambienceLevel'>;

let source: Float32Array = new Float32Array(1);
let bed: { id: string; pcm: Float32Array } | null = null;

const api = {
  setSource(pcm: Float32Array): void {
    source = pcm;
  },
  render(d: RenderDoc): Float32Array {
    if (d.ambience && bed?.id !== d.ambience) {
      const a = renderAmbience(d.ambience, {}, { duration: 24, sampleRate: RATE, seed: 1 });
      const left = a.channels[0] as Float32Array;
      const right = a.channels[1];
      if (right)
        for (let i = 0; i < left.length; i++)
          left[i] = ((left[i] as number) + (right[i] as number)) / 2;
      bed = { id: d.ambience, pcm: left };
    }
    const out = renderVoice({
      source,
      fx: d.fx,
      trim: d.trim,
      regions: d.regions,
      ambience: d.ambience ? (bed?.pcm ?? null) : null,
      ambienceLevel: d.ambienceLevel,
    });
    return transfer(out, [out.buffer as ArrayBuffer]);
  },
};

export type VoiceWorkerApi = typeof api;
exposeApi(api);
