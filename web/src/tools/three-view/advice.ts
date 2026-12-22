/** 一致率的顯示與「太低時怎麼改」（規格 F33、3.5）。 */
import { thickness } from './join';
import type { Doc } from './model';
import { usedFaces } from './model';
import type { SolidStats } from './solid';
import { S } from './strings';
import type { FaceId, Masks } from './views';

/** 低於這個值就提醒（0～1） */
export const LOW_MATCH = 0.9;

/** 一致率：小數一位、無條件捨去（99.96% 寫 99.9，不寫成 100） */
export const percentText = (score: number): string =>
  score >= 1 ? '100' : (Math.floor(score * 1000 + 1e-6) / 10).toFixed(1);

/** 露在空的地方的格數多到看得出來（不到兩個最小的方塊時當作沒有） */
export const joinShows = (stray: number, size: number): boolean => stray > 2 * thickness(size) ** 2;

export interface Advice {
  problems: string[];
  ways: string[];
}

/** 筆畫的平均粗細佔邊長的幾分之幾：面積 ÷ 邊界長度的一半 */
export function strokeShare(mask: Uint8Array): number {
  const n = Math.round(Math.sqrt(mask.length));
  let area = 0;
  let edge = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (!mask[y * n + x]) continue;
      area++;
      if (x === 0 || !mask[y * n + x - 1]) edge++;
      if (x === n - 1 || !mask[y * n + x + 1]) edge++;
      if (y === 0 || !mask[(y - 1) * n + x]) edge++;
      if (y === n - 1 || !mask[(y + 1) * n + x]) edge++;
    }
  return edge ? (2 * area) / edge / n : 0;
}

export function adviceFor(
  d: Pick<Doc, 'faces' | 'repair' | 'favour' | 'join' | 'size'>,
  stats: SolidStats,
  masks: Masks,
): Advice {
  const used = usedFaces(d);
  const low = used.filter((f) => (stats.scores[f] ?? 1) < LOW_MATCH);
  const problems: string[] = [];
  const ways: string[] = [];
  for (const f of low) problems.push(S.advice.low(f, percentText(stats.scores[f] ?? 0)));
  if (low.length) {
    if (!d.repair) ways.push(S.advice.repair);
    for (const f of used)
      if (d.faces[f].kind !== 'draw' && d.faces[f].fit === 'contain') ways.push(S.advice.fill(f));
    const thin = (f: FaceId) => {
      const m = masks[f];
      return !!m && strokeShare(m) < 0.09;
    };
    for (const f of used) {
      const face = d.faces[f];
      if (face.kind === 'text' && !face.stacked && [...face.text.trim()].length > 3)
        ways.push(S.advice.long(f));
      else if (thin(f)) ways.push(S.advice.thin(f));
    }
    if (d.repair && low.length === 1 && d.favour !== low[0]) ways.push(S.advice.favour(low[0]));
    if (d.size < 48) ways.push(S.advice.size);
    if (used.length === 3) ways.push(S.advice.fewer);
  }
  const shown = used.filter((f) => joinShows(stats.stray[f], d.size));
  if (shown.length) problems.push(S.advice.shows(shown));
  if (shown.length && !low.length) {
    ways.push(S.advice.swap);
    if (used.some((f) => d.faces[f].kind !== 'draw')) ways.push(S.advice.bolder);
    if (used.length === 3) ways.push(S.advice.fewer);
  }
  if (stats.pieces > 1 && !d.join) problems.push(S.advice.pieces(stats.pieces));
  return { problems, ways: ways.slice(0, 4) };
}
