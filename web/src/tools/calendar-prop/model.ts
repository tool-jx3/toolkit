import { daysIn, ERAS, type Era, MAX_YEAR, MIN_YEAR } from '@/core/civilDate';
import { withPolish } from '@/core/polish';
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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'calendar-prop';
export const MODES = ['month', 'day'] as const;
export type Mode = (typeof MODES)[number];
export const LOOKS = ['plain', 'shop', 'dark'] as const;
export type Look = (typeof LOOKS)[number];
export const MARKS = ['ring', 'cross', 'star', 'line'] as const;
export type Mark = (typeof MARKS)[number];
export const TOPS = ['photo', 'emblem', 'none'] as const;
export type Top = (typeof TOPS)[number];
export interface DayMark {
  day: number;
  kind: Mark | null;
  note: string;
}
export interface CalendarDoc {
  mode: Mode;
  look: Look;
  year: number;
  month: number;
  day: number;
  era: Era;
  lunar: boolean;
  /** 一週從星期一開始 */
  monday: boolean;
  /** 店家或標題 */
  shop: string;
  /** 最下面的字 */
  memo: string;
  marks: DayMark[];
  /** 劃掉到幾號（0 是沒有） */
  crossed: number;
  top: Top;
  emblem: EmblemId;
  /** 日曆紙：宜、忌 */
  good: string;
  bad: string;
  accent: string;
  /** 筆的顏色 */
  pen: string;
  wear: number;
  seed: number;
}
export const initialDoc = (): CalendarDoc => ({
  mode: 'month',
  look: 'shop',
  year: 1969,
  month: 10,
  day: 9,
  era: 'roc',
  lunar: true,
  monday: false,
  shop: '北谷雜貨店 敬贈',
  memo: '電話 北谷 13 號　米、鹽、蠟燭、棺木',
  marks: [
    { day: 3, kind: 'line', note: '她來了' },
    { day: 9, kind: 'ring', note: '不要開門' },
    { day: 10, kind: 'cross', note: '' },
    { day: 26, kind: 'star', note: '滿月' },
  ],
  crossed: 7,
  top: 'photo',
  emblem: 'crescent',
  good: '祭祀、封門、點燈',
  bad: '出遠門、照鏡子、應聲',
  accent: '#c0281f',
  pen: '#b3261c',
  wear: 34,
  seed: 1,
});
export function normalize(raw: unknown): CalendarDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const year = asInt(d.year, f.year, MIN_YEAR, MAX_YEAR);
  const month = asInt(d.month, f.month, 1, 12);
  const seen = new Set<number>();
  return {
    mode: asOneOf(d.mode, MODES, f.mode),
    look: asOneOf(d.look, LOOKS, f.look),
    year,
    month,
    day: asInt(d.day, 1, 1, daysIn(year, month)),
    era: asOneOf(d.era, ERAS, f.era),
    lunar: asBool(d.lunar, f.lunar),
    monday: asBool(d.monday, f.monday),
    shop: asText(d.shop, f.shop, 30),
    memo: asText(d.memo, f.memo, 60),
    marks: Array.isArray(d.marks)
      ? asArray(d.marks).flatMap((v) => {
          const m = asRecord(v);
          const day = asInt(m.day, 0, 0, 31);
          if (!day || seen.has(day)) return [];
          seen.add(day);
          return [
            {
              day,
              kind: m.kind === null ? null : asOneOf(m.kind, MARKS, 'ring'),
              note: asText(m.note, '', 12),
            },
          ];
        })
      : f.marks,
    crossed: asInt(d.crossed, f.crossed, 0, 31),
    top: asOneOf(d.top, TOPS, f.top),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    good: asText(d.good, f.good, 40),
    bad: asText(d.bad, f.bad, 40),
    accent: asHex(d.accent, f.accent),
    pen: asHex(d.pen, f.pen),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<CalendarDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
