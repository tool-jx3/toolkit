/** 手：每個姿勢分成「在道具後面」與「在道具前面」兩層。道具的握點是 (0, 0)，手掌大約 100 寬 */
import type { Shape } from '@/core/vector';
import { mix, type Pt, path, smooth } from '@/core/vector/kit';
import { deep, finger, flesh, type Ink, type Pen, pale, pen } from './ink';

export const POSES = [
  'grip',
  'pinch',
  'show',
  'palm',
  'hang',
  'edge',
  'open',
  'peace',
  'point',
  'thumb',
  'ok',
  'fist',
  'heart',
  'reach',
  'gun',
  'call',
] as const;
export type PoseId = (typeof POSES)[number];
export const SLEEVES = [
  'none',
  'shirt',
  'hoodie',
  'suit',
  'lace',
  'kimono',
  'glove',
  'half',
  'bandage',
  'bangle',
] as const;
export type SleeveId = (typeof SLEEVES)[number];
export interface HandLook {
  pose: PoseId;
  skin: string;
  nail: string;
  sleeve: SleeveId;
  sleeveColor: string;
  /** 手臂多長（%） */
  arm?: number;
}
interface Arm {
  /** 手腕、手肘的方向 */
  from: Pt;
  to: Pt;
  w0?: number;
  w1?: number;
}
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** 沿著手臂的座標：u 是離手腕多遠、v 是左右 */
const along = (a: Arm) => {
  const l = Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]);
  const [dx, dy] = [(a.to[0] - a.from[0]) / l, (a.to[1] - a.from[1]) / l];
  return {
    l,
    at: (u: number, v: number): Pt => [a.from[0] + dx * u - dy * v, a.from[1] + dy * u + dx * v],
  };
};
const S = (pts: readonly Pt[], closed = true) => smooth(pts, closed);
const P = (pts: readonly Pt[]) =>
  `M${pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`;

function arm(p: Pen, h: HandLook, full: Arm, skin: string): Shape[] {
  const a: Arm = { ...full, to: lerp(full.from, full.to, (h.arm ?? 100) / 100) };
  const [w0, w1] = [(a.w0 ?? 58) / 2, (a.w1 ?? 84) / 2];
  const { l, at } = along(a);
  const half = (u: number) => w0 + (w1 - w0) * (Math.max(0, u) / l) ** 0.8;
  const out: Shape[] = [];
  const edge: Pt[] = [];
  const back: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const u = (l * i) / 8;
    edge.push(at(u, -half(u)));
    back.push(at(u, half(u)));
  }
  const outline = (color: string, u0: number, extra: (u: number) => number, wavy = 0): Shape[] => {
    const A: Pt[] = [];
    const B: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = u0 + ((l - u0) * i) / 8;
      const w = half(u) + extra(u) + (wavy && i % 2 ? wavy : 0);
      A.push(at(u, -w));
      B.push(at(u, w));
    }
    const d = `${S(A, false)}L${B[8]![0]} ${B[8]![1]}${S([...B].reverse(), false).replace(/^M/, 'L')}Z`;
    const shadeIn = B.map((q, i) => lerp(q, A[i]!, 0.26 + (i % 2) * 0.06));
    return [
      p.solid(d, color),
      ...(p.k.shade
        ? [
            path(
              `${S(B, false)}L${shadeIn[8]![0]} ${shadeIn[8]![1]}${S([...shadeIn].reverse(), false).replace(/^M/, 'L')}Z`,
              { fill: deep(color, 0.2) },
            ),
          ]
        : []),
    ];
  };
  /* 手臂本身 */
  const body = `${S(edge, false)}L${back[8]![0]} ${back[8]![1]}${S([...back].reverse(), false).replace(/^M/, 'L')}Z`;
  out.push(path(body, { fill: skin }));
  if (p.k.shade) {
    const inn = back.map((q, i) => lerp(q, edge[i]!, 0.24));
    out.push(
      path(
        `${S(back, false)}L${inn[8]![0]} ${inn[8]![1]}${S([...inn].reverse(), false).replace(/^M/, 'L')}Z`,
        { fill: flesh(p.k, skin) },
      ),
    );
  }
  if (p.k.w)
    out.push(
      ...[edge, back].map((e) =>
        path(S(e, false), {
          stroke: p.k.line || deep(skin, 0.62),
          width: p.k.w,
          cap: 'round' as const,
        }),
      ),
    );
  const c = h.sleeveColor;
  const band = (u0: number, u1: number, extra: number, color: string, round = 7): Shape[] => {
    const [a0, a1] = [half(u0) + extra, half(u1) + extra];
    const q = (u: number, v: number) =>
      at(u, v)
        .map((n) => n.toFixed(1))
        .join(' ');
    return [
      p.solid(
        `M${q(u0, -a0)}Q${q(u0 + round, 0)} ${q(u0, a0)}L${q(u1, a1)}Q${q(u1 + round, 0)} ${q(u1, -a1)}Z`,
        color,
      ),
      ...p.dim(
        `M${q(u0 + 2, a0 * 0.45)}L${q(u0, a0)}L${q(u1, a1)}L${q(u1 + 3, a1 * 0.45)}Z`,
        color,
      ),
    ];
  };
  switch (h.sleeve) {
    case 'none':
      break;
    case 'shirt':
      out.push(
        ...outline(c, 84, () => 10),
        ...band(62, 104, 9, pale(c, 0.55)),
        ...button(p, at(84, -half(84) * 0.45), deep(c, 0.3)),
      );
      break;
    case 'hoodie':
      out.push(...outline(c, 78, (u) => 8 + Math.min(26, (u - 78) * 0.34)), ...band(46, 88, 6, c));
      for (let i = -3; i <= 3; i++)
        out.push(p.stroke(`M${at(50 + 3, i * 8.6).join(' ')}L${at(88, i * 9).join(' ')}`, c, 0.5));
      break;
    case 'suit':
      out.push(...band(56, 90, 7, '#ffffff'), ...outline(c, 74, () => 14));
      for (const i of [0, 1, 2])
        out.push(...button(p, at(96 + i * 15, -half(96) - 3), pale(c, 0.45)));
      break;
    case 'lace': {
      out.push(...outline(c, 70, () => 7));
      const n = 7;
      const w = half(60) + 24;
      let d = `M${at(78, -half(78) - 7).join(' ')}L${at(44, -w).join(' ')}`;
      for (let i = 0; i < n; i++) {
        const v0 = -w + (2 * w * i) / n;
        const v1 = -w + (2 * w * (i + 1)) / n;
        d += `Q${at(26, (v0 + v1) / 2).join(' ')} ${at(44, v1).join(' ')}`;
      }
      d += `L${at(78, half(78) + 7).join(' ')}Z`;
      out.push(p.solid(d, '#ffffff'));
      for (let i = 1; i < n; i++)
        out.push(
          p.stroke(
            `M${at(46, -w + (2 * w * i) / n).join(' ')}L${at(76, (-w + (2 * w * i) / n) * 0.62).join(' ')}`,
            '#cfc3d8',
            0.5,
          ),
        );
      out.push(...band(72, 88, 9, pale(c, 0.25)));
      break;
    }
    case 'kimono': {
      const d = `M${at(66, -half(66) - 14).join(' ')}Q${at(74, 0).join(' ')} ${at(60, half(60) + 30).join(' ')}L${at(120, half(120) + 118).join(' ')}Q${at(l * 0.8, half(l) + 130).join(' ')} ${at(l, half(l) + 34).join(' ')}L${at(l, -half(l) - 16).join(' ')}Z`;
      out.push(
        p.solid(d, c),
        ...p.dim(
          `M${at(60, half(60) + 30).join(' ')}L${at(120, half(120) + 118).join(' ')}Q${at(l * 0.8, half(l) + 130).join(' ')} ${at(l, half(l) + 34).join(' ')}Q${at(l * 0.6, half(l) + 60).join(' ')} ${at(60, half(60) + 30).join(' ')}Z`,
          c,
        ),
        path(
          `M${at(66, -half(66) - 14).join(' ')}Q${at(74, 0).join(' ')} ${at(60, half(60) + 30).join(' ')}L${at(120, half(120) + 118).join(' ')}`,
          { stroke: pale(c, 0.6), width: 9, join: 'round', cap: 'round' },
        ),
        p.stroke(
          `M${at(66, -half(66) - 14).join(' ')}Q${at(74, 0).join(' ')} ${at(60, half(60) + 30).join(' ')}L${at(120, half(120) + 118).join(' ')}`,
          c,
          0.8,
        ),
      );
      break;
    }
    case 'glove':
      out.push(...band(58, 80, 9, c));
      break;
    case 'half':
      out.push(...band(-8, 62, 2.5, c), ...band(54, 68, 5, deep(c, 0.12)));
      break;
    case 'bandage':
      for (let i = 0; i < 7; i++) {
        const u = -4 + i * 18;
        const w = half(u) + 2.5;
        out.push(
          p.solid(
            P([at(u, -w), at(u + (i % 2 ? 12 : -2), w), at(u + 22, w), at(u + 21, -w)]),
            i % 2 ? '#fffdf6' : '#f1eadb',
          ),
        );
      }
      break;
    case 'bangle':
      out.push(
        ...band(26, 38, 5, c),
        ...p.glint(P([at(28, -16), at(29, -4), at(33, -4), at(32, -16)]), 0.7),
      );
      break;
  }
  return out;
}
const button = (p: Pen, [x, y]: Pt, c: string): Shape[] => [
  {
    type: 'circle',
    x,
    y,
    r: 4.6,
    fill: c,
    stroke: p.k.w ? p.k.line || deep(c, 0.6) : undefined,
    width: p.k.w * 0.6,
  },
];

export interface HandLayers {
  back: Shape[];
  front: Shape[];
}
/**
 * wide：拿的東西有多粗（半徑），只影響「握著」。
 */
export function hand(h: HandLook, ink: Ink, wide = 12): HandLayers {
  const gloved = h.sleeve === 'glove';
  const p = pen(gloved ? { ...ink, tone: deep(h.sleeveColor, 0.3) } : ink);
  const skin = gloved ? h.sleeveColor : h.skin;
  const nail = gloved ? undefined : h.nail || mix(h.skin, '#ff9aa5', 0.35);
  const F = (pts: Pt[], w0: number, w1: number, o: Parameters<typeof finger>[5] = {}) =>
    finger(p, pts, w0, w1, skin, { ...o, nail: o.nail && nail });
  const N = 'y';
  /** 彎起來的手指：只看得到最後一兩節 */
  const T = (a: Pt, b: Pt, w0: number, w1: number) => F([a, b], w0, w1, { nail: N, closed: true });
  const palm = (pts: Pt[]): Shape[] => [p.solid(S(pts), skin)];
  const crease = (d: string, t = 0.6) => p.stroke(d, skin, t);
  const blush = (d: string): Shape[] => (p.k.shade ? [path(d, { fill: flesh(p.k, skin) })] : []);
  const A = (from: Pt, to: Pt, w0?: number, w1?: number) => arm(p, h, { from, to, w0, w1 }, skin);
  switch (h.pose) {
    /* 握著：四根手指從右邊繞到前面，拇指在後面露一點 */
    case 'grip': {
      const k = wide;
      const x = k + 34;
      return {
        back: [
          ...A([x + 8, 74], [x + 96, 330]),
          ...F(
            [
              [x - 4, 6],
              [k * 0.7 + 8, -34],
              [-k * 0.35 - 6, -58],
            ],
            30,
            22,
          ),
          ...palm([
            [k - 4, -48],
            [x - 6, -56],
            [x + 22, -34],
            [x + 32, 14],
            [x + 30, 66],
            [x + 6, 92],
            [x - 24, 76],
            [k - 6, 56],
          ]),
        ],
        front: [
          ...F(
            [
              [x + 10, 52],
              [k * 0.7 + 6, 62],
              [-k * 0.55 - 2, 56],
            ],
            25,
            19,
            { nail: N, joints: [0.42] },
          ),
          ...F(
            [
              [x + 16, 26],
              [k * 0.7 + 8, 37],
              [-k * 0.72 - 8, 33],
            ],
            28,
            21,
            { nail: N, joints: [0.42] },
          ),
          ...F(
            [
              [x + 18, -2],
              [k * 0.7 + 10, 9],
              [-k * 0.76 - 10, 7],
            ],
            29,
            22,
            { nail: N, joints: [0.42] },
          ),
          ...F(
            [
              [x + 12, -30],
              [k * 0.7 + 10, -19],
              [-k * 0.6 - 8, -18],
            ],
            28,
            21,
            { nail: N, joints: [0.42] },
          ),
          ...blush(
            S([
              [x + 20, 62],
              [x + 31, 30],
              [x + 34, 60],
              [x + 24, 84],
              [x + 4, 88],
            ]),
          ),
        ],
      };
    }
    /* 捏著薄的東西：手指在後面、拇指壓在前面 */
    case 'pinch':
      return {
        back: [
          ...A([30, 128], [74, 372]),
          ...F(
            [
              [14, 50],
              [-8, 4],
              [-20, -40],
            ],
            28,
            21,
          ),
          ...F(
            [
              [34, 46],
              [22, -4],
              [14, -52],
            ],
            29,
            21,
          ),
          ...palm([
            [-22, 40],
            [10, 24],
            [52, 24],
            [74, 48],
            [74, 96],
            [58, 138],
            [16, 144],
            [-10, 104],
          ]),
          ...F(
            [
              [62, 46],
              [66, 10],
              [44, 2],
            ],
            27,
            21,
            { joints: [0.5] },
          ),
          ...F(
            [
              [70, 74],
              [84, 46],
              [66, 32],
            ],
            25,
            19,
            { joints: [0.5] },
          ),
        ],
        front: [
          ...F(
            [
              [24, 112],
              [-14, 72],
              [-14, 34],
              [-4, 2],
            ],
            44,
            24,
            { nail: N, side: -1, joints: [0.62] },
          ),
        ],
      };
    /* 拿給別人看（手機、照片、牌）：手指從右邊繞到前面，拇指在左邊 */
    case 'show':
      return {
        back: [
          ...A([18, 128], [52, 372]),
          ...palm([
            [-44, 26],
            [-10, 6],
            [30, -20],
            [66, -26],
            [80, 0],
            [80, 60],
            [64, 108],
            [46, 140],
            [-4, 142],
            [-32, 98],
          ]),
        ],
        front: [
          ...F(
            [
              [-14, 112],
              [-46, 66],
              [-58, 18],
              [-52, -22],
            ],
            42,
            23,
            { nail: N, side: 1, joints: [0.62] },
          ),
          ...T([68, 68], [46, 62], 23, 20),
          ...T([72, 42], [46, 35], 25, 21),
          ...T([73, 14], [46, 6], 26, 21),
          ...T([70, -15], [46, -24], 25, 20),
        ],
      };
    /* 手心朝上托著 */
    case 'palm':
      return {
        back: [
          ...F(
            [
              [24, 18],
              [-34, 10],
              [-84, -8],
            ],
            26,
            18,
          ),
        ],
        front: [
          ...A([92, 60], [196, 300]),
          ...palm([
            [-22, 6],
            [30, -4],
            [74, 0],
            [108, 30],
            [116, 66],
            [84, 84],
            [40, 58],
            [-8, 34],
          ]),
          ...F(
            [
              [2, 26],
              [-52, 22],
              [-100, 2],
            ],
            27,
            19,
            { nail: undefined, joints: [0.5] },
          ),
          ...F(
            [
              [10, 40],
              [-40, 42],
              [-84, 26],
            ],
            25,
            18,
            { joints: [0.5] },
          ),
          ...F(
            [
              [74, 26],
              [36, 10],
              [2, -14],
            ],
            34,
            22,
            { nail: N, side: -1 },
          ),
        ],
      };
    /* 提著：手臂從上面下來，四根手指勾住提把 */
    case 'hang':
      return {
        back: [
          ...A([10, -104], [44, -350]),
          ...F(
            [
              [44, -70],
              [68, -36],
              [60, 2],
            ],
            30,
            21,
            { nail: N, side: -1 },
          ),
          ...palm([
            [-40, -96],
            [6, -112],
            [48, -98],
            [56, -54],
            [48, -12],
            [4, -6],
            [-36, -14],
            [-46, -54],
          ]),
        ],
        front: [
          ...F(
            [
              [-32, -52],
              [-38, -16],
              [-28, 8],
            ],
            24,
            20,
            { joints: [0.45] },
          ),
          ...F(
            [
              [-8, -56],
              [-13, -14],
              [-5, 14],
            ],
            26,
            22,
            { joints: [0.45] },
          ),
          ...F(
            [
              [16, -56],
              [13, -14],
              [18, 14],
            ],
            26,
            22,
            { joints: [0.45] },
          ),
          ...F(
            [
              [40, -52],
              [40, -16],
              [41, 8],
            ],
            25,
            21,
            { joints: [0.45] },
          ),
        ],
      };
    /* 扒著邊緣：只有四個指頭 */
    case 'edge':
      return {
        back: [],
        front: [
          ...F(
            [
              [-54, -14],
              [-56, 16],
              [-54, 38],
            ],
            25,
            20,
            { nail: N, closed: true },
          ),
          ...F(
            [
              [-20, -18],
              [-21, 22],
              [-20, 52],
            ],
            28,
            23,
            { nail: N, closed: true },
          ),
          ...F(
            [
              [16, -18],
              [16, 24],
              [16, 56],
            ],
            28,
            23,
            { nail: N, closed: true },
          ),
          ...F(
            [
              [51, -16],
              [52, 18],
              [51, 44],
            ],
            26,
            21,
            { nail: N, closed: true },
          ),
        ],
      };
    case 'open':
      return {
        back: [],
        front: [
          ...A([4, 92], [22, 350]),
          ...F(
            [
              [-34, 0],
              [-52, -50],
              [-62, -94],
            ],
            26,
            19,
            { joints: [0.5], side: -1 },
          ),
          ...F(
            [
              [-10, -10],
              [-16, -72],
              [-20, -128],
            ],
            28,
            20,
            { joints: [0.35, 0.66], side: -1 },
          ),
          ...F(
            [
              [18, -8],
              [22, -70],
              [26, -120],
            ],
            28,
            20,
            { joints: [0.35, 0.66] },
          ),
          ...F(
            [
              [42, 6],
              [58, -40],
              [72, -78],
            ],
            25,
            17,
            { joints: [0.45] },
          ),
          ...palm([
            [-46, 4],
            [-26, -18],
            [8, -26],
            [40, -14],
            [54, 14],
            [52, 58],
            [36, 100],
            [-20, 104],
            [-42, 58],
          ]),
          ...F(
            [
              [-14, 66],
              [-60, 40],
              [-92, 4],
            ],
            40,
            21,
            { side: -1 },
          ),
          ...patch([
            [-36, 6],
            [-8, -14],
            [30, -10],
            [44, 16],
            [40, 70],
            [20, 92],
            [-14, 90],
            [-30, 50],
          ]),
          crease('M-32 16C-10 26 20 22 40 8M-34 34C-12 34 2 52 4 84M-2 8C14 34 14 60 10 88', 0.5),
        ],
      };
    case 'peace':
      return {
        back: [],
        front: [
          ...A([4, 92], [22, 350]),
          ...F(
            [
              [-16, -4],
              [-36, -70],
              [-50, -126],
            ],
            28,
            20,
            { joints: [0.4, 0.7], side: -1 },
          ),
          ...F(
            [
              [14, -6],
              [26, -76],
              [40, -130],
            ],
            29,
            21,
            { joints: [0.4, 0.7] },
          ),
          ...palm([
            [-42, 2],
            [-14, -16],
            [22, -18],
            [48, 2],
            [54, 40],
            [38, 98],
            [-18, 102],
            [-42, 54],
          ]),
          ...patch([
            [-28, 4],
            [-10, -12],
            [20, -12],
            [28, 10],
            [0, 24],
            [-24, 20],
          ]),
          ...T([49, 16], [43, 50], 22, 19),
          ...T([36, 0], [27, 42], 25, 21),
          ...F(
            [
              [-22, 58],
              [-8, 41],
              [12, 36],
              [30, 39],
            ],
            29,
            21,
            { nail: N, closed: true },
          ),
        ],
      };
    case 'point':
      return {
        back: [],
        front: [
          ...A([4, 92], [22, 350]),
          ...F(
            [
              [-20, -2],
              [-26, -72],
              [-28, -134],
            ],
            28,
            19,
            { joints: [0.4, 0.7], side: -1 },
          ),
          ...palm([
            [-42, 2],
            [-14, -18],
            [24, -24],
            [50, -6],
            [54, 36],
            [38, 98],
            [-18, 102],
            [-42, 54],
          ]),
          ...patch([
            [-32, 6],
            [-18, -14],
            [-4, -12],
            [0, 10],
            [-14, 24],
          ]),
          ...T([47, 2], [43, 40], 22, 19),
          ...T([29, -14], [26, 32], 25, 21),
          ...T([4, -18], [5, 28], 26, 22),
          ...F(
            [
              [-22, 60],
              [-8, 42],
              [12, 38],
              [30, 42],
            ],
            29,
            21,
            { nail: N, closed: true },
          ),
        ],
      };
    case 'thumb':
      return {
        back: [],
        front: [
          ...A([40, 74], [196, 236]),
          ...F(
            [
              [-10, -20],
              [-18, -70],
              [-8, -118],
            ],
            36,
            22,
            { side: -1, joints: [0.6] },
          ),
          ...palm([
            [-40, -22],
            [-8, -38],
            [38, -30],
            [66, 4],
            [72, 54],
            [52, 88],
            [6, 90],
            [-34, 74],
            [-46, 26],
          ]),
          ...patch([
            [-28, -14],
            [-20, -34],
            [4, -36],
            [20, -22],
            [10, 0],
            [-20, 4],
          ]),
          ...F(
            [
              [52, -10],
              [-8, -12],
              [-46, -4],
            ],
            27,
            22,
            { joints: [0.35] },
          ),
          ...F(
            [
              [56, 16],
              [-10, 14],
              [-50, 20],
            ],
            27,
            22,
            { joints: [0.35] },
          ),
          ...F(
            [
              [54, 40],
              [-8, 38],
              [-46, 44],
            ],
            26,
            21,
            { joints: [0.35] },
          ),
          ...F(
            [
              [48, 62],
              [-2, 60],
              [-36, 66],
            ],
            24,
            19,
            { joints: [0.35] },
          ),
        ],
      };
    case 'ok':
      return {
        back: [],
        front: [
          ...A([4, 92], [22, 350]),
          ...F(
            [
              [8, -8],
              [14, -72],
              [20, -128],
            ],
            28,
            20,
            { joints: [0.35, 0.66] },
          ),
          ...F(
            [
              [30, -2],
              [44, -58],
              [58, -108],
            ],
            27,
            19,
            { joints: [0.35, 0.66] },
          ),
          ...F(
            [
              [46, 14],
              [68, -28],
              [88, -64],
            ],
            24,
            17,
            { joints: [0.45] },
          ),
          ...palm([
            [-42, 6],
            [-16, -14],
            [20, -20],
            [46, -4],
            [54, 30],
            [44, 92],
            [-14, 102],
            [-40, 56],
          ]),
          ...patch([
            [-6, 0],
            [14, -12],
            [36, -4],
            [44, 18],
            [24, 30],
            [0, 22],
          ]),
          ...F(
            [
              [-24, 6],
              [-40, -42],
              [-74, -50],
              [-84, -22],
            ],
            28,
            20,
            { joints: [0.45], side: -1 },
          ),
          ...F(
            [
              [-16, 66],
              [-52, 48],
              [-84, 6],
            ],
            38,
            21,
            { nail: N, side: -1 },
          ),
          ...patch([
            [-32, 14],
            [-16, 4],
            [0, 24],
            [-4, 70],
            [-20, 76],
            [-32, 48],
          ]),
        ],
      };
    case 'fist':
      return {
        back: [],
        front: [
          ...A([6, 88], [22, 350]),
          ...palm([
            [-48, -14],
            [-16, -36],
            [26, -36],
            [54, -14],
            [58, 34],
            [42, 94],
            [-18, 98],
            [-46, 48],
          ]),
          ...T([43, -14], [40, 28], 25, 21),
          ...T([19, -23], [18, 26], 27, 23),
          ...T([-7, -25], [-7, 26], 28, 24),
          ...T([-34, -16], [-31, 26], 27, 23),
          ...F(
            [
              [-28, 62],
              [-16, 47],
              [4, 42],
              [24, 46],
            ],
            30,
            22,
            { nail: N, closed: true },
          ),
        ],
      };
    case 'heart':
      return {
        back: [],
        front: [
          ...A([10, 92], [30, 350]),
          ...palm([
            [-36, -4],
            [-6, -24],
            [30, -24],
            [54, -4],
            [58, 36],
            [44, 96],
            [-10, 100],
            [-34, 54],
          ]),
          ...T([53, 6], [46, 42], 22, 18),
          ...T([36, -12], [31, 32], 25, 20),
          ...T([12, -20], [12, 26], 26, 22),
          ...F(
            [
              [-24, 62],
              [-34, 22],
              [-20, -18],
              [8, -52],
            ],
            36,
            21,
            { nail: N, side: -1 },
          ),
          ...F(
            [
              [2, 6],
              [-14, -40],
              [-28, -66],
            ],
            29,
            20,
            { side: 1, joints: [0.5] },
          ),
          ...heartAt(p, -12, -106, 0.34),
        ],
      };
    case 'reach':
      return {
        back: [],
        front: [
          ...A([70, 58], [276, 190]),
          ...F(
            [
              [14, -28],
              [-40, -58],
              [-86, -60],
            ],
            27,
            18,
            { joints: [0.5], nail: N },
          ),
          ...F(
            [
              [6, -8],
              [-58, -30],
              [-108, -24],
            ],
            28,
            19,
            { joints: [0.5], nail: N },
          ),
          ...F(
            [
              [8, 14],
              [-54, 6],
              [-100, 18],
            ],
            27,
            18,
            { joints: [0.5], nail: N },
          ),
          ...F(
            [
              [18, 34],
              [-30, 38],
              [-68, 54],
            ],
            24,
            16,
            { joints: [0.5], nail: N },
          ),
          ...palm([
            [-4, -26],
            [28, -46],
            [70, -26],
            [94, 18],
            [92, 66],
            [60, 78],
            [20, 58],
            [-2, 22],
          ]),
          ...patch([
            [-2, -18],
            [18, -32],
            [40, -20],
            [40, 34],
            [22, 42],
            [4, 20],
          ]),
          ...F(
            [
              [66, -14],
              [44, -58],
              [10, -86],
            ],
            34,
            20,
            { nail: N, side: -1 },
          ),
          ...patch([
            [44, -20],
            [62, -30],
            [80, -4],
            [66, 14],
            [48, 4],
          ]),
        ],
      };
    case 'gun':
      return {
        back: [],
        front: [
          ...A([48, 76], [170, 290]),
          ...F(
            [
              [-4, 6],
              [-70, -4],
              [-134, -14],
            ],
            27,
            18,
            { joints: [0.35, 0.68], side: -1 },
          ),
          ...F(
            [
              [-2, 20],
              [-66, 20],
              [-126, 10],
            ],
            27,
            18,
            { joints: [0.35, 0.68], side: -1 },
          ),
          ...palm([
            [-22, -10],
            [14, -28],
            [52, -20],
            [74, 16],
            [76, 62],
            [50, 88],
            [8, 82],
            [-16, 44],
          ]),
          ...patch([
            [-14, -4],
            [8, -16],
            [26, 0],
            [24, 28],
            [0, 32],
            [-12, 22],
          ]),
          ...F(
            [
              [50, 36],
              [2, 40],
              [-26, 44],
            ],
            25,
            21,
            { joints: [0.4] },
          ),
          ...F(
            [
              [46, 56],
              [6, 60],
              [-16, 64],
            ],
            23,
            19,
            { joints: [0.4] },
          ),
          ...F(
            [
              [34, 2],
              [16, -46],
              [22, -98],
            ],
            33,
            21,
            { nail: N, side: 1 },
          ),
          ...patch([
            [14, -10],
            [34, -22],
            [50, 4],
            [38, 20],
            [20, 14],
          ]),
        ],
      };
    case 'call':
      return {
        back: [],
        front: [
          ...A([10, 88], [38, 350]),
          ...palm([
            [-42, -8],
            [-12, -30],
            [30, -28],
            [54, -6],
            [58, 38],
            [44, 94],
            [-12, 98],
            [-40, 52],
          ]),
          ...T([34, -18], [30, 26], 25, 21),
          ...T([10, -22], [9, 28], 27, 22),
          ...T([-15, -20], [-14, 26], 26, 22),
          ...F(
            [
              [-20, 58],
              [-46, 6],
              [-56, -46],
            ],
            36,
            21,
            { nail: N, side: -1 },
          ),
          ...F(
            [
              [46, 2],
              [66, -44],
              [76, -84],
            ],
            25,
            18,
            { side: 1, joints: [0.5] },
          ),
          ...patch([
            [40, 4],
            [50, -10],
            [56, 6],
            [52, 30],
            [44, 24],
          ]),
        ],
      };
  }
  function patch(pts: Pt[]): Shape[] {
    return [path(S(pts), { fill: skin })];
  }
}
export function heartAt(p: Pen, x: number, y: number, s: number, color = '#ff5f8a'): Shape[] {
  return [
    {
      type: 'group',
      x,
      y,
      scale: s,
      items: [
        path(
          'M0 45C-32 20 -50 0 -48 -20C-46 -44 -14 -50 0 -24C14 -50 46 -44 48 -20C50 0 32 20 0 45Z',
          {
            fill: color,
            stroke: p.k.w ? p.k.line || deep(color, 0.55) : undefined,
            width: p.k.w / s,
            join: 'round',
          },
        ),
      ],
    },
  ];
}
