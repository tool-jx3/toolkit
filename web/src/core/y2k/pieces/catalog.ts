/** 所有圖案：分類、名字、形狀（畫過一次就記住） */
import { frameOf, joined, type Loops, moved } from '@/core/path/clip';
import { GLOBES, MOONS, RINGS } from './rings';
import { BLOBS, FLOWERS } from './soft';
import { SPARKS, STARS, TRAILS } from './sparks';
import { LINES, SIGNS, TECH } from './tech';
import { THINGS, TRPG } from './things';
import { HEARTS, TRIBAL } from './tribal';

/** id → 名字、怎麼畫（中心附近是 (0, 0)、大約 ±100） */
export type PieceMap = Readonly<Record<string, readonly [name: string, make: () => Loops]>>;

const SETS = {
  spark: ['閃光', SPARKS],
  star: ['星星', STARS],
  trail: ['流星與光尾', TRAILS],
  ring: ['軌道與環', RINGS],
  moon: ['月亮與太陽', MOONS],
  globe: ['地球與網格', GLOBES],
  blob: ['液態', BLOBS],
  flower: ['花', FLOWERS],
  tribal: ['尖刺刺青', TRIBAL],
  heart: ['愛心與蝴蝶', HEARTS],
  sign: ['箭頭與符號', SIGNS],
  line: ['分隔線', LINES],
  tech: ['科技介面', TECH],
  thing: ['千禧小物', THINGS],
  trpg: ['跑團', TRPG],
} as const satisfies Record<string, readonly [string, PieceMap]>;
export type SetId = keyof typeof SETS;
export const SET_IDS = Object.keys(SETS) as SetId[];
export const setName = (id: SetId): string => SETS[id][0];
export const piecesOf = (id: SetId): string[] => Object.keys(SETS[id][1]);

const ALL: PieceMap = Object.assign({}, ...SET_IDS.map((id) => SETS[id][1]));
export const PIECE_IDS = Object.keys(ALL);
export const isPiece = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(ALL, v);
export const pieceName = (id: string): string => ALL[id]?.[0] ?? '';
export const setOf = (id: string): SetId =>
  SET_IDS.find((s) => Object.hasOwn(SETS[s][1], id)) ?? 'spark';

const made = new Map<string, Loops>();
/** 圖案的形狀：放在正中間，長邊剛好 200 */
export function pieceShape(id: string): Loops {
  let hit = made.get(id);
  if (!hit) {
    hit = centred(joined(ALL[id]?.[1]() ?? []));
    made.set(id, hit);
  }
  return hit;
}
export function centred(a: Loops, side = 200): Loops {
  const b = frameOf(a);
  const k = side / Math.max(b.w, b.h, 1e-6);
  return moved(a, (x, y) => [(x - b.x - b.w / 2) * k, (y - b.y - b.h / 2) * k]);
}
