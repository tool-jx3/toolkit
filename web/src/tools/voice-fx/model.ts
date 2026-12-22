/** 錄音道具的資料與預設集（數值是本站調的） */

import { createAssetStore } from '@/core/assets';
import { isAmbienceSoundId } from '@/core/audio/ambience';
import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';

export const NOISES = ['none', 'hiss', 'static', 'crackle', 'hum'] as const;
export type NoiseKind = (typeof NOISES)[number];
export const CUES = ['none', 'phone', 'machine', 'radio', 'tape'] as const;
export type Cue = (typeof CUES)[number];
export const REGION_KINDS = ['beep', 'mute', 'static'] as const;
export interface Region {
  from: number;
  to: number;
  kind: (typeof REGION_KINDS)[number];
}

export interface Fx {
  /** 半音 */
  pitch: number;
  /** 倍 */
  speed: number;
  reverse: boolean;
  /** 低八度的疊聲 0～100 */
  octave: number;
  /** 好幾個人同時說 0～100 */
  choir: number;
  robot: number;
  robotHz: number;
  drive: number;
  crush: number;
  lowCut: number;
  highCut: number;
  wobble: number;
  dropout: number;
  echo: number;
  echoMs: number;
  reverb: number;
  reverbSize: number;
  reverbBack: boolean;
  noise: NoiseKind;
  noiseLevel: number;
  cue: Cue;
}

export const LIMITS = {
  pitch: [-12, 12],
  speed: [0.5, 2],
  octave: [0, 100],
  choir: [0, 100],
  robot: [0, 100],
  robotHz: [20, 400],
  drive: [0, 100],
  crush: [0, 100],
  lowCut: [20, 2000],
  highCut: [500, 20000],
  wobble: [0, 100],
  dropout: [0, 100],
  echo: [0, 100],
  echoMs: [60, 900],
  reverb: [0, 100],
  reverbSize: [0, 100],
  noiseLevel: [0, 100],
} as const;

export const PLAIN: Fx = {
  pitch: 0,
  speed: 1,
  reverse: false,
  octave: 0,
  choir: 0,
  robot: 0,
  robotHz: 60,
  drive: 0,
  crush: 0,
  lowCut: 20,
  highCut: 20000,
  wobble: 0,
  dropout: 0,
  echo: 0,
  echoMs: 280,
  reverb: 0,
  reverbSize: 40,
  reverbBack: false,
  noise: 'none',
  noiseLevel: 20,
  cue: 'none',
};

export const PRESETS: readonly { id: string; label: string; fx: Partial<Fx> }[] = [
  { id: 'plain', label: '原本的聲音', fx: {} },
  {
    id: 'phone',
    label: '電話',
    fx: { lowCut: 320, highCut: 3300, drive: 28, noise: 'hiss', noiseLevel: 14, cue: 'phone' },
  },
  {
    id: 'machine',
    label: '答錄機',
    fx: {
      lowCut: 260,
      highCut: 3800,
      drive: 34,
      wobble: 28,
      noise: 'hiss',
      noiseLevel: 26,
      cue: 'machine',
    },
  },
  {
    id: 'tape',
    label: '卡式錄音帶',
    fx: {
      lowCut: 120,
      highCut: 7000,
      drive: 24,
      wobble: 45,
      noise: 'hiss',
      noiseLevel: 30,
      cue: 'tape',
    },
  },
  {
    id: 'walkie',
    label: '對講機',
    fx: {
      lowCut: 480,
      highCut: 2900,
      drive: 62,
      crush: 18,
      dropout: 22,
      noise: 'static',
      noiseLevel: 22,
      cue: 'radio',
    },
  },
  {
    id: 'radio',
    label: '老收音機',
    fx: { lowCut: 380, highCut: 3000, drive: 40, dropout: 8, noise: 'static', noiseLevel: 34 },
  },
  {
    id: 'record',
    label: '黑膠唱片',
    fx: { lowCut: 240, highCut: 4600, drive: 20, wobble: 24, noise: 'crackle', noiseLevel: 42 },
  },
  {
    id: 'lost',
    label: '斷斷續續的訊號',
    fx: {
      lowCut: 420,
      highCut: 3400,
      drive: 45,
      crush: 38,
      dropout: 78,
      noise: 'static',
      noiseLevel: 38,
    },
  },
  {
    id: 'door',
    label: '隔著一道門',
    fx: { highCut: 620, reverb: 18, reverbSize: 20 },
  },
  {
    id: 'hall',
    label: '空蕩的大廳',
    fx: { reverb: 46, reverbSize: 72, echo: 12, echoMs: 190 },
  },
  {
    id: 'anonymous',
    label: '變聲的爆料者',
    fx: { pitch: -4.5, speed: 0.94, highCut: 5200, drive: 12 },
  },
  {
    id: 'monster',
    label: '怪物',
    fx: {
      pitch: -7,
      speed: 0.86,
      octave: 62,
      drive: 42,
      highCut: 6500,
      reverb: 22,
      reverbSize: 48,
    },
  },
  {
    id: 'legion',
    label: '很多張嘴',
    fx: { pitch: -2, octave: 34, choir: 90, reverb: 30, reverbSize: 60 },
  },
  {
    id: 'ghost',
    label: '幽靈',
    fx: {
      pitch: 2,
      speed: 0.88,
      lowCut: 380,
      choir: 45,
      reverb: 72,
      reverbSize: 80,
      reverbBack: true,
    },
  },
  { id: 'imp', label: '小妖精', fx: { pitch: 7, speed: 1.14, lowCut: 200, choir: 18 } },
  {
    id: 'robot',
    label: '機器人',
    fx: { pitch: -1, robot: 78, robotHz: 55, crush: 30, highCut: 7000 },
  },
  {
    id: 'backwards',
    label: '倒著說',
    fx: { reverse: true, reverb: 24, reverbSize: 50 },
  },
];

export interface VoiceDoc {
  /** 沒有就用示範聲音 */
  source: { id: string; name: string; seconds: number } | null;
  /** 只留這一段（秒；to＝0 是到最後） */
  trim: { from: number; to: number };
  regions: Region[];
  fx: Fx;
  ambience: string;
  ambienceLevel: number;
  format: 'mp3' | 'wav';
  kbps: '64' | '128' | '192';
}

export const MAX_SECONDS = 180;
export const MAX_REGIONS = 20;
export const TOOL_ID = 'voice-fx';

export const presetFx = (id: string): Fx => ({
  ...PLAIN,
  ...PRESETS.find((p) => p.id === id)?.fx,
});

export const initialDoc = (): VoiceDoc => ({
  source: null,
  trim: { from: 0, to: 0 },
  regions: [],
  fx: presetFx('machine'),
  ambience: '',
  ambienceLevel: 30,
  format: 'mp3',
  kbps: '128',
});

function normalize(raw: unknown): VoiceDoc {
  const f = initialDoc();
  const r = asRecord(raw);
  const x = asRecord(r.fx);
  const num = (k: keyof typeof LIMITS) => asNumber(x[k], f.fx[k], LIMITS[k][0], LIMITS[k][1]);
  const src = asRecord(r.source);
  const seconds = asNumber(src.seconds, 0, 0, MAX_SECONDS + 1);
  const trim = asRecord(r.trim);
  const from = asNumber(trim.from, 0, 0, MAX_SECONDS);
  const to = asNumber(trim.to, 0, 0, MAX_SECONDS);
  return {
    source:
      typeof src.id === 'string' && src.id && seconds > 0
        ? { id: src.id.slice(0, 100), name: asText(src.name, '', 120), seconds }
        : null,
    trim: to > 0 && to - from < 0.05 ? { from: 0, to: 0 } : { from, to },
    regions: asArray(r.regions)
      .slice(0, MAX_REGIONS)
      .map((v) => {
        const o = asRecord(v);
        return {
          from: asNumber(o.from, 0, 0, MAX_SECONDS),
          to: asNumber(o.to, 0, 0, MAX_SECONDS),
          kind: asOneOf(o.kind, REGION_KINDS, 'beep'),
        };
      })
      .filter((v) => v.to > v.from),
    fx: {
      pitch: num('pitch'),
      speed: num('speed'),
      reverse: asBool(x.reverse, f.fx.reverse),
      octave: num('octave'),
      choir: num('choir'),
      robot: num('robot'),
      robotHz: num('robotHz'),
      drive: num('drive'),
      crush: num('crush'),
      lowCut: num('lowCut'),
      highCut: num('highCut'),
      wobble: num('wobble'),
      dropout: num('dropout'),
      echo: num('echo'),
      echoMs: num('echoMs'),
      reverb: num('reverb'),
      reverbSize: num('reverbSize'),
      reverbBack: asBool(x.reverbBack, f.fx.reverbBack),
      noise: asOneOf(x.noise, NOISES, f.fx.noise),
      noiseLevel: num('noiseLevel'),
      cue: asOneOf(x.cue, CUES, f.fx.cue),
    },
    ambience: isAmbienceSoundId(r.ambience) ? r.ambience : '',
    ambienceLevel: asInt(r.ambienceLevel, f.ambienceLevel, 0, 100),
    format: asOneOf(r.format, ['mp3', 'wav'] as const, f.format),
    kbps: asOneOf(r.kbps, ['64', '128', '192'] as const, f.kbps),
  };
}

export const tool = createDocTool<VoiceDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID, { name: 'audio' });

/** 目前的設定和哪一個預設集一樣 */
export function matchPreset(fx: Fx): string | null {
  return (
    PRESETS.find((p) => {
      const v = presetFx(p.id);
      return (Object.keys(v) as (keyof Fx)[]).every((k) => v[k] === fx[k]);
    })?.id ?? null
  );
}
