import { asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { KEYS, type Key } from './rules';
import type { Voice } from './tone';

export const TOOL_ID = 'melody-puzzle';
export const VOICES = ['piano', 'box', 'organ', 'bell'] as const satisfies readonly Voice[];
export const SCORES = ['staff', 'number', 'symbol'] as const;
export type Score = (typeof SCORES)[number];
export const SYMBOL_SETS = ['sky', 'beast', 'object'] as const;
export type SymbolSet = (typeof SYMBOL_SETS)[number];
export const PAPERS = ['plain', 'old', 'dark'] as const;
export type Paper = (typeof PAPERS)[number];
export const KEY_MARKS = ['none', 'letter', 'number', 'symbol'] as const;
export type KeyMark = (typeof KEY_MARKS)[number];
export const LISTENS = ['no', 'once', 'free'] as const;
export type Listen = (typeof LISTENS)[number];
export interface MelodyDoc {
  title: string;
  /** 譜上面的字（作曲者、速度…） */
  note: string;
  score: string;
  key: Key;
  bpm: number;
  voice: Voice;
  paper: Paper;
  symbols: SymbolSet;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  /** 玩家的網頁上放哪一種譜；none 是不放 */
  clue: Score | 'none';
  marks: KeyMark;
  listen: Listen;
  /** 顯示要彈幾個音 */
  count: boolean;
}
export const initialDoc = (): MelodyDoc => ({
  title: '音樂盒的搖籃曲',
  note: '給睡不著的孩子',
  score: '3 5 6 5 | 3 2 1 - | 2 3 5, 1 | 2 - - 0',
  key: 'C',
  bpm: 84,
  voice: 'box',
  paper: 'old',
  symbols: 'sky',
  intro: '壞掉的音樂盒旁邊有一架小鋼琴，琴蓋內側貼著半張譜。',
  opening: 'piano',
  win: '最後一個音落下，音樂盒的底板彈開，裡面有一把生鏽的鑰匙。',
  clue: 'staff',
  marks: 'letter',
  listen: 'no',
  count: true,
});
export function normalize(raw: unknown): MelodyDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    note: asText(d.note, f.note, 60),
    score: asText(d.score, f.score, 600),
    key: asOneOf(d.key, KEYS, f.key),
    bpm: asInt(d.bpm, f.bpm, 40, 200),
    voice: asOneOf(d.voice, VOICES, f.voice),
    paper: asOneOf(d.paper, PAPERS, f.paper),
    symbols: asOneOf(d.symbols, SYMBOL_SETS, f.symbols),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    win: asText(d.win, f.win, 600),
    clue: asOneOf(d.clue, ['none', ...SCORES] as const, f.clue),
    marks: asOneOf(d.marks, KEY_MARKS, f.marks),
    listen: asOneOf(d.listen, LISTENS, f.listen),
    count: asBool(d.count, f.count),
  };
}
export const tool = createDocTool<MelodyDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
