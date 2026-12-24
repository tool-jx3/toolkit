/** 選單的縮圖：把那一件穿在目前的人身上，只看那一塊。 */
import { drawPicture, type Shape } from '@/core/vector';
import { shapeBounds } from '@/core/vector/bounds';
import type { Slot } from './figure/clothes';
import { EXTRA_BY_ID, type ExtraGroup } from './figure/extras';
import { figure, frameFor, type Person, penOf } from './figure/figure';
import { type Chara, extra, noWear, personOf, piece } from './model';

type Ctx = CanvasRenderingContext2D;
type Box = readonly [x: number, y: number, w: number, h: number];

export const VIEW = {
  top: [-125, 130, 250, 330],
  dress: [-165, 120, 330, 880],
  bottom: [-140, 330, 280, 660],
  outer: [-155, 120, 310, 800],
  legwear: [-90, 540, 180, 460],
  shoes: [-88, 600, 176, 400],
  hair: [-126, -84, 252, 420],
  bangs: [-78, -44, 156, 202],
  race: [-200, -142, 400, 506],
  face: [-60, 28, 120, 120],
  body: [-150, -60, 300, 1060],
  whole: [-168, -155, 336, 651],
  full: [-169, -156, 338, 1158],
} satisfies Record<string, Box>;
export type ViewId = keyof typeof VIEW;
export const THUMB_W = 150;
export const thumbHeight = (v: ViewId): number => Math.round((THUMB_W * VIEW[v][3]) / VIEW[v][2]);

/** 底色固定是淺的：深色介面上黑衣服才看得見 */
const PAPER = '#eef0f4';
function paint(ctx: Ctx, items: readonly Shape[], [x, y, w, h]: Box): void {
  drawPicture(
    ctx,
    { width: w, height: h, background: PAPER, items: [{ type: 'group', x: -x, y: -y, items }] },
    ctx.canvas.width / w,
  );
}
/** 縮圖用得到的部分：別的地方改了不用重畫 */
export type Base = Pick<
  Chara,
  | 'sex'
  | 'age'
  | 'build'
  | 'race'
  | 'skin'
  | 'hair'
  | 'bangs'
  | 'hairColor'
  | 'hairTip'
  | 'eyeShape'
  | 'eye'
  | 'eye2'
  | 'mood'
>;
export const baseKey = (c: Chara): string => {
  const {
    sex,
    age,
    build,
    race,
    skin,
    hair,
    bangs,
    hairColor,
    hairTip,
    eyeShape,
    eye,
    eye2,
    mood,
  } = c;
  return JSON.stringify({
    sex,
    age,
    build,
    race,
    skin,
    hair,
    bangs,
    hairColor,
    hairTip,
    eyeShape,
    eye,
    eye2,
    mood,
  });
};
const dressed = (b: Base, more: Partial<Person> = {}): Person => ({
  ...personOf({
    ...b,
    name: '',
    height: 0,
    facts: [],
    wear: noWear(),
    extras: [],
    moreZh: '',
    moreEn: '',
  }),
  ...more,
});
/** 換髮型、種族、表情…的樣子 */
export const drawLook = (ctx: Ctx, b: Base, view: ViewId, more: Partial<Base>): void =>
  paint(ctx, figure(dressed({ ...b, ...more }), false), VIEW[view]);
/** 只穿這一件；''＝不穿 */
export const drawPiece = (ctx: Ctx, b: Base, slot: Slot, id: string): void =>
  paint(
    ctx,
    figure(dressed(b, { wear: { ...noWear(), [slot]: id ? piece(id) : null } }), false),
    VIEW[slot],
  );
export const drawChara = (ctx: Ctx, c: Chara, view: ViewId = 'whole'): void =>
  paint(ctx, figure(personOf(c), false), VIEW[view]);

const AROUND: Record<ExtraGroup, number> = {
  head: 1.35,
  face: 1.5,
  neck: 1.5,
  hand: 1.6,
  waist: 1.35,
  carry: 1.2,
};
/** 配件：照它的大小取景，周圍留一點看得出在哪裡 */
export function drawExtra(ctx: Ctx, b: Base, id: string): void {
  const x = EXTRA_BY_ID.get(id)!;
  const p = dressed(b, { extras: [extra(id)] });
  const rear = x.z === 'back';
  let shapes = x.draw(penOf(frameFor(p), extra(id), rear));
  if (x.group === 'hand') shapes = shapes.filter((v) => v.type !== 'group' || !v.mirror);
  const box = shapeBounds(shapes);
  if (!box) return;
  const size = Math.max(120, Math.max(box.w, box.h) * AROUND[x.group]);
  paint(ctx, figure(p, rear), [
    box.x + box.w / 2 - size / 2,
    box.y + box.h / 2 - size / 2,
    size,
    size,
  ]);
}
