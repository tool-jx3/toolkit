import type { Picture, Shape } from '@/core/vector';
import {
  alpha,
  circle,
  fitSize,
  line,
  mix,
  path,
  polygon,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { PipeDoc, Theme } from './model';
import { flow, type Pipes } from './rules';

export const CELL = 100;
interface Look {
  board: string;
  tile: string;
  fixed: string;
  edge: string;
  pipe: string;
  dry: string;
}
export const LOOK: Record<Theme, Look> = {
  water: {
    board: '#2c3a3f',
    tile: '#4d6067',
    fixed: '#6f7a7e',
    edge: '#24313a',
    pipe: '#1c262b',
    dry: '#93a4aa',
  },
  circuit: {
    board: '#10261c',
    tile: '#1d4a34',
    fixed: '#3b5d4d',
    edge: '#0b1b13',
    pipe: '#0a1710',
    dry: '#7c9a89',
  },
  mana: {
    board: '#1d1830',
    tile: '#352c55',
    fixed: '#544b74',
    edge: '#120e20',
    pipe: '#0f0b1b',
    dry: '#8a80a8',
  },
};
const PORT: Record<number, readonly [number, number]> = {
  1: [0, -50],
  2: [50, 0],
  4: [0, 50],
  8: [-50, 0],
};

/** 一格的管線（中心在 0, 0）；wet：有東西流過 */
export function cellShapes(
  mask: number,
  theme: Theme,
  color: string,
  wet: boolean,
  role: 'pipe' | 'source' | 'sink',
): Shape[] {
  const L = LOOK[theme];
  const ports = [1, 2, 4, 8].filter((b) => mask & b).map((b) => PORT[b]!);
  const d = ports.map(([x, y]) => `M0 0L${x} ${y}`).join('');
  const wide = theme === 'water' ? 34 : 22;
  const out: Shape[] = [
    path(d, { stroke: L.pipe, width: wide, cap: 'butt' }),
    circle(0, 0, wide / 2, { fill: L.pipe }),
    path(d, { stroke: wet ? color : L.dry, width: wide * (theme === 'water' ? 0.68 : 0.42) }),
    circle(0, 0, wide * (theme === 'water' ? 0.34 : 0.21), { fill: wet ? color : L.dry }),
  ];
  if (theme === 'water') {
    /* 接頭的凸緣 */
    for (const [x, y] of ports)
      out.push(
        rect(x * 0.86 - (y ? 21 : 5), y * 0.86 - (x ? 21 : 5), y ? 42 : 10, x ? 42 : 10, {
          fill: L.pipe,
          radius: 3,
        }),
      );
  } else if (theme === 'mana' && wet)
    out.push(path(d, { stroke: '#ffffff', width: 3, opacity: 0.7 }));
  if (role === 'source') {
    out.push(circle(0, 0, 29, { fill: L.pipe }), circle(0, 0, 24, { fill: color }));
    out.push(
      theme === 'circuit'
        ? path('M4 -17L-10 4H0L-4 17L10 -4H0Z', { fill: L.pipe })
        : theme === 'water'
          ? path('M0 -16C8 -4 11 1 11 6A11 11 0 0 1 -11 6C-11 1 -8 -4 0 -16Z', { fill: '#ffffff' })
          : path(
              polygon([
                [0, -18],
                [11, -5],
                [7, 15],
                [-7, 15],
                [-11, -5],
              ]),
              { fill: '#ffffff' },
            ),
    );
  } else if (role === 'sink') {
    const on = wet ? color : L.dry;
    if (theme === 'circuit') {
      if (wet) out.push(circle(0, 0, 40, { fill: alpha(color, 0.3) }));
      out.push(
        circle(0, 0, 25, { fill: wet ? mix(color, '#ffffff', 0.4) : L.pipe, stroke: on, width: 5 }),
        path('M-10 8L-5 -8L0 6L5 -8L10 8', {
          stroke: wet ? '#8a5a00' : L.dry,
          width: 3,
          join: 'round',
        }),
      );
    } else if (theme === 'water') {
      out.push(
        rect(-27, -27, 54, 54, { fill: L.pipe, radius: 9 }),
        rect(-21, wet ? -14 : 14, 42, wet ? 35 : 7, { fill: on, radius: 4 }),
        rect(-21, -21, 42, 42, { stroke: L.dry, width: 3, radius: 5 }),
      );
    } else
      out.push(
        circle(0, 0, 29, { fill: L.pipe, stroke: on, width: 4 }),
        path(polygon(star(0, 0, 20, 5, 0.45)), { fill: on }),
      );
  }
  return out;
}
const tileShapes = (theme: Theme, fixed: boolean): Shape[] => {
  const L = LOOK[theme];
  return [
    rect(-48, -48, 96, 96, { fill: fixed ? L.fixed : L.tile, stroke: L.edge, width: 2, radius: 7 }),
    ...(fixed
      ? [-39, 39].flatMap((x) =>
          [-39, 39].flatMap((y) => [
            circle(x, y, 5.5, { fill: L.edge }),
            line(x - 3, y - 3, x + 3, y + 3, { stroke: L.dry, width: 1.6 }),
          ]),
        )
      : []),
  ];
};
/** answer：解答 */
export function pipesPicture(d: PipeDoc, p: Pipes, answer: boolean): Picture {
  const masks = answer ? p.solved : p.start;
  const wet =
    answer || d.show ? flow(masks, p.cols, p.rows, p.source) : masks.map((_, i) => i === p.source);
  const L = LOOK[d.theme];
  const pad = 46;
  const title = d.title.trim();
  const top = title ? 96 : pad;
  const W = p.cols * CELL + pad * 2;
  const H = p.rows * CELL + top + pad;
  const items: Shape[] = [];
  if (title)
    items.push(
      text(answer ? `${title}（解答）` : title, W / 2, 52, fitSize(title, 32, W - 150, 12), {
        anchor: 'middle',
        weight: 700,
        fill: '#f2f0e8',
      }),
    );
  items.push(
    rect(pad - 12, top - 12, p.cols * CELL + 24, p.rows * CELL + 24, { fill: L.edge, radius: 14 }),
  );
  masks.forEach((m, i) => {
    items.push({
      type: 'group',
      x: pad + ((i % p.cols) + 0.5) * CELL,
      y: top + (Math.floor(i / p.cols) + 0.5) * CELL,
      items: [
        ...tileShapes(d.theme, p.fixed[i]!),
        ...cellShapes(
          m,
          d.theme,
          d.color,
          wet[i]!,
          i === p.source ? 'source' : p.sinks.includes(i) ? 'sink' : 'pipe',
        ),
      ],
    });
  });
  return { width: W, height: H, background: L.board, items };
}
