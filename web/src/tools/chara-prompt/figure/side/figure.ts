/**
 * 側面的人（規格 3.8）。身體、衣服、放下來的頭髮從正面與背面的畫轉過來；手臂、掛著的東西整個面向畫面；
 * 臉、綁起來的頭髮、腳與鞋子另外畫。中心 x＝0 是身體的中線，朝左，高度和正面一樣。
 */
import type { Shape } from '@/core/vector';
import { shapeBounds } from '@/core/vector/bounds';
import type { Pt } from '@/core/vector/kit';
import { circle, mix, num } from '@/core/vector/kit';
import {
  armOf,
  at,
  cloth,
  type Depth,
  depthOf,
  type Frame,
  fillOnly,
  INK,
  LINE,
  type Pen,
  ramp,
  Y,
} from '../body';
import { type Drawn, GARMENT_BY_ID, SLOTS, type Slot } from '../clothes';
import { EXTRA_BY_ID, type Extra } from '../extras';
import { bare, frameFor, neckShade, type Person, penOf } from '../figure';
import { HAIR_BY_ID, type Hair, hairFront, RACE_BY_ID, type Strand } from '../head';
import { HAT_WRAP, SIDE_BACK, SIDE_HAT, SIDE_OVER } from './extras';
import { ankle, footSide, shin } from './feet';
import { faceFront, SIDE_HAIR, sideEar, sideFace } from './head';
import { bend, type Girth, measure, type Reach, widest, wrap } from './turn';

export const personDepth = (p: Person, f: Frame): Depth => depthOf(f, p.sex === 'f' && !p.child);
/** 手臂轉到側面：順著手臂的中線搬到身體旁邊 */
function armToSide(f: Frame): (p: Pt) => Pt {
  const arm = armOf(f);
  const [, y0] = arm.at(0);
  const [, y1] = arm.at(1);
  const lower = (y: number) => arm.at(1)[0] + (y - y1) * 0.06;
  const front = (y: number) =>
    y >= y1 ? lower(y) : y <= y0 ? arm.at(0)[0] : arm.at((y - y0) / (y1 - y0))[0];
  return ([x, y]) => [
    x -
      front(y) +
      ramp(y, [
        [214, 5],
        [350, 10],
        [480, -6],
        [540, -12],
      ]),
    y,
  ];
}

/** 頭上的東西繞著頭轉 */
const headWrap = (front: readonly Shape[], rear: readonly Shape[]): Shape[] => {
  const skull = measure([
    cloth('M-52 70C-56 10 -34 -14 0 -14C34 -14 56 10 52 70L46 110L14 138H-14L-46 110Z', '#000'),
  ]);
  const reach: Reach = (y, wide) =>
    wide *
      ramp(y, [
        [60, 1.08],
        [200, 0.95],
        [480, 0.8],
      ]) +
    1;
  return [
    ...wrap(rear, widest(measure(rear, undefined, true), skull), reach, true),
    ...wrap(front, widest(measure(front), skull), reach),
  ];
};

function hairParts(p: Person, d: Depth): { rear: Shape[]; front: Shape[]; tall: boolean } {
  const hair = HAIR_BY_ID.get(p.hair)!;
  const strand: Strand = { c: p.hairColor, tip: p.hairTip };
  if (hair.id === 'bald') return { rear: [], front: [], tall: false };
  const own = SIDE_HAIR[hair.id];
  /* 披在背上的頭髮：頭後面照頭的形狀，肩膀以下垂在背後 */
  const drape: Reach = (y, wide) => {
    const down =
      Math.max(d.back(250), d.back(Math.max(250, y))) + 9 + Math.max(0, wide - 50) * 0.45;
    const t = ramp(y, [
      [96, 0],
      [206, 1],
    ]);
    return (wide * 1.1 + 1) * (1 - t) + down * t;
  };
  const fallen = own ? (own.loose?.(strand) ?? []) : hair.rear(strand);
  const rear = [
    ...wrap(fallen, measure(fallen, undefined, true), drape, true),
    ...(own?.rear(strand) ?? []),
  ];
  const shape: Hair = own?.plain ? { ...hair, id: '', crown: undefined } : hair;
  const drawn = hair.noCap && own?.plain ? [] : hairFront(shape, p.bangs, strand);
  /* 臉旁邊的頭髮不要比臉寬的地方窄，瀏海尖端才不會被拉到最前面 */
  const face = measure([cloth('M-49 30H49V100L36 138V700H-36V138L-49 100Z', '#000')]);
  const front = wrap(
    drawn,
    widest(measure(drawn), face),
    (y, wide) => {
      const t = ramp(y, [
        [84, 0],
        [196, 1],
      ]);
      return (wide * 1.09 + 1) * (1 - t) + (d.front(Math.max(196, y)) + 6) * t;
    },
    false,
    (y) =>
      ramp(y, [
        [18, 2],
        [58, 1],
      ]),
  );
  return {
    rear,
    front: [...front, ...(own?.over?.(strand) ?? [])],
    tall: hair.id !== 'afro' && (!hair.side || hair.side === 'none' || hair.side === 'burn'),
  };
}

/** 側面的脖子：前面從下巴下面斜到鎖骨，後面順著頸背接到背，下面不收口 */
function neckSide(d: Depth, skin: string): Shape[] {
  const [a0, a1, a2] = [118, 160, 186].map((y) => num(-d.front(y)));
  const [b0, b1, b2] = [118, 160, 190].map((y) => num(d.back(y)));
  const front = `M${a0} 118C${a0} 140 ${a1} 150 ${a1} 162Q${a1} 176 ${a2} 186`;
  const back = `C${b1} 176 ${b1} 164 ${b1} 154L${b0} 118`;
  const line = (d: string): Shape => ({
    type: 'path',
    d,
    stroke: INK,
    width: LINE,
    cap: 'round',
  });
  return [
    fillOnly(`${front}L${b2} 190${back}Z`, skin),
    fillOnly(
      `M${a0} 118C${a0} 138 ${a1} 146 ${a1} 154Q${num(d.back(130) * 0.2)} 156 ${num(d.back(130) * 0.6)} 118Z`,
      neckShade(skin),
    ),
    line(front),
    line(`M${b2} 190${back}`),
  ];
}

export function sideFigure(p: Person): Shape[] {
  const f = frameFor(p);
  const d = personDepth(p, f);
  const race = RACE_BY_ID.get(p.race);
  const arm = armToSide(f);
  const near = (_lo: number, hi: number) => hi > 4;
  const swing = (items: readonly Shape[] = []) => bend(items, arm, near);

  /* 衣服：正面、背面各畫一次 */
  type Both = { front: Drawn; rear: Drawn; tuck?: boolean };
  const drawn: Partial<Record<Slot, Both>> = {};
  const flat: Partial<Record<Slot, Shape[]>> = {};
  for (const slot of SLOTS) {
    const w = p.wear[slot];
    const g = w && GARMENT_BY_ID.get(w.id);
    if (!w || !g) continue;
    if (slot === 'legwear' || slot === 'shoes')
      flat[slot] = g.draw({ ...penOf(f, w, false), side: d }).items;
    else
      drawn[slot] = {
        front: g.draw(penOf(f, w, false)),
        rear: g.draw(penOf(f, w, true)),
        tuck: g.tuck,
      };
  }
  if (drawn.dress) {
    drawn.top = undefined;
    drawn.bottom = undefined;
  }
  const upper = drawn.top ?? drawn.dress;
  const lower = drawn.bottom;
  const skin = bare(f, p.skin, !upper, !lower && !drawn.dress);

  /* 每件衣服離身體多遠：正面看起來寬多少，前後也厚多少 */
  const trunk = measure([...skin.trunk, ...skin.vest, ...skin.neck, ...skin.legs]);
  /* 肩膀以下慢慢從肩寬換成身體的寬；斗篷很寬，但是沒有那麼厚 */
  const reach =
    (way: (y: number) => number): Reach =>
    (y, wide) => {
      const t = ramp(y, [
        [206, 0],
        [300, 1],
      ]);
      const more = Math.max(0, wide - (f.shoulder * (1 - t) + bodyWide(y) * t));
      return way(y) + Math.min(more, 60) * 0.9 + Math.max(0, more - 60) * 0.45;
    };
  const bodyWide = (y: number): number => {
    const v = (y + 160) / 2;
    return trunk.wide[Math.max(0, Math.min(trunk.wide.length - 1, Math.round(v)))]!;
  };
  const [ahead, behind] = [reach(d.front), reach(d.back)];
  let worn: Girth = trunk;
  const around = (front: readonly Shape[], rear: readonly Shape[], own = true): Shape[] => {
    const a = own ? widest(measure(front), trunk) : worn;
    const b = own ? widest(measure(rear, undefined, true), trunk) : worn;
    if (own) worn = widest(widest(a, b), worn);
    return [
      ...wrap(rear, b, behind, true, undefined, own),
      ...wrap(front, a, ahead, false, undefined, own),
    ];
  };
  /* 護肩、護肘畫在衣服那一層，其實跟著手臂 */
  const onArm = (items: readonly Shape[]): { arm: Shape[]; body: Shape[] } => {
    const out = { arm: [] as Shape[], body: [] as Shape[] };
    const visit = (v: Shape) => {
      if (
        v.type === 'group' &&
        v.x === undefined &&
        v.opacity === undefined &&
        !v.clip &&
        !v.mirror
      )
        return v.items.forEach(visit);
      const b = shapeBounds([v]);
      const inside = b ? Math.min(Math.abs(b.x), Math.abs(b.x + b.w)) : 0;
      const limb =
        b && b.x * (b.x + b.w) > 0 && inside > f.shoulder * 0.55 && b.h < 110 && b.y < 440;
      if (limb && inside + b.w > f.shoulder) out.arm.push(v);
      else out.body.push(v);
    };
    items.forEach(visit);
    return out;
  };
  const guards: Shape[] = [];
  const put = (v?: Both): Shape[] => {
    if (!v) return [];
    const front = onArm(v.front.items);
    guards.push(...front.arm);
    return around(front.body, onArm(v.rear.items).body);
  };

  /* 配件 */
  const back: Shape[] = [];
  const inner: Shape[] = [];
  const outer: Shape[] = [];
  const scarves: Shape[] = [];
  const held: Shape[] = [];
  const cuffs: Shape[] = [];
  const hats: Shape[] = [];
  const masks: Shape[] = [];
  const things: [Extra, Pen][] = p.extras.flatMap((e) => {
    const x = EXTRA_BY_ID.get(e.id);
    return x ? [[x, penOf(f, e, false)] as [Extra, Pen]] : [];
  });
  const rearOf = (x: Extra, k: Pen) => x.draw({ ...k, rear: true });

  const boots =
    /boots|riding|armored|greaves/.test(p.wear.shoes?.id ?? '') &&
    lower &&
    !/wide|flared|hakama/.test(p.wear.bottom?.id ?? '');
  const heel = GARMENT_BY_ID.get(p.wear.shoes?.id ?? '')?.heel ?? false;
  const shoes = flat.shoes ?? [];
  /* 腿：正面圖的腳朝前，側面換成朝左的腳 */
  const legs = [
    cloth(footSide(d, 0, heel), p.skin),
    cloth(shin(d, 490, 922, 0), p.skin),
    ankle(d, p.skin),
    ...(flat.legwear ?? []),
    ...(boots ? [] : shoes),
  ];
  const under = around(skin.trunk, skin.trunk);
  const vest = skin.vest.length ? around(skin.vest, skin.vest) : [];
  const tucked = drawn.top?.tuck;
  const body = tucked
    ? [...put(upper), ...put(lower), ...(boots ? shoes : [])]
    : [...put(lower), ...(boots ? shoes : []), ...put(upper)];

  for (const [x, k] of things) {
    if (x.group === 'hand') {
      (x.z === 'hand' ? held : cuffs).push(...swing(x.draw(k)));
    } else if (x.z === 'back') back.push(...(SIDE_BACK[x.id]?.(k) ?? []));
    else if (x.group === 'head')
      hats.push(
        ...(SIDE_HAT[x.id]?.(k) ??
          (HAT_WRAP.has(x.id) ? headWrap(x.draw(k), rearOf(x, k)) : x.draw(k))),
      );
    else if (x.group === 'face') {
      const { hung, rest } = split(x.draw(k), 30);
      const face = measure([cloth('M-47 -20H47V96L30 137V210H-30V137L-47 96Z', '#000')]);
      masks.push(
        ...wrap(rearOf(x, k).filter(solid), face, (_y, wide) => wide * 1.12, true),
        ...wrap(rest, widest(measure(rest), face), (y) => faceFront(y) + 1.5),
        ...hung.map((v) => ({ ...v, x: 2 })),
      );
    }
  }
  const outside = drawn.outer;
  const cape = !!outside && !outside.front.arms?.length;
  const bags: Shape[] = [];
  const loop = (z: 'inner' | 'outer', to: Shape[]) => {
    for (const [x, k] of things) {
      if (x.z !== z || x.group === 'hand' || x.group === 'head' || x.group === 'face') continue;
      if (SIDE_OVER[x.id]) {
        scarves.push(...SIDE_OVER[x.id]!(k));
        continue;
      }
      const { hung, rest } = split(x.draw(k), f.hip * 0.4);
      const other = split(rearOf(x, k), f.hip * 0.4).rest;
      const held = ['handbag', 'suitcase'].includes(x.id);
      (z === 'outer' && x.group === 'neck' ? scarves : to).push(...around(rest, other, false));
      for (const v of hung) {
        if ((v.x ?? 0) <= 0) continue;
        const [hx] = held ? arm([v.x ?? 0, v.y ?? 0]) : [2 + ((v.x ?? 0) - f.hip) * 0.2];
        bags.push({ ...v, x: hx });
      }
    }
  };
  loop('inner', inner);
  /* 披著斗篷的時候，腰上的東西照裡面的衣服算 */
  const inside = worn;
  const coat = outside ? around(outside.front.items, outside.rear.items) : [];
  if (cape) worn = inside;
  loop('outer', outer);

  const hair = hairParts(p, d);
  const arms = [
    ...swing(skin.arms),
    ...held,
    ...swing(upper?.front.arms),
    ...swing(guards),
    ...swing(outside?.front.arms),
    ...cuffs,
  ];
  const earKind = race?.ears ?? 'human';
  const ear = sideEar(earKind, p.skin);
  const showEar = hair.tall || earKind === 'elf' || earKind === 'fin';
  const tail = race?.back?.({ hair: p.hairColor, skin: p.skin, rear: false, f }) ?? [];
  const isWing = ['angel', 'fallen', 'vampire', 'fairy'].includes(p.race);
  const headTop = race?.head?.({ hair: p.hairColor, skin: p.skin, rear: false }) ?? [];

  return [
    ...bend(tail, ([x, y]) => [x + (isWing ? 0 : d.back(Y.hip) - 14), y], near),
    ...back,
    ...legs,
    ...under,
    ...neckSide(d, p.skin),
    ...vest,
    ...body,
    ...inner,
    ...(cape
      ? [...arms, ...coat, ...outer, ...hair.rear]
      : [...coat, ...outer, ...hair.rear, ...arms]),
    ...scarves,
    ...bags,
    ...(showEar ? [] : ear),
    ...sideFace({
      skin: p.skin,
      eye: p.eye,
      eye2: p.eye2,
      shape: p.eyeShape,
      mood: p.mood,
      hair: p.hair === 'bald' ? '#5a4a42' : p.hairColor,
      old: p.old,
      child: p.child,
      lash: p.sex === 'f',
      robot: p.race === 'robot',
    }),
    /* 頭後面的頭髮蓋住臉的後半；肩膀以下已經畫過了，不再蓋到手上 */
    ...(hair.rear.length
      ? [{ type: 'group' as const, clip: 'M-300 -300H300V150H-300Z', items: hair.rear }]
      : []),
    ...(race?.face
      ? wrap(
          race.face({ skin: p.skin }),
          measure([cloth('M-47 20H47V100L20 137H-20L-47 100Z', '#000')]),
          (y) => faceFront(y) + 1,
        )
      : []),
    ...(showEar ? ear : []),
    ...masks,
    ...hair.front,
    ...sideTop(p.race, headTop),
    ...hats,
  ];
}

/** 掛在旁邊的（有自己位置的群組）和繞著身體的分開 */
type Group = Extract<Shape, { type: 'group' }>;
function split(items: readonly Shape[], far: number): { hung: Group[]; rest: Shape[] } {
  const hung: Group[] = [];
  const rest: Shape[] = [];
  const visit = (v: Shape) => {
    if (v.type === 'group' && v.x !== undefined && Math.abs(v.x) > far) hung.push(v);
    else if (
      v.type === 'group' &&
      v.x === undefined &&
      !v.mirror &&
      v.opacity === undefined &&
      !v.clip
    )
      v.items.forEach(visit);
    else rest.push(v);
  };
  items.forEach(visit);
  return { hung, rest };
}
const solid = (s: Shape): boolean => s.type !== 'group' || !!s.items.length;

/** 種族在頭上的東西：一對的只畫近的那個，搬到頭的正上方 */
function sideTop(race: string, items: readonly Shape[]): Shape[] {
  if (!items.length) return [];
  if (race === 'angel' || race === 'fallen') return [...items];
  if (race === 'ghost') return [cloth('M-52 14L-44 -14L-34 10Z', '#ffffff')];
  if (race === 'robot')
    return [
      cloth('M-12 70H16V106H-12Z', '#c4cad2'),
      circle(2, 88, 6, { fill: '#58d6e0', stroke: mix('#000000', '#58d6e0', 0.2), width: 1.4 }),
    ];
  const shift =
    { cat: 36, dog: 44, fox: 34, wolf: 38, rabbit: 16, demon: 26, dragon: 26 }[race] ?? 30;
  return [
    at(
      -shift,
      0,
      bend(
        items,
        (p) => p,
        (lo) => lo > -2,
      ),
    ),
  ];
}
