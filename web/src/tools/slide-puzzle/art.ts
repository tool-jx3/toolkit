import type { Picture, Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import { circle, createRandom, line, mix, path, rect, text, vertical } from '@/core/vector/kit';
import type { SlideDoc, Theme } from './model';
import type { Block, Slide } from './rules';
import { letter, NAMES, stepText } from './strings';

/** 一格的大小（圖裡） */
export const CELL = 100;
export const LOOK: Record<Theme, { floor: string; grid: string; wall: string; bg: string }> = {
  stone: { floor: '#35322e', grid: '#4a463f', wall: '#6d665a', bg: '#1f1d1a' },
  crate: { floor: '#4a3a2a', grid: '#5b4934', wall: '#2f2419', bg: '#1e1710' },
  car: { floor: '#4b5058', grid: '#e6e2d2', wall: '#8b9099', bg: '#262a30' },
};
const CARS = [
  '#4f8fd0',
  '#e2b23c',
  '#59a86b',
  '#9b7fc9',
  '#d9dde2',
  '#5c6570',
  '#d98a4b',
  '#7ec4c1',
];

/** 一塊（左上角 (0, 0)，一律畫橫的；直的由外面轉） */
function lying(theme: Theme, len: number, key: string | null, seed: number): Shape[] {
  const w = len * CELL - 10;
  const h = CELL - 10;
  const r = createRandom(`block-${theme}-${seed}`);
  if (theme === 'stone') {
    const base = mix('#a39a89', '#7d7466', r.next());
    return [
      rect(5, 5, w, h, { fill: mix(base, '#000000', 0.45), radius: 10 }),
      rect(5, 5, w, h - 8, { fill: base, radius: 10 }),
      rect(13, 12, w - 16, h - 24, { stroke: mix(base, '#ffffff', 0.28), width: 3, radius: 6 }),
      path(
        `M${20 + r.int(0, 20)} ${h - 16}l${r.int(12, 26)} ${-r.int(12, 30)}l${r.int(6, 18)} ${r.int(-6, 8)}M${w - 20} ${20 + r.int(0, 14)}l${-r.int(14, 30)} ${r.int(8, 22)}`,
        { stroke: mix(base, '#000000', 0.4), width: 2.5, cap: 'round' },
      ),
      ...(key
        ? [
            circle(w / 2 + 5, h / 2 + 1, 27, { fill: mix(key, '#000000', 0.45) }),
            circle(w / 2 + 5, h / 2 - 1, 22, { fill: key }),
            path(`M${w / 2 - 6} ${h / 2 - 9}q6 -8 16 -7`, {
              stroke: '#ffffff',
              width: 4,
              cap: 'round',
              opacity: 0.8,
            }),
          ]
        : []),
    ];
  }
  if (theme === 'crate') {
    const base = key ?? mix('#c79a5f', '#a67a42', r.next());
    const dark = mix(base, '#20140a', 0.5);
    return [
      rect(5, 5, w, h, { fill: base, radius: 4 }),
      ...[1, 2].map((i) =>
        line(5, 5 + (h * i) / 3, 5 + w, 5 + (h * i) / 3, { stroke: dark, width: 2.5 }),
      ),
      rect(9, 9, w - 8, h - 8, { stroke: dark, width: 8, radius: 3 }),
      line(14, h - 1, w - 5, 11, { stroke: dark, width: 8 }),
      ...(key
        ? [
            rect(w / 2 - 14, h / 2 - 16, 38, 42, {
              fill: '#e8c35a',
              stroke: '#4a3410',
              width: 3,
              radius: 5,
            }),
            circle(w / 2 + 5, h / 2, 5, { fill: '#4a3410' }),
            rect(w / 2 + 2.5, h / 2, 5, 14, { fill: '#4a3410' }),
          ]
        : []),
      ...[
        [15, 15],
        [w - 5, 15],
        [15, h - 5],
        [w - 5, h - 5],
      ].map(([x, y]) => circle(x!, y!, 3, { fill: '#3a2a18' })),
    ];
  }
  const base = key ?? CARS[seed % CARS.length]!;
  const dark = mix(base, '#000000', 0.32);
  const glass = '#223040';
  return [
    ...[20, w - 38].flatMap((x) => [
      rect(x, 3, 28, 10, { fill: '#15171a', radius: 3 }),
      rect(x, h - 3, 28, 10, { fill: '#15171a', radius: 3 }),
    ]),
    rect(7, 9, w - 4, h - 8, { fill: dark, radius: 24 }),
    rect(9, 12, w - 8, h - 14, { fill: base, radius: 21 }),
    rect(len === 3 ? 34 : 40, 19, w - (len === 3 ? 84 : 78), h - 28, { fill: glass, radius: 12 }),
    rect(len === 3 ? 52 : 56, 23, w - (len === 3 ? 130 : 112), h - 36, {
      fill: mix(base, '#ffffff', 0.16),
      radius: 8,
    }),
    circle(w - 7, 25, 5, { fill: '#fff6c4' }),
    circle(w - 7, h - 15, 5, { fill: '#fff6c4' }),
    rect(9, 22, 5, 13, { fill: '#a3262c', radius: 2 }),
    rect(9, h - 26, 5, 13, { fill: '#a3262c', radius: 2 }),
  ];
}
/** 一塊，左上角在 (0, 0) */
export function blockShapes(d: Pick<SlideDoc, 'theme' | 'color'>, b: Block, i: number): Shape[] {
  const items = lying(d.theme, b.len, i ? null : d.color, i);
  return b.dir === 'h' ? items : [{ type: 'group', x: CELL, y: 0, rotate: 90, items }];
}
export function stoneShapes(theme: Theme): Shape[] {
  const c = LOOK[theme].wall;
  return [
    rect(8, 8, 84, 84, { fill: mix(c, '#000000', 0.35), radius: 14 }),
    rect(14, 12, 72, 70, { fill: mix(c, '#ffffff', 0.12), radius: 12 }),
    emblem('lozenge', 50, 47, 46, { fill: mix(c, '#000000', 0.3) }),
  ];
}
/** 地板（不含滑塊） */
export function floorShapes(theme: Theme, s: Slide): Shape[] {
  const L = LOOK[theme];
  const n = s.size * CELL;
  const row = s.blocks[0]!.y;
  return [
    rect(-24, -24, n + 48, n + 48, { fill: L.wall, radius: 16 }),
    rect(0, 0, n, n, { fill: L.floor }),
    rect(n - 1, row * CELL, 26, CELL, { fill: L.floor }),
    ...Array.from({ length: s.size - 1 }, (_, i) => (i + 1) * CELL).flatMap((v) => [
      line(v, 0, v, n, {
        stroke: L.grid,
        width: 2,
        dash: theme === 'car' ? [12, 14] : undefined,
        opacity: 0.6,
      }),
      line(0, v, n, v, {
        stroke: L.grid,
        width: 2,
        dash: theme === 'car' ? [12, 14] : undefined,
        opacity: 0.6,
      }),
    ]),
    path(`M${n - 52} ${row * CELL + 34}l24 16l-24 16`, {
      stroke: '#ffffff',
      width: 7,
      cap: 'round',
      join: 'round',
      opacity: 0.28,
    }),
    ...s.stones.map(
      (p): Shape => ({ type: 'group', x: p.x * CELL, y: p.y * CELL, items: stoneShapes(theme) }),
    ),
  ];
}
export function slidePicture(d: SlideDoc, s: Slide, answer: boolean): Picture {
  const n = s.size * CELL;
  const L = LOOK[d.theme];
  const top = d.title.trim() ? 110 : 60;
  const perCol = Math.max(8, Math.floor((n - 60) / 40));
  const cols = answer ? Math.ceil(s.steps.length / perCol) : 0;
  const width = n + 120 + (answer ? cols * 250 + 20 : 0);
  return {
    width,
    height: top + n + 90,
    background: L.bg,
    items: [
      ...(d.title.trim()
        ? [text(d.title.trim(), 60, 52, 38, { weight: 700, fill: '#f2eee4' })]
        : []),
      {
        type: 'group',
        x: 60,
        y: top,
        items: [
          ...floorShapes(d.theme, s),
          ...s.blocks.flatMap((b, i): Shape[] => {
            const w = b.dir === 'h' ? b.len : 1;
            const h = b.dir === 'v' ? b.len : 1;
            const cx = (b.x + w / 2) * CELL;
            const cy = (b.y + h / 2) * CELL;
            return [
              { type: 'group', x: b.x * CELL, y: b.y * CELL, items: blockShapes(d, b, i) },
              ...(i
                ? [
                    circle(cx, cy, 19, { fill: '#14161a', opacity: 0.82 }),
                    text(letter(i), cx, cy + 1, 24, {
                      anchor: 'middle',
                      weight: 700,
                      fill: '#ffffff',
                    }),
                  ]
                : []),
            ];
          }),
          ...vertical('出口', n + 36, (s.blocks[0]!.y + 0.5) * CELL - 13, 22, {
            fill: '#f2eee4',
            weight: 700,
          }),
        ],
      },
      ...(answer
        ? [
            text(`解答：最少 ${s.steps.length} 步`, n + 130, top + 6, 27, {
              weight: 700,
              fill: '#ffd98a',
            }),
            ...s.steps.map((p, i) =>
              text(
                `${i + 1}. ${p.block ? letter(p.block) : NAMES[d.theme][0]} ${stepText(s.blocks[p.block]!.dir, p.by)}`,
                n + 130 + Math.floor(i / perCol) * 250,
                top + 56 + (i % perCol) * 40,
                24,
                { fill: '#f2eee4' },
              ),
            ),
          ]
        : []),
    ],
  };
}
