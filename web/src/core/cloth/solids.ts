/**
 * 布會碰到的東西：一圈一圈的橫切面（身體的每一節）、凸的塊（家具）、地板。純計算。
 */
import type { BufferGeometry, Matrix4 } from 'three';
import { Matrix4 as M4, Vector3 } from 'three';

/** 橫切面的表：沿著一個軸，每一格是半寬、半深、中心 */
export interface Lathe {
  kind: 'lathe';
  /** 沿著哪個軸（1＝y、2＝z） */
  axis: 1 | 2;
  from: number;
  gap: number;
  count: number;
  /** 每一格 [半寬, 半深, 中心 x, 中心另一軸] */
  rows: Float32Array;
  /** 包住它的球（自己的座標） */
  centre: readonly [number, number, number];
  radius: number;
}
/** 凸的塊：一堆平面圍起來（世界座標，不會動） */
export interface Block {
  kind: 'block';
  /** nx, ny, nz, d（n·p ≤ d 是裡面） */
  planes: Float32Array;
  low: readonly [number, number, number];
  high: readonly [number, number, number];
  /** 還沒放好以前從哪裡過來（離原位的向量，公分） */
  from?: readonly [number, number, number];
}

/** 把一塊模型切成橫切面 */
export function latheOf(g: BufferGeometry, axis: 1 | 2 = 1, gap = 0.9): Lathe {
  const p = g.getAttribute('position');
  const ix = g.getIndex();
  const n = ix ? ix.count : p.count;
  const other = axis === 1 ? 2 : 1;
  const get = (i: number): [number, number, number] => [p.getX(i), p.getY(i), p.getZ(i)];
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < p.count; i++) {
    const v = get(i)[axis]!;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const count = Math.max(4, Math.ceil((hi - lo) / gap) + 1);
  const step = (hi - lo) / (count - 1);
  const box = Array.from({ length: count }, () => [Infinity, -Infinity, Infinity, -Infinity]);
  for (let t = 0; t < n; t += 3) {
    const tri = [0, 1, 2].map((k) => get(ix ? ix.getX(t + k) : t + k)) as [
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ];
    const a = Math.min(tri[0][axis]!, tri[1][axis]!, tri[2][axis]!);
    const b = Math.max(tri[0][axis]!, tri[1][axis]!, tri[2][axis]!);
    const from = Math.max(0, Math.floor((a - lo) / step));
    const to = Math.min(count - 1, Math.ceil((b - lo) / step));
    for (let k = from; k <= to; k++) {
      /* 兩端往裡面一點點切，才不會是空的 */
      const at = lo + step * k + (k === 0 ? step * 0.02 : k === count - 1 ? -step * 0.02 : 0);
      for (let e = 0; e < 3; e++) {
        const u = tri[e]!;
        const v = tri[(e + 1) % 3]!;
        const d = v[axis]! - u[axis]!;
        const s = d === 0 ? 0 : (at - u[axis]!) / d;
        if (d === 0 ? Math.abs(at - u[axis]!) > 1e-6 : s < 0 || s > 1) continue;
        const x = u[0] + (v[0] - u[0]) * s;
        const z = u[other]! + (v[other]! - u[other]!) * s;
        const r = box[k]!;
        r[0] = Math.min(r[0]!, x);
        r[1] = Math.max(r[1]!, x);
        r[2] = Math.min(r[2]!, z);
        r[3] = Math.max(r[3]!, z);
      }
    }
  }
  const rows = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    let r = box[k]!;
    if (r[0] === Infinity) r = box[k ? k - 1 : 1]!;
    if (r[0] === Infinity) r = [-0.1, 0.1, -0.1, 0.1];
    rows[k * 4] = Math.max(0.12, (r[1]! - r[0]!) / 2);
    rows[k * 4 + 1] = Math.max(0.12, (r[3]! - r[2]!) / 2);
    rows[k * 4 + 2] = (r[1]! + r[0]!) / 2;
    rows[k * 4 + 3] = (r[3]! + r[2]!) / 2;
  }
  g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new Vector3());
  let radius = 0;
  for (let i = 0; i < p.count; i++)
    radius = Math.max(radius, Math.hypot(p.getX(i) - c.x, p.getY(i) - c.y, p.getZ(i) - c.z));
  return { kind: 'lathe', axis, from: lo, gap: step, count, rows, centre: [c.x, c.y, c.z], radius };
}

/** 模型的每一面 → 凸的塊（不是凸的模型會被當成包住它的凸塊） */
export function blockOf(g: BufferGeometry, m: Matrix4 = new M4()): Block {
  const p = g.getAttribute('position');
  const ix = g.getIndex();
  const n = ix ? ix.count : p.count;
  const pts: Vector3[] = [];
  for (let i = 0; i < p.count; i++)
    pts.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(m));
  const planes: number[] = [];
  const normal = new Vector3();
  for (let t = 0; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pts[ix ? ix.getX(t + k) : t + k]!) as [
      Vector3,
      Vector3,
      Vector3,
    ];
    normal.copy(b).sub(a).cross(c.clone().sub(a));
    if (normal.length() < 1e-5) continue;
    normal.normalize();
    let same = false;
    for (let k = 0; k < planes.length && !same; k += 4)
      same = normal.x * planes[k]! + normal.y * planes[k + 1]! + normal.z * planes[k + 2]! > 0.985;
    if (same) continue;
    /* 往外推到包住全部的點 */
    let d = -Infinity;
    for (const v of pts) d = Math.max(d, normal.dot(v));
    planes.push(normal.x, normal.y, normal.z, d);
  }
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const v of pts)
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k]!, v.getComponent(k));
      high[k] = Math.max(high[k]!, v.getComponent(k));
    }
  return { kind: 'block', planes: new Float32Array(planes), low, high };
}

/** 點到橫切面表的距離（大約，裡面是負的）與往外的方向；座標是它自己的。out：[距離, nx, ny, nz] */
export function latheDistance(
  s: Lathe,
  x: number,
  y: number,
  z: number,
  out: Float64Array | number[],
): boolean {
  const along = s.axis === 1 ? y : z;
  const c = s.axis === 1 ? z : y;
  const f = (along - s.from) / s.gap;
  if (f < 0 || f > s.count - 1) return false;
  const k = Math.min(s.count - 2, f | 0);
  const t = f - k;
  const r = s.rows;
  const a = k * 4;
  const w = r[a]! + (r[a + 4]! - r[a]!) * t;
  const h = r[a + 1]! + (r[a + 5]! - r[a + 1]!) * t;
  const bx = x - (r[a + 2]! + (r[a + 6]! - r[a + 2]!) * t);
  const cz = c - (r[a + 3]! + (r[a + 7]! - r[a + 3]!) * t);
  const iw = 1 / (w * w);
  const ih = 1 / (h * h);
  const rho = Math.max(1e-3, Math.sqrt(bx * bx * iw + cz * cz * ih));
  const gx = bx * iw;
  const gz = cz * ih;
  const ga =
    -(
      gx * (r[a + 6]! - r[a + 2]!) +
      gz * (r[a + 7]! - r[a + 3]!) +
      (bx * gx * (r[a + 4]! - r[a]!)) / w +
      (cz * gz * (r[a + 5]! - r[a + 1]!)) / h
    ) / s.gap;
  /* 離得遠時只看橫的距離：斜率在遠處不準 */
  const near = Math.min(1, Math.max(0, 2.2 - rho));
  const len = Math.sqrt(gx * gx + gz * gz + ga * ga * near) || 1e-6;
  out[0] = ((rho - 1) * rho) / len;
  out[1] = gx / len;
  if (s.axis === 1) {
    out[2] = ga / len;
    out[3] = gz / len;
  } else {
    out[2] = gz / len;
    out[3] = ga / len;
  }
  return true;
}
