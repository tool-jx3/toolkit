/** 手繪圖案的清單（2026-12-23）：十二類，每一種有固定的 id（類別之間不重複）。圖案都是本站自己畫的。 */
import type { Mark } from '../marks';
import { BEINGS, DOODLES, EERIE, WAGARA } from './beings';
import { FLOWER_IDS, FLOWERS, wholeFlower } from './flowers';
import { GREENS, type Green } from './greens';
import { MUSIC } from './music';
import { ANTIQUES, RIBBONS, SKY, SWEETS } from './things';

const SETS: Record<string, { name: string; items: Record<string, Green> }> = {
  flower: {
    name: '花',
    items: Object.fromEntries(
      FLOWER_IDS.map((id) => [id, { name: FLOWERS[id].name, marks: () => wholeFlower(id) }]),
    ),
  },
  head: {
    name: '花頭',
    items: Object.fromEntries(
      FLOWER_IDS.filter((id) => !('upright' in FLOWERS[id])).map((id) => [
        `${id}head`,
        { name: `${FLOWERS[id].name}（只有花）`, marks: () => FLOWERS[id].head() },
      ]),
    ),
  },
  green: { name: '葉與枝', items: GREENS },
  music: { name: '音樂', items: MUSIC },
  ribbon: { name: '緞帶與布', items: RIBBONS },
  sky: { name: '星月與魔法', items: SKY },
  sweet: { name: '點心', items: SWEETS },
  antique: { name: '古董', items: ANTIQUES },
  being: { name: '生物', items: BEINGS },
  eerie: { name: '怪異', items: EERIE },
  wagara: { name: '和風', items: WAGARA },
  doodle: { name: '筆刷記號', items: DOODLES },
};
export const PIECE_SETS = Object.keys(SETS);
export const setName = (set: string): string => SETS[set]?.name ?? '';
export const piecesOf = (set: string): string[] => Object.keys(SETS[set]?.items ?? {});

/* id 有沒有重複由單元測試檢查 */
const ALL: ReadonlyMap<string, Green & { set: string }> = new Map(
  Object.entries(SETS).flatMap(([set, { items }]) =>
    Object.entries(items).map(([id, p]) => [id, { ...p, set }] as const),
  ),
);
export const PIECE_IDS: readonly string[] = [...ALL.keys()];
export const isPiece = (id: unknown): id is string => typeof id === 'string' && ALL.has(id);
export const pieceName = (id: string): string => ALL.get(id)?.name ?? '';
export const setOf = (id: string): string => ALL.get(id)?.set ?? PIECE_SETS[0]!;

const made = new Map<string, readonly Mark[]>();
/** 一種圖案的筆畫（同一種只算一次） */
export function pieceMarks(id: string): readonly Mark[] {
  let m = made.get(id);
  if (!m) {
    m = (ALL.get(id) ?? ALL.get(PIECE_IDS[0]!)!).marks();
    made.set(id, m);
  }
  return m;
}
