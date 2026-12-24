/** 哪一種體型不能穿什麼：少年少女與小孩只給日常的衣服；打赤膊只有成年男性的體型 */
import type { Wear } from './art';
import type { BodyId } from './body';
import type { BottomId } from './bottoms';
import type { ItemId } from './items';
import type { SockId } from './shoes';
import type { TopId } from './tops';

const YOUNG: readonly BodyId[] = ['teen', 'child'];
const SHIRTLESS: readonly BodyId[] = ['man', 'big'];
/* 每一種換成什麼 */
const TOP: Partial<Record<TopId, TopId>> = {
  bare: 'tank',
  crop: 'tee',
  offshoulder: 'blouse',
  halter: 'tank',
  corset: 'vest',
  bodysuit: 'jersey',
  wraps: 'tee',
};
const BOTTOM: Partial<Record<BottomId, BottomId>> = {
  hotpants: 'shorts',
  tight: 'pleated',
  wrap: 'shorts',
  bike: 'shorts',
};
const SOCK: Partial<Record<SockId, SockId>> = { fishnet: 'tights', garter: 'knee' };
const ITEM: Partial<Record<ItemId, ItemId>> = { glass: 'cup' };

export const topFor = (b: BodyId, id: TopId): TopId =>
  YOUNG.includes(b) || (id === 'bare' && !SHIRTLESS.includes(b)) ? (TOP[id] ?? id) : id;
export const bottomFor = (b: BodyId, id: BottomId): BottomId =>
  YOUNG.includes(b) ? (BOTTOM[id] ?? id) : id;
export const socksFor = (b: BodyId, id: SockId): SockId =>
  YOUNG.includes(b) ? (SOCK[id] ?? id) : id;
export const itemFor = (b: BodyId, id: ItemId): ItemId =>
  YOUNG.includes(b) ? (ITEM[id] ?? id) : id;
export const fits = (w: Wear): Wear => ({
  ...w,
  top: topFor(w.body, w.top),
  bottom: bottomFor(w.body, w.bottom),
  socks: socksFor(w.body, w.socks),
  itemL: itemFor(w.body, w.itemL),
  itemR: itemFor(w.body, w.itemR),
});
