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
import { parseWeighted, type Weighted } from '@/core/weighted';

export const TOOL_ID = 'spin-wheel';
export const THEMES = ['carnival', 'occult', 'plain'] as const;
export type Theme = (typeof THEMES)[number];
export const PALETTE: Record<Theme, readonly string[]> = {
  carnival: ['#d9473f', '#f2c14e', '#2f8f83', '#f4ead2', '#335c9e', '#ef8a3c'],
  occult: ['#2a1f3d', '#4b2a4f', '#1f2f3f', '#5a2230', '#33294d', '#24403c'],
  plain: ['#8fb8de', '#f3c98b', '#a8d5a2', '#eaa6a6', '#c6b3e0', '#f0e29a'],
};
export const MAX_ENTRIES = 40;
export interface WheelDoc {
  title: string;
  /** 一行一個，後面可以寫「*3」 */
  list: string;
  /** 抽中之後從輪盤上拿掉 */
  remove: boolean;
  /** 已經拿掉的（文字） */
  gone: string[];
  history: string[];
  theme: Theme;
  accent: string;
  /** 每一格一樣大（權重只影響機率，不讓人看出來） */
  even: boolean;
  /** 轉幾秒 */
  seconds: number;
  /** GIF 停在哪一個 */
  land: number;
}
export const initialDoc = (): WheelDoc => ({
  title: '命運替你選',
  list: [
    '平安無事 *3',
    '丟失一件道具',
    '有人在背後叫你',
    '獲得一條線索 *2',
    'SAN 值檢定',
    '燈全部熄了',
    '遇見熟人',
    '主持人微笑',
  ].join('\n'),
  remove: false,
  gone: [],
  history: [],
  theme: 'carnival',
  accent: '#c79a3b',
  even: false,
  seconds: 5,
  land: 3,
});
export function normalize(raw: unknown): WheelDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const words = (v: unknown, max: number) =>
    asArray(v)
      .slice(0, max)
      .map((x) => asText(x, '', 80))
      .filter(Boolean);
  return {
    title: asText(d.title, f.title, 40),
    list: asText(d.list, f.list, 4000),
    remove: asBool(d.remove, false),
    gone: words(d.gone, MAX_ENTRIES),
    history: words(d.history, 100),
    theme: asOneOf(d.theme, THEMES, f.theme),
    accent: asHex(d.accent, f.accent),
    even: asBool(d.even, false),
    seconds: asInt(d.seconds, f.seconds, 2, 12),
    land: asInt(d.land, f.land, 0, MAX_ENTRIES - 1),
  };
}
export const tool = createDocTool<WheelDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const allEntries = (d: Pick<WheelDoc, 'list'>): Weighted[] =>
  parseWeighted(d.list, MAX_ENTRIES).map((w) => ({ ...w, text: w.text.slice(0, 80) }));
/** 現在輪盤上的（拿掉已經抽中的；同樣的字寫兩次，抽中一次只少一個） */
export function onWheel(d: Pick<WheelDoc, 'list' | 'gone'>): Weighted[] {
  const gone = [...d.gone];
  return allEntries(d).filter((w) => {
    const i = gone.indexOf(w.text);
    if (i < 0) return true;
    gone.splice(i, 1);
    return false;
  });
}

export interface Slice {
  /** 從正上方順時針，度 */
  from: number;
  to: number;
}
export function slices(list: readonly Weighted[], even: boolean): Slice[] {
  const size = (w: Weighted) => (even ? 1 : Math.max(0, w.weight));
  const total = list.reduce((a, w) => a + size(w), 0) || 1;
  let at = 0;
  return list.map((w) => {
    const from = at;
    at += (size(w) / total) * 360;
    return { from, to: at };
  });
}
/** 指針（正上方）現在指著第幾格 */
export function under(list: readonly Slice[], turn: number): number {
  const a = ((-turn % 360) + 360) % 360;
  return Math.max(
    0,
    list.findIndex((s) => a >= s.from && a < s.to),
  );
}
/** 要停在第 i 格，最後轉到幾度（從 start 開始往前轉至少 rounds 圈；inside 0～1：停在格子裡的哪裡） */
export function landing(
  list: readonly Slice[],
  i: number,
  start: number,
  rounds: number,
  inside: number,
): number {
  const s = list[i]!;
  const target = s.from + (s.to - s.from) * (0.12 + inside * 0.76);
  const base = start + rounds * 360;
  return base + ((((-target - base) % 360) + 360) % 360);
}
export const ease = (p: number): number => 1 - (1 - Math.min(1, Math.max(0, p))) ** 4;
