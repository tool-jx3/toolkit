/** 設定圖和模型的外形差多少、怎麼對齊（規格 3.4）。純計算。 */
import { distanceField } from '@/core/image/effects';
import { GRID, heightAt, type Mask } from './space';

/** 邊緣：自己是角色、四周有一格不是 */
export function edgeOf(m: Mask): Uint8Array {
  const out = new Uint8Array(m.data.length);
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) {
      const i = y * m.w + x;
      if (!m.data[i]) continue;
      if (
        x === 0 ||
        y === 0 ||
        x === m.w - 1 ||
        y === m.h - 1 ||
        !m.data[i - 1] ||
        !m.data[i + 1] ||
        !m.data[i - m.w] ||
        !m.data[i + m.w]
      )
        out[i] = 1;
    }
  return out;
}
export interface Score {
  /** 重疊率 0～1 */
  overlap: number;
  /** 模型的外框平均離設定圖的外框多遠、最差的 5% 多遠（身高的百分比） */
  mean: number;
  worst: number;
  /** 差最多的地方：座標（身高的比例）與模型是多出來還是少了 */
  spot: { x: number; y: number; more: boolean } | null;
}
export function scoreOf(sheet: Mask, model: Mask): Score {
  let both = 0;
  let any = 0;
  for (let i = 0; i < sheet.data.length; i++) {
    both += sheet.data[i]! & model.data[i]!;
    any += sheet.data[i]! | model.data[i]!;
  }
  if (!any || !both) return { overlap: 0, mean: 0, worst: 0, spot: null };
  const field = distanceField(edgeOf(sheet), sheet.w, sheet.h);
  const edge = edgeOf(model);
  const far: { d: number; i: number }[] = [];
  edge.forEach((e, i) => {
    if (e) far.push({ d: field[i]!, i });
  });
  far.sort((p, q) => p.d - q.d);
  const top = far.at(-1)!;
  const pct = (d: number) => (d / GRID) * 100;
  return {
    overlap: both / any,
    mean: pct(far.reduce((s, f) => s + f.d, 0) / far.length),
    worst: pct(far[Math.floor((far.length - 1) * 0.95)]!.d),
    spot:
      top.d < 2
        ? null
        : {
            x: ((top.i % sheet.w) - (sheet.w - 1) / 2) / GRID,
            y: heightAt(Math.floor(top.i / sheet.w)),
            more: !sheet.data[top.i],
          },
  };
}

/** 模型的外形放大 k 倍（以腳底中線為準）、往右 dx、往上 dy（身高的比例）之後，和設定圖的重疊率 */
export function overlapAt(sheet: Mask, model: Mask, k: number, dx: number, dy: number): number {
  const { w, h } = sheet;
  const mid = (w - 1) / 2;
  /* 隔一格取樣就夠準 */
  let both = 0;
  let any = 0;
  const cols = new Int32Array(w);
  for (let x = 0; x < w; x++) {
    const u = Math.round((((x - mid) / GRID - dx) / k) * GRID + mid);
    cols[x] = u >= 0 && u < w ? u : -1;
  }
  for (let y = 0; y < h; y += 2) {
    const t = (heightAt(y) - dy) / k;
    const v = Math.round((heightAt(0) - t) * GRID);
    const ok = v >= 0 && v < h;
    for (let x = y % 4 ? 1 : 0; x < w; x += 2) {
      const p = sheet.data[y * w + x]!;
      const u = cols[x]!;
      const q = ok && u >= 0 ? model.data[v * w + u]! : 0;
      both += p & q;
      any += p | q;
    }
  }
  return any ? both / any : 0;
}
const middle = (m: Mask): number => {
  let s = 0;
  let n = 0;
  for (let i = 0; i < m.data.length; i++)
    if (m.data[i]) {
      s += i % m.w;
      n++;
    }
  return n ? (s / n - (m.w - 1) / 2) / GRID : 0;
};
/** 左右移多少最像 */
export function bestShift(
  sheet: Mask,
  model: Mask,
  k: number,
  dy: number,
  from: number,
): { dx: number; score: number } {
  let dx = from;
  let score = overlapAt(sheet, model, k, dx, dy);
  for (const step of [0.04, 0.02, 0.01, 0.005])
    for (let moved = true; moved; ) {
      moved = false;
      for (const d of [-step, step]) {
        const s = overlapAt(sheet, model, k, dx + d, dy);
        if (s > score + 1e-5) {
          score = s;
          dx += d;
          moved = true;
          break;
        }
      }
    }
  return { dx, score };
}
export interface Fitted {
  k: number;
  dy: number;
  /** 每一張各自左右移多少 */
  dx: number[];
  score: number;
}
/** 全部的視圖用同一個大小、同一個高度，各自左右移 */
export function fitAll(pairs: readonly { sheet: Mask; model: Mask }[]): Fitted {
  let dx = pairs.map((p) => middle(p.sheet) - middle(p.model));
  const tryAt = (k: number, dy: number) => {
    const list = pairs.map((p, i) => bestShift(p.sheet, p.model, k, dy, dx[i]!));
    return { list, score: list.reduce((s, v) => s + v.score, 0) / Math.max(1, list.length) };
  };
  let k = 1;
  let dy = 0;
  let now = tryAt(k, dy);
  for (const step of [0.06, 0.03, 0.015, 0.0075, 0.004])
    for (let round = 0; round < 6; round++) {
      let moved = false;
      for (const [a, b] of [
        [step, 0],
        [-step, 0],
        [0, step / 2],
        [0, -step / 2],
      ] as const) {
        const next = tryAt(k + a, dy + b);
        if (next.score <= now.score + 1e-5) continue;
        k += a;
        dy += b;
        now = next;
        dx = next.list.map((v) => v.dx);
        moved = true;
      }
      if (!moved) break;
    }
  return { k, dy, dx: now.list.map((v) => v.dx), score: now.score };
}
