/** 道具卡：礦石的圖加上名字、稀有度、資料與說明。三種樣子，都是向量圖（圖片的部分除外）。 */
import {
  estimateTextWidth,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  fitSize,
  line,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { CardStyle, Gem } from './model';
import { CREDIT } from './strings';

export interface CardInput {
  gem: Gem;
  style: CardStyle;
  color: string;
  maker: string;
  image: CanvasImageSource | null;
}
/** 卡片裡放圖的地方（px）；圖要用同樣的比例拍 */
export const CARD_IMAGE: Record<
  CardStyle,
  { x: number; y: number; w: number; h: number; back: readonly [string, string] | null }
> = {
  label: { x: 40, y: 40, w: 720, h: 560, back: ['#fbf8f0', '#e6dfcf'] },
  page: { x: 60, y: 150, w: 680, h: 520, back: null },
  night: { x: 0, y: 0, w: 800, h: 670, back: null },
};
const W = 800;
const H = 1120;

const facts = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 5)
    .map((l) => {
      const m = /^([^：:]{1,8})[：:]\s*(.*)$/.exec(l);
      return m ? { k: m[1] as string, v: m[2] as string } : { k: '', v: l };
    });
const stars = (n: number, x: number, y: number, r: number, on: string, off: string): Shape[] =>
  n
    ? Array.from({ length: 5 }, (_, i) =>
        path(polygon(star(x + i * r * 2.5, y, r, 5, 0.45)), { fill: i < n ? on : off }),
      )
    : [];

export function cardPicture({ gem, style, color, maker, image }: CardInput): Picture {
  const box = CARD_IMAGE[style];
  const name = gem.name.trim() || '沒有名字的礦石';
  const rows = facts(gem.facts);
  const dark = style === 'night';
  const ink = dark ? '#f3efff' : '#2c2620';
  const soft = dark ? alpha('#ffffff', 0.68) : '#7a6f60';
  const picture: Shape[] = image
    ? [{ type: 'image', source: image, x: box.x, y: box.y, w: box.w, h: box.h }]
    : [];
  const say = (y: number, x: number, w: number, max: number, size = 26): Shape[] =>
    wrapEstimated(gem.text.trim(), size, w)
      .slice(0, max)
      .map((l, i) => text(l, x, y + i * size * 1.62, size, { fill: ink }));
  const table = (x: number, y: number, w: number, step: number): Shape[] =>
    rows.flatMap((r, i) => {
      const yy = y + i * step;
      const kw = r.k ? Math.max(92, estimateTextWidth(r.k, 22) + 24) : 0;
      return [
        ...(r.k
          ? [text(r.k, x, yy, 22, { fill: dark ? mix(color, '#ffffff', 0.6) : color, weight: 700 })]
          : []),
        text(r.v, x + kw, yy, fitSize(r.v, 25, w - kw, 14), { fill: ink }),
      ];
    });
  const items: Shape[] = [];

  if (style === 'label') {
    items.push(rect(0, 0, W, H, { fill: '#f5efe2' }));
    items.push(rect(box.x, box.y, box.w, box.h, { fill: '#ffffff' }), ...picture);
    items.push(rect(box.x, box.y, box.w, box.h, { stroke: '#b9ab91', width: 2 }));
    const y = 636;
    items.push(rect(40, y, 720, H - y - 40, { fill: '#fffdf7', stroke: '#8c7d64', width: 3 }));
    items.push(rect(50, y + 10, 700, H - y - 60, { stroke: '#c9bda6', width: 1.5 }));
    const no = gem.no.trim();
    const nw = no ? estimateTextWidth(`No. ${no}`, 26) + 20 : 0;
    if (no)
      items.push(
        text(`No. ${no}`, 726, y + 58, 26, {
          fill: color,
          anchor: 'end',
          family: PICTURE_SERIF,
          weight: 700,
        }),
      );
    items.push(
      text(name, 74, y + 58, fitSize(name, 46, 640 - nw), {
        fill: ink,
        weight: 700,
        family: PICTURE_SERIF,
      }),
    );
    if (gem.sub.trim())
      items.push(
        text(gem.sub.trim(), 74, y + 104, fitSize(gem.sub, 24, 420), {
          fill: soft,
          family: PICTURE_SERIF,
        }),
      );
    items.push(...stars(gem.rarity, 610, y + 104, 11, '#c9962c', '#e3d9c4'));
    items.push(line(74, y + 132, 726, y + 132, { stroke: '#c9bda6', width: 1.5 }));
    items.push(...table(74, y + 162, 650, 36));
    const top = y + 162 + rows.length * 36 + 10;
    items.push(
      ...say(top + 6, 74, 652, Math.max(0, Math.floor((H - 76 - (maker ? 26 : 0) - top) / 39)), 24),
    );
    if (maker) items.push(text(maker, 726, H - 66, 20, { fill: soft, anchor: 'end' }));
  } else if (style === 'page') {
    items.push(rect(0, 0, W, H, { fill: '#f1e6cf' }));
    items.push(
      rect(0, 0, W, H, {
        fill: {
          kind: 'radial',
          x: 400,
          y: 520,
          r: 760,
          stops: [
            [0, alpha('#fff8e6', 0.95)],
            [0.7, alpha('#f1e6cf', 0.4)],
            [1, alpha('#b7986a', 0.5)],
          ],
        },
      }),
    );
    for (const d of [24, 34])
      items.push(
        rect(d, d, W - d * 2, H - d * 2, {
          stroke: alpha('#6b4d2c', d === 24 ? 0.8 : 0.35),
          width: d === 24 ? 3 : 1.5,
        }),
      );
    items.push(
      text(name, 400, 84, fitSize(name, 54, 560), {
        fill: ink,
        anchor: 'middle',
        weight: 700,
        family: PICTURE_SERIF,
      }),
    );
    if (gem.sub.trim())
      items.push(
        text(gem.sub.trim(), 400, 132, fitSize(gem.sub, 24, 600), {
          fill: soft,
          anchor: 'middle',
          family: PICTURE_SERIF,
        }),
      );
    items.push({
      type: 'circle',
      x: 400,
      y: 410,
      r: 255,
      fill: radial(400, 410, 255, [0, alpha(color, 0.26)], [1, alpha(color, 0)]),
    });
    items.push({
      type: 'circle',
      x: 400,
      y: 410,
      r: 246,
      stroke: alpha('#6b4d2c', 0.35),
      width: 1.5,
      dash: [4, 7],
    });
    items.push(...picture);
    if (gem.no.trim())
      items.push(
        text(`第 ${gem.no.trim()} 號`, 70, 84, 24, {
          fill: color,
          weight: 700,
          family: PICTURE_SERIF,
        }),
      );
    if (gem.rarity) {
      items.push(...stars(gem.rarity, 346, 692, 11, '#b5812a', '#d9c7a2'));
      items.push(text(CREDIT[gem.rarity] ?? '', 400, 722, 20, { fill: soft, anchor: 'middle' }));
    }
    items.push(line(80, 748, 720, 748, { stroke: alpha('#6b4d2c', 0.5), width: 1.5 }));
    items.push(...table(80, 782, 640, 38));
    const top = 782 + rows.length * 38 + 8;
    items.push(
      ...say(top, 80, 640, Math.max(0, Math.floor((H - 66 - (maker ? 22 : 0) - top) / 42.1)), 26),
    );
    if (maker) items.push(text(maker, 720, H - 62, 20, { fill: soft, anchor: 'end' }));
  } else {
    const deep = mix(color, '#07060f', 0.86);
    items.push(rect(0, 0, W, H, { fill: deep }));
    items.push(
      rect(0, 0, W, H, {
        fill: {
          kind: 'radial',
          x: 400,
          y: 350,
          r: 600,
          stops: [
            [0, alpha(mix(color, '#ffffff', 0.12), 0.6)],
            [0.55, alpha(color, 0.18)],
            [1, alpha(color, 0)],
          ],
        },
      }),
    );
    items.push(...picture);
    items.push(
      rect(0, 460, W, H - 460, {
        fill: {
          kind: 'linear',
          x1: 0,
          y1: 460,
          x2: 0,
          y2: 670,
          stops: [
            [0, alpha(deep, 0)],
            [1, deep],
          ],
        },
      }),
    );
    items.push(
      rect(22, 22, W - 44, H - 44, { stroke: alpha('#ffffff', 0.5), width: 2, radius: 22 }),
    );
    items.push(
      rect(32, 32, W - 64, H - 64, { stroke: alpha('#ffffff', 0.18), width: 1.5, radius: 15 }),
    );
    items.push(
      text(name, 66, 660, fitSize(name, 60, 520), {
        fill: ink,
        weight: 700,
        family: PICTURE_SERIF,
      }),
    );
    if (gem.no.trim())
      items.push(
        text(`No. ${gem.no.trim()}`, 734, 656, 28, {
          fill: mix(color, '#ffffff', 0.6),
          anchor: 'end',
          family: PICTURE_SERIF,
        }),
      );
    if (gem.sub.trim())
      items.push(
        text(gem.sub.trim(), 68, 712, fitSize(gem.sub, 25, 440), {
          fill: soft,
          family: PICTURE_SERIF,
        }),
      );
    items.push(...stars(gem.rarity, 624, 712, 11, '#ffd66b', alpha('#ffffff', 0.18)));
    items.push(line(66, 742, 734, 742, { stroke: alpha('#ffffff', 0.25), width: 1.5 }));
    items.push(...table(68, 776, 660, 36));
    const top = 776 + rows.length * 36 + 8;
    items.push(
      ...say(top, 68, 664, Math.max(0, Math.floor((H - 62 - (maker ? 22 : 0) - top) / 38.9)), 24),
    );
    if (maker) items.push(text(maker, 734, H - 58, 19, { fill: soft, anchor: 'end' }));
  }
  return { width: W, height: H, items };
}
/** 說明放不下時，卡片上只印得下幾行 */
export const cardOverflows = (gem: Gem, style: CardStyle, maker: string): boolean => {
  const n = facts(gem.facts).length;
  const [size, w, top] =
    style === 'label'
      ? [24, 652, 636 + 162 + n * 36 + 10]
      : style === 'page'
        ? [26, 640, 782 + n * 38 + 8]
        : [24, 664, 776 + n * 36 + 8];
  const room = Math.floor(
    (H - (style === 'label' ? 76 : 64) - (maker ? 24 : 0) - top) / (size * 1.62),
  );
  return wrapEstimated(gem.text.trim(), size, w).length > Math.max(0, room);
};
