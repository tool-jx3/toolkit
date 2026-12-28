/**
 * 頭髮：一縷一縷的髮束。每一縷是一條中線（頭的座標）加上寬度，做成扁扁的、尾端尖的形狀，描邊之後就像漫畫的頭髮。
 *
 * - 髮型（strands.ts）用參數產生一組髮束，每一縷的編號固定，所以自己改過的（EDITS）換長度、換捲度之後還在。
 * - 頭的座標：原點是頭的關節，+y 往上、+z 往前，標準頭高約 23 公分。
 */
import type { HeadModel } from './head';
import { Builder, type Geo } from './mesh';

export type V3 = [number, number, number];
export interface Lock {
  id: string;
  /** 中線：從髮根到髮尾，至少 3 點 */
  path: V3[];
  /** 最寬的地方（公分）與厚度 */
  width: number;
  thick: number;
  /** 尾端多尖：0＝圓、1＝很尖 */
  tip: number;
  /** 髮根佔最寬的幾成 */
  root: number;
  /** 最寬的地方在哪裡（0～1） */
  belly: number;
  /** 自己的顏色 */
  color?: string;
  /** 朝外的方向由頭的中心決定；綁起來的頭髮（馬尾）用自己的中心 */
  hub?: V3;
  /** 飄動 */
  sway?: number;
  /** 剪齊：尾端是平的，不收尖 */
  blunt?: boolean;
  /** 內層染：朝裡面那一面的顏色 */
  under?: string;
  /** 編起來的頭髮：一小節一小節接成同一條，一起晃。path＝整條的中線，a～b＝這一節在哪一段 */
  rope?: { name: string; path: V3[]; a: number; b: number };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mix3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** 平滑地走過每一點 */
export function along(path: readonly V3[], t: number): V3 {
  const n = path.length - 1;
  const s = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(s);
  const f = s - i;
  const [a, b, c, d] = [
    path[Math.max(0, i - 1)],
    path[i],
    path[i + 1],
    path[Math.min(n, i + 2)],
  ] as [V3, V3, V3, V3];
  return [0, 1, 2].map((k) => {
    const [p, q, r, u] = [a[k], b[k], c[k], d[k]] as [number, number, number, number];
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - u + f * (3 * (q - r) + u - p)));
  }) as V3;
}
/** 每一點之間一樣長 */
export function resample(path: readonly V3[], n: number): V3[] {
  const fine = Array.from({ length: 41 }, (_, i) => along(path, i / 40));
  const at = [0];
  for (let i = 1; i < fine.length; i++)
    at.push((at[i - 1] as number) + len(sub(fine[i] as V3, fine[i - 1] as V3)));
  const all = at.at(-1) as number;
  const out: V3[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const want = (all * i) / (n - 1);
    while (j < fine.length - 2 && (at[j + 1] as number) < want) j++;
    const span = (at[j + 1] as number) - (at[j] as number) || 1;
    out.push(
      mix3(fine[j] as V3, fine[j + 1] as V3, Math.min(1, (want - (at[j] as number)) / span)),
    );
  }
  return out;
}
export const pathLength = (p: readonly V3[]): number => {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += len(sub(p[i] as V3, p[i - 1] as V3));
  return s;
};

const SIDES = 8;
/** 哪一面：全部、朝外、朝裡 */
type Half = 'all' | 'outer' | 'inner';
/** 一縷的網格 */
export function lockGeo(
  l: Lock,
  center: V3,
  b: Builder,
  sway: number[],
  half: Half = 'all',
  down: (t: number, total: number) => number = (t) => t,
): void {
  const total = pathLength(l.path);
  if (total < 0.3) return;
  const N = Math.max(8, Math.min(26, Math.round(total / 1.5) + 5));
  const pts = resample(l.path, N + 1);
  const hub = l.hub ?? center;
  const start = b.count;
  /* 貼著頭的地方朝外＝離開頭的方向；垂下來的地方沿用前一節，才不會忽然轉一圈 */
  let out = unit(sub(pts[0] as V3, hub));
  const long = Math.min(1, (l.rope ? pathLength(l.rope.path) : total) / 45);
  const [k0, k1] =
    half === 'all' ? [0, SIDES] : half === 'outer' ? [0, SIDES / 2] : [SIDES / 2, SIDES];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = pts[i] as V3;
    const dir = unit(sub(pts[Math.min(N, i + 1)] as V3, pts[Math.max(0, i - 1)] as V3));
    const away = l.hub
      ? unit(sub(p, hub))
      : unit([p[0] - center[0], Math.max(-0.35, (p[1] - center[1]) / 14) * 6, p[2] - center[2]]);
    out = unit(mix3(out, away, 0.5));
    out = unit(add(out, dir, -dot(out, dir)));
    const side = unit(cross(dir, out));
    /* 寬度：髮根窄、中間寬、尾端收成尖的 */
    const g = t < l.belly ? lerp(l.root, 1, Math.sin(((t / l.belly) * Math.PI) / 2)) : 1;
    const e = t > l.belly ? (t - l.belly) / (1 - l.belly) : 0;
    const w =
      (l.width / 2) *
      g *
      (l.blunt
        ? i === N
          ? 0.86
          : 1
        : Math.max(0, 1 - e ** lerp(3.4, 1.55, l.tip)) ** lerp(0.5, 0.86, l.tip));
    /* 剪齊的：寬度留著，最後一圈壓扁，切口就是一條平的線 */
    const h =
      (l.thick / 2) * g * (l.blunt ? (i === N ? 0.04 : 1) : Math.max(0, 1 - e ** 2.2) ** 0.6);
    const along = l.rope ? lerp(l.rope.a, l.rope.b, t) : t;
    for (let k = k0; k <= k1; k++) {
      const a = (k / SIDES) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      /* 上面圓、下面平 */
      const u = Math.sign(c) * Math.abs(c) ** 0.9 * w;
      const v = (s > 0 ? s : s * 0.45) * h;
      const q = add(add(p, side, u), out, v);
      const nn = unit(
        add(
          [side[0] * c * 0.75, side[1] * c * 0.75, side[2] * c * 0.75],
          out,
          s * (s > 0 ? 1.15 : 0.9),
        ),
      );
      b.vertex(...q, ...nn, 0.5 + (c * 0.5 * l.width) / 8, down(t, total));
      sway.push((l.sway ?? 1) * along * along * long);
    }
  }
  const W = k1 - k0 + 1;
  for (let i = 0; i < N; i++)
    for (let k = 0; k < k1 - k0; k++) {
      const a = start + i * W + k;
      b.quad(a, a + W, a + W + 1, a + 1);
    }
}

export interface HairMesh {
  color: string | null;
  geo: Geo;
  sway: Float32Array;
  /** 每一縷用到哪些三角形：點選用 */
  ranges: { id: string; from: number; to: number }[];
}
/** 只染髮根時，貼圖最前面這一段是髮根的顏色 */
export const ROOT_PART = 0.25;
/** 髮根照長度染（公分），長的短的都染到一樣長；綁好垂下來的那一段離髮根很遠，不染 */
const rooted =
  (l: Lock, head: HeadModel, reach: number) =>
  (t: number, total: number): number => {
    const d = sub(l.path[0] as V3, [...head.center] as V3);
    const loose = l.rope || (l.hub && l.sway !== 0) || len(d) - head.reach(...d) > 1.5;
    if (loose) return lerp(ROOT_PART, 1, t);
    const at = t * total;
    if (at < reach) return (at / reach) * ROOT_PART;
    return lerp(ROOT_PART, 1, (at - reach) / (total - reach));
  };
/** 同一個顏色的髮束合成一塊。root＝只染髮根時染到多長（公分） */
export function hairMeshes(locks: readonly Lock[], head: HeadModel, root = 0): HairMesh[] {
  const groups = new Map<string, { l: Lock; half: Half }[]>();
  const join = (color: string, l: Lock, half: Half) => {
    const list = groups.get(color);
    if (list) list.push({ l, half });
    else groups.set(color, [{ l, half }]);
  };
  for (const l of locks) {
    const main = l.color ?? '';
    if (l.under && l.under !== main) {
      join(main, l, 'outer');
      join(l.under, l, 'inner');
    } else join(main, l, 'all');
  }
  const center = [...head.center] as V3;
  return [...groups].map(([color, list]) => {
    const b = new Builder();
    const sway: number[] = [];
    const ranges: HairMesh['ranges'] = [];
    for (const { l, half } of list) {
      const from = b.ix.length / 3;
      lockGeo(l, center, b, sway, half, root > 0 ? rooted(l, head, root) : undefined);
      ranges.push({ id: l.id, from, to: b.ix.length / 3 });
    }
    return { color: color || null, geo: b.done(), sway: Float32Array.from(sway), ranges };
  });
}

/* ---------- 自己改過的地方 ---------- */

/** 一縷改了什麼：每一點搬多少（照長度平均分 5 點）、剪到剩多少、寬度、顏色、拿掉 */
export interface LockEdit {
  move?: V3[];
  cut?: number;
  width?: number;
  color?: string;
  gone?: boolean;
  /** 剪齊 */
  blunt?: boolean;
}
export const KNOTS = 5;
export function applyEdit(l: Lock, e: LockEdit | undefined): Lock | null {
  if (!e) return l;
  if (e.gone) return null;
  let path = l.path;
  const cut = e.cut ?? 1;
  if (cut !== 1) {
    if (cut < 1)
      path = Array.from({ length: 9 }, (_, i) => along(resample(l.path, 13), (i / 8) * cut));
    else {
      const p = resample(l.path, 9);
      const end = p.at(-1) as V3;
      /* 變長的部分慢慢往下垂；照原本的方向直直加長，瀏海會在臉前面交叉 */
      let d = unit(sub(end, p.at(-2) as V3));
      const step = (pathLength(l.path) * (cut - 1)) / 4;
      path = [...p];
      let q = end;
      for (let i = 0; i < 4; i++) {
        d = unit(add(d, [0, -1, 0], 0.55));
        q = add(q, d, step);
        path.push(q);
      }
    }
  }
  if (e.move?.some((v) => v[0] || v[1] || v[2])) {
    const m = e.move;
    path = resample(path, 11).map((p, i) => add(p, along(m, i / 10)));
  }
  return {
    ...l,
    path,
    width: l.width * (e.width ?? 1),
    color: e.color ?? l.color,
    ...(e.blunt ? { blunt: true } : {}),
  };
}
/** 沿著一縷走到 t：在哪裡、朝外是哪一邊 */
export function lockSpot(l: Lock, center: V3, t: number): { p: V3; out: V3 } {
  const pts = resample(l.path, 25);
  const p = along(pts, t);
  const dir = unit(sub(along(pts, Math.min(1, t + 0.04)), along(pts, Math.max(0, t - 0.04))));
  /* 垂下來的地方往水平的外面，頭頂往上 */
  const o = unit(sub(p, l.hub ?? [center[0], Math.min(p[1], center[1] + 3), center[2]]));
  return { p, out: unit(add(o, dir, -dot(o, dir))) };
}
/** 沿著一縷走到 t 的地方，風吹起來晃多少（和 lockGeo 一樣） */
export function swayAt(l: Lock, t: number): number {
  const s = l.rope ? lerp(l.rope.a, l.rope.b, t) : t;
  return (l.sway ?? 1) * s * s * Math.min(1, pathLength(l.rope ? l.rope.path : l.path) / 45);
}
