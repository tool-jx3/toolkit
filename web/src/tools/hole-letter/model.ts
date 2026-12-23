import { asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'hole-letter';
export const MODES = ['letter', 'scatter'] as const;
export type Mode = (typeof MODES)[number];
export const PAPERS = ['old', 'white', 'blue'] as const;
export type Paper = (typeof PAPERS)[number];
export const MASKS = ['black', 'wood', 'card'] as const;
export type Mask = (typeof MASKS)[number];
export const SHAPES = ['square', 'round'] as const;
export type HoleShape = (typeof SHAPES)[number];
export interface HoleDoc {
  title: string;
  intro: string;
  win: string;
  secret: string;
  mode: Mode;
  letter: string;
  cols: number;
  /** 直書（由右到左） */
  vertical: boolean;
  paper: Paper;
  mask: Mask;
  shape: HoleShape;
  wear: number;
  /** 玩家的網頁：紙板一開始是顛倒的 */
  turned: boolean;
  seed: number;
}
export const initialDoc = (): HoleDoc => ({
  title: '寄給姐姐的信',
  intro: '一封普通的家書，和一張挖了洞的紙板。紙板的大小，和信紙剛好一樣。',
  win: '洞裡的字連成了一句話。',
  secret: '不要相信父親',
  mode: 'letter',
  letter:
    '姐姐：\n　　山上的雪還不肯停，屋裡倒是暖和。你要的那幾本書，我託郵差帶下山了。\n　　前天在閣樓找到我們小時候的相片，背後的字跡已經看不清楚，不知道你信不信，連那條紅圍巾都還在。\n　　園丁說父親最近常常一個人待在地下室，問他忙些什麼，他只是笑。我想是年紀大了，親人不在身邊，總會寂寞。\n　　等路通了就來看我們吧。\n　　　　　　　　　　　妹妹　筆',
  cols: 20,
  vertical: false,
  paper: 'old',
  mask: 'black',
  shape: 'square',
  wear: 35,
  turned: true,
  seed: 1,
});
export function normalize(raw: unknown): HoleDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    win: asText(d.win, f.win, 300),
    secret: asText(d.secret, f.secret, 60),
    mode: asOneOf(d.mode, MODES, f.mode),
    letter: asText(d.letter, f.letter, 900),
    cols: asInt(d.cols, f.cols, 8, 30),
    vertical: asBool(d.vertical, f.vertical),
    paper: asOneOf(d.paper, PAPERS, f.paper),
    mask: asOneOf(d.mask, MASKS, f.mask),
    shape: asOneOf(d.shape, SHAPES, f.shape),
    wear: asInt(d.wear, f.wear, 0, 100),
    turned: asBool(d.turned, f.turned),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<HoleDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
