/** 有外框、兩階陰影的畫法（手、道具、頭飾共用）；線寬是在 100 單位左右的圖上的粗細 */
import type { Gradient, Shape } from '@/core/vector';
import { mix, type Pt, path, smooth } from '@/core/vector/kit';

export interface Ink {
  /** 外框色；空字串＝照底色自動加深 */
  line: string;
  /** 外框粗細 */
  w: number;
  /** 要不要陰影與光澤 */
  shade: boolean;
  /** 手的陰影色；不給＝皮膚用的偏紅 */
  tone?: string;
}
export const flesh = (k: Ink, skin: string): string => k.tone ?? mix(skin, '#d9626a', 0.28);
export const deep = (c: string, t = 0.3): string => mix(c, '#2a1030', t);
export const pale = (c: string, t = 0.4): string => mix(c, '#ffffff', t);
export interface Pen {
  k: Ink;
  /** 底色＋外框 */
  solid(d: string, color: string | Gradient, base?: string): Shape;
  /** 只有線（粗細是外框的幾倍） */
  stroke(d: string, color: string, t?: number): Shape;
  /** 陰影（關掉時不畫） */
  dim(d: string, color: string, t?: number): Shape[];
  /** 亮的地方 */
  glint(d: string, o?: number): Shape[];
  /** 有外框的粗線（把手、繩子、桿子） */
  rod(d: string, color: string, width: number): Shape[];
}
export function pen(k: Ink): Pen {
  const edge = (c: string) => k.line || deep(c, 0.62);
  return {
    k,
    solid: (d, color, base = typeof color === 'string' ? color : '#888888') =>
      path(d, {
        fill: color,
        stroke: k.w ? edge(base) : undefined,
        width: k.w,
        join: 'round',
        cap: 'round',
      }),
    stroke: (d, color, t = 0.75) =>
      path(d, {
        stroke: k.line || deep(color, 0.55),
        width: Math.max(0.8, k.w * t),
        cap: 'round',
        join: 'round',
      }),
    dim: (d, color, t = 0.2) => (k.shade ? [path(d, { fill: deep(color, t) })] : []),
    glint: (d, o = 0.6) => (k.shade ? [path(d, { fill: '#ffffff', opacity: o })] : []),
    rod: (d, color, width) => [
      ...(k.w
        ? [path(d, { stroke: edge(color), width: width + k.w * 2, cap: 'round', join: 'round' })]
        : []),
      path(d, { stroke: color, width, cap: 'round', join: 'round' }),
    ],
  };
}
/* ---------- 手指：沿著一條線、兩邊粗細會變的形狀 ---------- */
const catmull = (p: readonly Pt[], n: number): Pt[] => {
  if (p.length < 3) {
    const [a, b] = [p[0]!, p[p.length - 1]!];
    return Array.from(
      { length: n + 1 },
      (_, i): Pt => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n],
    );
  }
  const out: Pt[] = [];
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]!;
  for (let s = 0; s < p.length - 1; s++) {
    const [a, b, c, d] = [at(s - 1), at(s), at(s + 1), at(s + 2)];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(at(p.length - 1));
  return out;
};
export interface FingerOptions {
  /** 指甲的顏色；不給＝看不到指甲 */
  nail?: string;
  /** 陰影在哪一側：1＝前進方向的右邊 */
  side?: 1 | -1;
  /** 關節的小線在第幾成的地方 */
  joints?: readonly number[];
  /** 兩頭都收圓（彎起來、只看得到一截的手指） */
  closed?: boolean;
}
/** pts：從指根到指尖；w0、w1：指根與指尖的寬 */
export function finger(
  p: Pen,
  pts: readonly Pt[],
  w0: number,
  w1: number,
  color: string,
  o: FingerOptions = {},
): Shape[] {
  const c = catmull(pts, 10);
  const last = c.length - 1;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const dirs: Pt[] = [];
  c.forEach(([x, y], i) => {
    const [a, b] = [c[Math.max(0, i - 1)]!, c[Math.min(last, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dirs.push([dx, dy]);
    const r = (w0 + (w1 - w0) * (i / last)) / 2;
    left.push([x + dy * r, y - dx * r]);
    right.push([x - dy * r, y + dx * r]);
  });
  const [tx, ty] = c[last]!;
  const [dx, dy] = dirs[last]!;
  const r = w1 / 2;
  const tip: Pt[] = Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.PI * (i + 1)) / 8;
    const [u, v] = [Math.cos(a) * r * 1.15, Math.sin(a) * r];
    return [tx + dx * u - dy * v, ty + dy * u + dx * v];
  });
  const [sx, sy] = c[0]!;
  const [ex, ey] = dirs[0]!;
  const cap: Pt[] = o.closed
    ? Array.from({ length: 5 }, (_, i) => {
        const a = Math.PI / 2 + (Math.PI * (i + 1)) / 6;
        const [u, v] = [Math.cos(a) * w0 * 0.42, Math.sin(a) * w0 * 0.5];
        return [sx + ex * u - ey * v, sy + ey * u + ex * v];
      })
    : [];
  const edge = [...left, ...tip, ...[...right].reverse(), ...cap];
  const d = smooth(edge, false);
  const out: Shape[] = [path(`${smooth(edge, true)}`, { fill: color })];
  if (p.k.shade) {
    const s = o.side ?? 1;
    const outer = s === 1 ? right : left;
    const inner = outer.map(([x, y], i): Pt => {
      const [cx, cy] = c[i]!;
      const t = 0.62 * Math.min(1, i / 5) * Math.min(1, (last - i) / 4 + 0.35);
      return [x + (cx - x) * t, y + (cy - y) * t];
    });
    out.push(path(smooth([...outer, ...inner.reverse()], true), { fill: flesh(p.k, color) }));
  }
  if (o.nail) {
    const nl = r * 1.25;
    const nw = r * 0.62;
    const [bx, by] = [tx - dx * r * 0.2, ty - dy * r * 0.2];
    const q = (u: number, v: number): Pt => [bx + dx * u - dy * v, by + dy * u + dx * v];
    out.push(
      path(
        smooth(
          [
            q(-nl * 0.5, 0),
            q(-nl * 0.3, nw * 0.85),
            q(nl * 0.5, nw),
            q(nl * 0.95, 0),
            q(nl * 0.5, -nw),
            q(-nl * 0.3, -nw * 0.85),
          ],
          true,
        ),
        {
          fill: o.nail,
          stroke: p.k.line || deep(color, 0.35),
          width: Math.max(0.6, p.k.w * 0.45),
        },
      ),
    );
  }
  for (const j of o.joints ?? []) {
    const i = Math.round(j * last);
    const [x, y] = c[i]!;
    const [ux, uy] = dirs[i]!;
    const h = (w0 + (w1 - w0) * j) * 0.2;
    out.push(
      p.stroke(
        `M${x + uy * h} ${y - ux * h}Q${x + ux * 2} ${y + uy * 2} ${x - uy * h} ${y + ux * h}`,
        color,
        0.5,
      ),
    );
  }
  if (p.k.w)
    out.push(
      path(o.closed ? smooth(edge, true) : d, {
        stroke: p.k.line || deep(color, 0.62),
        width: p.k.w,
        cap: 'round',
        join: 'round',
      }),
    );
  return out;
}
