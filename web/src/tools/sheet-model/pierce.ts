/**
 * 找穿模（規格 3.6）。站好的時候被外面那一層蓋住的點，擺了姿勢之後跑到那一層外面＝穿出來了。純計算。
 */
export interface Skin {
  /** 每個點的位置與朝外的方向（身高＝1） */
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
  /** 每個三角形、每個點是哪一件 */
  facePart: Uint16Array;
  pointPart: Uint16Array;
}
/** 找多遠：外面一層離得比這個遠就不算蓋住 */
const OUT = 0.035;
const DEEP = 0.03;
const CELL = 0.03;

class Hash {
  private readonly cells = new Map<number, number[]>();
  constructor(private readonly s: Skin) {
    const { position: p, index } = s;
    for (let t = 0; t < index.length / 3; t++) {
      const lo = [9, 9, 9];
      const hi = [-9, -9, -9];
      for (let c = 0; c < 3; c++)
        for (let a = 0; a < 3; a++) {
          const v = p[index[t * 3 + c]! * 3 + a]!;
          lo[a] = Math.min(lo[a]!, v);
          hi[a] = Math.max(hi[a]!, v);
        }
      this.each(lo, hi, (k) => {
        const l = this.cells.get(k);
        if (l) l.push(t);
        else this.cells.set(k, [t]);
      });
    }
  }
  private each(lo: readonly number[], hi: readonly number[], fn: (k: number) => void): void {
    const f = (v: number) => Math.floor(v / CELL) + 512;
    for (let x = f(lo[0]!); x <= f(hi[0]!); x++)
      for (let y = f(lo[1]!); y <= f(hi[1]!); y++)
        for (let z = f(lo[2]!); z <= f(hi[2]!); z++) fn((x * 1024 + y) * 1024 + z);
  }
  /** 從 o 往 d 走 far 以內，最近碰到哪一件（only 給了就只看那一件）；沒有是 −1 */
  hit(o: readonly number[], d: readonly number[], far: number, not: number, only = -1): number {
    const e = [0, 1, 2].map((a) => o[a]! + d[a]! * far);
    const lo = [0, 1, 2].map((a) => Math.min(o[a]!, e[a]!));
    const hi = [0, 1, 2].map((a) => Math.max(o[a]!, e[a]!));
    let best = far;
    let part = -1;
    const { index, facePart, position: p } = this.s;
    this.each(lo, hi, (k) => {
      for (const t of this.cells.get(k) ?? []) {
        const w = facePart[t]!;
        if (w === not || (only >= 0 && w !== only)) continue;
        const r = ray(o, d, p, index[t * 3]! * 3, index[t * 3 + 1]! * 3, index[t * 3 + 2]! * 3);
        if (r > 1e-5 && r < best) {
          best = r;
          part = w;
        }
      }
    });
    return part;
  }
}
/** 射線打三角形：多遠；沒打到是 −1 */
function ray(
  o: readonly number[],
  d: readonly number[],
  p: Float32Array,
  a: number,
  b: number,
  c: number,
): number {
  const [ax, ay, az] = [p[a]!, p[a + 1]!, p[a + 2]!];
  const [ux, uy, uz] = [p[b]! - ax, p[b + 1]! - ay, p[b + 2]! - az];
  const [vx, vy, vz] = [p[c]! - ax, p[c + 1]! - ay, p[c + 2]! - az];
  const [dx, dy, dz] = [d[0]!, d[1]!, d[2]!];
  const [px, py, pz] = [dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx];
  const det = ux * px + uy * py + uz * pz;
  if (Math.abs(det) < 1e-12) return -1;
  const [tx, ty, tz] = [o[0]! - ax, o[1]! - ay, o[2]! - az];
  const u = (tx * px + ty * py + tz * pz) / det;
  if (u < 0 || u > 1) return -1;
  const [qx, qy, qz] = [ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux];
  const v = (dx * qx + dy * qy + dz * qz) / det;
  if (v < 0 || u + v > 1) return -1;
  return (vx * qx + vy * qy + vz * qz) / det;
}
const at = (s: Skin, i: number): number[] => [
  s.position[i * 3]!,
  s.position[i * 3 + 1]!,
  s.position[i * 3 + 2]!,
];
const out = (s: Skin, i: number, k = 1): number[] => [
  s.normal[i * 3]! * k,
  s.normal[i * 3 + 1]! * k,
  s.normal[i * 3 + 2]! * k,
];

export interface Cover {
  /** 站好時被蓋住的點，與蓋住它的那一件 */
  point: number[];
  by: number[];
}
/** 站好的時候，哪些點被別件蓋著（最多看 most 個點，平均地抽） */
export function covered(s: Skin, most = 14000): Cover {
  const h = new Hash(s);
  const n = s.position.length / 3;
  const step = Math.max(1, n / most);
  const c: Cover = { point: [], by: [] };
  for (let k = 0; k < n; k += step) {
    const i = Math.floor(k);
    const by = h.hit(at(s, i), out(s, i), OUT, s.pointPart[i]!);
    if (by < 0) continue;
    c.point.push(i);
    c.by.push(by);
  }
  return c;
}
export interface Pierce {
  /** 穿出來的點（在 Skin 裡的編號） */
  points: number[];
  /** 裡面那一件、外面那一件、幾個點 */
  pairs: { inner: number; outer: number; count: number }[];
}
/** 擺了姿勢（s 是新的位置）之後，跑到外面的點 */
export function pierced(s: Skin, c: Cover): Pierce {
  const h = new Hash(s);
  const pairs = new Map<string, Pierce['pairs'][number] & { points: number[] }>();
  c.point.forEach((i, k) => {
    const by = c.by[k]!;
    const own = s.pointPart[i]!;
    const o = at(s, i);
    /* 外面還是它：蓋得好好的。外面沒有、裡面緊貼著有：穿出來了 */
    if (h.hit(o, out(s, i), OUT * 1.6, own) >= 0) return;
    if (h.hit(o, out(s, i, -1), DEEP, own, by) < 0) return;
    const key = `${own},${by}`;
    const p = pairs.get(key);
    if (p) {
      p.count++;
      p.points.push(i);
    } else pairs.set(key, { inner: own, outer: by, count: 1, points: [i] });
  });
  /* 只有一兩個點的多半是剛好擦邊，不算 */
  const list = [...pairs.values()].filter((p) => p.count > 2).sort((a, b) => b.count - a.count);
  return {
    points: list.flatMap((p) => p.points),
    pairs: list.map(({ inner, outer, count }) => ({ inner, outer, count })),
  };
}
