/** 編號 → 零件：Worker 與畫面共用的入口。編號寫成「種類:編號:其他」。 */
import { makeCoat, makeEars, makeFur, makeHorns, makeMuzzle, makeTail } from './animals';
import { BOTTOM_LIST, type Item, OUTER_LIST, SHOE_LIST, TOP_LIST } from './clothes';
import { BACK_LIST, EYES_LIST, HEAD_LIST, NECK_LIST, PAW_LIST } from './hats';
import { type Made, Maker, makePiece } from './kit';
import { PROP_LIST } from './props';

export const WEAR: Record<string, Record<string, Item>> = {
  top: TOP_LIST,
  bottom: BOTTOM_LIST,
  outer: OUTER_LIST,
  feet: SHOE_LIST,
  head: HEAD_LIST,
  eyes: EYES_LIST,
  neck: NECK_LIST,
  back: BACK_LIST,
  paws: PAW_LIST,
  prop: PROP_LIST,
};
export function itemOf(slot: string, id: string): Item | null {
  const list = WEAR[slot];
  return list && Object.hasOwn(list, id) ? (list[id] as Item) : null;
}
export function piecesOf(key: string): Maker {
  const m = new Maker();
  const [kind, id = '', more = ''] = key.split(':');
  switch (kind) {
    case 'fur':
      makeFur(m, id);
      break;
    case 'ears':
      makeEars(m, id, more || 'a');
      break;
    case 'horns':
      makeHorns(m, id);
      break;
    case 'coat':
      makeCoat(m, id, more === 'low');
      break;
    case 'muzzle':
      makeMuzzle(m, id);
      break;
    case 'tail':
      makeTail(m, id);
      break;
    default:
      itemOf(kind as string, id)?.make(m);
  }
  return m;
}
export const makeAll = (key: string, fine = 1): Made[] =>
  piecesOf(key).pieces.map((p) => makePiece(p, fine));
