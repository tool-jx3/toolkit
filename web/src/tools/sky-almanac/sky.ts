/** 日月的計算（天文公式用 suncalc），換成當地的時間 */
import { getMoonIllumination, getMoonPosition, getMoonTimes, getPosition, getTimes } from 'suncalc';
import { daysIn } from '@/core/civilDate';
import type { SkyDoc } from './model';
import { placeOf } from './places';

export interface Where {
  name: string;
  lat: number;
  lng: number;
}
export const whereOf = (d: SkyDoc): Where => {
  if (d.place === 'custom') return { name: d.name.trim() || '自訂的地點', lat: d.lat, lng: d.lng };
  const { name, lat, lng } = placeOf(d.place);
  return { name, lat, lng };
};
const formats = new Map<string, Intl.DateTimeFormat>();
/** 那個時區在那一刻和世界協調時間差幾分鐘（含日光節約時間與從前的規定） */
export function zoneOffset(zone: string, at: number): number {
  let f = formats.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formats.set(zone, f);
  }
  const v: Record<string, number> = {};
  for (const p of f.formatToParts(at)) v[p.type] = Number(p.value);
  return Math.round(
    (Date.UTC(v.year!, v.month! - 1, v.day!, v.hour!, v.minute!, v.second!) - at) / 60000,
  );
}
/** 當天中午的時差 */
export function offsetOf(
  d: Pick<SkyDoc, 'place' | 'offset'>,
  year: number,
  month: number,
  day: number,
): number {
  if (d.place === 'custom') return d.offset;
  const noon = Date.UTC(year, month - 1, day, 12);
  const { zone } = placeOf(d.place);
  return zoneOffset(zone, noon - zoneOffset(zone, noon) * 60000);
}
export const PHASES = [
  '新月',
  '眉月',
  '上弦月',
  '盈凸月',
  '滿月',
  '虧凸月',
  '下弦月',
  '殘月',
] as const;
/** 新月、上弦、滿月、下弦各佔前後一天多，其他是中間的 */
export function phaseIndex(phase: number): number {
  const q = Math.round(phase * 4);
  return Math.abs(phase * 4 - q) < 0.14 ? (q % 4) * 2 : Math.floor(phase * 4) * 2 + 1;
}
/** 分鐘 → 「18:05」；沒有發生是 null */
export type Clock = number | null;
export const clock = (m: Clock): string =>
  m === null
    ? '—'
    : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export interface Day {
  offset: number;
  /** 當地午夜（毫秒） */
  start: number;
  sunrise: Clock;
  sunset: Clock;
  noon: Clock;
  /** 天亮、天黑：太陽在地平線下 6 度 */
  dawn: Clock;
  dusk: Clock;
  /** 完全天黑：地平線下 18 度 */
  nightEnd: Clock;
  night: Clock;
  sun: 'normal' | 'up' | 'down';
  moonrise: Clock;
  moonset: Clock;
  moon: 'normal' | 'up' | 'down';
  /** 晚上九點的月相 */
  phase: number;
  fraction: number;
  waxing: boolean;
}
export function dayOf(d: SkyDoc, year = d.year, month = d.month, day = d.day): Day {
  const { lat, lng } = whereOf(d);
  const offset = offsetOf(d, year, month, day);
  const start = Date.UTC(year, month - 1, day) - offset * 60000;
  const noon = new Date(start + 12 * 3600000);
  const s = getTimes(noon, lat, lng, 0, offset);
  const m = getMoonTimes(noon, lat, lng, offset);
  const lit = getMoonIllumination(new Date(start + 21 * 3600000));
  const at = (t: Date | null | undefined): Clock => {
    if (!t || Number.isNaN(t.getTime())) return null;
    const v = Math.round((t.getTime() - start) / 60000);
    return v >= 0 && v < 1440 ? v : null;
  };
  return {
    offset,
    start,
    sunrise: at(s.sunrise),
    sunset: at(s.sunset),
    noon: at(s.solarNoon),
    dawn: at(s.dawn),
    dusk: at(s.dusk),
    nightEnd: at(s.nightEnd),
    night: at(s.night),
    sun: s.alwaysUp ? 'up' : s.alwaysDown ? 'down' : 'normal',
    moonrise: at(m.rise),
    moonset: at(m.set),
    moon: m.alwaysUp ? 'up' : m.alwaysDown ? 'down' : 'normal',
    phase: lit.phase,
    fraction: lit.fraction,
    waxing: lit.waxing,
  };
}
export interface Moment {
  sun: { azimuth: number; altitude: number };
  moon: { azimuth: number; altitude: number };
  fraction: number;
  /** 亮的那一側朝哪裡：從頭頂的方向順時針幾度 */
  tilt: number;
}
export function momentOf(d: SkyDoc, start: number, minute: number): Moment {
  const { lat, lng } = whereOf(d);
  const at = new Date(start + minute * 60000);
  const moon = getMoonPosition(at, lat, lng);
  const lit = getMoonIllumination(at);
  return {
    sun: getPosition(at, lat, lng),
    moon,
    fraction: lit.fraction,
    tilt: -(lit.angle - moon.parallacticAngle),
  };
}
const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
export const direction = (azimuth: number): string =>
  DIRS[Math.round((((azimuth % 360) + 360) % 360) / 45) % 8]!;
/** 從這一天之後找下一次滿月（0.5）或新月（0）：那個瞬間落在哪一天 */
export function nextPhase(
  d: SkyDoc,
  target: 0 | 0.5,
): { year: number; month: number; day: number } {
  const start = dayOf(d).start + 86400000;
  /* 離目標還差多少（−0.5～0.5），由負轉正的那一刻就是 */
  const gap = (t: number) => {
    const v = getMoonIllumination(new Date(t)).phase - target;
    return v - Math.round(v);
  };
  let a = start;
  const step = 6 * 3600000;
  for (let i = 0; i < 130; i++, a += step)
    if (gap(a) < 0 && gap(a + step) >= 0 && gap(a + step) < 0.25) break;
  let b = a + step;
  while (b - a > 30000) {
    const mid = (a + b) / 2;
    if (gap(mid) < 0) a = mid;
    else b = mid;
  }
  const probe = new Date(b);
  const local = new Date(
    b + offsetOf(d, probe.getUTCFullYear(), probe.getUTCMonth() + 1, probe.getUTCDate()) * 60000,
  );
  return { year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate() };
}
/** 前一天、後一天（跨月跨年） */
export function shiftDay(
  d: Pick<SkyDoc, 'year' | 'month' | 'day'>,
  by: number,
): { year: number; month: number; day: number } {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + by));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}
export const monthDays = (d: SkyDoc): Day[] =>
  Array.from({ length: daysIn(d.year, d.month) }, (_, i) => dayOf(d, d.year, d.month, i + 1));
