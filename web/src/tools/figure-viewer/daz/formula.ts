/**
 * DAZ 的算式（規格 3.3）：滑桿帶動別的滑桿、體型帶動骨頭的位置、手肘彎了幾度就把形狀修回來。純計算。
 *
 * 一個數字＝（自己的值＋每個「加」的算式）× 每個「乘」的算式，再夾在上下限之間。
 */
import { keyFor, num, objs, parseRef, propOf, str } from './dson';

export interface Step {
  op: string;
  /** push 的來源：別的數字 */
  key?: string;
  /** push 的來源：寫死的數字（曲線的點是陣列） */
  val?: number | number[];
}
export interface Formula {
  out: string;
  multiply: boolean;
  steps: Step[];
}
const keyFrom = (url: string): string => {
  const r = parseRef(url);
  return keyFor(r.id || r.node, propOf(r.prop));
};
export function formulasOf(raw: unknown): Formula[] {
  return objs(raw).map((f) => ({
    out: keyFrom(str(f.output)),
    multiply: /^mult/.test(str(f.stage)),
    steps: objs(f.operations).map((o): Step => {
      const op = str(o.op);
      if (op !== 'push') return { op };
      if (typeof o.url === 'string') return { op, key: keyFrom(o.url) };
      return { op, val: Array.isArray(o.val) ? o.val.map((v) => num(v)) : num(o.val) };
    }),
  }));
}

type Knot = number[];
/** 照幾個點連成的線，讀出 x 的高度 */
export function spline(kind: string, knots: readonly Knot[], x: number): number {
  const k = [...knots].sort((a, b) => a[0]! - b[0]!);
  if (!k.length) return 0;
  if (x <= k[0]![0]!) return k[0]![1]!;
  const last = k.at(-1)!;
  if (x >= last[0]!) return last[1]!;
  const i = k.findIndex((p, n) => x >= p[0]! && x < k[n + 1]![0]!);
  const a = k[i]!;
  const b = k[i + 1]!;
  if (kind === 'spline_constant') return a[1]!;
  const long = b[0]! - a[0]!;
  const t = (x - a[0]!) / long;
  if (kind === 'spline_linear') return a[1]! + (b[1]! - a[1]!) * t;
  /* Kochanek–Bartels：每點帶張力、連續、偏向；頭尾只看一邊 */
  const slope = (n: number, out: boolean): number => {
    const p = k[n]!;
    const before = k[n - 1];
    const after = k[n + 1];
    const [ten = 0, con = 0, bias = 0] = p.slice(2);
    const d0 = before ? (p[1]! - before[1]!) / (p[0]! - before[0]!) : null;
    const d1 = after ? (after[1]! - p[1]!) / (after[0]! - p[0]!) : null;
    if (d0 === null) return d1! * (1 - ten);
    if (d1 === null) return d0 * (1 - ten);
    const c = out ? con : -con;
    return (
      ((1 - ten) * (1 + bias) * (1 + c) * d0) / 2 + ((1 - ten) * (1 - bias) * (1 - c) * d1) / 2
    );
  };
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * a[1]! +
    (t3 - 2 * t2 + t) * long * slope(i, true) +
    (-2 * t3 + 3 * t2) * b[1]! +
    (t3 - t2) * long * slope(i + 1, false)
  );
}

export function run(steps: readonly Step[], read: (key: string) => number): number {
  const s: (number | number[])[] = [];
  const pop = (): number => {
    const v = s.pop();
    return typeof v === 'number' ? v : (v?.[0] ?? 0);
  };
  for (const { op, key, val } of steps) {
    if (op === 'push') s.push(key !== undefined ? read(key) : (val ?? 0));
    else if (op.startsWith('spline')) {
      const n = Math.round(pop());
      const knots = s.splice(Math.max(0, s.length - n)).filter(Array.isArray) as Knot[];
      s.push(spline(op, knots, pop()));
    } else if (op === 'inv') s.push(1 / (pop() || 1));
    else if (op === 'neg') s.push(-pop());
    else {
      const b = pop();
      const a = pop();
      s.push(op === 'add' ? a + b : op === 'sub' ? a - b : op === 'div' ? a / (b || 1) : a * b);
    }
  }
  const v = pop();
  return Number.isFinite(v) ? v : 0;
}

interface Limit {
  min: number;
  max: number;
}
export class Graph {
  private readonly base = new Map<string, number>();
  private readonly limits = new Map<string, Limit>();
  private readonly into = new Map<string, Formula[]>();
  private memo = new Map<string, number>();
  private readonly busy = new Set<string>();
  /** 這一次碰到了繞回自己的算式：中間的結果不能記下來 */
  private loop = false;

  /** 沒有的數字去這裡找：衣服讀身體的 */
  constructor(private readonly up: Graph | null = null) {}

  has(key: string): boolean {
    return this.base.has(key) || this.into.has(key);
  }
  define(key: string, value: number, limit: Limit | null = null): void {
    this.base.set(key, value);
    if (limit) this.limits.set(key, limit);
    this.memo.clear();
  }
  set(key: string, value: number): void {
    if (this.base.get(key) === value) return;
    this.base.set(key, value);
    this.memo.clear();
  }
  raw(key: string): number | undefined {
    return this.base.get(key);
  }
  add(formulas: readonly Formula[]): void {
    for (const f of formulas) {
      const l = this.into.get(f.out);
      if (l) l.push(f);
      else this.into.set(f.out, [f]);
    }
    this.memo.clear();
  }
  /** 上面的值變了 */
  refresh(): void {
    this.memo.clear();
  }
  value = (key: string): number => {
    const hit = this.memo.get(key);
    if (hit !== undefined) return hit;
    const own = this.base.get(key);
    const list = this.into.get(key);
    if (own === undefined && !list && this.up) return this.up.value(key);
    const start = own ?? (key.includes('?scale/') ? 1 : 0);
    /* 繞回自己的算式：當成沒有 */
    if (this.busy.has(key)) {
      this.loop = true;
      return start;
    }
    this.busy.add(key);
    let sum = start;
    let times = 1;
    for (const f of list ?? []) {
      const v = run(f.steps, this.value);
      if (f.multiply) times *= v;
      else sum += v;
    }
    this.busy.delete(key);
    let v = sum * times;
    const l = this.limits.get(key);
    if (l) v = Math.max(l.min, Math.min(l.max, v));
    if (!this.busy.size) this.loop = false;
    if (!this.loop) this.memo.set(key, v);
    return v;
  };
  /** 直接或間接看骨頭角度的數字：動起來時每一格都要算 */
  moving(): Set<string> {
    const out = new Set<string>();
    const seen = new Map<string, boolean>();
    const look = (key: string): boolean => {
      if (key.includes('?rotation/')) return true;
      const hit = seen.get(key);
      if (hit !== undefined) return hit;
      seen.set(key, false);
      const yes = (this.into.get(key) ?? []).some((f) => f.steps.some((s) => s.key && look(s.key)));
      seen.set(key, yes);
      return yes;
    };
    for (const key of this.into.keys()) if (!key.includes('?rotation/') && look(key)) out.add(key);
    return out;
  }
  /** 算式會碰到的骨頭角度 */
  turnsUsed(): Set<string> {
    const out = new Set<string>();
    for (const l of this.into.values())
      for (const f of l) for (const s of f.steps) if (s.key?.includes('?rotation/')) out.add(s.key);
    return out;
  }
  /** 會被算式改到的數字，名字裡有這一段的 */
  targets(part: string): string[] {
    return [...this.into.keys()].filter((k) => k.includes(part));
  }
}
