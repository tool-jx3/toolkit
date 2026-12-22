/** 曆法的計算：日期與「第幾天」互換、閏年、星期、月相、紀元、事件。純計算；第 0 天是 1 年 1 月 1 日 */

export interface MonthDef {
  id: string;
  name: string;
  days: number;
  /** 閏年多幾天 */
  leap: number;
  /** 算在星期裡；關掉＝插在月份之間的節日，不佔星期 */
  inWeek: boolean;
}
export interface MoonDef {
  id: string;
  name: string;
  /** 幾天一輪（可以有小數） */
  cycle: number;
  /** 第一次新月是第幾天（1＝第一天） */
  first: number;
  color: string;
}
export interface EraDef {
  id: string;
  name: string;
  /** 從哪一年開始（內部的年份） */
  start: number;
}
export interface EventDef {
  id: string;
  name: string;
  repeat: 'once' | 'year' | 'month';
  year: number;
  month: number;
  day: number;
  /** 連續幾天 */
  span: number;
  color: string;
  note: string;
  /** 只給主持人看 */
  secret: boolean;
}
export interface Rules {
  months: readonly MonthDef[];
  weekdays: readonly string[];
  /** 第 0 天是星期的第幾個 */
  firstWeekday: number;
  /** 每個月都從一週的第一天開始 */
  weekPerMonth: boolean;
  /** 每幾年一閏；0＝沒有 */
  leapEvery: number;
  /** 但是每幾年不閏；0＝沒有 */
  leapSkip: number;
  /** 不過每幾年還是閏；0＝沒有 */
  leapKeep: number;
}
export interface YMD {
  year: number;
  month: number;
  day: number;
}

export const YEAR_MIN = -9999;
export const YEAR_MAX = 99999;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

export function isLeap(r: Rules, year: number): boolean {
  const hit = (n: number) => n > 0 && mod(year, n) === 0;
  return (hit(r.leapEvery) && !hit(r.leapSkip)) || hit(r.leapKeep);
}

/** 1 年到 year 年有幾個閏年（year 可以是負的，這時是負數） */
function leapsThrough(r: Rules, year: number): number {
  const n = (...of: number[]) => (of.some((x) => x <= 0) ? 0 : Math.floor(year / of.reduce(lcm)));
  const { leapEvery: a, leapSkip: b, leapKeep: c } = r;
  return n(a) - n(a, b) + n(c) - n(a, c) + n(a, b, c);
}

const total = (r: Rules, pick: (m: MonthDef) => number) =>
  r.months.reduce((s, m) => s + pick(m), 0);
export const monthLength = (r: Rules, year: number, month: number): number => {
  const m = r.months[month - 1];
  return m ? m.days + (isLeap(r, year) ? m.leap : 0) : 0;
};
export const yearLength = (r: Rules, year: number): number =>
  total(r, (m) => m.days) + (isLeap(r, year) ? total(r, (m) => m.leap) : 0);

const daysBefore = (r: Rules, year: number): number =>
  (year - 1) * total(r, (m) => m.days) + leapsThrough(r, year - 1) * total(r, (m) => m.leap);

/** 日期變成第幾天 */
export function toNumber(r: Rules, { year, month, day }: YMD): number {
  let n = daysBefore(r, year) + day - 1;
  for (let i = 1; i < month; i++) n += monthLength(r, year, i);
  return n;
}

/** 第幾天變成日期 */
export function toDate(r: Rules, n: number): YMD {
  const mean = Math.max(
    1,
    total(r, (m) => m.days),
  );
  let year = Math.floor(n / mean) + 1;
  while (daysBefore(r, year) > n) year--;
  while (daysBefore(r, year + 1) <= n) year++;
  let rest = n - daysBefore(r, year);
  let month = 1;
  while (month < r.months.length && rest >= monthLength(r, year, month)) {
    rest -= monthLength(r, year, month);
    month++;
  }
  return { year, month, day: rest + 1 };
}

/** 把不存在的日期拉回最近的（換月份、改天數之後） */
export function clampDate(r: Rules, d: YMD): YMD {
  const year = Math.min(YEAR_MAX, Math.max(YEAR_MIN, d.year));
  const month = Math.min(r.months.length, Math.max(1, d.month));
  const long = monthLength(r, year, month);
  /* 閏年才有的月份：平年沒有這個月，退到下一個有天數的月份 */
  if (long < 1) return toDate(r, toNumber(r, { year, month, day: 1 }));
  return { year, month, day: Math.min(long, Math.max(1, d.day)) };
}

/** 星期的第幾個；不算星期的日子是 null */
export function weekdayOf(r: Rules, d: YMD): number | null {
  const w = r.weekdays.length;
  const m = r.months[d.month - 1];
  if (!w || !m?.inWeek) return null;
  if (r.weekPerMonth) return (d.day - 1) % w;
  let outside =
    (d.year - 1) * total(r, (x) => (x.inWeek ? 0 : x.days)) +
    leapsThrough(r, d.year - 1) * total(r, (x) => (x.inWeek ? 0 : x.leap));
  for (let i = 1; i < d.month; i++)
    if (!r.months[i - 1]?.inWeek) outside += monthLength(r, d.year, i);
  return mod(r.firstWeekday + toNumber(r, d) - outside, w);
}

/** 月相的進度：0 新月、0.25 上弦、0.5 滿月、0.75 下弦 */
export const moonAge = (m: Pick<MoonDef, 'cycle' | 'first'>, n: number): number =>
  mod(n - (m.first - 1), m.cycle) / m.cycle;
/** 八個月相裡的第幾個 */
export const moonPhase = (m: Pick<MoonDef, 'cycle' | 'first'>, n: number): number =>
  Math.floor(moonAge(m, n) * 8 + 0.5) % 8;

/** 從 n 開始（含）下一次所有月亮都滿月的那一天；limit 天內沒有回傳 null */
export function nextFull(moons: readonly MoonDef[], n: number, limit = 100_000): number | null {
  if (!moons.length) return null;
  for (let i = n; i < n + limit; i++) if (moons.every((m) => moonPhase(m, i) === 4)) return i;
  return null;
}

/** 紀元裡的第幾年；第一個紀元之前倒著數 */
export function eraYear(
  eras: readonly EraDef[],
  year: number,
): { era: EraDef | null; year: number; before: boolean } {
  const list = [...eras].sort((a, b) => a.start - b.start);
  let hit: EraDef | null = null;
  for (const e of list) if (e.start <= year) hit = e;
  if (hit) return { era: hit, year: year - hit.start + 1, before: false };
  const first = list[0];
  return first
    ? { era: first, year: first.start - year, before: true }
    : { era: null, year, before: false };
}

export interface Hit {
  event: EventDef;
  /** 第幾天（從 0 開始） */
  n: number;
  /** 這個事件的第幾天（1 開始） */
  part: number;
}

/** from～to（含）之間每一天的事件，照日期排 */
export function eventsBetween(
  r: Rules,
  events: readonly EventDef[],
  from: number,
  to: number,
): Hit[] {
  const out: Hit[] = [];
  const y0 = toDate(r, from).year - 1;
  const y1 = toDate(r, to).year;
  for (const event of events) {
    const starts: number[] = [];
    const add = (year: number, month: number) => {
      if (event.day <= monthLength(r, year, month))
        starts.push(toNumber(r, { year, month, day: event.day }));
    };
    if (event.repeat === 'once') add(event.year, event.month);
    else
      for (let y = y0; y <= y1; y++) {
        if (event.repeat === 'year') add(y, event.month);
        else for (let m = 1; m <= r.months.length; m++) add(y, m);
      }
    for (const s of starts)
      for (let i = Math.max(0, from - s); i < event.span && s + i <= to; i++)
        out.push({ event, n: s + i, part: i + 1 });
  }
  return out.sort((a, b) => a.n - b.n);
}
