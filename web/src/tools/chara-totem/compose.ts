/** 把一個角色的設定疊成一疊形狀，再上墨 */
import { cut, type Loops, moved, offset, thinned } from '@/core/path/clip';
import { body } from './body';
import { GEAR, type GearId } from './gear';
import { hair } from './hair';
import { face } from './head';
import type { Piece } from './ink';
import type { Totem } from './model';
import { type Around, bits, POWERS } from './power';
import { box, disc, flip, frameOf, glyph, put } from './shape';
import { BACKDROPS, BASES, MARKS, RING } from './stage';
import { WEAR, type WearId, type Worn } from './wear';

/** 帽子類：上面的頭髮不可以穿出來；整個包住的連後面的頭髮也收起來 */
const HATS: readonly WearId[] = ['witch', 'fedora', 'tophat', 'helm'];
const WRAPS: readonly WearId[] = ['hood', 'veil'];
/** 斜著拿時刀尖朝下的 */
const BLADES: readonly GearId[] = [
  'sword',
  'greatsword',
  'katana',
  'rapier',
  'dagger',
  'scissors',
  'key',
  'quill',
];
/** 小件的：斜放時轉一點點就好 */
const SMALL: readonly GearId[] = [
  'book',
  'lantern',
  'dice',
  'tarot',
  'revolver',
  'shield',
  'fan',
  'candle',
];

/** 帽簷以上 */
const OVER_BRIM = box(-700, -900, 1400, 822);

/** 算過的零件留著：拉一個滑桿、畫一整排縮圖時，沒變的部分不用重算 */
const kept = new Map<string, unknown>();
function keep<T>(kind: string, by: unknown, make: () => T): T {
  const key = `${kind}${JSON.stringify(by)}`;
  const hit = kept.get(key) as T | undefined;
  if (hit) {
    kept.delete(key);
    kept.set(key, hit);
    return hit;
  }
  const made = make();
  if (kept.size >= 600) kept.delete(kept.keys().next().value as string);
  kept.set(key, made);
  return made;
}
const each = (list: readonly Piece[], f: (s: Loops) => Loops): Piece[] =>
  list.map((p) => ({ ...p, s: f(p.s) }));

/** 挑染：髮尾一段，或中間一道 */
function streaked(list: Piece[], { streak, streakTone }: Totem['hair']): Piece[] {
  if (streak === 'none') return list;
  return list.flatMap((p): Piece[] => {
    let far = 0;
    for (const ring of p.s)
      for (const [x, y] of ring) far = Math.max(far, Math.hypot(x - 20, y + 90));
    const inside = disc(20, -90, far * (streak === 'tips' ? 0.7 : 0.46));
    const s = streak === 'tips' ? cut(p.s, inside) : cut(offset(p.s, -15, 'round'), inside);
    const f = frameOf(s);
    return Math.max(f.w, f.h) < 34 ? [p] : [p, { s, t: streakTone, flush: streak === 'inner' }];
  });
}
type Spot = readonly [x: number, y: number, size: number, deg: number];
/** 每一種擺法的中心、大小、角度 */
function spotOf(g: Totem['gear']): Spot {
  const small = SMALL.includes(g.id as GearId);
  const blade = BLADES.includes(g.id as GearId);
  switch (g.place) {
    case 'slant':
      return small ? [150, 560, 0.92, 12] : [30, 520, 1.12, blade ? 222 : 42];
    case 'upright':
      return [0, 640, 1, blade ? 180 : 0];
    case 'behind':
      return [0, 200, small ? 1.5 : 1.62, 0];
    case 'cross':
      return [0, 190, small ? 1 : 1.3, 40];
    case 'low':
      return [0, 640, 1, 90];
  }
}
function held(t: Totem): { back: Piece[]; front: Piece[] } {
  const g = t.gear;
  if (g.id === 'none') return { back: [], front: [] };
  const [x, y, size, deg] = spotOf(g);
  const one = keep('held', [g.id, g.main, g.trim, g.size, g.turn, g.x, g.y, g.place], () =>
    each(GEAR[g.id as GearId]({ main: g.main, trim: g.trim }), (s) =>
      put(s, x + g.x, y + g.y, (g.size / 100) * size, deg + g.turn),
    ),
  );
  if (g.place === 'cross') return { back: [...each(one, flip), ...one], front: [] };
  return g.place === 'behind' ? { back: one, front: [] } : { back: [], front: one };
}
/** 底部要放的圖案：紋樣或一個字（字的外框由外面給，約 100 × 100） */
export function motifOf(t: Totem, letter: Loops): Loops {
  return t.base.motif === 'none' ? [] : t.base.motif === 'char' ? letter : glyph(t.base.emblem);
}

const BASE_Y = 740;
/** `letter` 是底部那個字的外框（motif 是「一個字」時用） */
export function stack(t: Totem, letter: Loops = []): Piece[] {
  const { view } = t.face;
  const wearing: { id: WearId; w: Worn }[] = [t.head, t.extra].flatMap((h) =>
    h.id === 'none'
      ? []
      : [
          {
            id: h.id,
            w: keep('wear', [h, view, t.hair.tone], () =>
              WEAR[h.id as WearId][view]({ main: h.main, trim: h.trim, hair: t.hair.tone }),
            ),
          },
        ],
  );
  const wraps = wearing.some((x) => WRAPS.includes(x.id));
  const hats = wraps || wearing.some((x) => HATS.includes(x.id));
  const h = keep('hair', [view, t.hair, hats], () => {
    const made = hair(view, t.hair);
    const done = (list: Piece[]) =>
      streaked(hats ? each(list, (s) => cut(s, OVER_BRIM)) : list, t.hair);
    return { back: done(made.back), over: done(made.over), bangs: done(made.bangs) };
  });
  /* 歪頭：繞著脖子轉 */
  const { tilt } = t.face;
  const lean = (key: string, list: Piece[]): Piece[] =>
    tilt
      ? keep('lean', [key, tilt, view, t.hair, t.head, t.extra, t.face], () =>
          each(list, (s) => put(put(s, 0, -170), 0, 170, 1, tilt)),
        )
      : list;
  const motif = motifOf(t, letter);
  const back = { main: t.back.main, trim: t.back.trim };
  const power = keep('power', t.power, () =>
    POWERS[t.power.id]({ main: t.power.main, trim: t.power.trim }),
  ) as Around;
  const gear = held(t);
  return [
    ...keep('back', t.back, () => [
      ...BACKDROPS[t.back.id](back),
      ...each(MARKS[t.back.mark](back), (s) => put(s, 0, 47 - RING, 1.1)),
    ]),
    ...bits(
      t.bits.id,
      t.bits.count,
      { main: t.bits.tone === 'ink' ? 'a' : 'ink', trim: t.bits.tone },
      motif,
    ),
    ...(power.back ?? []),
    ...gear.back,
    ...lean('back', [...wearing.flatMap((x) => x.w.back ?? []), ...(wraps ? [] : h.back)]),
    ...keep('body', [view, t.cloth, t.face.skin], () =>
      body(view, {
        outfit: t.cloth.id,
        hem: t.cloth.hem,
        main: t.cloth.main,
        trim: t.cloth.trim,
        skin: t.face.skin,
      }),
    ),
    ...lean('front', [
      ...keep('face', t.face, () => face(view, t.face)),
      ...h.over,
      ...h.bangs,
      ...wearing.flatMap((x) => x.w.top ?? []),
    ]),
    ...each(BASES[t.base.id]({ main: t.base.main, trim: t.base.trim, motif }), (s) =>
      put(s, t.base.x, BASE_Y + t.base.y, t.base.size / 100),
    ),
    ...gear.front,
    ...(power.front ?? []),
  ];
}

/* ---------- 放進畫布 ---------- */

/** 圖騰的座標 → 畫布的座標：先左右翻，再放大，再搬 */
export interface Fit {
  k: number;
  m: 1 | -1;
  x: number;
  y: number;
  /** 位置的 1 等於畫布上多少（不含放大） */
  step: number;
}
/** 畫布正中央對到圖騰的哪個高度（頭的中心是 0） */
const MIDDLE = 275;
/** `below` 是最下面留給名字的高度 */
export function fitOf(t: Totem, width: number, height: number, below = 0): Fit {
  const fit = Math.min(width / 900, (height - below) / 1600);
  return {
    k: (fit * t.frame.zoom) / 100,
    m: t.frame.mirror ? -1 : 1,
    x: width / 2 + t.frame.x * fit,
    y: (height - below) / 2 + t.frame.y * fit,
    step: fit,
  };
}
export const toCanvas = (f: Fit, s: Loops): Loops =>
  thinned(
    moved(s, (a, b) => [f.x + a * f.k * f.m, f.y + (b - MIDDLE) * f.k]),
    0.1,
  );
/** 武器、底部的紋樣在畫布上的位置與大小（拖曳的把手） */
export function handleSpots(t: Totem, f: Fit) {
  const at = (x: number, y: number) => ({ x: f.x + x * f.k * f.m, y: f.y + (y - MIDDLE) * f.k });
  const [gx, gy, size] = spotOf(t.gear);
  return {
    person: { ...at(0, 60), w: 420 * f.k, h: 560 * f.k },
    gear: { ...at(gx + t.gear.x, gy + t.gear.y), w: 240 * f.k * size, h: 240 * f.k * size },
    base: { ...at(t.base.x, BASE_Y + t.base.y), w: 300 * f.k, h: 260 * f.k },
  };
}
/** 上面反過來：把手搬到畫布的 (x, y) 時，位置的設定要是多少 */
export function dropped(t: Totem, f: Fit, id: 'gear' | 'base', x: number, y: number) {
  const [gx, gy] = id === 'gear' ? spotOf(t.gear) : [0, BASE_Y];
  return {
    x: Math.round(((x - f.x) / f.k) * f.m - gx),
    y: Math.round((y - f.y) / f.k + MIDDLE - gy),
  };
}
