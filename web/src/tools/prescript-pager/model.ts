import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { GLYPH_SETS, type GlyphSet } from './rules';
import { MOODS, type Mood } from './tables';

export const TOOL_ID = 'prescript-pager';
export const MAX_ORDERS = 40;
export const BODIES = ['black', 'ivory', 'wine', 'brass'] as const;
export type Body = (typeof BODIES)[number];
/** 一則一則照順序，或隨機抽（抽完才會重複） */
export const TURNS = ['order', 'random'] as const;
export type Turn = (typeof TURNS)[number];
export interface Order {
  id: string;
  text: string;
  /** 幾秒內要做完；0 是不限 */
  limit: number;
}
export interface PagerDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  orders: Order[];
  turn: Turn;
  /** 機身上刻的字 */
  mark: string;
  emblem: EmblemId;
  body: Body;
  /** 螢幕的字 */
  color: string;
  glyphs: GlyphSet;
  /** 亂碼變成字要幾秒 */
  reveal: number;
  /** 兩顆按鈕與按下之後的字 */
  done: string;
  fail: string;
  doneText: string;
  failText: string;
  /** 全部做完之後 */
  endText: string;
  tally: boolean;
  sound: boolean;
  /** 抽指令用哪一種 */
  mood: Mood;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newOrder = (text = ''): Order => ({ id: uid(), text, limit: 0 });
export const initialDoc = (): PagerDoc => ({
  title: '口袋裡的呼叫器',
  intro: '它從來沒有響過，直到你踏進這座城市。',
  opening: 'alley',
  orders: [
    { id: 'o1', text: '在鐘敲響之前，把一扇關著的門打開。不可以說明理由。', limit: 0 },
    { id: 'o2', text: '向第三個遇見的人借一枚硬幣。事成之後，敲三下桌子。', limit: 0 },
    { id: 'o3', text: '現在，不要看你的背後。', limit: 20 },
  ],
  turn: 'order',
  mark: '指令必達',
  emblem: 'eye',
  body: 'black',
  color: '#8fe3ff',
  glyphs: 'ruin',
  reveal: 1.8,
  done: '完成',
  fail: '違背',
  doneText: '確認完成。',
  failText: '已記錄違背。',
  endText: '目前沒有新的指令。',
  tally: true,
  sound: true,
  mood: 'errand',
});
export function normalize(raw: unknown): PagerDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const orders = Array.isArray(d.orders)
    ? asArray(d.orders)
        .slice(0, MAX_ORDERS)
        .map((v) => {
          const o = asRecord(v);
          let id = asText(o.id, '', 40);
          if (!id || seen.has(id)) id = uid();
          seen.add(id);
          return { id, text: asText(o.text, '', 120), limit: asInt(o.limit, 0, 0, 3600) };
        })
    : f.orders;
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    orders: orders.length ? orders : f.orders,
    turn: asOneOf(d.turn, TURNS, f.turn),
    mark: asText(d.mark, f.mark, 16),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    body: asOneOf(d.body, BODIES, f.body),
    color: asHex(d.color, f.color),
    glyphs: asOneOf(d.glyphs, GLYPH_SETS, f.glyphs),
    reveal: asNumber(d.reveal, f.reveal, 0.4, 6),
    done: asText(d.done, f.done, 8),
    fail: asText(d.fail, f.fail, 8),
    doneText: asText(d.doneText, f.doneText, 40),
    failText: asText(d.failText, f.failText, 40),
    endText: asText(d.endText, f.endText, 60),
    tally: asBool(d.tally, f.tally),
    sound: asBool(d.sound, f.sound),
    mood: asOneOf(d.mood, MOODS, f.mood),
  };
}
export const tool = createDocTool<PagerDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
