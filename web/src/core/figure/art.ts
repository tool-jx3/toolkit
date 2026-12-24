/** 把零件疊成一個全身的人。規格：docs/refactor/specs/full-figure.md */
import { neckwear } from '@/core/flat/clothes';
import { silhouette } from '@/core/flat/draw';
import type { Look } from '@/core/flat/parts';
import { headBehind, headFront, type Layer } from '@/core/flat/person';
import type { Picture, Shape } from '@/core/vector';
import { armWidth, BODY, type Body, type BodyId, cel, legWidth, skinShade, trunk } from './body';
import { type BottomId, bottom } from './bottoms';
import {
  type BeltId,
  belt,
  type GloveId,
  gloveArm,
  type HairLengthId,
  handColor,
  hidesBack,
  longHair,
  type PackId,
  pack,
} from './extras';
import { fits } from './fits';
import { type ItemId, item, itemScale } from './items';
import { bar, type Colors, fill, type Garment, group } from './kit';
import { type OuterId, outer } from './outers';
import {
  type Arm,
  type ArmId,
  type LegId,
  makeArm,
  makeLegs,
  type PalmId,
  palm,
  putHand,
} from './pose';
import { type ShoeId, type SockId, shoes, socks } from './shoes';
import { type TopId, top } from './tops';

export interface Wear {
  body: BodyId;
  /** 畫面左邊、右邊的手 */
  armL: ArmId;
  armR: ArmId;
  palmL: PalmId | 'auto';
  palmR: PalmId | 'auto';
  legs: LegId;
  top: TopId;
  tucked: boolean;
  outer: OuterId;
  bottom: BottomId;
  belt: BeltId;
  socks: SockId;
  shoes: ShoeId;
  gloves: GloveId;
  pack: PackId;
  hairLength: HairLengthId;
  itemL: ItemId;
  itemR: ItemId;
}
export interface Person {
  look: Look;
  wear: Wear;
  colors: Colors;
  /** 轉頭 -100～100、眼睛大小 % */
  turn: number;
  eyeSize: number;
}

/** 皮膚的身體：軀幹、脖子 */
function skinBody(b: Body, c: Colors): Shape[] {
  const deep = skinShade(c.skin, 0.22);
  const w = b.wNeck;
  const d = trunk(
    b,
    b.crotch,
    0,
    (hw, y) => `Q${hw * 0.4} ${y + 30} 0 ${y + 20}Q${-hw * 0.4} ${y + 30} ${-hw} ${y}`,
  );
  return [
    fill(`M${-w} 120V${b.neck + 20}H${w}V120Z`, c.skin, 2),
    ...cel(d, c.skin, [
      ...(b.curve
        ? [
            bar(
              `M${b.wChest * 0.16} ${b.bust + 50}Q${b.wChest * 0.5} ${b.bust + 50 + 24 * b.curve} ${b.wChest * 0.9} ${b.bust + 20}M${-b.wChest * 0.16} ${b.bust + 50}Q${-b.wChest * 0.5} ${b.bust + 50 + 24 * b.curve} ${-b.wChest * 0.9} ${b.bust + 20}`,
              deep,
              7,
            ),
          ]
        : [
            bar(
              `M${b.wChest * 0.1} ${b.bust + 20}Q${b.wChest * 0.5} ${b.bust + 44} ${b.wChest * 0.84} ${b.bust}M${-b.wChest * 0.1} ${b.bust + 20}Q${-b.wChest * 0.5} ${b.bust + 44} ${-b.wChest * 0.84} ${b.bust}M0 ${b.bust + 60}V${b.waist - 40}`,
              deep,
              7,
            ),
          ]),
      bar(`M0 ${b.waist + 30}V${b.waist + 44}`, deep, 8),
      bar(
        `M${w + 8} ${b.neck + 34}Q${b.wShoulder * 0.5} ${b.neck + 48} ${b.wShoulder * 0.74} ${b.neck + 40}M${-w - 8} ${b.neck + 34}Q${-b.wShoulder * 0.5} ${b.neck + 48} ${-b.wShoulder * 0.74} ${b.neck + 40}`,
        deep,
        6,
      ),
    ]),
    /* 下巴在脖子上的影子 */
    fill(`M${-w} 150H${w}V${b.neck - 26}Q0 ${b.neck + 12} ${-w} ${b.neck - 34}Z`, deep),
  ];
}
/** 扁平風的「背後」是照頭像畫的：翅膀移到背上、尾巴移到腰下面 */
function wings(b: Body, id: Look['behind']): { y: number; scale: number } {
  if (id === 'tail' || id === 'foxtails' || id === 'tentacle')
    return { y: b.waist - 60, scale: 1.12 };
  if (id === 'flame' || id === 'rays') return { y: 0, scale: 1 };
  return { y: b.shoulder - 60, scale: 1.3 };
}
const TUCK = (id: TopId): boolean =>
  !['tunic', 'chain', 'kimono', 'gakuran', 'priest', 'tang', 'corset'].includes(id);

export function figureLayers(p: Person): Layer[] {
  const { look, colors: c } = p;
  const w = fits(p.wear);
  const b = BODY[w.body];
  const bare: Look =
    hidesBack(w.hairLength) && look.backHair !== 'none' ? { ...look, backHair: 'short' } : look;
  const legs = makeLegs(b, w.legs);
  const tucked = w.tucked && TUCK(w.top);
  const shirt = top(w.top, b, c, tucked);
  const coat = outer(w.outer, b, c);
  const trousers = bottom(w.bottom, b, legs, c);
  const back = pack(w.pack, b, c);
  const gear = shoes(w.shoes, b, legs, c, w.socks, !trousers.slim);

  const one = (side: 1 | -1): { arm: Arm; layer: Arm['layer']; items: Shape[]; hand: Shape[] } => {
    const right = side > 0;
    const arm = makeArm(b, right ? w.armR : w.armL, side);
    const kind = right ? w.palmR : w.palmL;
    const held = item(right ? w.itemR : w.itemL, c);
    const hasHand = arm.palm !== 'none';
    const grip: PalmId = !hasHand ? 'none' : kind !== 'auto' ? kind : held ? 'fist' : arm.palm;
    const own = armWidth(b);
    const skin = [
      ...cel(arm.limb.path(0, 2.04, own), c.skin, [
        fill(arm.limb.shade(0, 2.04, own), skinShade(c.skin)),
      ]),
    ];
    const sleeveOf = (g: Garment | null): Shape[] => g?.sleeve?.(arm.limb, side) ?? [];
    const color = handColor(w.gloves, c);
    const thing: Shape[] = [];
    if (held && hasHand) {
      const at = arm.limb.at(2.12);
      const lean = held.hang === 'up' ? 0 : held.hang === 'aim' ? at.turn : side * 14;
      thing.push(
        group(held.shapes, {
          x: at.x,
          y: at.y + 10,
          rotate: lean,
          scale: itemScale(right ? w.itemR : w.itemL) * (0.5 + b.hand / 2),
          mirror: side < 0,
        }),
      );
    }
    const handShape = grip === 'none' ? [] : [putHand(b, arm, side, palm(grip, color))];
    return {
      arm,
      layer: arm.layer,
      items: [
        ...skin,
        ...sleeveOf(shirt),
        ...gloveArm(w.gloves, b, arm.limb, c),
        ...sleeveOf(coat),
      ],
      hand: held?.over ? [...handShape, ...thing] : [...thing, ...handShape],
    };
  };
  const arms = [one(-1), one(1)] as const;
  const names = ['左手', '右手'];
  const armLayers = (layer: Arm['layer']): Layer[] =>
    arms.flatMap((a, i) =>
      a.layer === layer
        ? [
            { name: names[i]!, items: a.items },
            { name: `${names[i]}拿的`, items: a.hand },
          ]
        : [],
    );
  const legSkin = legs.flatMap(({ limb }) => {
    const own = legWidth(b);
    return cel(limb.path(0, 2.04, own), c.skin, [
      fill(limb.shade(0, 2.04, own), skinShade(c.skin)),
    ]);
  });
  const neck: Shape[] =
    look.neck === 'none'
      ? []
      : [group(neckwear(look, c), { y: b.neck - 262 + 66, scale: 0.8 * (b.wNeck / 46) ** 0.5 })];
  const lower: Layer[] = [{ name: '褲裙', items: trousers.hip }];
  const upper: Layer[] = [{ name: '上衣', items: shirt.body }];
  return [
    { name: '加長的頭髮', items: longHair(w.hairLength, b, c) },
    ...headBehind(bare, c, false).map((l) =>
      l.name === '背後'
        ? { ...l, items: l.items.length ? [group(l.items, wings(b, look.behind))] : [] }
        : l,
    ),
    { name: '外套後面', items: coat?.back ?? [] },
    { name: '背著的東西', items: back.back },
    ...armLayers('behind'),
    { name: '裙子後面', items: trousers.back ?? [] },
    { name: '腿', items: legSkin },
    { name: '襪子', items: socks(w.socks, b, legs, c) },
    ...(trousers.slim
      ? [
          { name: '褲管', items: trousers.legs },
          { name: '鞋子', items: gear },
        ]
      : [
          { name: '鞋子', items: gear },
          { name: '褲管', items: trousers.legs },
        ]),
    { name: '身體', items: skinBody(b, c) },
    { name: '上衣後面', items: shirt.back ?? [] },
    ...(tucked ? [...upper, ...lower] : [...lower, ...upper]),
    { name: '腰帶', items: belt(w.belt, b, c, tucked ? 6 : 14) },
    { name: '領子', items: shirt.collar ?? [] },
    { name: '脖子上', items: neck },
    { name: '外套', items: coat?.body ?? [] },
    { name: '背帶', items: back.front },
    ...armLayers('front'),
    { name: '外套領子', items: coat?.collar ?? [] },
    ...headFront(bare, c, { turn: p.turn, eyeSize: p.eyeSize, dotted: false }),
    ...armLayers('face'),
  ].filter((l) => l.items.length > 0);
}

/* ---------- 一張圖 ---------- */
export const VIEWS = ['full', 'half', 'bust'] as const;
export type ViewId = (typeof VIEWS)[number];
/** 一個單位是幾 px */
const SCALE = 0.75;
/** 每一種構圖看哪裡（人的座標）；底邊照體型 */
export function viewBox(id: ViewId, body: BodyId): { x: number; y: number; w: number; h: number } {
  const b = BODY[body];
  switch (id) {
    case 'full':
      return { x: -860, y: -640, w: 1720, h: b.sole + 740 };
    case 'half':
      return { x: -700, y: -600, w: 1400, h: b.hip + 640 };
    case 'bust':
      return { x: -560, y: -560, w: 1120, h: 1120 };
  }
}
export interface Framing {
  zoom: number;
  x: number;
  y: number;
  mirror: boolean;
}
/** 把圖層放進構圖裡：`put` 給每一層用，存 PSD 時位置才會一樣 */
export function placer(
  view: ViewId,
  body: BodyId,
  f: Framing,
): { width: number; height: number; put: (items: readonly Shape[]) => Shape } {
  const v = viewBox(view, body);
  const k = SCALE * (f.zoom / 100);
  const [width, height] = [Math.round(v.w * SCALE), Math.round(v.h * SCALE)];
  /* 放大時全身以腳底為準，其他以圖的中央為準 */
  const pin = view === 'full' ? BODY[body].sole : v.y + v.h / 2;
  return {
    width,
    height,
    put: (items) =>
      group(items, {
        x: (-v.x + f.x) * SCALE,
        y: (pin - v.y + f.y) * SCALE - pin * k,
        scale: k,
        mirror: f.mirror,
      }),
  };
}
export const NO_FRAMING: Framing = { zoom: 100, x: 0, y: 0, mirror: false };
export interface Backdrop {
  clear: boolean;
  back: string;
  edge: number;
  edgeColor: string;
  shadow: boolean;
}
/** 人後面的東西：底色、腳下的影子、白邊 */
export function underLayers(p: Person, all: readonly Shape[], s: Backdrop): Layer[] {
  const b = BODY[p.wear.body];
  return [
    {
      name: '影子',
      items: s.shadow
        ? [
            {
              type: 'path',
              d: ellipse(0, b.sole + 6, b.wHip * 2.1, 44),
              fill: '#1c1a2e',
              opacity: 0.16,
            } as Shape,
          ]
        : [],
    },
    { name: '白邊', items: s.edge ? silhouette(all, s.edgeColor, s.edge) : [] },
  ].filter((l) => l.items.length > 0);
}
const ellipse = (x: number, y: number, rx: number, ry: number): string =>
  `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`;
export function figurePicture(
  p: Person,
  view: ViewId,
  s: Backdrop,
  framing: Framing = NO_FRAMING,
): Picture {
  const { width, height, put } = placer(view, p.wear.body, framing);
  const all = figureLayers(p).flatMap((l) => l.items);
  return {
    width,
    height,
    ...(s.clear ? {} : { background: s.back }),
    items: [put([...underLayers(p, all, s).flatMap((l) => l.items), ...all])],
  };
}
