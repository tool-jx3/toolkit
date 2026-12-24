/** 頭：臉、表情、髮型、種族特徵（規格 3.4）。臉的中心 x＝0，頭頂 y＝0、下巴 y＝139。純資料。 */
import { num, type Shape } from '@/core/vector';
import { circle, mix, type Pt, path } from '@/core/vector/kit';
import {
  at,
  cloth,
  dark,
  type Frame,
  fillOnly,
  fold,
  INK,
  light,
  mirror,
  oval,
  pair,
  seam,
} from './body';
import { fur } from './sew';

const p2 = (x: number, y: number) => `${num(x)} ${num(y)}`;

/* ---------- 臉 ---------- */

export const FACE_PATH =
  'M-46 60C-49 98 -38 121 -14 135Q0 142 14 135C38 121 49 98 46 60C44 10 -44 10 -46 60Z';
export const MOODS = [
  'calm',
  'smile',
  'grin',
  'smirk',
  'serious',
  'angry',
  'sad',
  'cry',
  'shy',
  'surprised',
  'tired',
  'scared',
  'closed',
  'wink',
] as const;
export type MoodId = (typeof MOODS)[number];
export const EYES = ['round', 'almond', 'droopy', 'upturned', 'narrow'] as const;
export type EyeId = (typeof EYES)[number];

export interface FaceLook {
  skin: string;
  eye: string;
  /** 另一隻眼睛（異色瞳）；'' ＝一樣 */
  eye2: string;
  shape: EyeId;
  mood: MoodId;
  hair: string;
  /** 老人的皺紋 */
  old: boolean;
  child: boolean;
  /** 睫毛明顯 */
  lash: boolean;
  robot: boolean;
}
export function face(l: FaceLook): Shape[] {
  const out: Shape[] = [cloth(FACE_PATH, l.skin)];
  const line = mix(l.skin, '#5a2f2a', 0.62);
  const brow = mix(l.hair, INK, 0.45);
  const m = l.mood;
  const blush = m === 'shy' || m === 'smile' || m === 'grin' || l.child;
  if (blush)
    out.push(...pair([fillOnly(oval(28, 104, 11, 5.5), '#e88b86', m === 'shy' ? 0.55 : 0.3)]));
  /* 眼睛：右邊畫一次，左邊鏡像（顏色可以不同） */
  const open =
    m === 'surprised' || m === 'scared'
      ? 1.22
      : m === 'tired' || m === 'smirk'
        ? 0.72
        : m === 'serious' || m === 'angry'
          ? 0.84
          : 1;
  const w = l.shape === 'narrow' ? 11.5 : l.shape === 'round' ? 10.4 : 11.4;
  const h =
    (l.shape === 'narrow' ? 5.8 : l.shape === 'round' ? 9.6 : 8) * open * (l.child ? 1.16 : 1);
  const tilt = l.shape === 'droopy' ? 9 : l.shape === 'upturned' ? -10 : -2;
  const ex = 21;
  const ey = 88;
  const eye = (color: string, side: 1 | -1): Shape[] => {
    const shut = m === 'closed' || m === 'grin' || (m === 'wink' && side === 1);
    if (shut)
      return [
        seam(
          m === 'closed'
            ? `M${ex - w} ${ey}Q${ex} ${ey + 8} ${ex + w} ${ey - 1}`
            : `M${ex - w} ${ey + 3}Q${ex} ${ey - 8} ${ex + w} ${ey + 2}`,
          INK,
          3,
        ),
      ];
    const lid = `M${-w} 1C${-w * 0.6} ${-h * 1.35} ${w * 0.6} ${-h * 1.35} ${w} ${-1}C${w * 0.7} ${h * 1.1} ${-w * 0.7} ${h * 1.1} ${-w} 1Z`;
    return [
      at(
        ex,
        ey,
        [
          fillOnly(lid, '#ffffff'),
          {
            type: 'group',
            clip: lid,
            items: [
              circle(0, 0, 7.6 * (m === 'surprised' || m === 'scared' ? 0.8 : 1), {
                fill: color,
                stroke: dark(color, 0.5),
                width: 1.4,
              }),
              circle(0, 0, 3.3, { fill: dark(color, 0.78) }),
              circle(-2.4 * side, -2.9, 2.1, { fill: '#ffffff' }),
              fillOnly(
                `M${-w} ${-h * 1.4}H${w}V${-h * 0.62}Q0 ${-h * 0.95} ${-w} ${-h * 0.5}Z`,
                dark(color, 0.6),
                0.35,
              ),
            ],
          },
          seam(
            `M${-w} 1C${-w * 0.6} ${-h * 1.35} ${w * 0.6} ${-h * 1.35} ${w} ${-1}`,
            INK,
            l.lash ? 3.4 : 2.8,
          ),
          ...(l.lash
            ? [seam(`M${w - 1} ${-1}l5 -4.5M${w - 3.5} ${-h * 0.62}l4.6 -4.4`, INK, 2)]
            : []),
          path(`M${-w * 0.5} ${h * 0.92}Q0 ${h * 1.08} ${w * 0.7} ${h * 0.6}`, {
            stroke: line,
            width: 1.3,
            opacity: 0.8,
          }),
        ],
        { rotate: tilt },
      ),
    ];
  };
  out.push(...eye(l.eye, 1), mirror(eye(l.eye2 || l.eye, -1)));
  /* 眉毛：里＝靠鼻子那端的高度 */
  const [a, b] = (
    {
      angry: [80, 66],
      serious: [76, 69],
      sad: [66, 75],
      cry: [65, 75],
      scared: [62, 71],
      shy: [68, 73],
      surprised: [62, 62],
      tired: [71, 73],
    } as Partial<Record<MoodId, Pt>>
  )[m] ?? [71, 69];
  const br = (up: number) =>
    seam(
      `M9 ${a - up}Q${ex} ${Math.min(a, b) - 5 - up} ${ex + 14} ${b - up + 1}`,
      brow,
      l.old ? 3 : 3.6,
    );
  out.push(br(m === 'smirk' ? 4 : 0), mirror([br(0)]));
  /* 鼻子 */
  out.push(
    path('M1 96Q6 106 1.5 108.5Q-1.5 109.5 -3.5 107.5', { stroke: line, width: 1.8, cap: 'round' }),
  );
  /* 嘴巴 */
  const mouth = mix(line, '#8c2f35', 0.35);
  const teeth = '#fffaf5';
  switch (m) {
    case 'smile':
    case 'wink':
      out.push(seam('M-11 118Q0 127 11 118', mouth, 2.6));
      break;
    case 'grin':
      out.push(
        cloth('M-13 116Q0 119 13 116Q9 131 0 131Q-9 131 -13 116Z', '#8c2f35', { width: 2 }),
        fillOnly('M-10 117.5Q0 120 10 117.5L8.6 121Q0 123 -8.6 121Z', teeth),
      );
      break;
    case 'smirk':
      out.push(seam('M-8 121Q3 124 12 115', mouth, 2.6));
      break;
    case 'angry':
      out.push(cloth('M-9 123Q0 115 9 123Q0 126 -9 123Z', '#7a2a30', { width: 2 }));
      break;
    case 'sad':
    case 'tired':
      out.push(seam('M-8 123Q0 117 8 123', mouth, 2.6));
      break;
    case 'cry':
      out.push(cloth('M-9 126Q-8 115 0 115Q8 115 9 126Q0 122 -9 126Z', '#7a2a30', { width: 2 }));
      out.push(
        ...pair([fillOnly('M24 98C33 108 31 122 26 126C20 122 20 108 24 98Z', '#8fc8e8', 0.85)]),
      );
      break;
    case 'surprised':
      out.push(cloth(oval(0, 121, 5.5, 7), '#7a2a30', { width: 2 }));
      break;
    case 'scared':
      out.push(
        cloth('M-10 122Q-5 116 0 120Q5 116 10 122Q5 126 0 123Q-5 126 -10 122Z', '#7a2a30', {
          width: 2,
        }),
      );
      out.push(fillOnly('M39 62C45 70 44 77 40 79C35 77 35 70 39 62Z', '#8fc8e8', 0.85));
      break;
    default:
      out.push(seam('M-8 120Q0 121.5 8 120', mouth, 2.6));
  }
  if (m === 'tired')
    out.push(
      ...pair([
        path(`M${ex - 8} ${ey + 11}Q${ex} ${ey + 15} ${ex + 9} ${ey + 10}`, {
          stroke: line,
          width: 1.8,
          opacity: 0.7,
        }),
      ]),
    );
  if (l.old)
    out.push(
      ...pair([
        path(`M12 108Q18 116 15 125M${ex + 13} 84l6 -3M${ex + 13} 90l7 1M${ex - 8} 100q8 4 15 0`, {
          stroke: line,
          width: 1.6,
          opacity: 0.75,
          cap: 'round',
        }),
      ]),
      path('M-16 50H16M-12 57H12', { stroke: line, width: 1.5, opacity: 0.5 }),
    );
  if (l.robot)
    out.push(
      ...pair([seam(`M${ex + 8} 100V122M${ex + 8} 108H38`, line, 1.8)]),
      seam('M0 128V139', line, 1.8),
    );
  return out;
}

/* ---------- 頭髮 ---------- */

export const BANGS = [
  'none',
  'full',
  'airy',
  'side',
  'curtain',
  'middle',
  'choppy',
  'oneeye',
  'swept',
  'spiky',
] as const;
export type BangId = (typeof BANGS)[number];

export interface Strand {
  c: string;
  /** 髮尾的顏色 */
  tip: string;
}
export type Draw = (h: Strand) => Shape[];
export interface Hair {
  id: string;
  zh: string;
  en: string;
  group: 'short' | 'medium' | 'long' | 'tied' | 'special';
  /** 正面：身體後面 */
  back?: Draw;
  /** 正面：頭上面（丸子、髮髻） */
  crown?: Draw;
  /** 兩側垂到哪裡：耳上、耳朵、下巴、胸口 */
  side?: 'none' | 'burn' | 'chin' | 'chest' | 'hime';
  /** 背面 */
  rear: Draw;
  /** 不蓋瀏海（平頭、油頭） */
  bare?: boolean;
  /** 正面不要一般的髮頂（側面也跟著） */
  noCap?: boolean;
}
export const hairFill = (h: Strand, d: string): Shape[] => {
  if (h.tip === h.c || !h.tip) return [cloth(d, h.c)];
  const y = [...d.matchAll(/[\d.-]+ ([\d.-]+)/g)].map((m) => Number(m[1]));
  const y1 = Math.max(...y);
  const y0 = Math.min(...y);
  return [
    cloth(d, {
      kind: 'linear',
      x1: 0,
      y1: y0 + (y1 - y0) * 0.35,
      x2: 0,
      y2: y1,
      stops: [
        [0, h.c],
        [1, h.tip],
      ],
    }),
  ];
};
export const hl = (h: Strand, d: string, o = 0.4): Shape => fold(d, h.c, o, 2.2);
/** 垂下來的一片頭髮：從頭的兩側到 `len`，寬 `w` */
type End = 'straight' | 'wavy' | 'curly' | 'layer' | 'point' | 'blunt';
export function fall(h: Strand, len: number, w: number, end: End, top = -9): Shape[] {
  const n = 10;
  const R: Pt[] = [];
  const amp = end === 'wavy' ? 6 : end === 'curly' ? 9 : 0;
  const steps = Math.max(5, Math.round((len - 60) / 13));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = 58 + (len - 58) * t;
    const base = 51 + (w - 51) * Math.min(1, t * 2.4) ** 0.8;
    const taper = end === 'point' || end === 'layer' ? (t > 0.72 ? (t - 0.72) * 60 : 0) : 0;
    R.push([
      base - taper + Math.sin(y / (end === 'curly' ? 12 : 21)) * amp * Math.min(1, t * 2),
      y,
    ]);
  }
  const [bx] = R.at(-1)!;
  let hem = '';
  const deep = { straight: 6, wavy: 11, curly: 14, layer: 22, point: 34, blunt: 0 }[end];
  if (end === 'blunt') hem = `Q0 ${len + 7} ${p2(-bx, len)}`;
  else
    for (let i = 0; i < n; i++) {
      const b = bx - (2 * bx * (i + 1)) / n;
      const m = bx - (2 * bx * (i + 0.5)) / n;
      const mid = 1 - (m / bx) ** 2;
      hem +=
        end === 'curly' || end === 'wavy'
          ? `Q${p2(m, len + deep * 1.7 + mid * 10)} ${p2(b, len + (1 - (b / bx) ** 2) * 10)}`
          : `L${p2(m + 3, len + deep * (0.5 + (i % 3) * 0.3) + mid * deep)}L${p2(b, len + (1 - (b / bx) ** 2) * deep * 0.7)}`;
    }
  const L = R.map(([x, y]) => [-x, y] as Pt).reverse();
  const pts = (v: readonly Pt[]) => v.map(([x, y]) => p2(x, y)).join('L');
  const d = `M-51 58C-56 ${top + 12} -32 ${top} 0 ${top}C32 ${top} 56 ${top + 12} 51 58L${pts(R)}${hem}L${pts(L)}Z`;
  let s = '';
  for (const u of [-0.72, -0.46, -0.2, 0.06, 0.32, 0.6]) {
    s += `M${p2(u * 46, 74)}`;
    if (amp)
      for (let y = 74; y < len - 16; y += 34)
        s += `Q${p2(u * w * 0.86 + amp * 1.4, y + 9)} ${p2(u * w * 0.86, y + 17)}T${p2(u * w * 0.86, Math.min(len - 6, y + 34))}`;
    else
      s += `Q${p2(u * w, (74 + len) / 2)} ${p2(u * w * (end === 'point' ? 0.75 : 0.94), len - 6)}`;
  }
  return [...hairFill(h, d), hl(h, s)];
}
/** 後腦勺 */
const skull = (h: Strand, nape = 132, w = 51): Shape[] => [
  cloth(
    `M${-w} 74C${-w - 8} 6 -32 -9 0 -9C32 -9 ${w + 8} 6 ${w} 74C${w} 102 40 ${nape - 8} 26 ${nape}Q0 ${nape + 9} -26 ${nape}C-40 ${nape - 8} ${-w} 102 ${-w} 74Z`,
    h.c,
  ),
];
/** 往上梳的線（綁起來的頭髮） */
const pull = (h: Strand, x: number, y: number): Shape =>
  hl(
    h,
    [-44, -30, -14, 4, 20, 34, 46]
      .map(
        (a, i) =>
          `M${a} ${i % 6 === 0 ? 88 : 126}Q${p2((a + x) / 2 + (a - x) * 0.18, (y + 100) / 2)} ${p2(x, y)}`,
      )
      .join(''),
  );
/** 辮子：從 a 到 b */
export function braid(h: Strand, pts: readonly Pt[], w: number, tie = '#c9544d'): Shape[] {
  const out: Shape[] = [];
  const n = pts.length - 1;
  const steps = Math.max(
    4,
    Math.round(Math.hypot(pts[n]![0] - pts[0]![0], pts[n]![1] - pts[0]![1]) / (w * 1.02)),
  );
  const get = (t: number): Pt => {
    const k = Math.min(n - 1e-6, t * n);
    const i = Math.floor(k);
    const f = k - i;
    return [
      pts[i]![0] + (pts[i + 1]![0] - pts[i]![0]) * f,
      pts[i]![1] + (pts[i + 1]![1] - pts[i]![1]) * f,
    ];
  };
  const [ex, ey] = pts[n]!;
  out.push(
    ...hairFill(
      h,
      `M${p2(ex - w * 0.4, ey - 4)}L${p2(ex + w * 0.4, ey - 4)}Q${p2(ex + w * 0.7, ey + w * 1.1)} ${p2(ex + 1, ey + w * 1.9)}Q${p2(ex - w * 0.7, ey + w * 1.1)} ${p2(ex - w * 0.4, ey - 4)}Z`,
    ),
  );
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const [x, y] = get(t);
    const s = w * (1 - t * 0.32);
    const c = h.tip && h.tip !== h.c ? mix(h.c, h.tip, t) : h.c;
    out.push(
      at(x, y, [
        cloth(`M0 ${-s * 0.5}C${-s * 0.9} ${-s * 0.75} ${-s * 0.95} ${s * 0.3} 0 ${s * 0.75}Z`, c),
        cloth(
          `M0 ${-s * 0.5}C${s * 0.9} ${-s * 0.75} ${s * 0.95} ${s * 0.3} 0 ${s * 0.75}Z`,
          light(c, 0.06),
        ),
      ]),
    );
  }
  out.push(
    cloth(
      `M${p2(ex - w * 0.45, ey - 3)}H${num(ex + w * 0.45)}V${num(ey + 5)}H${num(ex - w * 0.45)}Z`,
      tie,
    ),
  );
  return out;
}
/** 一束馬尾：從 (x, y) 甩到旁邊再垂下 */
export function tail(
  h: Strand,
  x: number,
  y: number,
  len: number,
  w: number,
  out: number,
  curl = 0,
): Shape[] {
  const e = x + out;
  const b = y + len;
  const d = curl
    ? `M${p2(x - 7, y)}C${p2(x + out * 0.6, y - 16)} ${p2(e + w, y + len * 0.2)} ${p2(e + w * 0.9, y + len * 0.4)}Q${p2(e + w * 1.35, y + len * 0.55)} ${p2(e + w * 0.8, y + len * 0.68)}Q${p2(e + w * 1.1, y + len * 0.86)} ${p2(e + w * 0.2, b)}Q${p2(e - w * 0.5, y + len * 0.9)} ${p2(e - w * 0.4, y + len * 0.74)}Q${p2(e - w * 1.1, y + len * 0.6)} ${p2(e - w * 0.5, y + len * 0.44)}Q${p2(e - w * 0.8, y + len * 0.22)} ${p2(x - 7, y)}Z`
    : `M${p2(x - 8, y - 2)}C${p2(x + out * 0.7, y - 18)} ${p2(e + w * 1.1, y + len * 0.16)} ${p2(e + w, y + len * 0.48)}C${p2(e + w * 0.9, y + len * 0.8)} ${p2(e + w * 0.4, y + len * 0.92)} ${p2(e + w * 0.1, b)}L${p2(e - w * 0.05, b - 17)}L${p2(e - w * 0.4, b - 5)}C${p2(e - w * 0.95, y + len * 0.7)} ${p2(e - w * 0.75, y + len * 0.3)} ${p2(x - 8, y + 9)}Z`;
  return [
    ...hairFill(h, d),
    hl(
      h,
      `M${p2(x + out * 0.35, y + 4)}Q${p2(e + w * 0.3, y + len * 0.3)} ${p2(e + w * 0.3, y + len * 0.72)}M${p2(x + out * 0.2, y + 8)}Q${p2(e - w * 0.3, y + len * 0.36)} ${p2(e - w * 0.2, y + len * 0.7)}`,
    ),
  ];
}
export const tie = (x: number, y: number, c = '#c9544d', r = 8): Shape =>
  cloth(oval(x, y, r, r * 0.72), c);
export const bun = (h: Strand, x: number, y: number, r: number): Shape[] => [
  cloth(oval(x, y, r, r * 0.92), h.c),
  hl(
    h,
    `M${p2(x - r * 0.6, y + r * 0.2)}Q${p2(x - r * 0.1, y - r * 0.75)} ${p2(x + r * 0.62, y - r * 0.1)}M${p2(x - r * 0.3, y + r * 0.5)}Q${p2(x + r * 0.3, y - r * 0.05)} ${p2(x + r * 0.55, y + r * 0.4)}`,
  ),
];
const both = (f: (s: 1 | -1) => Shape[]): Shape[] => {
  const r = f(1);
  return [mirror(r), ...r];
};
const spikes = (r: number, n: number, y = 52, seed = 0): string => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1.06 - (1.12 * i) / n);
    const k = i % 2 ? 1.2 + ((i * 7 + seed) % 3) * 0.05 : 0.99;
    d += `${i ? 'L' : 'M'}${p2(Math.cos(a) * r * k, y - Math.sin(a) * r * 1.14 * k)}`;
  }
  return d;
};

const HAIR: Hair[] = [
  {
    id: 'crop',
    zh: '清爽短髮',
    en: 'short neat hair',
    group: 'short',
    side: 'burn',
    rear: (h) => [
      ...skull(h, 120),
      hl(h, 'M0 -2Q-10 50 -6 112M-22 4Q-40 50 -30 104M22 4Q40 50 30 104M10 20Q20 70 14 114'),
    ],
  },
  {
    id: 'textured',
    zh: '蓬亂短髮',
    en: 'messy textured short hair',
    group: 'short',
    side: 'burn',
    crown: (h) => [cloth(`${spikes(52, 13)}L44 70L-44 70Z`, h.c)],
    rear: (h) => [
      cloth(`${spikes(52, 13)}L42 104L30 122L18 114L6 128L-8 116L-22 126L-34 110L-48 100Z`, h.c),
      hl(h, 'M-4 6Q-14 50 -8 108M20 14Q36 60 26 108M-26 14Q-40 60 -30 102'),
    ],
  },
  {
    id: 'undercut',
    zh: '兩側推短',
    en: 'undercut with short shaved sides',
    group: 'short',
    side: 'none',
    crown: (h) => [
      ...pair([fillOnly('M36 40C48 44 51 62 47 86L42 78Q42 58 32 46Z', mix(h.c, '#d9b9a0', 0.45))]),
      cloth('M-41 46C-54 2 -24 -18 8 -17C38 -16 54 8 42 48Q20 34 -4 40Q-26 44 -41 46Z', h.c),
      hl(h, 'M-30 30Q-10 0 24 2M-14 34Q4 14 34 18'),
    ],
    bare: true,
    noCap: true,
    rear: (h) => [
      cloth(
        'M-49 74C-56 10 -30 -6 0 -6C30 -6 56 10 49 74C48 98 38 112 26 118Q0 124 -26 118C-38 112 -48 98 -49 74Z',
        mix(h.c, '#d9b9a0', 0.4),
      ),
      cloth('M-46 50C-54 4 -26 -15 0 -15C28 -15 54 4 46 50Q24 64 0 64Q-24 64 -46 50Z', h.c),
    ],
  },
  {
    id: 'slick',
    zh: '油頭',
    en: 'slicked-back hair',
    group: 'short',
    side: 'burn',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-48 74C-58 6 -34 -14 2 -14C38 -14 58 6 48 74C46 52 36 34 0 32C-34 34 -45 52 -48 74Z',
        h.c,
      ),
      hl(h, 'M-30 38Q-26 2 0 -8M-12 32Q-6 4 14 -8M10 32Q14 8 30 -2M28 38Q32 20 42 14'),
    ],
    rear: (h) => [
      ...skull(h, 122),
      hl(
        h,
        'M0 -4V116M-16 0Q-24 60 -16 114M16 0Q24 60 16 114M-32 12Q-42 60 -30 104M32 12Q42 60 30 104',
      ),
    ],
  },
  {
    id: 'sidepart',
    zh: '旁分紳士頭',
    en: 'classic side-parted short hair',
    group: 'short',
    side: 'burn',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-48 74C-58 8 -34 -14 2 -14C40 -13 58 8 48 74C46 58 42 46 33 40C16 46 -8 44 -22 26C-32 34 -46 50 -48 74Z',
        h.c,
      ),
      hl(h, 'M-22 26Q-8 0 20 -4M-18 32Q6 18 36 22'),
    ],
    rear: (h) => [
      ...skull(h, 120),
      hl(h, 'M-20 -4Q10 40 8 112M-24 0Q-40 50 -30 104M10 4Q38 40 32 104'),
    ],
  },
  {
    id: 'buzz',
    zh: '平頭',
    en: 'buzz cut',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-46 68C-52 8 -30 -6 0 -6C30 -6 52 8 46 68C44 46 32 36 0 36C-32 36 -44 46 -46 68Z',
        mix(h.c, '#d9b9a0', 0.3),
      ),
    ],
    rear: (h) => [
      cloth(
        'M-48 74C-54 8 -30 -6 0 -6C30 -6 54 8 48 74C47 98 38 110 26 114Q0 120 -26 114C-38 110 -47 98 -48 74Z',
        mix(h.c, '#d9b9a0', 0.3),
      ),
    ],
  },
  {
    id: 'bald',
    zh: '光頭',
    en: 'bald head',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    rear: () => [],
  },
  {
    id: 'pixie',
    zh: '精靈短髮',
    en: 'pixie cut',
    group: 'short',
    side: 'burn',
    rear: (h) => [
      cloth(
        'M-52 78C-60 6 -34 -10 0 -10C34 -10 60 6 52 78L46 104L38 98L32 118L20 110L8 126L-6 114L-20 122L-30 106L-42 108Z',
        h.c,
      ),
      hl(h, 'M-6 6Q-14 60 -6 112M18 8Q36 60 24 108M-26 12Q-42 60 -32 104'),
    ],
  },
  {
    id: 'mohawk',
    zh: '龐克頭',
    en: 'spiky mohawk',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-44 62C-48 14 -30 -2 0 -2C30 -2 48 14 44 62C40 44 28 36 0 36C-28 36 -40 44 -44 62Z',
        mix(h.c, '#d9b9a0', 0.62),
      ),
      cloth(
        'M-15 40L-22 -4L-14 -12L-13 -40L-4 -26L2 -56L8 -28L17 -40L16 -10L23 -2L15 40Q0 32 -15 40Z',
        h.c,
      ),
    ],
    rear: (h) => [
      cloth(
        'M-48 74C-54 8 -30 -6 0 -6C30 -6 54 8 48 74C47 98 38 110 26 114Q0 120 -26 114C-38 110 -47 98 -48 74Z',
        mix(h.c, '#d9b9a0', 0.62),
      ),
      cloth(
        'M-14 122L-20 60L-20 0L-13 -40L-4 -26L2 -56L8 -28L17 -40L20 0L20 60L14 122L0 136Z',
        h.c,
      ),
    ],
  },
  {
    id: 'bob',
    zh: '鮑伯頭',
    en: 'chin-length bob',
    group: 'short',
    side: 'chin',
    back: (h) => fall(h, 142, 61, 'blunt'),
    rear: (h) => fall(h, 142, 61, 'blunt'),
  },
  {
    id: 'finger',
    zh: '手推波紋短髮（1920 年代）',
    en: '1920s finger-wave bob',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    back: (h) => fall(h, 126, 57, 'curly'),
    crown: (h) => [
      cloth(
        'M-52 104C-64 92 -58 80 -54 68C-60 8 -34 -12 2 -12C38 -12 60 8 54 68C60 82 62 94 52 104C44 96 48 84 44 74C46 60 36 52 28 44C10 54 -14 52 -26 34C-38 44 -40 56 -45 70C-46 84 -44 96 -52 104Z',
        h.c,
      ),
      hl(
        h,
        'M-26 34Q-10 18 6 26T38 18M-32 26Q-14 2 6 10T34 2M-46 62q8 -6 6 -14M46 62q-8 -6 -8 -14',
        0.6,
      ),
    ],
    rear: (h) => [
      ...fall(h, 126, 57, 'curly'),
      hl(h, 'M-44 30Q-22 16 0 30T44 30M-50 56Q-24 42 0 56T50 56M-54 84Q-26 70 0 84T54 84', 0.6),
    ],
  },
  {
    id: 'wolf',
    zh: '狼尾頭',
    en: 'wolf cut with layered ends',
    group: 'medium',
    side: 'chin',
    back: (h) => fall(h, 186, 60, 'layer'),
    rear: (h) => [
      ...fall(h, 186, 60, 'layer'),
      cloth(
        'M-51 58C-56 3 -32 -9 0 -9C32 -9 56 3 51 58L58 104L44 98L38 118L24 106L12 124L0 108L-14 124L-26 106L-40 118L-46 98L-58 104Z',
        light(h.c, 0.05),
      ),
    ],
  },
  {
    id: 'shoulder',
    zh: '及肩直髮',
    en: 'shoulder-length straight hair',
    group: 'medium',
    side: 'chin',
    back: (h) => fall(h, 206, 62, 'straight'),
    rear: (h) => fall(h, 206, 62, 'straight'),
  },
  {
    id: 'shoulder-wavy',
    zh: '及肩捲髮',
    en: 'shoulder-length wavy hair',
    group: 'medium',
    side: 'chin',
    back: (h) => fall(h, 206, 68, 'wavy'),
    rear: (h) => fall(h, 206, 68, 'wavy'),
  },
  {
    id: 'man-long',
    zh: '隨興中長髮',
    en: 'tousled chin-length hair tucked behind the ears',
    group: 'medium',
    side: 'burn',
    back: (h) => fall(h, 172, 56, 'layer'),
    rear: (h) => fall(h, 172, 56, 'layer'),
  },
  {
    id: 'afro',
    zh: '爆炸頭',
    en: 'big afro hair',
    group: 'medium',
    side: 'none',
    bare: true,
    noCap: true,
    back: (h) => fur([0, 44], 82, 76, h.c),
    crown: (h) => [
      cloth(
        'M-47 70C-52 46 -40 34 -28 38Q-14 26 0 34Q14 26 28 38C40 34 52 46 47 70L64 40L40 -20L-40 -20L-64 40Z',
        h.c,
        { stroke: h.c },
      ),
    ],
    rear: (h) => fur([0, 46], 84, 80, h.c),
  },
  {
    id: 'dreads',
    zh: '髒辮',
    en: 'dreadlocks',
    group: 'medium',
    side: 'none',
    back: (h) =>
      [-56, -44, -30, 30, 44, 56].flatMap((x, i) => [
        seam(`M${x * 0.8} 60Q${x * 1.15} 130 ${x} ${200 + (i % 3) * 12}`, INK, 15),
        seam(`M${x * 0.8} 60Q${x * 1.15} 130 ${x} ${200 + (i % 3) * 12}`, h.c, 10),
      ]),
    rear: (h) => [
      ...skull(h, 120),
      ...[-54, -40, -26, -12, 2, 16, 30, 44, 56].flatMap((x, i) => [
        seam(`M${x * 0.7} 40Q${x * 1.05} 120 ${x} ${206 + (i % 3) * 14}`, INK, 15),
        seam(`M${x * 0.7} 40Q${x * 1.05} 120 ${x} ${206 + (i % 3) * 14}`, h.c, 10),
      ]),
    ],
  },
  {
    id: 'long',
    zh: '長直髮',
    en: 'long straight hair',
    group: 'long',
    side: 'chest',
    back: (h) => fall(h, 336, 72, 'straight'),
    rear: (h) => fall(h, 336, 72, 'straight'),
  },
  {
    id: 'long-wavy',
    zh: '長捲髮',
    en: 'long wavy hair',
    group: 'long',
    side: 'chest',
    back: (h) => fall(h, 330, 82, 'wavy'),
    rear: (h) => fall(h, 330, 82, 'wavy'),
  },
  {
    id: 'long-curly',
    zh: '蓬鬆長鬈髮',
    en: 'voluminous long curly hair',
    group: 'long',
    side: 'chest',
    back: (h) => fall(h, 310, 96, 'curly', -14),
    rear: (h) => fall(h, 310, 96, 'curly', -14),
  },
  {
    id: 'hime',
    zh: '公主切',
    en: 'long straight hime-cut hair',
    group: 'long',
    side: 'hime',
    back: (h) => fall(h, 370, 70, 'blunt'),
    rear: (h) => fall(h, 370, 70, 'blunt'),
  },
  {
    id: 'very-long',
    zh: '超長髮',
    en: 'extremely long flowing hair past the waist',
    group: 'long',
    side: 'chest',
    back: (h) => fall(h, 590, 100, 'point'),
    rear: (h) => fall(h, 590, 100, 'point'),
  },
  {
    id: 'half-up',
    zh: '半頭公主頭',
    en: 'half-up half-down hair',
    group: 'long',
    side: 'chest',
    back: (h) => fall(h, 320, 72, 'wavy'),
    rear: (h) => [
      ...fall(h, 320, 72, 'wavy'),
      cloth(
        'M-51 66C-56 3 -32 -9 0 -9C32 -9 56 3 51 66Q26 84 8 78L16 170L0 186L-16 170L-8 78Q-26 84 -51 66Z',
        light(h.c, 0.06),
      ),
      tie(0, 78),
    ],
  },
  {
    id: 'ponytail',
    zh: '高馬尾',
    en: 'high ponytail',
    group: 'tied',
    side: 'chin',
    back: (h) => tail(h, 20, 10, 230, 27, 56),
    rear: (h) => [
      ...skull(h),
      pull(h, 0, 20),
      ...tail(h, 2, 12, 270, 32, 4),
      tie(0, 18, '#c9544d', 11),
    ],
  },
  {
    id: 'low-pony',
    zh: '低馬尾',
    en: 'low ponytail',
    group: 'tied',
    side: 'chin',
    back: (h) => tail(h, 16, 140, 160, 18, 26),
    rear: (h) => [...skull(h), pull(h, 0, 122), ...tail(h, 1, 126, 190, 24, 3), tie(0, 126)],
  },
  {
    id: 'side-pony',
    zh: '側馬尾',
    en: 'side ponytail',
    group: 'tied',
    side: 'chin',
    back: (h) => tail(h, 44, 34, 210, 25, 32, 1),
    crown: () => [tie(50, 36, '#c9544d', 9)],
    rear: (h) => [
      ...tail(h, -44, 34, 210, 25, -34, 1),
      ...skull(h),
      pull(h, -46, 36),
      tie(-50, 36, '#c9544d', 9),
    ],
  },
  {
    id: 'twintails',
    zh: '雙馬尾',
    en: 'twin tails',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => tail(h, 44, 28, 280, 27, 40)),
    crown: () => pair([tie(50, 30, '#c9544d', 9)]),
    rear: (h) => [
      ...both(() => tail(h, 44, 28, 280, 27, 40)),
      ...skull(h),
      seam('M0 -6V130', dark(h.c, 0.4), 2.4),
      hl(h, 'M4 100Q30 70 46 36M-4 100Q-30 70 -46 36M4 40Q24 24 46 30M-4 40Q-24 24 -46 30'),
      ...pair([tie(50, 30, '#c9544d', 9)]),
    ],
  },
  {
    id: 'drills',
    zh: '捲捲雙馬尾',
    en: 'curly drill twin tails',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => tail(h, 44, 28, 240, 25, 42, 1)),
    crown: () => pair([tie(50, 30, '#c9544d', 9)]),
    rear: (h) => [
      ...both(() => tail(h, 44, 28, 240, 25, 42, 1)),
      ...skull(h),
      seam('M0 -6V130', dark(h.c, 0.4), 2.4),
      ...pair([tie(50, 30, '#c9544d', 9)]),
    ],
  },
  {
    id: 'low-twin',
    zh: '低雙馬尾',
    en: 'low twin tails',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => tail(h, 38, 126, 190, 19, 22)),
    rear: (h) => [
      ...both(() => tail(h, 38, 122, 200, 20, 20)),
      ...skull(h),
      seam('M0 -6V136', dark(h.c, 0.4), 2.4),
      ...pair([tie(38, 122)]),
    ],
  },
  {
    id: 'braids',
    zh: '雙麻花辮',
    en: 'twin braids',
    group: 'tied',
    side: 'none',
    back: () => [],
    crown: undefined,
    rear: (h) => [
      ...both(() =>
        braid(
          h,
          [
            [36, 120],
            [48, 180],
            [46, 300],
          ],
          19,
        ),
      ),
      ...skull(h),
      seam('M0 -6V136', dark(h.c, 0.4), 2.4),
    ],
  },
  {
    id: 'braid',
    zh: '單條麻花辮',
    en: 'single long braid',
    group: 'tied',
    side: 'chin',
    rear: (h) => [
      ...skull(h),
      pull(h, 0, 116),
      ...braid(
        h,
        [
          [0, 126],
          [3, 200],
          [0, 330],
        ],
        25,
      ),
    ],
  },
  {
    id: 'side-braid',
    zh: '側邊麻花辮',
    en: 'loose side braid over the shoulder',
    group: 'tied',
    side: 'chin',
    rear: (h) => [...skull(h), pull(h, -36, 118)],
  },
  {
    id: 'bun',
    zh: '丸子頭',
    en: 'high top-knot bun',
    group: 'tied',
    side: 'chin',
    back: (h) => bun(h, 0, -20, 30),
    rear: (h) => [...skull(h), pull(h, 0, 4), ...bun(h, 0, -14, 31)],
  },
  {
    id: 'low-bun',
    zh: '低髮髻',
    en: 'elegant low chignon bun',
    group: 'tied',
    side: 'none',
    back: (h) => bun(h, 0, 132, 34),
    rear: (h) => [...skull(h), pull(h, 0, 112), ...bun(h, 0, 122, 30)],
  },
  {
    id: 'double-bun',
    zh: '雙丸子頭',
    en: 'double buns (odango)',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => bun(h, 42, -4, 24)),
    rear: (h) => [
      ...both(() => bun(h, 42, -4, 25)),
      ...skull(h),
      seam('M0 -6V130', dark(h.c, 0.4), 2.4),
      hl(h, 'M4 110Q30 70 38 14M-4 110Q-30 70 -38 14'),
    ],
  },
  {
    id: 'crown-braid',
    zh: '盤髮辮',
    en: 'braided crown updo',
    group: 'tied',
    side: 'none',
    bare: false,
    crown: (h) =>
      braid(
        h,
        [
          [-46, 34],
          [-34, 8],
          [-14, -5],
          [14, -5],
          [34, 8],
          [46, 34],
        ],
        18,
        h.c,
      ),
    rear: (h) => [
      ...skull(h),
      pull(h, 0, 60),
      ...braid(
        h,
        [
          [-48, 80],
          [-30, 102],
          [0, 110],
          [30, 102],
          [48, 80],
        ],
        20,
        h.c,
      ),
    ],
  },
  {
    id: 'topknot',
    zh: '束髮（古裝男子）',
    en: 'long hair with a topknot, ancient Chinese style',
    group: 'tied',
    side: 'chest',
    back: (h) => [...fall(h, 310, 64, 'straight'), ...bun(h, 0, -20, 18)],
    crown: () => [cloth('M-14 -14H14L10 -26H-10Z', '#d3a84a'), seam('M-24 -20H24', '#d3a84a', 4)],
    bare: true,
    rear: (h) => [
      ...fall(h, 310, 64, 'straight'),
      pull(h, 0, 0),
      ...bun(h, 0, -18, 19),
      cloth('M-14 -12H14L10 -24H-10Z', '#d3a84a'),
    ],
  },
  {
    id: 'updo-ancient',
    zh: '古裝高髻',
    en: 'ornate ancient Chinese updo with looped buns',
    group: 'special',
    side: 'chest',
    back: (h) => [
      ...fall(h, 300, 62, 'straight'),
      ...both(() => [
        cloth('M6 -6C4 -58 44 -66 46 -34C47 -12 26 -2 16 4Z', h.c),
        cloth(oval(28, -34, 9, 11), '#ffffff', { fill: undefined }),
      ]),
    ],
    bare: false,
    rear: (h) => [
      ...fall(h, 300, 62, 'straight'),
      ...both(() => [
        cloth('M6 -4C4 -58 44 -66 46 -34C47 -10 26 0 16 6Z', h.c),
        hl(h, 'M12 -8C14 -46 36 -50 38 -34'),
      ]),
    ],
  },
  {
    id: 'shimada',
    zh: '日本髮髻',
    en: 'traditional Japanese nihongami updo',
    group: 'special',
    side: 'none',
    bare: true,
    noCap: true,
    back: (h) => bun(h, 0, -22, 36),
    crown: (h) => [
      cloth(
        'M-46 78C-76 66 -72 22 -46 8C-26 -12 26 -12 46 8C72 22 76 66 46 78C48 54 32 32 0 32C-32 32 -48 54 -46 78Z',
        h.c,
      ),
      hl(h, 'M-20 30Q-24 4 0 -4M20 30Q24 4 0 -4M-44 66Q-62 50 -46 24M44 66Q62 50 46 24'),
    ],
    rear: (h) => [
      cloth(
        'M-50 90C-76 70 -72 20 -46 6C-26 -12 26 -12 46 6C72 20 76 70 50 90C44 124 24 138 0 138C-24 138 -44 124 -50 90Z',
        h.c,
      ),
      ...bun(h, 0, -6, 38),
      cloth('M-26 24H26V34H-26Z', '#c0433f'),
    ],
  },
];
export const HAIRS: readonly Hair[] = HAIR;
export const HAIR_BY_ID: ReadonlyMap<string, Hair> = new Map(HAIR.map((h) => [h.id, h]));
export const HAIR_IDS = HAIR.map((h) => h.id);

/** 正面、臉的上面：髮頂、瀏海、兩側 */
export function hairFront(hair: Hair, bangs: BangId, h: Strand): Shape[] {
  const out: Shape[] = [];
  const c = h.c;
  if (hair.id === 'bald') return [];
  if (hair.crown && hair.noCap) return [...hair.crown(h)];
  const side = hair.side ?? 'none';
  /* 兩側垂下來的 */
  const locks: Record<NonNullable<Hair['side']>, string> = {
    none: '',
    burn: 'M41 44C50 52 51 74 47 94L42 84Q42 62 34 50Z',
    chin: 'M37 40C56 52 60 96 55 146L48 158L46 140L39 146C42 108 44 74 31 50Z',
    chest: 'M37 40C57 54 62 110 60 190C60 226 54 252 50 266L45 244L38 254C44 190 46 92 31 50Z',
    hime: 'M34 40C56 48 60 78 59 142L36 143C39 106 42 74 30 48Z',
  };
  if (locks[side])
    out.push(
      ...pair([
        cloth(locks[side], c),
        ...(side === 'burn'
          ? []
          : [hl(h, side === 'chest' ? 'M48 74Q54 150 50 236' : 'M47 70Q52 104 48 136')]),
      ]),
    );
  if (hair.id === 'side-braid')
    out.push(
      mirror(
        braid(
          h,
          [
            [46, 96],
            [56, 160],
            [44, 280],
          ],
          20,
        ),
      ),
    );
  if (hair.id === 'braids')
    out.push(
      ...pair([
        cloth('M36 42C52 54 54 88 51 116L42 118Q44 78 31 50Z', c),
        ...braid(
          h,
          [
            [50, 118],
            [58, 180],
            [54, 292],
          ],
          19,
        ),
      ]),
    );
  /* 髮頂 */
  const cap = 'M-49 78C-59 6 -34 -11 0 -11C34 -11 59 6 49 78';
  const cut: Record<BangId, string> = {
    none: 'C47 52 34 33 0 32C-34 33 -47 52 -49 78Z',
    full: 'L43 72L38 77Q32 72 28 77Q20 71 14 77Q6 71 0 77Q-8 71 -14 77Q-22 71 -28 77Q-34 72 -38 77L-43 72Z',
    airy: 'C47 60 42 52 38 48L34 74L27 52L18 78L12 52L2 76L-4 52L-14 79L-20 52L-30 75L-36 48C-42 52 -47 60 -49 78Z',
    side: 'C48 60 44 50 38 42C26 66 -6 78 -36 76C-24 70 -16 60 -12 50C-22 66 -36 72 -49 78Z',
    curtain:
      'C50 62 46 54 41 50C38 72 40 84 46 96C28 88 12 62 3 30C-8 62 -26 88 -44 96C-39 84 -37 72 -40 50C-46 54 -50 62 -49 78Z',
    middle: 'C48 58 40 40 3 26C-38 40 -47 58 -49 78Z',
    choppy: 'L44 58L38 80L30 60L25 84L14 60L6 82L-4 58L-10 86L-20 60L-28 82L-34 58L-42 80L-45 60Z',
    oneeye:
      'C48 58 44 46 36 38C34 74 22 104 -4 120C-2 112 -2 106 -4 100C-14 108 -26 112 -38 112C-44 100 -47 88 -49 78Z',
    swept: 'C47 56 42 46 34 40L40 26L14 42L18 28L-10 46L-8 32L-32 56L-32 42C-42 52 -46 64 -49 78Z',
    spiky: 'L45 54L40 72L31 50L22 76L13 50L3 80L-7 50L-15 74L-24 50L-34 74L-39 50L-47 66Z',
  };
  const b: BangId = hair.bare && bangs !== 'middle' ? 'none' : bangs;
  /* 蓬亂短髮的刺在髮頂下面 */
  if (hair.crown && hair.id === 'textured') out.push(...hair.crown(h));
  out.push(cloth(cap + cut[b], c));
  const shine: Partial<Record<BangId, string>> = {
    full: 'M-26 70Q-28 40 -12 14M-4 70Q-4 40 0 12M22 70Q24 40 12 14',
    side: 'M-30 72Q8 58 18 10M-14 70Q26 52 30 16',
    curtain: 'M3 30Q22 44 40 78M3 30Q-18 44 -38 78M4 22Q30 30 42 50M2 22Q-28 30 -41 50',
    middle: 'M3 26V-8M12 26Q34 30 44 54M-6 26Q-30 30 -42 54',
    none: 'M-24 34Q-20 8 0 -4M4 32Q8 8 22 0M24 35Q30 20 36 16',
    oneeye: 'M24 24Q18 78 -6 106M6 16Q-8 70 -30 104M-16 18Q-32 56 -40 98',
    swept: 'M-30 50Q-14 14 20 4M-8 40Q10 14 36 14',
  };
  out.push(hl(h, shine[b] ?? 'M-24 58Q-22 30 -8 8M2 56Q2 30 4 8M26 56Q26 34 16 12'));
  out.push(
    path('M-30 12Q-6 -1 20 6', { stroke: '#ffffff', width: 5, opacity: 0.28, cap: 'round' }),
  );
  if (hair.crown && hair.id !== 'textured') out.push(...hair.crown(h));
  return out;
}

/* ---------- 種族 ---------- */

export interface Race {
  id: string;
  zh: string;
  en: string;
  /** 換成這個種族時建議的膚色（不強制） */
  skin?: string;
  ears?: 'human' | 'elf' | 'none' | 'fin';
  /** 頭上（頭髮上面）：耳朵、角、光環 */
  head?: (c: { hair: string; skin: string; rear: boolean }) => Shape[];
  /** 身體後面：尾巴、翅膀（背面時在最上面） */
  back?: (c: { hair: string; skin: string; rear: boolean; f: Frame }) => Shape[];
  face?: (c: { skin: string }) => Shape[];
}
const beast =
  (outer: string, inner: string) =>
  (c: { hair: string; rear: boolean }): Shape[] =>
    pair([cloth(outer, c.hair), ...(c.rear ? [] : [fillOnly(inner, '#eeb3ac', 0.9)])]);
const swish =
  (d: string, w: number, tipD?: string) =>
  (c: { hair: string }): Shape[] => [
    seam(d, INK, w + 5),
    seam(d, c.hair, w),
    ...(tipD ? [cloth(tipD, light(c.hair, 0.65))] : []),
  ];
const feather = (c: string): Shape[] => {
  const q = (x: number, y: number, len: number, a: number): Shape =>
    at(
      x,
      y,
      [
        cloth(
          `M-9 0C-13 ${len * 0.5} -8 ${len * 0.86} 0 ${len}C9 ${len * 0.86} 13 ${len * 0.5} 9 0Z`,
          c,
        ),
      ],
      { rotate: a },
    );
  const row = (n: number, len: number, k: number) =>
    Array.from({ length: n }, (_, i) =>
      q(26 + i * 15 * k, 196 - i * 9 * k + (i > 5 ? (i - 5) * 4 : 0), len - i * 6, -14 - i * 7.5),
    );
  return pair([
    ...row(10, 210, 1),
    ...row(9, 128, 0.98),
    ...row(8, 66, 0.98),
    cloth('M18 206C40 158 96 118 158 110C176 108 178 124 164 128C116 140 70 172 34 218Z', c),
  ]);
};
export const RACES: readonly Race[] = [
  { id: 'human', zh: '人類', en: 'human' },
  { id: 'elf', zh: '精靈', en: 'elf with long pointed ears', ears: 'elf' },
  {
    id: 'dark-elf',
    zh: '黑暗精靈',
    en: 'dark elf with long pointed ears',
    ears: 'elf',
    skin: '#8a7a8e',
  },
  { id: 'dwarf', zh: '矮人', en: 'stout fantasy dwarf' },
  {
    id: 'orc',
    zh: '半獸人',
    en: 'half-orc with small tusks',
    ears: 'elf',
    skin: '#8fa86f',
    face: () => pair([cloth('M8 121L12 109L15 121Z', '#fdf8ea', { width: 1.6 })]),
  },
  {
    id: 'cat',
    zh: '貓耳',
    en: 'catfolk with cat ears and a tail',
    ears: 'none',
    head: beast('M16 2L46 -36L55 26Q40 6 16 2Z', 'M27 0L43 -22L48 13Q38 3 27 0Z'),
    back: swish('M10 440C80 470 120 540 96 620C84 660 110 690 136 676', 15),
  },
  {
    id: 'dog',
    zh: '犬耳',
    en: 'dogfolk with floppy dog ears and a fluffy tail',
    ears: 'none',
    head: beast(
      'M22 -2C46 -16 70 4 72 44C70 62 54 58 48 36Q42 12 22 -2Z',
      'M44 6C58 8 64 28 64 44C58 46 54 34 50 24Z',
    ),
    back: (c) => [
      cloth('M8 436C70 430 110 470 122 530C126 566 96 570 84 540C66 498 40 470 8 462Z', c.hair),
    ],
  },
  {
    id: 'fox',
    zh: '狐耳',
    en: 'fox spirit with fox ears and a big bushy tail',
    ears: 'none',
    head: beast('M14 0L52 -48L57 28Q40 4 14 0Z', 'M28 -4L48 -30L50 14Q40 0 28 -4Z'),
    back: (c) => [
      cloth(
        'M6 436C90 420 176 470 172 570C170 640 130 690 96 706C104 660 92 600 60 540C44 506 24 470 6 462Z',
        c.hair,
      ),
      cloth(
        'M172 584C168 646 130 690 96 706C101 680 99 652 91 624C116 640 150 620 172 584Z',
        light(c.hair, 0.75),
      ),
    ],
  },
  {
    id: 'wolf',
    zh: '狼耳',
    en: 'werewolf-blooded with wolf ears and a shaggy tail',
    ears: 'none',
    head: beast('M16 2L44 -42L58 22L48 18Q36 4 16 2Z', 'M28 -2L43 -26L49 10Q38 0 28 -2Z'),
    back: (c) => [
      cloth(
        'M8 436C60 444 104 480 118 560L128 600L112 592L112 640L94 612L86 632C86 570 60 500 8 464Z',
        c.hair,
      ),
    ],
  },
  {
    id: 'rabbit',
    zh: '兔耳',
    en: 'rabbitfolk with tall rabbit ears',
    ears: 'none',
    head: beast(
      'M10 0C-2 -50 6 -102 24 -106C44 -106 44 -44 34 4Q22 -4 10 0Z',
      'M17 -8C10 -48 15 -88 24 -92C34 -90 34 -44 28 -6Z',
    ),
    back: (c) => (c.rear ? fur([0, 446], 24, 22, light(c.hair, 0.4)) : []),
  },
  {
    id: 'demon',
    zh: '惡魔',
    en: 'demon with curved horns and a spade-tipped tail',
    ears: 'elf',
    head: (c) =>
      pair([
        cloth('M24 4C30 -28 58 -40 76 -66C82 -36 70 -4 42 18Z', '#4a3a44'),
        fold(`M34 -8L52 2M44 -22L62 -12M56 -36L72 -28`, '#4a3a44', c.rear ? 0.5 : 0.8),
      ]),
    back: () => [
      seam('M8 440C90 460 130 540 98 620C80 670 112 706 146 690', INK, 11),
      seam('M8 440C90 460 130 540 98 620C80 670 112 706 146 690', '#8a3340', 6.5),
      cloth('M140 694L148 664L178 676L160 706Z', '#8a3340'),
    ],
  },
  {
    id: 'dragon',
    zh: '龍裔',
    en: 'dragonborn with horns, scales on the cheeks and a thick tail',
    ears: 'fin',
    head: () =>
      pair([
        cloth('M22 2C26 -20 44 -34 80 -40C70 -14 58 6 38 16Z', '#c9b48a'),
        fold('M34 -8L46 2M48 -20L58 -10', '#c9b48a', 0.8),
      ]),
    face: (c) =>
      pair([
        path('M31 104l6 -5l5 6M30 112l6 -5l5 5', {
          stroke: mix(c.skin, '#2f6f5e', 0.7),
          width: 2.4,
        }),
      ]),
    back: () => [
      cloth(
        'M4 430C70 440 140 500 150 610C154 680 196 720 226 716C176 748 110 716 100 640C92 560 56 500 4 474Z',
        '#4c8570',
      ),
      fold('M60 470L78 454M94 510L116 498M112 562L138 558M120 622L146 626', '#4c8570', 0.8),
    ],
  },
  {
    id: 'angel',
    zh: '天使',
    en: 'angel with white feathered wings and a halo',
    back: () => feather('#fbfaf6'),
    head: () => [
      path(oval(0, -30, 42, 11), { stroke: INK, width: 10 }),
      path(oval(0, -30, 42, 11), { stroke: '#f1cf62', width: 6 }),
    ],
  },
  {
    id: 'fallen',
    zh: '墮天使',
    en: 'fallen angel with black feathered wings and a cracked halo',
    back: () => feather('#3a3642'),
    head: () => [
      path(oval(0, -30, 42, 11), { stroke: INK, width: 10, dash: [90, 14] }),
      path(oval(0, -30, 42, 11), { stroke: '#8a7fa0', width: 6, dash: [90, 14] }),
    ],
  },
  {
    id: 'vampire',
    zh: '吸血鬼',
    en: 'vampire with small fangs',
    skin: '#efe6ea',
    ears: 'elf',
    face: () => pair([cloth('M5 121L8 129L10 121Z', '#ffffff', { width: 1.2 })]),
    back: () =>
      pair([
        cloth(
          'M20 214C40 150 110 110 190 104C176 128 176 150 184 176C156 170 140 184 134 212C112 200 92 212 88 238C68 224 40 226 26 250Z',
          '#3b2b3c',
        ),
        fold('M30 214L188 106M34 222L182 174M34 232L132 210', '#3b2b3c', 0.7),
      ]),
  },
  {
    id: 'fairy',
    zh: '妖精',
    en: 'fairy with translucent insect wings',
    ears: 'elf',
    back: () =>
      pair([
        {
          type: 'group',
          opacity: 0.72,
          items: [
            cloth('M14 236C50 130 150 60 206 92C236 140 130 250 22 262Z', '#c8ece6'),
            cloth('M14 260C80 262 150 320 140 376C110 408 40 340 18 280Z', '#d8e2f7'),
            fold(
              'M20 244Q110 170 196 104M20 252Q110 210 176 186M22 272Q80 300 130 368',
              '#7fb8b0',
              0.8,
            ),
          ],
        },
      ]),
  },
  {
    id: 'mermaid',
    zh: '人魚後裔',
    en: 'merfolk descendant with fin-shaped ears and faint scales',
    ears: 'fin',
    face: () => pair([path('M30 104q4 -5 8 0M34 110q4 -5 8 0', { stroke: '#4a9aa8', width: 2 })]),
  },
  {
    id: 'robot',
    zh: '機械人偶',
    en: 'android with visible seams and mechanical joints',
    ears: 'none',
    head: () =>
      pair([
        cloth('M44 70H58V104H44Z', '#c4cad2'),
        circle(52, 87, 4, { fill: '#58d6e0', stroke: INK, width: 1.4 }),
      ]),
  },
  {
    id: 'ghost',
    zh: '幽靈',
    en: 'translucent ghost with a pale glow',
    skin: '#e6ecf4',
    head: (c) => (c.rear ? [] : [cloth('M0 -14L-17 12H17Z', '#ffffff')]),
  },
  {
    id: 'zombie',
    zh: '不死者',
    en: 'undead with stitches on the skin',
    skin: '#b9c2ae',
    face: () => [seam('M-36 74L-20 118M-39 84l9 -4M-35 95l9 -4M-30 107l9 -4', '#5a4a4a', 2.2)],
  },
];
export const RACE_BY_ID: ReadonlyMap<string, Race> = new Map(RACES.map((r) => [r.id, r]));
export function ears(kind: NonNullable<Race['ears']>, skin: string): Shape[] {
  switch (kind) {
    case 'none':
      return [];
    case 'elf':
      return pair([
        cloth('M43 74C58 62 84 54 104 56C92 78 70 100 45 104Z', skin),
        fold('M50 88Q66 74 88 64', skin, 0.5),
      ]);
    case 'fin':
      return pair([
        cloth('M43 70L92 48L80 72L96 78L78 90L86 106L45 106Z', mix(skin, '#4a9aa8', 0.6)),
        fold('M48 80L84 56M48 88L88 79M48 97L80 101', '#4a9aa8', 0.6),
      ]);
    default:
      return pair([
        cloth('M43 76C54 68 60 80 56 94C54 104 48 108 43 105Z', skin),
        fold('M48 82Q54 84 50 98', skin, 0.5),
      ]);
  }
}
