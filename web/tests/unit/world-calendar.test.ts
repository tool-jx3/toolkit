/** 架空曆法：日期換算、閏年、星期、月相、紀元、事件、讀回壞資料 */

import { describe, expect, it } from 'vitest';
import { contrastRatio } from '@/core/color';
import {
  accentOf,
  monthPicture,
  yearName,
  yearPicture,
  yearText,
} from '@/tools/world-calendar/art';
import {
  clampDate,
  eraYear,
  eventsBetween,
  isLeap,
  monthLength,
  moonPhase,
  nextFull,
  type Rules,
  toDate,
  toNumber,
  weekdayOf,
  yearLength,
} from '@/tools/world-calendar/cal';
import {
  initialDoc,
  newEvent,
  normalize,
  PRESETS,
  type PresetId,
} from '@/tools/world-calendar/model';

const earth: Rules = PRESETS.earth();
const texts = (items: readonly unknown[]): string =>
  JSON.stringify(items)
    .match(/"text":"([^"]*)"/g)
    ?.join('') ?? '';

describe('和地球的日曆比對', () => {
  /* JavaScript 的 Date 用同一套規則（往前推的格里曆）；第 0 天是 0001-01-01（星期一） */
  const base = new Date(0);
  base.setUTCFullYear(1, 0, 1);
  const check = (n: number) => {
    const real = new Date(base.getTime() + n * 86_400_000);
    const d = toDate(earth, n);
    expect([d.year, d.month, d.day]).toEqual([
      real.getUTCFullYear(),
      real.getUTCMonth() + 1,
      real.getUTCDate(),
    ]);
    expect(toNumber(earth, d)).toBe(n);
    expect(weekdayOf(earth, d)).toBe((real.getUTCDay() + 6) % 7);
  };
  it('800 年裡每隔幾天一次，連同 1 年以前', () => {
    for (let n = -200_000; n < 800_000; n += 97) check(n);
  });
  it('世紀年的閏年', () => {
    expect([1900, 2000, 2024, 2023, 0, -4].map((y) => isLeap(earth, y))).toEqual([
      false,
      true,
      true,
      false,
      true,
      true,
    ]);
  });
});

describe('別的曆法', () => {
  it('四種起點：日期換算來回一致，每年的天數加得起來', () => {
    for (const id of Object.keys(PRESETS) as PresetId[]) {
      const r = PRESETS[id]();
      for (let n = -3000; n < 6000; n += 7) expect(toNumber(r, toDate(r, n))).toBe(n);
      for (let y = -5; y < 12; y++)
        expect(
          toNumber(r, { year: y + 1, month: 1, day: 1 }) -
            toNumber(r, { year: y, month: 1, day: 1 }),
        ).toBe(yearLength(r, y));
    }
  });
  it('不算星期的節日：沒有星期，前後兩天的星期相連', () => {
    const r = PRESETS.dale();
    const fest = { year: 3, month: 3, day: 1 };
    expect(weekdayOf(r, fest)).toBeNull();
    const n = toNumber(r, fest);
    for (const y of [3, 4, 9]) {
      const k = toNumber(r, { ...fest, year: y });
      const a = weekdayOf(r, toDate(r, k - 1)) as number;
      expect(weekdayOf(r, toDate(r, k + 1))).toBe((a + 1) % r.weekdays.length);
    }
    expect(n).toBeGreaterThan(0);
  });
  it('閏年規則的倍數不整齊也算得對', () => {
    const r: Rules = { ...earth, leapEvery: 6, leapSkip: 15, leapKeep: 40 };
    for (let y = -90; y < 260; y++)
      expect(
        toNumber(r, { year: y + 1, month: 1, day: 1 }) - toNumber(r, { year: y, month: 1, day: 1 }),
      ).toBe(yearLength(r, y));
  });
  it('平年沒有的月份：換算不會停在那裡，選到時跳到下一天', () => {
    const r: Rules = {
      ...earth,
      months: [
        { id: 'a', name: '甲', days: 10, leap: 0, inWeek: true },
        { id: 'b', name: '閏', days: 0, leap: 1, inWeek: false },
        { id: 'c', name: '乙', days: 10, leap: 0, inWeek: true },
      ],
    };
    expect(toDate(r, 10)).toEqual({ year: 1, month: 3, day: 1 });
    expect(clampDate(r, { year: 1, month: 2, day: 1 })).toEqual({ year: 1, month: 3, day: 1 });
    expect(clampDate(r, { year: 4, month: 2, day: 9 })).toEqual({ year: 4, month: 2, day: 1 });
  });
});

it('月相：從第一次新月開始走完八個，滿月在中間', () => {
  const m = { cycle: 28, first: 3 };
  expect(moonPhase(m, 2)).toBe(0);
  expect(moonPhase(m, 2 + 7)).toBe(2);
  expect(moonPhase(m, 2 + 14)).toBe(4);
  expect(moonPhase(m, 2 + 21)).toBe(6);
  expect(moonPhase(m, 2 + 28)).toBe(0);
  const seen = Array.from({ length: 28 }, (_, i) => moonPhase(m, i + 2));
  for (let i = 1; i < 28; i++) expect([0, 1, -7]).toContain(seen[i]! - seen[i - 1]!);
  const moons = initialDoc().moons;
  const full = nextFull(moons, 1000) as number;
  expect(moons.every((o) => moonPhase(o, full) === 4)).toBe(true);
  for (let n = 1000; n < full; n++) expect(moons.every((o) => moonPhase(o, n) === 4)).toBe(false);
  expect(nextFull([], 1)).toBeNull();
});

it('紀元：第一個紀元之前倒著數', () => {
  const eras = [
    { id: 'b', name: '乙', start: 100 },
    { id: 'a', name: '甲', start: 10 },
  ];
  const say = (y: number) => {
    const e = eraYear(eras, y);
    return `${e.before ? '前' : ''}${e.era?.name}${e.year}`;
  };
  expect([9, 10, 99, 100, 250, 0].map(say)).toEqual([
    '前甲1',
    '甲1',
    '甲90',
    '乙1',
    '乙151',
    '前甲10',
  ]);
  expect(eraYear([], 7)).toEqual({ era: null, year: 7, before: false });
});

it('事件：每年、每月、一次；跨月、跨年；沒有那一天的月份跳過', () => {
  const at = (month: number, day: number, year = 5) => toNumber(earth, { year, month, day });
  const run = (e: Partial<ReturnType<typeof newEvent>>, from: number, to: number) =>
    eventsBetween(earth, [newEvent(e)], from, to).map((h) => [h.n, h.part]);
  expect(run({ repeat: 'year', month: 12, day: 30, span: 4 }, at(1, 1, 6), at(1, 31, 6))).toEqual([
    [at(1, 1, 6), 3],
    [at(1, 2, 6), 4],
  ]);
  expect(run({ repeat: 'month', day: 31 }, at(1, 1), at(4, 30)).map(([n]) => n)).toEqual([
    at(1, 31),
    at(3, 31),
  ]);
  expect(run({ repeat: 'once', year: 5, month: 2, day: 29 }, at(1, 1), at(12, 31))).toEqual([]);
  expect(run({ repeat: 'once', year: 5, month: 7, day: 9 }, at(1, 1, 6), at(12, 31, 6))).toEqual(
    [],
  );
});

describe('圖與文字', () => {
  const d = initialDoc();
  it('月曆：每一天都有格子，主持人的事件關掉就不在圖上', () => {
    const { picture, cells } = monthPicture(d, 512, 1);
    expect(cells).toHaveLength(monthLength(d, 512, 1));
    const last = cells[cells.length - 1]!;
    expect(last.y + last.h).toBeLessThan(picture.height);
    expect(texts(picture.items)).toContain('儀式完成');
    const player = { ...d, showSecret: false };
    expect(texts(monthPicture(player, 512, 1).picture.items)).not.toContain('儀式完成');
    expect(texts(yearPicture(player, 512).items)).not.toContain('儀式完成');
    expect(yearText(player, 512)).not.toContain('儀式完成');
  });
  it('只有一天的節日也畫得出來', () => {
    expect(monthPicture(d, 512, 3).cells).toHaveLength(1);
  });
  it('年曆有每一個月、紀元的寫法', () => {
    const t = texts(yearPicture(d, 512).items);
    for (const m of d.months) expect(t).toContain(m.name);
    expect(yearName(d, 512)).toBe('北境聯盟 26 年');
    expect(
      yearText(d, 512)
        .split('\n')
        .filter((l) => l.includes('市集日')),
    ).toHaveLength(10);
  });
});

it('讀回壞資料：缺的補預設，一定有月份、星期與存在的今天', () => {
  for (const bad of [null, 3, [], { months: [], weekdays: [] }, { months: [{ days: 0 }] }]) {
    const d = normalize(bad);
    expect(yearLength(d, 1)).toBeGreaterThan(0);
    expect(d.weekdays.length).toBeGreaterThan(0);
  }
  const d = normalize({
    ...initialDoc(),
    today: { year: 1, month: 99, day: 99 },
    events: [{ id: 'a', month: 99, day: -1, span: 1e9 }, { id: 'a' }],
    moons: [{ cycle: 0 }],
  });
  expect(d.today.day).toBeLessThanOrEqual(monthLength(d, 1, d.today.month));
  expect(d.events[0]).toMatchObject({ month: 13, day: 1, span: 60 });
  expect(new Set(d.events.map((e) => e.id)).size).toBe(2);
  expect(d.moons[0]!.cycle).toBe(2);
  const good = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(good)))).toEqual(good);
});

it('標題的顏色和紙太接近時會調到看得清楚，夠清楚就不動', () => {
  expect(accentOf({ accent: '#8c2f1f', look: 'parchment' })).toBe('#8c2f1f');
  for (const look of ['parchment', 'plain', 'night'] as const)
    for (const accent of ['#8c2f1f', '#101830', '#fdf6e0', '#ffffff'])
      expect(
        contrastRatio(
          accentOf({ accent, look }),
          { parchment: '#efe2c2', plain: '#ffffff', night: '#141a2e' }[look],
        ),
      ).toBeGreaterThanOrEqual(4);
});
