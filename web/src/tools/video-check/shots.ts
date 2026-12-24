/** 切鏡頭與每個鏡頭的平均（純計算） */
import { HIST, histDiff, type Measures, median } from './measure';

/** 一個鏡頭最短幾秒；更短的併進旁邊（閃一格另外列成問題） */
const SHORTEST = 0.12;
export interface ShotStats {
  luma: number;
  cb: number;
  cr: number;
  bright: number;
  dark: number;
}

/** 敏感度 1～10 → 差多少才算換鏡頭 */
export const limitOf = (sense: number): number => 0.5 - sense * 0.04;

/** 換鏡頭的格（一定從 0 開始） */
export function findCuts(m: Measures, sense: number): number[] {
  const limit = limitOf(sense);
  const cuts = [0];
  let last = 0;
  for (let i = 1; i < m.count; i++) {
    const d = m.diff1[i]!;
    if (d < limit) continue;
    /* 旁邊幾格也動得一樣大：是鏡頭在搖，不是換鏡頭 */
    const around: number[] = [];
    for (let k = Math.max(1, i - 6); k <= Math.min(m.count - 1, i + 6); k++)
      if (Math.abs(k - i) > 1) around.push(m.diff1[k]!);
    if (around.length && d < median(around) * 2.4) continue;
    if (d < (m.diff1[i - 1] ?? 0) || d < (m.diff1[i + 1] ?? 0)) {
      /* 連著兩格都很大時只算比較大的那一格 */
      if (Math.max(m.diff1[i - 1] ?? 0, m.diff1[i + 1] ?? 0) > d * 1.15) continue;
    }
    /* 閃一兩格又回到原來的畫面：不是換鏡頭 */
    if (backTo(m, i, limit)) continue;
    if (m.times[i]! - m.times[last]! < SHORTEST) continue;
    cuts.push(i);
    last = i;
  }
  return cuts;
}
/** 第 i 格突然變了，一兩格之後又變回來（或第 i 格就是變回來的那一格） */
export function backTo(m: Measures, i: number, limit: number): boolean {
  const same = limit * 0.45;
  const big = limit * 0.9;
  const at = (a: Float32Array, k: number) => (k < m.count ? a[k]! : 1);
  /* 從 i 開始閃：i 的前一格和 i+1、i+2 一樣 */
  if (at(m.diff1, i + 1) >= big && at(m.diff2, i + 1) < same) return true;
  if (at(m.diff1, i + 2) >= big && at(m.diff3, i + 2) < same) return true;
  /* i 是閃完回來的那一格 */
  if (i >= 2 && m.diff1[i - 1]! >= big && m.diff2[i]! < same) return true;
  if (i >= 3 && m.diff1[i - 2]! >= big && m.diff3[i]! < same) return true;
  return false;
}

/** 代表這個鏡頭的格：從正中間往兩邊找，避開閃一下的那幾格 */
export function middleOf(m: Measures, from: number, to: number): number {
  const mid = from + ((to - from) >> 1);
  const calm = (i: number) => {
    for (let k = i - 2; k <= i + 3; k++) if (k > from && k < to && m.diff1[k]! > 0.2) return false;
    return true;
  };
  for (let d = 0; d <= (to - from) / 3; d++)
    for (const i of [mid + d, mid - d]) if (i >= from && i < to && calm(i)) return i;
  return mid;
}

export function statsOf(m: Measures, from: number, to: number): ShotStats {
  const n = Math.max(1, to - from);
  const mean = (a: Float32Array) => {
    let s = 0;
    for (let i = from; i < to; i++) s += a[i]!;
    return s / n;
  };
  /* 黑邊不算死黑 */
  const [t, b, l, r] = m.bars;
  const bar = Math.min(0.9, 1 - (1 - t - b) * (1 - l - r));
  return {
    luma: mean(m.luma),
    cb: mean(m.cb),
    cr: mean(m.cr),
    bright: mean(m.bright),
    dark: Math.max(0, (mean(m.dark) - bar) / (1 - bar)),
  };
}
/** 鏡頭平均的直方圖 */
function averageHist(m: Measures, from: number, to: number): Float32Array {
  const out = new Float32Array(HIST);
  const n = Math.max(1, to - from);
  for (let i = from; i < to; i++)
    for (let k = 0; k < HIST; k++) out[k]! += m.hist[i * HIST + k]! / n;
  return out;
}
/** 猜哪幾個鏡頭是同一場：和前面六個鏡頭比，夠像就算同一場。猜錯的由使用者改 */
export function guessScenes(m: Measures, cuts: readonly number[]): number[] {
  const hists = cuts.map((c, i) => averageHist(m, c, cuts[i + 1] ?? m.count));
  const scenes: number[] = [];
  let next = 1;
  for (const [i, h] of hists.entries()) {
    let best = 0;
    let least = 0.34;
    for (let k = Math.max(0, i - 6); k < i; k++) {
      const d = histDiff(hists[k]!, h);
      if (d < least) {
        least = d;
        best = scenes[k]!;
      }
    }
    scenes.push(best || next++);
  }
  return scenes;
}
