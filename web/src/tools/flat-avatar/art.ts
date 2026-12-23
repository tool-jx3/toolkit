/** 把零件疊成一個人，再放進圓框裡。規格：docs/refactor/specs/flat-avatar.md */
import type { Picture, Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { group, silhouette } from './draw';
import { brows, ears, eyes, facePath, marks, mouth } from './face';
import { backHair, bangs, braids, innerHair, sides, tops } from './hair';
import type { Avatar, Sticker, Style } from './model';
import { SIZE } from './model';
import type { ShapeId } from './parts';
import { stickerShapes } from './stickers';
import { clothes, facewear, gear, halo, hand, hatBack, hatFront, horns, neckwear } from './wear';

/** 自己放的圖 */
export interface StickerImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  /** 同樣大小的單色剪影（白邊用；沒有就不畫白邊） */
  tint?: (color: string) => CanvasImageSource;
}
export type StickerImages = ReadonlyMap<string, StickerImage>;

/** 一個人（中心是臉，還沒放大） */
export function figure(a: Avatar, dotted: boolean): Shape[] {
  const { look, colors: c, frame } = a;
  const t = frame.turn / 100;
  /* 口罩在瀏海下面，其他的在上面 */
  const front = look.wear !== 'mask' && look.wear !== 'blackmask';
  const blind = look.wear === 'blindfold';
  const wear = facewear(look, c, t);
  return [
    ...hatBack(look, c),
    ...backHair(look, c, dotted),
    ...innerHair(look, c),
    ...clothes(look, c, dotted),
    ...neckwear(look, c),
    ...braids(look, c),
    ...ears(look, c),
    { type: 'path', d: facePath(look.face, t * 26), fill: c.skin },
    ...marks(look, c, t, true),
    ...mouth(look, c, t),
    ...(blind ? [] : eyes(look, c, t, frame.eyeSize / 100, false)),
    ...marks(look, c, t, false),
    ...(front ? [] : wear),
    ...horns(look, c),
    ...sides(look, c),
    ...tops(look, c),
    group(bangs(look, c, dotted), { x: t * 12, y: -8 }),
    ...(blind ? [] : eyes(look, c, t, frame.eyeSize / 100, true)),
    ...brows(look, c, t),
    ...(front && look.wear !== 'fox' ? wear : []),
    ...gear(look, c),
    ...hatFront(look, c, dotted),
    ...(look.wear === 'fox' ? wear : []),
    ...halo(look, c),
  ];
}

/** 框的外形（中心在圖的中央）；inset 往內縮 */
export function shapePath(shape: ShapeId, inset: number): string {
  const m = SIZE / 2;
  const r = m - 2 - inset;
  const at = (pts: readonly (readonly [number, number])[]) =>
    `M${pts.map(([x, y]) => `${num(m + x * r)} ${num(m + y * r)}`).join('L')}Z`;
  switch (shape) {
    case 'circle':
      return `M${num(m - r)} ${m}A${num(r)} ${num(r)} 0 1 1 ${num(m + r)} ${m}A${num(r)} ${num(r)} 0 1 1 ${num(m - r)} ${m}Z`;
    case 'square': {
      const k = Math.max(20, 130 - inset);
      const [a, b] = [num(m - r), num(m + r)];
      const [p, q] = [num(m - r + k), num(m + r - k)];
      return `M${p} ${a}H${q}Q${b} ${a} ${b} ${p}V${q}Q${b} ${b} ${q} ${b}H${p}Q${a} ${b} ${a} ${q}V${p}Q${a} ${a} ${p} ${a}Z`;
    }
    case 'hex':
      return at(
        [-90, -30, 30, 90, 150, 210].map(
          (d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)] as const,
        ),
      );
    case 'shield': {
      const p = (x: number, y: number) => `${num(m + x * r)} ${num(m + y * r)}`;
      return `M${p(-0.9, -0.88)}Q${p(-0.4, -0.84)} ${p(0, -1)}Q${p(0.4, -0.84)} ${p(0.9, -0.88)}V${num(m + 0.1 * r)}C${p(0.9, 0.56)} ${p(0.42, 0.86)} ${p(0, 1)}C${p(-0.42, 0.86)} ${p(-0.9, 0.56)} ${p(-0.9, 0.1)}Z`;
    }
    case 'none':
      return `M0 0H${SIZE}V${SIZE}H0Z`;
  }
}

function sticker(s: Sticker, edge: number, color: string, images: StickerImages): Shape[] {
  const at = { x: s.x, y: s.y, rotate: s.rotate };
  if (s.kind === 'image') {
    const img = s.image ? images.get(s.image.id) : undefined;
    if (!img) return [];
    const k = s.size / Math.max(img.width, img.height);
    const [w, h] = [img.width * k, img.height * k];
    const draw = (source: CanvasImageSource, dx = 0, dy = 0): Shape => ({
      type: 'image',
      source,
      x: -w / 2 + dx,
      y: -h / 2 + dy,
      w,
      h,
    });
    const tinted = edge && img.tint ? img.tint(color) : null;
    const around = tinted
      ? Array.from({ length: 20 }, (_, i) => {
          const a = (i / 20) * Math.PI * 2;
          return draw(tinted, Math.cos(a) * edge, Math.sin(a) * edge);
        })
      : [];
    return [group([...around, draw(img.source)], at)];
  }
  const items = stickerShapes(s);
  const scale = s.size / 100;
  return [
    group([...(edge ? silhouette(items, color, edge / scale) : []), ...items], { ...at, scale }),
  ];
}

const NO_IMAGES: StickerImages = new Map();
export function avatarPicture(a: Avatar, style: Style, images: StickerImages = NO_IMAGES): Picture {
  const { frame, colors: c } = a;
  const ring = style.shape === 'none' ? 0 : style.ring;
  const person = figure(a, style.dots);
  const scale = frame.zoom / 100;
  const at = { x: frame.x, y: frame.y, rotate: frame.tilt, scale, mirror: frame.mirror };
  const edge = style.edge;
  const h = a.hand;
  const palm = hand(h.kind, h.glove ? c.gear2 : c.skin, c.cloth);
  const small = edge * 0.75;
  const put = (behind: boolean) =>
    a.stickers.filter((s) => s.behind === behind).flatMap((s) => sticker(s, small, c.edge, images));
  const inner = shapePath(style.shape, ring);
  return {
    width: SIZE,
    height: SIZE,
    items: [
      ...(style.clear
        ? []
        : [{ type: 'path', d: shapePath(style.shape, 0), fill: ring ? c.ring : c.back } as Shape]),
      group(
        [
          ...(style.clear || !ring ? [] : [{ type: 'path', d: inner, fill: c.back } as Shape]),
          ...put(true),
          ...(edge ? [group(silhouette(person, c.edge, edge / scale), at)] : []),
          group(person, at),
          ...(palm.length
            ? [
                group(
                  [...(edge ? silhouette(palm, c.edge, (small / h.size) * 100) : []), ...palm],
                  {
                    x: h.x,
                    y: h.y,
                    rotate: h.rotate,
                    scale: h.size / 100,
                    mirror: h.mirror,
                  },
                ),
              ]
            : []),
          ...put(false),
        ],
        { clip: inner },
      ),
      ...(style.clear && ring
        ? [
            {
              type: 'path',
              d: shapePath(style.shape, ring / 2),
              stroke: c.ring,
              width: ring,
            } as Shape,
          ]
        : []),
    ],
  };
}
