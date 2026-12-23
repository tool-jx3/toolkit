/**
 * 圖形的輪廓：每個圖形是一圈或好幾圈等距的點（中心 0、邊長 1 的框裡），所以任兩個圖形之間都可以慢慢變形，
 * 也可以沿著輪廓一筆一筆描出來。純計算，不碰畫布。
 */
import { type Point, sampleEvenly } from '@/core/path';

const TAU = Math.PI * 2;
/** 每一圈取幾個點（夠平滑，變形時每格重算也不慢） */
export const RING_POINTS = 160;

/* ---------- 畫輪廓的小工具（座標 −50～50，y 往下） ---------- */

type P = [number, number];
class Pen {
  readonly pts: P[] = [];
  private get at(): P {
    return this.pts[this.pts.length - 1] ?? [0, 0];
  }
  l(...v: number[]): this {
    for (let i = 0; i < v.length; i += 2) this.pts.push([v[i]!, v[i + 1]!]);
    return this;
  }
  /** 二次曲線 */
  q(cx: number, cy: number, x: number, y: number): this {
    const [a, b] = this.at;
    for (let i = 1; i <= 16; i++) {
      const t = i / 16;
      const u = 1 - t;
      this.pts.push([
        u * u * a + 2 * u * t * cx + t * t * x,
        u * u * b + 2 * u * t * cy + t * t * y,
      ]);
    }
    return this;
  }
  /** 三次曲線 */
  c(x1: number, y1: number, x2: number, y2: number, x: number, y: number): this {
    const [a, b] = this.at;
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      const u = 1 - t;
      const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
      this.pts.push([
        k[0] * a + k[1] * x1 + k[2] * x2 + k[3] * x,
        k[0] * b + k[1] * y1 + k[2] * y2 + k[3] * y,
      ]);
    }
    return this;
  }
  /** 圓弧：角度用度，0＝右、90＝下 */
  a(cx: number, cy: number, r: number, from: number, to: number, ry = r): this {
    const n = Math.max(4, Math.ceil(Math.abs(to - from) / 5));
    for (let i = 0; i <= n; i++) {
      const g = ((from + ((to - from) * i) / n) * Math.PI) / 180;
      this.pts.push([cx + r * Math.cos(g), cy + ry * Math.sin(g)]);
    }
    return this;
  }
}
const pen = (...start: number[]) => new Pen().l(...start);
const poly = (n: number, turn = -90, r = 50): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (turn * Math.PI) / 180 + (i / n) * TAU;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
const star = (n: number, inner: number, r = 50): P[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI;
    const k = i % 2 ? inner * r : r;
    return [k * Math.cos(a), k * Math.sin(a)];
  });
const disc = (x: number, y: number, r: number, ry = r): P[] =>
  new Pen().a(x, y, r, -90, 265, ry).pts;
const box = (x: number, y: number, w: number, h: number): P[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const round = (x: number, y: number, w: number, h: number, r: number): P[] =>
  new Pen()
    .a(x + w - r, y + r, r, -90, 0)
    .a(x + w - r, y + h - r, r, 0, 90)
    .a(x + r, y + h - r, r, 90, 180)
    .a(x + r, y + r, r, 180, 270).pts;
/** 半徑跟著角度變的一圈 */
const radial = (f: (a: number) => number, n = 240): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const r = f(a);
    return [r * Math.sin(a), -r * Math.cos(a)];
  });
const curve = (n: number, f: (t: number) => P): P[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));

/* ---------- 有哪些圖形 ---------- */

interface Raw {
  label: string;
  /** 一圈一圈的點；open＝不接回起點的線 */
  rings: readonly P[][];
  open?: boolean;
}
const closed = (label: string, ...rings: P[][]): Raw => ({ label, rings });
const open = (label: string, ...rings: P[][]): Raw => ({ label, rings, open: true });

const RAW = {
  circle: closed('圓', disc(0, 0, 50)),
  square: closed('方形', box(-50, -50, 100, 100)),
  rounded: closed('圓角方形', round(-50, -50, 100, 100, 18)),
  capsule: closed('膠囊', round(-50, -18, 100, 36, 18)),
  triangle: closed('三角形', poly(3)),
  diamond: closed('菱形', poly(4)),
  pentagon: closed('五邊形', poly(5)),
  hexagon: closed('六邊形', poly(6)),
  octagon: closed('八邊形', poly(8, -67.5)),
  half: closed('半圓', new Pen().a(0, 25, 50, 180, 360).pts),
  wedge: closed('扇形', new Pen().l(0, 0).a(0, 0, 50, -90, -35).pts),
  ring: closed('圓環', disc(0, 0, 50), disc(0, 0, 34)),
  frame: closed('方框', box(-50, -50, 100, 100), box(-40, -40, 80, 80)),
  slash: closed('斜條', pen(-30, -50, 50, -50, 30, 50, -50, 50).pts),

  star5: closed('五角星', star(5, 0.45)),
  star6: closed('六角星', star(6, 0.577)),
  star8: closed('八角星', star(8, 0.6)),
  star4: closed('四芒星', star(4, 0.3)),
  sparkle: closed(
    '閃光',
    pen(0, -50).q(5, -5, 50, 0).q(5, 5, 0, 50).q(-5, 5, -50, 0).q(-5, -5, 0, -50).pts,
  ),
  burst: closed('爆炸框', star(14, 0.68)),
  sun: closed('太陽', ...sunRings()),
  moon: closed('月亮', new Pen().a(0, 0, 50, -60, -300).a(22, -8, 40, 120, -70).pts),
  flower: closed(
    '花',
    radial((a) => 36 + 14 * Math.cos(a * 5)),
  ),
  snow: open('雪花', ...snowLines()),

  heart: closed(
    '愛心',
    curve(120, (t) => {
      const a = t * TAU;
      return [
        50 * Math.sin(a) ** 3,
        -(3.05 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) -
          6,
      ];
    }),
  ),
  heartL: closed(
    '左半顆心',
    pen(0, -26)
      .c(-8, -46, -30, -48, -41, -38)
      .c(-60, -20, -48, 6, 0, 44)
      .l(-8, 24, 6, 8, -9, -8, 0, -26).pts,
  ),
  heartR: closed(
    '右半顆心',
    pen(0, -26).c(8, -46, 30, -48, 41, -38).c(60, -20, 48, 6, 0, 44).l(-8, 24, 6, 8, -9, -8, 0, -26)
      .pts,
  ),
  bolt: closed('閃電', pen(12, -50, -30, 8, -4, 8, -12, 50, 30, -12, 4, -12).pts),
  drop: closed(
    '水滴',
    pen(0, -50).c(6, -28, 34, -4, 34, 18).a(0, 18, 32, 0, 180).c(-34, -4, -6, -28, 0, -50).pts,
  ),
  flame: closed(
    '火焰',
    pen(4, -50)
      .c(8, -28, 36, -14, 34, 16)
      .c(33, 38, 16, 50, 0, 50)
      .c(-18, 50, -34, 38, -34, 16)
      .c(-34, 0, -24, -10, -20, -24)
      .c(-12, -16, -10, -10, -9, -4)
      .c(2, -14, 8, -30, 4, -50).pts,
  ),
  cloud: closed(
    '雲',
    new Pen().a(-26, 14, 20, 90, 250).a(-6, -8, 24, 190, 330).a(26, 8, 22, 290, 450).l(-26, 34).pts,
  ),
  leaf: closed('葉子', pen(-40, 40).c(-52, -16, -10, -48, 46, -46).c(48, 10, 14, 52, -40, 40).pts),
  eye: closed('眼睛', pen(-50, 0).q(0, -52, 50, 0).q(0, 52, -50, 0).pts, disc(0, 0, 17)),
  skull: closed(
    '骷髏',
    new Pen()
      .a(0, -10, 40, 155, 385)
      .l(24, 24, 22, 44, 8, 44, 8, 34, -8, 34, -8, 44, -22, 44, -24, 24).pts,
    disc(-16, -6, 10, 12),
    disc(16, -6, 10, 12),
    pen(0, 10, 6, 22, -6, 22).pts,
  ),
  gear: closed('齒輪', gearRing(), disc(0, 0, 16)),
  crown: closed('王冠', pen(-46, -26, -24, 2, 0, -38, 24, 2, 46, -26, 36, 36, -36, 36).pts),
  shield: closed(
    '盾',
    pen(0, -50)
      .q(22, -36, 42, -36)
      .c(44, 6, 28, 34, 0, 50)
      .c(-28, 34, -44, 6, -42, -36)
      .q(-22, -36, 0, -50).pts,
  ),
  sword: closed(
    '劍',
    pen(
      0,
      -50,
      7,
      -40,
      6,
      18,
      22,
      18,
      22,
      25,
      5,
      25,
      5,
      42,
      8,
      50,
      -8,
      50,
      -5,
      42,
      -5,
      25,
      -22,
      25,
      -22,
      18,
      -6,
      18,
      -7,
      -40,
    ).pts,
  ),
  key: closed(
    '鑰匙',
    new Pen().a(0, -30, 20, 105, 435).l(5, 32, 20, 32, 20, 38, 5, 38, 5, 42, 16, 42, 16, 50, -5, 50)
      .pts,
    disc(0, -30, 10),
  ),
  hourglass: closed(
    '沙漏',
    pen(-34, -50, 34, -50, 34, -40)
      .q(32, -16, 7, 0)
      .q(32, 16, 34, 40)
      .l(34, 50, -34, 50, -34, 40)
      .q(-32, 16, -7, 0)
      .q(-32, -16, -34, -40).pts,
  ),
  door: closed('門', pen(-28, 50, -28, -22).a(0, -22, 28, 180, 360).l(28, 50).pts, disc(16, 10, 4)),
  card: closed('卡片', round(-34, -50, 68, 100, 8)),
  ghost: closed(
    '幽靈',
    new Pen()
      .a(0, -14, 34, 180, 360)
      .l(34, 48)
      .q(26, 32, 17, 42)
      .q(8, 54, 0, 42)
      .q(-8, 32, -17, 42)
      .q(-26, 54, -34, 48).pts,
    disc(-12, -14, 5, 8),
    disc(12, -14, 5, 8),
  ),
  note: closed(
    '音符',
    new Pen()
      .l(-10, 28, -10, -44, 38, -50, 38, 20)
      .a(26, 22, 13, 0, 330, 10)
      .l(30, 14, 30, -28, -2, -24, -2, 34)
      .a(-14, 36, 13, 0, 330, 10).pts,
  ),

  arrow: closed('箭頭', pen(-50, -14, 4, -14, 4, -38, 50, 0, 4, 38, 4, 14, -50, 14).pts),
  chevron: closed('角括號', pen(-26, -50, 4, -50, 34, 0, 4, 50, -26, 50, 4, 0).pts),
  pin: closed(
    '地圖標記',
    new Pen().a(0, -16, 34, 150, 390).q(16, 20, 0, 50).q(-16, 20, -29.4, 1).pts,
    disc(0, -16, 13),
  ),
  bubble: closed(
    '對話框',
    pen(-30, -36)
      .l(32, -36)
      .a(32, -18, 18, -90, 0)
      .a(32, 8, 18, 0, 90)
      .l(-6, 26, -26, 46, -24, 26)
      .a(-32, 8, 18, 90, 180)
      .a(-32, -18, 18, 180, 270).pts,
  ),
  shout: closed('尖角對話框', radialSpikes()),
  ribbon: closed('緞帶', pen(-50, -14, 50, -14, 40, 2, 50, 18, -50, 18, -40, 2).pts),
  tag: closed('標籤', pen(-50, -20, 34, -20, 50, 0, 34, 20, -50, 20).pts, disc(32, 0, 5)),
  check: closed('勾', pen(-50, 4, -36, -10, -14, 12, 36, -38, 50, -24, -14, 40).pts),
  cross: closed(
    '叉',
    pen(
      -50,
      -36,
      -36,
      -50,
      0,
      -14,
      36,
      -50,
      50,
      -36,
      14,
      0,
      50,
      36,
      36,
      50,
      0,
      14,
      -36,
      50,
      -50,
      36,
      -14,
      0,
    ).pts,
  ),
  plus: closed(
    '加號',
    pen(
      -15,
      -50,
      15,
      -50,
      15,
      -15,
      50,
      -15,
      50,
      15,
      15,
      15,
      15,
      50,
      -15,
      50,
      -15,
      15,
      -50,
      15,
      -50,
      -15,
      -15,
      -15,
    ).pts,
  ),
  bang: closed('驚嘆號', pen(-13, -50, 13, -50, 8, 18, -8, 18).pts, disc(0, 38, 11)),
  question: closed(
    '問號',
    new Pen()
      .a(0, -22, 28, 190, 360)
      .c(28, -2, 8, 0, 8, 18)
      .l(-8, 18)
      .c(-8, -8, 12, -8, 12, -22)
      .a(0, -22, 12, 0, -170).pts,
    disc(0, 38, 11),
  ),

  line: open('直線', pen(-50, 0, 50, 0).pts),
  wave: open(
    '波浪線',
    curve(120, (t) => [t * 100 - 50, Math.sin(t * TAU * 3) * 9]),
  ),
  zigzag: open(
    '鋸齒線',
    curve(10, (t) => [t * 100 - 50, Math.round(t * 10) % 2 ? -10 : 10]),
  ),
  arc: open('弧線', new Pen().a(0, 25, 50, 180, 360).pts),
  spiral: open(
    '螺旋',
    curve(200, (t) => {
      const a = t * TAU * 3;
      return [50 * t * Math.sin(a), -50 * t * Math.cos(a)];
    }),
  ),
  pulse: open(
    '心電圖',
    pen(-50, 0, -22, 0, -15, -9, -8, 0, -3, 0, 3, -42, 10, 34, 15, 0, 24, 0, 30, -7, 36, 0, 50, 0)
      .pts,
  ),
  corners: open(
    '四角框',
    pen(-50, -28, -50, -50, -28, -50).pts,
    pen(28, -50, 50, -50, 50, -28).pts,
    pen(50, 28, 50, 50, 28, 50).pts,
    pen(-28, 50, -50, 50, -50, 28).pts,
  ),
  target: open(
    '準心',
    disc(0, 0, 32).concat([[0, -32]]),
    pen(0, -50, 0, -18).pts,
    pen(50, 0, 18, 0).pts,
    pen(0, 50, 0, 18).pts,
    pen(-50, 0, -18, 0).pts,
  ),
  dice: open(
    'D20',
    [...poly(6), [0, -50]],
    [...poly(3, -90, 27), [0, -27]],
    pen(0, -50, 0, -27).pts,
    pen(43.3, -25, 0, -27, -43.3, -25).pts,
    pen(43.3, -25, 23.4, 13.5, 43.3, 25).pts,
    pen(-43.3, -25, -23.4, 13.5, -43.3, 25).pts,
    pen(23.4, 13.5, 0, 50, -23.4, 13.5).pts,
  ),
  scrawl: open(
    '手繪底線',
    pen(-50, -2).c(-20, -12, 20, -10, 48, -8).c(10, -4, -20, 0, -36, 6).c(-10, 2, 20, 2, 38, 6).pts,
  ),
  loop: open(
    '手繪圈',
    curve(150, (t) => {
      const a = -2.2 + t * TAU * 1.14;
      const r = 47 - 5 * t + 2 * Math.sin(a * 2);
      return [r * Math.cos(a), r * 0.96 * Math.sin(a)];
    }),
  ),
  crack: open(
    '裂痕',
    pen(-50, -6, -30, 6, -22, -8, -4, 5, 6, -10, 22, 8, 32, -4, 50, 6).pts,
    pen(-22, -8, -30, -26, -24, -36).pts,
    pen(6, -10, 14, -26, 8, -40).pts,
    pen(-4, 5, -10, 22, -2, 36).pts,
    pen(22, 8, 30, 24).pts,
  ),
} satisfies Record<string, Raw>;

function sunRings(): P[][] {
  const rays = Array.from({ length: 12 }, (_, i): P[] => {
    const a = (i / 12) * TAU;
    const at = (r: number, d: number): P => [r * Math.sin(a + d), -r * Math.cos(a + d)];
    return [at(33, -0.14), at(50, 0), at(33, 0.14)];
  });
  return [disc(0, 0, 26), ...rays];
}
function snowLines(): P[][] {
  return Array.from({ length: 6 }, (_, i): P[][] => {
    const a = (i / 6) * TAU;
    const at = (x: number, y: number): P => [
      x * Math.cos(a) - y * Math.sin(a),
      x * Math.sin(a) + y * Math.cos(a),
    ];
    return [
      [at(0, 0), at(0, -50)],
      [at(-12, -42), at(0, -30), at(12, -42)],
    ];
  }).flat();
}
function gearRing(): P[] {
  const n = 9;
  return Array.from({ length: n }, (_, i): P[] => {
    const at = (r: number, d: number): P => {
      const a = ((i + d) / n) * TAU;
      return [r * Math.sin(a), -r * Math.cos(a)];
    };
    return [at(38, -0.3), at(50, -0.2), at(50, 0.2), at(38, 0.3)];
  }).flat();
}
function radialSpikes(): P[] {
  const tips = [50, 44, 50, 42, 49, 45, 50, 43, 50, 46, 48, 44];
  return tips.flatMap((r, i): P[] => {
    const a = (i / tips.length) * TAU;
    const b = ((i + 0.5) / tips.length) * TAU;
    return [
      [r * Math.sin(a), -r * 0.8 * Math.cos(a)],
      [31 * Math.sin(b), -31 * 0.8 * Math.cos(b)],
    ];
  });
}

export type OutlineId = keyof typeof RAW;
export const OUTLINE_IDS = Object.keys(RAW) as OutlineId[];
export const outlineLabel = (id: OutlineId): string => RAW[id].label;
export const OUTLINE_GROUPS: readonly { label: string; ids: readonly OutlineId[] }[] = [
  {
    label: '基本',
    ids: [
      'circle',
      'square',
      'rounded',
      'capsule',
      'triangle',
      'diamond',
      'pentagon',
      'hexagon',
      'octagon',
      'half',
      'wedge',
      'ring',
      'frame',
      'slash',
    ],
  },
  {
    label: '星與光',
    ids: ['star5', 'star6', 'star8', 'star4', 'sparkle', 'burst', 'sun', 'moon', 'flower', 'snow'],
  },
  {
    label: '東西',
    ids: [
      'heart',
      'heartL',
      'heartR',
      'bolt',
      'drop',
      'flame',
      'cloud',
      'leaf',
      'eye',
      'skull',
      'gear',
      'crown',
      'shield',
      'sword',
      'key',
      'hourglass',
      'door',
      'card',
      'ghost',
      'note',
    ],
  },
  {
    label: '標示',
    ids: [
      'arrow',
      'chevron',
      'pin',
      'bubble',
      'shout',
      'ribbon',
      'tag',
      'check',
      'cross',
      'plus',
      'bang',
      'question',
    ],
  },
  {
    label: '線條',
    ids: [
      'line',
      'wave',
      'zigzag',
      'arc',
      'spiral',
      'pulse',
      'corners',
      'target',
      'dice',
      'scrawl',
      'loop',
      'crack',
    ],
  },
];

/* ---------- 取樣與變形 ---------- */

/** 一圈的點：x0, y0, x1, y1…（邊長 1 的框） */
export type Ring = Float64Array;
export interface Outline {
  rings: readonly Ring[];
  /** 接回起點的程度：1＝封閉（可以填滿）、0＝開放的線；變形途中在中間 */
  closed: number;
}

const area = (r: Ring): number => {
  let s = 0;
  for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length;
    s += r[i]! * r[j + 1]! - r[j]! * r[i + 1]!;
  }
  return s / 2;
};
const flip = (r: Ring): Ring => {
  const n = r.length / 2;
  const out = new Float64Array(r.length);
  for (let i = 0; i < n; i++) {
    const j = (n - i) % n;
    out[i * 2] = r[j * 2]!;
    out[i * 2 + 1] = r[j * 2 + 1]!;
  }
  return out;
};
/** 等距取樣會把尖角削掉一點：把最靠近的取樣點搬到轉角上 */
function keepCorners(out: Ring, pts: readonly Point[], isOpen: boolean): void {
  const n = isOpen ? pts.length : pts.length - 1;
  for (let i = isOpen ? 1 : 0; i < (isOpen ? n - 1 : n); i++) {
    const p = pts[i]!;
    const a = pts[(i - 1 + n) % n]!;
    const b = pts[(i + 1) % n]!;
    const turn = Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x);
    if (Math.cos(turn) > 0.94) continue;
    let at = 0;
    let low = Number.POSITIVE_INFINITY;
    for (let j = 0; j < out.length; j += 2) {
      const d = (out[j]! - p.x) ** 2 + (out[j + 1]! - p.y) ** 2;
      if (d < low) {
        low = d;
        at = j;
      }
    }
    out[at] = p.x;
    out[at + 1] = p.y;
  }
}
function sample(raw: readonly P[], isOpen: boolean): Ring {
  const pts: Point[] = raw.map(([x, y]) => ({ x: x / 100, y: y / 100 }));
  if (!isOpen) pts.push({ ...pts[0]! });
  /* 封閉的多取一點再丟掉最後一點（和第一點重複） */
  const even = sampleEvenly(pts, isOpen ? RING_POINTS : RING_POINTS + 1);
  const out = new Float64Array(RING_POINTS * 2);
  for (let i = 0; i < RING_POINTS; i++) {
    out[i * 2] = even[i]!.x;
    out[i * 2 + 1] = even[i]!.y;
  }
  keepCorners(out, pts, isOpen);
  /* 封閉的一律順時針，變形時才不會翻過來 */
  return !isOpen && area(out) < 0 ? flip(out) : out;
}
const cache = new Map<OutlineId, Outline>();
export function outlineOf(id: OutlineId): Outline {
  let o = cache.get(id);
  if (!o) {
    const raw: Raw = RAW[id];
    o = { rings: raw.rings.map((r) => sample(r, !!raw.open)), closed: raw.open ? 0 : 1 };
    cache.set(id, o);
  }
  return o;
}
export const isLine = (id: OutlineId): boolean => outlineOf(id).closed === 0;

/** 封閉的一圈換一個起點，讓它和 to 的點最近（變形時才不會整圈扭過去） */
function align(from: Ring, to: Ring): Ring {
  const n = from.length / 2;
  let best = 0;
  let low = Number.POSITIVE_INFINITY;
  for (let s = 0; s < n; s++) {
    let d = 0;
    for (let i = 0; i < n && d < low; i += 4) {
      const j = (i + s) % n;
      d += (from[j * 2]! - to[i * 2]!) ** 2 + (from[j * 2 + 1]! - to[i * 2 + 1]!) ** 2;
    }
    if (d < low) {
      low = d;
      best = s;
    }
  }
  if (!best) return from;
  const out = new Float64Array(from.length);
  for (let i = 0; i < n; i++) {
    const j = (i + best) % n;
    out[i * 2] = from[j * 2]!;
    out[i * 2 + 1] = from[j * 2 + 1]!;
  }
  return out;
}
const center = (r: Ring): [number, number] => {
  let x = 0;
  let y = 0;
  for (let i = 0; i < r.length; i += 2) {
    x += r[i]!;
    y += r[i + 1]!;
  }
  return [(x * 2) / r.length, (y * 2) / r.length];
};
const dot = (r: Ring): Ring => {
  const [x, y] = center(r);
  const out = new Float64Array(r.length);
  for (let i = 0; i < r.length; i += 2) {
    out[i] = x;
    out[i + 1] = y;
  }
  return out;
};
interface Pairs {
  a: Ring[];
  b: Ring[];
}
const pairs = new Map<string, Pairs>();
/** 兩個圖形的圈一對一配好；多出來的圈從一個點長出來 */
function pairUp(from: OutlineId, to: OutlineId): Pairs {
  const key = `${from}>${to}`;
  const hit = pairs.get(key);
  if (hit) return hit;
  const A = outlineOf(from);
  const B = outlineOf(to);
  const n = Math.max(A.rings.length, B.rings.length);
  const a: Ring[] = [];
  const b: Ring[] = [];
  for (let i = 0; i < n; i++) {
    const p = A.rings[i];
    const q = B.rings[i];
    b.push(q ?? dot(p!));
    a.push(p ? (q && A.closed ? align(p, q) : p) : dot(q!));
  }
  const made = { a, b };
  pairs.set(key, made);
  return made;
}
/** 從 from 變到 to 的途中（k：0～1，過衝的曲線可以稍微超出） */
export function morph(from: OutlineId, to: OutlineId, k: number): Outline {
  if (from === to || k === 0) return outlineOf(from);
  if (k === 1) return outlineOf(to);
  const { a, b } = pairUp(from, to);
  return {
    rings: a.map((p, i) => {
      const q = b[i]!;
      const out = new Float64Array(p.length);
      for (let j = 0; j < p.length; j++) out[j] = p[j]! + (q[j]! - p[j]!) * k;
      return out;
    }),
    closed: Math.min(
      1,
      Math.max(0, outlineOf(from).closed + (outlineOf(to).closed - outlineOf(from).closed) * k),
    ),
  };
}
/** 一圈放大成 w × h 之後的長度（封閉的含接回起點那一段） */
export function ringLength(r: Ring, w: number, h: number, shut: boolean): number {
  let s = 0;
  for (let i = shut ? 0 : 2; i < r.length; i += 2) {
    const j = (i - 2 + r.length) % r.length;
    s += Math.hypot((r[i]! - r[j]!) * w, (r[i + 1]! - r[j + 1]!) * h);
  }
  return s;
}
