/** 像素圖示：28 × 28，全部用程式畫；像素圖示工具與全站的素材庫共用 */
import { N, Pen } from './pen';
import { ADVENTURE } from './sets/adventure';
import { ANIMALS } from './sets/animals';
import { CLUES } from './sets/clues';
import { DESK } from './sets/desk';
import { DICE } from './sets/dice';
import { FOOD } from './sets/food';
import { MONSTERS } from './sets/monsters';
import { PEOPLE } from './sets/people';
import { PLACES } from './sets/places';
import { PLANTS } from './sets/plants';
import { SEASONS } from './sets/seasons';
import { STATUS } from './sets/status';
import { TOYS } from './sets/toys';

export { N as ICON_SIZE };
export type IconSet = Record<string, readonly [name: string, draw: (p: Pen) => unknown]>;

const SETS: readonly (readonly [id: string, label: string, set: IconSet])[] = [
  ['food', '點心與飲料', FOOD],
  ['animals', '小動物', ANIMALS],
  ['plants', '花與植物', PLANTS],
  ['toys', '玩具', TOYS],
  ['desk', '桌上小物', DESK],
  ['adventure', '冒險道具', ADVENTURE],
  ['clues', '調查與線索', CLUES],
  ['status', '狀態與符號', STATUS],
  ['dice', '骰子與牌', DICE],
  ['monsters', '怪物', MONSTERS],
  ['people', '人物', PEOPLE],
  ['places', '地點', PLACES],
  ['seasons', '天氣與節日', SEASONS],
];
export const ICON_SETS = SETS.map(([id, label, set]) => ({ id, label, ids: Object.keys(set) }));
const ALL: IconSet = Object.assign({}, ...SETS.map(([, , set]) => set));
export const ICON_IDS: readonly string[] = Object.keys(ALL);
export const isIcon = (id: string): boolean => Object.hasOwn(ALL, id);
export const iconName = (id: string): string => ALL[id]?.[0] ?? '';
export const iconSetOf = (id: string): string =>
  ICON_SETS.find((s) => s.ids.includes(id))?.id ?? ICON_SETS[0]!.id;

const cache = new Map<string, Uint8Array>();
/** 每一格的顏色代碼（不要改這個陣列，要改先 slice） */
export function iconCells(id: string): Uint8Array {
  const hit = cache.get(id);
  if (hit) return hit;
  const p = new Pen();
  ALL[id]?.[1](p);
  cache.set(id, p.cells);
  return p.cells;
}
