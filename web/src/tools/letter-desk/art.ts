/** 信紙、信封、封蠟、角落的花飾：都是向量圖，寫信桌、匯出的圖、收信的網頁共用 */
import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth } from '@/core/vector';
import { charm, twinklePath } from '@/core/vector/charms';
import {
  circle,
  fitSize,
  line,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  rect,
  shadow,
  smooth,
  text,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet } from '@/core/vector/paper';
import { waxShapes } from '@/core/vector/post';
import { type Layout, layoutText, wobble } from './layout';
import { FONTS, fontFamily, type Letter, type LinerId, type OrnamentId } from './model';

/* ── 信紙 ── */
export const PAGE_W = 1000;
const LEFT = 122;
const RIGHT = 112;
const TOP = 214;
const BOTTOM = 200;
const MIN_H = 1360;
export const RED = '#b3221d';
export const HAND = `"${HAND_FONT}", "Noto Serif TC", serif`;

export type Side = 'front' | 'back';
/** 打好的字：位置都是信紙的座標（寬 1000） */
export interface Page {
  side: Side;
  layout: Layout;
  /** 字級、行距 */
  size: number;
  lead: number;
  left: number;
  /** 第一行的中線 */
  top: number;
  height: number;
}
export const colsOf = (size: number): number => (PAGE_W - LEFT - RIGHT) / size;
export function pageOf(l: Letter, side: Side): Page {
  const { size } = l;
  const layout = layoutText(side === 'front' ? l.text : l.back, colsOf(size));
  const lead = size * 1.72;
  const top = (side === 'front' ? TOP : TOP - 40) + size / 2;
  return {
    side,
    layout,
    size,
    lead,
    left: LEFT,
    top,
    height: Math.max(MIN_H, Math.round(top + layout.rows * lead + BOTTOM - size / 2)),
  };
}
export const rowY = (p: Page, row: number): number => p.top + row * p.lead;

/** 空白的信紙：底色、舊的痕跡、日期、花飾（沒有內文） */
export function paperShapes(l: Letter, p: Page): Shape[] {
  const h = p.height;
  const faint = mix(l.paper, l.ink, 0.62);
  const date = l.date.trim();
  const corner = (x: number, y: number, rotate: number): Shape => ({
    type: 'group',
    x,
    y,
    rotate,
    items: ornamentShapes(l.ornament),
  });
  const inner: Shape[] =
    p.side === 'front'
      ? [
          corner(20, 20, 0),
          corner(PAGE_W - 20, h - 20, 180),
          ...(date
            ? [
                text(date, LEFT, TOP - 46, 23, { family: fontFamily(l.font), fill: faint }),
                line(
                  LEFT + estimateTextWidth(date, 23) + 16,
                  TOP - 45,
                  LEFT + estimateTextWidth(date, 23) + 78,
                  TOP - 45,
                  { stroke: faint, width: 1.6, opacity: 0.6 },
                ),
              ]
            : []),
        ]
      : [rect(0, 0, PAGE_W, h, { fill: mix(l.paper, '#6b5434', 0.3), opacity: 0.16 })];
  return paperSheet(
    PAGE_W,
    h,
    { color: l.paper, wear: l.wear, seed: `letter${l.seed}-${p.side}`, folds: true },
    inner,
  );
}
/** 打出來的字。count：只畫前面幾個；signs：連記號一起畫（寫信的時候） */
export function inkShapes(
  l: Letter,
  p: Page,
  count = Number.POSITIVE_INFINITY,
  signs = false,
): Shape[] {
  const family = fontFamily(l.font);
  const weight = FONTS[l.font][3];
  const out: Shape[] = [];
  const s = p.size;
  p.layout.cells.forEach((c, n) => {
    if (n >= count) return;
    const w = wobble(c.i, l.seed, l.rough);
    const x = p.left + (c.x + c.w / 2 + w.dx) * s;
    const y = rowY(p, c.row) + w.dy * s;
    out.push(
      text(c.ch, x, y, s, {
        anchor: 'middle',
        family,
        weight,
        rotate: w.rot,
        fill: c.red ? RED : l.ink,
        opacity: w.opacity,
      }),
    );
    if (c.struck) out.push(...strike(c.w, c.i, x, y, s, l, family));
  });
  if (signs)
    for (const g of p.layout.signs)
      out.push(
        circle(p.left + g.x * s + (g.i % 2 ? 2 : -2), rowY(p, g.row) + s * 0.62, 2.2, {
          fill: g.ch === '=' ? RED : l.ink,
          opacity: 0.55,
        }),
      );
  return out;
}
/** 打叉：全形字打兩次、半形打一次 */
function strike(
  w: number,
  i: number,
  x: number,
  y: number,
  s: number,
  l: Letter,
  family: string,
): Shape[] {
  return (w > 0.8 ? [-0.24, 0.24] : [0]).map((off, k) => {
    const b = wobble(i * 2 + k + 5000, l.seed, Math.max(30, l.rough));
    return text('X', x + (off + b.dx) * s, y + b.dy * s, s * (w > 0.8 ? 0.98 : 1), {
      anchor: 'middle',
      family,
      weight: 700,
      rotate: b.rot,
      fill: l.ink,
      opacity: 0.94,
    });
  });
}
const PAD = 46;
export function letterPicture(l: Letter, side: Side): Picture {
  const p = pageOf(l, side);
  return {
    width: PAGE_W + PAD * 2,
    height: p.height + PAD * 2,
    items: [
      ...shadow(PAD + 6, PAD + 8, PAGE_W - 12, p.height - 14),
      { type: 'group', x: PAD, y: PAD, items: [...paperShapes(l, p), ...inkShapes(l, p)] },
    ],
  };
}

/* ── 信封（背面：看得到封口） ── */
export const ENV_W = 900;
export const ENV_H = 590;
/** 封口尖端的位置 */
export const FLAP_H = 352;
export const SEAL_R = 58;

function linerShapes(id: LinerId, color: string, w: number, h: number): Shape[] {
  const light = mix(color, '#ffffff', 0.52);
  const soft = mix(color, '#ffffff', 0.2);
  const out: Shape[] = [rect(0, 0, w, h, { fill: color })];
  let d = '';
  switch (id) {
    case 'plain':
      break;
    case 'stars':
      for (let j = 0; j * 44 < h + 40; j++)
        for (let i = 0; i * 74 < w + 40; i++)
          d += twinklePath(i * 74 + (j % 2) * 37, j * 44 + 12, j % 2 ? 10 : 14, 0.18);
      out.push(path(d, { fill: light }));
      break;
    case 'stripes':
      for (let x = -h; x < w; x += 44)
        d += polygon([
          [x, h],
          [x + h, 0],
          [x + h + 20, 0],
          [x + 20, h],
        ]);
      out.push(path(d, { fill: soft }));
      break;
    case 'check':
      for (let x = 0; x < w; x += 56) d += `M${x} 0h28V${h}h-28Z`;
      out.push(path(d, { fill: soft, opacity: 0.6 }));
      d = '';
      for (let y = 0; y < h; y += 56) d += `M0 ${y}H${w}v28H0Z`;
      out.push(path(d, { fill: soft, opacity: 0.6 }));
      break;
    case 'dots':
      for (let j = 0; j * 34 < h + 20; j++)
        for (let i = 0; i * 68 < w + 40; i++) {
          const x = i * 68 + (j % 2) * 34;
          d += `M${x - 7} ${j * 34 + 10}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z`;
        }
      out.push(path(d, { fill: light }));
      break;
    case 'flowers':
      for (let j = 0; j * 52 < h + 40; j++)
        for (let i = 0; i * 92 < w + 40; i++)
          out.push(
            charm(
              'flower',
              i * 92 + (j % 2) * 46,
              j * 52 + 14,
              j % 2 ? 26 : 34,
              { fill: light },
              i * 31 + j * 17,
            ),
          );
      break;
    case 'waves':
      for (let y = 8; y < h + 20; y += 26) {
        d += `M-20 ${y}`;
        for (let x = -20; x < w; x += 60) d += `q15 -16 30 0t30 0`;
      }
      out.push(path(d, { stroke: light, width: 4 }));
      break;
  }
  return out;
}
const flapPath = (h: number, w = ENV_W): string => {
  const [x, n] = [w / 2, h - 16];
  return `M6 0H${w - 6}Q${w} 2 ${w - 8} 12L${x + 30} ${n}Q${x} ${h + 8} ${x - 30} ${n}L8 12Q0 2 6 0Z`;
};
const edgeOf = (c: string) => mix(c, '#3a2510', 0.4);

/** 打開時看得到的裡面（內襯）與背板 */
export function envelopeInside(l: Letter): Shape[] {
  return [
    rect(0, 0, ENV_W, ENV_H, { fill: mix(l.envelope, '#000000', 0.12), radius: 12 }),
    {
      type: 'group',
      clip: `M12 4H${ENV_W - 12}V${ENV_H - 20}H12Z`,
      items: [
        ...linerShapes(l.liner, l.linerColor, ENV_W, ENV_H),
        rect(0, 0, ENV_W, 220, { fill: linear(0, 0, 0, 220, [0, '#00000066'], [1, '#00000000']) }),
      ],
    },
  ];
}
/** 前面的口袋：左右與下面三片，寫著收信人的名字 */
export function envelopePocket(l: Letter, name = true): Shape[] {
  const c = l.envelope;
  const edge = edgeOf(c);
  const side = (flip: boolean): Shape => ({
    type: 'group',
    x: flip ? ENV_W : 0,
    mirror: flip,
    items: [
      path(`M0 8Q0 0 9 7L${ENV_W * 0.49} ${ENV_H * 0.56}L12 ${ENV_H}Q0 ${ENV_H} 0 ${ENV_H - 12}Z`, {
        fill: linear(
          0,
          0,
          ENV_W * 0.5,
          0,
          [0, mix(c, '#ffffff', 0.05)],
          [1, mix(c, '#5a4022', 0.24)],
        ),
        stroke: edge,
        width: 1.6,
      }),
    ],
  });
  const [t, k] = [ENV_H * 0.5, ENV_W / 2];
  const bottom = `M10 ${ENV_H - 4}L${k - 34} ${t + 14}Q${k} ${t - 12} ${k + 34} ${t + 14}L${ENV_W - 10} ${ENV_H - 4}Q${ENV_W - 4} ${ENV_H} ${ENV_W - 14} ${ENV_H}H14Q4 ${ENV_H} 10 ${ENV_H - 4}Z`;
  const to = l.to.trim();
  const ink = inkOn(c);
  return [
    side(false),
    side(true),
    { type: 'group', y: -5, items: [path(bottom, { fill: '#000000', opacity: 0.12 })] },
    path(bottom, {
      fill: linear(0, t, 0, ENV_H, [0, mix(c, '#ffffff', 0.18)], [1, mix(c, '#ffffff', 0.02)]),
      stroke: edge,
      width: 1.6,
    }),
    ...(name && to
      ? [
          text(to, k, ENV_H - 74, fitSize(to, 46, ENV_W * 0.6), {
            anchor: 'middle',
            family: HAND,
            fill: ink,
            rotate: -1.6,
          }),
        ]
      : []),
  ];
}
/** 信封上的字：深色的信封用淺色 */
export const inkOn = (c: string): string => {
  const v = Number.parseInt(c.slice(1), 16);
  const y = (((v >> 16) & 255) * 0.299 + ((v >> 8) & 255) * 0.587 + (v & 255) * 0.114) / 255;
  return y > 0.5 ? '#3a2c22' : '#f4ead6';
};
/** 封口的外面 */
export function envelopeFlap(l: Letter): Shape[] {
  const c = l.envelope;
  return [
    path(flapPath(FLAP_H), {
      fill: linear(
        0,
        0,
        0,
        FLAP_H,
        [0, mix(c, '#ffffff', 0.05)],
        [0.7, mix(c, '#ffffff', 0.22)],
        [1, mix(c, '#8a6a3a', 0.14)],
      ),
      stroke: edgeOf(c),
      width: 1.6,
    }),
  ];
}
/** 封口的裡面（掀起來時看到的內襯），尖端朝下畫，翻上去時上下顛倒 */
export function envelopeFlapInside(l: Letter): Shape[] {
  return [
    path(flapPath(FLAP_H), {
      fill: mix(l.envelope, '#ffffff', 0.1),
      stroke: edgeOf(l.envelope),
      width: 1.6,
    }),
    {
      type: 'group',
      clip: `M34 14H${ENV_W - 34}L${ENV_W / 2 + 26} ${FLAP_H - 40}Q${ENV_W / 2} ${FLAP_H - 20} ${ENV_W / 2 - 26} ${FLAP_H - 40}Z`,
      items: linerShapes(l.liner, l.linerColor, ENV_W, FLAP_H),
    },
  ];
}
export const sealShapes = (l: Letter, x = 0, y = 0, r = SEAL_R): Shape[] =>
  waxShapes(x, y, r, l.sealColor, l.seal);

/** 封好的信封 */
export const sealedShapes = (l: Letter): Shape[] => [
  ...envelopeInside(l),
  ...envelopePocket(l),
  { type: 'group', y: 7, items: [path(flapPath(FLAP_H), { fill: '#000000', opacity: 0.2 })] },
  ...envelopeFlap(l),
  ...sealShapes(l, ENV_W / 2, FLAP_H - 22),
];
export function envelopePicture(l: Letter): Picture {
  return {
    width: ENV_W + PAD * 2,
    height: ENV_H + PAD * 2,
    items: [
      ...shadow(PAD + 4, PAD + 8, ENV_W - 8, ENV_H - 12, { size: 26 }),
      { type: 'group', x: PAD, y: PAD, items: sealedShapes(l) },
    ],
  };
}

/* ── 角落的花飾：左上角，(0, 0) 是紙角，往右往下長 ── */
const leafAt = (x: number, y: number, len: number, deg: number, fat = 0.3): string => {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a) * len, Math.sin(a) * len];
  const [nx, ny] = [-dy * fat, dx * fat];
  return `M${num(x)} ${num(y)}Q${num(x + dx * 0.45 + nx)} ${num(y + dy * 0.45 + ny)} ${num(x + dx)} ${num(y + dy)}Q${num(x + dx * 0.45 - nx)} ${num(y + dy * 0.45 - ny)} ${num(x)} ${num(y)}Z`;
};
const dot = (x: number, y: number, r: number) =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 1 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 1 ${num(-r * 2)} 0Z`;
/** 沿著曲線兩邊長葉子 */
function sprig(
  pts: readonly Pt[],
  o: {
    stem: string;
    leaves: readonly string[];
    len: number;
    every?: number;
    fat?: number;
    width?: number;
  },
): Shape[] {
  const d = o.leaves.map(() => '');
  const n = pts.length;
  const step = o.every ?? 1;
  for (let i = 1; i < n; i += step) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const k = 1 - (i / n) * 0.42;
    for (const s of [-1, 1])
      d[(i + (s > 0 ? 1 : 0)) % d.length] += leafAt(b[0], b[1], o.len * k, deg + s * 46, o.fat);
  }
  const last = pts[n - 1]!;
  const prev = pts[n - 2]!;
  d[0] += leafAt(
    last[0],
    last[1],
    o.len * 0.6,
    (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI,
    o.fat,
  );
  return [
    path(smooth(pts), { stroke: o.stem, width: o.width ?? 2.6, cap: 'round' }),
    ...d.map((v, i) => path(v, { fill: o.leaves[i]! })),
  ];
}
const curve = (n: number, f: (u: number) => Pt): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));
const swap = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [y, x] as const);

function rose(x: number, y: number, r: number, c: string): Shape[] {
  const dark = mix(c, '#3a0a14', 0.4);
  const pale = mix(c, '#ffffff', 0.3);
  return [
    path(
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return dot(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.56);
      }).join(''),
      { fill: dark },
    ),
    path(
      Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        return dot(x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34, r * 0.46);
      }).join(''),
      { fill: c },
    ),
    circle(x, y, r * 0.44, { fill: mix(c, '#ffffff', 0.12) }),
    path(
      `M${num(x - r * 0.3)} ${num(y)}C${num(x - r * 0.3)} ${num(y - r * 0.42)} ${num(x + r * 0.34)} ${num(y - r * 0.36)} ${num(x + r * 0.26)} ${num(y + r * 0.02)}C${num(x + r * 0.2)} ${num(y + r * 0.26)} ${num(x - r * 0.16)} ${num(y + r * 0.2)} ${num(x - r * 0.12)} ${num(y)}C${num(x - r * 0.08)} ${num(y - r * 0.14)} ${num(x + r * 0.12)} ${num(y - r * 0.12)} ${num(x + r * 0.08)} ${num(y + r * 0.02)}`,
      { stroke: dark, width: r * 0.09, cap: 'round' },
    ),
    path(
      `M${num(x - r * 0.62)} ${num(y - r * 0.2)}Q${num(x - r * 0.5)} ${num(y - r * 0.66)} ${num(x)} ${num(y - r * 0.72)}`,
      { stroke: pale, width: r * 0.08, cap: 'round' },
    ),
  ];
}
const cherry = (x: number, y: number, size: number, turn: number): Shape[] => [
  charm('flower', x, y, size, { fill: '#f6bccd', stroke: '#e08aa6', width: 2 }, turn),
  circle(x, y, size * 0.1, { fill: '#c4486e' }),
];
const ORNAMENT: Record<OrnamentId, () => Shape[]> = {
  none: () => [],
  holly() {
    const arm = curve(6, (u): Pt => [26 + u * 172, 34 + Math.sin(u * 2.4) * 18 - u * 14]);
    const holly = (x: number, y: number, len: number, deg: number, c: string): Shape => {
      const pts: Pt[] = [];
      for (let i = 0; i <= 6; i++)
        pts.push([
          (i / 6) * len,
          (i % 2 ? -0.24 : -0.13) * len * Math.sin((i / 6) * Math.PI) ** 0.5,
        ]);
      const low = pts
        .slice(1, -1)
        .map(([a, b]): Pt => [a, -b])
        .reverse();
      return {
        type: 'group',
        x,
        y,
        rotate: deg,
        items: [
          path(polygon([...pts, ...low]), {
            fill: c,
            stroke: mix(c, '#0a2012', 0.4),
            width: 1.2,
            join: 'round',
          }),
          line(4, 0, len * 0.92, 0, { stroke: mix(c, '#ffffff', 0.4), width: 1.4 }),
        ],
      };
    };
    return [
      ...sprig(arm, { stem: '#6b5a3a', leaves: ['#6f8f5c', '#4d7350'], len: 34, fat: 0.24 }),
      ...sprig(swap(arm), { stem: '#6b5a3a', leaves: ['#4d7350', '#6f8f5c'], len: 34, fat: 0.24 }),
      holly(44, 44, 84, 8, '#2f6a41'),
      holly(44, 44, 80, 82, '#2f6a41'),
      holly(42, 42, 66, 45, '#3f7f4f'),
      path(dot(38, 40, 13) + dot(62, 32, 11) + dot(34, 64, 11), { fill: '#c4231f' }),
      path(dot(34, 36, 3.6) + dot(59, 29, 3) + dot(31, 61, 3), { fill: '#ffd9cf', opacity: 0.9 }),
    ];
  },
  rose() {
    const arm = curve(6, (u): Pt => [40 + u * 170, 44 + Math.sin(u * 3) * 14 - u * 22]);
    return [
      ...sprig(arm, { stem: '#5a6a44', leaves: ['#56784f', '#7d9a68'], len: 40, fat: 0.36 }),
      ...sprig(swap(arm), { stem: '#5a6a44', leaves: ['#7d9a68', '#56784f'], len: 40, fat: 0.36 }),
      ...rose(112, 34, 19, '#cf6a80'),
      ...rose(34, 116, 19, '#cf6a80'),
      ...rose(52, 52, 38, '#a92c48'),
    ];
  },
  ivy() {
    const arm = curve(9, (u): Pt => [14 + u * 236, 20 + Math.sin(u * 8.5) * 13 + 8]);
    const ivy = (x: number, y: number, s: number, deg: number, c: string): Shape => ({
      type: 'group',
      x,
      y,
      rotate: deg,
      scale: s,
      items: [
        path(
          'M0 0C-8 -10 -26 -6 -30 -20C-18 -22 -16 -28 -20 -40C-8 -38 -4 -46 0 -58C4 -46 8 -38 20 -40C16 -28 18 -22 30 -20C26 -6 8 -10 0 0Z',
          { fill: c },
        ),
        path('M0 0V-44M0 -16L-18 -22M0 -16L18 -22', { stroke: mix(c, '#ffffff', 0.45), width: 2 }),
      ],
    });
    const out: Shape[] = [];
    for (const pts of [arm, swap(arm)]) {
      out.push(path(smooth(pts), { stroke: '#5d4a30', width: 3.4, cap: 'round' }));
      pts.forEach(([x, y], i) => {
        if (i)
          out.push(
            ivy(
              x,
              y,
              0.62 - i * 0.03,
              (pts === arm ? 100 : 170) + (i % 2 ? 80 : -20),
              i % 2 ? '#3f6b45' : '#6f9057',
            ),
          );
      });
    }
    return [...out, ivy(26, 26, 1, 135, '#2f5a3a')];
  },
  sakura() {
    const branch = curve(5, (u): Pt => [4 + u * 236, 16 + Math.sin(u * 3.4) * 16 + u * 6]);
    const down = curve(5, (u): Pt => [14 + Math.sin(u * 3) * 14, 6 + u * 180]);
    return [
      path(smooth(branch), { stroke: '#7a5548', width: 6, cap: 'round' }),
      path(smooth(down), { stroke: '#7a5548', width: 5, cap: 'round' }),
      path('M120 34Q140 60 176 66', { stroke: '#7a5548', width: 3, cap: 'round' }),
      ...cherry(40, 40, 62, 10),
      ...cherry(92, 26, 46, 40),
      ...cherry(148, 38, 38, -14),
      ...cherry(28, 100, 44, 22),
      ...cherry(34, 154, 32, 60),
      ...cherry(178, 68, 30, 8),
      ...cherry(214, 22, 26, 30),
      path(dot(238, 28, 6) + dot(20, 188, 6) + dot(120, 62, 5), { fill: '#e08aa6' }),
    ];
  },
  scroll() {
    const c = '#8a6a34';
    const one = (): Shape[] => [
      path('M22 24C70 18 120 20 150 44C172 64 152 92 130 80C116 72 124 54 138 60', {
        stroke: c,
        width: 4.6,
        cap: 'round',
      }),
      path('M120 26C170 8 224 22 236 42C244 58 226 68 216 58', {
        stroke: c,
        width: 3.6,
        cap: 'round',
      }),
      path(
        leafAt(70, 21, 40, 36, 0.32) + leafAt(108, 26, 34, -34, 0.3) + leafAt(176, 17, 30, 38, 0.3),
        { fill: c },
      ),
      path(dot(137, 66, 5) + dot(218, 60, 4), { fill: c }),
    ];
    return [
      ...one(),
      {
        type: 'group',
        rotate: 90,
        items: [{ type: 'group', mirror: true, rotate: 180, items: one() }],
      },
      path(twinklePath(24, 24, 24, 0.24), { fill: c }),
    ];
  },
  star() {
    const gold = '#b88d35';
    return [
      path('M66 22A44 44 0 1 0 92 92A36 36 0 1 1 66 22Z', { fill: gold }),
      path(
        twinklePath(128, 44, 20) +
          twinklePath(56, 136, 15) +
          twinklePath(186, 26, 12) +
          twinklePath(26, 178, 10) +
          twinklePath(92, 62, 11),
        { fill: gold },
      ),
      path(
        dot(156, 66, 3.4) +
          dot(212, 44, 2.6) +
          dot(76, 166, 3) +
          dot(110, 100, 2.6) +
          dot(238, 22, 2.4) +
          dot(22, 214, 2.4),
        { fill: '#3c5288' },
      ),
    ];
  },
  mushroom() {
    const shroom = (x: number, y: number, s: number, deg: number, c: string): Shape => ({
      type: 'group',
      x,
      y,
      scale: s,
      rotate: deg,
      items: [
        path('M-9 0C-6 -20 -8 -34 -6 -44H6C5 -30 7 -16 10 0Z', {
          fill: '#efe4cd',
          stroke: '#8a7452',
          width: 1.6,
        }),
        path('M-34 -40C-32 -78 32 -78 34 -40Q0 -30 -34 -40Z', {
          fill: c,
          stroke: mix(c, '#2a0e10', 0.4),
          width: 1.6,
        }),
        path(dot(-14, -54, 5) + dot(8, -62, 6) + dot(20, -48, 4), { fill: '#fff6e4' }),
      ],
    });
    const arm = curve(6, (u): Pt => [30 + u * 190, 26 + Math.sin(u * 3.2) * 12]);
    return [
      ...sprig(arm, { stem: '#6a6238', leaves: ['#7d8a4c', '#5c6e3e'], len: 26, fat: 0.42 }),
      ...sprig(swap(arm), { stem: '#6a6238', leaves: ['#5c6e3e', '#7d8a4c'], len: 26, fat: 0.42 }),
      shroom(24, 26, 1.12, 136, '#a63a35'),
      shroom(96, 22, 0.72, 160, '#8a5aa0'),
      shroom(22, 104, 0.66, 112, '#c07a3a'),
    ];
  },
  shell() {
    const c = '#3f7f84';
    const weed = (a: Pt, b: Pt, d: Pt, e: Pt): string => smooth([a, b, d, e]);
    const shell = (x: number, y: number, s: number, deg: number, k: string): Shape => ({
      type: 'group',
      x,
      y,
      scale: s,
      rotate: deg,
      items: [
        path(
          'M0 0C-14 -4 -44 -24 -42 -50C-38 -62 -28 -58 -25 -66C-18 -76 -9 -68 0 -78C9 -68 18 -76 25 -66C28 -58 38 -62 42 -50C44 -24 14 -4 0 0Z',
          { fill: k, stroke: mix(k, '#4a2a22', 0.45), width: 2 },
        ),
        path('M0 -4V-72M-3 -4L-24 -62M3 -4L24 -62M-6 -6L-38 -46M6 -6L38 -46', {
          stroke: mix(k, '#4a2a22', 0.35),
          width: 2,
        }),
        path('M-12 2L12 2L6 -8H-6Z', { fill: mix(k, '#4a2a22', 0.3) }),
      ],
    });
    return [
      path(
        weed([10, 14], [80, 40], [130, 14], [214, 34]) +
          weed([14, 10], [40, 80], [14, 130], [34, 214]),
        { stroke: c, width: 7, cap: 'round' },
      ),
      path(
        weed([20, 20], [90, 64], [150, 58], [184, 74]) +
          weed([20, 20], [64, 90], [58, 150], [74, 184]),
        { stroke: mix(c, '#ffffff', 0.35), width: 5, cap: 'round' },
      ),
      shell(28, 28, 1.02, 135, '#e8b89c'),
      shell(120, 30, 0.5, 170, '#d8cfae'),
      shell(30, 124, 0.5, 100, '#c9a9b4'),
      path(
        dot(160, 20, 6) + dot(178, 52, 4) + dot(20, 166, 6) + dot(54, 182, 4) + dot(104, 72, 5),
        { stroke: c, width: 2 },
      ),
    ];
  },
  feather() {
    const one = (deg: number, s: number, c: string): Shape => ({
      type: 'group',
      x: 20,
      y: 20,
      rotate: deg,
      scale: s,
      items: [
        path('M22 0C44 -26 110 -34 196 -6C150 4 168 10 140 14L146 20C104 28 60 24 22 0Z', {
          fill: c,
        }),
        path('M0 2C60 -4 120 -8 188 -5', {
          stroke: mix(c, '#ffffff', 0.5),
          width: 2.6,
          cap: 'round',
        }),
        path('M70 -4L92 -20M100 -6L122 -20M60 0L86 14M92 -1L118 12', {
          stroke: mix(c, '#ffffff', 0.4),
          width: 1.6,
        }),
      ],
    });
    return [
      one(72, 0.7, '#5a6478'),
      one(16, 0.78, '#3a4254'),
      one(43, 0.82, '#252b3a'),
      circle(22, 22, 9, { fill: '#a8893e' }),
    ];
  },
  gear() {
    const cog = (x: number, y: number, r: number, n: number, c: string): Shape[] => {
      const pts: Pt[] = [];
      for (let i = 0; i < n; i++)
        for (const [f, q] of [
          [0, 0.82],
          [0.18, 1],
          [0.44, 1],
          [0.62, 0.82],
        ] as const) {
          const a = ((i + f) / n) * Math.PI * 2;
          pts.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * q]);
        }
      return [
        path(
          `${polygon(pts)}${polygon(curve(24, (u): Pt => [x + Math.cos(-u * 6.283) * r * 0.5, y + Math.sin(-u * 6.283) * r * 0.5]))}`,
          { fill: c, stroke: mix(c, '#1a120a', 0.45), width: 1.6 },
        ),
        path(
          [0, 60, 120]
            .map((d) => {
              const a = (d * Math.PI) / 180;
              return `M${num(x - Math.cos(a) * r * 0.54)} ${num(y - Math.sin(a) * r * 0.54)}L${num(x + Math.cos(a) * r * 0.54)} ${num(y + Math.sin(a) * r * 0.54)}`;
            })
            .join(''),
          { stroke: c, width: r * 0.12 },
        ),
        circle(x, y, r * 0.18, { fill: mix(c, '#1a120a', 0.3) }),
      ];
    };
    return [
      path('M20 16H226M16 20V226', { stroke: '#7a5a30', width: 3 }),
      path(dot(226, 16, 6) + dot(16, 226, 6), { fill: '#7a5a30' }),
      ...cog(58, 58, 50, 12, '#a5763a'),
      ...cog(138, 38, 30, 9, '#8a8f96'),
      ...cog(36, 132, 24, 8, '#c49a52'),
    ];
  },
  web() {
    const c = '#6a6670';
    const rays = [0, 18, 38, 58, 74, 90].map((d) => (d * Math.PI) / 180);
    const long = [232, 208, 214, 206, 214, 232];
    let d = rays
      .map((a, i) => `M0 0L${num(Math.cos(a) * long[i]!)} ${num(Math.sin(a) * long[i]!)}`)
      .join('');
    for (const q of [0.22, 0.4, 0.6, 0.82])
      for (let i = 0; i + 1 < rays.length; i++) {
        const [a, b] = [rays[i]!, rays[i + 1]!];
        const [p, s] = [long[i]! * q, long[i + 1]! * q];
        const m = (a + b) / 2;
        const k = ((p + s) / 2) * 0.86;
        d += `M${num(Math.cos(a) * p)} ${num(Math.sin(a) * p)}Q${num(Math.cos(m) * k)} ${num(Math.sin(m) * k)} ${num(Math.cos(b) * s)} ${num(Math.sin(b) * s)}`;
      }
    const [x, y] = [150, 176];
    return [
      path(d, { stroke: c, width: 1.8, cap: 'round' }),
      line(132, 116, x, y - 14, { stroke: c, width: 1.6 }),
      path(
        `M${x - 5} ${y - 4}L${x - 24} ${y - 18}L${x - 28} ${y - 4}M${x - 6} ${y}L${x - 28} ${y + 4}L${x - 30} ${y + 18}M${x - 5} ${y + 6}L${x - 20} ${y + 20}L${x - 18} ${y + 32}M${x + 5} ${y - 4}L${x + 24} ${y - 18}L${x + 28} ${y - 4}M${x + 6} ${y}L${x + 28} ${y + 4}L${x + 30} ${y + 18}M${x + 5} ${y + 6}L${x + 20} ${y + 20}L${x + 18} ${y + 32}`,
        { stroke: '#2a262e', width: 2.6, join: 'round', cap: 'round' },
      ),
      path(`${dot(x, y - 6, 8)}M${x - 12} ${y + 12}a12 15 0 1 1 24 0a12 15 0 1 1 -24 0Z`, {
        fill: '#2a262e',
      }),
      path(`M${x - 4} ${y + 6}L${x + 4} ${y + 6}L${x - 3} ${y + 18}L${x + 3} ${y + 18}Z`, {
        fill: '#b3221d',
      }),
    ];
  },
};
export const ornamentShapes = (id: OrnamentId): Shape[] => ORNAMENT[id]();

/** 收信的網頁要的字：[字, x, y, 度, 透明度, 0 一般／1 紅／2 劃掉的叉] */
export type Glyph = readonly [
  ch: string,
  x: number,
  y: number,
  rot: number,
  opacity: number,
  kind: 0 | 1 | 2,
  size: number,
];
export function glyphsOf(l: Letter, p: Page): Glyph[] {
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return inkShapes(l, p).flatMap((s): Glyph[] =>
    s.type === 'text'
      ? [
          [
            s.text,
            r2(s.x),
            r2(s.y),
            r2(s.rotate ?? 0),
            r2(s.opacity ?? 1),
            s.fill === RED ? 1 : s.weight === 700 && s.text === 'X' ? 2 : 0,
            r2(s.size),
          ],
        ]
      : [],
  );
}
/** 用到的字（載字型用） */
export const charsOf = (l: Letter): string =>
  [...new Set(`${l.text}${l.back}${l.date}${l.to}X`)].join('');
