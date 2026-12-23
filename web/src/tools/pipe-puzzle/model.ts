import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'pipe-puzzle';
export const THEMES = ['water', 'circuit', 'mana'] as const;
export type Theme = (typeof THEMES)[number];
export interface PipeDoc {
  title: string;
  intro: string;
  win: string;
  lose: string;
  theme: Theme;
  cols: number;
  rows: number;
  sinks: number;
  /** 不能轉的佔幾 % */
  fixed: number;
  /** 秒，0＝不限時 */
  time: number;
  /** 流過的地方馬上變色 */
  show: boolean;
  color: string;
  seed: number;
}
export const FLOW: Record<Theme, string> = {
  water: '#35a7e8',
  circuit: '#ffd23e',
  mana: '#c07bff',
};
export const initialDoc = (): PipeDoc => ({
  title: '地下水道的閥門室',
  intro: '牆上的水管全被人轉亂了。水從左邊進來，要讓每個水槽都有水。',
  win: '水聲一路響過牆壁，盡頭的石門慢慢升起。',
  lose: '水壓表的指針頂到了底，管線爆開了。',
  theme: 'water',
  cols: 6,
  rows: 5,
  sinks: 4,
  fixed: 10,
  time: 0,
  show: true,
  color: FLOW.water,
  seed: 1,
});
export function normalize(raw: unknown): PipeDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    theme: asOneOf(d.theme, THEMES, f.theme),
    cols: asInt(d.cols, f.cols, 3, 10),
    rows: asInt(d.rows, f.rows, 3, 10),
    sinks: asInt(d.sinks, f.sinks, 1, 8),
    fixed: asInt(d.fixed, f.fixed, 0, 60),
    time: asInt(d.time, f.time, 0, 1800),
    show: asBool(d.show, f.show),
    color: asHex(d.color, f.color),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<PipeDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
