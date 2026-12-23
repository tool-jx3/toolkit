/** 有建築物的圖版：城市遠景、高樓、老街屋頂、廢墟、工廠、洋館、鐵橋、走廊、墓園 */
import {
  clamp,
  column,
  fbm,
  lerp,
  limb,
  type Noise,
  newPlate,
  noise2,
  type Plate,
  put,
  rng,
  step,
  wall,
} from './plate';

type P2 = readonly [number, number];
/** 凸多邊形，一欄一欄塗 */
export function poly(
  p: Plate,
  pts: readonly P2[],
  light: (x: number, y: number) => number,
  a = 1,
): void {
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const q of pts) {
    x0 = Math.min(x0, q[0]);
    x1 = Math.max(x1, q[0]);
  }
  const from = Math.max(0, Math.floor(x0));
  const to = Math.min(p.width, Math.ceil(x1));
  for (let x = from; x < to; x++) {
    const cover = Math.min(x + 1, x1) - Math.max(x, x0);
    const c = clamp(x + 0.5, x0, x1);
    let top = Infinity;
    let bottom = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[(i + 1) % pts.length]!;
      if (c < Math.min(ax, bx) || c > Math.max(ax, bx)) continue;
      const y = ax === bx ? ay : ay + ((by - ay) * (c - ax)) / (bx - ax);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y, ax === bx ? by : y);
    }
    if (bottom > top) column(p, x, top, bottom, (y) => light(x, y), a * Math.min(1, cover));
  }
}

interface Eye {
  width: number;
  horizon: number;
  camera: number;
  focal: number;
}
/** 立在地上的一棟（方位轉 turn）：畫看得到的兩面牆與屋頂 */
function block(
  p: Plate,
  eye: Eye,
  b: { x: number; z: number; w: number; d: number; h: number; turn: number },
  paint: {
    face: (side: 0 | 1) => (u: number, v: number, x: number, y: number) => number;
    roof: (x: number, y: number) => number;
  },
): void {
  const { width, horizon, camera, focal } = eye;
  const c = Math.cos(b.turn);
  const s = Math.sin(b.turn);
  const at = (i: number, k: number): [number, number] => {
    const lx = (i * b.w) / 2;
    const lz = (k * b.d) / 2;
    return [b.x + lx * c - lz * s, b.z + lx * s + lz * c];
  };
  const corners = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
  if (corners.some((q) => q[1] < 0.05)) return;
  const sx = (q: readonly number[]) => width / 2 + (q[0]! / q[1]!) * focal * width;
  const sy = (q: readonly number[], h: number) => horizon + ((camera - h) / q[1]!) * focal * width;
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!;
    const e = corners[(i + 1) % 4]!;
    const xa = sx(a);
    const xb = sx(e);
    if (xb <= xa) continue;
    wall(p, xa, sy(a, b.h), sy(a, 0), xb, sy(e, b.h), sy(e, 0), paint.face((i % 2) as 0 | 1));
  }
  if (b.h < camera)
    poly(
      p,
      corners.map((q) => [sx(q), sy(q, b.h)] as const),
      paint.roof,
    );
}
/** 窗戶：floors 層、cols 欄 */
const windows =
  (base: number, floors: number, cols: number, seed: number, lit: number, glass: number) =>
  (u: number, v: number): number => {
    const a = u * cols;
    const b = v * floors;
    const fu = a - Math.floor(a);
    const fv = b - Math.floor(b);
    if (fu < 0.2 || fu > 0.84 || fv < 0.24 || fv > 0.82) return base;
    const k = Math.sin((Math.floor(a) + 1) * 127.1 + (Math.floor(b) + 1) * 311.7 + seed) * 43758.5;
    return k - Math.floor(k) < lit ? 0.98 : glass;
  };

/** 從高處看出去的城市，一路鋪到地平線 */
export function city(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const eye: Eye = { width, horizon: height * 0.13, camera: 1, focal: 0.62 };
  /* 地面 */
  for (let y = Math.floor(eye.horizon); y < height; y++)
    for (let x = 0; x < width; x++) {
      const z = (eye.focal * width) / Math.max(0.6, y - eye.horizon);
      const g = fbm(n, ((x - width / 2) / width) * z * 5, z * 6, 3);
      put(p, x, y, clamp(0.06 + g * 0.08), clamp(y + 1 - eye.horizon));
    }
  const list: { x: number; z: number; w: number; d: number; h: number; turn: number }[] = [];
  const turn = 0.34 + r() * 0.3;
  for (let z = 40; z > 0.62; ) {
    const far = step(6, 40, z);
    const cell = lerp(0.082, 0.62, far);
    const half = (z / eye.focal) * 0.53 + cell;
    for (let x = -half; x < half; x += cell) {
      const center = 0.5 + 0.5 * fbm(n, x * 0.16 + 9, z * 0.16, 2);
      const tallness = r() ** 6;
      const tower = r() < lerp(0.03, 0.05, far) * (0.3 + center * 1.7);
      const h = tower
        ? lerp(0.12, 0.26, r()) + tallness * 0.3 + far * r() * 1.3
        : 0.016 + r() * 0.035 + (r() < 0.16 ? r() * 0.08 : 0) + far * 0.1 * r();
      list.push({
        x: x + (r() - 0.5) * cell * 0.5,
        z: z + (r() - 0.5) * cell * 0.7,
        w: cell * (tower ? 0.5 : 0.56 + r() * 0.36),
        d: cell * (tower ? 0.5 : 0.56 + r() * 0.36),
        h,
        turn: turn + (r() < 0.12 ? r() * 0.8 : (r() - 0.5) * 0.05),
      });
    }
    z -= cell * 0.82;
  }
  list.sort((a, b) => b.z - a.z);
  for (const b of list) {
    const haze = step(9, 44, b.z);
    const tone = r();
    const s = r() * 999;
    const px = (eye.focal * width) / b.z;
    const floors = Math.max(2, Math.round(b.h / 0.021));
    const cols = Math.max(2, Math.round(b.w / 0.021));
    const fine = (b.h * px) / floors < 2.1 || (b.w * px) / cols < 1.6;
    const bright = 0.3 + tone * 0.62;
    const mix = (v: number) => lerp(v, 0.56, haze * 0.85);
    block(p, eye, b, {
      face: (side) => {
        const base = side === 0 ? bright : bright * 0.2;
        const w = windows(base, floors, cols, s, 0.05, side === 0 ? base * 0.3 : 0.02);
        return fine
          ? (u, v) =>
              mix(
                clamp(
                  base * 0.86 + Math.sin(v * floors * 6.283) * base * 0.16 + (u > 0.9 ? 0.05 : 0),
                ),
              )
          : (u, v) => mix(w(u, v));
      },
      roof: (x, y) => {
        const g = n(x * 0.3 + s, y * 0.3) * 0.12;
        return mix(clamp(0.2 + tone * 0.62 + g));
      },
    });
    /* 屋頂上的水塔、機房 */
    if (b.z < 7 && r() < 0.5) {
      const k = 0.2 + r() * 0.25;
      block(
        { ...p },
        eye,
        { ...b, w: b.w * k, d: b.d * k, h: b.h + 0.02 + r() * 0.012 },
        {
          face: (side) => () => mix(side === 0 ? bright * 1.05 : 0.05),
          roof: () => mix(clamp(bright + 0.1)),
        },
      );
    }
  }
  return p;
}

/** 平視的高樓群；lit＝窗戶亮的比例（夜景） */
function skyline(width: number, height: number, seed: number, night: boolean): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  if (night)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        put(p, x, y, clamp(0.03 + (y / height) ** 2 * 0.2 + fbm(n, x / 260, y / 120, 4) * 0.06));
  const rows = 5;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1);
    const unit = height * lerp(0.07, 0.17, t);
    for (let x = -unit * r(); x < width; ) {
      const w = unit * (0.7 + r() * 0.9);
      const hill = 0.6 + 0.4 * Math.cos(((x + w / 2) / width - 0.5) * 3.4);
      const h = height * (lerp(0.7, 0.34, t) * hill * (0.55 + r() ** 1.6 * 0.72) + 0.04);
      const y = height - h;
      const side = w * (0.12 + r() * 0.28);
      const left = r() < 0.5;
      const tone = 0.25 + r() * 0.5;
      const mix = (v: number) => lerp(night ? 0.12 : 0.6, v, lerp(0.42, 1, t));
      const cell = Math.max(3.2, unit * (0.055 + r() * 0.045));
      const lit = night ? 0.12 + r() * 0.4 : 0.03;
      const face = (wide: number, dark: number) => {
        const base = night ? 0.05 * dark + 0.02 : tone * dark;
        const f = windows(
          base,
          Math.round(h / (cell * 1.25)),
          Math.max(1, Math.round(wide / cell)),
          r() * 999,
          lit * dark,
          night ? 0.01 : base * 0.25,
        );
        return (u: number, v: number) => mix(clamp(f(u, v)));
      };
      const [xa, xb, xc] = left ? [x, x + side, x + w] : [x, x + w - side, x + w];
      const drop = side * 0.16;
      wall(p, xa, y + (left ? drop : 0), height, xb, y, height, face(xb - xa, left ? 0.26 : 1));
      wall(p, xb, y, height, xc, y + (left ? 0 : drop), height, face(xc - xb, left ? 1 : 0.26));
      /* 屋頂的層次與天線 */
      const mid = (left ? xb + xc : xa + xb) / 2;
      if (r() < 0.45) {
        const q = w * (0.16 + r() * 0.14);
        wall(p, mid - q, y - q * 0.7, y, mid + q, y - q * 0.7, y, () =>
          mix(night ? 0.06 : tone * 0.8),
        );
      }
      if (r() < 0.22)
        limb(p, mid, y, w * 0.012 + 0.5, mid, y - h * 0.16, 0.5, () => mix(night ? 0.3 : 0.1));
      x += w * (0.82 + r() * 0.3);
    }
  }
  return p;
}
export const towers = (w: number, h: number, seed: number): Plate => skyline(w, h, seed, false);
export const nightCity = (w: number, h: number, seed: number): Plate => skyline(w, h, seed, true);

/** 老街的瓦屋頂，從近到遠 */
export function roofs(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const rows = 11;
  for (let k = 0; k < rows; k++) {
    const t = (k / (rows - 1)) ** 1.35;
    const unit = height * lerp(0.05, 0.3, t);
    const base = height * lerp(0.2, 1.12, t);
    const haze = (1 - t) ** 2 * 0.6;
    const mix = (v: number) => lerp(v, 0.6, haze);
    for (let x = -unit * r() * 2; x < width; ) {
      const w = unit * (1.5 + r() * 1.3);
      const body = unit * (0.5 + r() * 0.5);
      const roof = unit * (0.42 + r() * 0.3);
      const y = base - body - (r() - 0.5) * unit * 0.4;
      const tone = 0.35 + r() * 0.5;
      const gable = r() < 0.45;
      const s = r() * 99;
      wall(p, x + w * 0.05, y, height, x + w * 0.95, y, height, (u, v, px, py) => {
        const plank = Math.sin(u * w * 0.9) * 0.05;
        const a = u * Math.max(2, Math.round(w / unit) * 2);
        const fu = a - Math.floor(a);
        const yy = (py - y) / body;
        const window = fu > 0.24 && fu < 0.76 && yy > 0.25 && yy < 0.75;
        const bar = Math.abs(fu - 0.5) < 0.03 || Math.abs(yy - 0.5) < 0.04;
        const shade = yy < 0.16 ? 0.25 : 1;
        return mix(
          clamp(
            (window
              ? bar
                ? tone
                : Math.sin(Math.floor(a) * 9 + s) > 0.55
                  ? 0.95
                  : 0.04
              : tone * 0.75 + plank + n(px * 0.1, py * 0.1) * 0.06) *
              shade -
              v * 0.1,
          ),
        );
      });
      const tile = (px: number, py: number) =>
        mix(
          clamp(
            0.2 +
              (Math.sin((py - y) * (26 / unit) * 1.2) > 0.2 ? 0.16 : -0.08) +
              (Math.sin(px * (24 / unit)) > 0.5 ? 0.12 : 0) +
              n(px * 0.05, py * 0.05) * 0.14 +
              ((y - py) / roof) * 0.28,
          ),
        );
      if (gable) {
        poly(
          p,
          [
            [x + w * 0.1, y],
            [x + w / 2, y - roof * 1.1],
            [x + w * 0.9, y],
          ],
          () => mix(tone * 0.8),
        );
        const th = roof * 0.16;
        poly(
          p,
          [
            [x - w * 0.02, y + th],
            [x + w / 2, y - roof * 1.2],
            [x + w / 2, y - roof * 1.2 + th],
            [x + w * 0.02, y + th * 1.6],
          ],
          () => mix(0.12),
        );
        poly(
          p,
          [
            [x + w * 1.02, y + th],
            [x + w / 2, y - roof * 1.2],
            [x + w / 2, y - roof * 1.2 + th],
            [x + w * 0.98, y + th * 1.6],
          ],
          () => mix(0.7),
        );
      } else {
        poly(
          p,
          [
            [x - w * 0.03, y + roof * 0.08],
            [x + w * 0.1, y - roof],
            [x + w * 0.9, y - roof],
            [x + w * 1.03, y + roof * 0.08],
          ],
          tile,
        );
        wall(
          p,
          x + w * 0.09,
          y - roof * 1.08,
          y - roof * 0.96,
          x + w * 0.91,
          y - roof * 1.08,
          y - roof * 0.96,
          () => mix(0.78),
        );
      }
      if (r() < 0.3) {
        const cx = x + w * (0.25 + r() * 0.4);
        wall(
          p,
          cx,
          y - roof * 1.5,
          y - roof * 0.6,
          cx + unit * 0.16,
          y - roof * 1.5,
          y - roof * 0.6,
          (u) => mix(u < 0.5 ? 0.7 : 0.1),
        );
      }
      if (r() < 0.12 && t > 0.2) {
        const cx = x + w * r();
        limb(p, cx, height, unit * 0.03, cx, y - roof * 2, unit * 0.022, (q) =>
          mix(0.12 + q * 0.1),
        );
        limb(
          p,
          cx - unit * 0.3,
          y - roof * 1.8,
          unit * 0.014,
          cx + unit * 0.3,
          y - roof * 1.8,
          unit * 0.014,
          () => mix(0.1),
        );
      }
      x += w * (0.9 + r() * 0.22);
    }
  }
  return p;
}

/** 崩壞的大樓 */
export function ruins(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const rows = 4;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1);
    const mix = (v: number) => lerp(0.62, v, lerp(0.35, 1, t));
    const unit = height * lerp(0.22, 0.4, t);
    for (let x = -unit * r(); x < width; ) {
      const w = unit * (0.7 + r() * 0.6);
      const middle = Math.abs((x + w / 2) / width - 0.5) * 2;
      const h = height * lerp(1.15, 0.95, t) * (0.55 + r() * 0.5) * lerp(0.62, 1.12, middle);
      const s = r() * 99;
      const lean = (r() - 0.5) * 0.16;
      const floors = 7 + Math.floor(r() * 5);
      const cols = 4 + Math.floor(r() * 3);
      const tone = 0.3 + r() * 0.35;
      const from = Math.floor(x - h * 0.1);
      const to = Math.ceil(x + w + h * 0.1);
      for (let px = Math.max(0, from); px < Math.min(width, to); px++)
        for (let py = Math.max(0, Math.floor(height - h * 1.1)); py < height; py++) {
          const up = (height - py) / h;
          const u = (px - x - up * h * lean) / w;
          if (u < 0 || u > 1) continue;
          const bite = ridge(n, u * 1.7 + s, s, 5) * 0.62;
          const top = 1 - (bite - 0.3) * (0.7 + Math.abs(u - (s % 1)) * 1.3);
          if (up > top) continue;
          const a = u * cols;
          const b = up * floors;
          const fa = a - Math.floor(a);
          const fb = b - Math.floor(b);
          const near = top - up;
          const hole = fbm(n, px * 0.02 + s, py * 0.02, 4) > 0.3;
          const open = fa > 0.16 && fa < 0.84 && fb > 0.16 && fb < 0.8;
          const slab = fb < 0.1;
          if (near < 0.1 && open && fa > 0.24 && fbm(n, a + s, b, 2) > -0.2) continue;
          const dirt = fbm(n, px * 0.035, py * 0.012 + s, 5) * 0.4;
          const l = open || hole ? (slab ? 0.4 : 0.03) : slab ? tone * 1.5 : tone + dirt;
          put(p, px, py, mix(clamp(l + (u < 0.06 ? 0.3 : 0) + (near < 0.02 ? 0.3 : 0))));
        }
      /* 露出來的鋼筋 */
      for (let i = 0; i < 7; i++) {
        const u = 0.1 + r() * 0.8;
        const y = height - h * (0.62 + r() * 0.2);
        const X = x + u * w + (height - y) * lean;
        limb(
          p,
          X,
          y,
          1 + t,
          X + (r() - 0.5) * unit * 0.2,
          y - unit * (0.15 + r() * 0.25),
          0.5,
          () => mix(0.06),
        );
      }
      x += w * (1.05 + r() * 0.5);
    }
  }
  /* 地上的瓦礫 */
  for (let x = 0; x < width; x++) {
    const y = height * (0.99 - ridge(n, x * 0.006, 50, 7) * 0.16);
    column(p, x, y, height, (q) =>
      clamp((ridge(n, x * 0.03, q * 0.05, 5) - 0.62) * 2.6 + (q - y < 3 ? 0.3 : 0)),
    );
  }
  return p;
}
const ridge = (n: Noise, x: number, y: number, o: number): number => {
  let sum = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < o; i++) {
    sum += amp * (1 - Math.abs(n(x * f + i * 5, y * f - i * 3)));
    amp *= 0.5;
    f *= 2;
  }
  return sum;
};

export function factory(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const tube = (tone: number) => (s: number) =>
    clamp(tone * (0.25 + 0.95 * Math.max(0, 1 - Math.abs(s + 0.45) * 1.05)));
  const smoke = (x: number, y: number, size: number, wind: number) => {
    const puffs = 34;
    for (let i = 0; i < puffs; i++) {
      const t = i / puffs;
      const cx = x + wind * t * height * 0.95 + n(t * 11, x) * size * 2.6 * t;
      const cy = y - t ** 0.75 * height * 0.34 + n(x, t * 11) * size * 1.4 * t;
      const R = size * (0.7 + t * 4.6);
      for (let q = Math.floor(cy - R); q < cy + R; q += 1)
        for (let c = Math.floor(cx - R); c < cx + R; c += 1) {
          const d = Math.hypot(c - cx, q - cy) / R;
          if (d >= 1) continue;
          const f = fbm(n, c * 0.018, q * 0.018, 2);
          const a = (1 - d) ** 1.2 * (1 - t) ** 1.2 * 0.44 * (0.7 + f);
          if (a > 0.004) put(p, c, q, clamp(0.72 - ((q - cy) / R) * 0.3 + f * 0.4), a);
        }
    }
  };
  for (let k = 0; k < 3; k++) {
    const t = k / 2;
    const mix = (v: number) => lerp(0.6, v, lerp(0.45, 1, t));
    const stacks = 5 - k;
    for (let i = 0; i < stacks; i++) {
      const x = width * ((i + 0.3 + r() * 0.5) / stacks);
      const h = height * lerp(0.62, 0.72, t) * (0.6 + r() * 0.45);
      const w = height * lerp(0.014, 0.032, t) * (0.8 + r() * 0.5);
      const y = height - h;
      if (r() < 0.75) smoke(x, y, w * 1.5, 0.35 + r() * 0.3);
      const f = tube(0.5 + r() * 0.4);
      limb(p, x, height, w * 1.35, x, y, w, (s, a) =>
        mix(a > 0.86 && Math.floor(a * 40) % 2 ? 0.12 : f(s)),
      );
      wall(p, x - w * 1.15, y - w * 0.3, y + w * 0.5, x + w * 1.15, y - w * 0.3, y + w * 0.5, () =>
        mix(0.16),
      );
    }
    for (let x = -r() * 60; x < width; ) {
      const w = height * lerp(0.16, 0.34, t) * (0.6 + r());
      const h = height * lerp(0.36, 0.3, t) * (0.5 + r() * 0.8);
      const y = height - h;
      const kind = r();
      const tone = 0.3 + r() * 0.4;
      if (kind < 0.34) {
        /* 槽 */
        const R = Math.min(w / 2, h * 0.8);
        limb(p, x + R, height + R, R, x + R, y + R, R, (s) => mix(tube(tone + 0.25)(s)));
        for (let q = 1; q < 5; q++)
          wall(
            p,
            x,
            y + (h * q) / 5,
            y + (h * q) / 5 + 2,
            x + R * 2,
            y + (h * q) / 5,
            y + (h * q) / 5 + 2,
            () => mix(0.08),
          );
      } else if (kind < 0.7) {
        /* 鋸齒屋頂的廠房 */
        const teeth = 3 + Math.floor(r() * 3);
        const q = w / teeth;
        wall(p, x, y, height, x + w, y, height, (u, v, px) =>
          mix(
            clamp(
              v > 0.24 && v < 0.5 && (px / 9) % 1 > 0.2
                ? 0.06
                : tone + Math.sin(px * 1.4) * 0.06 - v * 0.12 + u * 0.05,
            ),
          ),
        );
        for (let c = 0; c < teeth; c++)
          poly(
            p,
            [
              [x + q * c, y],
              [x + q * c, y - q * 0.55],
              [x + q * (c + 1), y],
            ],
            (px) => mix(px < x + q * c + 3 ? 0.9 : 0.16),
          );
      } else {
        /* 鋼架 */
        const lv = 5;
        for (let c = 0; c <= lv; c++) {
          const yy = lerp(height, y, c / lv);
          limb(p, x, yy, 1 + t * 1.6, x + w, yy, 1 + t * 1.6, () => mix(0.12));
          if (c < lv) {
            const y2 = lerp(height, y, (c + 1) / lv);
            limb(p, x, yy, 0.7 + t, x + w, y2, 0.7 + t, () => mix(0.2));
            limb(p, x + w, yy, 0.7 + t, x, y2, 0.7 + t, () => mix(0.2));
          }
        }
        for (const u of [0, 0.5, 1])
          limb(p, x + w * u, height, 1.4 + t * 2, x + w * u, y, 1.4 + t * 2, () => mix(0.1));
      }
      if (r() < 0.6) {
        const yy = height - h * (0.4 + r() * 0.4);
        limb(p, x, yy, 2 + t * 6, x + w * 1.5, yy, 2 + t * 6, (s) => mix(tube(0.8)(s)));
      }
      x += w * (0.9 + r() * 0.35);
    }
  }
  return p;
}

/** 洋館：山牆、尖塔、窗 */
export function mansion(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const cx = width / 2;
  const u = Math.min(height, width * 0.62);
  const g = height * 0.98;
  const stone = (x: number, y: number) =>
    0.36 + fbm(n, x * 0.03, y * 0.03, 4) * 0.34 + (Math.sin(y * 0.8) > 0.9 ? -0.08 : 0);
  const slate = (x: number, y: number) =>
    0.1 + (Math.sin(y * 0.9) > 0.3 ? 0.06 : 0) + n(x * 0.2, y * 0.2) * 0.06;
  const window = (x: number, y: number, w: number, h: number) => {
    const lit = r() < 0.24;
    const arch = w * 0.7;
    for (let q = Math.floor(x - w * 0.7); q < x + w * 0.7; q++)
      for (let c = Math.floor(y - h - arch * 1.3); c < y + 3; c++) {
        const dx = Math.abs(q + 0.5 - x) / (w / 2);
        const up = y - h - c;
        const inside = dx < 1 && (up <= 0 ? c < y : up / arch < Math.sqrt(1 - dx * dx * 0.96));
        const dd = Math.abs(q + 0.5 - x) / (w * 0.68);
        const frame = dd < 1 && (up <= 0 || up / (arch * 1.28) < Math.sqrt(1 - dd * dd));
        if (inside) {
          const bar = dx < 0.1 || Math.abs((y - c) / h - 0.5) < 0.035;
          put(p, q, c, bar ? 0.08 : lit ? 0.97 : 0.03);
        } else if (frame) put(p, q, c, 0.74);
      }
  };
  const wing = (
    x: number,
    w: number,
    h: number,
    floors: number,
    cols: number,
    roof: 'gable' | 'spire' | 'hip',
    dark = 0,
  ) => {
    const y = g - h;
    wall(p, x - w / 2, y, g, x + w / 2, y, g, (q, v, a, b) =>
      clamp(stone(a, b) - dark + (q < 0.04 ? 0.22 : 0) - (v < 0.03 ? 0.2 : 0) - q * 0.14),
    );
    for (let f = 0; f < floors; f++) {
      const yy = g - (h * (f + 0.32)) / floors;
      for (let c = 0; c < cols; c++)
        window(
          x + ((c + 0.5) / cols - 0.5) * w * 0.9,
          yy,
          Math.min((w / cols) * 0.36, u * 0.034),
          (h / floors) * 0.36,
        );
      wall(
        p,
        x - w * 0.51,
        g - (h * (f + 1)) / floors,
        g - (h * (f + 1)) / floors + 3,
        x + w * 0.51,
        g - (h * (f + 1)) / floors,
        g - (h * (f + 1)) / floors + 3,
        () => 0.7,
      );
    }
    if (roof === 'spire') {
      const s = w * 1.9;
      poly(
        p,
        [
          [x - w * 0.6, y],
          [x, y - s],
          [x + w * 0.6, y],
        ],
        (a, b) => clamp(slate(a, b) + (a < x ? 0.24 : 0)),
      );
      limb(p, x, y - s, 1.6, x, y - s - w * 0.45, 0.8, () => 0.2);
    } else if (roof === 'gable') {
      poly(
        p,
        [
          [x - w * 0.56, y],
          [x, y - w * 0.72],
          [x + w * 0.56, y],
        ],
        (a, b) => clamp(stone(a, b) - dark),
      );
      limb(p, x - w * 0.58, y, 4, x, y - w * 0.76, 4, () => 0.8);
      limb(p, x + w * 0.58, y, 4, x, y - w * 0.76, 4, () => 0.12);
      window(x, y - w * 0.14, w * 0.14, w * 0.18);
    } else {
      poly(
        p,
        [
          [x - w * 0.52, y],
          [x - w * 0.42, y - h * 0.34],
          [x + w * 0.42, y - h * 0.34],
          [x + w * 0.52, y],
        ],
        (a, b) => clamp(slate(a, b) + ((y - b) / h) * 0.2),
      );
      for (let c = 0; c < Math.max(2, cols - 1); c++) {
        const X = x + ((c + 0.5) / Math.max(2, cols - 1) - 0.5) * w * 0.7;
        wall(
          p,
          X - u * 0.018,
          y - h * 0.62,
          y - h * 0.3,
          X + u * 0.018,
          y - h * 0.62,
          y - h * 0.3,
          (q) => (q < 0.4 ? 0.62 : 0.14),
        );
      }
    }
  };
  wing(cx - u * 0.52, u * 0.42, u * 0.34, 2, 4, 'hip', 0.06);
  wing(cx + u * 0.52, u * 0.42, u * 0.34, 2, 4, 'hip', 0.06);
  wing(cx, u * 0.76, u * 0.42, 3, 7, 'hip');
  wing(cx - u * 0.34, u * 0.13, u * 0.52, 4, 1, 'spire');
  wing(cx + u * 0.34, u * 0.13, u * 0.52, 4, 1, 'spire');
  wing(cx - u * 0.72, u * 0.16, u * 0.38, 2, 1, 'gable');
  wing(cx + u * 0.72, u * 0.16, u * 0.38, 2, 1, 'gable');
  wing(cx, u * 0.24, u * 0.48, 3, 2, 'gable');
  /* 大門 */
  window(cx, g, u * 0.06, u * 0.09);
  /* 前面的草 */
  for (let x = 0; x < width; x++) {
    const y =
      g -
      Math.abs(fbm(n, x * 0.03, 7, 5)) * height * 0.07 -
      Math.abs(n(x * 0.45, 3)) * height * 0.014;
    column(p, x, y, height, (q) => clamp(0.06 + n(x * 0.5, q * 0.08) * 0.14));
  }
  return p;
}

/** 鐵橋 */
export function bridge(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const deck = height * 0.6;
  const iron = (t: number) => (s: number) =>
    clamp(t * (0.4 + 0.7 * (1 - Math.abs(s + 0.3))) + r() * 0.05);
  const spans = 4;
  const w = width / spans;
  const rib = height * 0.011;
  for (const back of [1, 0]) {
    const dy = back ? -height * 0.05 : 0;
    const dx = back ? w * 0.09 : 0;
    const tone = back ? 0.55 : 0.2;
    const top = (x: number) => {
      const u = ((((x - dx) / w) % 1) + 1) % 1;
      return deck + dy - height * (0.2 + 0.28 * Math.sin(u * Math.PI));
    };
    const cells = 8;
    for (let i = -cells; i < spans * cells + cells; i++) {
      const xa = (i / cells) * w + dx;
      const xb = ((i + 1) / cells) * w + dx;
      const seam = ((i % cells) + cells) % cells;
      limb(p, xa, deck + dy, rib * 0.8, xa, top(xa + 0.01), rib * 0.8, iron(tone));
      limb(p, xa, top(xa + 0.01), rib * 1.5, xb, top(xb - 0.01), rib * 1.5, iron(tone * 1.5));
      if (seam % 2) limb(p, xa, deck + dy, rib * 0.6, xb, top(xb - 0.01), rib * 0.6, iron(tone));
      else limb(p, xa, top(xa + 0.01), rib * 0.6, xb, deck + dy, rib * 0.6, iron(tone));
    }
    wall(p, 0, deck + dy, deck + dy + rib * 5, width, deck + dy, deck + dy + rib * 5, (_u, v, x) =>
      v < 0.2 ? 0.85 : Math.floor(x / (rib * 1.6)) % 2 ? tone * 0.5 : tone * 1.1,
    );
  }
  /* 橋墩 */
  for (let i = 0; i <= spans; i++) {
    const x = i * w;
    const a = height * 0.05;
    wall(p, x - a, deck + rib * 5, height, x + a, deck + rib * 5, height, (u, v, px, py) =>
      clamp(
        0.62 -
          u * 0.55 +
          fbm(n, px * 0.05, py * 0.05, 4) * 0.3 +
          (Math.sin(py * 0.42) > 0.93 ? -0.25 : 0) -
          v * 0.1,
      ),
    );
    wall(
      p,
      x - a * 1.25,
      deck + rib * 5,
      deck + rib * 9,
      x + a * 1.25,
      deck + rib * 5,
      deck + rib * 9,
      (u) => 0.8 - u * 0.5,
    );
  }
  return p;
}

/** 往裡面走的走廊 */
export function corridor(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const n = noise2(seed);
  const r = rng(seed);
  const lights = Array.from({ length: 12 }, () => (r() < 0.72 ? 1 : 0.12));
  const cx = width / 2;
  const cy = height * 0.47;
  const half = width * 0.5;
  const ratio = height / width;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx = (x + 0.5 - cx) / half;
      const dy = (y + 0.5 - cy) / half / ratio;
      const m = Math.max(Math.abs(dx), Math.abs(dy));
      const z = 1 / Math.max(m, 0.085);
      const end = m < 0.085;
      const seg = Math.floor(z);
      const fz = z - seg;
      const glow = (lights[seg % 12]! * 0.55 + 0.12) / (1 + z * 0.12);
      let l: number;
      if (end) l = 0.9;
      else if (Math.abs(dy) >= Math.abs(dx)) {
        const u = dx * z;
        if (dy < 0) {
          const lamp = Math.abs(u) < 0.16 && fz > 0.3 && fz < 0.7;
          l = lamp
            ? lights[seg % 12]!
            : glow * 0.55 + (Math.abs((u * 3) % 1) < 0.04 || fz < 0.04 ? -0.12 : 0);
        } else {
          const tile = (Math.floor(u * 4 + 40) + Math.floor(z * 4)) % 2;
          const shine = Math.exp(-(u * u) * 9) * lights[seg % 12]! * 0.5;
          l = glow * (tile ? 0.9 : 0.4) + shine * (fz > 0.2 && fz < 0.85 ? 1 : 0.4);
        }
      } else {
        const v = dy * z;
        const door = fz > 0.24 && fz < 0.66 && v > -0.42;
        const edge = door && (fz < 0.27 || fz > 0.63 || v < -0.38);
        const pane = door && fz > 0.34 && fz < 0.56 && v < 0.02 && v > -0.3;
        l = edge
          ? glow * 1.6
          : pane
            ? 0.03
            : door
              ? glow * 0.55
              : glow * (v > 0.3 ? 0.55 : 1.05) + (dx < 0 ? 0.06 : -0.03);
      }
      put(p, x, y, clamp(l + fbm(n, x * 0.012, y * 0.02, 5) * 0.16));
    }
  return p;
}

/** 墓園 */
export function graves(width: number, height: number, seed: number): Plate {
  const p = newPlate(width, height);
  const r = rng(seed);
  const n = noise2(seed);
  const rows = 6;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1);
    const mix = (v: number) => lerp(0.66, v, lerp(0.3, 1, t));
    const ground = (x: number) =>
      height * (lerp(0.44, 0.94, t) + n((x / width) * 2.2 + k * 3, k) * 0.05);
    const size = height * lerp(0.1, 0.36, t);
    for (let x = size * r(); x < width; x += size * (0.75 + r() * 0.7)) {
      const y = ground(x);
      const w = size * (0.2 + r() * 0.08);
      const h = size * (0.55 + r() * 0.35);
      const lean = (r() - 0.5) * 0.22;
      const kind = r();
      const rock = (a: number, b: number, side: number) =>
        mix(clamp(0.52 - side * 0.34 + fbm(n, a * 0.05, b * 0.05, 5) * 0.55));
      for (let q = Math.floor(x - size * 0.6); q < x + size * 0.6; q++)
        for (let c = Math.floor(y - h * 1.2); c < y + size * 0.08; c++) {
          const v = (y - c) / h;
          const u = (q - x - (y - c) * lean) / w;
          let inside: boolean;
          if (kind < 0.46)
            inside = Math.abs(u) < 1 && (v < 0.72 || v - 0.72 < 0.3 * Math.sqrt(1 - u * u));
          else if (kind < 0.8)
            inside =
              (Math.abs(u) < 0.3 && v < 1.12) ||
              (Math.abs(v - 0.8) < 0.09 && Math.abs(u) < 0.95) ||
              (Math.abs(u) < 0.9 && v < 0.14);
          else inside = Math.abs(u) < 0.7 - v * 0.3 && v < 1.08;
          if (!inside) continue;
          const text =
            kind < 0.46 &&
            Math.abs(u) < 0.6 &&
            v > 0.3 &&
            v < 0.66 &&
            Math.sin(v * 70) > 0.4 &&
            n(q * 0.4, Math.floor(v * 11)) > -0.1;
          put(p, q, c, clamp(rock(q, c, u) - (text ? 0.3 : 0)));
        }
    }
    for (let x = 0; x < width; x++) {
      const y = ground(x) - Math.abs(n(x * 0.5, k * 9)) * height * lerp(0.008, 0.035, t);
      column(p, x, y, height, (q) =>
        mix(clamp(0.1 + n(x * 0.32, q * 0.05) * 0.2 + fbm(n, x * 0.01, q * 0.03, 3) * 0.2)),
      );
    }
  }
  return p;
}
