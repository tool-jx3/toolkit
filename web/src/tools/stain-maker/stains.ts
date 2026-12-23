/** 十二種污漬與破損：畫在中心 (0, 0)、大約 200 × 200 的框裡（噴濺會超出一點），決定性亂數 */
import type { Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  type Random,
  radial,
  smooth,
} from '@/core/vector/kit';
import { handprint } from '@/core/vector/paper';
import type { Stain, StainKind } from './model';

type Draw = (r: Random, k: number, color: string, seed: string) => Shape[];
const TAU = Math.PI * 2;
/** 不規則的一團：rough 是邊緣的起伏 */
function blob(
  r: Random,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rough: number,
  n = 16,
): string {
  const pts = Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * TAU;
    const q = 1 + r.signed() * rough;
    return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q];
  });
  return smooth(pts, true);
}
/** 飛出去的一滴：頭圓尾尖，朝外 */
function drop(x: number, y: number, a: number, w: number, len: number): string {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const p = (u: number, v: number) =>
    `${(x + u * c - v * s).toFixed(2)} ${(y + u * s + v * c).toFixed(2)}`;
  return `M${p(-len, 0)}C${p(-len * 0.4, w * 0.2)} ${p(-w * 0.7, w)} ${p(0, w)}C${p(w * 1.3, w)} ${p(w * 1.3, -w)} ${p(0, -w)}C${p(-w * 0.7, -w)} ${p(-len * 0.4, -w * 0.2)} ${p(-len, 0)}Z`;
}
/** 液體：底色、比較深的邊、一點反光 */
const wet = (d: string, color: string, shine = 0.16): Shape[] => [
  path(d, { fill: color, stroke: mix(color, '#000000', 0.4), width: 1.1, join: 'round' }),
  {
    type: 'group',
    clip: d,
    items: [
      {
        type: 'group',
        x: -2.4,
        y: -2.8,
        items: [path(d, { stroke: mix(color, '#ffffff', 0.55), width: 2, opacity: shine })],
      },
    ],
  },
];
const spray = (
  r: Random,
  count: number,
  from: number,
  to: number,
  color: string,
  big = 5,
): Shape[] => {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = r.range(0, TAU);
    const q = from + (to - from) * r.next() ** 1.5;
    const w = (big * (0.12 + r.next() ** 3)) / (1 + (q - from) / 90);
    d += drop(Math.cos(a) * q, Math.sin(a) * q, a, w, w * r.range(1.1, 4.5));
  }
  return d ? [path(d, { fill: color })] : [];
};
const DRAW: Record<StainKind, Draw> = {
  splat: (r, k, color) => {
    /* 中央一團＋往外噴的尖刺 */
    const n = 30;
    const pts: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r.signed() * 0.05;
      const spike = i % 2 === 0 && r.next() < 0.35 + k * 0.45;
      const q = spike ? r.range(48, 58 + 36 * k) : r.range(25, 35);
      pts.push([Math.cos(a) * q, Math.sin(a) * q]);
      if (spike) {
        const b = a + 0.07;
        pts.push([Math.cos(b) * q * 0.99, Math.sin(b) * q * 0.99]);
      }
    }
    return [
      ...spray(r, Math.round(26 + 110 * k), 44, 84 + 40 * k, color, 6.5),
      ...wet(smooth(pts, true), color),
    ];
  },
  drip: (r, k, color) => {
    /* 上緣一道，往下流出長短不一的幾條（由右到左畫） */
    const n = 7 + Math.round(6 * k);
    const list = Array.from({ length: n }, (_, i) => ({
      x: 88 - (176 * (i + r.range(0.25, 0.75))) / n,
      w: r.range(2.4, 6.4),
      y: -62 + r.next() ** 1.5 * (70 + 95 * k),
    }));
    let d = `M-98 -98C-60 -103 50 -101 98 -97L97 -78`;
    for (const [i, c] of list.entries()) {
      const base = -78 + r.range(-7, 7);
      const next = list[i + 1];
      const gap = next ? (c.x - c.w + next.x + next.w) / 2 : -98;
      const bulb = c.w * 1.3;
      d += `C${c.x + c.w * 2.2} ${base} ${c.x + c.w} ${base + 4} ${c.x + c.w} ${base + 14}L${c.x + c.w * 0.8} ${c.y - bulb}C${c.x + bulb * 1.15} ${c.y + bulb * 0.4} ${c.x + bulb * 0.8} ${c.y + bulb * 1.5} ${c.x} ${c.y + bulb * 1.5}C${c.x - bulb * 0.8} ${c.y + bulb * 1.5} ${c.x - bulb * 1.15} ${c.y + bulb * 0.4} ${c.x - c.w * 0.8} ${c.y - bulb}L${c.x - c.w} ${base + 14}C${c.x - c.w} ${base + 4} ${c.x - c.w * 1.6} ${base - 3} ${gap} ${base - 3}`;
    }
    return wet(`${d}L-98 -98Z`, color, 0.24);
  },
  pool: (r, k, color) => {
    const d = `${blob(r, 0, 6, 82, 54, 0.1 + k * 0.1, 13)}`;
    const small = Array.from({ length: 2 + Math.round(6 * k) }, () => {
      const a = r.range(0, TAU);
      const q = r.range(7, 14) * (0.4 + r.next());
      return blob(r, Math.cos(a) * 91, Math.sin(a) * 66 + 6, q, q * 0.7, 0.1, 9);
    }).join('');
    return [
      ...wet(small, color),
      path(d, {
        fill: radial(
          0,
          0,
          92,
          [0, mix(color, '#000000', 0.38)],
          [0.7, mix(color, '#000000', 0.12)],
          [1, color],
        ),
        stroke: mix(color, '#000000', 0.45),
        width: 1.4,
      }),
      {
        type: 'group',
        clip: d,
        items: [
          path(blob(r, -30, -16, 26, 7, 0.16), { fill: '#ffffff', opacity: 0.13 }),
          path(blob(r, 26, 28, 13, 3, 0.2), { fill: '#ffffff', opacity: 0.09 }),
        ],
      },
    ];
  },
  smear: (r, k, color) => {
    /* 一條條的乾刷痕，左邊濃、右邊淡 */
    const fade = (a: number) =>
      linear(-90, 0, 96, 0, [0, color], [0.45, alpha(color, 0.75 * a)], [1, alpha(color, 0)]);
    const strips = Array.from({ length: 30 }, (_, i) => {
      const y = -31 + (62 * i) / 29 + r.signed() * 2;
      const edge = 1 - (Math.abs(y) / 36) ** 2;
      const [x0, x1] = [
        -84 + r.range(-7, 9) + (1 - edge) * 10,
        96 - r.next() ** 1.5 * (40 + 80 * k),
      ];
      const w = r.range(0.8, 3.1);
      const bow = -11 * (1 - (y / 40) ** 2);
      return path(
        `M${x0} ${y - w}Q0 ${y - w + bow} ${x1} ${y + 2}Q0 ${y + w + bow} ${x0} ${y + w}Z`,
        { fill: fade(r.range(0.6, 1)) },
      );
    });
    return [
      path(blob(r, -66, 0, 28, 33, 0.09), { fill: color, opacity: 0.88 }),
      ...strips,
      ...spray(r, Math.round(26 * k), 50, 96, color, 2.6),
    ];
  },
  hand: (_r, k, color, seed) =>
    handprint(5, 24, 78, color, seed, { drag: k > 0.55 ? (k - 0.5) * 190 : 0 }),
  shoe: (r, k, color) => {
    const sole = 'M-23 -4C-37 -46 -33 -90 -2 -96C31 -96 36 -50 25 -6C21 6 -19 8 -23 -4Z';
    const heel = 'M-21 26C-22 18 21 16 22 26C26 58 25 92 1 95C-24 93 -25 58 -21 26Z';
    const tread: Shape[] = [];
    for (let y = -90; y < 95; y += 9.5)
      tread.push(
        path(`M-42 ${y}L-20 ${y + 7}L0 ${y}L20 ${y + 7}L42 ${y}`, {
          stroke: color,
          width: 4.6 * r.range(0.8, 1.05),
          join: 'round',
        }),
      );
    /* 沒有印到的地方 */
    const bare: Shape[] = [];
    const both = sole + heel;
    return [
      {
        type: 'group',
        rotate: 5,
        items: [
          path(both, { fill: color, opacity: 0.16 }),
          { type: 'group', clip: both, items: [...tread, ...bare] },
          path(both, {
            stroke: color,
            width: 2.4,
            opacity: 0.75,
            dash: k > 0.3 ? [r.range(40, 70), 3 + 16 * k, 24, 5 + 9 * k] : undefined,
          }),
        ],
      },
      ...spray(r, Math.round(46 * k), 38, 102, color, 3),
    ];
  },
  coffee: (r, k, color) => {
    /* 杯底的一圈：疊幾條寬窄不一的弧，邊緣最深 */
    const out: Shape[] = [];
    const [x, y] = [r.signed() * 3, r.signed() * 3];
    const ring = (q: number, w: number, a: number, from: number, span: number) => {
      const pts = Array.from({ length: 30 }, (_, i): Pt => {
        const t = from + (i / 29) * span;
        const s = q + Math.sin(t * 3 + from) * 1.3 + r.signed() * 0.35;
        return [x + Math.cos(t) * s, y + Math.sin(t) * s];
      });
      out.push(path(smooth(pts), { stroke: color, width: w, opacity: a, cap: 'round' }));
    };
    out.push(
      circle(x, y, 78, {
        fill: radial(
          x,
          y,
          78,
          [0, alpha(color, 0.03)],
          [0.8, alpha(color, 0.09)],
          [1, alpha(color, 0.2)],
        ),
      }),
    );
    ring(79, 5.4, 0.3, 0, TAU);
    ring(82, 1.7, 0.75, r.range(0, 6), 4.6);
    ring(76.4, 1.3, 0.5, r.range(0, 6), 4);
    ring(79.5, 7.5, 0.26, r.range(0, 6), 2.6);
    ring(80.5, 3, 0.42, r.range(0, 6), 1.8);
    const a = r.range(0, TAU);
    const tail = blob(
      r,
      x + Math.cos(a) * 88,
      y + Math.sin(a) * 88,
      11 + 8 * k,
      9 + 6 * k,
      0.14,
      11,
    );
    if (k > 0.2)
      out.push(
        path(tail, { fill: color, opacity: 0.22 }),
        path(tail, { stroke: color, width: 1.3, opacity: 0.6 }),
      );
    for (let i = 0; i < Math.round(12 * k); i++) {
      const b = r.range(0, TAU);
      const q = r.range(20, 108);
      const s = r.range(0.8, 4.6);
      out.push(
        circle(Math.cos(b) * q, Math.sin(b) * q, s, {
          fill: alpha(color, 0.25),
          stroke: color,
          width: 0.8,
          opacity: 0.8,
        }),
      );
    }
    return out;
  },
  ink: (r, k, color) => {
    /* 滲開的毛邊＋濃的中心 */
    const hairs: Shape[] = [];
    let d = '';
    for (let i = 0; i < 150; i++) {
      const a = r.range(0, TAU);
      const [q, len] = [r.range(38, 49), r.range(4, 11 + 22 * k)];
      d += `M${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}L${(Math.cos(a + r.signed() * 0.09) * (q + len)).toFixed(1)} ${(Math.sin(a + r.signed() * 0.09) * (q + len)).toFixed(1)}`;
    }
    hairs.push(path(d, { stroke: color, width: 1, opacity: 0.42, cap: 'round' }));
    return [
      circle(0, 0, 62 + 16 * k, {
        fill: radial(
          0,
          0,
          62 + 16 * k,
          [0, alpha(color, 0.6)],
          [0.66, alpha(color, 0.3)],
          [1, alpha(color, 0)],
        ),
      }),
      ...hairs,
      path(blob(r, 0, 0, 47, 46, 0.09, 22), { fill: color, opacity: 0.94 }),
      path(blob(r, -7, -5, 30, 28, 0.12), { fill: mix(color, '#ffffff', 0.12), opacity: 0.5 }),
      ...spray(r, Math.round(12 + 44 * k), 58, 104, color, 5.5),
    ];
  },
  bullet: (r, k, color) => {
    const hole = r.range(17, 20);
    const petals = 9 + Math.round(5 * k);
    const out: Shape[] = [];
    /* 周圍凹陷的影子 */
    out.push(
      circle(0, 0, 62, {
        fill: radial(
          0,
          0,
          62,
          [0, 'rgba(0,0,0,0.75)'],
          [0.45, 'rgba(0,0,0,0.34)'],
          [1, 'rgba(0,0,0,0)'],
        ),
      }),
    );
    let cracks = '';
    for (let i = 0; i < Math.round(3 + 12 * k); i++) {
      let a = r.range(0, TAU);
      let q = hole + 8;
      cracks += `M${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`;
      const end = r.range(42, 60 + 44 * k);
      while (q < end) {
        q += r.range(6, 15);
        a += r.signed() * 0.11;
        cracks += `L${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`;
      }
    }
    out.push(
      path(cracks, { stroke: '#000000', width: 1.7, opacity: 0.7, join: 'round', cap: 'round' }),
    );
    /* 往外翻的金屬片 */
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * TAU + r.signed() * 0.09;
      const half = (Math.PI / petals) * r.range(0.8, 1.08);
      const len = hole + r.range(8, 17);
      const p = (q: number, b: number): Pt => [Math.cos(b) * q, Math.sin(b) * q];
      const light = 0.5 + 0.5 * Math.cos(a + 2.3);
      out.push(
        path(
          polygon([
            p(hole * 0.88, a - half),
            p(len * 0.94, a - half * 0.55),
            p(len, a + half * 0.1),
            p(len * 0.9, a + half * 0.7),
            p(hole * 0.88, a + half),
          ]),
          {
            fill: mix(mix(color, '#000000', 0.55), mix(color, '#ffffff', 0.55), light),
            stroke: '#17191c',
            width: 0.9,
            join: 'round',
          },
        ),
      );
    }
    out.push(
      path(blob(r, 0, 0, hole, hole, 0.06, 14), {
        fill: radial(0, 0, hole, [0, '#000000'], [0.8, '#050506'], [1, '#1d1f22']),
      }),
    );
    return out;
  },
  crack: (r, k, color) => {
    /* 從撞擊點放射，再用斷斷續續的圈連起來 */
    const n = 13 + Math.round(9 * k);
    const rays = Array.from({ length: n }, (_, i) => {
      const a0 = (i / n) * TAU + r.signed() * 0.12;
      const len = r.range(56, 100) * (0.75 + 0.35 * k);
      let a = a0;
      const pts: Pt[] = [];
      for (let q = r.range(3, 7); q < len; q += r.range(7, 15)) {
        a += r.signed() * 0.055;
        pts.push([Math.cos(a) * q, Math.sin(a) * q]);
      }
      return { a: a0, len, pts };
    });
    const main = rays.map((l) => polygon(l.pts, false)).join('');
    let web = '';
    let shards = '';
    for (const q of [13, 25, 40, 58, 77].slice(0, 3 + Math.round(2 * k)))
      for (let i = 0; i < n; i++) {
        const [s, e] = [rays[i]!, rays[(i + 1) % n]!];
        if (s.len < q || e.len < q || r.next() > 0.86 - q / 160 + k * 0.2) continue;
        const near = (l: typeof s, d: number) =>
          l.pts.reduce(
            (b, p) =>
              Math.abs(Math.hypot(p[0], p[1]) - d) < Math.abs(Math.hypot(b[0], b[1]) - d) ? p : b,
            l.pts[0]!,
          );
        const [p, t] = [near(s, q + r.signed() * 4), near(e, q + r.signed() * 4)];
        web += polygon([p, t], false);
        if (r.next() < 0.3) shards += polygon([p, t, near(e, q - 12), near(s, q - 12)]);
      }
    const all = main + web;
    return [
      path(shards, { fill: color, opacity: 0.12 }),
      {
        type: 'group',
        x: 1.1,
        y: 1.3,
        items: [path(all, { stroke: '#000000', width: 1.5, opacity: 0.45, join: 'round' })],
      },
      path(main, { stroke: color, width: 1.4, opacity: 0.95, join: 'round' }),
      path(web, { stroke: color, width: 0.9, opacity: 0.8 }),
      circle(0, 0, 12, {
        fill: radial(
          0,
          0,
          12,
          [0, alpha(color, 0.95)],
          [0.4, alpha(color, 0.6)],
          [1, alpha(color, 0)],
        ),
      }),
    ];
  },
  claw: (r, k, color) => {
    const out: Shape[] = [];
    for (let i = 0; i < 4; i++) {
      const x = -54 + i * 36 + r.signed() * 3;
      const [top, end] = [
        -84 + Math.abs(i - 1.4) * 13 + r.signed() * 6,
        88 - Math.abs(i - 1.7) * 19 + r.signed() * 7,
      ];
      const w = r.range(4.6, 6.2) + 4 * k;
      const lean = 22;
      const n = 13;
      const [left, right]: [Pt[], Pt[]] = [[], []];
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const half = w * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.75 * (1 - t * 0.32);
        const cx = x + lean * (0.5 - t) * 1.5 + 8 * Math.sin(Math.PI * t);
        const y = top + (end - top) * t;
        left.push([cx - half * r.range(0.72, 1.2 + k * 0.2), y]);
        right.push([cx + half * r.range(0.72, 1.2 + k * 0.2), y]);
      }
      const d = polygon([...left, ...right.reverse()]);
      out.push(
        {
          type: 'group',
          x: -1.8,
          y: -1.4,
          items: [
            path(d, {
              fill: '#ffffff',
              opacity: 0.34,
              stroke: '#ffffff',
              width: 1.6,
              join: 'round',
            }),
          ],
        },
        path(d, { fill: color, stroke: mix(color, '#000000', 0.5), width: 1, join: 'round' }),
        {
          type: 'group',
          clip: d,
          items: [
            {
              type: 'group',
              x: 2.6,
              items: [path(d, { fill: mix(color, '#000000', 0.7), opacity: 0.8 })],
            },
          ],
        },
      );
    }
    return out;
  },
  burn: (r, k, color) => {
    const s = 46 + 22 * k;
    const pts = Array.from({ length: 26 }, (_, i): Pt => {
      const a = (i / 26) * TAU;
      return [Math.cos(a) * (1 + r.signed() * 0.17), Math.sin(a) * (1 + r.signed() * 0.17)];
    });
    const at = (q: number) =>
      smooth(
        pts.map(([x, y]): Pt => [x * q, y * q]),
        true,
      );
    return [
      circle(0, 0, s * 1.55, {
        fill: radial(
          0,
          0,
          s * 1.55,
          [0, alpha(mix(color, '#7a4312', 0.4), 0.9)],
          [0.62, alpha(mix(color, '#8a5520', 0.55), 0.6)],
          [1, alpha('#a87333', 0)],
        ),
      }),
      path(at(s * 1.13), { fill: mix(color, '#5a2e10', 0.35), opacity: 0.75 }),
      path(at(s), { fill: '#0b0604', stroke: color, width: 4, join: 'round' }),
      path(at(s * 0.985), {
        stroke: '#d9702a',
        width: 1.1,
        opacity: 0.55,
        dash: [r.range(9, 15), 7, 4, 11],
      }),
      path(at(s * 0.9), { fill: '#000000' }),
      ...spray(r, Math.round(34 * k), s * 1.1, 100, '#1a0d06', 2.6),
    ];
  },
};
/** 中心在 (0, 0)、大約 200 × 200 */
export function stainShapes(
  s: Pick<Stain, 'kind' | 'color' | 'mess' | 'alpha' | 'rotate' | 'seed'>,
): Shape {
  const seed = `${s.kind}-${s.seed}`;
  return {
    type: 'group',
    rotate: s.rotate,
    opacity: s.alpha / 100,
    items: DRAW[s.kind](createRandom(seed), s.mess / 100, s.color, seed),
  };
}
