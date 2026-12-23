/** 文件裡的「圖上的字型」：原本的字型名稱 → 換成哪一個（沒有換的不記） */
import type { FontValue } from './index';

export type FontSwaps = Record<string, FontValue>;
/** `createDocTool` 的文件都可以帶著它 */
export interface Swapped {
  pictureFonts?: FontSwaps;
}

const SOURCES: readonly string[] = ['google', 'local', 'upload'];
const MAX = 24;

/** 讀回來的資料；沒有任何替換時回傳 undefined */
export function normalizeSwaps(raw: unknown): FontSwaps | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const out: FontSwaps = {};
  let n = 0;
  for (const [key, v] of Object.entries(raw as Record<string, Partial<FontValue> | null>)) {
    if (n >= MAX || key === '__proto__' || !key || key.length > 120) continue;
    const family = typeof v?.family === 'string' ? v.family.trim().slice(0, 120) : '';
    if (!family || !SOURCES.includes(v?.source as string)) continue;
    const w = v?.weight;
    out[key] = {
      source: v?.source as FontValue['source'],
      family,
      weight: typeof w === 'number' && w >= 1 && w <= 1000 ? w : 400,
    };
    n++;
  }
  return n ? out : undefined;
}
