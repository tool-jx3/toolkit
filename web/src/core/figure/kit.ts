/** 畫衣服共用的：顏色、一件衣服有哪幾塊、袖子、皺褶、鈕扣 */

import { bar, dark, fill, group, light, pair } from '@/core/flat/draw';
import type { Colors as HeadColors } from '@/core/flat/parts';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle } from '@/core/vector/kit';
import { type Body, cel, type Ease, type Limb, shadeSide, thick, trunk, widthAt } from './body';

/** 頭用的顏色以外，全身多出來的 */
export const MORE_COLORS = [
  'outer',
  'outer2',
  'bottom',
  'bottom2',
  'shoes',
  'socks',
  'metal',
  'item',
] as const;
export type MoreColorId = (typeof MORE_COLORS)[number];
export type Colors = HeadColors & Record<MoreColorId, string>;

export interface Garment {
  /** 身體後面看得到的那一塊（外套的裡面、披風） */
  back?: Shape[];
  body: Shape[];
  /** 疊在最外面的領子 */
  collar?: Shape[];
  /** 一隻手的袖子 */
  sleeve?: (arm: Limb, side: 1 | -1) => Shape[];
  /** 下襬到哪裡（沒紮進去的上衣要蓋住褲頭） */
}
export interface SleeveSpec {
  /** 到哪裡：1＝手肘、2＝手腕 */
  to: number;
  /** 上面、中間、尾端比手臂粗多少 */
  more?: readonly [number, number, number];
  color: string;
  /** 袖口：多長（t）、顏色 */
  cuff?: readonly [number, string];
  /** 泡泡袖：肩膀鼓起來多少 */
  puff?: number;
  stripes?: readonly [string, number][];
}
/** 袖子的粗細 */
export function sleeveWidth(
  b: Body,
  s: Pick<SleeveSpec, 'to' | 'more' | 'puff'>,
): (t: number) => number {
  const [p, q, r] = s.more ?? [14, 14, 14];
  const w = thick([0, b.arm[0] + p], [1, b.arm[1] + q], [2, b.arm[2] + r]);
  const end = thick([0, p], [s.to * 0.5, (p + q) / 2], [s.to, r]);
  const own = (t: number): number =>
    s.to <= 1.2
      ? w(Math.min(t, 1)) - (t <= 1 ? 0 : 0) + (end(t) - (t <= 1 ? p + (q - p) * t : q))
      : w(t);
  if (!s.puff) return own;
  return (t) => own(t) + s.puff! * Math.sin(Math.min(1, Math.max(0, t / s.to)) * Math.PI) ** 0.7;
}
export function sleeve(b: Body, arm: Limb, s: SleeveSpec): Shape[] {
  const w = sleeveWidth(b, s);
  const from = 0;
  const d = arm.path(from, s.to, w);
  const deep = dark(s.color, 0.17);
  const mid = arm.at(1);
  return [
    ...cel(d, s.color, [
      fill(arm.shade(from, s.to, w), deep),
      ...(s.to > 1.3
        ? [
            group(
              [
                bar(
                  `M${num(-w(1) / 2)} -14L${num(w(1) * 0.1)} 4M${num(-w(1) / 2)} 22L${num(w(1) * 0.02)} 16`,
                  deep,
                  6,
                ),
              ],
              {
                x: mid.x,
                y: mid.y,
                rotate: mid.turn,
              },
            ),
          ]
        : []),
      ...(s.stripes ?? []).map(([color, t]) =>
        fill(
          arm.path(t, t + 0.055, (v) => w(v) + 12),
          color,
        ),
      ),
    ]),
    ...(s.cuff
      ? cel(
          arm.path(s.to - s.cuff[0], s.to + 0.01, (t) => w(t) + 7),
          s.cuff[1],
          [
            fill(
              arm.shade(s.to - s.cuff[0], s.to + 0.02, (t) => w(t) + 7),
              dark(s.cuff[1], 0.17),
            ),
          ],
        )
      : []),
  ];
}
/** 貼著身體的上衣：外形加右側的陰影、胸部與腰的皺褶 */
export function shirtBody(
  b: Body,
  y1: number,
  ease: Ease,
  color: string,
  inside: readonly Shape[] = [],
  o: { neck?: number; hem?: Parameters<typeof trunk>[3]; folds?: boolean } = {},
): Shape[] {
  const deep = dark(color, 0.17);
  return cel(trunk(b, y1, ease, o.hem, o.neck), color, [
    shadeSide(b, b.shoulder, y1, ease, deep, 0.52),
    ...(o.folds === false ? [] : folds(b, deep)),
    ...inside,
  ]);
}
/** 胸下與腰上的皺褶 */
export function folds(b: Body, color: string): Shape[] {
  const w = b.wChest;
  const under = b.bust + 58;
  return [
    ...(b.curve > 0.3
      ? pair([
          bar(
            `M${num(w * 0.12)} ${num(under)}Q${num(w * 0.5)} ${num(under + 26 * b.curve)} ${num(w * 0.92)} ${num(under - 22)}`,
            color,
            7,
          ),
        ])
      : []),
    ...pair([
      bar(
        `M${num(widthAt(b, b.waist) * 1.05)} ${num(b.waist - 60)}Q${num(b.wWaist * 0.7)} ${num(b.waist - 34)} ${num(b.wWaist * 0.42)} ${num(b.waist - 40)}M${num(b.wWaist * 1.05)} ${num(b.waist - 12)}Q${num(b.wWaist * 0.76)} ${num(b.waist + 4)} ${num(b.wWaist * 0.56)} ${num(b.waist)}`,
        color,
        6,
      ),
    ]),
  ];
}
/** 開口露出來的脖子與胸口：u＝圓領、v＝V 領；deep 是比鎖骨低多少 */
export function opening(
  b: Body,
  kind: 'u' | 'v' | 'square',
  deep: number,
  c: Colors,
  wide = 10,
): Shape[] {
  const w = b.wNeck + wide;
  const y = b.neck - 10;
  const low = b.neck + 26 + deep;
  const d =
    kind === 'v'
      ? `M${num(-w)} ${num(y)}L0 ${num(low)}L${num(w)} ${num(y)}Z`
      : kind === 'u'
        ? `M${num(-w)} ${num(y)}C${num(-w)} ${num(low + 6)} ${num(w)} ${num(low + 6)} ${num(w)} ${num(y)}Z`
        : `M${num(-w)} ${num(y)}L${num(-w * 0.9)} ${num(low)}H${num(w * 0.9)}L${num(w)} ${num(y)}Z`;
  return [fill(d, c.skin, 3)];
}
export const buttons = (x: number, ys: readonly number[], color: string, r = 8): Shape[] =>
  ys.map((y) => circle(x, y, r, { fill: color }));
/** 一排等距的高度 */
export const rows = (from: number, to: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(1, n - 1));
/** 襯衫領：左右兩片 */
export const shirtCollar = (b: Body, color: string, size = 1): Shape[] => {
  const w = b.wNeck + 8;
  const y = b.neck;
  const s = size;
  return pair([
    fill(
      `M${num(w - 4)} ${num(y - 34)}L2 ${num(y + 34)}L${num(38 * s)} ${num(y + 34 + 46 * s)}L${num(w + 22 * s)} ${num(y + 6)}Z`,
      color,
      6,
    ),
    bar(
      `M4 ${num(y + 36)}L${num(38 * s)} ${num(y + 34 + 46 * s)}L${num(w + 20 * s)} ${num(y + 8)}`,
      dark(color, 0.16),
      4,
    ),
  ]);
};
/** 立領 */
export const standCollar = (b: Body, color: string, high = 46, open = 0): Shape[] => {
  const w = b.wNeck + 9;
  const y = b.neck + 12;
  return open
    ? pair([
        fill(
          `M${num(w)} ${num(y - high)}Q${num(w * 0.6)} ${num(y - high + 14)} ${num(open)} ${num(y - high + 18)}L${num(open)} ${num(y + 22)}Q${num(w * 0.7)} ${num(y + 18)} ${num(w + 8)} ${num(y)}Z`,
          color,
          5,
        ),
      ])
    : [
        fill(
          `M${num(-w)} ${num(y - high)}Q0 ${num(y - high + 30)} ${num(w)} ${num(y - high)}L${num(w + 8)} ${num(y)}Q0 ${num(y + 48)} ${num(-w - 8)} ${num(y)}Z`,
          color,
          5,
        ),
        bar(
          `M${num(-w - 6)} ${num(y + 2)}Q0 ${num(y + 46)} ${num(w + 6)} ${num(y + 2)}`,
          dark(color, 0.2),
          5,
        ),
      ];
};
/** 西裝領（駁領）：右半邊 */
export const lapel = (b: Body, color: string, low: number, wide = 1): Shape[] => {
  const w = b.wNeck + 6;
  const y = b.neck - 6;
  const x = b.wChest * 0.62 * wide;
  return pair([
    fill(
      `M${num(w - 2)} ${num(y - 26)}C${num(w + 26)} ${num(y + 6)} ${num(x - 8)} ${num(y + 60)} ${num(x)} ${num(b.shoulder + 90)}L${num(x - 30)} ${num(b.shoulder + 110)}L${num(x - 20)} ${num(b.shoulder + 134)}L8 ${num(low)}C${num(16)} ${num(low - 130)} ${num(w * 0.6)} ${num(y + 90)} ${num(w - 2)} ${num(y - 26)}Z`,
      color,
      5,
    ),
    bar(
      `M${num(x - 30)} ${num(b.shoulder + 110)}L${num(w * 0.72)} ${num(b.shoulder + 72)}`,
      dark(color, 0.22),
      4,
    ),
  ]);
};
export { bar, dark, fill, group, light, pair };

/** 垂下來的寬袖子（和服、羽織）：不管手怎麼擺，都從前臂往下垂 */
export function hangingSleeve(
  b: Body,
  arm: Limb,
  color: string,
  trim: string,
  long: number,
): Shape[] {
  const [p, q] = [arm.at(0.98), arm.at(1.74)];
  const [l, r] = p.x < q.x ? [p, q] : [q, p];
  const pad = b.arm[1] * 0.5 + 12;
  const flat = Math.min(1, Math.abs(q.x - p.x) / (b.fore * 0.6));
  const x0 = l.x - pad;
  const x1 = r.x + pad;
  const low = Math.max(p.y, q.y) + long * (0.42 + 0.4 * flat);
  const k = 26;
  const d = `M${num(x0)} ${num(l.y)}L${num(x1)} ${num(r.y)}L${num(x1 + 10)} ${num(low - k)}Q${num(x1 + 10)} ${num(low)} ${num(x1 - k)} ${num(low)}Q${num((x0 + x1) / 2)} ${num(low + 16)} ${num(x0 + k)} ${num(low)}Q${num(x0 - 10)} ${num(low)} ${num(x0 - 10)} ${num(low - k)}Z`;
  const mid = x0 + (x1 - x0) * 0.6;
  return cel(d, color, [
    fill(
      `M${num(mid)} -9999L${num(mid + 14)} ${num(low + 60)}H${num(x1 + 99)}V-9999Z`,
      dark(color, 0.17),
    ),
    bar(
      `M${num(x0 - 40)} ${num(low - 14)}Q${num((x0 + x1) / 2)} ${num(low + 4)} ${num(x1 + 40)} ${num(low - 14)}`,
      trim,
      30,
    ),
  ]);
}
