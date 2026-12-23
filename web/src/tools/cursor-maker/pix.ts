/**
 * 小小的像素畫布：形狀先變成 0／1 的遮罩（取每個點的中心，沒有半透明的邊），再上色、描線、加影子。
 * 不用 canvas，所以在測試與任何瀏覽器都畫出一模一樣的點。
 */
export const N = 64;
const SIZE = N * N;

/** 一個點一格：0 或 1 */
export type Mask = Uint8Array;
/** 顏色是 0xAABBGGRR（和 ImageData 的位元組順序相同） */
export type Ink = number;

const inkCache = new Map<string, Ink>();
export function ink(hex: string, alpha = 255): Ink {
  const key = alpha === 255 ? hex : `${hex}/${alpha}`;
  const hit = inkCache.get(key);
  if (hit !== undefined) return hit;
  const n = Number.parseInt(hex.slice(1), 16) || 0;
  const v = ((alpha << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  if (inkCache.size > 4000) inkCache.clear();
  inkCache.set(key, v);
  return v;
}
const hex2 = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
export function blend(a: string, b: string, k: number): string {
  const x = Number.parseInt(a.slice(1), 16) || 0;
  const y = Number.parseInt(b.slice(1), 16) || 0;
  const at = (s: number) => {
    const u = (x >> s) & 255;
    return hex2(u + (((y >> s) & 255) - u) * k);
  };
  return `#${at(16)}${at(8)}${at(0)}`;
}
export const luma = (h: string): number => {
  const n = Number.parseInt(h.slice(1), 16) || 0;
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
};
/** 影子往藍紫偏、亮面往暖白偏；很暗的顏色影子看不出來，改成把亮面加強 */
export const shadeOf = (h: string, k = 0.26): string => blend(h, '#2b1f4d', k);
export const lightOf = (h: string, k = 0.34): string =>
  blend(h, '#fff6ea', luma(h) < 0.2 ? k * 0.6 : k);
export const lineOf = (h: string): string => blend(h, '#17101f', 0.72);

/* ---------- 遮罩 ---------- */
export const empty = (): Mask => new Uint8Array(SIZE);
export function from(test: (x: number, y: number) => boolean): Mask {
  const m = empty();
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) if (test(x, y)) m[i] = 1;
  return m;
}
export const or = (...list: Mask[]): Mask => {
  const m = empty();
  for (const a of list) for (let i = 0; i < SIZE; i++) if (a[i]) m[i] = 1;
  return m;
};
export const and = (a: Mask, b: Mask): Mask => a.map((v, i) => v & b[i]!);
export const sub = (a: Mask, ...rest: Mask[]): Mask =>
  a.map((v, i) => (v && !rest.some((b) => b[i]) ? 1 : 0));
export function shift(a: Mask, dx: number, dy: number): Mask {
  const m = empty();
  for (let y = 0; y < N; y++) {
    const sy = y - dy;
    if (sy < 0 || sy >= N) continue;
    for (let x = 0; x < N; x++) {
      const sx = x - dx;
      if (sx >= 0 && sx < N && a[sy * N + sx]) m[y * N + x] = 1;
    }
  }
  return m;
}
/** 往上下左右多一圈（corners：斜角也算） */
export function grow(a: Mask, corners = false): Mask {
  const m = a.slice();
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++, i++) {
      if (!a[i]) continue;
      if (x) m[i - 1] = 1;
      if (x < N - 1) m[i + 1] = 1;
      if (y) m[i - N] = 1;
      if (y < N - 1) m[i + N] = 1;
      if (!corners) continue;
      if (x && y) m[i - N - 1] = 1;
      if (x < N - 1 && y) m[i - N + 1] = 1;
      if (x && y < N - 1) m[i + N - 1] = 1;
      if (x < N - 1 && y < N - 1) m[i + N + 1] = 1;
    }
  return m;
}
export const flipX = (a: Mask, axis: number): Mask =>
  from((x, y) => {
    const s = Math.round(2 * axis - x);
    return s >= 0 && s < N && !!a[y * N + s];
  });

export const rect = (x0: number, y0: number, w: number, h: number): Mask =>
  from((x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h);
/** 橢圓；中心是點的座標（38 就是第 38 個點的正中間） */
export function ell(cx: number, cy: number, rx: number, ry = rx, deg = 0): Mask {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return from((x, y) => {
    const u = (x - cx) * c + (y - cy) * s;
    const v = (y - cy) * c - (x - cx) * s;
    return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
  });
}
/** 粗線（兩端是圓的）；可以頭粗尾細 */
export function limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1 = r0): Mask {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = dx * dx + dy * dy || 1;
  return from((x, y) => {
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len));
    const r = r0 + (r1 - r0) * t;
    return (x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2 <= r * r;
  });
}
/** 一點寬的線 */
export function line(...p: number[]): Mask {
  const m = empty();
  for (let k = 0; k + 3 < p.length; k += 2) {
    const [x0, y0, x1, y1] = [p[k]!, p[k + 1]!, p[k + 2]!, p[k + 3]!];
    const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      if (x >= 0 && x < N && y >= 0 && y < N) m[y * N + x] = 1;
    }
  }
  return m;
}
/** 一串粗線（馬尾、辮子、尾巴）：[x, y, 半徑] */
export const chain = (...p: readonly (readonly [number, number, number])[]): Mask =>
  or(...p.slice(1).map((b, i) => limb(p[i]![0], p[i]![1], b[0], b[1], p[i]![2], b[2])));
/** 多邊形；邊界取點的中心 */
export function poly(...p: number[]): Mask {
  const n = p.length / 2;
  return from((x, y) => {
    const py = y + 0.001;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, yi, xj, yj] = [p[i * 2]!, p[i * 2 + 1]!, p[j * 2]!, p[j * 2 + 1]!];
      if (yi > py !== yj > py && x - 0.001 < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
        inside = !inside;
    }
    return inside;
  });
}
/** 平滑的封閉形狀（經過每一個點的 Catmull-Rom 曲線） */
export function blob(...p: number[]): Mask {
  const n = p.length / 2;
  const out: number[] = [];
  const at = (i: number, k: number) => p[(((i % n) + n) % n) * 2 + k]!;
  for (let i = 0; i < n; i++)
    for (let s = 0; s < 6; s++) {
      const t = s / 6;
      for (const k of [0, 1]) {
        const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
        out.push(
          0.5 *
            (2 * b +
              (c - a) * t +
              (2 * a - 5 * b + 4 * c - d) * t * t +
              (3 * b - a - 3 * c + d) * t * t * t),
        );
      }
    }
  return poly(...out);
}

/* ---------- 畫布 ---------- */
export interface PartStyle {
  /** 描線的顏色；空字串＝不描 */
  line?: string;
  /** 右下的影子多寬（0＝沒有） */
  shade?: number;
  /** 左上的亮邊 */
  light?: number;
  shadeColor?: string;
  lightColor?: string;
}

export class Pix {
  data = new Uint32Array(SIZE);
  clone(): Pix {
    const p = new Pix();
    p.data.set(this.data);
    return p;
  }
  dot(x: number, y: number, color: string): void {
    if (x >= 0 && x < N && y >= 0 && y < N) this.data[y * N + x] = ink(color);
  }
  paint(m: Mask, color: string, alpha = 255): this {
    const c = ink(color);
    if (alpha === 255) for (let i = 0; i < SIZE; i++) if (m[i]) this.data[i] = c;
    if (alpha < 255)
      for (let i = 0; i < SIZE; i++) {
        if (!m[i]) continue;
        const under = this.data[i]!;
        this.data[i] = under >>> 24 ? mixInk(under, c, alpha / 255) : ink(color, alpha);
      }
    return this;
  }
  /** 一個零件：先描一圈線，再上色、影子、亮邊 */
  part(m: Mask, color: string, { line: edge = lineOf(color), ...o }: PartStyle = {}): this {
    if (edge) this.paint(sub(grow(m), m), edge);
    this.paint(m, color);
    const s = o.shade ?? 1;
    if (s) this.paint(sub(m, shift(m, -s, -s)), o.shadeColor ?? shadeOf(color));
    if (o.light) {
      const inner = and(m, shift(m, 1, 1));
      this.paint(sub(inner, shift(inner, o.light, o.light)), o.lightColor ?? lightOf(color));
    }
    return this;
  }
  /** 用字母畫的小圖；空白與「.」是透明 */
  sprite(x: number, y: number, rows: readonly string[], colors: Record<string, string>): this {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = colors[row[i]!];
        if (c) this.dot(x + i, y + j, c);
      }
    });
    return this;
  }
  over(p: Pix, dx = 0, dy = 0): this {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = p.data[y * N + x]!;
        const a = v >>> 24;
        const tx = x + dx;
        const ty = y + dy;
        if (!a || tx < 0 || tx >= N || ty < 0 || ty >= N) continue;
        const i = ty * N + tx;
        const under = this.data[i]!;
        this.data[i] = a === 255 || !(under >>> 24) ? v : mixInk(under, v, a / 255);
      }
    return this;
  }
  mask(): Mask {
    const m = empty();
    for (let i = 0; i < SIZE; i++) if (this.data[i]! >>> 24) m[i] = 1;
    return m;
  }
  /** 整張外面描一圈 */
  edge(color: string, width: number): this {
    let m = this.mask();
    const base = m;
    for (let i = 0; i < width; i++) m = grow(m, i % 2 === 1);
    return this.paint(sub(m, base), color);
  }
  flip(axis: number): Pix {
    const p = new Pix();
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const s = Math.round(2 * axis - x);
        if (s >= 0 && s < N) p.data[y * N + x] = this.data[y * N + s]!;
      }
    return p;
  }
}
function mixInk(a: Ink, b: Ink, k: number): Ink {
  const at = (s: number) => {
    const u = (a >>> s) & 255;
    return Math.round(u + (((b >>> s) & 255) - u) * k) << s;
  };
  return ((Math.max(a >>> 24, b >>> 24) << 24) | at(16) | at(8) | at(0)) >>> 0;
}
/** 小圖 → 遮罩（「.」與空白以外都算） */
export function stamp(x: number, y: number, rows: readonly string[], only?: string): Mask {
  const m = empty();
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = row[i]!;
      const on = only ? only.includes(c) : c !== '.' && c !== ' ';
      if (on && x + i >= 0 && x + i < N && y + j >= 0 && y + j < N) m[(y + j) * N + x + i] = 1;
    }
  });
  return m;
}
