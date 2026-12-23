import type { Picture, Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { LightsDoc, Theme } from './model';
import type { Lights } from './rules';
import { LINK_RULE } from './strings';

export const CELL = 100;
export const LOOK: Record<Theme, { bg: string; floor: string }> = {
  rune: { bg: '#1c1f22', floor: '#2b2f33' },
  lamp: { bg: '#20242b', floor: '#3a4049' },
  crystal: { bg: '#17132a', floor: '#251f3f' },
};
/** 自己編的符文：直桿加幾筆斜的，每一塊不一樣 */
function rune(i: number): string {
  const r = createRandom(`rune-${i}`);
  const x = r.pick([38, 50, 62]);
  const out = [`M${x} 26V74`];
  const used = new Set<number>();
  for (let k = 0; k < 2 + (i % 2); k++) {
    const y = r.pick([37, 46, 56, 66]);
    if (used.has(y)) continue;
    used.add(y);
    const side = x === 38 ? 1 : x === 62 ? -1 : r.pick([1, -1]);
    const w = r.int(14, 22);
    out.push(
      `M${x} ${y}l${side * w} ${r.pick([-11, 11])}${r.next() < 0.4 ? `l${-side * w} ${r.pick([-9, 9])}` : ''}`,
    );
  }
  return out.join('');
}
/** 一塊（100 × 100） */
export function tileShapes(theme: Theme, glow: string, i: number, on: boolean): Shape[] {
  if (theme === 'rune') {
    const base = mix('#6a6f72', '#565b5e', createRandom(`slab-${i}`).next());
    const d = rune(i);
    const pen = { width: 6, cap: 'round', join: 'round' } as const;
    return [
      rect(5, 7, 90, 90, { fill: '#121416', radius: 9 }),
      rect(5, 5, 90, 88, { fill: on ? mix(base, glow, 0.16) : base, radius: 9 }),
      rect(11, 11, 78, 76, { stroke: mix(base, '#ffffff', 0.18), width: 2, radius: 6 }),
      ...(on
        ? [
            circle(50, 50, 46, {
              fill: radial(50, 50, 46, [0, alpha(glow, 0.5)], [1, alpha(glow, 0)]),
            }),
            path(d, { ...pen, width: 14, stroke: glow, opacity: 0.35 }),
            path(d, { ...pen, stroke: mix(glow, '#ffffff', 0.55) }),
          ]
        : [path(d, { ...pen, stroke: mix(base, '#000000', 0.5) })]),
    ];
  }
  if (theme === 'lamp')
    return [
      rect(6, 6, 88, 88, { fill: '#2a2f37', stroke: '#596270', width: 2.5, radius: 10 }),
      ...[16, 84].flatMap((x) => [16, 84].map((y) => circle(x, y, 3.5, { fill: '#7b8494' }))),
      circle(50, 50, 33, { fill: '#14171b' }),
      ...(on
        ? [
            circle(50, 50, 48, {
              fill: radial(50, 50, 48, [0.5, alpha(glow, 0.55)], [1, alpha(glow, 0)]),
            }),
          ]
        : []),
      circle(50, 50, 28, {
        fill: on
          ? radial(44, 42, 34, [0, '#ffffff'], [0.45, mix(glow, '#ffffff', 0.25)], [1, glow])
          : radial(44, 42, 34, [0, '#6d7480'], [1, '#383e47']),
      }),
      path('M34 44Q38 32 50 30', {
        stroke: '#ffffff',
        width: 4,
        cap: 'round',
        opacity: on ? 0.8 : 0.3,
      }),
    ];
  const base = on ? glow : mix(glow, '#2c2940', 0.78);
  const hex = star(50, 50, 40, 6);
  const top = star(50, 50, 20, 6);
  return [
    ...(on
      ? [
          circle(50, 50, 50, {
            fill: radial(50, 50, 50, [0.4, alpha(glow, 0.6)], [1, alpha(glow, 0)]),
          }),
        ]
      : []),
    ...hex.map((p, i2) => {
      const j = (i2 + 1) % 6;
      return path(polygon([p, hex[j]!, top[j]!, top[i2]!]), {
        fill:
          i2 > 2
            ? mix(base, '#ffffff', 0.1 + 0.09 * (i2 - 2))
            : mix(base, '#000000', 0.18 + 0.08 * (2 - Math.abs(1 - i2))),
      });
    }),
    path(polygon(top), {
      fill: linear(36, 34, 64, 66, [0, mix(base, '#ffffff', on ? 0.75 : 0.35)], [1, base]),
    }),
    path(polygon(hex), { stroke: mix(base, '#ffffff', 0.4), width: 2, join: 'round' }),
  ];
}
export function lightsPicture(d: LightsDoc, s: Lights, answer: boolean): Picture {
  const w = s.cols * CELL;
  const h = s.rows * CELL;
  const width = Math.max(w, 460) + 120;
  const left = (width - w) / 2;
  const top = d.title.trim() ? 116 : 60;
  const L = LOOK[d.theme];
  const goal = `${d.lit ? '全部亮起來' : '全部暗下去'}就過關`;
  const notes = answer
    ? [`照圈起來的 ${s.press.length} 塊各按一次，順序不拘。`]
    : [
        ...(d.rule
          ? [LINK_RULE[d.link].replace('一塊', d.theme === 'lamp' ? '一顆' : '一塊')]
          : []),
        `${goal}。`,
      ];
  return {
    width,
    height: top + h + 50 + notes.length * 38,
    background: L.bg,
    items: [
      ...(d.title.trim()
        ? [
            text(d.title.trim(), width / 2, 56, 36, {
              anchor: 'middle',
              weight: 700,
              fill: '#f2f0ea',
            }),
          ]
        : []),
      rect(left - 18, top - 18, w + 36, h + 36, { fill: L.floor, radius: 18 }),
      ...s.touch.flatMap((list, i): Shape[] => {
        if (!list.length && s.holes.includes(i)) return [];
        const x = left + (i % s.cols) * CELL;
        const y = top + Math.floor(i / s.cols) * CELL;
        const k = s.press.indexOf(i);
        return [
          { type: 'group', x, y, items: tileShapes(d.theme, d.glow, i, s.start[i]!) },
          ...(answer && k >= 0
            ? [
                circle(x + 50, y + 50, 40, { stroke: '#ff5d4a', width: 8 }),
                circle(x + 82, y + 18, 16, { fill: '#ff5d4a' }),
                text(String(k + 1), x + 82, y + 19, 20, {
                  anchor: 'middle',
                  weight: 700,
                  fill: '#ffffff',
                }),
              ]
            : []),
        ];
      }),
      ...notes.map((t, i) =>
        text(t, width / 2, top + h + 48 + i * 38, 23, {
          anchor: 'middle',
          fill: answer ? '#ffb4a8' : '#d5d2c8',
        }),
      ),
    ],
  };
}
