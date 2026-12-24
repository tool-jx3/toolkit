/**
 * 設定圖人台的尺寸與畫筆（規格 3.1）。中心 x＝0，頭頂 y＝0、腳底 y＝985，站姿、兩手微微張開；正面與背面的位置一樣。
 * 衣服都從這裡的「這個高度身體多寬」「手臂、腿的中線」長出來，所以換體型時衣服跟著合身。純資料。
 */
import { type Gradient, num, type Paint, type Shape } from '@/core/vector';
import { lightness, mix, type Pt, path } from '@/core/vector/kit';

export const INK = '#3b323a';
export const Y = {
  chin: 140,
  neck: 170,
  shoulder: 194,
  armpit: 238,
  bust: 266,
  waist: 350,
  hip: 436,
  crotch: 484,
  knee: 700,
  calf: 778,
  ankle: 928,
  sole: 985,
} as const;

/** 身體各處的半寬 */
export interface Frame {
  neck: number;
  shoulder: number;
  chest: number;
  waist: number;
  hip: number;
  /** 手臂、腿粗細的倍率 */
  arm: number;
  leg: number;
}
export type Sex = 'f' | 'm' | 'n';
export const BUILDS = ['standard', 'slim', 'tall', 'athletic', 'strong', 'round', 'small'] as const;
export type Build = (typeof BUILDS)[number];
const BASE: Record<Sex, Frame> = {
  f: { neck: 20, shoulder: 80, chest: 60, waist: 45, hip: 68, arm: 0.88, leg: 0.96 },
  m: { neck: 27, shoulder: 100, chest: 72, waist: 60, hip: 64, arm: 1.08, leg: 1.04 },
  n: { neck: 23, shoulder: 89, chest: 65, waist: 52, hip: 65, arm: 0.97, leg: 0.99 },
};
/** 肩、胸、腰、臀、手、腿的倍率 */
const SHAPE: Record<Build, readonly [number, number, number, number, number, number]> = {
  standard: [1, 1, 1, 1, 1, 1],
  slim: [0.95, 0.93, 0.91, 0.92, 0.86, 0.86],
  tall: [0.97, 0.95, 0.95, 0.95, 0.92, 0.9],
  athletic: [1.05, 1.04, 0.98, 1, 1.12, 1.08],
  strong: [1.16, 1.18, 1.2, 1.1, 1.36, 1.2],
  round: [1.08, 1.26, 1.56, 1.36, 1.26, 1.26],
  small: [0.92, 0.95, 1.02, 0.94, 0.95, 0.96],
};
export function frameOf(sex: Sex, build: Build): Frame {
  const b = BASE[sex];
  const [s, c, w, h, a, l] = SHAPE[build];
  return {
    neck: b.neck * (0.5 + s / 2),
    shoulder: b.shoulder * s,
    chest: b.chest * c,
    waist: b.waist * w,
    hip: b.hip * h,
    arm: b.arm * a,
    leg: b.leg * l,
  };
}

/** 平滑內插（兩端水平） */
export function ramp(y: number, stops: readonly Pt[]): number {
  if (y <= stops[0]![0]) return stops[0]![1];
  for (let i = 1; i < stops.length; i++) {
    const [y1, v1] = stops[i]!;
    const [y0, v0] = stops[i - 1]!;
    if (y > y1) continue;
    const t = (y - y0) / (y1 - y0);
    return v0 + (v1 - v0) * (t * t * (3 - 2 * t));
  }
  return stops.at(-1)![1];
}
/** 軀幹在這個高度的半寬（腋下以下） */
export const half = (f: Frame, y: number): number =>
  ramp(y, [
    [Y.armpit, f.chest],
    [Y.bust, f.chest * 1.03],
    [Y.waist, f.waist],
    [Y.hip, f.hip],
    [Y.crotch, f.hip * 0.98],
  ]);

/** 側面：這個高度的身體往前、往後各多厚 */
export interface Depth {
  front: (y: number) => number;
  back: (y: number) => number;
}
/** 規格 3.8：`bust` 是胸前要不要比較厚（成年女性） */
export function depthOf(f: Frame, bust: boolean): Depth {
  const { neck, chest, waist, hip, leg } = f;
  return {
    front: (y) =>
      ramp(y, [
        [118, neck * 0.5],
        [172, neck * 0.7],
        [204, chest * 0.38],
        [238, chest * (bust ? 0.52 : 0.48)],
        [Y.bust, chest * (bust ? 0.68 : 0.53)],
        [306, chest * (bust ? 0.5 : 0.49)],
        [Y.waist, waist * 0.55],
        [Y.hip - 20, waist * 0.32 + hip * 0.24],
        [Y.crotch, hip * 0.44],
        [530, 30 * leg],
        [Y.knee, 20 * leg],
        [Y.calf, 15 * leg],
        [Y.ankle, 10.5 * leg],
      ]),
    back: (y) =>
      ramp(y, [
        [118, neck * 0.95],
        [168, neck * 0.86],
        [204, chest * 0.43],
        [250, chest * 0.5],
        [Y.waist, waist * 0.42],
        [Y.hip + 6, hip * 0.6],
        [Y.crotch + 6, hip * 0.5],
        [540, 28 * leg],
        [Y.knee - 6, 18 * leg],
        [Y.calf, 27 * leg],
        [870, 16 * leg],
        [Y.ankle, 12 * leg],
      ]),
  };
}

/* ---------- 四肢：沿著中線、每一點有半寬 ---------- */

export interface Limb {
  /** t＝0～1 的中線 */
  at: (t: number) => Pt;
  /** 皮膚的半寬 */
  skin: (t: number) => number;
}
const along =
  (a: Pt, b: Pt, c: Pt, mid: number) =>
  (t: number): Pt => {
    /* 折線在關節附近磨圓 */
    const [p, q, k] = t < mid ? [a, b, t / mid] : [b, c, (t - mid) / (1 - mid)];
    const x = p[0] + (q[0] - p[0]) * k;
    const y = p[1] + (q[1] - p[1]) * k;
    const w = Math.max(0, 1 - Math.abs(t - mid) / 0.16);
    const mx = (a[0] * (1 - mid) + c[0] * mid - b[0]) * 0.16;
    return [x + mx * w * w, y];
  };
/** 右手（畫面的右邊）：肩 → 手肘 → 手腕 */
export const armOf = (f: Frame): Limb => {
  const s = f.shoulder - 20 * f.arm;
  return {
    at: along([s, 214], [s + 36, 352], [s + 63, 478], 0.53),
    skin: (t) =>
      f.arm *
      ramp(t, [
        [0, 21],
        [0.2, 20.5],
        [0.48, 15],
        [0.53, 15],
        [0.66, 17],
        [0.86, 12.5],
        [1, 10],
      ]),
  };
};
/** 右腿：胯 → 膝蓋 → 腳踝 */
export const legOf = (f: Frame): Limb => {
  const x = f.hip * 0.5;
  return {
    at: along([x, 452], [x + 7, Y.knee], [x + 11, Y.ankle], 0.521),
    skin: (t) =>
      ramp(t, [
        [0, x - 0.5],
        [0.1, Math.min(x - 1, 34 * f.leg)],
        [0.45, 23 * f.leg],
        [0.54, 21 * f.leg],
        [0.68, 23.5 * f.leg],
        [1, 11.5 * f.leg],
      ]),
  };
};
export const legT = (y: number): number => (y - 452) / (Y.ankle - 452);
export const armT = (y: number): number => (y - 214) / (478 - 214);

/** 沿著中線的一段：半寬照 `w(t)`；`cap` 是上端要不要圓 */
export function ribbon(
  l: Limb,
  t0: number,
  t1: number,
  w: (t: number) => number,
  cap = false,
): string {
  const n = Math.max(4, Math.ceil((t1 - t0) * 26));
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const [x, y] = l.at(t);
    const [ax, ay] = l.at(Math.max(0, t - 0.03));
    const [bx, by] = l.at(Math.min(1, t + 0.03));
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (by - ay) / d;
    const ny = -(bx - ax) / d;
    const h = w(t);
    R.push([x + nx * h, y + ny * h]);
    L.push([x - nx * h, y - ny * h]);
  }
  const p = (v: Pt) => `${num(v[0])} ${num(v[1])}`;
  const h = w(t0);
  const top = cap ? `A${num(h)} ${num(h)} 0 0 1 ${p(R[0]!)}` : `L${p(R[0]!)}`;
  return `M${p(L[0]!)}${top}${R.slice(1)
    .map((v) => `L${p(v)}`)
    .join('')}L${L.slice(1)
    .reverse()
    .map((v) => p(v))
    .join('L')}Z`;
}
/** 蓋掉手腕、腳踝接起來的那條線 */
export const joint = (l: Limb, fill: string, grow = 0): Shape => {
  const [x, y] = l.at(1);
  const w = l.skin(1) + grow - LINE / 2;
  return fillOnly(`M${num(x - w)} ${y - 12}H${num(x + w)}V${y + 5}H${num(x - w)}Z`, fill);
};
/** 橫過四肢的一條帶子（袖口、襪口、靴口） */
export const band = (l: Limb, t: number, w: number, high: number): string => {
  const total = Math.abs(l.at(1)[1] - l.at(0)[1]);
  const k = high / total / 2;
  return ribbon(l, t - k, t + k, () => w);
};

/* ---------- 軀幹 ---------- */

/** 上衣的側邊：肩線 → 肩頭 → 袖襱 → 腋下 → 往下到 y（右邊，由上往下） */
export interface Side {
  /** 領子邊緣在肩線上的位置 */
  neckX: number;
  ease: number;
  bottom: number;
  /** 下襬再往外多少 */
  flare?: number;
  /** 腰收多少（0＝直筒、1＝照身體） */
  fit?: number;
  /** 沒有袖子時，肩頭收進來 */
  cut?: number;
}
export const slope = (f: Frame, x: number): number => {
  /* 肩線：脖子旁 176，肩頭 197 */
  const t = Math.max(0, Math.min(1, (x - f.neck) / (f.shoulder - f.neck)));
  return 175 + 22 * t ** 1.35;
};
/** 直筒版的寬：在胸、腰、臀最寬的地方之間拉直 */
const loose = (f: Frame, y: number): number => {
  const a = f.chest * 1.03;
  const b = Math.max(f.waist, f.hip * 0.99, f.chest * 0.96);
  const t = Math.max(0, Math.min(1, (y - Y.bust) / (Y.hip - Y.bust)));
  return Math.max(a + (b - a) * t, half(f, Math.min(y, Y.crotch)));
};
export const bodyAt = (
  f: Frame,
  y: number,
  s: Pick<Side, 'ease' | 'bottom' | 'flare' | 'fit'>,
): number => {
  const fit = s.fit ?? 1;
  const h = half(f, Math.min(y, Y.crotch)) * fit + loose(f, y) * (1 - fit);
  const t = Math.max(0, (y - Y.waist) / Math.max(1, s.bottom - Y.waist));
  return h + s.ease * Math.min(1, (y - 220) / 40) + (s.flare ?? 0) * Math.min(1.2, t) ** 1.15;
};
export function sidePts(f: Frame, s: Side): Pt[] {
  const tip = f.shoulder - (s.cut ?? 0) + (s.cut ? 0 : s.ease * 0.3 - 8);
  const out: Pt[] = [];
  for (let i = 0; i <= 4; i++) {
    const x = s.neckX + ((tip - s.neckX) * i) / 4;
    out.push([x, slope(f, x) - (s.cut ? 0 : s.ease * 0.18)]);
  }
  /* 袖襱：往裡凹的弧 */
  const [ax, ay] = [bodyAt(f, Y.armpit, s), Y.armpit + (s.cut ? -6 : s.ease * 0.7)];
  const top = out.at(-1)!;
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const mx = Math.min(top[0], ax) - 9;
    const my = (top[1] + ay) / 2 + 10;
    const u = 1 - t;
    out.push([
      u * u * top[0] + 2 * u * t * mx + t * t * ax,
      u * u * top[1] + 2 * u * t * my + t * t * ay,
    ]);
  }
  const n = Math.max(2, Math.ceil((s.bottom - ay) / 14));
  for (let i = 1; i <= n; i++) {
    const y = ay + ((s.bottom - ay) * i) / n;
    out.push([bodyAt(f, y, s), y]);
  }
  return out;
}
const pt = (x: number, y: number) => `${num(x)} ${num(y)}`;
export const poly = (pts: readonly Pt[]): string => pts.map(([x, y]) => pt(x, y)).join('L');
export const flip = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [-x, y] as const).reverse();

/** 整件上衣的外框：`dip` 是領口往下多深，`curve` 是領口的形狀，`drop` 是下襬中間往下 */
export function torso(
  f: Frame,
  s: Side,
  neck: { dip: number; curve?: 'round' | 'v' | 'square' | 'heart' | 'flat' },
  drop = 8,
): string {
  const r = sidePts(f, s);
  const a = r[0]!;
  const b = r.at(-1)!;
  const y = a[1] + neck.dip;
  const top = {
    round: `C${pt(-a[0] * 0.95, y)} ${pt(a[0] * 0.95, y)} ${pt(a[0], a[1])}`,
    v: `L${pt(0, y)}L${pt(a[0], a[1])}`,
    square: `L${pt(-a[0] * 0.9, y)}L${pt(a[0] * 0.9, y)}L${pt(a[0], a[1])}`,
    heart: `C${pt(-a[0], y - 14)} ${pt(-a[0] * 0.4, y - 30)} ${pt(0, y)}C${pt(a[0] * 0.4, y - 30)} ${pt(a[0], y - 14)} ${pt(a[0], a[1])}`,
    flat: `Q${pt(0, y)} ${pt(a[0], a[1])}`,
  }[neck.curve ?? 'round'];
  return `M${pt(-a[0], a[1])}${top}L${poly(r.slice(1))}Q${pt(0, b[1] + drop * 2)} ${pt(-b[0], b[1])}L${poly(flip(r).slice(1, -1))}Z`;
}
/** 敞開的外套的半邊（右）：前緣從領口 x0 到下襬 x1 */
export function panel(f: Frame, s: Side, x0: number, x1: number, drop = 6, bow = 0): string {
  const r = sidePts(f, s);
  const a = r[0]!;
  const b = r.at(-1)!;
  const mid = (a[1] + b[1]) / 2;
  return `M${pt(a[0], a[1])}L${poly(r.slice(1))}Q${pt((b[0] + x1) / 2, b[1] + drop * 1.6)} ${pt(x1, b[1] + drop)}Q${pt((x0 + x1) / 2 + bow, mid)} ${pt(x0, a[1] + 30)}Z`;
}

/* ---------- 畫筆 ---------- */

/** 畫一件東西要知道的：主色、配色、背面嗎、身體、花紋 */
export interface Pen {
  f: Frame;
  c: string;
  c2: string;
  rear: boolean;
  pattern: PatternId;
  /** 直接畫成側面（襪子、鞋子）：身體前後各多厚。衣服不用，由 side/turn.ts 轉過去 */
  side?: Depth;
}
export const dark = (c: string, t = 0.2): string =>
  lightness(c) < 0.18 ? mix(c, '#ffffff', t * 0.55) : mix(c, '#1c1026', t);
export const light = (c: string, t = 0.3): string => mix(c, '#ffffff', t);
/** 疊在布上的線要看得到：深色的布用亮線 */
export const seamColor = (c: string): string =>
  lightness(c) < 0.24 ? mix(c, '#ffffff', 0.38) : INK;
export const LINE = 2.6;
export const cloth = (d: string, fill: string | Gradient, more: Paint = {}): Shape =>
  path(d, { fill, stroke: INK, width: LINE, join: 'round', cap: 'round', ...more });
export const fold = (d: string, c: string, o = 0.42, width = 2): Shape =>
  path(d, { stroke: seamColor(c), width, cap: 'round', join: 'round', opacity: o });
export const seam = (d: string, stroke: string, width = 3): Shape =>
  path(d, { stroke, width, cap: 'round', join: 'round' });
export const fillOnly = (d: string, fill: string, opacity = 1): Shape => path(d, { fill, opacity });
export const mirror = (items: readonly Shape[]): Shape => ({ type: 'group', mirror: true, items });
/** 只畫右邊，左邊鏡像 */
export const pair = (items: readonly Shape[]): Shape[] =>
  items.length ? [mirror(items), { type: 'group', items }] : [];
export const at = (
  x: number,
  y: number,
  items: readonly Shape[],
  more: { rotate?: number; scale?: number; mirror?: boolean } = {},
): Shape => ({ type: 'group', x, y, items, ...more });
export const oval = (x: number, y: number, a: number, b = a): string =>
  `M${pt(x - a, y)}A${num(a)} ${num(b)} 0 1 1 ${pt(x + a, y)}A${num(a)} ${num(b)} 0 1 1 ${pt(x - a, y)}Z`;

/* ---------- 花紋 ---------- */

export const PATTERNS = [
  'plain',
  'stripe',
  'pinstripe',
  'hstripe',
  'check',
  'gingham',
  'argyle',
  'dots',
  'floral',
  'stars',
  'camo',
  'damask',
] as const;
export type PatternId = (typeof PATTERNS)[number];
/** 一塊布：外框填色、花紋裁在裡面、最後描邊 */
export function fabric(k: Pick<Pen, 'c' | 'c2' | 'pattern'>, d: string, fill = k.c): Shape[] {
  if (k.pattern === 'plain' || fill !== k.c) return [cloth(d, fill)];
  return [
    fillOnly(d, fill),
    { type: 'group', clip: d, items: motif(k.pattern, k.c, k.c2) },
    path(d, { stroke: INK, width: LINE, join: 'round' }),
  ];
}
const cached = new Map<string, Shape[]>();
function motif(kind: PatternId, c: string, c2: string): Shape[] {
  const key = `${kind}${c}${c2}`;
  let hit = cached.get(key);
  if (!hit) {
    hit = drawMotif(kind, c, c2);
    if (cached.size > 60) cached.clear();
    cached.set(key, hit);
  }
  return hit;
}
const X = 240;
const TOP = 160;
const END = 1000;
const lines = (step: number, vertical: boolean, shift = 0): string => {
  let d = '';
  if (vertical) for (let x = -X + shift; x <= X; x += step) d += `M${num(x)} ${TOP}V${END}`;
  else for (let y = TOP + shift; y <= END; y += step) d += `M${-X} ${num(y)}H${X}`;
  return d;
};
const spots = (step: number, draw: (x: number, y: number, i: number) => string): string => {
  let d = '';
  let i = 0;
  for (let row = 0, y = TOP; y <= END; row++, y += step * 0.86)
    for (let x = -X + (row % 2 ? step / 2 : 0); x <= X; x += step) d += draw(x, y, i++);
  return d;
};
function drawMotif(kind: PatternId, c: string, c2: string): Shape[] {
  const st = (d: string, stroke: string, width: number, opacity = 1): Shape =>
    path(d, { stroke, width, opacity });
  switch (kind) {
    case 'plain':
      return [];
    case 'stripe':
      return [st(lines(22, true, 5), c2, 7)];
    case 'pinstripe':
      return [st(lines(11, true, 5), c2, 1.3, 0.8)];
    case 'hstripe':
      return [st(lines(22, false), c2, 8)];
    case 'check':
      return [
        st(lines(34, true), c2, 11, 0.45),
        st(lines(34, false), c2, 11, 0.45),
        st(lines(34, true, 17) + lines(34, false, 17), dark(c, 0.35), 1.6, 0.8),
      ];
    case 'gingham':
      return [st(lines(16, true), c2, 8, 0.5), st(lines(16, false), c2, 8, 0.5)];
    case 'argyle': {
      const dia = spots(
        44,
        (x, y) => `M${x} ${y - 25}L${x + 16} ${y}L${x} ${y + 25}L${x - 16} ${y}Z`,
      );
      return [fillOnly(dia, c2, 0.75), st(dia, light(c, 0.5), 1.2, 0.7)];
    }
    case 'dots':
      return [
        fillOnly(
          spots(22, (x, y) => oval(x, y, 3.8)),
          c2,
        ),
      ];
    case 'floral':
      return [
        fillOnly(
          spots(34, (x, y, i) => {
            let d = '';
            for (let k = 0; k < 5; k++) {
              const a = ((k * 72 + i * 23) * Math.PI) / 180;
              d += oval(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.8);
            }
            return d;
          }),
          c2,
        ),
        fillOnly(
          spots(34, (x, y) => oval(x, y, 2.4)),
          light(c, 0.6),
        ),
        fillOnly(
          spots(34, (x, y) => `M${x + 11} ${y + 12}q7 -7 13 -2q-5 8 -13 2Z`),
          mix(c2, '#3f7a4a', 0.55),
        ),
      ];
    case 'stars':
      return [
        fillOnly(
          spots(
            32,
            (x, y) =>
              `M${x} ${y - 7}l1.8 5.2l5.2 1.8l-5.2 1.8l-1.8 5.2l-1.8 -5.2l-5.2 -1.8l5.2 -1.8Z`,
          ),
          c2,
        ),
      ];
    case 'camo':
      return [
        fillOnly(
          spots(
            46,
            (x, y, i) =>
              oval(x + ((i * 37) % 17), y, 15 + ((i * 13) % 9), 8 + ((i * 7) % 6)) +
              oval(x + 9 + ((i * 11) % 9), y + 9, 10, 7),
          ),
          c2,
        ),
        fillOnly(
          spots(58, (x, y, i) => oval(x + ((i * 29) % 21), y + 14, 13, 7)),
          dark(c, 0.45),
        ),
      ];
    case 'damask':
      return [
        fillOnly(
          spots(
            42,
            (x, y) =>
              `M${x} ${y - 15}C${x + 12} ${y - 7} ${x + 11} ${y + 3} ${x} ${y + 9}C${x - 11} ${y + 3} ${x - 12} ${y - 7} ${x} ${y - 15}ZM${x - 14} ${y + 7}q7 9 14 3q7 6 14 -3q-3 13 -14 10q-11 3 -14 -10Z`,
          ),
          c2,
          0.7,
        ),
      ];
  }
}
