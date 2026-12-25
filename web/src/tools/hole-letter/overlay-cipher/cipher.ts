/**
 * 疊圖密碼（視覺密碼學，Naor 與 Shamir 1994）：每一格切成 2 × 2 的小點，每張紙的每一格都是兩黑兩白，
 * 單看一張只有雜點；疊起來時，要藏的地方四點全黑，其他地方留白。純計算，不需要畫布。
 */
import { createRandom, type Random, shuffled } from '@/core/vector/kit';

/** 四個小點各自在每張紙上是不是黑的（一行一個小點） */
const COLUMNS: Record<2 | 3, { light: readonly number[][]; dark: readonly number[][] }> = {
  2: {
    light: [
      [0, 0],
      [0, 0],
      [1, 1],
      [1, 1],
    ],
    dark: [
      [0, 1],
      [0, 1],
      [1, 0],
      [1, 0],
    ],
  },
  3: {
    light: [
      [0, 0, 0],
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0],
    ],
    dark: [
      [1, 1, 1],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  },
};

export interface Shares {
  /** 小點的寬、高（格數的兩倍） */
  width: number;
  height: number;
  /** 每張紙每個小點：1＝黑 */
  sheets: Uint8Array[];
}
export function makeShares(
  secret: readonly boolean[] | Uint8Array,
  cols: number,
  rows: number,
  count: 2 | 3,
  seed: number | string,
): Shares {
  const r: Random = createRandom(`overlay-${seed}-${count}`);
  const width = cols * 2;
  const sheets = Array.from({ length: count }, () => new Uint8Array(width * rows * 2));
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const set = shuffled(COLUMNS[count][secret[y * cols + x] ? 'dark' : 'light'], r);
      set.forEach((bits, k) => {
        const i = (y * 2 + (k >> 1)) * width + x * 2 + (k & 1);
        bits.forEach((b, s) => {
          sheets[s]![i] = b;
        });
      });
    }
  return { width, height: rows * 2, sheets };
}
/** 疊起來：有一張是黑的就是黑的 */
export function stack(sheets: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(sheets[0]?.length ?? 0);
  for (const s of sheets) for (let i = 0; i < s.length; i++) out[i] = out[i]! | s[i]!;
  return out;
}
