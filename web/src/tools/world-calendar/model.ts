import type { FontValue } from '@/core/fonts';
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
import {
  clampDate,
  type EraDef,
  type EventDef,
  type MonthDef,
  type MoonDef,
  type Rules,
  YEAR_MAX,
  YEAR_MIN,
  type YMD,
} from './cal';

export const TOOL_ID = 'world-calendar';
export const LOOKS = ['parchment', 'plain', 'night'] as const;
export const LIMITS = {
  months: 24,
  days: [0, 100],
  leap: [0, 30],
  weekdays: 14,
  moons: 4,
  cycle: [2, 1000],
  eras: 8,
  events: 120,
  span: [1, 60],
  leapEvery: [0, 1000],
} as const;

export interface CalDoc extends Rules {
  title: string;
  months: MonthDef[];
  weekdays: string[];
  moons: MoonDef[];
  eras: EraDef[];
  events: EventDef[];
  today: YMD;
  look: (typeof LOOKS)[number];
  accent: string;
  font: FontValue;
  showMoons: boolean;
  /** 圖上標出今天 */
  showToday: boolean;
  /** 圖上畫出只給主持人看的事件 */
  showSecret: boolean;
}

let made = 0;
const id = (p: string) => `${p}${Date.now().toString(36)}${(made++).toString(36)}`;
export const newMonth = (p: Partial<MonthDef> = {}): MonthDef => ({
  id: id('m'),
  name: '新月份',
  days: 30,
  leap: 0,
  inWeek: true,
  ...p,
});
export const newMoon = (p: Partial<MoonDef> = {}): MoonDef => ({
  id: id('o'),
  name: '新月亮',
  cycle: 28,
  first: 1,
  color: '#e9e4d0',
  ...p,
});
export const newEra = (p: Partial<EraDef> = {}): EraDef => ({
  id: id('e'),
  name: '新紀元',
  start: 1,
  ...p,
});
export const newEvent = (p: Partial<EventDef> = {}): EventDef => ({
  id: id('v'),
  name: '新事件',
  repeat: 'year',
  year: 1,
  month: 1,
  day: 1,
  span: 1,
  color: '#b3432e',
  note: '',
  secret: false,
  ...p,
});

const months = (list: readonly (readonly [string, number, number?, boolean?])[]): MonthDef[] =>
  list.map(([name, days, leap = 0, outside = false], i) => ({
    id: `m${i + 1}`,
    name,
    days,
    leap,
    inWeek: !outside,
  }));

export type PresetId = 'dale' | 'earth' | 'fixed' | 'lunar';
type Preset = Pick<
  CalDoc,
  | 'months'
  | 'weekdays'
  | 'firstWeekday'
  | 'weekPerMonth'
  | 'leapEvery'
  | 'leapSkip'
  | 'leapKeep'
  | 'moons'
>;
/** 四種起點（自己編的名字，結構是常見的幾種） */
export const PRESETS: Record<PresetId, () => Preset> = {
  dale: () => ({
    months: months([
      ['霜月', 30],
      ['融雪月', 30],
      ['播種祭', 1, 0, true],
      ['新芽月', 30],
      ['花月', 30],
      ['長日月', 30],
      ['仲夏夜', 1, 1, true],
      ['麥浪月', 30],
      ['豐收月', 30],
      ['落葉月', 30],
      ['亡者之夜', 1, 0, true],
      ['霧月', 30],
      ['長夜月', 30],
    ]),
    weekdays: ['日曜', '火曜', '水曜', '風曜', '土曜', '星曜'],
    firstWeekday: 0,
    weekPerMonth: false,
    leapEvery: 4,
    leapSkip: 0,
    leapKeep: 0,
    moons: [
      { id: 'o1', name: '白月', cycle: 30, first: 1, color: '#ece7d6' },
      { id: 'o2', name: '紅月', cycle: 47.5, first: 12, color: '#d9694f' },
    ],
  }),
  earth: () => ({
    months: months([
      ['一月', 31],
      ['二月', 28, 1],
      ['三月', 31],
      ['四月', 30],
      ['五月', 31],
      ['六月', 30],
      ['七月', 31],
      ['八月', 31],
      ['九月', 30],
      ['十月', 31],
      ['十一月', 30],
      ['十二月', 31],
    ]),
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    firstWeekday: 0,
    weekPerMonth: false,
    leapEvery: 4,
    leapSkip: 100,
    leapKeep: 400,
    moons: [{ id: 'o1', name: '月亮', cycle: 29.530588, first: 12, color: '#ece7d6' }],
  }),
  fixed: () => ({
    months: months([
      ...['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸', '子', '丑', '寅'].map(
        (n) => [`${n}月`, 28] as const,
      ),
      ['歲除', 1, 1, true],
    ]),
    weekdays: ['第一日', '第二日', '第三日', '第四日', '第五日', '第六日', '休日'],
    firstWeekday: 0,
    weekPerMonth: true,
    leapEvery: 4,
    leapSkip: 0,
    leapKeep: 0,
    moons: [{ id: 'o1', name: '月', cycle: 28, first: 1, color: '#ece7d6' }],
  }),
  lunar: () => ({
    months: months(
      ['新火', '細雨', '青草', '螢火', '烈日', '蟬聲', '稻穗', '白露', '紅葉', '初雪'].map(
        (n) => [`${n}之月`, 36] as const,
      ),
    ),
    weekdays: ['王', '劍', '杯', '書', '輪', '鐘', '燈', '門', '眠'],
    firstWeekday: 0,
    weekPerMonth: true,
    leapEvery: 0,
    leapSkip: 0,
    leapKeep: 0,
    moons: [
      { id: 'o1', name: '大月', cycle: 36, first: 1, color: '#ece7d6' },
      { id: 'o2', name: '小月', cycle: 9, first: 5, color: '#8fb6d9' },
    ],
  }),
};

const serif: FontValue = { source: 'google', family: 'Noto Serif TC', weight: 600 };

export const initialDoc = (): CalDoc => ({
  title: '北境曆',
  ...PRESETS.dale(),
  eras: [
    { id: 'e1', name: '古王國', start: 1 },
    { id: 'e2', name: '北境聯盟', start: 487 },
  ],
  events: [
    { ...newEvent({ name: '點燈節', month: 1, day: 6, span: 3, color: '#c98a1b' }), id: 'v1' },
    {
      ...newEvent({ name: '市集日', repeat: 'month', month: 1, day: 15, color: '#3f7d58' }),
      id: 'v2',
    },
    {
      ...newEvent({
        name: '商隊失蹤',
        repeat: 'once',
        year: 512,
        month: 1,
        day: 19,
        color: '#b3432e',
      }),
      id: 'v3',
    },
    {
      ...newEvent({
        name: '儀式完成',
        repeat: 'once',
        year: 512,
        month: 1,
        day: 27,
        color: '#6c3a80',
        note: '沒有人阻止的話，封印在這天打開。',
        secret: true,
      }),
      id: 'v4',
    },
  ],
  today: { year: 512, month: 1, day: 12 },
  look: 'parchment',
  accent: '#8a2f24',
  font: serif,
  showMoons: true,
  showToday: true,
  showSecret: true,
});

export function normalize(raw: unknown): CalDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const list = <T extends { id: string }>(
    v: unknown,
    fb: T[],
    max: number,
    one: (r: Record<string, unknown>) => T,
  ): T[] => {
    if (!Array.isArray(v)) return fb;
    const seen = new Set<string>();
    return asArray(v)
      .slice(0, max)
      .map((x) => {
        const r = asRecord(x);
        const item = one(r);
        const own = asText(r.id, '', 40);
        if (own && !seen.has(own)) item.id = own;
        seen.add(item.id);
        return item;
      });
  };
  const ms = list(d.months, f.months, LIMITS.months, (r) => {
    const n = newMonth();
    return {
      ...n,
      name: asText(r.name, '', 30),
      days: asInt(r.days, 30, ...LIMITS.days),
      leap: asInt(r.leap, 0, ...LIMITS.leap),
      inWeek: r.inWeek !== false,
    };
  });
  /* 一年至少要有一天 */
  if (!ms.length || ms.every((m) => m.days < 1)) ms.splice(0, ms.length, ...f.months);
  const weekdays = (Array.isArray(d.weekdays) ? asArray(d.weekdays) : f.weekdays)
    .slice(0, LIMITS.weekdays)
    .map((x) => asText(x, '', 12))
    .filter((x) => x.trim());
  if (!weekdays.length) weekdays.push(...f.weekdays);
  const font = asRecord(d.font);
  const rules: Rules = {
    months: ms,
    weekdays,
    firstWeekday: asInt(d.firstWeekday, 0, 0, weekdays.length - 1),
    weekPerMonth: asBool(d.weekPerMonth, f.weekPerMonth),
    leapEvery: asInt(d.leapEvery, f.leapEvery, ...LIMITS.leapEvery),
    leapSkip: asInt(d.leapSkip, 0, ...LIMITS.leapEvery),
    leapKeep: asInt(d.leapKeep, 0, ...LIMITS.leapEvery),
  };
  const today = asRecord(d.today);
  const year = (v: unknown, fb: number) => asInt(v, fb, YEAR_MIN, YEAR_MAX);
  return {
    ...rules,
    months: ms,
    weekdays,
    title: asText(d.title, f.title, 40),
    moons: list(d.moons, f.moons, LIMITS.moons, (r) => ({
      ...newMoon(),
      name: asText(r.name, '', 20),
      cycle: asNumber(r.cycle, 28, ...LIMITS.cycle),
      first: asInt(r.first, 1, 1, 1000),
      color: asHex(r.color, '#ece7d6'),
    })),
    eras: list(d.eras, f.eras, LIMITS.eras, (r) => ({
      ...newEra(),
      name: asText(r.name, '', 20),
      start: year(r.start, 1),
    })),
    events: list(d.events, f.events, LIMITS.events, (r) => ({
      ...newEvent(),
      name: asText(r.name, '', 40),
      repeat: asOneOf(r.repeat, ['once', 'year', 'month'] as const, 'year'),
      year: year(r.year, 1),
      month: asInt(r.month, 1, 1, ms.length),
      day: asInt(r.day, 1, 1, 130),
      span: asInt(r.span, 1, ...LIMITS.span),
      color: asHex(r.color, '#b3432e'),
      note: asText(r.note, '', 500),
      secret: asBool(r.secret, false),
    })),
    today: clampDate(rules, {
      year: year(today.year, f.today.year),
      month: asInt(today.month, 1, 1, ms.length),
      day: asInt(today.day, 1, 1, 130),
    }),
    look: asOneOf(d.look, LOOKS, f.look),
    accent: asHex(d.accent, f.accent),
    font: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, serif.source),
      family: asText(font.family, serif.family, 200) || serif.family,
      weight: asInt(font.weight, serif.weight, 100, 900),
    },
    showMoons: asBool(d.showMoons, true),
    showToday: asBool(d.showToday, true),
    showSecret: asBool(d.showSecret, true),
  };
}

export const tool = createDocTool<CalDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
