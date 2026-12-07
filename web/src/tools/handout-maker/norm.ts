/**
 * 讀存檔時的小工具（model.ts 與 evidence.ts 共用）：物件、字串、數字、選項的整理；依字元截斷；換行統一。
 */

export const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export const num = (v: unknown, fallback: number, min: number, max: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.min(max, Math.max(min, n));
};

export const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** 依字元（不是 UTF-16）截斷 */
export const clipChars = (s: string, max: number): string => {
  const chars = Array.from(s);
  return chars.length > max ? chars.slice(0, max).join('') : s;
};

/** 換行統一成 \n */
export const unifyNewlines = (s: string): string => s.replace(/\r\n?/g, '\n');

/** 單行文字：換行變空白、截斷 */
export const oneLine = (v: unknown, max: number): string =>
  clipChars(unifyNewlines(str(v)).replace(/\n/g, ' '), max);

/** 多行文字：換行統一、截斷 */
export const multiLine = (v: unknown, max: number): string => clipChars(unifyNewlines(str(v)), max);

const HEX6 = /^#[0-9a-f]{6}$/;
const HEX8 = /^#[0-9a-f]{8}$/;

/** 顏色整理：#rgb、#rrggbb、#rrggbbaa（alpha 時）轉小寫；看不懂的用預設 */
export function normalizeColor(v: unknown, fallback: string, alpha = false): string {
  if (typeof v !== 'string') return fallback;
  let s = v.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) s = `#${[...s.slice(1)].map((c) => c + c).join('')}`;
  if (HEX6.test(s)) return s;
  if (alpha && HEX8.test(s)) return s.endsWith('ff') ? s.slice(0, 7) : s;
  return fallback;
}

/** 種子：1～999,999 的整數 */
export const SEED_RANGE = { min: 1, max: 999_999 } as const;
export const normalizeSeed = (v: unknown, fallback = 1): number =>
  Math.round(num(v, fallback, SEED_RANGE.min, SEED_RANGE.max));

/** 新的隨機種子（「換一個」） */
export const randomSeed = (not?: number): number => {
  for (;;) {
    const s = 1 + Math.floor(Math.random() * SEED_RANGE.max);
    if (s !== not) return s;
  }
};
