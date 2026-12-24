/** 一首歌從分析到混音的流程：留著中間的結果，只重算有改到的部分。Worker 裡跑；開不起 Worker 時在主執行緒跑 */
import type { PcmAudio } from '@/core/audio';
import type { Section } from './arrange';
import { autoSections } from './arrange';
import { harmonize } from './harmony';
import { createMixer, type Kind, type Mixer, type MixSettings, type Score } from './mixdown';
import {
  chromaOf,
  guessKeys,
  type KeyGuess,
  type Note,
  notesOf,
  type PitchTrack,
  trackPitch,
} from './pitch';
import { RATE } from './signal';
import { pitchMarks } from './voice';

export interface Song {
  /** 單聲道，48 kHz */
  mono: Float32Array;
  /** 原本的聲道 */
  lead: Float32Array[];
  inst: Float32Array[] | null;
}
export interface Facts {
  f0: Float32Array;
  /** 12 個調由最像排到最不像 */
  keys: KeyGuess[];
}
export interface PlanAsk {
  key: number | null;
  endOnTonic: boolean;
  /** 伴奏晚幾秒 */
  instDelay: number;
}
export interface Plan {
  key: number;
  notes: Note[];
  up: number[];
  lo: number[];
  chords: string[];
  /** 自動分的段落 */
  sections: Section[];
}
export interface RenderAsk {
  kind: Kind;
  score: Score;
  settings: MixSettings;
  options?: { plain?: boolean; solo?: boolean; raw?: boolean };
}
export type Progress = (ratio: number) => void;

export interface Engine {
  load(song: Song, onProgress?: Progress): Facts;
  plan(ask: PlanAsk): Plan;
  render(ask: RenderAsk): PcmAudio;
}

export function createEngine(): Engine {
  let now: {
    seconds: number;
    track: PitchTrack;
    keys: KeyGuess[];
    chroma: Float32Array[] | null;
    mixer: Mixer;
  } | null = null;
  const song = () => {
    if (!now) throw new Error('還沒有歌聲。');
    return now;
  };
  return {
    load({ mono, lead, inst }, onProgress) {
      now = null;
      const share = inst ? 0.6 : 0.85;
      const track = trackPitch(mono, (p) => onProgress?.(p * share));
      let chroma: Float32Array[] | null = null;
      if (inst) {
        const band = new Float32Array(inst[0]?.length ?? 0);
        for (const c of inst)
          for (let i = 0; i < band.length; i++)
            band[i] = (band[i] as number) + (c[i] as number) / inst.length;
        chroma = chromaOf(band, (p) => onProgress?.(share + p * 0.3));
      }
      const keys = guessKeys(track.f0, chroma);
      const marks = pitchMarks(mono, track.f0);
      onProgress?.(1);
      now = {
        seconds: mono.length / RATE,
        track,
        keys,
        chroma,
        mixer: createMixer({ mono, lead, inst, f0: track.f0, marks }),
      };
      return { f0: track.f0.slice(), keys };
    },
    plan({ key: wanted, endOnTonic, instDelay }) {
      const { track, keys, chroma, seconds } = song();
      const key = wanted ?? keys[0]?.key ?? 0;
      const offset = keys.find((k) => k.key === key)?.offset ?? 0;
      const notes = notesOf(track.f0, offset, key);
      const { up, lo, chords } = harmonize(notes, key, {
        chroma,
        chromaShift: -instDelay,
        endOnTonic,
      });
      return { key, notes, up, lo, chords, sections: autoSections(notes, track, seconds) };
    },
    render: ({ kind, score, settings, options }) =>
      song().mixer.render(kind, score, settings, options),
  };
}
