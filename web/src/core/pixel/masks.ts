/**
 * 像素畫的遮罩（寬 W、高 H 的方格，每格 0 或 1）：取每一格的中心，沒有半透明的邊。
 * 不用 canvas，在測試與任何瀏覽器都算出一模一樣的格子。滑鼠游標（64 格）、像素圖示（28 格）、
 * 像素角色動畫（112 × 88，左上角是 -24, -24）共用。
 */

/** 一格一個：0 或 1 */
export type Mask = Uint8Array;

/** 給一個數字就是正方形；ox、oy 是座標 0 離左邊、上面幾格（畫布比座標大一圈時用） */
export function maskKit(W: number, H = W, ox = 0, oy = 0) {
  const SIZE = W * H;
  const empty = (): Mask => new Uint8Array(SIZE);
  /** 只算這個範圍（座標；包含邊界），範圍外一定是 0 */
  type Box = readonly [x0: number, y0: number, x1: number, y1: number];
  function from(test: (x: number, y: number) => boolean, box?: Box): Mask {
    const m = empty();
    const x0 = Math.max(0, box ? Math.floor(box[0]) + ox : 0);
    const x1 = Math.min(W - 1, box ? Math.ceil(box[2]) + ox : W);
    const y0 = Math.max(0, box ? Math.floor(box[1]) + oy : 0);
    const y1 = Math.min(H - 1, box ? Math.ceil(box[3]) + oy : H);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (test(x - ox, y - oy)) m[y * W + x] = 1;
    return m;
  }
  const or = (...list: Mask[]): Mask => {
    const m = empty();
    for (const a of list) for (let i = 0; i < SIZE; i++) if (a[i]) m[i] = 1;
    return m;
  };
  const and = (a: Mask, b: Mask): Mask => a.map((v, i) => v & b[i]!);
  const sub = (a: Mask, ...rest: Mask[]): Mask =>
    a.map((v, i) => (v && !rest.some((b) => b[i]) ? 1 : 0));
  function shift(a: Mask, dx: number, dy: number): Mask {
    const m = empty();
    for (let y = 0; y < H; y++) {
      const sy = y - dy;
      if (sy < 0 || sy >= H) continue;
      for (let x = 0; x < W; x++) {
        const sx = x - dx;
        if (sx >= 0 && sx < W && a[sy * W + sx]) m[y * W + x] = 1;
      }
    }
    return m;
  }
  /** 往上下左右多一圈（corners：斜角也算） */
  function grow(a: Mask, corners = false): Mask {
    const m = a.slice();
    for (let y = 0, i = 0; y < H; y++)
      for (let x = 0; x < W; x++, i++) {
        if (!a[i]) continue;
        if (x) m[i - 1] = 1;
        if (x < W - 1) m[i + 1] = 1;
        if (y) m[i - W] = 1;
        if (y < H - 1) m[i + W] = 1;
        if (!corners) continue;
        if (x && y) m[i - W - 1] = 1;
        if (x < W - 1 && y) m[i - W + 1] = 1;
        if (x && y < H - 1) m[i + W - 1] = 1;
        if (x < W - 1 && y < H - 1) m[i + W + 1] = 1;
      }
    return m;
  }
  const flipX = (a: Mask, axis: number): Mask =>
    from((x, y) => {
      const s = Math.round(2 * axis - x);
      return s + ox >= 0 && s + ox < W && !!a[(y + oy) * W + s + ox];
    });

  const rect = (x0: number, y0: number, w: number, h: number): Mask =>
    from(
      (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h,
      [x0 - 1, y0 - 1, x0 + w, y0 + h],
    );
  /** 橢圓；中心是點的座標（38 就是第 38 個點的正中間） */
  function ell(cx: number, cy: number, rx: number, ry = rx, deg = 0): Mask {
    const c = Math.cos((deg * Math.PI) / 180);
    const s = Math.sin((deg * Math.PI) / 180);
    const r = Math.max(rx, ry);
    return from(
      (x, y) => {
        const u = (x - cx) * c + (y - cy) * s;
        const v = (y - cy) * c - (x - cx) * s;
        return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
      },
      [cx - r, cy - r, cx + r, cy + r],
    );
  }
  /** 粗線（兩端是圓的）；可以頭粗尾細 */
  function limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1 = r0): Mask {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = dx * dx + dy * dy || 1;
    const k = Math.max(r0, r1);
    return from(
      (x, y) => {
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len));
        const r = r0 + (r1 - r0) * t;
        return (x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2 <= r * r;
      },
      [Math.min(x0, x1) - k, Math.min(y0, y1) - k, Math.max(x0, x1) + k, Math.max(y0, y1) + k],
    );
  }
  /** 一點寬的線 */
  function line(...p: number[]): Mask {
    const m = empty();
    for (let k = 0; k + 3 < p.length; k += 2) {
      const [x0, y0, x1, y1] = [p[k]!, p[k + 1]!, p[k + 2]!, p[k + 3]!];
      const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) {
        const x = Math.round(x0 + ((x1 - x0) * i) / n) + ox;
        const y = Math.round(y0 + ((y1 - y0) * i) / n) + oy;
        if (x >= 0 && x < W && y >= 0 && y < H) m[y * W + x] = 1;
      }
    }
    return m;
  }
  /** 一串粗線（馬尾、辮子、尾巴）：[x, y, 半徑] */
  const chain = (...p: readonly (readonly [number, number, number])[]): Mask =>
    or(...p.slice(1).map((b, i) => limb(p[i]![0], p[i]![1], b[0], b[1], p[i]![2], b[2])));
  /** 多邊形；邊界取點的中心 */
  function poly(...p: number[]): Mask {
    const n = p.length / 2;
    const box = [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number];
    for (let i = 0; i < n; i++) {
      box[0] = Math.min(box[0], p[i * 2]! - 1);
      box[1] = Math.min(box[1], p[i * 2 + 1]! - 1);
      box[2] = Math.max(box[2], p[i * 2]! + 1);
      box[3] = Math.max(box[3], p[i * 2 + 1]! + 1);
    }
    return from((x, y) => {
      const py = y + 0.001;
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [xi, yi, xj, yj] = [p[i * 2]!, p[i * 2 + 1]!, p[j * 2]!, p[j * 2 + 1]!];
        if (yi > py !== yj > py && x - 0.001 < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      return inside;
    }, box);
  }
  /** 平滑的封閉形狀（經過每一個點的 Catmull-Rom 曲線） */
  function blob(...p: number[]): Mask {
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

  /** 小圖 → 遮罩（「.」與空白以外都算） */
  function stamp(x: number, y: number, rows: readonly string[], only?: string): Mask {
    const m = empty();
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = row[i]!;
        const on = only ? only.includes(c) : c !== '.' && c !== ' ';
        const px = x + i + ox;
        const py = y + j + oy;
        if (on && px >= 0 && px < W && py >= 0 && py < H) m[py * W + px] = 1;
      }
    });
    return m;
  }
  return {
    empty,
    from,
    or,
    and,
    sub,
    shift,
    grow,
    flipX,
    rect,
    ell,
    limb,
    line,
    chain,
    poly,
    blob,
    stamp,
  };
}
