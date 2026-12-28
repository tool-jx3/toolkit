/** 飄在卡面上的東西與光：靠近四周的多、中間（內文）的少 */
import type { Shape } from '@/core/vector';
import { circle, mix, num, path, polygon, type Random, radial } from '@/core/vector/kit';
import type { ScatterId } from '../themes';
import { type IconId, iconShapes } from './icons';
import { disc, group, petal, polar, spark, type Tones } from './pen';

export interface ScatterCtx {
  w: number;
  h: number;
  u: number;
  tones: Tones;
  /** 0～1 */
  amount: number;
  rand: Random;
  icon: IconId;
}
/** 灑 n 個點；中間那塊只留一成 */
function spots(c: ScatterCtx, per: number): [number, number][] {
  const out: [number, number][] = [];
  const n = Math.round(per * c.amount * ((c.w * c.h) / (100 * c.u * 100 * c.u)));
  while (out.length < n) {
    const [x, y] = [c.rand.next(), c.rand.next()];
    if (Math.abs(x - 0.5) < 0.33 && Math.abs(y - 0.52) < 0.3 && c.rand.next() > 0.1) continue;
    out.push([x * c.w, y * c.h]);
  }
  return out;
}
export function scatterShapes(id: ScatterId, c: ScatterCtx): Shape[] {
  const { u, rand, tones, w, h } = c;
  const light = mix(tones.metal, '#ffffff', 0.45);
  switch (id) {
    case 'none':
      return [];
    case 'sparkle':
      return [
        path(
          spots(c, 60)
            .map(([x, y]) => disc(x, y, rand.range(0.12, 0.36) * u))
            .join(''),
          { fill: light, opacity: 0.8 },
        ),
        ...spots(c, 26).flatMap(([x, y]) => {
          const r = rand.range(1.2, 3.6) * u;
          return [
            circle(x, y, r * 0.8, {
              fill: radial(x, y, r * 0.8, [0, `${light}66`], [1, `${light}00`]),
            }),
            path(spark(x, y, r, 0.1), { fill: light, opacity: 0.9 }),
          ];
        }),
      ];
    case 'dust':
      return [
        ...spots(c, 46).map(([x, y]) => {
          const r = rand.range(0.5, 1.6) * u;
          return circle(x, y, r, {
            fill: radial(x, y, r, [0, light], [0.3, `${light}88`], [1, `${light}00`]),
            opacity: rand.range(0.4, 1),
          });
        }),
      ];
    case 'ember':
      return spots(c, 44).map(([x, y]) => {
        const r = rand.range(0.4, 1.5) * u;
        const color = rand.next() < 0.6 ? tones.metal : tones.accent;
        return circle(x, y, r, {
          fill: radial(x, y, r, [0, mix(color, '#ffffff', 0.5)], [0.35, color], [1, `${color}00`]),
          opacity: rand.range(0.5, 1),
        });
      });
    case 'petal':
      return spots(c, 34).map(([x, y], i) => {
        const color = i % 3 ? tones.metal : tones.second;
        return group(
          [
            path(petal(100, 80, 'heart'), { fill: mix(color, '#ffffff', 0.35) }),
            path('M0 -8L0 -70', { stroke: color, width: 5, opacity: 0.4 }),
          ],
          x,
          y,
          (rand.range(1.8, 4.6) * u) / 100,
          rand.range(0, 360),
          { opacity: rand.range(0.5, 0.95), stretch: rand.range(0.5, 1) },
        );
      });
    case 'snow':
      return [
        path(
          spots(c, 110)
            .map(([x, y]) => disc(x, y, rand.range(0.15, 0.7) * u))
            .join(''),
          { fill: '#ffffff', opacity: 0.85 },
        ),
        ...spots(c, 14).map(([x, y]) =>
          group(
            iconShapes('snow', '#ffffff'),
            x,
            y,
            (rand.range(2, 5) * u) / 100,
            rand.range(0, 60),
            { opacity: 0.8 },
          ),
        ),
      ];
    case 'bokeh':
      return spots(c, 22).map(([x, y], i) => {
        const r = rand.range(2, 8) * u;
        const color = [tones.metal, tones.second, tones.accent][i % 3]!;
        return circle(x, y, r, { fill: `${color}26`, stroke: `${color}55`, width: 0.2 * u });
      });
    case 'bubble':
      return spots(c, 34).flatMap(([x, y]) => {
        const r = rand.range(0.6, 3.4) * u;
        return [
          circle(x, y, r, { fill: '#ffffff22', stroke: '#ffffff99', width: 0.16 * u }),
          path(
            `M${num(x - r * 0.6)} ${num(y - r * 0.2)}A${num(r * 0.64)} ${num(r * 0.64)} 0 0 1 ${num(x - r * 0.1)} ${num(y - r * 0.62)}`,
            { stroke: '#ffffff', width: 0.24 * u, cap: 'round', opacity: 0.9 },
          ),
        ];
      });
    case 'confetti':
      return spots(c, 70).map(([x, y], i) => {
        const color = [tones.metal, tones.second, tones.accent][i % 3]!;
        const s = rand.range(0.6, 1.5) * u;
        return i % 4
          ? group(
              [
                path(
                  polygon([
                    [-s, -s * 0.5],
                    [s, -s * 0.5],
                    [s, s * 0.5],
                    [-s, s * 0.5],
                  ]),
                  { fill: color },
                ),
              ],
              x,
              y,
              1,
              rand.range(0, 180),
              { opacity: 0.85 },
            )
          : path(disc(x, y, s * 0.6), { fill: color, opacity: 0.85 });
      });
    case 'icon':
      return spots(c, 24).map(([x, y]) =>
        group(
          iconShapes(c.icon, tones.metal),
          x,
          y,
          (rand.range(2.4, 6) * u) / 100,
          rand.range(-30, 30),
          { opacity: rand.range(0.35, 0.8) },
        ),
      );
    default: {
      /* 光束：從上緣外面照下來 */
      const from = [w * rand.range(0.2, 0.8), -h * 0.1] as const;
      const R = Math.hypot(w, h) * 1.1;
      return Array.from({ length: Math.round(4 + 8 * c.amount) }, () => {
        const a = rand.range(25, 155);
        const s = rand.range(1.2, 4.6);
        const [p, q] = [polar(from[0], from[1], R, a - s), polar(from[0], from[1], R, a + s)];
        return path(polygon([from, p, q]), {
          fill: radial(
            from[0],
            from[1],
            R,
            [0, `${light}66`],
            [0.8, `${light}00`],
            [1, `${light}00`],
          ),
        });
      });
    }
  }
}
