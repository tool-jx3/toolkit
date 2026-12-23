import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { fitSize, line, linear, mix, path, rect, shadow, text } from '@/core/vector/kit';
import type { JugDoc, Theme } from './model';
import type { Jugs, Step } from './rules';
import { goalText, jugName, pourText, ruleText, S } from './strings';

export const LOOK: Record<
  Theme,
  {
    bg: string;
    card: string;
    ink: string;
    soft: string;
    liquid: string;
    body: string;
    edge: string;
  }
> = {
  spring: {
    bg: '#d9e0d2',
    card: '#fbfaf2',
    ink: '#27332c',
    soft: '#5d6f62',
    liquid: '#4aa3c7',
    body: '#cf9a6b',
    edge: '#7a4b2a',
  },
  alchemy: {
    bg: '#2a2438',
    card: '#f1e7d3',
    ink: '#2f2438',
    soft: '#6e5f7c',
    liquid: '#9a4fc0',
    body: '#dfe8ea',
    edge: '#4a4458',
  },
  fuel: {
    bg: '#262a2c',
    card: '#e9ebe6',
    ink: '#23282a',
    soft: '#5c6669',
    liquid: '#d98a1f',
    body: '#8d989b',
    edge: '#3a4346',
  },
};
export const JUG = { w: 150, h: 250 };
/**
 * 一個容器，150 × 250：高度照容量（最大的滿格）；liquid 的底是 y = 236。
 * 液面：`level` 0～1
 */
export function jugShapes(
  theme: Theme,
  size: number,
  biggest: number,
  now: number,
  name: string,
): Shape[] {
  const L = LOOK[theme];
  /* 上面留 44 放名字的圓牌 */
  const tall = 84 + 108 * (size / biggest);
  const wide = 74 + 46 * Math.sqrt(size / biggest);
  const y0 = 236 - tall;
  const x0 = 75 - wide / 2;
  const x1 = 75 + wide / 2;
  const shape =
    theme === 'spring'
      ? `M${x0 + 14} ${y0}H${x1 - 14}L${x1 - 18} ${y0 + 20}Q${x1 + 6} ${y0 + 44} ${x1} ${y0 + tall * 0.6}Q${x1 - 4} 236 ${x1 - 22} 236H${x0 + 22}Q${x0 + 4} 236 ${x0} ${y0 + tall * 0.6}Q${x0 - 6} ${y0 + 44} ${x0 + 18} ${y0 + 20}Z`
      : theme === 'alchemy'
        ? `M${75 - 15} ${y0}H${75 + 15}V${y0 + 34}L${x1} ${y0 + 66}V226Q${x1} 236 ${x1 - 10} 236H${x0 + 10}Q${x0} 236 ${x0} 226V${y0 + 66}L${75 - 15} ${y0 + 34}Z`
        : `M${x0} ${y0 + 8}Q${x0} ${y0} ${x0 + 8} ${y0}H${x1 - 8}Q${x1} ${y0} ${x1} ${y0 + 8}V228Q${x1} 236 ${x1 - 8} 236H${x0 + 8}Q${x0} 236 ${x0} 228Z`;
  const full = tall * (theme === 'alchemy' ? 0.68 : 0.86);
  const top = 236 - full * (now / size);
  const glass = theme !== 'spring';
  /* 陶壺看不到裡面：開一個窗 */
  const window = `M${75 - wide * 0.24} ${236 - full}H${75 + wide * 0.24}V232H${75 - wide * 0.24}Z`;
  const liquid: Shape[] = now
    ? [
        rect(0, top, 150, 240 - top, {
          fill: linear(
            0,
            top,
            0,
            236,
            [0, mix(L.liquid, '#ffffff', 0.25)],
            [1, mix(L.liquid, '#000000', 0.25)],
          ),
        }),
        rect(0, top, 150, 4, { fill: mix(L.liquid, '#ffffff', 0.6) }),
      ]
    : [];
  return [
    path(shape, {
      fill: glass
        ? `${L.body}66`
        : linear(
            x0,
            0,
            x1,
            0,
            [0, mix(L.body, '#ffffff', 0.18)],
            [0.6, L.body],
            [1, mix(L.body, '#000000', 0.28)],
          ),
    }),
    ...(glass ? [] : [path(window, { fill: '#2b1a10' })]),
    { type: 'group', clip: glass ? shape : window, items: liquid },
    ...(theme === 'fuel'
      ? [0.3, 0.62].map((t) =>
          line(x0, y0 + tall * t, x1, y0 + tall * t, { stroke: L.edge, width: 5 }),
        )
      : []),
    path(shape, { stroke: L.edge, width: 5, join: 'round' }),
    ...(theme === 'spring'
      ? [
          path(`M${x1 - 8} ${y0 + 40}Q${x1 + 26} ${y0 + 46} ${x1 + 2} ${y0 + tall * 0.62}`, {
            stroke: L.edge,
            width: 8,
            cap: 'round',
          }),
        ]
      : []),
    ...(glass
      ? [
          rect(x0 + 10, y0 + tall * 0.4, 7, tall * 0.42, {
            fill: '#ffffff',
            opacity: 0.35,
            radius: 4,
          }),
        ]
      : []),
    ...(name
      ? [
          rect(75 - 17, y0 - 40, 34, 34, { fill: L.edge, radius: 17 }),
          text(name, 75, y0 - 22, 21, { anchor: 'middle', weight: 700, fill: '#ffffff' }),
        ]
      : []),
  ];
}
const row = (
  d: JugDoc,
  j: Jugs,
  now: readonly number[],
  cx: number,
  y: number,
  k: number,
  o: { names?: boolean; sizes?: boolean } = {},
): Shape[] => {
  const L = LOOK[d.theme];
  const n = j.sizes.length;
  const step = JUG.w * k * 1.1;
  return j.sizes.flatMap((s, i): Shape[] => {
    const x = cx + (i - (n - 1) / 2) * step;
    const label = o.sizes ? `${s} ${d.unit}`.trim() : `${now[i]}`;
    return [
      {
        type: 'group',
        x: x - (JUG.w * k) / 2,
        y,
        scale: k,
        items: jugShapes(d.theme, s, Math.max(...j.sizes), now[i]!, o.names ? jugName(i) : ''),
      },
      text(label, x, y + JUG.h * k + 20 * Math.max(0.7, k), 34 * Math.max(0.66, k), {
        anchor: 'middle',
        weight: 700,
        fill: now[i] === j.target && !o.sizes ? '#b3392c' : L.ink,
      }),
    ];
  });
};
const W = 1100;
export function jugPicture(d: JugDoc, j: Jugs, steps: readonly Step[] | null): Picture {
  const L = LOOK[d.theme];
  const title = d.title.trim() || S.name;
  const wide = 3;
  const cw = (W - 120 - 40) / wide;
  const k = Math.min(0.62, cw / (j.sizes.length * JUG.w * 1.16));
  const rh = JUG.h * k + 118;
  const grid = steps ? Math.ceil((steps.length + 1) / wide) : 0;
  const H = steps ? 190 + grid * rh + 50 : 690;
  const goal = goalText(j, d.unit);
  return {
    width: W,
    height: H,
    background: L.bg,
    items: [
      ...shadow(36, 36, W - 72, H - 72, { size: 20, dy: 8, radius: 14 }),
      rect(36, 36, W - 72, H - 72, { fill: L.card, radius: 14 }),
      text(title, W / 2, 100, fitSize(title, 48, W - 180), {
        anchor: 'middle',
        weight: 700,
        fill: L.ink,
        family: PICTURE_SERIF,
      }),
      ...(steps
        ? [
            text(`主持人看的解答：最少 ${steps.length} 步`, W / 2, 154, 25, {
              anchor: 'middle',
              fill: '#b3392c',
            }),
            ...[{ a: 0, b: 0, now: j.start }, ...steps].flatMap((s, i): Shape[] => {
              const x = 60 + (i % wide) * (cw + 20) + cw / 2;
              const y = 190 + Math.floor(i / wide) * rh;
              return [
                rect(x - cw / 2, y, cw, rh - 16, { fill: mix(L.card, L.ink, 0.05), radius: 10 }),
                text(i ? `${i}. ${pourText(s)}` : '一開始', x - cw / 2 + 16, y + 28, 22, {
                  weight: 700,
                  fill: L.ink,
                }),
                ...row(d, j, s.now, x, y + 42, k),
              ];
            }),
          ]
        : [
            ...row(d, j, j.start, W / 2, 176, 1.15, { names: true, sizes: true }),
            text(goal, W / 2, 566, fitSize(goal, 36, W - 160), {
              anchor: 'middle',
              weight: 700,
              fill: '#b3392c',
              family: PICTURE_SERIF,
            }),
            text(ruleText(j.kind), W / 2, 618, fitSize(ruleText(j.kind), 25, W - 150), {
              anchor: 'middle',
              fill: L.soft,
            }),
          ]),
    ],
  };
}
