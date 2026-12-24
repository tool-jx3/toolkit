import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { LEVEL_IDS, type LevelId } from './rules';

export const TOOL_ID = 'slide-puzzle';
export const THEMES = ['stone', 'crate', 'car'] as const;
export type Theme = (typeof THEMES)[number];
export const SIZES = ['5', '6'] as const;
export interface SlideDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  theme: Theme;
  size: (typeof SIZES)[number];
  level: LevelId;
  /** 不會動的柱子 */
  stones: number;
  /** 能比最少步數多走幾步；0＝不限 */
  spare: number;
  /** 秒，0＝不限時 */
  time: number;
  /** 關鍵那一塊的顏色 */
  color: string;
  seed: number;
}
export const KEY_COLOR: Record<Theme, string> = {
  stone: '#e0a93a',
  crate: '#d8553f',
  car: '#e23b3b',
};
/** 每種樣子配的開場圖 */
export const OPENING: Record<Theme, OpeningPick> = {
  stone: 'rubble',
  crate: 'hold',
  car: 'garage',
};
export const initialDoc = (): SlideDoc => ({
  title: '崩塌的石廊',
  intro: '石塊把走道塞得死死的。把嵌著琥珀的那一塊從右邊的缺口推出去，後面的門才打得開。',
  win: '最後一塊石頭滑了出去，風從門縫裡吹進來。',
  lose: '頭頂傳來碎裂聲，石塊又全部滑回原位。',
  theme: 'stone',
  opening: OPENING.stone,
  size: '6',
  level: 'normal',
  stones: 0,
  spare: 0,
  time: 0,
  color: KEY_COLOR.stone,
  seed: 1,
});
export function normalize(raw: unknown): SlideDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, OPENING[asOneOf(d.theme, THEMES, f.theme)]),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    theme: asOneOf(d.theme, THEMES, f.theme),
    size: asOneOf(d.size, SIZES, f.size),
    level: asOneOf(d.level, LEVEL_IDS, f.level),
    stones: asInt(d.stones, f.stones, 0, 3),
    spare: asInt(d.spare, f.spare, 0, 99),
    time: asInt(d.time, f.time, 0, 1800),
    color: asHex(d.color, f.color),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<SlideDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
