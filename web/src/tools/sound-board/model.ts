import { createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { SOUND_NAME } from './strings';
import { SOUND_IDS, type SoundId } from './synth';

export const TOOL_ID = 'sound-board';
export const MAX_PADS = 40;
/** 預設的按鍵順序；沒有按鍵的是空字串 */
export const KEYS = '1234567890QWERTYUIOPASDFGHJKLZXCVBNM';
export interface Clip {
  id: string;
  name: string;
}
export interface Pad {
  id: string;
  sound: SoundId;
  /** 自己的音檔（有的話不用內建的） */
  file: Clip | null;
  /** 空白就用聲音的名字 */
  name: string;
  key: string;
  color: string;
  /** % */
  volume: number;
  /** 快慢，%；高低一起變 */
  rate: number;
  loop: boolean;
}
export interface BoardDoc {
  title: string;
  volume: number;
  pads: Pad[];
}
const TONES = [
  '#7a5230',
  '#7a5230',
  '#7a5230',
  '#7a5230',
  '#7a5230',
  '#2f6f8f',
  '#45538f',
  '#8f3a2f',
  '#8f3a2f',
  '#8f3a2f',
  '#7d2c4c',
  '#5b3a86',
  '#5b3a86',
  '#5b3a86',
  '#8a6a1f',
  '#2f6f8f',
  '#8f3a2f',
  '#5b3a86',
  '#8a6a1f',
  '#3b7350',
];
export const makePad = (id: string, i: number, sound: SoundId, key: string): Pad => ({
  id,
  sound,
  file: null,
  name: '',
  key,
  color: TONES[i % TONES.length]!,
  volume: 100,
  rate: 100,
  loop: false,
});
export const padName = (p: Pad): string =>
  p.name.trim() || (p.file ? p.file.name.replace(/\.[^.]+$/, '') : SOUND_NAME[p.sound]);
export const initialDoc = (): BoardDoc => ({
  title: '',
  volume: 80,
  pads: SOUND_IDS.map((s, i) => makePad(`p${i + 1}`, i, s, KEYS[i]!)),
});
export function normalize(raw: unknown): BoardDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const ids = new Set<string>();
  const keys = new Set<string>();
  const pads = asArray(d.pads)
    .slice(0, MAX_PADS)
    .map((v, i): Pad => {
      const p = asRecord(v);
      const base = makePad('', i, asOneOf(p.sound, SOUND_IDS, 'knock'), '');
      let id = asText(p.id, '', 40);
      for (let n = i + 1; !id || ids.has(id); n++) id = `p${n}`;
      ids.add(id);
      /* 一個鍵只給一格 */
      let key = asText(p.key, '', 1).toUpperCase();
      if (!KEYS.includes(key) || keys.has(key)) key = '';
      if (key) keys.add(key);
      const file = asRecord(p.file);
      return {
        ...base,
        id,
        key,
        file:
          typeof file.id === 'string' && file.id
            ? { id: file.id.slice(0, 80), name: asText(file.name, '音檔', 120) }
            : null,
        name: asText(p.name, '', 20),
        color: asHex(p.color, base.color),
        volume: asInt(p.volume, 100, 0, 200),
        rate: asInt(p.rate, 100, 40, 220),
        loop: asBool(p.loop, false),
      };
    });
  return {
    title: asText(d.title, '', 40),
    volume: asInt(d.volume, f.volume, 0, 100),
    pads: pads.length ? pads : f.pads,
  };
}
export const tool = createDocTool<BoardDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const clipIds = (d: BoardDoc) => d.pads.map((p) => p.file?.id);
