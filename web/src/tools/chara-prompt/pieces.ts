/** 拆開來畫的每一件（規格 3.6）：正面、背面、側面，和要放大看的地方。純資料。 */
import type { Shape } from '@/core/vector';
import { shapeBounds } from '@/core/vector/bounds';
import { armOf, legOf, Y } from './figure/body';
import { cel } from './figure/cel';
import { GARMENT_BY_ID, type Garment, SLOTS, type Slot } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import { frameFor, penOf } from './figure/figure';
import { personDepth } from './figure/side/figure';
import { type Chara, personOf } from './model';

/** 畫在臉上、分開畫看不懂的 */
export const ON_SKIN: ReadonlySet<string> = new Set([
  'mole',
  'freckles',
  'scar',
  'bandage',
  'head-bandage',
  'stubble',
  'mustache',
  'goatee',
  'beard',
  'face-paint',
  'wrist-bandage',
  'backpack-straps',
]);
export interface PieceView {
  label: string;
  shapes: Shape[];
}
/** 正面圖上以 (x, y) 為中心、半徑 r 的圓放大 */
export interface Zoom {
  label: string;
  x: number;
  y: number;
  r: number;
}
export interface Item {
  id: string;
  zh: string;
  en: string;
  /** 第一張一定是正面（背在後面的配件是背面） */
  views: PieceView[];
  zooms: Zoom[];
}
export const plain = (s: string) => s.replace(/（.*?）/gu, '');

/** 一件衣服值得放大看的地方 */
function zoomsOf(
  c: Chara,
  slot: Slot,
  g: Garment,
  arms: readonly Shape[],
  items: readonly Shape[],
): Zoom[] {
  const f = frameFor(personOf(c));
  const b = shapeBounds(items);
  if (!b) return [];
  const bottom = b.y + b.h;
  const sleeve = shapeBounds(arms);
  const out: Zoom[] = [];
  if (slot === 'top' || slot === 'dress' || slot === 'outer')
    out.push({
      label: slot === 'outer' ? '領子' : '領口',
      x: 0,
      y: 204,
      r: slot === 'outer' ? 56 : 48,
    });
  if (slot === 'dress') out.push({ label: '下襬', x: b.x + b.w * 0.72, y: bottom - 34, r: 48 });
  else if (sleeve && sleeve.y + sleeve.h > 440) {
    const [x, y] = armOf(f).at(0.95);
    out.push({ label: '袖口', x, y, r: 34 });
  }
  if (slot === 'bottom') {
    const skirt = /skirt|pleat|circle|tiered|tulle|petal|mamian|mini|pencil/.test(g.id);
    out.push({ label: '腰頭', x: 0, y: Y.waist + 22, r: 48 });
    out.push({
      label: skirt ? '裙襬' : '褲腳',
      x: skirt ? b.x + b.w * 0.72 : legOf(f).at(0.9)[0],
      y: bottom - 28,
      r: 42,
    });
  }
  if (slot === 'legwear') out.push({ label: '襪口', x: legOf(f).at(0.4)[0], y: b.y + 24, r: 34 });
  return out;
}

/** 每一件的陰影與線條和穿在身上時一樣 */
export function itemsOf(c: Chara): Item[] {
  return piecesOf(c).map((it) => ({
    ...it,
    views: it.views.map((v) => ({ ...v, shapes: cel(v.shapes, c.skin) })),
  }));
}
function piecesOf(c: Chara): Item[] {
  const p = personOf(c);
  const f = frameFor(p);
  const side = personDepth(p, f);
  const wear = SLOTS.flatMap((slot): Item[] => {
    const w = c.wear[slot];
    const g = w && GARMENT_BY_ID.get(w.id);
    if (!w || !g) return [];
    const foot = slot === 'shoes' || slot === 'legwear';
    const whole = (rear: boolean, more: object = {}) => {
      const d = g.draw({ ...penOf(f, w, rear), ...more });
      const all = [...(rear ? [] : (d.back ?? [])), ...(d.arms ?? []), ...d.items];
      /* 襪子、鞋子畫一隻就好，兩隻中間空一大塊 */
      return { d, all: foot ? all.filter((v) => v.type !== 'group' || !v.mirror) : all };
    };
    const front = whole(false);
    return [
      {
        id: g.id,
        zh: plain(g.zh),
        en: g.en,
        views: [
          { label: '正面', shapes: front.all },
          ...(foot ? [{ label: '側面', shapes: whole(false, { side }).all }] : []),
          ...(slot === 'legwear' ? [] : [{ label: '背面', shapes: whole(true).all }]),
        ],
        zooms: zoomsOf(c, slot, g, front.d.arms ?? [], front.d.items),
      },
    ];
  });
  const extras = c.extras.flatMap((e): Item[] => {
    const x = EXTRA_BY_ID.get(e.id);
    if (!x || ON_SKIN.has(e.id)) return [];
    /* 背在後面的，從背面看才完整 */
    const all = x.draw(penOf(f, e, x.z === 'back'));
    /* 手上的一對畫一隻就好，不然中間空一大塊 */
    const shapes = x.group === 'hand' ? all.filter((v) => v.type !== 'group' || !v.mirror) : all;
    return shapes.length
      ? [{ id: x.id, zh: x.zh, en: x.en, views: [{ label: '', shapes }], zooms: [] }]
      : [];
  });
  return [...wear, ...extras];
}
