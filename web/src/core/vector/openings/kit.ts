/** 開場圖共用的畫法：光、煙、石塊、書架上的書、瓶子。畫面 1200 × 675，主題在上面六成，下面留給標題 */
import type { Shape } from '../index';
import {
  alpha,
  circle,
  createRandom,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  type Random,
  radial,
  rect,
  smooth,
} from '../kit';

export const W = 1200;
export const H = 675;
export const DARK = '#05060a';

/** 往外淡掉的光 */
export const glow = (x: number, y: number, r: number, color: string, a = 0.8): Shape =>
  circle(x, y, r, {
    fill: radial(
      x,
      y,
      r,
      [0, alpha(color, a)],
      [0.35, alpha(color, a * 0.42)],
      [1, alpha(color, 0)],
    ),
  });
/** 壓扁的光（地上的光斑） */
export const pool = (
  x: number,
  y: number,
  r: number,
  color: string,
  a = 0.6,
  flat = 0.3,
): Shape => ({
  type: 'group',
  x,
  y,
  stretch: flat,
  items: [glow(0, 0, r, color, a)],
});
/** 光束：從 from 那一邊亮、到 to 那一邊淡掉的梯形；soft＝開頭也慢慢亮（窗戶照進來的光，看不到邊） */
export const beam = (
  pts: readonly Pt[],
  from: Pt,
  to: Pt,
  color: string,
  a = 0.4,
  soft = false,
): Shape =>
  path(polygon(pts), {
    fill: linear(
      from[0],
      from[1],
      to[0],
      to[1],
      ...((soft ? [[0, alpha(color, 0)]] : []) as [number, string][]),
      [soft ? 0.4 : 0, alpha(color, a)],
      [1, alpha(color, 0)],
    ),
  });
/** 飄在光裡的灰塵 */
export const dust = (
  r: Random,
  n: number,
  box: readonly [number, number, number, number],
  color: string,
): Shape[] =>
  Array.from({ length: n }, () =>
    circle(r.range(box[0], box[2]), r.range(box[1], box[3]), r.range(0.8, 2.6), {
      fill: color,
      opacity: r.range(0.15, 0.7),
    }),
  );
/** 一縷往上的煙 */
export const smoke = (
  x: number,
  y: number,
  h: number,
  sway: number,
  color: string,
  a = 0.3,
): Shape =>
  path(
    smooth(
      [
        [x - 4, y],
        [x - sway * 0.6 - 8, y - h * 0.3],
        [x + sway * 0.5 - 14, y - h * 0.62],
        [x - sway * 0.2 - 10, y - h],
        [x + sway * 0.2 + 12, y - h * 0.97],
        [x + sway * 0.8 + 16, y - h * 0.6],
        [x - sway * 0.2 + 10, y - h * 0.3],
        [x + 5, y],
      ],
      true,
    ),
    { fill: linear(0, y, 0, y - h, [0, alpha(color, a)], [1, alpha(color, 0)]) },
  );
/** 四周壓暗，下面壓得比較多（標題在那裡） */
export const vignette = (color = DARK, a = 0.75): Shape[] => [
  rect(0, 0, W, H, {
    fill: radial(
      W / 2,
      250,
      760,
      [0, alpha(color, 0)],
      [0.55, alpha(color, 0)],
      [1, alpha(color, a)],
    ),
  }),
];
/** 一片石牆：一塊一塊、深淺不一、上緣受光 */
export function blocks(
  r: Random,
  box: readonly [number, number, number, number],
  base: string,
  size: readonly [number, number] = [96, 44],
  dim: (x: number, y: number) => number = () => 0,
): Shape[] {
  const [x0, y0, x1, y1] = box;
  const out: Shape[] = [rect(x0, y0, x1 - x0, y1 - y0, { fill: mix(base, '#000000', 0.45) })];
  const [bw, bh] = size;
  let row = 0;
  for (let y = y0; y < y1; y += bh, row++) {
    let x = x0 - (row % 2 ? bw * 0.5 : 0) - r.range(0, bw * 0.2);
    while (x < x1) {
      const w = bw * r.range(0.75, 1.25);
      const [a, b] = [Math.max(x + 1.5, x0), Math.min(x + w - 1.5, x1)];
      if (b - a > 6) {
        const h = Math.min(bh - 3, y1 - y - 1);
        const c = mix(
          mix(base, '#000000', r.range(0, 0.22)),
          '#000000',
          dim((a + b) / 2, y + bh / 2),
        );
        out.push(rect(a, y + 1.5, b - a, h, { fill: c, radius: 5 }));
        out.push(
          rect(a + 4, y + 2.5, Math.max(0, b - a - 8), 2.4, {
            fill: mix(c, '#ffffff', 0.16),
            radius: 1,
          }),
        );
      }
      x += w;
    }
  }
  return out;
}
/** 一排書：高低、寬窄、顏色不一樣 */
export function books(
  r: Random,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: readonly string[],
): Shape[] {
  const out: Shape[] = [];
  let at = x;
  while (at < x + w - 6) {
    const bw = Math.min(r.range(8, 19), x + w - at);
    const bh = h * r.range(0.68, 0.97);
    const c = mix(r.pick(colors), '#000000', r.range(0, 0.35));
    out.push(rect(at, y - bh, bw - 1.2, bh, { fill: c, radius: 1.5 }));
    if (bw > 11)
      out.push(rect(at + 1.6, y - bh * 0.82, bw - 4.4, 3, { fill: mix(c, '#e8c987', 0.5) }));
    at += bw;
    if (r.next() < 0.08) at += r.range(8, 24);
  }
  return out;
}
/** 瓶子：底在 (x, y)；裡面的藥水會發光 */
export function bottle(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  kind: number,
): Shape[] {
  const neck = w * 0.17;
  const d =
    kind % 3 === 0
      ? `M${num(x - neck)} ${num(y - h)}V${num(y - h * 0.62)}C${num(x - w * 0.62)} ${num(y - h * 0.5)} ${num(x - w * 0.6)} ${num(y)} ${num(x - w * 0.28)} ${num(y)}H${num(x + w * 0.28)}C${num(x + w * 0.6)} ${num(y)} ${num(x + w * 0.62)} ${num(y - h * 0.5)} ${num(x + neck)} ${num(y - h * 0.62)}V${num(y - h)}Z`
      : kind % 3 === 1
        ? `M${num(x - neck)} ${num(y - h)}V${num(y - h * 0.74)}L${num(x - w * 0.5)} ${num(y - h * 0.08)}Q${num(x - w * 0.5)} ${num(y)} ${num(x - w * 0.36)} ${num(y)}H${num(x + w * 0.36)}Q${num(x + w * 0.5)} ${num(y)} ${num(x + w * 0.5)} ${num(y - h * 0.08)}L${num(x + neck)} ${num(y - h * 0.74)}V${num(y - h)}Z`
        : `M${num(x - neck)} ${num(y - h)}V${num(y - h * 0.76)}Q${num(x - w * 0.4)} ${num(y - h * 0.72)} ${num(x - w * 0.4)} ${num(y - h * 0.6)}V${num(y)}H${num(x + w * 0.4)}V${num(y - h * 0.6)}Q${num(x + w * 0.4)} ${num(y - h * 0.72)} ${num(x + neck)} ${num(y - h * 0.76)}V${num(y - h)}Z`;
  return [
    path(d, { fill: mix(color, '#0b0d14', 0.72) }),
    {
      type: 'group',
      clip: d,
      items: [
        rect(x - w, y - h * 0.5, w * 2, h * 0.5, {
          fill: linear(
            0,
            y - h * 0.5,
            0,
            y,
            [0, mix(color, '#ffffff', 0.25)],
            [1, mix(color, '#000000', 0.25)],
          ),
        }),
        rect(x - w * 0.3, y - h * 0.9, w * 0.09, h * 0.8, { fill: '#ffffff', opacity: 0.35 }),
      ],
    },
    rect(x - neck * 1.25, y - h * 1.07, neck * 2.5, h * 0.1, { fill: '#6b4a30', radius: 2 }),
  ];
}
/** 蠟燭：底在 (x, y) */
export const candle = (x: number, y: number, h: number, w = 16, color = '#e9dcc0'): Shape[] => [
  glow(x, y - h - 14, 150, '#ffb54a', 0.55),
  rect(x - w / 2, y - h, w, h, {
    fill: linear(0, y - h, 0, y, [0, '#fff0c8'], [0.25, color], [1, mix(color, '#3a2417', 0.55)]),
    radius: 3,
  }),
  path(`M${num(x - w / 2)} ${num(y - h + 3)}q3 ${num(h * 0.3)} 5 0q2 ${num(h * 0.16)} 4 0Z`, {
    fill: '#fff3d6',
  }),
  flame(x, y - h - 2, w * 1.5),
];
/** 火焰：底在 (x, y) */
export function flame(x: number, y: number, s: number): Shape {
  const f = (k: number): string =>
    `M${num(x)} ${num(y)}C${num(x - s * 0.55 * k)} ${num(y - s * 0.1 * k)} ${num(x - s * 0.42 * k)} ${num(y - s * 0.8 * k)} ${num(x + s * 0.05)} ${num(y - s * 1.5 * k)}C${num(x + s * 0.1)} ${num(y - s * 0.95 * k)} ${num(x + s * 0.55 * k)} ${num(y - s * 0.55 * k)} ${num(x)} ${num(y)}Z`;
  return {
    type: 'group',
    items: [
      path(f(1), { fill: '#ff9a2e' }),
      path(f(0.72), { fill: '#ffd35c' }),
      path(f(0.4), { fill: '#fffbe6' }),
    ],
  };
}
/** 透視的走道：消失點 (cx, cy)，z＝1 是畫面的邊 */
export const persp =
  (cx: number, cy: number) =>
  (x: number, y: number, z: number): Pt => [cx + (x - cx) / z, cy + (y - cy) / z];
export type { Pt, Random };
export { alpha, circle, createRandom, linear, mix, num, path, polygon, radial, rect, smooth };
