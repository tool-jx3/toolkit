/** 植物的圖版：針葉林、枯樹 */
import { clamp, fbm, lerp, limb, newPlate, noise2, type Plate, put, rng } from './plate';

export function forest(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const rows = 6;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1);
    const mix = (v: number) => lerp(0.7, v, lerp(0.28, 1, t));
    const size = height * lerp(0.26, 0.8, t);
    const list: number[] = [];
    for (let x = -size * 0.1; x < width + size * 0.1; x += size * (0.07 + r() * 0.2)) list.push(x);
    for (const x of list) {
      const base = height * lerp(0.72, 1.12, t) + n(x * 0.004 + k * 3, k) * height * 0.07;
      const h = size * (0.45 + r() * 0.65);
      const wide = h * (0.17 + r() * 0.08);
      const s = r() * 99;
      const top = base - h;
      const y1 = Math.min(height, Math.ceil(base));
      for (let y = Math.max(0, Math.floor(top)); y < y1; y++) {
        const v = (y - top) / h;
        /* 一層一層的枝：越下面越寬 */
        const layer = v * (11 + (s % 7)) + n(s, v * 9) * 0.6;
        const f = layer - Math.floor(layer);
        const reach = wide * (0.05 + v ** 0.85) * (0.42 + 0.58 * f);
        for (let q = Math.floor(x - reach - 3); q <= x + reach + 3; q++) {
          const d = Math.abs(q + 0.5 - x);
          const ragged = reach * (0.72 + 0.6 * n(q * 0.35 + s, y * 0.3 + s));
          const cover = clamp(ragged + 0.7 - d);
          if (cover <= 0 && d > 1 + t) continue;
          const snow =
            (1 - f) * 0.75 * clamp(0.5 + n(q * 0.24, y * 0.24) * 1.6) * (q < x ? 1 : 0.5);
          put(
            p,
            q,
            y,
            mix(clamp(0.03 + snow * lerp(0.35, 0.95, t))),
            Math.max(cover, d <= 0.8 + t ? 1 : 0),
          );
        }
      }
    }
    /* 樹與樹之間的霧 */
    if (k < rows - 1)
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const i = y * width + x;
          if (!p.alpha[i]) continue;
          const v = y / height;
          const f =
            clamp((v - lerp(0.42, 0.72, t)) * 1.6 + fbm(n, x * 0.004, y * 0.012 + k, 3) * 0.3) *
            0.5;
          if (f > 0) put(p, x, y, 0.78, f);
        }
  }
  return p;
}

/** 冬天的枯樹 */
export function deadwood(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const grow = (
    x: number,
    y: number,
    a: number,
    len: number,
    rad: number,
    tone: number,
    depth: number,
  ): void => {
    let cx = x;
    let cy = y;
    let ang = a;
    let w = rad;
    const parts = 5;
    for (let i = 0; i < parts; i++) {
      ang += (r() - 0.5) * 0.42;
      const nx = cx + Math.sin(ang) * (len / parts);
      const ny = cy - Math.cos(ang) * (len / parts);
      const nw = w * 0.9;
      limb(p, cx, cy, w, nx, ny, nw, (s) =>
        clamp(tone + (s < -0.35 ? 0.62 * clamp(w / 2) : 0) + n(cx + s * 3, cy * 0.4) * 0.12),
      );
      cx = nx;
      cy = ny;
      w = nw;
      if (depth > 0 && i > 0 && r() < 0.62) {
        const side = r() < 0.5 ? -1 : 1;
        grow(
          cx,
          cy,
          ang + side * (0.45 + r() * 0.6),
          len * (0.45 + r() * 0.3),
          w * 0.62,
          tone,
          depth - 1,
        );
      }
    }
    if (depth > 0)
      for (const side of [-1, 1])
        grow(
          cx,
          cy,
          ang + side * (0.22 + r() * 0.35),
          len * (0.62 + r() * 0.16),
          w * 0.78,
          tone,
          depth - 1,
        );
  };
  const rows = 3;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1);
    const count = 6 - k * 2;
    for (let i = 0; i < count; i++) {
      const x = width * ((i + 0.2 + r() * 0.6) / count);
      const h = height * lerp(0.3, 0.44, t) * (0.8 + r() * 0.4);
      grow(
        x,
        height * lerp(0.93, 1.01, t),
        (r() - 0.5) * 0.24,
        h,
        height * lerp(0.008, 0.024, t),
        lerp(0.5, 0.03, t),
        5,
      );
    }
    for (let x = 0; x < width; x++) {
      const y =
        height * (lerp(0.9, 0.965, t) - Math.abs(fbm(n, x * 0.006, k * 7, 4)) * 0.05) -
        Math.abs(n(x * 0.4, k)) * height * 0.02;
      for (let q = Math.max(0, Math.floor(y)); q < height; q++)
        put(p, x, q, clamp(lerp(0.55, 0.05, t) + n(x * 0.3, q * 0.07) * 0.2), clamp(q + 1 - y));
    }
  }
  return p;
}
