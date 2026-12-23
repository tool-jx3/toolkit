/** 地形類的圖版：雪山、山稜、火山、沙丘、海、雲海、月亮、星空、海底 */
import { clamp, fbm, lerp, newPlate, noise2, type Plate, put, ridged, rng, step } from './plate';

type Height = (x: number, z: number) => number;
interface Look {
  /** 地平線在高度的哪裡（0～1） */
  horizon: number;
  /** 攝影機離地多高（世界單位；畫面寬在 z＝1 時是 1） */
  camera: number;
  near: number;
  far: number;
  steps: number;
  shade: (h: number, slope: { x: number; z: number }, x: number, z: number) => number;
  /** 高度低於這個就不畫（留給天空） */
  floor?: number;
}
/** 從近到遠一列一列往上蓋（像素不重畫） */
function terrain(width: number, height: number, at: Height, k: Look): Plate {
  const p = newPlate(width, height);
  const top = new Float32Array(width).fill(height);
  const H = k.horizon * height;
  let prev = new Float32Array(width);
  const cur = new Float32Array(width + 1);
  const light = new Float32Array(width);
  const last = new Float32Array(width);
  let prevZ = k.near;
  for (let s = 0; s < k.steps; s++) {
    const z = k.near * (k.far / k.near) ** (s / (k.steps - 1));
    for (let x = 0; x <= width; x++) cur[x] = at((x / width - 0.5) * z, z);
    const cell = z / width;
    const dz = Math.max(1e-5, z - prevZ);
    for (let x = 0; x < width; x++) {
      const h = cur[x]!;
      const sx = (cur[x + 1]! - h) / cell;
      const sz = s ? (h - prev[x]!) / dz : 0;
      const l = k.shade(h, { x: sx, z: sz }, (x / width - 0.5) * z, z);
      light[x] = l;
      const y = H - ((h - k.camera) * width) / z;
      const from = top[x]!;
      if (y < from && (k.floor === undefined || h > k.floor)) {
        const a = Math.max(0, Math.floor(y));
        const b = Math.min(height, Math.ceil(from));
        for (let q = a; q < b; q++) {
          const i = q * width + x;
          const cover = Math.min(q + 1, from) - Math.max(q, y);
          const t = from - y > 1.5 ? clamp((from - q) / (from - y)) : 1;
          const v = s ? lerp(last[x]!, l, t) : l;
          if (p.alpha[i]! < 1) {
            const add = Math.min(1 - p.alpha[i]!, clamp(cover));
            const sum = p.alpha[i]! + add;
            p.light[i] = sum > 0 ? (p.light[i]! * p.alpha[i]! + v * add) / sum : v;
            p.alpha[i] = sum;
          }
        }
        top[x] = y;
      }
      last[x] = l;
    }
    prev = cur.slice(0, width);
    prevZ = z;
  }
  return p;
}

/** 幾座山的外形：中央高、兩側低，底部收到地平線 */
function range(seed: number, count: number, spread: number, tall: number) {
  const r = rng(seed * 7 + 3);
  const list = Array.from({ length: count }, (_, i) => {
    const side = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2);
    return {
      x: (side / Math.ceil(count / 2)) * spread + (r() - 0.5) * 0.22,
      z: 1.9 + r() * 0.7,
      h:
        tall *
        (i === 0
          ? 1
          : lerp(0.86, 0.22, Math.abs(side) / Math.ceil(count / 2)) * (0.75 + r() * 0.5)),
      w: 0.2 + r() * 0.12,
    };
  });
  return (x: number, z: number) => {
    let v = 0;
    for (const m of list) {
      const d = Math.hypot((x - m.x) / m.w, (z - m.z) / (m.w * 1.7));
      const g = m.h * Math.max(0, 1 - d * 0.62) ** 1.25;
      /* 平滑的取最大 */
      v = v > g ? v + g * 0.12 : g + v * 0.12;
    }
    return v;
  };
}
export function peaks(width: number, height: number, seed: number): Plate {
  const n = noise2(seed);
  const m = noise2(seed + 91);
  const body = range(seed, 7, 0.95, 0.6);
  const at: Height = (x, z) => {
    const wx = x + n(x * 1.7, z * 1.7) * 0.13;
    const wz = z + n(x * 1.7 + 9, z * 1.7 - 4) * 0.13;
    const e = body(wx, wz);
    if (e <= 0.002) return 0;
    const r = ridged(n, wx * 1.75, wz * 1.75, 8);
    return e * (0.3 + 1.15 * r) + m(x * 70, z * 70) * 0.0008 * Math.min(1, e * 8);
  };
  return terrain(width, height, at, {
    horizon: 0.985,
    camera: 0.02,
    near: 1.15,
    far: 3.6,
    steps: Math.round(height * 1.2),
    floor: 0.006,
    shade: (h, s, x, z) => {
      const l = 1 / Math.sqrt(1 + s.x * s.x + s.z * s.z);
      /* 光從左上來：迎光的一面積雪，背光的是黑色的岩壁 */
      const sun = (s.x * 0.8 - s.z * 0.22 + 0.42) * l;
      const crack = fbm(m, x * 26, z * 10, 4);
      const patch = fbm(m, x * 7, z * 7, 4) * 0.3 + crack * 0.34;
      const snow = step(0.12, 0.3, sun + patch + clamp(h - 0.2) * 0.2 - (1 - l) * 0.16);
      const rock = 0.035 + clamp(sun + 0.35) * 0.13 + Math.max(0, crack) * 0.3;
      return clamp(lerp(rock, 0.74 + sun * 0.4 + crack * 0.12, snow));
    },
  });
}
export function volcano(width: number, height: number, seed: number): Plate {
  const n = noise2(seed);
  const m = noise2(seed + 5);
  const at: Height = (x, z) => {
    const d = Math.hypot(x * 1.05, (z - 2.3) * 0.9) + n(x * 3, z * 3) * 0.02;
    const cone = 0.72 * Math.max(0, 1 - d / 1.35) ** 2.1;
    const lip = d < 0.09 ? 0.61 - (0.09 - d) * 1.2 : cone;
    const e = Math.min(cone, lip);
    const a = Math.atan2(z - 2.3, x);
    const gully = ridged(n, a * 5.2, d * 2.4, 6) - 0.45;
    return e + e * gully * 0.2 + m(x * 40, z * 40) * 0.0012;
  };
  return terrain(width, height, at, {
    horizon: 0.985,
    camera: 0.02,
    near: 1.1,
    far: 3.4,
    steps: Math.round(height * 1.5),
    floor: 0.004,
    shade: (h, s, x, z) => {
      const l = 1 / Math.sqrt(1 + s.x * s.x + s.z * s.z);
      const sun = clamp((s.x * 0.7 - s.z * 0.1 + 0.5) * l);
      const patch = fbm(m, x * 14, z * 14, 4);
      const cap = step(0.22, 0.42, h + patch * 0.22 + (sun - 0.5) * 0.1);
      return clamp(lerp(0.05 + sun * 0.4 + patch * 0.14, 0.35 + sun * 0.85, cap));
    },
  });
}
/** 一層一層變淡的山稜 */
export function ridges(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const n = noise2(seed);
  const rows = 6;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1);
    for (let x = 0; x < width; x++) {
      const u = (x / width) * lerp(3.2, 1.7, t) + k * 13.7;
      const r = ridged(n, u, k * 5.1, 7);
      const y = height * (lerp(0.42, 0.98, t) - r * lerp(0.42, 0.34, t));
      const mist = height * lerp(0.3, 0.42, t);
      for (let q = Math.max(0, Math.floor(y)); q < height; q++) {
        const d = (q - y) / mist;
        const tex = fbm(n, x * 0.02, q * 0.05 + k * 3, 4) * 0.12;
        put(p, x, q, clamp(lerp(0.66, 0.03, t) + d * lerp(0.4, 0.22, t) + tex), clamp(q + 1 - y));
      }
    }
  }
  return p;
}
export function sea(width: number, height: number, seed: number): Plate {
  const n = noise2(seed);
  const at: Height = (x, z) => {
    const w = n(x * 1.6, z * 1.1) * 0.35;
    const a = 1 - Math.abs(n(x * 2 + w, z * 5 + w));
    const b = 1 - Math.abs(n(x * 6 + w * 2, z * 13));
    const c = 1 - Math.abs(n(x * 17, z * 31 + w * 4));
    return a * a * 0.085 + b * b * 0.028 + c * c * 0.009;
  };
  return terrain(width, height, at, {
    horizon: 0.1,
    camera: 0.27,
    near: 0.36,
    far: 14,
    steps: Math.round(height * 1.6),
    shade: (h, s, x, z) => {
      const face = clamp(0.5 - s.z * 0.55 + s.x * 0.25);
      const foam = step(0.082, 0.112, h + fbm(n, x * 34, z * 34, 3) * 0.03);
      return clamp(0.02 + face * face * 0.5 + foam * 0.8 + step(3, 12, z) * 0.25);
    },
  });
}
export function moon(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const n = noise2(seed);
  const rand = rng(seed + 11);
  const R = Math.min(width, height) * 0.485;
  const cx = width / 2;
  const cy = height / 2;
  /* 隕石坑：球面上的點與大小 */
  const pits = Array.from({ length: 300 }, () => {
    const a = rand() * Math.PI * 2;
    const z = rand() * 1.9 - 0.95;
    const s = Math.sqrt(1 - z * z);
    return { x: Math.cos(a) * s, y: Math.sin(a) * s, z, r: 0.02 + rand() ** 4 * 0.2 };
  }).filter((c) => c.z > -0.2);
  const bump = (x: number, y: number, z: number): number => {
    let h = fbm(n, x * 9, y * 9, 4) * 0.012;
    for (const c of pits) {
      const dx = x - c.x;
      const dy = y - c.y;
      const dz = z - c.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      const r = c.r;
      if (d2 > r * r * 2.6) continue;
      const d = Math.sqrt(d2) / r;
      h += r * 0.42 * (d < 1 ? d * d * 0.9 - 0.75 : 0.15 * (1.6 - d) * 1.67) * step(1.62, 1.3, d);
    }
    return h;
  };
  const e = 1.4 / R;
  for (let y = Math.floor(cy - R - 1); y <= cy + R + 1; y++)
    for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) {
      const u = (x + 0.5 - cx) / R;
      const v = (y + 0.5 - cy) / R;
      const d = Math.hypot(u, v);
      const cover = clamp((1 - d) * R + 0.5);
      if (cover <= 0) continue;
      const w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      const h = bump(u, v, w);
      const gx = (bump(u + e, v, w) - h) / e;
      const gy = (bump(u, v + e, w) - h) / e;
      const sun = -(u - gx) * 0.62 - (v - gy) * 0.4 + w * 0.68;
      const sea = step(-0.05, 0.35, fbm(n, u * 1.7 + 4, v * 1.7, 4));
      put(p, x, y, clamp(clamp(sun) ** 0.8 * lerp(1.05, 0.55, sea)), cover);
    }
  return p;
}
export function stars(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const n = noise2(seed);
  const rand = rng(seed + 2);
  const k = 2.4 / width;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x * k;
      const v = y * k;
      const w = fbm(n, u * 1.3, v * 1.3, 4) * 0.9;
      const band = Math.exp(-(((v - u * 0.35 - 0.25 + w * 0.3) / 0.33) ** 2));
      const dust = fbm(n, u * 3 + w, v * 3 + 7, 6);
      put(p, x, y, clamp(0.03 + band * (0.2 + dust * 0.75) * step(-0.35, 0.3, dust + 0.1)));
    }
  const count = Math.round((width * height) / 420);
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 0.45 + rand() ** 14 * 3.4;
    const b = 0.35 + rand() * 0.65;
    const R = Math.ceil(r + 1);
    for (let q = -R; q <= R; q++)
      for (let c = -R; c <= R; c++) {
        const a = clamp(r + 0.5 - Math.hypot(c, q)) * b;
        if (a > 0) put(p, Math.floor(x) + c, Math.floor(y) + q, 1, a);
      }
  }
  return p;
}
/** 海底：上面的光柱、下面的礁石 */
export function abyss(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const n = noise2(seed);
  const src = width * 0.42;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const v = y / height;
      const a = (x - src) / (y + height * 0.28);
      const ray = step(-0.1, 0.55, fbm(n, a * 5, 3, 4)) * (1 - v) ** 1.5;
      const glow = Math.exp(-(a * a) * 0.9) * (1 - v) ** 1.6;
      put(p, x, y, clamp(0.04 + ray * 0.4 * glow + glow * 0.5 + fbm(n, x / 90, y / 60, 4) * 0.05));
    }
  for (let k = 0; k < 4; k++) {
    const t = k / 3;
    for (let x = 0; x < width; x++) {
      const u = (x / width) * lerp(5, 2.4, t) + k * 21;
      const r = ridged(n, u, k * 7.7, 7);
      const side = Math.abs(x / width - 0.5) * 2;
      const y = height * (lerp(0.8, 1.02, t) - r * lerp(0.12, 0.46, t) * (0.35 + side));
      for (let q = Math.max(0, Math.floor(y)); q < height; q++) {
        const tex = ridged(n, x * 0.018, q * 0.03 + k * 9, 5) - 0.45;
        const rim = Math.exp(-(q - y) / (height * 0.02)) * lerp(0.32, 0.55, t);
        put(p, x, q, clamp(lerp(0.2, 0.02, t) + rim * (0.5 + tex) + tex * 0.18), clamp(q + 1 - y));
      }
    }
  }
  return p;
}
/** 散景：水面、街燈模糊成一顆一顆的光 */
export function bokeh(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const n = noise2(seed);
  const rand = rng(seed + 8);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      put(
        p,
        x,
        y,
        clamp(0.09 + fbm(n, x / 420, y / 70, 5) * 0.2 + (0.5 - Math.abs(y / height - 0.55)) * 0.16),
      );
  const count = 260;
  for (let i = 0; i < count; i++) {
    const near = rand() ** 2.4;
    const r = height * lerp(0.006, 0.085, near);
    const x = rand() * width;
    const y = height * (0.5 + (rand() - 0.5) * lerp(0.5, 1.1, rand()));
    const b = 0.16 + rand() ** 2 * 0.6;
    for (let q = Math.floor(y - r - 1); q <= y + r + 1; q++)
      for (let c = Math.floor(x - r - 1); c <= x + r + 1; c++) {
        const d = Math.hypot(c - x, q - y);
        const a = clamp((r + 0.7 - d) / (1 + r * 0.09)) * b * (0.72 + 0.28 * step(0.6, 1, d / r));
        if (a > 0) put(p, c, q, 1, a);
      }
  }
  return p;
}
