/** 內建外框畫出來：底色 → 小亮點 → 環 → 葉子 → 圖案 → 飄的東西 → 字牌。圓心 (0, 0)、半徑 500 是圖的邊。 */
import type { Shape } from '@/core/vector';
import { estimateTextWidth } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import { arcText, circle, createRandom, lightness, path, radial } from '@/core/vector/kit';
import { deep, leaf, pale } from '@/core/vector/motifs';
import { bandShapes } from './bands';
import {
  FONTS,
  type FontId,
  type LabelId,
  type OrnamentId,
  ornament,
  type RingLook,
} from './looks';
import { annulus, arc, at, degrees, disc, EDGE, howMany, sector } from './polar';

export interface RingLabel {
  label: LabelId;
  labelText: string;
  labelFont: FontId;
  labelSize: number;
}
export const NO_LABEL: RingLabel = {
  label: 'none',
  labelText: '',
  labelFont: 'sans',
  labelSize: 60,
};
interface Slot {
  angle: number;
  size: number;
  id: OrnamentId;
}
const FAMILY = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

/** 環外緣的半徑、中線、圖案的中心線（不超出圖） */
export function radii(d: Pick<RingLook, 'inset' | 'width' | 'band' | 'spread' | 'ornSize'>) {
  const outer = EDGE - d.inset;
  const mid = outer - (d.band === 'none' ? 0.5 * d.ornSize : d.width / 2);
  return { outer, mid, inner: outer - d.width };
}
/** 頭像裁成多大的圓（直徑佔圖的 %）：藏在環的下面；底色蓋滿或往裡面淡掉時一直鋪到邊 */
export function madeOpening(d: RingLook): number {
  if (d.ground !== 'none') return 100;
  const { mid } = radii(d);
  return Math.round(((mid * 2) / (EDGE * 2)) * 1000) / 10;
}

/** 一叢：中間最大，往兩邊越來越小，挨著排 */
function cluster(center: number, sizes: readonly number[], d: RingLook, r: number): Slot[] {
  const two = d.two === 'none' ? d.one : d.two;
  const slots: Slot[] = [{ angle: center, size: sizes[0]! * d.ornSize, id: d.one }];
  for (const side of [-1, 1]) {
    let angle = center;
    let before = sizes[0]!;
    for (const [i, s] of sizes.slice(1).entries()) {
      angle += side * degrees(((before + s) / 2) * d.ornSize * 0.86, r);
      slots.push({ angle, size: s * d.ornSize, id: i % 2 ? d.one : two });
      before = s;
    }
  }
  return slots;
}
export function slotsOf(d: RingLook, r: number): Slot[] {
  const two = d.two === 'none' ? d.one : d.two;
  const even = (n: number, odd: number, wide = 1): Slot[] =>
    Array.from({ length: n }, (_, i) => ({
      angle: (360 * i) / n + d.turn,
      size: d.ornSize * (i % 2 ? odd : wide),
      id: i % 2 ? two : d.one,
    }));
  switch (d.spread) {
    case 'none':
      return [];
    case 'wreath':
      return even(howMany(r, d.ornSize * 0.78, 2), 0.66);
    case 'spaced':
      return even(12, 0.86);
    case 'compass':
      return even(8, 0.56);
    case 'bottom':
      return cluster(180 + d.turn, [1, 0.72, 0.5, 0.34], d, r);
    case 'top':
      return cluster(d.turn, [1, 0.62, 0.4], d, r);
    case 'sides':
      return [90, 270].flatMap((a) => cluster(a + d.turn, [1, 0.52, 0.34], d, r));
    case 'diagonal':
      return [
        ...cluster(225 + d.turn, [1, 0.7, 0.48, 0.32], d, r),
        ...cluster(45 + d.turn, [0.72, 0.46, 0.3], d, r),
      ];
    case 'crescent':
      return cluster(180 + d.turn, [1, 0.84, 0.7, 0.57, 0.46, 0.37, 0.29], d, r);
  }
}

function labelShapes(
  d: RingLook,
  l: RingLabel,
  r: number,
): { items: Shape[]; from: number; to: number } | null {
  const t = l.labelText.trim();
  if (l.label === 'none' || !t) return null;
  const [, family, weight] = FONTS[l.labelFont];
  const h = l.labelSize * 1.5;
  const c = Math.min(r, EDGE - 8 - h / 2);
  /* 最多半圈，太長字會縮小 */
  const wide = Math.min(170, degrees(estimateTextWidth(t, l.labelSize) * 1.2, c));
  const center = l.label === 'top' ? 0 : 180;
  const half = wide / 2 + degrees(h * 0.55, c);
  const [from, to] = [center - half, center + half];
  const ink = lightness(d.main) > 0.62 ? deep(d.main, 0.72) : '#ffffff';
  const plate = sector(c + h / 2, c - h / 2, from, to);
  return {
    from,
    to,
    items: [
      path(plate, { stroke: deep(d.main, 0.4), width: 9, join: 'round' }),
      path(plate, { fill: d.main, stroke: d.main, width: 3, join: 'round' }),
      path(arc(c + h * 0.37, from + 1.5, to - 1.5) + arc(c - h * 0.37, from + 1.5, to - 1.5), {
        stroke: pale(d.main, 0.5),
        width: 2.5,
        cap: 'round',
      }),
      path([from, to].map((a) => twinklePath(...at(a, c), h * 0.42, 0.22)).join(''), {
        fill: d.accent,
      }),
      ...arcText(t, 0, 0, c, l.labelSize, {
        at: center === 0 ? -90 : 90,
        span: wide,
        fill: ink,
        family: `"${family}", ${FAMILY}`,
        weight,
      }),
    ],
  };
}

export function ringShapes(d: RingLook, l: RingLabel = NO_LABEL): Shape[] {
  const { outer, mid, inner } = radii(d);
  const items: Shape[] = [];
  if (d.ground === 'solid')
    /* 往外多畫一點，正方形的圖四個角也蓋得到 */
    items.push(path(annulus(EDGE * 1.5, inner + d.width * 0.12), { fill: d.groundColor }));
  if (d.ground === 'fade') {
    const clear = `${d.groundColor}00`;
    const start = Math.max(0.2, (inner - 130) / (EDGE * 1.5));
    items.push(
      path(annulus(EDGE * 1.5, start * EDGE * 1.5), {
        fill: radial(
          0,
          0,
          EDGE * 1.5,
          [0, clear],
          [start, clear],
          [inner / (EDGE * 1.5), `${d.groundColor}b0`],
          [outer / (EDGE * 1.5), d.groundColor],
          [1, d.groundColor],
        ),
      }),
    );
  }
  if (d.glitter) {
    const r = createRandom('glitter');
    let stars = '';
    let dots = '';
    for (let i = 0; i < d.glitter; i++) {
      const p = at((i * 137.508) % 360, EDGE - 12 - r.next() ** 1.3 * (d.width + d.inset + 110));
      if (i % 3) dots += disc(r.range(2, 5), ...p);
      else stars += twinklePath(...p, r.range(9, 24), 0.18);
    }
    items.push(path(dots, { fill: d.sub, opacity: 0.9 }), path(stars, { fill: d.accent }));
  }
  items.push(...bandShapes(d.band, outer, d.width, d));

  const label = labelShapes(d, l, mid);
  const clear = (angle: number, size: number): boolean => {
    if (!label) return true;
    const center = (label.from + label.to) / 2;
    const off = Math.abs(((((angle - center) % 360) + 540) % 360) - 180);
    return off > (label.to - label.from) / 2 + degrees(size * 0.42, mid);
  };
  const slots = slotsOf(d, mid)
    .filter((s) => clear(s.angle, s.size))
    .sort((a, b) => a.size - b.size);
  /* 太大的圖案往裡面移，不會被圖邊切掉 */
  const place = (s: Slot) => at(s.angle, Math.min(mid, EDGE - 6 - s.size / 2));
  if (d.leaves)
    for (const s of slots) {
      const [x, y] = place(s);
      const len = s.size * 0.72;
      items.push({
        type: 'group',
        x,
        y,
        rotate: s.angle,
        items: [-24, 24, 156, 204].map((a) => ({
          type: 'group',
          rotate: a,
          items: leaf(len, d.leaf),
        })),
      });
    }
  for (const s of slots) {
    const [x, y] = place(s);
    const side = Math.sin((s.angle * Math.PI) / 180);
    const one = ornament(s.id, d, x, y, s.size, 0, side > 0.05);
    if (one) items.push(one);
  }
  if (d.drift !== 'none') {
    const r = createRandom(`drift-${d.drift}`);
    /* 從一叢的對面飄進來；沒有一叢時從右上 */
    const from =
      d.spread === 'bottom' || d.spread === 'crescent' ? 40 : d.spread === 'top' ? 140 : 75;
    for (let i = 0; i < d.driftCount; i++) {
      const u = (i + 0.5) / d.driftCount;
      const size = (1 - u * 0.62) * r.range(58, 86);
      const [x, y] = at(
        from + d.turn + (((i * 0.618034) % 1) - 0.5) * 96,
        inner - size * 0.2 - u * 105 - r.range(0, 22),
      );
      const one = ornament(d.drift, d, x, y, size, r.range(-40, 40), r.next() < 0.5);
      if (one) items.push(one);
    }
  }
  if (label) items.push(...label.items);
  return items;
}
/** 縮圖用：中間放一個灰色的人影，看得出是頭像框 */
export const dummy = (color: string): Shape[] => [
  circle(0, -70, 150, { fill: color }),
  path('M-270 420C-270 200 -140 110 0 110C140 110 270 200 270 420Z', { fill: color }),
];
