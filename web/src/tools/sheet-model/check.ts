/** 設定圖自己有沒有互相矛盾（規格 3.2）。純計算。 */
import { GRID, gapOf, heightAt, type Mask, wrap360 } from './space';

export interface Pose2 {
  id: string;
  yaw: number;
  mask: Mask;
}
/** 每一列最左、最右離中線多遠（沒有東西＝0） */
export function reach(m: Mask): { left: Float32Array; right: Float32Array } {
  const mid = (m.w - 1) / 2;
  const left = new Float32Array(m.h);
  const right = new Float32Array(m.h);
  for (let y = 0; y < m.h; y++) {
    const row = y * m.w;
    for (let x = 0; x < m.w; x++)
      if (m.data[row + x]) {
        left[y] = Math.max(0, mid - x) / GRID;
        break;
      }
    for (let x = m.w - 1; x >= 0; x--)
      if (m.data[row + x]) {
        right[y] = Math.max(0, x - mid) / GRID;
        break;
      }
  }
  return { left, right };
}
export const mirrored = (m: Mask): Mask => {
  const data = new Uint8Array(m.data.length);
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) data[y * m.w + x] = m.data[y * m.w + m.w - 1 - x]!;
  return { ...m, data };
};
/** 重疊率：b 往右移 dx 格、往下移 dy 格；兩個都是空的時 0 */
export function overlap(a: Mask, b: Mask, dx = 0, dy = 0): number {
  let both = 0;
  let any = 0;
  for (let y = 0; y < a.h; y++) {
    const v = y - dy;
    const inside = v >= 0 && v < b.h;
    for (let x = 0; x < a.w; x++) {
      const p = a.data[y * a.w + x]!;
      const u = x - dx;
      const q = inside && u >= 0 && u < b.w ? b.data[v * b.w + u]! : 0;
      both += p & q;
      any += p | q;
    }
  }
  return any ? both / any : 0;
}

/** 正面、背面：角色的左半邊比右半邊寬多少（百分比） */
export function lopsided(v: Pose2): number | null {
  if (gapOf(v.yaw, 0) > 5 && gapOf(v.yaw, 180) > 5) return null;
  const { left, right } = reach(v.mask);
  const sum = (a: Float32Array) => a.reduce((s, n) => s + n, 0);
  /* 正面看過去，角色的左邊在畫面右邊 */
  const [mine, other] = gapOf(v.yaw, 0) <= 5 ? [sum(right), sum(left)] : [sum(left), sum(right)];
  return other > 0 ? (mine / other - 1) * 100 : null;
}

export interface Pair {
  a: string;
  b: string;
  /** 對齊之後的重疊率 */
  match: number;
  /** b 要往右移多少才最像（身高的百分比） */
  shift: number;
  /** 沒有任何模型能同時符合兩張：平均最多到多少 */
  ceiling: number;
  /** 差最多的地方：離地多高（身高的比例）、b 比 a 寬多少 */
  spot: { low: number; high: number; wider: number } | null;
}
/** 對面的兩張應該互為鏡像 */
export function opposites(list: readonly Pose2[]): Pair[] {
  const out: Pair[] = [];
  list.forEach((a, i) => {
    for (const b of list.slice(i + 1)) {
      if (gapOf(wrap360(a.yaw + 180), b.yaw) > 1) continue;
      const m = mirrored(b.mask);
      let best = { match: -1, dx: 0 };
      for (let dx = -14; dx <= 14; dx++) {
        const match = overlap(a.mask, m, dx);
        if (
          match > best.match + 1e-6 ||
          (match > best.match - 1e-6 && Math.abs(dx) < Math.abs(best.dx))
        )
          best = { match, dx };
      }
      out.push({
        a: a.id,
        b: b.id,
        match: best.match,
        shift: (best.dx / GRID) * 100,
        ceiling: (1 + best.match) / 2,
        spot: widest(a.mask, m),
      });
    }
  });
  return out;
}
/** 每 5% 身高一段，找寬度差最多的那一段 */
function widest(a: Mask, b: Mask): Pair['spot'] {
  const p = reach(a);
  const q = reach(b);
  const step = Math.round(GRID / 20);
  let best: Pair['spot'] = null;
  for (let y = 0; y + step <= a.h; y += step) {
    let d = 0;
    for (let i = y; i < y + step; i++) d += q.left[i]! + q.right[i]! - p.left[i]! - p.right[i]!;
    d /= step;
    if (Math.abs(d) > Math.abs(best?.wider ?? 0.008))
      best = { low: heightAt(y + step - 0.5), high: heightAt(y - 0.5), wider: d };
  }
  return best;
}
