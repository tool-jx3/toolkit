/** 密碼的整理與產生（純計算） */
import { createRandom } from '@/core/vector/kit';

/** 比對前的整理：全形變半形、去掉空白、不分大小寫。自給自足：會用 `toString()` 放進玩家的 HTML */
export function tidyCode(code: string): string {
  return code.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}
/** 看得清楚的字（沒有 0O、1IL、5S、2Z、8B、UV） */
const CHARS = 'ACDEFGHJKMNPQRTWXY34679';
/** n 個不重複的密碼，每個 4 個字 */
export function makeCodes(n: number, seed: number): string[] {
  const r = createRandom(`codes-${seed}`);
  const out = new Set<string>();
  while (out.size < n) out.add(Array.from({ length: 4 }, () => r.pick([...CHARS])).join(''));
  return [...out];
}
/** 哪幾封有問題：沒有密碼，或和別封一樣（只比有名字或有內容的） */
export function codeProblem(list: readonly { code: string }[], i: number): 'empty' | 'same' | null {
  const c = tidyCode(list[i]?.code ?? '');
  if (!c) return 'empty';
  return list.some((l, j) => j !== i && tidyCode(l.code) === c) ? 'same' : null;
}
