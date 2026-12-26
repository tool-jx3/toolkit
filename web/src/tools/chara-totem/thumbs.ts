/** 選單裡的縮圖：現在這個角色換上那一個零件的樣子 */
import { type Loops, loopsPath } from '@/core/path/clip';
import { stack } from './compose';
import { GEAR, type GearId } from './gear';
import type { Piece } from './ink';
import { makeTotem, type Part, type Totem } from './model';
import { edgeOf } from './picture';
import { glyph } from './shape';
import { BASES } from './stage';

export const THUMB = 144;
/** 看哪裡：中心與寬度（圖騰的座標） */
export const LOOK = {
  head: [0, -10, 470],
  tall: [0, -110, 760],
  long: [0, 150, 900],
  body: [0, 330, 640],
  stage: [0, 40, 960],
  around: [0, 190, 1160],
  whole: [0, 285, 1160],
  item: [0, 0, 900],
  low: [0, 20, 720],
} as const satisfies Record<string, readonly [number, number, number]>;
export type LookId = keyof typeof LOOK;

const paths = new WeakMap<Loops, Path2D>();
const pathOf = (s: Loops): Path2D => {
  let p = paths.get(s);
  if (!p) {
    p = new Path2D(loopsPath(s, 1));
    paths.set(s, p);
  }
  return p;
};
function paint(
  ctx: CanvasRenderingContext2D,
  list: readonly Piece[],
  c: Totem['colors'],
  look: LookId,
  mirror = false,
  height = THUMB,
): void {
  const [cx, cy, wide] = LOOK[look];
  const k = THUMB / wide;
  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, THUMB, height);
  ctx.translate(THUMB / 2, height / 2);
  ctx.scale(mirror ? -k : k, k);
  ctx.translate(-cx, -cy);
  ctx.lineJoin = 'round';
  /* 縮小以後線不可以細到看不見 */
  const pen = { line: Math.max(8, 1.3 / k), gap: Math.max(8, 1.2 / k) };
  for (const p of list) {
    if (!p.s.length) continue;
    const path = pathOf(p.s);
    const edge = edgeOf(p, pen, c);
    if (edge) {
      ctx.strokeStyle = edge.stroke;
      ctx.lineWidth = edge.width;
      ctx.stroke(path);
    }
    ctx.fillStyle = c[p.t];
    ctx.fill(path);
  }
}

/** 每一種零件的縮圖留下哪些部分，其他的拿掉才看得清楚 */
const SHOWN: Record<Part, readonly Part[]> = {
  face: ['face', 'hair'],
  hair: ['face', 'hair', 'cloth'],
  head: ['face', 'hair', 'head', 'cloth'],
  extra: ['face', 'hair', 'extra', 'cloth'],
  cloth: ['face', 'hair', 'cloth'],
  gear: ['gear'],
  back: ['back'],
  power: ['face', 'hair', 'cloth', 'power'],
  bits: ['bits', 'face', 'hair'],
  base: ['base'],
};
const EMPTY = makeTotem({ back: { id: 'none' }, base: { id: 'none' } });
export type Look = Omit<Totem, 'name' | 'frame'>;
/** 這一排縮圖要用的資料，寫成字串：不相干的設定改了就不用整排重畫 */
export function thumbKey(t: Totem, part: Part, field: string): string {
  const out: Record<string, unknown> = { colors: t.colors };
  for (const k of SHOWN[part]) out[k] = t[k];
  out[part] = { ...t[part], [field]: undefined };
  return JSON.stringify(out);
}
export function drawPart(
  ctx: CanvasRenderingContext2D,
  key: Partial<Look>,
  part: Part,
  field: string,
  value: string,
  look: LookId,
): void {
  const t = { ...EMPTY, ...key, [part]: { ...EMPTY[part], ...key[part], [field]: value } } as Totem;
  if (part === 'gear') {
    const id = t.gear.id as GearId | 'none';
    paint(
      ctx,
      id === 'none' ? [] : GEAR[id]({ main: t.gear.main, trim: t.gear.trim }),
      t.colors,
      look,
    );
  } else if (part === 'base') {
    const motif = t.base.motif === 'none' ? [] : glyph(t.base.emblem);
    paint(ctx, BASES[t.base.id]({ main: t.base.main, trim: t.base.trim, motif }), t.colors, look);
  } else paint(ctx, stack(t), t.colors, look);
}
/** 整個圖騰（範例、留下來的）：直的 */
export const TALL = Math.round((THUMB * 4) / 3);
export const drawWhole = (ctx: CanvasRenderingContext2D, t: Totem): void =>
  paint(ctx, stack(t), t.colors, 'whole', t.frame.mirror, TALL);
