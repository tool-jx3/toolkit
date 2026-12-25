/**
 * 頭在哪裡：頭髮模型多半沒有附頭，所以在頭髮裡面找一個放得下的最大的球（上面、後面、左右都被頭髮包住），
 * 再照四周的頭髮調成橢圓球；臉朝哪邊，看水平方向哪一邊最空。
 */
import { cast, nearest, type Tree } from './bvh';
import type { Surface } from './surface';

export type V3 = [number, number, number];
export interface Skull {
  center: V3;
  /** 左右、上下、前後的半徑 */
  radii: V3;
  /** 平均半徑，當作整個計算的尺 */
  r: number;
  /** 臉的方向（水平、單位長） */
  front: V3;
  /** 真的有頭的模型 */
  given: boolean;
}

export const FRONTS = ['auto', 'z', '-z', 'x', '-x'] as const;
export type Front = (typeof FRONTS)[number];
const AXES: Record<Exclude<Front, 'auto'>, V3> = {
  z: [0, 0, 1],
  '-z': [0, 0, -1],
  x: [1, 0, 0],
  '-x': [-1, 0, 0],
};

/** 平均分布在球面上的方向 */
export const ball = (n: number): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) * 2) / n;
    const s = Math.sqrt(1 - y * y);
    const a = i * 2.399963229728653;
    return [Math.cos(a) * s, y, Math.sin(a) * s];
  });

const median = (l: number[], q = 0.5): number =>
  l.length
    ? l.sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))]!
    : Number.NaN;

/** 在橢圓球的哪裡：1＝剛好在表面，小於 1 在裡面 */
export const skullAt = (k: Skull, x: number, y: number, z: number): number =>
  Math.hypot(
    (x - k.center[0]) / k.radii[0],
    (y - k.center[1]) / k.radii[1],
    (z - k.center[2]) / k.radii[2],
  );

function facing(tree: Tree, c: V3, r: number, size: number): V3 {
  let best: V3 = [0, 0, 1];
  let most = -1;
  for (const [key, axis] of Object.entries(AXES)) {
    let open = 0;
    let all = 0;
    for (let i = -4; i <= 4; i++)
      for (const e of [-0.75, -0.5, -0.25, 0]) {
        const a = (i / 4) * 0.7;
        const [cs, sn] = [Math.cos(a), Math.sin(a)];
        const d: V3 = [axis[0] * cs - axis[2] * sn, e, axis[0] * sn + axis[2] * cs];
        const l = Math.hypot(...d);
        const h = cast(tree, ...c, d[0] / l, d[1] / l, d[2] / l, size * 2, r * 1.12);
        const w = 1 - Math.abs(i) / 6;
        all += w;
        open += w * (h ? Math.min(1, Math.max(0, h.t / r - 1.3)) : 1);
      }
    /* 差不多時選 +z：glTF 規定臉朝 +z */
    const s = open / all + (key === 'z' ? 0.08 : 0);
    if (s > most) {
      most = s;
      best = axis;
    }
  }
  return best;
}

export function findSkull(s: Surface, tree: Tree, front: Front = 'auto'): Skull {
  const size = Math.max(s.max[0] - s.min[0], s.max[1] - s.min[1], s.max[2] - s.min[2]);
  const dirs = ball(64).filter((d) => d[1] > -0.15);
  let best = -1;
  let c: V3 = [
    (s.min[0] + s.max[0]) / 2,
    s.max[1] - (s.max[0] - s.min[0]) / 2,
    (s.min[2] + s.max[2]) / 2,
  ];
  let r = (s.max[0] - s.min[0]) * 0.36;
  const score = (p: V3): [number, number] => {
    const n = nearest(tree, ...p, size);
    if (!n || n.d < size * 0.04) return [0, 0];
    if (n.d * 1.25 <= best) return [0, n.d];
    let hit = 0;
    for (const d of dirs) {
      const h = cast(tree, ...p, ...d, size);
      if (h && h.t < n.d * 2.6) hit++;
    }
    const f = hit / dirs.length;
    /* 正上方的頭髮要貼近：身體旁邊的長髮中間也很空，但那裡不是頭 */
    const up = cast(tree, ...p, 0, 1, 0, size)?.t ?? size;
    if (up > n.d * 1.7 || s.max[1] - p[1] > size * 0.72) return [0, n.d];
    return [n.d * Math.min(1, Math.max(0, (f - 0.35) / 0.4)) * (0.75 + 0.5 * f), n.d];
  };
  const N = 13;
  const step: V3 = [0, 1, 2].map((k) => (s.max[k]! - s.min[k]!) / (N + 1)) as V3;
  for (let i = 1; i <= N; i++)
    for (let j = 3; j <= N; j++)
      for (let k = 1; k <= N; k++) {
        const p: V3 = [s.min[0] + step[0] * i, s.min[1] + step[1] * j, s.min[2] + step[2] * k];
        const [v, d] = score(p);
        if (v > best) {
          best = v;
          c = p;
          r = d;
        }
      }
  let h = Math.max(...step) * 0.5;
  for (let round = 0; round < 6; round++, h *= 0.55)
    for (const d of ball(20)) {
      const p: V3 = [c[0] + d[0] * h, c[1] + d[1] * h, c[2] + d[2] * h];
      const [v, near] = score(p);
      if (v > best) {
        best = v;
        c = p;
        r = near;
      }
    }
  /* 三個方向的半徑：這個方向附近的頭髮離中心多遠 */
  const side = (axis: V3, both: boolean): number => {
    const l: number[] = [];
    for (const d of ball(400)) {
      const a = d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2];
      if ((both ? Math.abs(a) : a) < 0.86 || (both && d[1] < -0.1)) continue;
      const x = cast(tree, ...c, ...d, r * 2);
      if (x) l.push(x.t);
    }
    const m = median(l, 0.12);
    return Math.min(r * 1.25, Math.max(r, Number.isFinite(m) ? m : r * 1.04));
  };
  const face = front === 'auto' ? facing(tree, c, r, size) : AXES[front];
  const up = side([0, 1, 0], false);
  const back = side([-face[0], 0, -face[2]], false);
  const wide = side([face[2], 0, -face[0]], true);
  const alongX = Math.abs(face[0]) > 0.5;
  const radii: V3 = [alongX ? back : wide, up, alongX ? wide : back];
  return { center: c, radii, r: (wide + up + back) / 3, front: [...face], given: false };
}

/** 有頭的模型時：脖子以上的部分量出橢圓球 */
export function skullOf(pos: Float32Array, front: V3): Skull {
  const min: V3 = [Infinity, Infinity, Infinity];
  const max: V3 = [-Infinity, -Infinity, -Infinity];
  let top = -Infinity;
  let low = Infinity;
  for (let i = 1; i < pos.length; i += 3) {
    top = Math.max(top, pos[i]!);
    low = Math.min(low, pos[i]!);
  }
  /* 由上往下找最寬的地方：第一個變寬又變窄的就是頭 */
  const rows = 64;
  const lo = new Float32Array(rows).fill(Infinity);
  const hi = new Float32Array(rows).fill(-Infinity);
  for (let i = 0; i < pos.length; i += 3) {
    const k = Math.min(rows - 1, Math.floor(((top - pos[i + 1]!) / (top - low || 1)) * rows));
    const x = Math.abs(front[0]) > 0.5 ? pos[i + 2]! : pos[i]!;
    lo[k] = Math.min(lo[k]!, x);
    hi[k] = Math.max(hi[k]!, x);
  }
  let wide = 0;
  let at = 0;
  for (let k = 0; k < rows; k++) {
    const w = hi[k]! - lo[k]!;
    if (!(w > 0)) continue;
    if (w > wide) {
      wide = w;
      at = k;
    } else if (w < wide * 0.72 && k > at + 1) break;
  }
  const h = ((top - low) / rows) * (at + 0.5);
  const r = Math.min(wide / 2, h * 1.15);
  const floor = top - Math.max(h, r) * 1.15;
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i + 1]! < floor) continue;
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k]!, pos[i + k]!);
      max[k] = Math.max(max[k]!, pos[i + k]!);
    }
  }
  const radii: V3 = [(max[0] - min[0]) / 2, 0, (max[2] - min[2]) / 2];
  radii[1] = Math.max(radii[0], radii[2]) * 0.98;
  return {
    center: [(min[0] + max[0]) / 2, top - radii[1], (min[2] + max[2]) / 2],
    radii,
    r: (radii[0] + radii[1] + radii[2]) / 3,
    front,
    given: true,
  };
}
export const frontAxis = (f: Front): V3 => (f === 'auto' ? [0, 0, 1] : [...AXES[f]]);
