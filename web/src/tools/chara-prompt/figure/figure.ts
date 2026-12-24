/**
 * 把選好的東西疊成一個人（規格 3.6）：正面與背面。中心 x＝0，頭頂 y＝0、腳底 y＝985，寬約 ±130。
 * 疊的順序（正面）：身體後面的東西 → 後面的頭髮 → 腿、襪子、鞋 → 下身 → 手 → 上衣或連身 → 配件 → 外套 → 頭 → 帽子。
 */
import type { Shape } from '@/core/vector';
import { mix } from '@/core/vector/kit';
import {
  armOf,
  type Build,
  cloth,
  type Frame,
  frameOf,
  half,
  joint,
  legOf,
  type PatternId,
  type Pen,
  pair,
  poly,
  ribbon,
  type Sex,
  torso,
  Y,
} from './body';
import { type Drawn, GARMENT_BY_ID, SLOTS, type Slot } from './clothes';
import { EXTRA_BY_ID, handShape, type Z } from './extras';
import {
  type BangId,
  type EyeId,
  ears,
  face,
  HAIR_BY_ID,
  hairFront,
  type MoodId,
  RACE_BY_ID,
} from './head';
import { footShape } from './sew';

export interface Wear {
  id: string;
  c: string;
  c2: string;
  pattern: PatternId;
}
export interface Person {
  sex: Sex;
  build: Build;
  race: string;
  skin: string;
  hair: string;
  bangs: BangId;
  hairColor: string;
  /** 髮尾的顏色，'' ＝不分 */
  hairTip: string;
  eyeShape: EyeId;
  eye: string;
  /** 另一隻眼睛，'' ＝一樣 */
  eye2: string;
  mood: MoodId;
  old: boolean;
  child: boolean;
  wear: Record<Slot, Wear | null>;
  extras: readonly Pick<Wear, 'id' | 'c' | 'c2'>[];
}
const PLAIN = 'plain' as const;
export const frameFor = (p: Pick<Person, 'sex' | 'build'>): Frame => frameOf(p.sex, p.build);
export const penOf = (
  f: Frame,
  w: Pick<Wear, 'c' | 'c2'> & { pattern?: PatternId },
  rear: boolean,
): Pen => ({
  f,
  c: w.c,
  c2: w.c2,
  rear,
  pattern: w.pattern ?? PLAIN,
});

/** 光著的身體：四肢、軀幹（沒有穿上衣時套一件素色的背心短褲） */
export function bare(
  f: Frame,
  skin: string,
  vest: boolean,
  trunks: boolean,
): { legs: Shape[]; arms: Shape[]; trunk: Shape[] } {
  const leg = legOf(f);
  const arm = armOf(f);
  const [hx, hy] = arm.at(1);
  const legs = pair([
    cloth(footShape(leg), skin),
    cloth(ribbon(leg, 0.02, 1, leg.skin), skin),
    joint(leg, skin),
  ]);
  const arms = pair([
    ...handShape(hx, hy, skin),
    cloth(ribbon(arm, 0, 1, arm.skin, true), skin),
    joint(arm, skin, -1),
  ]);
  const side = { neckX: f.neck + 2, ease: 0, bottom: Y.crotch };
  const trunk: Shape[] = [
    cloth(torso(f, side, { dip: 4 }, 2), skin),
    cloth(`M${-f.neck + 2} 118V178Q0 190 ${f.neck - 2} 178V118Z`, mix(skin, '#8a4a3a', 0.12)),
  ];
  const base = '#c9cbd0';
  if (trunks) {
    const pts = [360, 390, 420, 450].map((y) => [half(f, y) + 2, y] as const);
    const x = legOf(f).at(0.2)[0];
    const w = legOf(f).skin(0.2) + 3;
    const right = [...pts, [x + w, 546] as const, [x - w + 2, 548] as const];
    trunk.push(
      cloth(
        `M${poly(right.map(([a, b]) => [-a, b] as const).reverse())}L${poly(right)}L0 494Z`,
        base,
      ),
    );
  }
  if (vest)
    trunk.push(
      cloth(
        torso(f, { neckX: f.neck + 20, ease: 1.5, bottom: 366, cut: 15 }, { dip: 44 }, 6),
        base,
      ),
    );
  return { legs, arms, trunk };
}

export function figure(p: Person, rear: boolean): Shape[] {
  const f = frameFor(p);
  const race = RACE_BY_ID.get(p.race);
  const hair = HAIR_BY_ID.get(p.hair)!;
  const strand = { c: p.hairColor, tip: p.hairTip };
  const drawn: Partial<Record<Slot, Drawn & { tuck?: boolean }>> = {};
  for (const slot of SLOTS) {
    const w = p.wear[slot];
    const g = w && GARMENT_BY_ID.get(w.id);
    if (w && g) drawn[slot] = { ...g.draw(penOf(f, w, rear)), tuck: g.tuck };
  }
  if (drawn.dress) {
    drawn.top = undefined;
    drawn.bottom = undefined;
  }
  const layer: Record<Z, Shape[]> = {
    inner: [],
    outer: [],
    face: [],
    head: [],
    hand: [],
    back: [],
  };
  for (const e of p.extras) {
    const x = EXTRA_BY_ID.get(e.id);
    if (x) layer[x.z].push(...x.draw(penOf(f, e, rear)));
  }
  const skin = bare(f, p.skin, !drawn.top && !drawn.dress, !drawn.bottom && !drawn.dress);
  const upper = drawn.top ?? drawn.dress;
  const body = drawn.top?.tuck
    ? [...drawn.top.items, ...(drawn.bottom?.items ?? [])]
    : [...(drawn.bottom?.items ?? []), ...(upper?.items ?? [])];
  /* 長靴穿在褲子外面；其他鞋子被褲腳、裙襬蓋住 */
  const boots =
    /boots|riding|armored|greaves/.test(p.wear.shoes?.id ?? '') &&
    drawn.bottom &&
    !/wide|flared|hakama/.test(p.wear.bottom?.id ?? '');
  const shoes = drawn.shoes?.items ?? [];
  const legs = [...skin.legs, ...(drawn.legwear?.items ?? []), ...(boots ? [] : shoes)];
  const arms = [...skin.arms];
  const sleeves = [...(upper?.arms ?? [])];
  const things = race?.back?.({ hair: p.hairColor, skin: p.skin, rear, f }) ?? [];
  const headTop = race?.head?.({ hair: p.hairColor, skin: p.skin, rear }) ?? [];
  const earKind = race?.ears ?? 'human';

  /* 褲子、裙子要在手的下面，上衣要在袖子的上面 */
  const lower = drawn.top?.tuck ? [] : (drawn.bottom?.items ?? []);
  const middle: Shape[] = [
    ...legs,
    ...skin.trunk,
    ...lower,
    ...(boots ? shoes : []),
    ...arms,
    ...layer.hand,
    ...sleeves,
    ...(drawn.top?.tuck ? body : (upper?.items ?? [])),
    ...layer.inner,
    ...(drawn.outer?.arms ?? []),
    ...(drawn.outer?.items ?? []),
    ...layer.outer,
  ];
  if (rear) {
    return [
      ...middle,
      ...ears(earKind, p.skin),
      cloth(
        'M-46 60C-49 98 -38 121 -20 132Q0 138 20 132C38 121 49 98 46 60C44 10 -44 10 -46 60Z',
        p.skin,
      ),
      ...things,
      ...layer.back,
      ...hair.rear(strand),
      ...layer.face,
      ...headTop,
      ...layer.head,
    ];
  }
  return [
    ...(drawn.outer?.back ?? []),
    ...things,
    ...layer.back,
    ...(hair.back?.(strand) ?? []),
    ...middle,
    ...ears(earKind, p.skin),
    ...face({
      skin: p.skin,
      eye: p.eye,
      eye2: p.eye2,
      shape: p.eyeShape,
      mood: p.mood,
      hair: hair.id === 'bald' ? '#5a4a42' : p.hairColor,
      old: p.old,
      child: p.child,
      lash: p.sex === 'f',
      robot: p.race === 'robot',
    }),
    ...(race?.face?.({ skin: p.skin }) ?? []),
    ...layer.face,
    ...hairFront(hair, p.bangs, strand),
    ...headTop,
    ...layer.head,
  ];
}
