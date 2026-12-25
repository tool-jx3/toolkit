import type { AssetImageRef } from '@/core/assets';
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
import { LOOKS, type Look } from '@/tools/gamebook/model';
import { asImageRef } from '@/ui/DocImage';
import { asPuzzleRef, type PuzzleRef } from '@/ui/puzzleRef';
import { SAMPLES, type Sample } from './samples';

export const TOOL_ID = 'ink-story';
export const LAYOUTS = ['scroll', 'page', 'chat'] as const;
export const MAX_SOURCE = 300_000;
export const MAX_SPEAKERS = 24;
export const MAX_PICS = 40;
export const MAX_PUZZLES = 12;
export interface Speaker {
  id: string;
  /** 內文裡「名字：台詞」的名字 */
  name: string;
  color: string;
  /** 聊天的樣子排在右邊 */
  right: boolean;
  image: AssetImageRef | null;
}
export interface Pic {
  id: string;
  /** 標籤「# 圖: 名字」的名字 */
  name: string;
  image: AssetImageRef | null;
}
/** 標籤「# 謎題: 名字」的名字 → 玩家解的謎題 */
export interface StoryPuzzle {
  id: string;
  name: string;
  puzzle: PuzzleRef | null;
}
export interface InkDoc {
  title: string;
  author: string;
  source: string;
  look: Look;
  layout: (typeof LAYOUTS)[number];
  /** 上面顯示哪些變數（頓號分開） */
  show: string;
  speakers: Speaker[];
  pics: Pic[];
  puzzles: StoryPuzzle[];
  /** 可以退回上一個選擇 */
  back: boolean;
  /** 字慢慢出現 */
  slow: boolean;
  /** 開場的封面 */
  cover: boolean;
  size: number;
}
let count = 0;
export const freshId = (p: string): string =>
  `${p}${Date.now().toString(36)}${(count++).toString(36)}`;
const BASE: InkDoc = {
  title: '',
  author: '',
  source: '',
  look: 'night',
  layout: 'scroll',
  show: '',
  speakers: [],
  pics: [],
  puzzles: [],
  back: true,
  slow: true,
  cover: true,
  size: 17,
};
export function useSample(d: InkDoc, s: Sample): void {
  Object.assign(d, structuredClone(BASE), structuredClone(s.set), { source: s.source });
}
export const initialDoc = (): InkDoc => {
  const d = structuredClone(BASE);
  useSample(d, SAMPLES[0]!);
  return d;
};
export function normalize(raw: unknown): InkDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  return {
    title: asText(d.title, typeof d.source === 'string' ? '' : b.title, 80),
    author: asText(d.author, '', 60),
    source: asText(d.source, b.source, MAX_SOURCE),
    look: asOneOf<Look>(d.look as Look, LOOKS, b.look),
    layout: asOneOf(d.layout as InkDoc['layout'], LAYOUTS, b.layout),
    show: asText(d.show, typeof d.source === 'string' ? '' : b.show, 200),
    speakers: asArray(d.speakers)
      .slice(0, MAX_SPEAKERS)
      .map((v, i) => {
        const s = asRecord(v);
        return {
          id: asText(s.id, `s${i}`, 40) || `s${i}`,
          name: asText(s.name, '', 30),
          color: asHex(s.color, '#7fc8ff'),
          right: asBool(s.right, false),
          image: asImageRef(s.image),
        };
      }),
    pics: asArray(d.pics)
      .slice(0, MAX_PICS)
      .map((v, i) => {
        const s = asRecord(v);
        return {
          id: asText(s.id, `p${i}`, 40) || `p${i}`,
          name: asText(s.name, '', 30),
          image: asImageRef(s.image),
        };
      }),
    puzzles: asArray(d.puzzles)
      .slice(0, MAX_PUZZLES)
      .map((v, i) => {
        const s = asRecord(v);
        return {
          id: asText(s.id, `z${i}`, 40) || `z${i}`,
          name: asText(s.name, '', 30),
          puzzle: asPuzzleRef(s.puzzle),
        };
      }),
    back: asBool(d.back, b.back),
    slow: asBool(d.slow, b.slow),
    cover: asBool(d.cover, b.cover),
    size: asInt(d.size, b.size, 14, 26),
  };
}
export const tool = createDocTool<InkDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const listOf = (t: string): string[] =>
  t
    .split(/[、,，;；\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
