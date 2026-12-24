import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { MAX_KINDS, MAX_SLOTS, MIN_KINDS, MIN_SLOTS } from './rules';

export const TOOL_ID = 'potion-puzzle';
export const THEMES = ['potion', 'lab', 'bar'] as const;
export type Theme = (typeof THEMES)[number];
export interface PotionDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  theme: Theme;
  /** 材料的名字（最多 8 個，用前面 kinds 個） */
  names: string[];
  kinds: number;
  slots: number;
  repeat: boolean;
  /** 可以調幾次；0＝不限 */
  tries: number;
  /** 玩家的網頁裡放前人留下的紀錄 */
  notes: boolean;
  seed: number;
}
export const NAMES: Record<Theme, string[]> = {
  potion: ['曼德拉根', '月光苔', '烏鴉羽', '硫磺', '蛇蛻', '龍血', '幽靈菇', '銀粉'],
  lab: ['試劑 A', '試劑 B', '試劑 C', '試劑 D', '試劑 E', '試劑 F', '試劑 G', '試劑 H'],
  bar: ['琴酒', '苦艾酒', '檸檬汁', '黑醋栗酒', '薄荷酒', '蘭姆酒', '柑橘酒', '牛奶'],
};
export const TEXT: Record<Theme, Pick<PotionDoc, 'title' | 'intro' | 'win' | 'lose'>> = {
  potion: {
    title: '煉金術師的最後一帖藥',
    intro: '坩堝還是溫的。桌上攤著他失敗的紀錄，每一次都只差一點點。',
    win: '藥水轉成清澈的金色，浮起一絲甜甜的香味。',
    lose: '坩堝裂成兩半，材料全都用完了。',
  },
  lab: {
    title: '解毒劑',
    intro: '冰箱裡的樣品只夠再試幾次。實驗紀錄還留在白板上。',
    win: '試管裡的沉澱慢慢消失。就是這個。',
    lose: '最後一支試管也變成了黑色。',
  },
  bar: {
    title: '老闆的那一杯',
    intro: '「調得出那一杯，我就告訴你她是誰。」老闆把雪克杯推過來。',
    win: '老闆喝了一口，很久沒有說話。',
    lose: '老闆把吧檯擦乾淨，打烊了。',
  },
};
/** 每種樣子配的開場圖 */
export const OPENING: Record<Theme, OpeningPick> = { potion: 'lab', lab: 'ward', bar: 'bar' };
export const initialDoc = (): PotionDoc => ({
  ...TEXT.potion,
  theme: 'potion',
  opening: OPENING.potion,
  names: [...NAMES.potion],
  kinds: 6,
  slots: 4,
  repeat: false,
  tries: 6,
  notes: true,
  seed: 1,
});
export function normalize(raw: unknown): PotionDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const names = asArray(d.names).map((v) => asText(v, '', 10));
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, OPENING[asOneOf(d.theme, THEMES, f.theme)]),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    theme: asOneOf(d.theme, THEMES, f.theme),
    names: Array.from({ length: MAX_KINDS }, (_, i) =>
      Array.isArray(d.names) ? (names[i] ?? '') : f.names[i]!,
    ),
    kinds: asInt(d.kinds, f.kinds, MIN_KINDS, MAX_KINDS),
    slots: asInt(d.slots, f.slots, MIN_SLOTS, MAX_SLOTS),
    repeat: asBool(d.repeat, f.repeat),
    tries: asInt(d.tries, f.tries, 0, 20),
    notes: asBool(d.notes, f.notes),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<PotionDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
