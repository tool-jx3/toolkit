/** 「帶入一團」（core/sessions/book）：兩邊的團整理成一樣的、合併、排序、時間的寫法，與五個工具各填哪些欄位。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dayText,
  hoursOf,
  mergeSessions,
  readSessions,
  type Session,
  sortSessions,
  whenText,
} from '@/core/sessions/book';
import { fillFrom as clock, initialDoc as clockDoc } from '@/tools/countdown-clock/model';
import { fillFrom as recruit, initialDoc as recruitDoc } from '@/tools/recruit-post/model';
import { fillFrom as poster, initialDoc as posterDoc } from '@/tools/session-poster/model';
import { emptyPack, fillFrom as pack } from '@/tools/stream-pack/model';

const save = (tool: string, data: unknown) =>
  localStorage.setItem(`trpg-toolkit:${tool}`, JSON.stringify({ state: { data }, version: 1 }));
const one = (more: Partial<Session> = {}): Session => ({
  id: 'x',
  title: '霧港的燈塔',
  system: 'CoC 7版',
  gm: '阿霧',
  players: [
    { pl: '小夜', pc: '林霧' },
    { pl: '阿日', pc: '' },
  ],
  dates: ['2026-01-10'],
  startTime: '19:30',
  endTime: '23:00',
  hours: '',
  format: '語音',
  status: '預定',
  memo: '',
  from: ['session-calendar'],
  ...more,
});
beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  });
});

describe('讀兩邊的團', () => {
  it('沒有資料、壞掉的資料是空的', () => {
    expect(readSessions()).toEqual([]);
    localStorage.setItem('trpg-toolkit:session-log', '{壞');
    save('session-calendar', { entries: 'x' });
    expect(readSessions()).toEqual([]);
  });
  it('範例、預定（不是團）不列；同一團合在一起，沒跑的在前面', () => {
    save('session-log', {
      rows: [
        { id: 's', sample: true, scenario: '範例', dates: ['2026-01-01'] },
        {
          id: 'a',
          scenario: '舊團',
          system: 'シノビガミ',
          gm: 'K',
          dates: ['2025-12-01'],
          time: '5',
        },
        {
          id: 'b',
          scenario: '霧港的燈塔',
          dates: ['2026-01-10'],
          time: '3.5',
          note: '好玩',
          players: 'A、B',
        },
      ],
    });
    save('session-calendar', {
      entries: [
        { id: 'p', kind: 'plan', title: '看醫生', start: '2026-01-02', end: '2026-01-02' },
        {
          id: 'c',
          kind: 'session',
          title: '霧港的燈塔',
          start: '2026-01-10',
          end: '2026-01-11',
          startTime: '19:30',
          players: [{ pl: '小夜', pc: '林霧' }],
          status: 'scheduled',
        },
      ],
    });
    const got = readSessions(new Date(2026, 0, 5));
    expect(got.map((s) => s.title)).toEqual(['霧港的燈塔', '舊團']);
    expect(got[0]).toMatchObject({
      dates: ['2026-01-10', '2026-01-11'],
      startTime: '19:30',
      hours: '3.5',
      memo: '好玩',
      players: [{ pl: '小夜', pc: '林霧' }],
      from: ['session-calendar', 'session-log'],
    });
    expect(got[1]!.system).toBe('忍神');
  });
  it('同名但日期不同、同一邊的兩筆不合併', () => {
    expect(
      mergeSessions([one(), one({ from: ['session-log'], dates: ['2026-02-01'] })]),
    ).toHaveLength(2);
    expect(mergeSessions([one(), one()])).toHaveLength(2);
  });
  it('排序：近的先、跑過的新的先、沒有日期的最後', () => {
    const all = ['', '2025-01-01', '2026-03-01', '2025-06-01', '2026-02-01'].map((d) =>
      one({ dates: d ? [d] : [] }),
    );
    expect(sortSessions(all, '2026-01-01').map((s) => s.dates[0] ?? '')).toEqual([
      '2026-02-01',
      '2026-03-01',
      '2025-06-01',
      '2025-01-01',
      '',
    ]);
  });
});
describe('時間的寫法', () => {
  it('星期、不是今年的帶年份、好幾天寫頭尾', () => {
    expect(dayText('2026-01-10', 2026)).toBe('1/10（六）');
    expect(dayText('2026-01-10', 2025)).toBe('2026/1/10（六）');
    expect(whenText(one(), 2026)).toBe('1/10（六）19:30～23:00');
    expect(whenText(one({ dates: ['2026-01-10', '2026-01-17'], endTime: '' }), 2026)).toBe(
      '1/10（六）～1/17（六） 19:30',
    );
    expect(whenText(one({ dates: [] }))).toBe('');
  });
  it('幾小時：記的優先，跨過半夜也算得對', () => {
    expect(hoursOf(one())).toBe(3.5);
    expect(hoursOf(one({ hours: '6' }))).toBe(6);
    expect(hoursOf(one({ startTime: '22:00', endTime: '02:00' }))).toBe(4);
    expect(hoursOf(one({ endTime: '' }))).toBe(0);
  });
});
describe('各工具填的欄位', () => {
  it('招團貼：知道的才換', () => {
    const d = recruitDoc();
    const { seats } = d.values;
    recruit(d, one());
    expect(d.title).toBe('霧港的燈塔');
    expect(d.gm).toBe('主持人：阿霧');
    expect(d.values.date).toMatch(/1\/10（六）19:30 開始$/);
    expect(d.values.length).toBe('約 3.5 小時');
    expect(d.values.seats).toBe(seats);
  });
  it('跑團海報：資訊最多五行', () => {
    const d = posterDoc();
    poster(d, one());
    expect(d.info.split('\n')).toEqual([
      expect.stringMatching(/1\/10（六）19:30～23:00$/),
      '規則：CoC 7版',
      '玩家：小夜、阿日',
      '語音・約 3.5 小時',
    ]);
    expect(d.credit).toBe('主持：阿霧');
  });
  it('直播場景：主持人是 KP，同名的人的頭像留著', () => {
    const d = emptyPack();
    const face = { id: 'f', name: 'a.png' } as never;
    d.cast = [{ id: '1', role: 'PL', name: '小夜', pc: '', face }];
    pack(d, one());
    expect(d.cast.map((c) => [c.role, c.name, c.pc])).toEqual([
      ['KP', '阿霧', ''],
      ['PL', '小夜', '林霧'],
      ['PL', '阿日', ''],
    ]);
    expect(d.cast[1]!.face).toEqual(face);
  });
  it('倒數時鐘：下一次開團的時刻', () => {
    const d = clockDoc();
    clock(d, one({ dates: ['2026-01-03', '2026-01-10'] }), new Date(2026, 0, 5));
    expect(d.at).toBe('2026-01-10T19:30');
    expect(d.big).toBe('霧港的燈塔');
  });
});
