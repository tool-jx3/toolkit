/**
 * 底紋：鋪滿整張的淡花紋，只有一個顏色，深淺由外面的不透明度決定。以卡片中心對齊，左右對稱。
 * 加一種：在 RAW 加一行 `[名字, 一格多大, 畫法]`；一格的大小是短邊的幾 %。
 */
import type { Shape } from '@/core/vector';
import { num, type Pt, path, polygon, type Random, smooth } from '@/core/vector/kit';
import { type IconId, iconShapes } from './icons';
import { box, diamond, disc, group, hole, petal, polar, spark } from './pen';

export interface GroundCtx {
  w: number;
  h: number;
  /** 短邊的 1% */
  u: number;
  /** 一格的大小（px） */
  p: number;
  color: string;
  rand: Random;
  icon: IconId;
}
type Draw = (g: GroundCtx) => Shape[];
interface Tile {
  /** 一格的寬高（以 p 為 1） */
  w?: number;
  h?: number;
  /** 隔一排錯開幾格寬 */
  shift?: number;
  /** 線條（座標以 100 的框計） */
  line?: string | ((i: number, j: number) => string);
  fill?: string | ((i: number, j: number) => string);
  /** 線寬（100 的框裡） */
  width?: number;
}
/** 一格一格鋪滿：整張合成兩條路徑，圖形多也畫得快 */
function tiles(g: GroundCtx, t: Tile): Shape[] {
  const k = g.p / 100;
  const W = g.p * (t.w ?? 1);
  const H = g.p * (t.h ?? 1);
  const nx = Math.ceil(g.w / 2 / W) + 1;
  const ny = Math.ceil(g.h / 2 / H) + 1;
  const parts: Record<'line' | 'fill', string[]> = { line: [], fill: [] };
  const place = (d: string, x: number, y: number): string => moved(d, k, x, y);
  for (let j = -ny; j <= ny; j++)
    for (let i = -nx; i <= nx; i++) {
      const x = g.w / 2 + i * W + (j & 1 ? (t.shift ?? 0) * W : 0);
      const y = g.h / 2 + j * H;
      for (const key of ['line', 'fill'] as const) {
        const d = t[key];
        if (d) parts[key].push(place(typeof d === 'string' ? d : d(i, j), x, y));
      }
    }
  return [
    ...(t.fill ? [path(parts.fill.join(''), { fill: g.color })] : []),
    ...(t.line
      ? [
          path(parts.line.join(''), {
            stroke: g.color,
            width: (t.width ?? 3) * k,
            cap: 'round',
            join: 'round',
          }),
        ]
      : []),
  ];
}
/** 路徑縮放、搬移（指令照 SVG：大寫是絕對座標、小寫是相對） */
export function moved(d: string, k: number, x: number, y: number): string {
  let out = '';
  for (const [, cmd = '', args = ''] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const v = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    const low = cmd === cmd.toLowerCase();
    const X = (n: number) => num(n * k + (low ? 0 : x));
    const Y = (n: number) => num(n * k + (low ? 0 : y));
    const up = cmd.toUpperCase();
    if (up === 'H') out += cmd + v.map(X).join(' ');
    else if (up === 'V') out += cmd + v.map(Y).join(' ');
    else if (up === 'A') {
      out += cmd;
      for (let i = 0; i < v.length; i += 7)
        out += `${i ? ' ' : ''}${num(v[i]! * k)} ${num(v[i + 1]! * k)} ${v[i + 2]} ${v[i + 3]} ${v[i + 4]} ${X(v[i + 5]!)} ${Y(v[i + 6]!)}`;
    } else out += cmd + v.map((n, i) => (i % 2 ? Y(n) : X(n))).join(' ');
  }
  return out;
}
/** 小圖示交錯排 */
const icons = (g: GroundCtx, ids: readonly IconId[], size = 0.5): Shape[] => {
  const out: Shape[] = [];
  const nx = Math.ceil(g.w / 2 / g.p) + 1;
  const ny = Math.ceil(g.h / 2 / g.p) + 1;
  const made = ids.map((id) => iconShapes(id, g.color));
  for (let j = -ny; j <= ny; j++)
    for (let i = -nx; i <= nx; i++)
      out.push(
        group(
          made[(((i + j * 2) % ids.length) + ids.length) % ids.length]!,
          g.w / 2 + (i + (j & 1 ? 0.5 : 0)) * g.p,
          g.h / 2 + j * g.p * 0.9,
          (size * g.p) / 100,
        ),
      );
  return out;
};
/** 一條條橫線 */
const rules = (g: GroundCtx, gap: number, from = 0): string => {
  let d = '';
  for (let y = from || gap; y < g.h; y += gap) d += `M0 ${num(y)}H${num(g.w)}`;
  return d;
};
const lines = (g: GroundCtx, d: string, width: number, opacity = 1): Shape =>
  path(d, { stroke: g.color, width: width * g.u, opacity, cap: 'round', join: 'round' });
/** 一圈圈不規則的線：等高線、木紋、指紋 */
const loops = (
  g: GroundCtx,
  x: number,
  y: number,
  n: number,
  step: number,
  rough: number,
  flat = 1,
): string => {
  const f = Array.from(
    { length: 5 },
    (_, i) => [g.rand.range(0, 360), g.rand.range(0.4, 1) / (i + 1)] as const,
  );
  let d = '';
  for (let r = 1; r <= n; r++)
    d += smooth(
      Array.from({ length: 40 }, (_, i): Pt => {
        const a = i * 9;
        const wob = f.reduce(
          (s, [t, k], q) => s + Math.sin(((a * (q + 1) + t) * Math.PI) / 180) * k,
          0,
        );
        const p = polar(0, 0, r * step * (1 + wob * rough), a);
        return [x + p[0], y + p[1] * flat];
      }),
      true,
    );
  return d;
};
const scatter = (
  g: GroundCtx,
  n: number,
  make: (x: number, y: number, r: number) => string,
  small: number,
  big: number,
): string => {
  let d = '';
  const many = Math.round((n * g.w * g.h) / (100 * g.u * 100 * g.u));
  for (let i = 0; i < many; i++)
    d += make(g.rand.range(0, g.w), g.rand.range(0, g.h), g.rand.range(small, big) * g.u);
  return d;
};
/** 千鳥格：四深四淺的斜紋織法，一格一格照經緯上下算出來 */
const WEAVE = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) =>
    ((x + y) % 4 < 2 ? x < 4 : y < 4) ? box(-50 + x * 12.5, -50 + y * 12.5, 12.6, 12.6) : '',
  ).join(''),
).join('');
const ringOf = (r: number) => disc(0, 0, r) + hole(0, 0, r - 5);

const RAW = {
  none: ['沒有', 10, () => []],
  lattice: ['斜格', 9, (g) => tiles(g, { line: 'M0 -50L50 0L0 50L-50 0Z' })],
  latticeDot: [
    '斜格與點',
    11,
    (g) =>
      tiles(g, { line: 'M0 -50L50 0L0 50L-50 0Z', width: 2, fill: disc(0, 0, 5) + disc(0, 50, 4) }),
  ],
  latticeFlower: [
    '斜格與花',
    13,
    (g) =>
      tiles(g, {
        line: 'M0 -50L50 0L0 50L-50 0Z',
        width: 2,
        fill:
          [0, 90, 180, 270]
            .map((a) => {
              const p = polar(0, 0, 10, a);
              return disc(p[0], p[1], 6);
            })
            .join('') + diamond(0, 50, 5),
      }),
  ],
  dots: ['圓點', 6, (g) => tiles(g, { shift: 0.5, h: 0.86, fill: disc(0, 0, 13) })],
  pin: ['細點', 3.2, (g) => tiles(g, { shift: 0.5, h: 0.86, fill: disc(0, 0, 12) })],
  diamonds: ['菱形', 7, (g) => tiles(g, { shift: 0.5, h: 1, fill: diamond(0, 0, 20, 34) })],
  argyle: [
    '菱格紋',
    16,
    (g) =>
      tiles(g, {
        h: 1.5,
        line: 'M-50 -75L50 75M50 -75L-50 75',
        width: 1.6,
        fill: (i, j) => ((i + j) % 2 ? '' : diamond(0, 0, 50, 75)),
      }),
  ],
  damask: [
    '大馬士革',
    20,
    (g) =>
      tiles(g, {
        shift: 0.5,
        h: 0.8,
        fill: 'M0 -52C10 -40 14 -30 6 -20C22 -30 36 -20 30 -4C44 -8 44 14 26 14C32 30 14 36 6 24C8 38 4 46 0 52C-4 46 -8 38 -6 24C-14 36 -32 30 -26 14C-44 14 -44 -8 -30 -4C-36 -20 -22 -30 -6 -20C-14 -30 -10 -40 0 -52ZM0 -14C-6 -4 -12 2 0 16C12 2 6 -4 0 -14Z',
        line: 'M-48 30C-40 18 -44 6 -50 0M48 30C40 18 44 6 50 0',
        width: 3,
      }),
  ],
  fleur: ['鳶尾花', 13, (g) => icons(g, ['fleur'], 0.42)],
  ogee: [
    '蔥形格',
    14,
    (g) =>
      tiles(g, {
        shift: 0.5,
        h: 0.5,
        line: 'M-50 0C-50 -34 -6 -20 0 -50C6 -20 50 -34 50 0C50 34 6 20 0 50C-6 20 -50 34 -50 0Z',
        width: 2.4,
      }),
  ],
  quatre: [
    '四葉',
    11,
    (g) =>
      tiles(g, {
        line: 'M0 -34A17 17 0 0 1 17 -17A17 17 0 0 1 34 0A17 17 0 0 1 17 17A17 17 0 0 1 0 34A17 17 0 0 1 -17 17A17 17 0 0 1 -34 0A17 17 0 0 1 -17 -17A17 17 0 0 1 0 -34ZM34 0H66M0 34V66',
        width: 3,
      }),
  ],
  shippo: [
    '七寶',
    11,
    (g) =>
      tiles(g, {
        line: 'M0 -50A50 50 0 0 1 50 0A50 50 0 0 1 0 50A50 50 0 0 1 -50 0A50 50 0 0 1 0 -50ZM0 -50A50 50 0 0 0 50 0A50 50 0 0 0 0 50A50 50 0 0 0 -50 0A50 50 0 0 0 0 -50Z',
        width: 2.2,
      }),
  ],
  seigaiha: [
    '青海波',
    11,
    (g) =>
      tiles(g, {
        shift: 0.5,
        h: 0.25,
        line: 'M-50 0A50 50 0 0 1 -43.3 -25M50 0A50 50 0 0 0 43.3 -25M-43.3 -25A50 50 0 0 1 43.3 -25M-33 0A33 33 0 0 1 -21.8 -24.8M33 0A33 33 0 0 0 21.8 -24.8M-21.8 -24.8A33 33 0 0 1 21.8 -24.8M-16 0A16 16 0 0 1 16 0',
        width: 2.2,
      }),
  ],
  asanoha: [
    '麻葉',
    14,
    (g) =>
      tiles(g, {
        shift: 0.5,
        h: 0.866,
        line: 'M0 -57.7V57.7M-50 -28.9L50 28.9M-50 28.9L50 -28.9M0 -57.7L50 -28.9V28.9L0 57.7L-50 28.9V-28.9ZM0 -57.7L16.7 -28.9L50 -28.9L33.3 0L50 28.9H16.7L0 57.7L-16.7 28.9H-50L-33.3 0L-50 -28.9H-16.7Z',
        width: 1.8,
      }),
  ],
  kikko: [
    '龜甲',
    10,
    (g) =>
      tiles(g, {
        shift: 0.5,
        h: 0.866,
        line: 'M0 -57.7L50 -28.9V28.9L0 57.7L-50 28.9V-28.9ZM0 -36L31 -18V18L0 36L-31 18V-18Z',
        width: 2.6,
      }),
  ],
  honey: [
    '蜂巢',
    9,
    (g) => tiles(g, { shift: 0.5, h: 0.866, line: 'M0 -54L47 -27V27L0 54L-47 27V-27Z', width: 3 }),
  ],
  uroko: ['鱗紋', 9, (g) => tiles(g, { shift: 0.5, h: 0.86, fill: 'M0 -43L50 43H-50Z' })],
  scales: [
    '魚鱗',
    9,
    (g) => tiles(g, { shift: 0.5, h: 0.5, line: 'M-50 0A50 50 0 0 0 50 0', width: 3 }),
  ],
  yagasuri: [
    '箭羽',
    12,
    (g) =>
      tiles(g, {
        w: 0.5,
        h: 1.2,
        fill: (i) =>
          i % 2 ? 'M-22 -60L0 -40L22 -60V0L0 20L-22 0Z' : 'M-22 0L0 -20L22 0V60L0 40L-22 60Z',
      }),
  ],
  tatewaku: [
    '立湧',
    12,
    (g) =>
      tiles(g, {
        w: 0.5,
        h: 1.2,
        line: (i) =>
          i % 2
            ? 'M0 -60C22 -40 22 -20 0 0C-22 20 -22 40 0 60'
            : 'M0 -60C-22 -40 -22 -20 0 0C22 20 22 40 0 60',
        width: 3,
      }),
  ],
  sayagata: [
    '紗綾形',
    14,
    (g) =>
      tiles(g, {
        line: 'M-50 -50H-10V-10H-50M50 50H10V10H50M-50 50V10H-10V50M50 -50V-10H10V-50M-10 -10L10 10',
        width: 3,
      }),
  ],
  fret: ['回紋格', 10, (g) => tiles(g, { line: 'M-40 40V-40H40V26H-24V-22H22V8H-6V-6', width: 4 })],
  check: [
    '棋盤格',
    7,
    (g) => tiles(g, { fill: (i, j) => ((i + j) % 2 ? '' : box(-50, -50, 100, 100)) }),
  ],
  stripes: ['直條紋', 6, (g) => tiles(g, { h: 10, fill: 'M-25 -500H25V500H-25Z' })],
  pinstripe: ['細直條', 4, (g) => tiles(g, { h: 10, line: 'M0 -500V500', width: 5 })],
  regency: [
    '寬窄條紋',
    13,
    (g) =>
      tiles(g, {
        h: 6,
        fill: 'M-20 -300H20V300H-20Z',
        line: 'M-32 -300V300M32 -300V300',
        width: 2.4,
      }),
  ],
  diagonal: ['斜紋', 5, (g) => tiles(g, { line: 'M-50 50L50 -50', width: 12 })],
  herring: [
    '人字紋',
    10,
    (g) => tiles(g, { w: 1, h: 0.36, line: 'M-50 20L0 -20L50 20', width: 5 }),
  ],
  houndstooth: ['千鳥格', 9, (g) => tiles(g, { fill: WEAVE })],
  plaid: [
    '格子布',
    22,
    (g) => [
      ...tiles(g, { h: 1, fill: `${box(-50, -26, 100, 22)}${box(-26, -50, 22, 100)}` }).map(
        (s) => ({ ...s, opacity: 0.5 }) as Shape,
      ),
      ...tiles(g, { line: 'M-50 14H50M-50 24H50M14 -50V50M24 -50V50', width: 1.6 }),
    ],
  ],
  weave: [
    '編織',
    7,
    (g) =>
      tiles(g, {
        line: (i, j) =>
          (i + j) % 2 ? 'M-46 -18H46M-46 0H46M-46 18H46' : 'M-18 -46V46M0 -46V46M18 -46V46',
        width: 5,
      }),
  ],
  grid: ['方格紙', 5, (g) => tiles(g, { line: 'M-50 -50H50M-50 -50V50', width: 3 })],
  graph: [
    '製圖紙',
    16,
    (g) => [
      ...tiles(g, { line: 'M-50 -50H50M-50 -50V50', width: 1.8 }),
      ...tiles(g, {
        line: 'M-50 -30H50M-50 -10H50M-50 10H50M-50 30H50M-30 -50V50M-10 -50V50M10 -50V50M30 -50V50',
        width: 0.7,
      }),
    ],
  ],
  ruled: [
    '筆記橫線',
    9,
    (g) => [lines(g, rules(g, g.p), 0.2), lines(g, `M${num(g.u * 12)} 0V${num(g.h)}`, 0.26)],
  ],
  ledger: [
    '帳簿格',
    9,
    (g) => [
      lines(g, rules(g, g.p), 0.2),
      lines(
        g,
        [0.12, 0.64, 0.82]
          .map((x) => `M${num(g.w * x)} 0V${num(g.h)}M${num(g.w * x + g.u * 0.8)} 0V${num(g.h)}`)
          .join(''),
        0.16,
      ),
    ],
  ],
  staff: [
    '五線譜',
    18,
    (g) => {
      let d = '';
      for (let y = g.p * 0.8; y < g.h; y += g.p)
        for (let i = 0; i < 5; i++) d += `M0 ${num(y + i * g.p * 0.1)}H${num(g.w)}`;
      let notes = '';
      for (let y = g.p * 0.8; y < g.h; y += g.p)
        for (let x = g.p * 0.7; x < g.w; x += g.p * g.rand.range(0.5, 1)) {
          const at = y + g.p * 0.1 * g.rand.range(0, 4);
          const r = g.p * 0.055;
          notes += `${disc(x, at, r)}${box(x + r * 0.7, at - g.p * 0.32, r * 0.34, g.p * 0.32)}`;
        }
      return [lines(g, d, 0.14), path(notes, { fill: g.color })];
    },
  ],
  script: [
    '手寫字跡',
    7,
    (g) => {
      let d = '';
      for (let y = g.p; y < g.h; y += g.p) {
        let x = g.u * 8;
        while (x < g.w - g.u * 8) {
          const word = g.rand.range(4, 11) * g.u;
          let q = `M${num(x)} ${num(y)}`;
          for (let t = 0; t < word; t += g.u)
            q += `q${num(g.u * 0.3)} ${num(-g.rand.range(0.4, 3) * g.u)} ${num(g.u)} ${num(g.rand.signed() * 0.3 * g.u)}`;
          d += q;
          x += word + g.u * 2;
        }
      }
      return [lines(g, d, 0.22)];
    },
  ],
  binary: [
    '二進位',
    5.4,
    (g) =>
      tiles(g, {
        h: 1.3,
        w: 0.8,
        line: (i, j) =>
          (i * 7 + j * 13 + ((i * j) % 5)) % 3
            ? 'M0 -30A18 30 0 1 0 0.1 -30Z'
            : 'M-10 -20L2 -30V30',
        width: 7,
      }),
  ],
  circuit: [
    '電路板',
    13,
    (g) => {
      let d = '';
      let pads = '';
      const s = g.p / 2;
      for (let i = 0; i < (g.w * g.h) / (s * s * 5); i++) {
        let x = Math.round(g.rand.range(0, g.w) / s) * s;
        let y = Math.round(g.rand.range(0, g.h) / s) * s;
        d += `M${num(x)} ${num(y)}`;
        pads += disc(x, y, s * 0.12);
        let a = g.rand.int(0, 7);
        for (let k = 0; k < 3; k++) {
          const n = g.rand.int(1, 2);
          x += Math.round(Math.cos((a * Math.PI) / 4)) * s * n;
          y += Math.round(Math.sin((a * Math.PI) / 4)) * s * n;
          d += `L${num(x)} ${num(y)}`;
          a += g.rand.int(-1, 1);
        }
        pads += disc(x, y, s * 0.12);
      }
      return [lines(g, d, 0.22), path(pads, { fill: g.color })];
    },
  ],
  radar: [
    '雷達圈',
    9,
    (g) => [
      lines(
        g,
        [
          ...Array.from({ length: Math.ceil(Math.hypot(g.w, g.h) / 2 / g.p) }, (_, i) =>
            disc(g.w / 2, g.h / 2, (i + 1) * g.p),
          ),
          `M0 ${num(g.h / 2)}H${num(g.w)}M${num(g.w / 2)} 0V${num(g.h)}`,
        ].join(''),
        0.16,
      ),
    ],
  ],
  scan: ['掃描線', 1.6, (g) => [lines(g, rules(g, g.p), 0.42)]],
  contour: [
    '等高線',
    5,
    (g) => [
      lines(
        g,
        loops(
          g,
          g.w * g.rand.range(0.15, 0.4),
          g.h * g.rand.range(0.2, 0.8),
          Math.ceil(Math.hypot(g.w, g.h) / g.p),
          g.p,
          0.16,
        ),
        0.18,
      ),
    ],
  ],
  wood: [
    '木紋',
    13,
    (g) => [
      lines(
        g,
        loops(
          g,
          g.w * g.rand.range(0.2, 0.8),
          g.h * g.rand.range(0.3, 0.7),
          Math.ceil(g.h / (g.p * 0.2)),
          g.p,
          0.1,
          0.2,
        ),
        0.24,
      ),
    ],
  ],
  ripple: [
    '漣漪',
    6,
    (g) => [
      lines(
        g,
        [0.22, 0.8, 0.56]
          .map((x, i) =>
            Array.from({ length: 12 }, (_, r) => {
              const [cx, cy, R] = [g.w * x, g.h * [0.24, 0.42, 0.92][i]!, (r + 1) * g.p * 0.8];
              return `M${num(cx - R)} ${num(cy)}a${num(R)} ${num(R * 0.42)} 0 1 1 ${num(2 * R)} 0a${num(R)} ${num(R * 0.42)} 0 1 1 ${num(-2 * R)} 0Z`;
            }).join(''),
          )
          .join(''),
        0.16,
      ),
    ],
  ],
  rings: [
    '同心圓',
    4,
    (g) => [
      lines(
        g,
        Array.from({ length: Math.ceil(Math.hypot(g.w, g.h) / 2 / g.p) }, (_, i) =>
          disc(g.w / 2, g.h / 2, (i + 1) * g.p),
        ).join(''),
        0.2,
      ),
    ],
  ],
  rays: [
    '放射線',
    9,
    (g) => {
      const R = Math.hypot(g.w, g.h);
      const n = Math.max(12, Math.round(360 / g.p));
      return [
        path(
          Array.from({ length: n }, (_, i) => {
            const a = (360 / n) * i;
            const s = 90 / n;
            return polygon([
              [g.w / 2, g.h / 2],
              [g.w / 2 + polar(0, 0, R, a - s)[0], g.h / 2 + polar(0, 0, R, a - s)[1]],
              [g.w / 2 + polar(0, 0, R, a + s)[0], g.h / 2 + polar(0, 0, R, a + s)[1]],
            ]);
          }).join(''),
          { fill: g.color },
        ),
      ];
    },
  ],
  guilloche: [
    '證券紋',
    12,
    (g) => {
      const n = g.rand.int(7, 13);
      const R = Math.min(g.w, g.h) * 0.62;
      let d = '';
      for (let k = 0; k < 14; k++)
        d += smooth(
          Array.from({ length: 180 }, (_, i): Pt => {
            const a = i * 2;
            const r =
              R * (0.62 + 0.36 * Math.sin(((a * n + k * 13) * Math.PI) / 180)) * (0.7 + k * 0.045);
            const p = polar(0, 0, r, a);
            return [
              g.w / 2 + p[0] * (g.w / g.h > 1 ? 1.25 : 1),
              g.h / 2 + p[1] * (g.h / g.w > 1 ? 1.25 : 1),
            ];
          }),
          true,
        );
      return [lines(g, d, 0.12)];
    },
  ],
  bricks: [
    '磚牆',
    9,
    (g) => tiles(g, { shift: 0.5, h: 0.45, line: 'M-50 -22.5H50V22.5H-50Z', width: 3 }),
  ],
  planks: [
    '木板',
    14,
    (g) =>
      tiles(g, {
        w: 1,
        h: 6,
        line: 'M-50 -300V300M-28 -240C-20 -120 -34 0 -24 140M10 -300C0 -100 20 60 8 300M32 -160V60',
        width: 1.6,
      }),
  ],
  crack: [
    '龜裂',
    14,
    (g) => {
      const nx = Math.ceil(g.w / g.p) + 1;
      const ny = Math.ceil(g.h / g.p) + 1;
      const at = Array.from({ length: ny + 1 }, (_, j) =>
        Array.from(
          { length: nx + 1 },
          (_, i): Pt => [
            (i + (j & 1 ? 0.5 : 0) + g.rand.signed() * 0.34 - 0.5) * g.p,
            (j + g.rand.signed() * 0.34 - 0.5) * g.p,
          ],
        ),
      );
      let d = '';
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const [a, b, c] = [at[j]![i]!, at[j]![i + 1], at[j + 1]?.[i]];
          for (const q of [b, c])
            if (q && g.rand.next() < 0.8)
              d += `M${num(a[0])} ${num(a[1])}Q${num((a[0] + q[0]) / 2 + g.rand.signed() * g.p * 0.12)} ${num((a[1] + q[1]) / 2 + g.rand.signed() * g.p * 0.12)} ${num(q[0])} ${num(q[1])}`;
        }
      return [lines(g, d, 0.2)];
    },
  ],
  stars: [
    '星點',
    8,
    (g) => [
      path(
        scatter(g, 90, (x, y, r) => disc(x, y, r), 0.1, 0.3) +
          scatter(g, 22, (x, y, r) => spark(x, y, r), 0.8, 1.9),
        { fill: g.color },
      ),
    ],
  ],
  night: [
    '星座',
    16,
    (g) => {
      const pts: Pt[] = [];
      for (let y = g.p / 2; y < g.h; y += g.p)
        for (let x = g.p / 2; x < g.w; x += g.p)
          pts.push([x + g.rand.signed() * g.p * 0.36, y + g.rand.signed() * g.p * 0.36]);
      let d = '';
      for (const [i, p] of pts.entries())
        for (const q of pts.slice(i + 1))
          if (Math.hypot(p[0] - q[0], p[1] - q[1]) < g.p * 0.95 && g.rand.next() < 0.62)
            d += `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}`;
      return [
        lines(g, d, 0.12, 0.7),
        path(
          pts
            .map((p, i) => (i % 4 ? disc(p[0], p[1], 0.36 * g.u) : spark(p[0], p[1], 1.6 * g.u)))
            .join('') + scatter(g, 40, (x, y, r) => disc(x, y, r), 0.08, 0.18),
          { fill: g.color },
        ),
      ];
    },
  ],
  snow: [
    '飄雪',
    14,
    (g) => [
      path(
        scatter(g, 70, (x, y, r) => disc(x, y, r), 0.2, 0.7),
        { fill: g.color },
      ),
      ...icons(g, ['snow'], 0.3),
    ],
  ],
  rain: [
    '雨絲',
    6,
    (g) => [
      lines(
        g,
        scatter(g, 130, (x, y, r) => `M${num(x)} ${num(y)}l${num(-r * 0.22)} ${num(r)}`, 3, 9),
        0.18,
      ),
    ],
  ],
  bubble: [
    '泡泡',
    8,
    (g) => [
      lines(
        g,
        scatter(g, 40, (x, y, r) => disc(x, y, r), 0.6, 4),
        0.18,
      ),
    ],
  ],
  petals: [
    '落花',
    9,
    (g) => {
      const out: Shape[] = [];
      for (let i = 0; i < Math.round((34 * g.w * g.h) / (10000 * g.u * g.u)); i++)
        out.push(
          group(
            [path(petal(100, 80, 'heart'), { fill: g.color })],
            g.rand.range(0, g.w),
            g.rand.range(0, g.h),
            (g.rand.range(2, 5) * g.u) / 100,
            g.rand.range(0, 360),
          ),
        );
      return out;
    },
  ],
  leaves: ['葉子', 12, (g) => icons(g, ['leafy'], 0.42)],
  roses: ['玫瑰', 14, (g) => icons(g, ['rose'], 0.44)],
  sakura: ['櫻花', 13, (g) => icons(g, ['sakura', 'flower'], 0.4)],
  suits: ['撲克花色', 11, (g) => icons(g, ['spade', 'heart', 'club', 'suit'], 0.42)],
  cats: ['貓', 12, (g) => icons(g, ['cat', 'paw'], 0.42)],
  keys: ['鑰匙', 13, (g) => icons(g, ['key', 'lock'], 0.44)],
  skulls: ['骷髏', 12, (g) => icons(g, ['skull'], 0.42)],
  crosses: [
    '十字',
    9,
    (g) => tiles(g, { shift: 0.5, h: 0.9, fill: 'M-7 -26H7V-10H20V4H7V30H-7V4H-20V-10H-7Z' }),
  ],
  plus: ['加號', 6, (g) => tiles(g, { shift: 0.5, h: 0.86, line: 'M-14 0H14M0 -14V14', width: 6 })],
  hearts: ['愛心', 9, (g) => icons(g, ['heart'], 0.4)],
  sparkle: [
    '閃光',
    11,
    (g) => tiles(g, { shift: 0.5, h: 0.86, fill: spark(0, 0, 30) + disc(50, 0, 5) }),
  ],
  icon: ['自選圖案', 13, (g) => icons(g, [g.icon], 0.44)],
  medallion: [
    '圓章',
    15,
    (g) => tiles(g, { shift: 0.5, h: 0.88, fill: ringOf(40) + spark(0, 0, 26) + disc(50, 0, 4) }),
  ],
} satisfies Record<string, readonly [string, number, Draw]>;

export type GroundId = keyof typeof RAW;
export const GROUND_IDS = Object.keys(RAW) as GroundId[];
export const groundName = (id: GroundId): string => RAW[id][0];
export const groundSize = (id: GroundId): number => RAW[id][1];
export const groundShapes = (id: GroundId, g: GroundCtx): Shape[] => (RAW[id][2] as Draw)(g);
