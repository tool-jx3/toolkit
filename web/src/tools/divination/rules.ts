/** 擲筊、易經、盧恩符文：純計算 */
import { createRandom } from '@/core/timeline/random';

/* ---------- 擲筊 ---------- */
export const TOSSES = ['yes', 'laugh', 'no'] as const;
/** 聖筊（一平一凸）、笑筊（兩個平面朝上）、陰筊（兩個凸面朝上） */
export type Toss = (typeof TOSSES)[number];
export function toss(seed: number, n: number): Toss {
  const r = createRandom(`toss-${seed}-${n}`).next;
  const [a, b] = [r() < 0.5, r() < 0.5];
  return a !== b ? 'yes' : a ? 'laugh' : 'no';
}

/* ---------- 易經 ---------- */
/** 6 老陰（變）、7 少陽、8 少陰、9 老陽（變） */
export type Line = 6 | 7 | 8 | 9;
export const isYang = (v: Line): boolean => v % 2 === 1;
export const isMoving = (v: Line): boolean => v === 6 || v === 9;
/** 三枚銅錢：正面 3、反面 2，加起來是 6～9；由下往上六次 */
export function castLines(seed: number): Line[] {
  const r = createRandom(`coins-${seed}`).next;
  return Array.from({ length: 6 }, () => (6 + [0, 1, 2].filter(() => r() < 0.5).length) as Line);
}
/** 三爻由下往上：1＝陽 */
export const TRIGRAMS = ['111', '100', '010', '001', '000', '011', '101', '110'] as const;
/** [下卦][上卦] → 第幾卦（通行本的順序） */
const KING_WEN = [
  [1, 34, 5, 26, 11, 9, 14, 43],
  [25, 51, 3, 27, 24, 42, 21, 17],
  [6, 40, 29, 4, 7, 59, 64, 47],
  [33, 62, 39, 52, 15, 53, 56, 31],
  [12, 16, 8, 23, 2, 20, 35, 45],
  [44, 32, 48, 18, 46, 57, 50, 28],
  [13, 55, 63, 22, 36, 37, 30, 49],
  [10, 54, 60, 41, 19, 61, 38, 58],
] as const;
export interface Hexagram {
  /** 1～64 */
  no: number;
  lower: number;
  upper: number;
}
export function hexagram(yang: readonly boolean[]): Hexagram {
  const at = (from: number) =>
    TRIGRAMS.indexOf(
      yang
        .slice(from, from + 3)
        .map((v) => (v ? '1' : '0'))
        .join('') as (typeof TRIGRAMS)[number],
    );
  const [lower, upper] = [at(0), at(3)];
  return { no: KING_WEN[lower]![upper]!, lower, upper };
}
/** 第幾卦 → 六爻（由下往上） */
export function linesOf(no: number): boolean[] {
  for (let l = 0; l < 8; l++)
    for (let u = 0; u < 8; u++)
      if (KING_WEN[l]![u] === no) return [...`${TRIGRAMS[l]}${TRIGRAMS[u]}`].map((v) => v === '1');
  return [true, true, true, true, true, true];
}
/** 變爻反過來之後的卦（之卦）；沒有變爻時 null */
export function changed(lines: readonly Line[]): boolean[] | null {
  if (!lines.some(isMoving)) return null;
  return lines.map((v) => isYang(v) !== isMoving(v));
}

/* ---------- 盧恩符文 ---------- */
export interface Rune {
  id: string;
  /** 0～10 × 0～16 的折線，一筆一串 */
  strokes: string;
  /** 倒過來看起來一樣 */
  same?: boolean;
}
export const RUNES: readonly Rune[] = [
  { id: 'fehu', strokes: 'M2 0V16M2 7L9 1M2 12L9 6' },
  { id: 'uruz', strokes: 'M2 16V0L8 5V16' },
  { id: 'thurisaz', strokes: 'M3 0V16M3 4L8 8L3 12' },
  { id: 'ansuz', strokes: 'M2 0V16M2 0L8 5M2 6L8 11' },
  { id: 'raidho', strokes: 'M2 16V0L8 4L2 8L8 16' },
  { id: 'kenaz', strokes: 'M7 2L2 8L7 14' },
  { id: 'gebo', strokes: 'M1 2L9 14M9 2L1 14', same: true },
  { id: 'wunjo', strokes: 'M3 16V0L8 4L3 8' },
  { id: 'hagalaz', strokes: 'M2 0V16M8 0V16M2 6L8 10', same: true },
  { id: 'nauthiz', strokes: 'M5 0V16M2 6L8 10', same: true },
  { id: 'isa', strokes: 'M5 0V16', same: true },
  { id: 'jera', strokes: 'M5 1L1 5L5 9M5 7L9 11L5 15', same: true },
  { id: 'eihwaz', strokes: 'M9 4L5 0V16L1 12', same: true },
  { id: 'perthro', strokes: 'M8 0L5 4L2 0V16L5 12L8 16' },
  { id: 'algiz', strokes: 'M5 0V16M1 0L5 6L9 0' },
  { id: 'sowilo', strokes: 'M8 0L2 5L8 10L2 16', same: true },
  { id: 'tiwaz', strokes: 'M5 16V0M1 5L5 0L9 5' },
  { id: 'berkano', strokes: 'M2 0V16M2 0L8 4L2 8L8 12L2 16' },
  { id: 'ehwaz', strokes: 'M1 16V0L5 5L9 0V16' },
  { id: 'mannaz', strokes: 'M1 16V0L9 8M9 16V0L1 8' },
  { id: 'laguz', strokes: 'M3 16V0L8 5' },
  { id: 'ingwaz', strokes: 'M5 2L9 8L5 14L1 8Z', same: true },
  { id: 'dagaz', strokes: 'M1 1V15L9 1V15Z', same: true },
  { id: 'othala', strokes: 'M1 16L8 6L5 1L2 6L9 16' },
];
export interface Drawn {
  id: string;
  /** 倒著的 */
  turned: boolean;
}
export function drawRunes(seed: number, n: number): Drawn[] {
  const r = createRandom(`runes-${seed}`).next;
  const bag = [...RUNES];
  return Array.from({ length: n }, () => {
    const v = bag.splice(Math.floor(r() * bag.length), 1)[0]!;
    return { id: v.id, turned: !v.same && r() < 0.35 };
  });
}
