/** 四邊接得起來的亂數紋路：位置 u、v 是 0～1，freq 是一張裡有幾格（整數，才接得起來） */
export interface Cell {
  /** 到最近、第二近的點多遠（以格為單位） */
  f1: number;
  f2: number;
  /** 最近那一點的亂數 0～1 */
  id: number;
  /** 從最近那一點看過來的位置 */
  dx: number;
  dy: number;
}
export class Noise {
  private readonly table = new Float32Array(65536);
  constructor(seed: number) {
    let s = (seed * 2654435761) >>> 0;
    for (let i = 0; i < this.table.length; i++) {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      this.table[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
  }
  /** 一格一個亂數；x、y 自己先繞回去 */
  at(x: number, y: number, k = 0): number {
    return this.table[
      (Math.imul(x, 7919) + Math.imul(y, 104729) + Math.imul(k, 15485863)) & 65535
    ]!;
  }
  /** 平滑的亂數 0～1；fx、fy 是左右、上下各幾格 */
  soft(u: number, v: number, fx: number, k = 0, fy = fx): number {
    const x = u * fx;
    const y = v * fy;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const a = x - x0;
    const b = y - y0;
    const s = a * a * a * (a * (a * 6 - 15) + 10);
    const t = b * b * b * (b * (b * 6 - 15) + 10);
    const xa = ((x0 % fx) + fx) % fx;
    const ya = ((y0 % fy) + fy) % fy;
    const xb = xa + 1 === fx ? 0 : xa + 1;
    const yb = ya + 1 === fy ? 0 : ya + 1;
    const top = this.at(xa, ya, k) * (1 - s) + this.at(xb, ya, k) * s;
    const low = this.at(xa, yb, k) * (1 - s) + this.at(xb, yb, k) * s;
    return top * (1 - t) + low * t;
  }
  /** 粗的加細的，好幾層 */
  fbm(u: number, v: number, fx: number, octaves = 4, k = 0, fy = fx): number {
    let sum = 0;
    let amp = 1;
    let all = 0;
    for (let i = 0; i < octaves; i++) {
      sum += this.soft(u, v, fx << i, k + i * 13, fy << i) * amp;
      all += amp;
      amp *= 0.5;
    }
    return sum / all;
  }
  /** 一條一條的脊（裂縫、大理石的紋） */
  ridge(u: number, v: number, fx: number, octaves = 4, k = 0): number {
    return 1 - Math.abs(this.fbm(u, v, fx, octaves, k) * 2 - 1);
  }
  private readonly hit: Cell = { f1: 0, f2: 0, id: 0, dx: 0, dy: 0 };
  /** 一顆一顆的（石頭、鱗片、皮革）；jitter 0＝排整齊。回傳的物件會重複用 */
  cell(u: number, v: number, fx: number, k = 0, jitter = 1, fy = fx): Cell {
    const x = u * fx;
    const y = v * fy;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const o = this.hit;
    o.f1 = 9;
    o.f2 = 9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cx = (((x0 + i) % fx) + fx) % fx;
        const cy = (((y0 + j) % fy) + fy) % fy;
        const px = x0 + i + 0.5 + (this.at(cx, cy, k + 1) - 0.5) * jitter;
        const py = y0 + j + 0.5 + (this.at(cx, cy, k + 2) - 0.5) * jitter;
        const d = Math.hypot(x - px, y - py);
        if (d < o.f1) {
          o.f2 = o.f1;
          o.f1 = d;
          o.id = this.at(cx, cy, k + 3);
          o.dx = x - px;
          o.dy = y - py;
        } else if (d < o.f2) o.f2 = d;
      }
    return o;
  }
}
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const step = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
