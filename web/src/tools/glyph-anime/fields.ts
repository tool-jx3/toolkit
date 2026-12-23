/**
 * 不用圖片的畫面：把「第幾格、什麼時候」算成亮度（0～1）與色調（0～1，漸層用）。
 * t 是一輪裡的 0～1，頭尾接得起來；ratio 是一格的寬 ÷ 高（英數字大約 0.5）。
 */
export const SCENES = [
  'donut',
  'cube',
  'planet',
  'fire',
  'sea',
  'tunnel',
  'warp',
  'code',
  'rain',
  'heart',
  'eye',
  'vortex',
  'aurora',
  'smoke',
] as const;
export type SceneId = (typeof SCENES)[number];

export interface Field {
  cols: number;
  rows: number;
  light: Float32Array;
  tone: Float32Array;
}
export const emptyField = (cols: number, rows: number): Field => ({
  cols,
  rows,
  light: new Float32Array(cols * rows),
  tone: new Float32Array(cols * rows),
});
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number, z = 0) => {
  let h = (x * 374_761_393 + y * 668_265_263 + z * 2_147_483_647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1_274_126_177);
  return ((h ^ (h >>> 16)) >>> 0) / 4_294_967_296;
};
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** 格子雜訊；py 是上下每幾格重複（要循環的方向） */
function noise(x: number, y: number, py = 1e6, z = 0): number {
  const [xi, yi] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - xi, y - yi];
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const at = (i: number, j: number) => hash(xi + i, mod(yi + j, py), z);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}
const layers = (x: number, y: number, py: number, z = 0) =>
  noise(x, y, py, z) * 0.55 +
  noise(x * 2, y * 2, py * 2, z + 1) * 0.3 +
  noise(x * 4, y * 4, py * 4, z + 2) * 0.15;

type Paint = (x: number, y: number, t: number, c: number, r: number) => readonly [number, number];
/** 每一格各自算的；x、y 以畫面的短邊一半為 1，中心是 0 */
const PER_CELL: Partial<Record<SceneId, (aspect: number, rows: number, cols: number) => Paint>> = {
  fire: (_, rows, cols) => (_x, _y, t, c, r) => {
    const u = c / cols;
    const v = r / rows;
    const n = layers(u * 7, v * 5 + t * 10, 10);
    const heat = clamp(n * 1.5 - (1 - v) * 1.15 + 0.28 - Math.abs(u - 0.5) ** 2 * 1.3);
    return [heat ** 0.9, clamp(1 - heat)];
  },
  smoke: (_, rows, cols) => (_x, _y, t, c, r) => {
    const u = c / cols;
    const v = r / rows;
    const sway = Math.sin(v * 5 + t * TAU) * 0.06 * (1 - v);
    const n = layers((u + sway) * 5, v * 4 + t * 4, 4, 9);
    const wide = 0.06 + (1 - v) * 0.34;
    return [
      clamp(n * 1.7 - 0.35) *
        smooth(wide, wide * 0.3, Math.abs(u - 0.5 + sway)) *
        smooth(0, 0.2, v),
      v,
    ];
  },
  sea: () => (x, y, t) => {
    const deep = (y + 1) / 2;
    if (y < -0.25) {
      const star = hash(Math.round(x * 40), Math.round(y * 40)) > 0.985 ? 0.8 : 0;
      const moon = smooth(0.24, 0.2, Math.hypot(x - 0.35, y + 0.62));
      return [Math.max(star, moon * 0.95), 0];
    }
    const p = 1 / (deep + 0.05);
    const w =
      Math.sin(x * 5 * p + Math.sin(t * TAU + p * 3) * 1.4 + p * 9 - t * TAU * 2) * 0.5 +
      Math.sin(x * 9 * p - t * TAU + p * 14) * 0.5;
    const glint = smooth(0.12, 0, Math.abs(x - 0.35)) * 0.35;
    return [clamp(0.32 + w * 0.36 + glint), deep];
  },
  tunnel: () => (x, y, t) => {
    const d = Math.max(0.02, Math.hypot(x, y));
    const a = Math.atan2(y, x);
    const ring = mod(0.55 / d + t * 3, 1);
    const spoke = mod((a / TAU) * 12 + 0.55 / d / 4, 1);
    const on = ring < 0.5 !== spoke < 0.5;
    return [(on ? 0.95 : 0.3) * clamp(d * 1.5), clamp(1 - d)];
  },
  vortex: () => (x, y, t) => {
    const d = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const arm = Math.sin(a * 3 - Math.log(d + 0.05) * 6 + t * TAU) * 0.5 + 0.5;
    const core = smooth(0.2, 0.05, d);
    return [clamp(arm ** 1.6 * smooth(1.35, 0.25, d) * 0.95 - core), clamp(d)];
  },
  aurora: (_, rows, cols) => (_x, _y, t, c, r) => {
    const u = c / cols;
    const v = r / rows;
    let light = hash(c, r, 3) > 0.988 ? 0.55 : 0;
    let tone = 0;
    for (let i = 0; i < 3; i++) {
      const line =
        0.3 +
        i * 0.14 +
        Math.sin(u * 5 + t * TAU + i * 2) * 0.09 +
        Math.sin(u * 11 - t * TAU + i) * 0.035;
      const above = line - v;
      const ray = 0.6 + 0.4 * Math.sin(u * 60 + Math.sin(t * TAU + i) * 3 + i * 5);
      const g = above > 0 ? Math.exp(-above * 5.5) * ray : Math.exp(above * 40);
      if (g * 0.85 > light) {
        light = g * 0.85;
        tone = clamp(above * 2.5);
      }
    }
    const hill = 0.88 + Math.sin(u * 7) * 0.04 + Math.sin(u * 17) * 0.02;
    return v > hill ? [0, 0] : [light, tone];
  },
  heart: () => (x, y, t) => {
    const beat =
      1 + 0.12 * Math.exp(-mod(t * 2, 1) * 7) + 0.06 * Math.exp(-mod(t * 2 + 0.75, 1) * 8);
    const [hx, hy] = [(x / beat) * 1.25, (-y / beat) * 1.2 + 0.12];
    const k = hx * hx + hy * hy - 0.62;
    const f = k * k * k - hx * hx * hy * hy * hy;
    if (f > 0) return [0, 0];
    const shade = clamp(0.95 - Math.hypot(hx + 0.35, hy - 0.45) * 0.62);
    return [0.25 + shade * 0.75, clamp(1 - shade)];
  },
  eye: () => (x, y, t) => {
    /* 一輪眨一次眼，眼珠左右看 */
    const lid = 1 - Math.max(0, 1 - Math.abs(t - 0.86) * 18);
    const wide = 0.62 * Math.max(0.02, lid);
    const edge = Math.max(0, 1 - (x / 1.25) ** 2);
    const open = wide * edge;
    if (Math.abs(y) > open) {
      const crease = smooth(0.05, 0, Math.abs(Math.abs(y) - open - 0.05)) * (edge > 0.02 ? 1 : 0);
      return [crease * 0.8, 1];
    }
    const look = Math.sin(t * TAU) * 0.28;
    const d = Math.hypot(x - look, y);
    if (d < 0.14) return [0, 1];
    if (d < 0.42) {
      const a = Math.atan2(y, x - look);
      const fiber = 0.5 + 0.5 * Math.sin(a * 22 + Math.sin(d * 30) * 1.5);
      const glint = Math.hypot(x - look + 0.12, y + 0.14) < 0.07;
      return [glint ? 1 : 0.35 + fiber * 0.45 - smooth(0.35, 0.42, d) * 0.3, 0.2];
    }
    return [clamp(0.96 - Math.abs(x) * 0.42 - Math.abs(y) * 0.25), 0.9];
  },
};
/** 立體的東西：在表面撒點，留最前面的 */
function solid(kind: 'donut' | 'cube' | 'planet', f: Field, t: number, ratio: number): void {
  const { cols, rows, light, tone } = f;
  const depth = new Float32Array(cols * rows).fill(-1e9);
  const unit = Math.min(cols * ratio, rows) / 2;
  const [ax, ay] =
    kind === 'planet' ? [0.42, t * TAU] : [t * TAU, t * TAU * (kind === 'donut' ? 2 : 1)];
  const [sx, cx, sy, cy] = [Math.sin(ax), Math.cos(ax), Math.sin(ay), Math.cos(ay)];
  const plot = (
    px: number,
    py: number,
    pz: number,
    nx: number,
    ny: number,
    nz: number,
    tn: number,
    paint: number,
  ) => {
    const spin = (x: number, y: number, z: number): [number, number, number] => {
      const [x1, z1] = [x * cy + z * sy, -x * sy + z * cy];
      return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
    };
    const [x, y, z] = spin(px, py, pz);
    const [mx, my, mz] = spin(nx, ny, nz);
    const k = 3.2 / (3.2 - z);
    const c = Math.round(cols / 2 + (x * k * unit) / ratio);
    const r = Math.round(rows / 2 + y * k * unit);
    if (c < 0 || r < 0 || c >= cols || r >= rows) return;
    const i = r * cols + c;
    if (z <= depth[i]!) return;
    depth[i] = z;
    light[i] = clamp((0.14 + 0.92 * Math.max(0, mx * -0.45 + my * -0.62 + mz * 0.65)) * paint);
    tone[i] = tn;
  };
  /* 每格至少要有兩三個點，才不會破洞 */
  const fine = Math.ceil(unit * 6.5);
  if (kind === 'donut') {
    const small = Math.ceil(fine * 0.45);
    for (let i = 0; i < fine; i++) {
      const [s, c] = [Math.sin((i / fine) * TAU), Math.cos((i / fine) * TAU)];
      for (let j = 0; j < small; j++) {
        const [p, q] = [Math.sin((j / small) * TAU), Math.cos((j / small) * TAU)];
        const rr = 0.6 + 0.27 * q;
        plot(
          rr * c,
          rr * s,
          0.27 * p,
          q * c,
          q * s,
          p,
          i / fine < 0.5 ? (i / fine) * 2 : 2 - (i / fine) * 2,
          1,
        );
      }
    }
  } else if (kind === 'cube') {
    const n = Math.ceil(unit * 2.1);
    const s = 0.5;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const [a, b] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
        const edge = Math.max(Math.abs(a), Math.abs(b)) > 0.86 ? 1 : 0.62;
        const faces: [number, number, number][] = [
          [a, b, 1],
          [a, b, -1],
          [a, 1, b],
          [a, -1, b],
          [1, a, b],
          [-1, a, b],
        ];
        faces.forEach(([x, y, z], k) => {
          const no: [number, number, number] =
            k < 2
              ? [0, 0, k ? -1 : 1]
              : k < 4
                ? [0, k === 2 ? 1 : -1, 0]
                : [k === 4 ? 1 : -1, 0, 0];
          plot(x * s, y * s, z * s, ...no, k / 5, edge);
        });
      }
  } else {
    const half = Math.ceil(fine / 2);
    for (let i = 0; i < fine; i++)
      for (let j = 0; j <= half; j++) {
        const [lon, lat] = [(i / fine) * TAU, (j / half) * Math.PI];
        const [x, y, z] = [
          Math.sin(lat) * Math.cos(lon),
          Math.cos(lat),
          Math.sin(lat) * Math.sin(lon),
        ];
        const land = noise(x * 2.4 + 7, y * 2.4 + 3 + z * 2.4) > 0.5;
        plot(x * 0.56, y * 0.56, z * 0.56, x, y, z, land ? 0.15 : 0.7, land ? 1.05 : 0.6);
      }
    for (let i = 0; i < fine * 2; i++) {
      const [s, c] = [Math.sin((i / fine) * Math.PI), Math.cos((i / fine) * Math.PI)];
      for (let r = 0.74; r < 1.02; r += 0.012)
        if (r < 0.85 || r > 0.89) plot(r * c, 0, r * s, 0, -1, 0, 1, 0.95);
    }
  }
}
/** 掉下來的字：每一欄有自己的速度 */
function code(f: Field, t: number): void {
  const { cols, rows, light, tone } = f;
  for (let c = 0; c < cols; c++)
    for (let k = 0; k < 2; k++) {
      const speed = 1 + Math.floor(hash(c, k, 5) * 2.4);
      const len = rows * (0.35 + hash(c, k, 6) * 0.5);
      const span = rows + len;
      const head = mod((t * speed + hash(c, k, 7)) * span, span);
      for (let r = 0; r < rows; r++) {
        const behind = head - r;
        if (behind < 0 || behind > len) continue;
        const v = behind < 1 ? 1 : (1 - behind / len) * 0.72;
        const i = r * cols + c;
        if (v > light[i]!) {
          light[i] = v;
          tone[i] = behind < 1 ? 0 : 0.3 + (behind / len) * 0.7;
        }
      }
    }
}
function rain(f: Field, t: number, ratio: number): void {
  const { cols, rows, light, tone } = f;
  const n = Math.round(cols * 0.9);
  for (let i = 0; i < n; i++) {
    const near = hash(i, 1, 8);
    const speed = 2 + Math.floor(near * 3);
    const len = 2 + near * rows * 0.14;
    const y = mod(t * speed + hash(i, 2, 8), 1) * (rows + len) - len;
    const x0 = hash(i, 3, 8) * (cols + rows * 0.3);
    for (let k = 0; k < len; k++) {
      const r = Math.floor(y + k);
      const c = Math.floor(x0 - ((y + k) * 0.16) / ratio);
      if (r < 0 || c < 0 || r >= rows - 1 || c >= cols) continue;
      const j = r * cols + c;
      light[j] = Math.max(light[j]!, (0.25 + near * 0.6) * (0.4 + (k / len) * 0.6));
      tone[j] = 1 - near;
    }
    /* 打在地上的水花 */
    const after = mod(t * speed + hash(i, 2, 8), 1);
    if (after < 0.12) {
      const c = Math.floor(x0 - (rows * 0.16) / ratio);
      for (const [dc, dr] of [
        [-1, 0],
        [1, 0],
        [0, 0],
        [-2, -1],
        [2, -1],
      ] as const) {
        const [cc, rr] = [c + dc, rows - 1 + dr];
        if (cc >= 0 && cc < cols)
          light[rr * cols + cc] = Math.max(light[rr * cols + cc]!, 0.5 + near * 0.4);
      }
    }
  }
}
function warp(f: Field, t: number, ratio: number): void {
  const { cols, rows, light, tone } = f;
  const unit = Math.max(cols * ratio, rows) / 2;
  for (let i = 0; i < 420; i++) {
    const a = hash(i, 1, 4) * TAU;
    const far = 0.15 + hash(i, 2, 4) * 0.9;
    const z = 1 - mod(t + hash(i, 3, 4), 1);
    for (let k = 0; k < 6; k++) {
      const d = (far * 0.3) / Math.max(0.03, z + k * 0.018 * (1.2 - z));
      const c = Math.round(cols / 2 + (Math.cos(a) * d * unit) / ratio);
      const r = Math.round(rows / 2 + Math.sin(a) * d * unit);
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const j = r * cols + c;
      const v = (1 - z) ** 1.1 * (1 - k / 7);
      if (v > light[j]!) {
        light[j] = v;
        tone[j] = clamp(z);
      }
    }
  }
}
export function paintScene(id: SceneId, f: Field, t: number, ratio: number): void {
  f.light.fill(0);
  f.tone.fill(0);
  if (id === 'donut' || id === 'cube' || id === 'planet') solid(id, f, t, ratio);
  else if (id === 'code') code(f, t);
  else if (id === 'rain') rain(f, t, ratio);
  else if (id === 'warp') warp(f, t, ratio);
  const make = PER_CELL[id];
  if (!make) return;
  const { cols, rows } = f;
  const wide = cols * ratio;
  const half = Math.min(wide, rows) / 2;
  const paint = make(ratio, rows, cols);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const [l, k] = paint(
        ((c + 0.5) * ratio - wide / 2) / half,
        (r + 0.5 - rows / 2) / half,
        t,
        c,
        r,
      );
      f.light[r * cols + c] = l;
      f.tone[r * cols + c] = k;
    }
}
