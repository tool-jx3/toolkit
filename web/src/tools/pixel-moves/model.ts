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
import { FORMS, MOVE_IDS, RAMPS, sample } from './rules';
import type { Item, MoveData, MoveId } from './types';

export const TOOL_ID = 'pixel-moves';
export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export const GROUNDS = ['page', 'clear', 'color'] as const;
export type Ground = (typeof GROUNDS)[number];
/** 一個點畫成幾個像素 */
export const DOTS = ['2', '3', '4', '6'] as const;
export type Dot = (typeof DOTS)[number];
export interface MovesDoc {
  move: MoveId;
  /** 每一招各自記著自己的內容，換招再換回來還在 */
  data: Record<MoveId, MoveData>;
  theme: Theme;
  ground: Ground;
  color: string;
  /** 下面的訊息列 */
  bar: boolean;
  /** 開始前停幾秒、結束後停幾秒 */
  lead: number;
  tail: number;
  dot: Dot;
  /** 玩家的 HTML 有沒有聲音 */
  sound: boolean;
}
export const initialDoc = (): MovesDoc => ({
  move: 'beam',
  data: Object.fromEntries(MOVE_IDS.map((id) => [id, sample(id)])) as Record<MoveId, MoveData>,
  theme: 'light',
  ground: 'page',
  color: '#cfe8ff',
  bar: true,
  lead: 0.8,
  tail: 1.6,
  dot: '3',
  sound: true,
});
function move(raw: unknown, id: MoveId): MoveData {
  const d = asRecord(raw);
  const f = sample(id);
  const form = FORMS[id];
  const max = (key: string) => form.fields.find((x) => x.kind === 'text' && x.key === key);
  const text = (key: 'name' | 'a' | 'b' | 'c') => {
    const field = max(key);
    return field?.kind === 'text' ? asText(d[key], f[key], field.max) : f[key];
  };
  const num = (key: 'from' | 'to' | 'amount') => {
    const field = form.fields.find((x) => x.key === key);
    if (field?.kind === 'flag') return asInt(d[key], f[key], 0, 1);
    return field?.kind === 'num' ? asNumber(d[key], f[key], field.min, field.max) : f[key];
  };
  const list = form.items;
  let items: Item[] = f.items;
  if (list) {
    const got = asArray(d.items)
      .slice(0, list.max)
      .map(asRecord)
      .map((x) => ({
        text: asText(x.text, '', list.textMax),
        note: asText(x.note, '', list.noteMax),
      }));
    if (got.length >= list.min) items = got;
  }
  const says = asArray(d.says);
  return {
    name: text('name'),
    hue: asHex(d.hue, f.hue),
    items,
    pick: asInt(d.pick, f.pick, 0, Math.max(0, items.length - 1)),
    a: text('a'),
    b: text('b'),
    c: text('c'),
    from: num('from'),
    to: num('to'),
    amount: num('amount'),
    says: form.says.map((_, i) => asText(says[i], f.says[i] ?? '', 40)),
    ramp: asOneOf(d.ramp, RAMPS, f.ramp),
  };
}
export function normalize(raw: unknown): MovesDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const data = asRecord(d.data);
  return {
    move: asOneOf(d.move, MOVE_IDS, f.move),
    data: Object.fromEntries(MOVE_IDS.map((id) => [id, move(data[id], id)])) as Record<
      MoveId,
      MoveData
    >,
    theme: asOneOf(d.theme, THEMES, f.theme),
    ground: asOneOf(d.ground, GROUNDS, f.ground),
    color: asHex(d.color, f.color),
    bar: asBool(d.bar, f.bar),
    lead: asNumber(d.lead, f.lead, 0, 5),
    tail: asNumber(d.tail, f.tail, 0, 10),
    dot: asOneOf(d.dot, DOTS, f.dot),
    sound: asBool(d.sound, f.sound),
  };
}
export const tool = createDocTool<MovesDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 現在這一招的內容 */
export const now = (d: MovesDoc): MoveData => d.data[d.move];
