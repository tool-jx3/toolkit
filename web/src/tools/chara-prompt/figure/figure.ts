/**
 * 把選好的東西疊成一個人（規格 3.6）：正面與背面。中心 x＝0，頭頂 y＝0、腳底 y＝985，寬約 ±130。
 * 疊的順序（正面）：身體後面的東西 → 後面的頭髮 → 腿、襪子、鞋 → 下身 → 手 → 上衣或連身 → 配件 → 外套 → 頭 → 帽子。
 */
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector/kit';
import {
  armOf,
  type Build,
  cloth,
  type Frame,
  fillOnly,
  fold,
  frameOf,
  half,
  joint,
  LINE,
  legOf,
  mirror,
  type PatternId,
  type Pen,
  pair,
  poly,
  ribbon,
  type Sex,
  slope,
  torso,
  Y,
} from './body';
import { castOn, cel, inkOf, skinShade } from './cel';
import { type Drawn, GARMENT_BY_ID, SLOTS, type Slot } from './clothes';
import { EXTRA_BY_ID, handShape, type Z } from './extras';
import { type EyeId, ears, face, facePath, headGroup, type MoodId } from './face';
import { type BangId, HAIR_BY_ID, hairBack, hairFront, hairRear, RACE_BY_ID } from './head';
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

/** 下巴落在脖子上的影子 */
export const neckShade = skinShade;
/** 脖子：和身體同一個顏色，兩側順著斜方肌接到肩線，下面不收口 */
function neckOf(f: Frame, skin: string): Shape[] {
  const n = f.neck - 2;
  const x = f.neck + 15;
  const y = slope(f, x);
  const side = (s: 1 | -1) =>
    `C${num(s * (n - 1.5))} 138 ${num(s * (n - 1.5))} 152 ${num(s * n)} 160C${num(s * (n + 1.5))} 169 ${num(s * (n + 7))} ${num(y - 3)} ${num(s * x)} ${num(y)}`;
  const line = (s: 1 | -1): Shape => ({
    type: 'path',
    d: `M${num(s * n)} 118${side(s)}`,
    stroke: inkOf(skin),
    width: LINE,
    cap: 'round',
  });
  return [
    fillOnly(`M${num(-n)} 118${side(-1)}V200H1V118Z`, skin),
    fillOnly(`M${num(n)} 118${side(1)}V200H-1V118Z`, skin),
    fillOnly(
      `M${num(-n)} 118C${num(-n + 1)} 134 ${num(-n + 1)} 142 ${num(-n + 1.5)} 148Q${num(-n * 0.3)} 166 ${num(n * 0.5)} 163Q${num(n - 2)} 160 ${num(n - 1.5)} 146L${num(n)} 118Z`,
      neckShade(skin),
    ),
    line(1),
    line(-1),
  ];
}
const collarbones = (f: Frame, skin: string): Shape[] =>
  pair([fold(`M6 196Q${num(f.neck)} 191 ${num(f.neck + 22)} 194`, skin, 0.5, 1.8)]);

/** 肩膀（右）：蓋掉手臂上端的圓頭，讓肩線順著接到上臂外側。光從左上來，`lit` 的那邊外側沒有影子 */
function shoulder(f: Frame, skin: string, lit: boolean): Shape[] {
  const arm = armOf(f);
  const [ax, ay] = arm.at(0.24);
  const [bx, by] = arm.at(0.3);
  const d = Math.hypot(bx - ax, by - ay) || 1;
  const w = arm.skin(0.24);
  const n = [(by - ay) / d, -(bx - ax) / d] as const;
  const out = [ax + n[0] * w, ay + n[1] * w] as const;
  const x0 = f.shoulder - 24;
  const y0 = slope(f, x0);
  const line = `${num(x0)} ${num(y0)}C${num(f.shoulder - 3)} ${num(y0 + 3.5)} ${num(f.shoulder + 11 * f.arm)} ${num(y0 + 11)} ${num(out[0])} ${num(out[1])}`;
  const pit = arm.at(0.17);
  return [
    fillOnly(
      `M${line}L${num(ax)} ${num(ay)}L${num(pit[0] - w * 1.2)} ${num(pit[1])}L${num(x0 - 26 * f.arm)} ${num(y0 + 30)}L${num(x0 - 12)} ${num(y0 + 3)}Z`,
      skin,
    ),
    ...(lit
      ? []
      : [
          fillOnly(
            `M${line}L${num(out[0] - 7)} ${num(out[1])}C${num(out[0] - 7)} ${num(y0 + 20)} ${num(f.shoulder)} ${num(y0 + 8)} ${num(x0)} ${num(y0)}Z`,
            skinShade(skin),
          ),
        ]),
    { type: 'path', d: `M${line}`, stroke: inkOf(skin), width: LINE, cap: 'round' },
  ];
}

/** 光著的身體：四肢、軀幹（沒有穿上衣時套一件素色的背心短褲） */
export function bare(
  f: Frame,
  skin: string,
  vest: boolean,
  trunks: boolean,
): {
  legs: Shape[];
  arms: Shape[];
  trunk: Shape[];
  neck: Shape[];
  shoulders: Shape[];
  vest: Shape[];
} {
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
    /* 很壯的手臂：上端的圓頭往下放，不要高過肩線 */
    cloth(ribbon(arm, Math.max(0, (21 * f.arm - 24) / 264), 1, arm.skin, true), skin),
    joint(arm, skin, -1),
  ]);
  const side = { neckX: f.neck + 2, ease: 0, bottom: Y.crotch };
  const trunk: Shape[] = [cloth(torso(f, side, { dip: 4 }, 2), skin)];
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
  const top = vest
    ? [
        cloth(
          torso(f, { neckX: f.neck + 20, ease: 1.5, bottom: 366, cut: 15 }, { dip: 44 }, 6),
          base,
        ),
      ]
    : [];
  return {
    legs,
    arms,
    trunk,
    neck: neckOf(f, skin),
    shoulders: [mirror(shoulder(f, skin, true)), ...shoulder(f, skin, false)],
    vest: top,
  };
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
  const onArms = sleeves.length ? castOn(arms, sleeves) : [];
  const wornTop = drawn.top?.tuck ? body : (upper?.items ?? []);
  const under = [...legs, ...lower];
  const middle: Shape[] = [
    ...legs,
    ...skin.trunk,
    ...skin.neck,
    ...(rear ? [] : collarbones(f, p.skin)),
    ...castOn(legs, lower),
    ...lower,
    ...(boots ? shoes : []),
    ...castOn(under, wornTop),
    ...arms,
    ...(sleeves.length ? [] : skin.shoulders),
    ...skin.vest,
    ...onArms,
    ...layer.hand,
    ...sleeves,
    ...wornTop,
    ...layer.inner,
    ...(drawn.outer ? castOn([...under, ...wornTop], drawn.outer.items) : []),
    ...(drawn.outer?.arms ? castOn(arms, drawn.outer.arms) : []),
    ...(drawn.outer?.arms ?? []),
    ...(drawn.outer?.items ?? []),
    ...layer.outer,
  ];
  const head = (items: readonly Shape[]) => headGroup(p, items);
  if (rear)
    return cel(
      [
        ...middle,
        head([...ears(earKind, p.skin), cloth(facePath(p.sex, p.child), p.skin)]),
        ...things,
        ...layer.back,
        head([...hairRear(hair, strand), ...layer.face, ...headTop, ...layer.head]),
      ],
      p.skin,
    );
  const front = hairFront(hair, p.bangs, strand, { skin: p.skin, face: facePath(p.sex, p.child) });
  return cel(
    [
      ...(drawn.outer?.back ?? []),
      ...things,
      ...layer.back,
      head(hairBack(hair, strand)),
      ...middle,
      head([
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
          sex: p.sex,
          robot: p.race === 'robot',
        }),
        ...(race?.face?.({ skin: p.skin }) ?? []),
        ...layer.face,
        ...front,
        ...castOn(front, layer.head, 7),
        ...headTop,
        ...layer.head,
      ]),
    ],
    p.skin,
  );
}
