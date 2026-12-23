/**
 * 會黏在一起的色塊（純計算）：圓頭的筆畫用距離場融成一團、再挖洞，描出邊界。
 * 手繪特效的雲朵爆開、蝕空、斷成水珠都靠它；邊界是多邊形，放多大都清楚。
 */
import type { Pt } from '@/core/vector/kit';

/** 一筆：沿著點走，每一點有自己的半徑；只有一點就是圓 */
export interface Stroke {
  at: readonly Pt[];
  r: readonly number[];
}
export interface GooShape {
  add: readonly Stroke[];
  /** 挖掉的 */
  cut?: readonly Stroke[];
  /** 黏性：相距多近會黏起來 */
  stick: number;
}
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/* 每一格都要算，Math.hypot 慢很多 */
const long = (x: number, y: number) => Math.sqrt(x * x + y * y);
/** 點到一筆的第 i 段（i＝0 是起點的圓）的距離，裡面是負的 */
function distance({ at, r }: Stroke, i: number, x: number, y: number): number {
  const [bx, by] = at[i]!;
  if (i === 0) return long(x - bx, y - by) - r[0]!;
  const [ax, ay] = at[i - 1]!;
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const s = len > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
  return long(x - ax - dx * s, y - ay - dy * s) - (r[i - 1]! + (r[i]! - r[i - 1]!) * s);
}
/** 平滑的最小值：k 以內的兩個值會融在一起 */
const melt = (a: number, b: number, k: number): number => {
  const h = k > 0 ? Math.max(0, k - Math.abs(a - b)) / k : 0;
  return Math.min(a, b) - (h * h * k) / 4;
};
const reach = (list: readonly Stroke[], pad: number): Box => {
  const b: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const { at, r } of list)
    for (const [i, [x, y]] of at.entries()) {
      const d = r[i]! + pad;
      b.x0 = Math.min(b.x0, x - d);
      b.y0 = Math.min(b.y0, y - d);
      b.x1 = Math.max(b.x1, x + d);
      b.y1 = Math.max(b.y1, y + d);
    }
  return b;
};

const FAR = 1e3;
/** 裡面多深的地方還要算準（最多縮多少） */
const DEEP = 0.12;

export class Goo {
  private constructor(
    private readonly field: Float32Array,
    private readonly nx: number,
    private readonly ny: number,
    private readonly x0: number,
    private readonly y0: number,
    private readonly cell: number,
  ) {}

  /** view 是看得到的範圍（外面多算一點就不管了）；cell 是格子的大小。什麼都沒有就是 null */
  static of(shape: GooShape, view: Box, cell: number): Goo | null {
    const add = shape.add.filter((s) => s.r.some((r) => r > 0));
    if (!add.length) return null;
    const all = reach(add, shape.stick * 0.5 + cell * 2);
    const box: Box = {
      x0: Math.max(all.x0, view.x0),
      y0: Math.max(all.y0, view.y0),
      x1: Math.min(all.x1, view.x1),
      y1: Math.min(all.y1, view.y1),
    };
    if (box.x1 <= box.x0 || box.y1 <= box.y0) return null;
    /* 格子對齊同一個原點，東西移動時邊界才不會跟著抖 */
    const x0 = Math.floor(box.x0 / cell) * cell;
    const y0 = Math.floor(box.y0 / cell) * cell;
    const nx = Math.ceil((box.x1 - x0) / cell) + 1;
    const ny = Math.ceil((box.y1 - y0) / cell) + 1;
    const field = new Float32Array(nx * ny).fill(FAR);
    const own = new Float32Array(nx * ny);
    const each = (s: Stroke, pad: number, put: (i: number, d: number) => void) => {
      const cells = (part: Stroke, use: (i: number, x: number, y: number) => void) => {
        const b = reach([part], pad);
        const i0 = Math.max(0, Math.floor((b.x0 - x0) / cell));
        const i1 = Math.min(nx - 1, Math.ceil((b.x1 - x0) / cell));
        const j0 = Math.max(0, Math.floor((b.y0 - y0) / cell));
        const j1 = Math.min(ny - 1, Math.ceil((b.y1 - y0) / cell));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) use(j * nx + i, x0 + i * cell, y0 + j * cell);
      };
      if (s.at.length === 1) {
        cells(s, (i, x, y) => put(i, distance(s, 0, x, y)));
        return;
      }
      /* 長的一筆一段一段算，先合成一整筆再融進去，接頭才不會鼓起來 */
      own.fill(FAR);
      for (let n = 1; n < s.at.length; n++)
        cells({ at: s.at.slice(n - 1, n + 1), r: s.r.slice(n - 1, n + 1) }, (i, x, y) => {
          const d = distance(s, n, x, y);
          if (d < own[i]!) own[i] = d;
        });
      cells(s, (i) => {
        if (own[i]! < FAR) put(i, own[i]!);
      });
    };
    for (const s of add)
      each(s, shape.stick * 1.25 + cell * 2, (i, d) => {
        field[i] = melt(field[i]!, d, shape.stick);
      });
    const soft = shape.stick * 0.5;
    for (const s of shape.cut ?? [])
      if (s.r.some((r) => r > 0))
        each(s, soft + DEEP, (i, d) => {
          field[i] = -melt(-field[i]!, d, soft);
        });
    return new Goo(field, nx, ny, x0, y0, cell);
  }

  /** 和往 (x, y) 移開的自己重疊的部分：打光的那一面 */
  lit(x: number, y: number): Goo {
    const { field, nx, ny, cell } = this;
    const [di, dj] = [Math.round(x / cell), Math.round(y / cell)];
    const next = new Float32Array(field.length);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const [a, b] = [i - di, j - dj];
        const moved = a >= 0 && a < nx && b >= 0 && b < ny ? field[b * nx + a]! : FAR;
        next[j * nx + i] = Math.max(field[j * nx + i]!, moved);
      }
    return new Goo(next, nx, ny, this.x0, this.y0, cell);
  }

  /** 邊界往裡縮 inset 之後的輪廓（even-odd 填滿） */
  edges(inset = 0): Pt[][] {
    const { field, nx, ny, x0, y0, cell } = this;
    /* 每條格線最多一個交點：橫的 0、直的 1；從交點走到下一個交點 */
    const next = new Int32Array(nx * ny * 2).fill(-1);
    const at = (i: number, j: number) =>
      i <= 0 || j <= 0 || i >= nx - 1 || j >= ny - 1
        ? Math.max(1e-6, field[j * nx + i]! + inset)
        : field[j * nx + i]! + inset;
    const starts: number[] = [];
    const link = (from: number, to: number) => {
      next[from] = to;
      starts.push(from);
    };
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const code = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0);
        if (code === 0 || code === 15) continue;
        const top = 2 * (j * nx + i);
        const left = top + 1;
        const right = 2 * (j * nx + i + 1) + 1;
        const bottom = 2 * ((j + 1) * nx + i);
        /* 裡面一直在同一側，接起來方向才一致 */
        if (code === 1) link(left, top);
        else if (code === 2) link(top, right);
        else if (code === 3) link(left, right);
        else if (code === 4) link(right, bottom);
        else if (code === 6) link(top, bottom);
        else if (code === 7) link(left, bottom);
        else if (code === 8) link(bottom, left);
        else if (code === 9) link(bottom, top);
        else if (code === 11) link(bottom, right);
        else if (code === 12) link(right, left);
        else if (code === 13) link(right, top);
        else if (code === 14) link(top, left);
        else {
          const joined = a + b + c + d < 0;
          if (code === 5) {
            link(left, joined ? bottom : top);
            link(right, joined ? top : bottom);
          } else {
            link(top, joined ? left : right);
            link(bottom, joined ? right : left);
          }
        }
      }
    const point = (e: number): Pt => {
      const n = e >> 1;
      const [i, j] = [n % nx, Math.floor(n / nx)];
      const upright = e & 1;
      const [p, q] = [at(i, j), upright ? at(i, j + 1) : at(i + 1, j)];
      const s = p / (p - q);
      return [x0 + (i + (upright ? 0 : s)) * cell, y0 + (j + (upright ? s : 0)) * cell];
    };
    const loops: Pt[][] = [];
    for (const start of starts) {
      if (next[start]! < 0) continue;
      const loop: Pt[] = [];
      let e = start;
      while (next[e]! >= 0) {
        loop.push(point(e));
        const to = next[e]!;
        next[e] = -1;
        e = to;
      }
      if (loop.length > 2) loops.push(loop);
    }
    return loops;
  }
}
