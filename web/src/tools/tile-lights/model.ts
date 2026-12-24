import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { LEVEL_IDS, type LevelId, LINKS, type Link } from './rules';

export const TOOL_ID = 'tile-lights';
export const THEMES = ['rune', 'lamp', 'crystal'] as const;
export type Theme = (typeof THEMES)[number];
export interface LightsDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  theme: Theme;
  cols: number;
  rows: number;
  holes: number;
  link: Link;
  level: LevelId;
  /** 目標：全部亮（true）或全部暗 */
  lit: boolean;
  /** 能比最少多按幾次；0＝不限 */
  spare: number;
  time: number;
  /** 告訴玩家按下去會怎麼變 */
  rule: boolean;
  /** 亮起來的顏色 */
  glow: string;
  seed: number;
}
export const GLOW: Record<Theme, string> = { rune: '#5fd6e6', lamp: '#ffcf5c', crystal: '#c58bff' };
/** 每種樣子配的開場圖 */
export const OPENING: Record<Theme, OpeningPick> = {
  rune: 'runes',
  lamp: 'elevator',
  crystal: 'runes',
};
export const initialDoc = (): LightsDoc => ({
  title: '會發光的石板',
  intro: '地上鋪著刻了符文的石板，踩上去，光就跟著腳步亮起又熄滅。讓整片石板都亮起來。',
  win: '最後一道符文亮起，正前方的石門無聲地滑開。',
  lose: '所有的光同時熄滅，石板又回到一開始的樣子。',
  theme: 'rune',
  opening: OPENING.rune,
  cols: 4,
  rows: 4,
  holes: 0,
  link: 'cross',
  level: 'normal',
  lit: true,
  spare: 0,
  time: 0,
  rule: true,
  glow: GLOW.rune,
  seed: 1,
});
export function normalize(raw: unknown): LightsDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, OPENING[asOneOf(d.theme, THEMES, f.theme)]),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    theme: asOneOf(d.theme, THEMES, f.theme),
    cols: asInt(d.cols, f.cols, 3, 7),
    rows: asInt(d.rows, f.rows, 3, 7),
    holes: asInt(d.holes, f.holes, 0, 6),
    link: asOneOf(d.link, LINKS, f.link),
    level: asOneOf(d.level, LEVEL_IDS, f.level),
    lit: asBool(d.lit, f.lit),
    spare: asInt(d.spare, f.spare, 0, 99),
    time: asInt(d.time, f.time, 0, 1800),
    rule: asBool(d.rule, f.rule),
    glow: asHex(d.glow, f.glow),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<LightsDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
