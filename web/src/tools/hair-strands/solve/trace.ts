/** 沿著髮流在表面上走一條線，一面一面走過去。 */
import type { Flow } from './flow';
import type { Surface } from './surface';

export interface Walk {
  /** 走過的點 */
  pts: number[];
  /** 走過的面（和 pts 每一段對應） */
  faces: number[];
  /** 停下來的原因：到邊、折返、太長、走不動 */
  end: 'edge' | 'fold' | 'far' | 'stuck';
}

const SHARP = -0.25;

/**
 * 從 (x, y, z)（在 f 面上）往 sign 的方向走，最多 far 長。
 * h 是目前的方向：髮流只有「哪條線」沒有「哪一頭」，所以每一步都選和目前方向比較像的那一頭。
 */
export function walk(
  s: Surface,
  flow: Flow,
  f: number,
  x: number,
  y: number,
  z: number,
  sign: 1 | -1,
  far: number,
): Walk {
  const { pos, tri, fnormal, adj } = s;
  const { dir } = flow;
  const pts: number[] = [];
  const faces: number[] = [];
  let [hx, hy, hz] = [0, 0, 0];
  /* 起點的方向：三個點平均 */
  for (let k = 0; k < 3; k++) {
    const v = tri[f * 3 + k]! * 3;
    const same = hx * dir[v]! + hy * dir[v + 1]! + hz * dir[v + 2]! < 0 ? -1 : 1;
    hx += dir[v]! * same;
    hy += dir[v + 1]! * same;
    hz += dir[v + 2]! * same;
  }
  /* 以「離開髮根」為正 */
  const v0 = tri[f * 3]! * 3;
  if ((hx * dir[v0]! + hy * dir[v0 + 1]! + hz * dir[v0 + 2]!) * sign < 0) {
    hx = -hx;
    hy = -hy;
    hz = -hz;
  }
  let from = -1;
  let gone = 0;
  let slow = 0;
  const tiny = far * 1e-6;
  for (let step = 0; step < 1500; step++) {
    const o = f * 3;
    const nx = fnormal[o]!;
    const ny = fnormal[o + 1]!;
    const nz = fnormal[o + 2]!;
    const A = tri[o]! * 3;
    const B = tri[o + 1]! * 3;
    const C = tri[o + 2]! * 3;
    /* 這一點在三角形裡的比例 */
    const w = [0, 0, 0];
    let total = 0;
    const ids = [A, B, C];
    for (let k = 0; k < 3; k++) {
      const p = ids[(k + 1) % 3]!;
      const q = ids[(k + 2) % 3]!;
      const ex = pos[q]! - pos[p]!;
      const ey = pos[q + 1]! - pos[p + 1]!;
      const ez = pos[q + 2]! - pos[p + 2]!;
      const rx = x - pos[p]!;
      const ry = y - pos[p + 1]!;
      const rz = z - pos[p + 2]!;
      const a = (ey * rz - ez * ry) * nx + (ez * rx - ex * rz) * ny + (ex * ry - ey * rx) * nz;
      w[k] = a > 0 ? a : 0;
      total += w[k]!;
    }
    let dx = hx * 0.12;
    let dy = hy * 0.12;
    let dz = hz * 0.12;
    if (total > 0)
      for (let k = 0; k < 3; k++) {
        const v = ids[k]!;
        const c = dir[v]! * hx + dir[v + 1]! * hy + dir[v + 2]! * hz;
        const g = (w[k]! / total) * (c < 0 ? -1 : 1);
        dx += dir[v]! * g;
        dy += dir[v + 1]! * g;
        dz += dir[v + 2]! * g;
      }
    const d = dx * nx + dy * ny + dz * nz;
    dx -= d * nx;
    dy -= d * ny;
    dz -= d * nz;
    let l = Math.hypot(dx, dy, dz);
    if (l < 1e-6) return { pts, faces, end: 'stuck' };
    dx /= l;
    dy /= l;
    dz /= l;
    /* 從哪一條邊出去 */
    let t = Infinity;
    let out = -1;
    for (let k = 0; k < 3; k++) {
      const p = ids[k]!;
      const q = ids[(k + 1) % 3]!;
      const ex = pos[q]! - pos[p]!;
      const ey = pos[q + 1]! - pos[p + 1]!;
      const ez = pos[q + 2]! - pos[p + 2]!;
      /* 往三角形裡面的方向 */
      const mx = ny * ez - nz * ey;
      const my = nz * ex - nx * ez;
      const mz = nx * ey - ny * ex;
      const ml = Math.hypot(mx, my, mz) || 1;
      let v = (dx * mx + dy * my + dz * mz) / ml;
      const gap = ((x - pos[p]!) * mx + (y - pos[p + 1]!) * my + (z - pos[p + 2]!) * mz) / ml;
      if (k === from && v < 0.02) {
        /* 才剛進來就要從同一條邊出去：沿著邊走 */
        const el = Math.hypot(ex, ey, ez) || 1;
        const along = (dx * ex + dy * ey + dz * ez) / el < 0 ? -1 : 1;
        dx = (ex / el) * along + (mx / ml) * 0.06;
        dy = (ey / el) * along + (my / ml) * 0.06;
        dz = (ez / el) * along + (mz / ml) * 0.06;
        l = Math.hypot(dx, dy, dz);
        dx /= l;
        dy /= l;
        dz /= l;
        v = 0.06;
        k = -1;
        from = -2;
        t = Infinity;
        out = -1;
        continue;
      }
      if (k === from || v >= -1e-9) continue;
      const m = Math.max(0, -gap / v);
      if (m < t) {
        t = m;
        out = k;
      }
    }
    if (out < 0) return { pts, faces, end: 'stuck' };
    x += dx * t;
    y += dy * t;
    z += dz * t;
    gone += t;
    slow = t < tiny ? slow + 1 : 0;
    if (slow > 6) return { pts, faces, end: 'stuck' };
    pts.push(x, y, z);
    faces.push(f);
    if (gone > far) return { pts, faces, end: 'far' };
    const e = adj[o + out]!;
    if (e < 0) return { pts, faces, end: 'edge' };
    const g = (e / 3) | 0;
    const go = g * 3;
    const c = nx * fnormal[go]! + ny * fnormal[go + 1]! + nz * fnormal[go + 2]!;
    if (c < SHARP) return { pts, faces, end: 'fold' };
    /* 方向轉到下一面 */
    const h = dx * fnormal[go]! + dy * fnormal[go + 1]! + dz * fnormal[go + 2]!;
    hx = dx - fnormal[go]! * h;
    hy = dy - fnormal[go + 1]! * h;
    hz = dz - fnormal[go + 2]! * h;
    l = Math.hypot(hx, hy, hz) || 1;
    hx /= l;
    hy /= l;
    hz /= l;
    f = g;
    from = e % 3;
  }
  return { pts, faces, end: 'stuck' };
}
