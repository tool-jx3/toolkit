/** 填進色階裡的花紋：一塊接得起來的磚（200 × 200，白線黑底），照匯出的大小畫好再交給 Worker */
import { makeCanvas } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import { createRandom, line, num, type Pt, path, polygon, smooth, star } from '@/core/vector/kit';
import type { Tile } from './tone';

export const PATTERNS = {
  none: '沒有',
  scroll: '卷草',
  vine: '藤蔓',
  lace: '蕾絲',
  damask: '花磚',
  stripes: '細直線',
  slash: '斜線',
  net: '三角網',
  web: '蛛網',
  seigaiha: '青海波',
  hemp: '麻葉',
  scales: '鱗片',
  hex: '蜂巢',
  diamond: '菱格',
  waves: '水波',
  stars: '星點',
  petals: '花瓣',
  circuit: '電路',
  crack: '裂紋',
  script: '看不懂的字',
  dots: '網點',
} as const;
export type PatternId = keyof typeof PATTERNS;
export const PATTERN_IDS = Object.keys(PATTERNS) as PatternId[];
export const TILE = 200;

const W = '#ffffff';
const stroke = (d: string, width = 3): Shape =>
  path(d, { stroke: W, width, cap: 'round', join: 'round' });
const fill = (d: string): Shape => path(d, { fill: W });

/** 往內捲的線，尾巴接在 (x, y) */
function curl(x: number, y: number, r: number, from: number, dir: 1 | -1, turns: number): Pt[] {
  const n = Math.round(turns * 11);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const a = from + dir * t * turns * Math.PI * 2;
    const k = r * (1 - t * 0.86);
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const;
  });
}
const leafAt = (x: number, y: number, len: number, a: number): string => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = (u: number, v: number) => `${num(x + c * u - s * v)} ${num(y + s * u + c * v)}`;
  return `M${at(0, 0)}Q${at(len * 0.45, -len * 0.38)} ${at(len, 0)}Q${at(len * 0.45, len * 0.38)} ${at(0, 0)}Z`;
};
/** 花的位置：隔開，而且四邊接得起來 */
function spread(n: number, gap: number, seed: string): Pt[] {
  const r = createRandom(seed);
  const out: Pt[] = [];
  for (let i = 0; i < 900 && out.length < n; i++) {
    const p: Pt = [r.range(0, TILE), r.range(0, TILE)];
    const near = out.some(([x, y]) => {
      const dx = Math.abs(x - p[0]);
      const dy = Math.abs(y - p[1]);
      return Math.hypot(Math.min(dx, TILE - dx), Math.min(dy, TILE - dy)) < gap;
    });
    if (!near) out.push(p);
  }
  return out;
}
const grid = (n: number, make: (x: number, y: number, i: number, j: number) => Shape[]): Shape[] =>
  Array.from({ length: n * n }, (_, k) => {
    const [i, j] = [k % n, Math.floor(k / n)];
    return make((i * TILE) / n, (j * TILE) / n, i, j);
  }).flat();

const DRAW: Record<Exclude<PatternId, 'none'>, () => Shape[]> = {
  scroll: () => {
    const r = createRandom('spot-scroll');
    return spread(11, 50, 'spot-scroll-at').flatMap(([x, y], i) => {
      const from = r.range(0, 6.28);
      const dir = i % 2 ? 1 : -1;
      const size = r.range(20, 29);
      const main = curl(x, y, size, from, dir, 1.35);
      const [sx, sy] = main[0]!;
      const out = from + (dir * -Math.PI) / 2;
      const tail: Pt[] = [
        [sx + Math.cos(out) * size * 1.5, sy + Math.sin(out) * size * 1.5],
        [sx + Math.cos(out + 0.28) * size * 0.8, sy + Math.sin(out + 0.28) * size * 0.8],
      ];
      const [tx, ty] = tail[0]!;
      return [
        stroke(smooth([...tail, ...main]), 3.6),
        stroke(smooth(curl(tx, ty, size * 0.42, out + 1, dir === 1 ? -1 : 1, 0.9)), 3),
        fill(leafAt(sx, sy, size * 0.8, out + dir * 0.9)),
        fill(leafAt(tail[1]![0], tail[1]![1], size * 0.62, out - dir * 1.1)),
      ];
    });
  },
  vine: () => {
    const out: Shape[] = [];
    for (const [cx, phase] of [
      [50, 0],
      [150, Math.PI],
    ] as const) {
      const at = (y: number): Pt => [cx + Math.sin((y / TILE) * Math.PI * 2 + phase) * 24, y];
      out.push(stroke(smooth(Array.from({ length: 13 }, (_, i) => at(-20 + i * 20))), 3.4));
      for (let i = 0; i < 8; i++) {
        const [x, y] = at(i * 25 + 6);
        const side = i % 2 ? 0 : Math.PI;
        out.push(fill(leafAt(x, y, 27, side - (i % 2 ? 0.6 : -0.6))));
        if (i % 2 === 0) out.push(stroke(smooth(curl(x + 14, y + 6, 10, Math.PI, 1, 1.1)), 2.4));
      }
    }
    return out;
  },
  lace: () =>
    grid(2, (x, y) => [
      ...Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return stroke(
          `M${num(x + 50)} ${num(y + 50)}q${num(Math.cos(a - 0.5) * 26)} ${num(Math.sin(a - 0.5) * 26)} ${num(Math.cos(a) * 40)} ${num(Math.sin(a) * 40)}q${num(Math.cos(a + 0.5) * -14)} ${num(Math.sin(a + 0.5) * -14)} ${num(-Math.cos(a) * 40)} ${num(-Math.sin(a) * 40)}`,
          2.4,
        );
      }),
      stroke(polygon(star(x + 50, y + 50, 46, 16, 0.88)), 2.4),
      stroke(`M${x + 58} ${y + 50}a8 8 0 1 0 -16 0a8 8 0 1 0 16 0`, 2.4),
      stroke(
        `M${x - 8} ${y}a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M${x - 16} ${y}a16 16 0 1 0 32 0a16 16 0 1 0 -32 0`,
        2,
      ),
      ...[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2;
        return fill(leafAt(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 26, a));
      }),
    ]),
  damask: () =>
    grid(2, (x, y) => {
      const [cx, cy] = [x + 50, y + 50];
      const wing = (m: number) =>
        `M${num(cx)} ${num(cy + 40)}C${num(cx + m * 34)} ${num(cy + 30)} ${num(cx + m * 46)} ${num(cy + 2)} ${num(cx + m * 24)} ${num(cy - 6)}C${num(cx + m * 34)} ${num(cy + 10)} ${num(cx + m * 16)} ${num(cy + 20)} ${num(cx)} ${num(cy + 14)}Z`;
      return [
        fill(wing(1)),
        fill(wing(-1)),
        fill(leafAt(cx, cy + 6, 46, -Math.PI / 2)),
        fill(leafAt(cx + 5, cy, 32, -0.9)),
        fill(leafAt(cx - 5, cy, 32, Math.PI + 0.9)),
        fill(polygon(star(x, y, 13, 4, 0.36))),
        stroke(smooth(curl(x + 22, y + 88, 9, 0, 1, 1.1)), 2.4),
        stroke(smooth(curl(x + 78, y + 88, 9, Math.PI, -1, 1.1)), 2.4),
      ];
    }),
  stripes: () =>
    Array.from({ length: 10 }, (_, i) =>
      line(i * 20 + 6, -10, i * 20 + 6, 210, { stroke: W, width: i % 3 ? 4 : 7 }),
    ),
  slash: () =>
    Array.from({ length: 22 }, (_, i) =>
      line(i * 20 - 210, 210, i * 20 + 10, -10, { stroke: W, width: 4.4 }),
    ),
  net: () => {
    const r = createRandom('spot-net');
    const n = 4;
    const at = Array.from({ length: n * n }, (_, k) => [
      ((k % n) * TILE) / n + r.signed() * 13,
      (Math.floor(k / n) * TILE) / n + r.signed() * 13,
    ]);
    const node = (i: number, j: number): Pt => {
      const p = at[((j + n) % n) * n + ((i + n) % n)]!;
      return [p[0]! + Math.floor(i / n) * TILE, p[1]! + Math.floor(j / n) * TILE];
    };
    return grid(n, (_x, _y, i, j) => {
      const [a, b, c] = [node(i, j), node(i + 1, j), node(i, j + 1)];
      const d = node(i + 1, j + 1);
      const flip = (i + j) % 2;
      return [
        stroke(polygon([a, b], false), 2.2),
        stroke(polygon([a, c], false), 2.2),
        stroke(polygon(flip ? [a, d] : [b, c], false), 2.2),
        path(`M${num(a[0] - 3)} ${num(a[1])}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z`, { fill: W }),
      ];
    });
  },
  web: () => {
    const spokes = 10;
    const at = (i: number, r: number): Pt => {
      const a = (i / spokes) * Math.PI * 2;
      return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
    };
    return [
      ...Array.from({ length: spokes }, (_, i) =>
        stroke(polygon([[100, 100], at(i, 142)], false), 2),
      ),
      ...[16, 34, 54, 76, 98].map((r) =>
        stroke(
          Array.from({ length: spokes }, (_, i) => {
            const [a, m, b] = [at(i, r), at(i + 0.5, r * 0.86), at(i + 1, r)];
            return `M${num(a[0])} ${num(a[1])}Q${num(m[0])} ${num(m[1])} ${num(b[0])} ${num(b[1])}`;
          }).join(''),
          2,
        ),
      ),
    ];
  },
  seigaiha: () => {
    const out: Shape[] = [];
    for (let j = -1; j < 10; j++)
      for (let i = -1; i < 6; i++) {
        const cx = i * 50 + (j % 2 ? 25 : 0);
        const cy = j * 25 + 12;
        out.push(path(`M${cx - 25} ${cy}a25 25 0 0 1 50 0Z`, { fill: '#000000' }));
        for (const r of [23, 15, 7])
          out.push(stroke(`M${cx - r} ${cy}a${r} ${r} 0 0 1 ${2 * r} 0`, 2.8));
      }
    return out;
  },
  hemp: () => {
    const [w, h] = [50, 100];
    const out: Shape[] = [];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 5; i++) {
        const cx = i * w + (j % 2 ? w / 2 : 0);
        const cy = j * (h / 2);
        const p = Array.from({ length: 6 }, (_, k) => {
          const a = (k * Math.PI) / 3 + Math.PI / 2;
          return [cx + Math.cos(a) * 29, cy + Math.sin(a) * 33.4] as const;
        });
        for (let k = 0; k < 6; k++) {
          const q = p[(k + 1) % 6]!;
          const m: Pt = [(cx + p[k]![0] + q[0]) / 3, (cy + p[k]![1] + q[1]) / 3];
          out.push(
            stroke(polygon([[cx, cy], p[k]!, q], false), 1.8),
            stroke(polygon([[cx, cy], m, p[k]!], false), 1.8),
            stroke(polygon([m, q], false), 1.8),
          );
        }
      }
    return out;
  },
  scales: () => {
    const out: Shape[] = [];
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 6; i++) {
        const cx = i * 40 + (j % 2 ? 20 : 0);
        const cy = j * 25;
        out.push(stroke(`M${cx - 20} ${cy - 6}q2 24 20 32q18 -8 20 -32`, 2.8));
        out.push(stroke(`M${cx} ${cy + 2}v12`, 2));
      }
    return out;
  },
  hex: () => {
    const out: Shape[] = [];
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++) {
        const [cx, cy] = [i * 50 + (j % 2 ? 25 : 0), j * 50];
        const ring = (r: number) =>
          polygon(
            Array.from({ length: 6 }, (_, k) => {
              const a = (k * Math.PI) / 3 + Math.PI / 6;
              return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.155] as const;
            }),
          );
        out.push(stroke(ring(28.8), 2.6));
        if ((i * 2 + j * 3) % 5 === 0) out.push(fill(ring(15)));
      }
    return out;
  },
  diamond: () =>
    grid(4, (x, y, i, j) => [
      stroke(`M${x + 25} ${y}l25 25l-25 25l-25 -25Z`, 2.6),
      ...((i + j) % 2
        ? [fill(`M${x + 25} ${y + 17}l8 8l-8 8l-8 -8Z`)]
        : [stroke(`M${x + 25} ${y + 13}l12 12l-12 12l-12 -12Z`, 2)]),
    ]),
  waves: () =>
    Array.from({ length: 10 }, (_, j) =>
      stroke(
        smooth(
          Array.from({ length: 27 }, (_, i) => [
            i * 10 - 30,
            j * 20 +
              6 +
              Math.sin((i / 10) * Math.PI * 2 + j * 0.9) * 6 +
              Math.sin((i / 20) * Math.PI * 4 + j * 2.1) * 2,
          ]),
        ),
        j % 3 ? 2.6 : 5,
      ),
    ),
  stars: () => {
    const r = createRandom('spot-stars');
    return spread(26, 28, 'spot-stars-at').flatMap(([x, y], i) =>
      i % 3
        ? [
            path(`M${num(x - 2.4)} ${num(y)}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0Z`, {
              fill: W,
            }),
          ]
        : [fill(polygon(star(x, y, r.range(9, 16), 4, 0.2, r.pick([-90, -45]))))],
    );
  },
  petals: () => {
    const r = createRandom('spot-petals');
    return spread(15, 44, 'spot-petals-at').flatMap(([x, y]) => {
      const turn = r.range(0, 6.28);
      const s = r.range(13, 20);
      return [
        ...Array.from({ length: 5 }, (_, i) => {
          const a = turn + (i * Math.PI * 2) / 5;
          return fill(leafAt(x + Math.cos(a) * 3, y + Math.sin(a) * 3, s, a));
        }),
      ];
    });
  },
  circuit: () => {
    const r = createRandom('spot-circuit');
    const out: Shape[] = [];
    for (let k = 0; k < 15; k++) {
      let [x, y] = [r.int(0, 9) * 20 + 10, r.int(0, 9) * 20 + 10];
      const pts: Pt[] = [[x, y]];
      let a = r.int(0, 3) * 2;
      for (let s = 0; s < 3; s++) {
        const len = r.int(1, 3) * 20;
        x += [1, 1, 0, -1, -1, -1, 0, 1][a % 8]! * len;
        y += [0, 1, 1, 1, 0, -1, -1, -1][a % 8]! * len;
        pts.push([x, y]);
        a += r.pick([1, 7]);
      }
      out.push(stroke(polygon(pts, false), 2.6));
      for (const [px, py] of [pts[0]!, pts.at(-1)!])
        out.push(
          path(`M${px - 5} ${py}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z`, { fill: W }),
          path(`M${px - 2} ${py}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`, { fill: '#000000' }),
        );
    }
    return out;
  },
  crack: () => {
    /* 每一格往隔壁最近的邊界走：手繪的裂紋（Voronoi 的邊） */
    const sites = spread(13, 40, 'spot-crack-at');
    const all = sites.flatMap(([x, y]) =>
      [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j): Pt => [x + i * TILE, y + j * TILE])),
    );
    return sites.map((c) => {
      let poly: Pt[] = [
        [c[0] - 150, c[1] - 150],
        [c[0] + 150, c[1] - 150],
        [c[0] + 150, c[1] + 150],
        [c[0] - 150, c[1] + 150],
      ];
      for (const o of all) {
        if (o[0] === c[0] && o[1] === c[1]) continue;
        const [mx, my] = [(o[0] + c[0]) / 2, (o[1] + c[1]) / 2];
        const [nx, ny] = [o[0] - c[0], o[1] - c[1]];
        const side = (p: Pt) => (p[0] - mx) * nx + (p[1] - my) * ny;
        poly = poly.flatMap((p, i) => {
          const q = poly[(i + 1) % poly.length]!;
          const [a, b] = [side(p), side(q)];
          const cut: Pt = [
            p[0] + ((q[0] - p[0]) * a) / (a - b),
            p[1] + ((q[1] - p[1]) * a) / (a - b),
          ];
          return a <= 0 ? (b <= 0 ? [p] : [p, cut]) : b <= 0 ? [cut] : [];
        });
      }
      return stroke(polygon(poly), 2.6);
    });
  },
  script: () => {
    const r = createRandom('spot-script');
    return grid(6, (x, y) => {
      const p = () => `${num(x + 17 + r.signed() * 10)} ${num(y + 17 + r.signed() * 11)}`;
      return [
        stroke(`M${p()}L${p()}`, 3),
        stroke(`M${p()}Q${p()} ${p()}`, 3),
        ...(r.next() < 0.6
          ? [stroke(`M${num(x + 7)} ${num(y + r.range(6, 28))}h${num(r.range(10, 21))}`, 3)]
          : []),
        ...(r.next() < 0.4
          ? [fill(polygon(star(x + r.range(8, 26), y + r.range(8, 26), 2.8, 6)))]
          : []),
      ];
    });
  },
  dots: () =>
    grid(10, (x, y) =>
      [
        [5, 5],
        [15, 15],
      ].map(([a, b]) =>
        path(`M${x + a! - 4} ${y + b!}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`, { fill: W }),
      ),
    ),
};

/** 磚的圖元（超出邊的部分從對面補回來） */
export function tileShapes(id: Exclude<PatternId, 'none'>): Shape[] {
  const items = DRAW[id]();
  return [-1, 0, 1].flatMap((j) =>
    [-1, 0, 1].map((i): Shape => ({ type: 'group', x: i * TILE, y: j * TILE, items })),
  );
}
const cache = new Map<string, Tile>();
/** size：磚在圖上是幾 px */
export function patternTile(id: PatternId, size: number): Tile | null {
  if (id === 'none') return null;
  const px = Math.max(16, Math.min(1600, Math.round(size)));
  const key = `${id}:${px}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = makeCanvas(px, px);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  drawPicture(
    ctx,
    { width: TILE, height: TILE, background: '#000000', items: tileShapes(id) },
    px / TILE,
  );
  const { data } = ctx.getImageData(0, 0, px, px);
  const out = new Uint8Array(px * px);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4]!;
  const tile = { size: px, data: out };
  if (cache.size > 24) cache.clear();
  cache.set(key, tile);
  return tile;
}
