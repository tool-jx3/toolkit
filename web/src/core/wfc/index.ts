/**
 * 照範例長滿（2026-12-24，範例長地圖、圖塊地圖編輯器共用）：從一小塊格子學「哪些 N × N 的小塊會出現、
 * 誰可以接在誰旁邊」，再長出一大塊；長出來的每一個 N × N 小塊都在範例裡出現過。
 *
 * 做法參考 mxgmn/WaveFunctionCollapse（MIT）的重疊模型：每次挑可能性最少的一格決定，再把影響傳給鄰居。
 * 另外加了：先固定幾格（其他的配合它）、記下每一格第幾步決定、長不滿時換亂數重來並留最完整的一次。
 *
 * 純計算，格子的值是 0 以上的整數（代表什麼由工具決定）。
 */
import { createRandom } from '@/core/timeline';

export interface Grid {
  width: number;
  height: number;
  /** 由左到右、由上到下；-1＝空的（範例裡碰到空格的小塊不學） */
  cells: ArrayLike<number>;
}
export interface LearnOptions {
  /** 小塊的邊長：2 或 3 */
  size: 2 | 3;
  /** 1＝照原樣，2＝加左右鏡像，8＝加轉向與鏡像 */
  symmetry: 1 | 2 | 8;
  /** 範例的左右、上下接得起來（從邊緣繞回去學） */
  wrap: boolean;
}
export interface Learned {
  size: number;
  /** 每個小塊的 N × N 個值 */
  patterns: readonly Int32Array[];
  weights: Float64Array;
  /** 範例最下面一列出現過的小塊（「最下面是地面」用） */
  ground: readonly boolean[];
  /** [左、下、右、上][小塊] → 那個方向接得上的小塊 */
  next: readonly (readonly Int32Array[])[];
}
export interface GrowOptions {
  width: number;
  height: number;
  seed: number | string;
  /** 長出來的左右、上下接得起來 */
  wrap?: boolean;
  /** 範例的最下面一列只放在最下面 */
  ground?: boolean;
  /** 先固定的格子（-1＝不固定） */
  fixed?: ArrayLike<number>;
  /** 0＝照範例裡的比例，1＝每一種小塊一樣常出現（範例裡大片一樣的地方就不會太多） */
  even?: number;
  /** 最多重來幾次 */
  tries?: number;
}
export interface Grown {
  width: number;
  height: number;
  /** -1＝長不出來的格子 */
  cells: Int32Array;
  /** 每一格第幾個決定的（從 0 起；固定的與一開始就只有一種可能的是 0） */
  order: Int32Array;
  steps: number;
  /** 全部長滿 */
  complete: boolean;
  /** 用了幾次 */
  tries: number;
}
export type LearnProblem = 'empty' | 'small' | 'many';
/** 小塊太多就算不動了 */
export const MAX_PATTERNS = 900;
const DX = [-1, 0, 1, 0];
const DY = [0, 1, 0, -1];

export function learn(g: Grid, o: LearnOptions): Learned | LearnProblem {
  const n = o.size;
  const { width: w, height: h } = g;
  if (w < n || h < n) return 'small';
  const make = (f: (x: number, y: number) => number) =>
    Int32Array.from({ length: n * n }, (_, i) => f(i % n, Math.floor(i / n)));
  const mirror = (p: Int32Array) => make((x, y) => p[n - 1 - x + y * n]!);
  const turn = (p: Int32Array) => make((x, y) => p[n - 1 - y + x * n]!);
  const at = new Map<string, number>();
  const patterns: Int32Array[] = [];
  const weights: number[] = [];
  const ground: boolean[] = [];
  for (let y = 0; y < (o.wrap ? h : h - n + 1); y++)
    for (let x = 0; x < (o.wrap ? w : w - n + 1); x++) {
      const first = make((dx, dy) => g.cells[((x + dx) % w) + ((y + dy) % h) * w]!);
      if (first.includes(-1)) continue;
      const all = [first, mirror(first)];
      if (o.symmetry === 8)
        for (let i = 0; i < 3; i++) {
          const t = turn(all[i * 2]!);
          all.push(t, mirror(t));
        }
      for (const p of all.slice(0, o.symmetry)) {
        const key = p.join();
        const i = at.get(key);
        const low = y === h - n;
        if (i !== undefined) {
          weights[i]!++;
          if (low) ground[i] = true;
          continue;
        }
        at.set(key, patterns.length);
        patterns.push(p);
        weights.push(1);
        ground.push(low);
        if (patterns.length > MAX_PATTERNS) return 'many';
      }
    }
  if (!patterns.length) return 'empty';
  /* 接不接得上只看重疊的那一塊：照重疊的樣子分組，不用兩兩比 */
  const part = (p: Int32Array, dx: number, dy: number) => {
    let s = '';
    for (let y = Math.max(0, dy); y < Math.min(n, n + dy); y++)
      for (let x = Math.max(0, dx); x < Math.min(n, n + dx); x++) s += `${p[x + y * n]},`;
    return s;
  };
  const next = DX.map((dx, d) => {
    const dy = DY[d]!;
    const by = new Map<string, number[]>();
    patterns.forEach((p, i) => {
      const k = part(p, -dx, -dy);
      const l = by.get(k);
      if (l) l.push(i);
      else by.set(k, [i]);
    });
    return patterns.map((p) => Int32Array.from(by.get(part(p, dx, dy)) ?? []));
  });
  return { size: n, patterns, weights: Float64Array.from(weights), ground, next };
}

/** 長一次的狀態（一次一次重來時共用記憶體） */
class Wave {
  readonly count: number;
  private readonly T: number;
  private readonly wave: Uint8Array;
  private readonly compat: Int16Array;
  private readonly left: Int32Array;
  private readonly sum: Float64Array;
  private readonly sumLog: Float64Array;
  private readonly entropy: Float64Array;
  private readonly weights: Float64Array;
  private readonly wlog: Float64Array;
  private readonly stack: number[] = [];
  readonly mx: number;
  private readonly my: number;
  readonly order: Int32Array;
  private step = 0;
  dead = false;
  /** 撞牆的位置 */
  deadAt = 0;
  constructor(
    private readonly k: Learned,
    private readonly o: GrowOptions,
  ) {
    const n = k.size;
    /* 不接起來時，小塊的左上角只到倒數第 n 格 */
    this.mx = o.wrap ? o.width : o.width - n + 1;
    this.my = o.wrap ? o.height : o.height - n + 1;
    this.count = this.mx * this.my;
    this.T = k.patterns.length;
    this.wave = new Uint8Array(this.count * this.T);
    this.compat = new Int16Array(this.count * this.T * 4);
    this.left = new Int32Array(this.count);
    this.sum = new Float64Array(this.count);
    this.sumLog = new Float64Array(this.count);
    this.entropy = new Float64Array(this.count);
    this.order = new Int32Array(this.count);
    this.weights = k.weights.map((w) => w ** (1 - Math.min(1, Math.max(0, o.even ?? 0))));
    this.wlog = this.weights.map((w) => w * Math.log(w));
  }
  private ban(i: number, t: number): void {
    const at = i * this.T + t;
    if (!this.wave[at]) return;
    this.wave[at] = 0;
    this.compat.fill(0, at * 4, at * 4 + 4);
    this.stack.push(i, t);
    const n = --this.left[i]!;
    this.sum[i]! -= this.weights[t]!;
    this.sumLog[i]! -= this.wlog[t]!;
    this.entropy[i] = Math.log(this.sum[i]!) - this.sumLog[i]! / this.sum[i]!;
    if (n === 1) this.order[i] = this.step;
    if (n === 0) {
      this.dead = true;
      this.deadAt = i;
    }
  }
  private spread(): void {
    const { mx, my, T } = this;
    while (this.stack.length && !this.dead) {
      const t = this.stack.pop()!;
      const i = this.stack.pop()!;
      const x = i % mx;
      const y = (i - x) / mx;
      for (let d = 0; d < 4; d++) {
        let x2 = x + DX[d]!;
        let y2 = y + DY[d]!;
        if (x2 < 0 || y2 < 0 || x2 >= mx || y2 >= my) {
          if (!this.o.wrap) continue;
          x2 = (x2 + mx) % mx;
          y2 = (y2 + my) % my;
        }
        const i2 = x2 + y2 * mx;
        const list = this.k.next[d]![t]!;
        for (let l = 0; l < list.length; l++) {
          const t2 = list[l]!;
          const c = (i2 * T + t2) * 4 + d;
          if (--this.compat[c]! === 0) this.ban(i2, t2);
        }
      }
    }
    this.stack.length = 0;
  }
  /** 回到什麼都還沒決定；放上固定的格子與地面 */
  reset(fixed = this.o.fixed): void {
    const { k, o, T, count, mx, my } = this;
    this.dead = false;
    this.step = 0;
    this.stack.length = 0;
    this.wave.fill(1);
    const opposite = [2, 3, 0, 1];
    for (let t = 0; t < T; t++)
      for (let d = 0; d < 4; d++) this.compat[t * 4 + d] = k.next[opposite[d]!]![t]!.length;
    /* 一格抄滿整張 */
    for (let i = 1; i < count; i++) this.compat.copyWithin(i * T * 4, 0, T * 4);
    const total = this.weights.reduce((a, b) => a + b, 0);
    const logs = this.wlog.reduce((a, b) => a + b, 0);
    this.left.fill(T);
    this.sum.fill(total);
    this.sumLog.fill(logs);
    this.entropy.fill(Math.log(total) - logs / total);
    this.order.fill(0);
    for (let y = 0; y < my; y++)
      for (let x = 0; x < mx; x++) {
        const i = x + y * mx;
        for (let t = 0; t < T && !this.dead; t++) {
          /* 有鄰居卻沒有小塊接得上（範例的角落才有的小塊） */
          let ok = true;
          for (let d = 0; d < 4 && ok; d++) {
            const inside =
              o.wrap || (x + DX[d]! >= 0 && x + DX[d]! < mx && y + DY[d]! >= 0 && y + DY[d]! < my);
            if (inside && !k.next[d]![t]!.length) ok = false;
          }
          if (ok && o.ground && k.ground[t] !== (y === my - 1)) ok = false;
          if (ok && fixed)
            for (let j = 0; j < k.size * k.size && ok; j++) {
              const fx = (x + (j % k.size)) % o.width;
              const fy = (y + Math.floor(j / k.size)) % o.height;
              const want = fixed[fx + fy * o.width]!;
              if (want >= 0 && k.patterns[t]![j] !== want) ok = false;
            }
          if (!ok) this.ban(i, t);
        }
      }
    this.spread();
  }
  /** 決定一格；全部決定好了回傳 false */
  observe(random: () => number): boolean {
    let min = Number.POSITIVE_INFINITY;
    let pick = -1;
    for (let i = 0; i < this.count; i++) {
      if (this.left[i]! <= 1) continue;
      const e = this.entropy[i]!;
      if (e > min) continue;
      const v = e + 1e-6 * random();
      if (v < min) {
        min = v;
        pick = i;
      }
    }
    if (pick < 0) return false;
    this.step++;
    const { T } = this;
    let r = random() * this.sum[pick]!;
    let chosen = -1;
    for (let t = 0; t < T; t++) {
      if (!this.wave[pick * T + t]) continue;
      chosen = t;
      r -= this.weights[t]!;
      if (r <= 0) break;
    }
    for (let t = 0; t < T; t++) if (t !== chosen) this.ban(pick, t);
    this.spread();
    return true;
  }
  /** 每一格的值；還沒決定、撞牆的是 -1 */
  read(): Grown {
    const { k, o, T, mx, my } = this;
    const n = k.size;
    const { width, height } = o;
    const cells = new Int32Array(width * height).fill(-1);
    const order = new Int32Array(width * height);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const cx = Math.min(x, mx - 1);
        const cy = Math.min(y, my - 1);
        const i = cx + cy * mx;
        if (this.left[i] !== 1) continue;
        let t = 0;
        while (!this.wave[i * T + t]) t++;
        cells[x + y * width] = k.patterns[t]![x - cx + (y - cy) * n]!;
        order[x + y * width] = this.order[i]!;
      }
    return {
      width,
      height,
      cells,
      order,
      steps: this.step + 1,
      complete: !cells.includes(-1),
      tries: 1,
    };
  }
}

/** 一步一步長（給 Worker、測試或要顯示進度的地方）；每一步回傳進行到第幾次 */
export function* growing(k: Learned, o: GrowOptions): Generator<number, Grown> {
  const wave = new Wave(k, o);
  const tries = o.tries ?? 40;
  const { width, height } = o;
  let best: Grown | null = null;
  let bestCount = -1;
  /* 撞牆時不整張重來：撞牆的附近擦掉、其他留著，再長一次；一直修不好才從頭來 */
  let keep = o.fixed;
  let patches = 0;
  const random = createRandom(o.seed);
  const next = () => random.next();
  for (let i = 0; i < tries; i++) {
    wave.reset(keep);
    while (!wave.dead && wave.observe(next)) yield i;
    const got = { ...wave.read(), tries: i + 1 };
    if (got.complete && !wave.dead) return got;
    const count = got.cells.reduce((s, c) => s + (c < 0 ? 0 : 1), 0);
    if (count > bestCount) {
      best = got;
      bestCount = count;
    }
    /* 什麼都還沒決定就撞牆：固定的格子放不進去，再試也一樣 */
    if (got.steps <= 1 && keep === o.fixed) break;
    if (++patches % 8 === 0) {
      keep = o.fixed;
      continue;
    }
    const cx = wave.deadAt % wave.mx;
    const cy = Math.floor(wave.deadAt / wave.mx);
    const r = 2 + patches * 1.5;
    keep = got.cells.map((c, j) => {
      const own = o.fixed ? o.fixed[j]! : -1;
      if (own >= 0) return own;
      const dx = Math.abs((j % width) - cx);
      const dy = Math.abs(Math.floor(j / width) - cy);
      const near = o.wrap
        ? Math.max(Math.min(dx, width - dx), Math.min(dy, height - dy))
        : Math.max(dx, dy);
      return near <= r ? -1 : c;
    });
  }
  return { ...best!, complete: false };
}
export function grow(k: Learned, o: GrowOptions): Grown {
  const g = growing(k, o);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
