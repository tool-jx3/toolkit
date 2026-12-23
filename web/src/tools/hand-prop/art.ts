/** 立繪＋手與道具 → 一張圖 */
import { drawPicture, type Picture, type PictureFinish, type Shape } from '@/core/vector';
import { HEROINE_BOX, heroine } from '@/core/vector/heroine';
import { hand } from './hand';
import type { Ink } from './ink';
import type { HandDoc, Item } from './model';
import { drawProp, propOf } from './props';

type Bitmaps = ReadonlyMap<string, ImageBitmap>;
const LOOKS = [
  { hair: 'twin', hairColor: '#e58aa8', main: '#d94c73', sub: '#ffe3ec', charm: 'heart' },
  { hair: 'long', hairColor: '#3c3f63', main: '#3a62b8', sub: '#dfe9ff', charm: 'star' },
  { hair: 'bob', hairColor: '#e3b352', main: '#c98a1b', sub: '#fff2cf', charm: 'star' },
  { hair: 'pony', hairColor: '#6a9e6c', main: '#2f8059', sub: '#def3e4', charm: 'heart' },
] as const;
/** 範例是半身（手臂可以伸到圖的下面） */
export function samplePicture(n: number): Picture {
  const [w, h] = [HEROINE_BOX.right - HEROINE_BOX.left + 16, 430];
  return {
    width: w,
    height: h,
    items: [
      {
        type: 'group',
        clip: `M0 -60H${w}V${h}H0Z`,
        items: [
          {
            type: 'group',
            x: 8 - HEROINE_BOX.left,
            y: 338,
            items: heroine({ ...LOOKS[n % LOOKS.length]!, weapon: 'none' }),
          },
        ],
      },
    ],
  };
}
export interface Stage {
  width: number;
  height: number;
  /** 立繪在圖上的位置與大小 */
  x: number;
  y: number;
  w: number;
  h: number;
}
export function stageOf(d: HandDoc): Stage {
  const s = samplePicture(d.sample);
  const raw = d.image ?? s;
  const k = d.image ? 1 : 3;
  const [w, h] = [Math.round(raw.width * k), Math.round(raw.height * k)];
  const pad = Math.round((h * d.pad) / 100);
  return { width: w + pad * 2, height: h + pad * (d.foot ? 2 : 1), x: pad, y: pad, w, h };
}
/** 東西自己的單位 → 圖上的 px */
export const unitOf = (s: Stage, i: Item): number => (s.h * i.size) / 100000;
export const placeOf = (s: Stage, i: Item): [number, number] => [
  s.x + (s.w * i.x) / 1000,
  s.y + (s.h * i.y) / 1000,
];
export const inkOf = (d: HandDoc): Ink => ({
  line: d.auto ? '' : d.line,
  w: d.width / 10,
  shade: d.shade,
});

/** 一個東西（自己的單位、中心是握點） */
export function itemShapes(d: HandDoc, i: Item, images: Bitmaps): Shape[] {
  const ink = inkOf(d);
  const def = propOf(i.prop);
  const bmp = i.prop === 'image' && i.image ? images.get(i.image.id) : undefined;
  const prop: Shape[] = def
    ? drawProp(def, ink, i.main, i.sub)
    : bmp
      ? [
          {
            type: 'image',
            source: bmp,
            x: (-200 * bmp.width) / Math.max(bmp.width, bmp.height) / 2,
            y: (-200 * bmp.height) / Math.max(bmp.width, bmp.height) / 2,
            w: (200 * bmp.width) / Math.max(bmp.width, bmp.height),
            h: (200 * bmp.height) / Math.max(bmp.width, bmp.height),
          },
        ]
      : [];
  const k = i.propScale / 100;
  const placed: Shape[] = prop.length
    ? [{ type: 'group', x: i.propX, y: i.propY, rotate: i.propTurn, scale: k, items: prop }]
    : [];
  if (i.pose === 'none') return placed;
  const wide = def?.wide ? def.wide * k : bmp ? 24 * k : 10;
  const h = hand(
    {
      pose: i.pose,
      skin: d.skin,
      nail: d.nail,
      sleeve: d.sleeve,
      sleeveColor: d.sleeveColor,
      arm: i.arm,
    },
    ink,
    Math.min(120, wide),
  );
  return [...h.back, ...placed, ...h.front];
}
/** 有擦過的：先畫在自己的畫布上，把擦掉的地方挖空，再當成一張圖 */
const punched = new WeakMap<Item, { key: string; canvas: HTMLCanvasElement }>();
function erased(items: Shape[], i: Item, u: number, look: string): Shape[] {
  if (!i.erase.length || typeof document === 'undefined') return items;
  const R = i.arm > 130 ? 720 : 460;
  const res = Math.min(2600 / (R * 2), Math.max(0.5, u * 1.5));
  const key = `${look}|${res}`;
  const done = (canvas: HTMLCanvasElement): Shape[] => [
    { type: 'image', source: canvas, x: -R, y: -R, w: R * 2, h: R * 2 },
  ];
  const hit = punched.get(i);
  if (hit?.key === key) return done(hit.canvas);
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(R * 2 * res);
  const ctx = c.getContext('2d');
  if (!ctx) return items;
  drawPicture(ctx, {
    width: c.width,
    height: c.height,
    items: [{ type: 'group', x: R * res, y: R * res, scale: res, items }],
  });
  ctx.setTransform(res, 0, 0, res, R * res, R * res);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const e of i.erase) {
    ctx.lineWidth = e.r * 2;
    ctx.beginPath();
    ctx.moveTo(e.pts[0]!, e.pts[1]!);
    if (e.pts.length === 2) ctx.lineTo(e.pts[0]! + 0.01, e.pts[1]!);
    for (let n = 2; n < e.pts.length; n += 2) ctx.lineTo(e.pts[n]!, e.pts[n + 1]!);
    ctx.stroke();
  }
  punched.set(i, { key, canvas: c });
  return done(c);
}
const placedItem = (d: HandDoc, s: Stage, i: Item, images: Bitmaps): Shape => {
  const [x, y] = placeOf(s, i);
  const u = unitOf(s, i);
  const look = [
    d.skin,
    d.nail,
    d.sleeve,
    d.sleeveColor,
    d.auto,
    d.line,
    d.width,
    d.shade,
    i.image && images.has(i.image.id),
  ].join();
  return {
    type: 'group',
    x,
    y,
    rotate: i.turn,
    scale: u,
    mirror: i.mirror,
    items: erased(itemShapes(d, i, images), i, u, look),
  };
};
export function handPicture(d: HandDoc, images: Bitmaps, only = false): Picture {
  const s = stageOf(d);
  const bmp = d.image ? images.get(d.image.id) : undefined;
  const base: Shape[] = bmp
    ? [{ type: 'image', source: bmp, x: s.x, y: s.y, w: s.w, h: s.h }]
    : d.image
      ? []
      : [{ type: 'group', x: s.x, y: s.y, scale: 3, items: samplePicture(d.sample).items }];
  const of = (behind: boolean) =>
    d.items.filter((i) => i.behind === behind).map((i) => placedItem(d, s, i, images));
  return {
    width: s.width,
    height: s.height,
    items: only ? [...of(true), ...of(false)] : [...of(true), ...base, ...of(false)],
  };
}
/** 圖上的一點 → 東西自己的單位 */
export function toLocal(s: Stage, i: Item, px: number, py: number): [number, number] {
  const [x, y] = placeOf(s, i);
  const u = unitOf(s, i);
  const a = (-i.turn * Math.PI) / 180;
  const [dx, dy] = [(px - x) / u, (py - y) / u];
  const [rx, ry] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
  return [i.mirror ? -rx : rx, ry];
}
/** 輪廓往外推一圈（畫 32 個方向，再塗成一個顏色） */
function outlineCanvas(src: HTMLCanvasElement, d: number, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  for (const r of d > 12 ? [d, d * 0.55] : [d])
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      ctx.drawImage(src, Math.cos(a) * r, Math.sin(a) * r);
    }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}
/** 整張的描邊與底色 */
export const finishOf = (d: HandDoc): PictureFinish | undefined =>
  d.outline || d.backOn
    ? (ctx, scale) => {
        const src = ctx.canvas as HTMLCanvasElement;
        const [w, h] = [src.width, src.height];
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (d.outline) {
          const copy = document.createElement('canvas');
          copy.width = w;
          copy.height = h;
          copy.getContext('2d')!.drawImage(src, 0, 0);
          const width = Math.max(1, (d.outline / 1000) * stageOf(d).h * scale);
          const o = outlineCanvas(copy, width, d.outlineColor);
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(o, 0, 0);
          ctx.drawImage(copy, 0, 0);
        }
        if (d.backOn) {
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = d.back;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }
    : undefined;
