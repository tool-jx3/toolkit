/**
 * 把正面與背面的畫轉成側面（規格 3.8）。衣服當成繞著身體的一圈：正面圖的右半轉到身體前半，背面圖的左半轉到後半。
 * 側面朝畫面左邊，看到的是角色的左手邊；x＜0 是身體前面，x＞0 是後面，高度和正面一樣。純計算。
 */
import { num, type Shape } from '@/core/vector';
import type { Pt } from '@/core/vector/kit';
import { type Trace, trace } from '@/core/vector/trace';
import { INK } from '../body';
import { inkOf } from '../cel';

type Matrix = readonly [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const FLIP: Matrix = [-1, 0, 0, 1, 0, 0];
const apply = (m: Matrix, [x, y]: Pt): Pt => [
  m[0] * x + m[2] * y + m[4],
  m[1] * x + m[3] * y + m[5],
];
type Group = Extract<Shape, { type: 'group' }>;
/** 群組的位移、旋轉、縮放接在外層後面 */
function into(m: Matrix, g: Group): Matrix {
  const k = g.scale ?? 1;
  const sx = g.mirror ? -k : k;
  const sy = k * (g.stretch ?? 1);
  const slant = Math.tan(((g.skew ?? 0) * Math.PI) / 180);
  const r = ((g.rotate ?? 0) * Math.PI) / 180;
  const [c, s] = [Math.cos(r), Math.sin(r)];
  /* 先縮放（含斜切）再旋轉、位移 */
  const [a, b, d] = [sx, sx * slant, sy];
  const [ia, ib, ic, id] = [a * c - b * s, a * s + b * c, -d * s, d * c];
  const [ex, ey] = apply(m, [g.x ?? 0, g.y ?? 0]);
  return [
    m[0] * ia + m[2] * ib,
    m[1] * ia + m[3] * ib,
    m[0] * ic + m[2] * id,
    m[1] * ic + m[3] * id,
    ex,
    ey,
  ];
}
const lines = (s: Shape, m: Matrix): Trace[] => {
  const put = (t: Trace): Trace => ({ closed: t.closed, pts: t.pts.map((p) => apply(m, p)) });
  if (s.type === 'path') return trace(s.d).map(put);
  if (s.type === 'circle')
    return [
      put({
        closed: true,
        pts: Array.from({ length: 20 }, (_, i): Pt => {
          const a = (i * Math.PI) / 10;
          return [s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r];
        }),
      }),
    ];
  if (s.type === 'rect')
    return [
      put({
        closed: true,
        pts: [
          [s.x, s.y],
          [s.x + s.w, s.y],
          [s.x + s.w, s.y + s.h],
          [s.x, s.y + s.h],
        ],
      }),
    ];
  return [];
};
/** 每一段都不長於 5，轉彎的地方才夠圓 */
const dense = (pts: readonly Pt[], closed: boolean): Pt[] => {
  const out: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
    for (let k = 0; k < steps; k++)
      out.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  if (!closed && n) out.push(pts[n - 1]!);
  return out;
};
/** 拿掉幾乎在直線上的點，檔案小很多 */
function slim(pts: readonly Pt[], tolerance = 0.25): Pt[] {
  if (pts.length < 3) return [...pts];
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const todo: [number, number][] = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    const [p, q] = [pts[a]!, pts[b]!];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let [far, at] = [tolerance, -1];
    for (let i = a + 1; i < b; i++) {
      const v = pts[i]!;
      const d = len
        ? Math.abs((q[0] - p[0]) * (p[1] - v[1]) - (p[0] - v[0]) * (q[1] - p[1])) / len
        : Math.hypot(v[0] - p[0], v[1] - p[1]);
      if (d > far) [far, at] = [d, i];
    }
    if (at < 0) continue;
    keep[at] = 1;
    todo.push([a, at], [at, b]);
  }
  return pts.filter((_, i) => keep[i]);
}
const write = (pts: readonly Pt[], closed: boolean): string => {
  const p = slim(pts);
  return p.length < 2
    ? ''
    : `M${p.map(([x, y]) => `${num(Math.round(x * 10) / 10)} ${num(Math.round(y * 10) / 10)}`).join('L')}${closed ? 'Z' : ''}`;
};

/** 每一點搬到新位置（不裁）。`keep` 回傳 false 的圖元整個拿掉 */
export function bend(
  items: readonly Shape[],
  to: (p: Pt) => Pt,
  keep: (minX: number, maxX: number) => boolean = () => true,
  m: Matrix = IDENTITY,
): Shape[] {
  return items.flatMap((s): Shape[] => {
    if (s.type === 'group') {
      const inner = into(m, s);
      if (s.clip) {
        const cut = trace(s.clip).map((t) => ({
          closed: t.closed,
          pts: t.pts.map((p) => apply(inner, p)),
        }));
        const xs = cut.flatMap((t) => t.pts.map((p) => p[0]));
        if (!keep(Math.min(...xs), Math.max(...xs))) return [];
        const [dx, dy] = to([(Math.min(...xs) + Math.max(...xs)) / 2, 300]);
        const clip = cut.map((t) => write(dense(t.pts, t.closed).map(to), t.closed)).join('');
        return [
          {
            type: 'group',
            clip,
            opacity: s.opacity,
            items: [{ type: 'group', x: dx, y: dy - 300, items: s.items }],
          },
        ];
      }
      const sub = bend(s.items, to, keep, inner);
      if (!sub.length) return [];
      return s.opacity === undefined ? sub : [{ type: 'group', opacity: s.opacity, items: sub }];
    }
    if (s.type === 'text' || s.type === 'image') return [];
    const t = lines(s, m);
    const xs = t.flatMap((v) => v.pts.map((p) => p[0]));
    if (!xs.length || !keep(Math.min(...xs), Math.max(...xs))) return [];
    const d = t.map((v) => write(dense(v.pts, v.closed).map(to), v.closed)).join('');
    return d ? [paint(s, d, Math.hypot(m[0], m[1]))] : [];
  });
}
/** 已經攤平的面（只用來量寬度） */
const flat = (s: Inked, t: readonly Trace[]): Shape => ({
  type: 'path',
  fill: s.fill,
  d: t.map((v) => `M${v.pts.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`).join(''),
});
type Inked = Exclude<Shape, { type: 'group' | 'text' | 'image' }>;
const paint = (s: Inked, d: string, scale: number, only?: 'fill' | 'line'): Shape => ({
  type: 'path',
  d,
  fill: only === 'line' ? undefined : s.fill,
  stroke: only === 'fill' ? undefined : s.stroke,
  width: s.width === undefined ? undefined : s.width * scale,
  opacity: s.opacity,
  join: s.join ?? 'round',
  cap: s.cap ?? 'round',
  dash: s.dash,
});

/* ---------- 一圈布：每個高度的半寬 ---------- */

const TOP = -160;
const STEP = 2;
const ROWS = 600;
/** 這一排以下當成下襬（y＝400） */
const HEM = (400 - TOP) / STEP;
/** 每個高度的半寬，和中間空著的地方（兩條腿中間）從哪裡開始。0 ＝這個高度沒有東西 */
export interface Girth {
  wide: Float32Array;
  gap: Float32Array;
}
export const girth = (): Girth => ({
  wide: new Float32Array(ROWS),
  gap: new Float32Array(ROWS).fill(Number.POSITIVE_INFINITY),
});
const at = (row: Float32Array, y: number): number => {
  const v = (y - TOP) / STEP;
  const i = Math.max(0, Math.min(ROWS - 2, Math.floor(v)));
  const [a, b] = [row[i]!, row[i + 1]!];
  /* 邊緣那一格沒有東西的時候用有東西的那邊 */
  if (!a || !b || !Number.isFinite(a) || !Number.isFinite(b))
    return a && Number.isFinite(a) ? a : b;
  return a + (b - a) * Math.max(0, Math.min(1, v - i));
};
/** 量一量這些圖元每個高度有多寬（只看有填色的面），加進 `into` */
export function measure(items: readonly Shape[], out: Girth = girth(), flip = false): Girth {
  const visit = (list: readonly Shape[], m: Matrix) => {
    for (const s of list) {
      if (s.type === 'group') {
        if (!s.clip) visit(s.items, into(m, s));
        continue;
      }
      if (s.type === 'text' || s.type === 'image' || !s.fill) continue;
      for (const t of lines(s, m)) {
        /* 每個高度和外框的交點；左邊有單數個＝正中間在布裡面 */
        const cross = new Map<number, number[]>();
        const p = t.pts;
        for (let i = 0; i < p.length; i++) {
          const a = p[i]!;
          const b = p[(i + 1) % p.length]!;
          const [u, v] = a[1] < b[1] ? [a, b] : [b, a];
          if (v[1] === u[1]) continue;
          const last = Math.min(ROWS - 1, Math.ceil((v[1] - TOP) / STEP) - 1);
          for (let r = Math.max(0, Math.ceil((u[1] - TOP) / STEP)); r <= last; r++) {
            const x = u[0] + ((v[0] - u[0]) * (TOP + r * STEP - u[1])) / (v[1] - u[1]);
            const row = cross.get(r);
            if (row) row.push(x);
            else cross.set(r, [x]);
          }
        }
        for (const [r, xs] of cross) {
          const right = xs.filter((x) => x > 0);
          if (!right.length) continue;
          out.wide[r] = Math.max(out.wide[r]!, ...right);
          out.gap[r] = Math.min(out.gap[r]!, right.length % 2 ? 0 : Math.min(...right));
        }
      }
    }
  };
  visit(items, flip ? FLIP : IDENTITY);
  /* 波浪形的裙襬：浪和浪之間沒有布，照上面那一排慢慢收，邊緣才不會亂跳 */
  for (let r = HEM; r < ROWS; r++) {
    const drop = out.wide[r - 1]! - 0.6;
    if (drop <= out.wide[r]! || drop < 8) continue;
    out.wide[r] = drop;
    if (!Number.isFinite(out.gap[r]!)) out.gap[r] = out.gap[r - 1]!;
  }
  return out;
}
/** 取比較寬的那個；中間空著的地方取比較窄的 */
export const widest = (own: Girth, base: Girth): Girth => {
  const out = girth();
  for (let i = 0; i < ROWS; i++) {
    out.wide[i] = Math.max(own.wide[i]!, base.wide[i]!);
    out.gap[i] = Math.min(own.gap[i]!, base.gap[i]!);
  }
  return out;
};
export const wideAt = (g: Girth, y: number): number => at(g.wide, y);

/** 離中線多遠：`wide` 是這個高度衣服的半寬 */
export type Reach = (y: number, wide: number) => number;
/**
 * 轉過去：`side` ＝-1 是前半（正面圖），1 是後半（背面圖要先左右相反，用 `rear`）。
 * 看不到的那一半裁掉；左右兩側的外框會跑到側面正中間，那條線不畫。
 */
export function wrap(
  items: readonly Shape[],
  g: Girth,
  reach: Reach,
  rear = false,
  /** 彎的程度：2 ＝圓的，1 ＝直直斜過去（瀏海兩側不要蓋到眼睛） */
  round: (y: number) => number = () => 2,
  /** 一件衣服有好幾層時，裡面那層的寬度差不多就拉到一樣寬，不然側面正中間會露出一條縫 */
  close = false,
): Shape[] {
  const side = rear ? 1 : -1;
  let own: Girth | null = null;
  const turn = (x: number, y: number): { x: number; edge: boolean } => {
    const wide = at(g.wide, y) || Math.max(1, x);
    const gap = at(g.gap, y);
    const from = Number.isFinite(gap) ? Math.min(gap, wide - 1) : 0;
    const room = Math.max(1, wide - from);
    let u = (x - from) / room;
    const near = own ? (at(own.wide, y) - from) / room : 0;
    if (near > 0.7 && near < 1) u *= 1 + (1 / near - 1) * Math.min(1, (near - 0.7) / 0.12);
    u = Math.max(0, Math.min(1, u));
    const p = round(y);
    return { x: side * ((1 - u ** p) ** (1 / p) * reach(y, wide) - 0.6), edge: u > 0.95 };
  };
  const visit = (list: readonly Shape[], m: Matrix): Shape[] =>
    list.flatMap((s): Shape[] => {
      if (s.type === 'group') {
        const inner = into(m, s);
        if (s.clip) {
          const cut = trace(s.clip).map((t) => t.pts.map((p) => apply(inner, p)));
          const clip = cut.map((p) => write(fill(p), true)).join('');
          return clip ? [{ type: 'group', clip, opacity: s.opacity, items: s.items }] : [];
        }
        const sub = visit(s.items, inner);
        if (!sub.length) return [];
        return s.opacity === undefined ? sub : [{ type: 'group', opacity: s.opacity, items: sub }];
      }
      if (s.type === 'text' || s.type === 'image') return [];
      const t = lines(s, m);
      const scale = Math.hypot(m[0], m[1]);
      const out: Shape[] = [];
      own = close && s.fill ? measure([flat(s, t)]) : null;
      if (s.fill) {
        const d = t.map((v) => write(fill(v.pts), true)).join('');
        /* 有外框的面留一個看不見的線寬，cel.ts 才知道要加影子；前半的右邊是接縫，只加下緣的影子 */
        if (d)
          out.push({
            ...paint(s, d, scale, 'fill'),
            ...(s.stroke === INK ? { stroke: INK, width: rear ? 0 : -1 } : {}),
          });
      }
      if (s.stroke) {
        const d = t.map((v) => stroke(v, !!s.fill)).join('');
        const own = s.stroke === INK && typeof s.fill === 'string';
        if (d)
          out.push({
            ...paint(s, d, scale, 'line'),
            ...(own ? { stroke: inkOf(s.fill as string) } : {}),
          });
      }
      return out;
    });
  /** 面：裁掉 x＜0 的部分 */
  const fill = (pts: readonly Pt[]): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      if (a[0] >= 0) out.push(a);
      if (a[0] >= 0 !== b[0] >= 0) out.push([0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])]);
    }
    return out.length < 3 ? [] : dense(out, true).map(([x, y]): Pt => [turn(x, y).x, y]);
  };
  /** 線：看得到的那一半，加上面被正中間切開的地方（就是側面的輪廓） */
  const stroke = (t: Trace, solid: boolean): string => {
    const raw = t.closed ? [...t.pts, t.pts[0]!] : t.pts;
    const runs: Pt[][] = [];
    const cuts: number[] = [];
    let run: Pt[] = [];
    const flush = () => {
      if (run.length > 1) runs.push(run);
      run = [];
    };
    const pts = dense(raw, false);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[i + 1];
      if (a[0] >= 0) {
        const here = turn(a[0], a[1]);
        /* 最外側往下走的線＝衣服的側邊，轉過來在正中間，不畫 */
        const next = b && b[0] >= 0 ? turn(b[0], b[1]) : null;
        const down = next && b ? Math.abs(b[1] - a[1]) >= Math.abs(next.x - here.x) : false;
        run.push([here.x, a[1]]);
        if (solid && here.edge && next?.edge && down) flush();
      }
      if (b && a[0] >= 0 !== b[0] >= 0) {
        const y = a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0]);
        const p: Pt = [turn(0, y).x, y];
        if (a[0] >= 0) {
          run.push(p);
          flush();
        } else run = [p];
        cuts.push(y);
      }
    }
    flush();
    if (solid) {
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2)
        runs.push(
          dense(
            [
              [0, cuts[i]!],
              [0, cuts[i + 1]!],
            ],
            false,
          ).map(([, y]): Pt => [turn(0, y).x, y]),
        );
    }
    return runs.map((r) => write(r, false)).join('');
  };
  return visit(items, rear ? FLIP : IDENTITY);
}
