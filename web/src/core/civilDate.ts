/** 西曆日期的計算（日曆道具、那一天的天空共用）：幾號星期幾、農曆、年號、中文數字。純計算；農曆用瀏覽器內建的曆法 */
export const MIN_YEAR = 1850;
export const MAX_YEAR = 2099;
export const ERAS = ['ad', 'roc', 'meiji', 'taisho', 'showa', 'heisei', 'reiwa', 'none'] as const;
export type Era = (typeof ERAS)[number];
/** 每個年號的元年 */
const FIRST: Partial<Record<Era, number>> = {
  roc: 1912,
  meiji: 1868,
  taisho: 1912,
  showa: 1926,
  heisei: 1989,
  reiwa: 2019,
};
export const ERA_LABEL: Record<Era, string> = {
  ad: '西元',
  roc: '民國',
  meiji: '明治',
  taisho: '大正',
  showa: '昭和',
  heisei: '平成',
  reiwa: '令和',
  none: '不寫',
};
const HAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 1～99 的中文數字 */
export function han(n: number): string {
  if (n < 10) return HAN[n]!;
  const t = Math.floor(n / 10);
  return `${t > 1 ? HAN[t] : ''}十${n % 10 ? HAN[n % 10] : ''}`;
}
export function yearText(year: number, era: Era): string {
  if (era === 'none') return '';
  if (era === 'ad') return `${year}`;
  const n = year - FIRST[era]! + 1;
  if (n < 1) return era === 'roc' ? `民國前${han(1 - n)}年` : `${ERA_LABEL[era]}以前`;
  return `${ERA_LABEL[era]}${n === 1 ? '元' : n > 99 ? n : han(n)}年`;
}
export const daysIn = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();
/** 0 是星期日 */
export const weekday = (year: number, month: number, day: number): number =>
  new Date(Date.UTC(year, month - 1, day)).getUTCDay();
export const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
export const WEEK_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const MONTH_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

let format: Intl.DateTimeFormat | null = null;
/** 農曆：幾月（含「閏」）、幾日 */
export function lunar(year: number, month: number, day: number): { month: string; day: number } {
  format ??= new Intl.DateTimeFormat('zh-TW-u-ca-chinese', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const parts = format.formatToParts(new Date(Date.UTC(year, month - 1, day)));
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const d = Number.parseInt(parts.find((p) => p.type === 'day')?.value ?? '1', 10);
  return { month: m.endsWith('月') ? m : `${m}月`, day: Number.isFinite(d) ? d : 1 };
}
export function lunarDay(n: number): string {
  if (n === 10) return '初十';
  if (n === 20) return '二十';
  if (n === 30) return '三十';
  return `${['初', '十', '廿'][Math.floor(n / 10)]}${HAN[n % 10]}`;
}
/** 格子裡寫的：初一寫月份，其他寫日 */
export function lunarCell(year: number, month: number, day: number): string {
  const l = lunar(year, month, day);
  return l.day === 1 ? l.month : lunarDay(l.day);
}
/** 一個月的格子：前後空的是 0；first 是一週的第一天 */
export function monthGrid(year: number, month: number, first: 0 | 1): number[][] {
  const lead = (weekday(year, month, 1) - first + 7) % 7;
  const n = daysIn(year, month);
  const rows = Math.ceil((lead + n) / 7);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: 7 }, (_, c) => {
      const d = r * 7 + c - lead + 1;
      return d >= 1 && d <= n ? d : 0;
    }),
  );
}
