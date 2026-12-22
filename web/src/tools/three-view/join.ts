/**
 * 補正並接成一塊（規格 3.5）：立體從最大的一塊長出去，補缺格、接零件都走「最看不出來」的路，所以一直是一塊。
 *
 * - 每一顆空格都知道從目前的立體走過去要露出多少（cost）。露在已經被擋住的格子、圖案裡面不算；貼著圖案的邊便宜，
 *   伸到空的地方貴。
 * - 離開的零件：接起來比較像，還是丟掉（連同它蓋住的圖案）比較像，選比較好的；
 *   缺的圖案也一樣，一片一片試，補了反而不像就不補，再切成兩半試。
 * - 長出來的地方至少 thickness 格粗，印得出來。
 */

import type { Shadows } from './shadows';
import { cellAlongRay, type FaceId } from './views';

/** 接起來、補出來的地方至少幾格粗 */
export const thickness = (n: number): number => Math.max(2, Math.round(n / 32));

const NEVER = 0xffff;
const ROOT = 255;
/** 露出一格的代價：貼著圖案的邊、伸到空的地方 */
const EDGE_FEE = 6;
const AIR_FEE = 9;
/** 平常 cost 更新到多遠；做成幾次之後整個更新一次（做成的越多，隔越久） */
const NEARBY = 24;
const CATCH_UP = 12;

export interface Growing {
  n: number;
  cells: Uint8Array;
  shadows: Shadows;
  /** 每一面的份量 */
  care: Record<FaceId, number>;
}

export class Grower {
  private readonly stride: readonly number[];
  private readonly fee: Record<FaceId, Uint8Array>;
  private readonly cost: Uint16Array;
  private readonly from: Uint8Array;
  private readonly buckets: number[][];
  /** 試一次要能退回：改過的方塊與 cost */
  private undoCells: number[] | null = null;
  private undoCost: number[] | null = null;
  /** 更新停在這些格子，再過去的還是舊的 */
  private rim: number[] = [];
  private readonly onRim: Uint8Array;
  /** 做成了幾次、做到第幾次要整個更新 */
  private done = 0;
  private due = CATCH_UP;
  readonly thick: number;
  /** 這麼寬的一片牆，layers 格厚就算牢（邊長的 1/64 左右） */
  private readonly wall: number;
  private readonly layers: number;

  constructor(private readonly g: Growing) {
    const { n, shadows } = g;
    this.stride = [1, n, n * n];
    this.thick = thickness(n);
    this.wall = Math.max(4, Math.round(n / 12));
    this.layers = Math.max(1, this.thick >> 1);
    const mean =
      shadows.used.reduce((s, f) => s + shadows.area[f], 0) / Math.max(1, shadows.used.length);
    const price = (f: FaceId, base: number) => {
      const scale = Math.min(3, Math.max(0.5, mean / Math.max(1, shadows.area[f])));
      return Math.round(base * scale * Math.sqrt(g.care[f]));
    };
    const build = (f: FaceId) => {
      const out = new Uint8Array(n * n);
      if (!shadows.masks[f]) return out;
      const [near, far] = [price(f, EDGE_FEE), price(f, AIR_FEE)];
      for (let p = 0; p < out.length; p++)
        if (!shadows.masks[f]?.[p]) out[p] = shadows.remote[f][p] ? far : near;
      return out;
    };
    this.fee = { front: build('front'), side: build('side'), top: build('top') };
    this.cost = new Uint16Array(n * n * n).fill(NEVER);
    this.from = new Uint8Array(n * n * n).fill(ROOT);
    this.onRim = new Uint8Array(n * n * n);
    this.buckets = Array.from({ length: 256 }, () => []);
  }

  /** 走進這一格要花多少（已經有方塊的不用） */
  private step(i: number, x: number, y: number, z: number): number {
    const { n, cells, shadows } = this.g;
    if (cells[i]) return 0;
    const row = (n - 1 - z) * n;
    const top = (n - 1 - y) * n + x;
    const { open } = shadows;
    return (
      1 +
      (open.front[row + x] ? this.fee.front[row + x] : 0) +
      (open.side[row + y] ? this.fee.side[row + y] : 0) +
      (open.top[top] ? this.fee.top[top] : 0)
    );
  }

  private setCost(i: number, cost: number, from: number): void {
    this.undoCost?.push(i, this.cost[i], this.from[i]);
    this.cost[i] = cost;
    this.from[i] = from;
  }

  /**
   * 這些方塊接上立體了：從它們往外更新 cost，只更新附近（NEARBY 以內）；更遠的先留著舊的（只會偏貴），
   * 停在哪裡記在 rim，catchUp 再一起往外更新。
   */
  spread(seeds: readonly number[]): void {
    for (const i of seeds) {
      if (this.cost[i]) this.setCost(i, 0, ROOT);
      this.buckets[0].push(i);
    }
    this.flow(seeds.length, NEARBY);
  }

  /** 把還沒更新到的遠處補上 */
  catchUp(): void {
    const { rim, cost } = this;
    for (const i of rim) this.buckets[cost[i] % 256].push(i);
    const waiting = rim.length;
    this.leaveRim(0);
    this.due = this.done + Math.max(CATCH_UP, this.done >> 3);
    this.flow(waiting, NEVER);
  }

  private leaveRim(keep: number): void {
    for (let k = keep; k < this.rim.length; k++) this.onRim[this.rim[k]] = 0;
    this.rim.length = keep;
  }

  /** 照 cost 從小到大往外走（一桶一種 cost）；到 reach 為止 */
  private flow(start: number, reach: number): void {
    const { n } = this.g;
    const { buckets, stride, cost } = this;
    let waiting = start;
    for (let d = 0; waiting > 0; d++) {
      const bucket = buckets[d % 256];
      for (let u = bucket.pop(); u !== undefined; u = bucket.pop()) {
        waiting--;
        if (cost[u] !== d) continue;
        const x = u % n;
        const y = ((u - x) / n) % n;
        const z = (u - x - y * n) / (n * n);
        let stopped = false;
        for (let k = 0; k < 6; k++) {
          const axis = k >> 1;
          const dir = k & 1 ? -1 : 1;
          const next = (axis === 0 ? x : axis === 1 ? y : z) + dir;
          if (next < 0 || next >= n) continue;
          const v = u + dir * stride[axis];
          if (cost[v] <= d) continue;
          const c = d + this.step(v, axis ? x : next, axis === 1 ? next : y, axis === 2 ? next : z);
          if (c >= cost[v]) continue;
          if (c >= reach) {
            stopped = true;
            continue;
          }
          this.setCost(v, c, k);
          buckets[c % 256].push(v);
          waiting++;
        }
        if (stopped && !this.onRim[u]) {
          this.onRim[u] = 1;
          this.rim.push(u);
        }
      }
    }
  }

  private add(i: number, x: number, y: number, z: number): void {
    this.g.cells[i] = 1;
    this.g.shadows.shift(x, y, z, 1);
    this.undoCells?.push(i);
  }

  private at(i: number): [number, number, number] {
    const { n } = this.g;
    return [i % n, Math.floor(i / n) % n, Math.floor(i / (n * n))];
  }

  /** 還沒有立體時，從這一格開始 */
  plant(i: number): void {
    this.add(i, ...this.at(i));
    this.spread([i, ...this.thicken([i])]);
  }

  /** 從立體走到 i 的路補滿；回傳補了哪些 */
  private lay(i: number): number[] {
    const { cells } = this.g;
    const added: number[] = [];
    let u = i;
    while (this.cost[u] > 0) {
      if (!cells[u]) {
        this.add(u, ...this.at(u));
        added.push(u);
      }
      const k = this.from[u];
      if (k === ROOT) break;
      u -= (k & 1 ? -1 : 1) * this.stride[k >> 1];
    }
    return added;
  }

  /** (x, y, z) 起 a × b × c 是不是都有方塊（出界不算） */
  private full(x: number, y: number, z: number, a: number, b: number, c: number): boolean {
    const { n, cells } = this.g;
    if (x < 0 || y < 0 || z < 0 || x + a > n || y + b > n || z + c > n) return false;
    for (let w = z; w < z + c; w++)
      for (let v = y; v < y + b; v++)
        for (let u = x; u < x + a; u++) if (!cells[u + n * (v + n * w)]) return false;
    return true;
  }

  /** 在一個 thick × thick × thick 的實心方塊裡 */
  private solidAt(x: number, y: number, z: number): boolean {
    const t = this.thick;
    for (let c = z - t + 1; c <= z; c++)
      for (let b = y - t + 1; b <= y; b++)
        for (let a = x - t + 1; a <= x; a++) if (this.full(a, b, c, t, t, t)) return true;
    return false;
  }

  /** 夠牢：夠粗、是一整片牆的一部分，或只是從夠粗的地方凸出一點點 */
  private sturdy(x: number, y: number, z: number): boolean {
    if (this.solidAt(x, y, z)) return true;
    const { n, cells } = this.g;
    const m = this.wall;
    const h = this.layers;
    const starts = [0, m >> 1, m - 1];
    for (const p of starts)
      for (const q of starts)
        for (let e = 0; e < h; e++)
          if (
            this.full(x - e, y - p, z - q, h, m, m) ||
            this.full(x - p, y - e, z - q, m, h, m) ||
            this.full(x - p, y - q, z - e, m, m, h)
          )
            return true;
    for (let k = 0; k < 6; k++) {
      const at = [x, y, z];
      for (let d = 1; d <= this.thick >> 1; d++) {
        at[k >> 1] += k & 1 ? -1 : 1;
        const [u, v, w] = at;
        if (at[k >> 1] < 0 || at[k >> 1] >= n || !cells[u + n * (v + n * w)]) break;
        if (this.solidAt(u, v, w)) return true;
      }
    }
    return false;
  }

  /** 不夠牢的地方加粗成 thick × thick × thick，選最看不出來的位置。回傳多加了哪些 */
  private thicken(added: readonly number[]): number[] {
    const { n, cells } = this.g;
    const t = this.thick;
    const extra: number[] = [];
    for (const i of added) {
      const [x, y, z] = this.at(i);
      if (this.sturdy(x, y, z)) continue;
      let best = Number.POSITIVE_INFINITY;
      let pick: [number, number, number] | null = null;
      for (let c = Math.max(0, z - t + 1); c <= Math.min(z, n - t); c++)
        for (let b = Math.max(0, y - t + 1); b <= Math.min(y, n - t); b++)
          for (let a = Math.max(0, x - t + 1); a <= Math.min(x, n - t); a++) {
            let price = 0;
            for (let w = c; w < c + t && price < best; w++)
              for (let v = b; v < b + t; v++)
                for (let u = a; u < a + t; u++) price += this.step(u + n * (v + n * w), u, v, w);
            if (price >= best) continue;
            best = price;
            pick = [a, b, c];
          }
      if (!pick) continue;
      const [a, b, c] = pick;
      for (let w = c; w < c + t; w++)
        for (let v = b; v < b + t; v++)
          for (let u = a; u < a + t; u++) {
            const j = u + n * (v + n * w);
            if (cells[j]) continue;
            this.add(j, u, v, w);
            extra.push(j);
          }
    }
    return extra;
  }

  /** 試做一次：做完比較像才留下，不然退回 */
  private attempt(work: () => boolean): boolean {
    const { shadows, care } = this.g;
    const before = shadows.regret(care);
    const rim = this.rim.length;
    this.undoCells = [];
    this.undoCost = [];
    const done = work() && shadows.regret(care) < before - 1e-12;
    const { undoCells, undoCost } = this;
    this.undoCells = null;
    this.undoCost = null;
    if (done) return true;
    this.leaveRim(rim);
    for (let k = undoCells.length - 1; k >= 0; k--) this.remove(undoCells[k]);
    for (let k = undoCost.length - 3; k >= 0; k -= 3) {
      this.cost[undoCost[k]] = undoCost[k + 1];
      this.from[undoCost[k]] = undoCost[k + 2];
    }
    return false;
  }

  private remove(i: number): void {
    this.g.cells[i] = 0;
    this.g.shadows.shift(...this.at(i), -1);
  }

  /** 做成一次；累積幾次再整個更新 */
  private tick(): void {
    if (++this.done >= this.due) this.catchUp();
  }

  /** 一塊離開的零件：接起來，或整塊丟掉；選比較像的。回傳丟掉了沒有 */
  settle(piece: readonly number[]): 'joined' | 'dropped' {
    let near = piece[0];
    for (const i of piece) if (this.cost[i] < this.cost[near]) near = i;
    if (this.cost[near] === 0) return 'joined';
    for (const i of piece) this.remove(i);
    /* 從「沒有它」開始比：放回去再接上，比較像就留下 */
    const kept = this.attempt(() => {
      for (const i of piece) this.add(i, ...this.at(i));
      const path = this.lay(near);
      this.thicken(path);
      return true;
    });
    if (!kept) return 'dropped';
    this.spread([near]);
    this.tick();
    return 'joined';
  }

  /** 補一片缺的圖案；補了不像就切成兩半各試一次。回傳補好的格數 */
  patch(f: FaceId, pixels: readonly number[], depth = 0): number {
    const { n, shadows, care } = this.g;
    const want = shadows.missing[f];
    const todo = pixels.filter((p) => want[p]);
    if (!todo.length) return 0;
    const { cost } = this;
    const pace = f === 'front' ? n : f === 'side' ? 1 : n * n;
    /** 視線上最便宜的深度；和旁邊那一格一樣深也差不多便宜時照旁邊的，補出來才是平的一片 */
    const reachable = (p: number, like = -1): number => {
      const start = cellAt(p, 0);
      let pick = 0;
      for (let d = 1; d < n; d++) if (cost[start + d * pace] < cost[start + pick * pace]) pick = d;
      return like >= 0 && cost[start + like * pace] <= cost[start + pick * pace] + 2 ? like : pick;
    };
    const cellAt = (p: number, d: number): number => {
      const [x, y, z] = cellAlongRay(f, n, p, d);
      return x + n * (y + n * z);
    };
    const before = shadows.regret(care);
    const done = this.attempt(() => {
      let first = -1;
      let best = NEVER;
      for (const p of todo) {
        const c = cost[cellAt(p, reachable(p))];
        if (c < best) {
          best = c;
          first = p;
        }
      }
      if (first < 0) return false;
      const inside = new Set(todo);
      const queue = [first];
      inside.delete(first);
      const depths = new Map([[first, reachable(first)]]);
      const added = this.lay(cellAt(first, reachable(first)));
      /* 光是走過去就不划算（就算剩下的都白白補好）：不必真的補 */
      if (shadows.regret(care, f, todo.length - 1) >= before) return false;
      this.spread(added);
      for (let h = 0; h < queue.length; h++) {
        const p = queue[h];
        let deep = depths.get(p) as number;
        if (want[p]) {
          deep = reachable(p, deep);
          const path = this.lay(cellAt(p, deep));
          added.push(...path);
          this.spread(path);
        }
        const x = p % n;
        for (const q of [x > 0 ? p - 1 : -1, x < n - 1 ? p + 1 : -1, p - n, p + n])
          if (inside.delete(q)) {
            queue.push(q);
            depths.set(q, deep);
          }
      }
      added.push(...this.thicken(added));
      this.spread(added);
      return true;
    });
    if (done) {
      this.tick();
      return todo.length;
    }
    if (todo.length < 4 || depth > 5) return 0;
    const xs = todo.map((p) => p % n);
    const ys = todo.map((p) => Math.floor(p / n));
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const across = x1 - x0 > y1 - y0;
    const middle = across ? (x0 + x1) / 2 : (y0 + y1) / 2;
    const lower = (p: number) => (across ? p % n : Math.floor(p / n)) <= middle;
    return (
      this.patch(
        f,
        todo.filter((p) => lower(p)),
        depth + 1,
      ) +
      this.patch(
        f,
        todo.filter((p) => !lower(p)),
        depth + 1,
      )
    );
  }
}

/** 缺的圖案分成一片一片（上下左右相連） */
export function gapRegions(missing: Uint8Array, n: number): number[][] {
  const seen = new Uint8Array(missing.length);
  const out: number[][] = [];
  for (let s = 0; s < missing.length; s++) {
    if (!missing[s] || seen[s]) continue;
    const list = [s];
    seen[s] = 1;
    for (let h = 0; h < list.length; h++) {
      const p = list[h];
      const x = p % n;
      for (const q of [x > 0 ? p - 1 : -1, x < n - 1 ? p + 1 : -1, p - n, p + n]) {
        if (q < 0 || q >= missing.length || seen[q] || !missing[q]) continue;
        seen[q] = 1;
        list.push(q);
      }
    }
    out.push(list);
  }
  return out.sort((a, b) => b.length - a.length);
}
