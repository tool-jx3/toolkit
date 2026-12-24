/** 每一種材質：這個位置多高、偏哪個顏色、亮不亮。位置 u、v 是 0～1 */
import { clamp, type Noise, step } from './noise';

/** 算好的一點（重複用同一個物件，不要留著） */
export interface Spot {
  /** 高低 0～1 */
  h: number;
  /** 第一色 → 第二色 */
  t: number;
  /** 第三色（縫、底）佔多少 */
  g: number;
  /** 明暗的倍率 */
  k: number;
  /** 光滑 0～1 */
  s: number;
  /** 自己會亮 0～1 */
  e: number;
  /** 金屬 0～1 */
  m: number;
}
export interface Ask {
  n: Noise;
  /** 一張裡大約幾塊（已經是整數） */
  c: number;
  /** 不整齊 0～1 */
  r: number;
}
type Paint = (o: Spot, u: number, v: number, a: Ask) => void;
export interface Kind {
  label: string;
  group: Group;
  colors: readonly [string, string, string];
  names: readonly [string, string, string];
  /** 一張裡幾塊 */
  count: number;
  /** 起伏多深 */
  depth: number;
  rough: number;
  paint: Paint;
}
export const GROUPS = ['stone', 'wood', 'metal', 'nature', 'cloth', 'odd'] as const;
export type Group = (typeof GROUPS)[number];

const box = { d: 0, id: 0, x: 0, y: 0, w: 1, h: 1, row: 0, col: 0 };
/** 一排一排的磚；shift＝隔排錯開多少。回傳到邊的距離（以磚的高為單位）、自己的亂數、磚裡的位置 */
function bricks(u: number, v: number, cols: number, rows: number, shift: number, n: Noise) {
  const y = v * rows;
  const row = Math.floor(y);
  const x = u * cols + (row % 2) * shift;
  const col = Math.floor(x);
  box.x = x - col;
  box.y = y - row;
  box.w = rows / cols;
  box.col = ((col % cols) + cols) % cols;
  box.row = row % rows;
  box.id = n.at(box.col, box.row, 40);
  box.d = Math.min(Math.min(box.x, 1 - box.x) * box.w, Math.min(box.y, 1 - box.y));
  return box;
}
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
/** 磚的共同畫法：縫往下、磚面有起伏、每塊顏色不同 */
function block(
  o: Spot,
  u: number,
  v: number,
  a: Ask,
  b: typeof box,
  gap: number,
  soft: number,
  grain = 16,
) {
  const wob = (a.n.fbm(u, v, grain, 3, 7) - 0.5) * a.r * 0.16;
  const e = step(gap, gap + soft, b.d + wob);
  const face = a.n.fbm(u, v, grain, 4, 21);
  o.h = e * (0.72 + (b.id - 0.5) * a.r * 0.36 + (face - 0.5) * 0.3 * (0.4 + a.r));
  o.t = clamp(b.id * 0.75 + (face - 0.5) * 0.8);
  o.g = 1 - e;
  o.k = 0.9 + b.id * 0.2;
  o.s = 0.12;
}
const wood = (o: Spot, u: number, v: number, id: number, a: Ask, along: 'u' | 'v') => {
  const n = a.n;
  const [p, q] = along === 'u' ? [u, v] : [v, u];
  const k = Math.floor(id * 97);
  const bend = n.soft(p, q, 3, 50 + k, 6) * 0.09;
  const rings = Math.sin((q + bend) * 6.283 * 26 + id * 40 + n.soft(p, q, 2, 60 + k, 8) * 9);
  const fibre = along === 'u' ? n.fbm(u, v, 5, 3, 70 + k, 90) : n.fbm(u, v, 90, 3, 70 + k, 5);
  o.t = clamp(0.5 + rings * 0.22 + (fibre - 0.5) * 1.1);
  return 0.78 + rings * 0.03 + (fibre - 0.5) * 0.22;
};
const K = (
  label: string,
  group: Group,
  colors: Kind['colors'],
  names: Kind['names'],
  [count, depth, rough]: readonly [number, number, number],
  paint: Paint,
): Kind => ({ label, group, colors, names, count, depth, rough, paint });
const STONE = ['淺的', '深的', '縫'] as const;

export const KIND = {
  flagstone: K(
    '石板地',
    'stone',
    ['#a59c8c', '#857c6f', '#3f3a35'],
    STONE,
    [6, 50, 45],
    (o, u, v, a) => {
      block(o, u, v, a, bricks(u, v, a.c, a.c, 0, a.n), 0.03, 0.1);
    },
  ),
  ashlar: K(
    '石磚牆',
    'stone',
    ['#9a958d', '#726d68', '#3a3735'],
    STONE,
    [8, 65, 55],
    (o, u, v, a) => {
      block(
        o,
        u,
        v,
        a,
        bricks(u, v, Math.max(1, Math.round(a.c / 2)), even(a.c), 0.5, a.n),
        0.045,
        0.16,
      );
    },
  ),
  rubble: K(
    '亂石',
    'stone',
    ['#a39a8a', '#6e675e', '#35312c'],
    STONE,
    [7, 70, 60],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 8, 3, 3) - 0.5) * 0.05 * a.r;
      const c = a.n.cell(u + w, v + w, a.c, 1, 0.55 + a.r * 0.45);
      const d = c.f2 - c.f1;
      const id = c.id;
      const face = a.n.fbm(u, v, 14, 4, 9);
      const e = step(0.05, 0.3, d);
      o.h = e * (0.62 + id * 0.25 + (face - 0.5) * 0.4);
      o.t = clamp(id * 0.7 + (face - 0.5) * 0.9 + 0.1);
      o.g = 1 - step(0.03, 0.12, d);
      o.k = 0.88 + id * 0.24;
      o.s = 0.1;
    },
  ),
  cobble: K(
    '鵝卵石',
    'stone',
    ['#a7a094', '#6b6a6c', '#4a4238'],
    ['淺的', '深的', '泥'],
    [11, 80, 50],
    (o, u, v, a) => {
      const c = a.n.cell(u, v, a.c, 2, 0.35 + a.r * 0.5);
      const { id } = c;
      const round = clamp(1 - (c.f1 / (0.52 + id * 0.1)) ** 2);
      const face = a.n.fbm(u, v, 24, 3, 5);
      o.h = Math.sqrt(round) * (0.8 + id * 0.2) + (face - 0.5) * 0.08;
      o.t = clamp(id + (face - 0.5) * 0.5);
      o.g = 1 - step(0.02, 0.14, round);
      o.k = 0.85 + id * 0.3;
      o.s = 0.3;
    },
  ),
  brick: K(
    '紅磚',
    'stone',
    ['#a5553d', '#7d3b2c', '#b9ae9c'],
    ['淺的', '深的', '灰縫'],
    [12, 55, 55],
    (o, u, v, a) => {
      block(
        o,
        u,
        v,
        a,
        bricks(u, v, Math.max(1, Math.round(a.c / 3)), even(a.c), 0.5, a.n),
        0.07,
        0.08,
        24,
      );
      o.g *= 0.95;
    },
  ),
  tiles: K(
    '磁磚',
    'stone',
    ['#e8e4d8', '#9db7b5', '#8b857a'],
    ['一種', '另一種', '縫'],
    [8, 30, 10],
    (o, u, v, a) => {
      const n = even(a.c);
      const b = bricks(u, v, n, n, 0, a.n);
      const e = step(0.025, 0.07, b.d);
      o.h = e * (0.8 + (b.id - 0.5) * 0.12 * a.r);
      o.t = (b.col + b.row) % 2;
      o.g = 1 - e;
      o.k = 0.96 + b.id * 0.08;
      o.s = 0.85 * e;
    },
  ),
  hexes: K(
    '六角磚',
    'stone',
    ['#c8c0ae', '#8f8a80', '#4c4843'],
    STONE,
    [8, 45, 30],
    (o, u, v, a) => {
      const n = even(a.c);
      /* 上下的格數取偶數，錯開的一排才接得起來 */
      const rows = even(n * 1.1547);
      const x = u * n;
      const y = v * rows;
      let best = 9;
      let next = 9;
      let id = 0;
      for (let j = -1; j <= 1; j++) {
        const r = Math.floor(y) + j;
        const off = (((r % 2) + 2) % 2) * 0.5;
        const c0 = Math.floor(x - off);
        for (let i = 0; i <= 1; i++) {
          const c = c0 + i;
          const dx = x - (c + off + 0);
          const dy = (y - (r + 0.5)) * 0.866;
          const d = Math.hypot(dx, dy);
          if (d < best) {
            next = best;
            best = d;
            id = a.n.at(((c % n) + n) % n, ((r % rows) + rows) % rows, 3);
          } else if (d < next) next = d;
        }
      }
      const d = next - best;
      const e = step(0.04, 0.14, d);
      const face = a.n.fbm(u, v, 20, 3, 4);
      o.h = e * (0.75 + (id - 0.5) * 0.3 * a.r + (face - 0.5) * 0.12);
      o.t = clamp(id * 0.8 + (face - 0.5) * 0.4);
      o.g = 1 - e;
      o.s = 0.35;
    },
  ),
  marble: K(
    '大理石',
    'stone',
    ['#ece8e1', '#cfc8bf', '#6f6a6b'],
    ['底', '底的雲', '紋'],
    [4, 8, 10],
    (o, u, v, a) => {
      const w = a.n.fbm(u, v, a.c, 5, 3) - 0.5;
      const w2 = a.n.fbm(u, v, a.c, 5, 33) - 0.5;
      const vein = a.n.ridge(u + w * 0.22, v + w2 * 0.22, a.c, 4, 11);
      const thin = a.n.ridge(u - w2 * 0.16, v + w * 0.2, a.c * 2, 3, 17);
      o.g = clamp(step(0.93, 1, vein) * 0.85 + step(0.955, 1, thin) * 0.4) * (0.4 + a.r * 0.6);
      o.t = clamp(a.n.fbm(u, v, a.c, 5, 5) * 1.6 - 0.4);
      o.h = 0.6 - o.g * 0.1;
      o.s = 0.92;
    },
  ),
  concrete: K(
    '水泥',
    'stone',
    ['#a8a7a3', '#8a8986', '#5a5957'],
    ['淺的', '深的', '坑'],
    [5, 18, 45],
    (o, u, v, a) => {
      const big = a.n.fbm(u, v, a.c, 5, 2);
      const fine = a.n.fbm(u, v, 64, 2, 5);
      const c = a.n.cell(u, v, 26, 6, 1);
      const hole = c.id > 1 - a.r * 0.5 ? 1 - step(0.06, 0.16 + c.id * 0.05, c.f1) : 0;
      o.t = clamp(big * 1.6 - 0.3 + (fine - 0.5) * 0.5);
      o.g = hole * 0.7;
      o.h = 0.7 + (big - 0.5) * 0.2 + (fine - 0.5) * 0.14 - hole * 0.6;
      o.s = 0.1;
    },
  ),
  sandstone: K(
    '砂岩層',
    'stone',
    ['#d2a873', '#a87850', '#7b5238'],
    ['淺的', '深的', '暗層'],
    [7, 45, 60],
    (o, u, v, a) => {
      const bend = (a.n.fbm(u, v, 3, 4, 2) - 0.5) * 0.22 * (0.3 + a.r);
      const y = (((v + bend) % 1) + 1) % 1;
      const line = a.n.soft(0, y, 1, 3, a.c * 2);
      const thin = a.n.soft(0, y, 1, 4, a.c * 7);
      const fine = a.n.fbm(u, v, 48, 2, 5);
      o.t = clamp(line * 1.3 - 0.15 + (fine - 0.5) * 0.4);
      o.g = step(0.7, 0.95, thin) * 0.6;
      o.h = 0.45 + line * 0.4 + (thin - 0.5) * 0.22 + (fine - 0.5) * 0.12;
    },
  ),
  planks: K(
    '木地板',
    'wood',
    ['#b08153', '#7c5434', '#2a1b12'],
    ['淺的', '深的', '縫'],
    [7, 35, 40],
    (o, u, v, a) => {
      const row = Math.floor(v * a.c);
      const shift = a.n.at(row, 1, 2);
      const cols = 2;
      const x = u * cols + shift;
      const col = ((Math.floor(x) % cols) + cols) % cols;
      const id = a.n.at(col, row, 5);
      const dy = v * a.c - row;
      const dx = x - Math.floor(x);
      const d = Math.min(Math.min(dy, 1 - dy), (Math.min(dx, 1 - dx) * a.c) / cols);
      const e = step(0.015, 0.06, d);
      o.h = wood(o, u, v, id, a, 'u') * e + (id - 0.5) * 0.12 * a.r * e;
      const nail =
        Math.hypot((Math.min(dx, 1 - dx) * a.c) / cols - 0.14, Math.abs(dy - 0.5) - 0.28) < 0.035;
      o.g = Math.max(1 - e, nail ? 0.8 : 0);
      if (nail) o.h -= 0.12;
      o.k = 0.82 + id * 0.36;
      o.s = 0.25;
    },
  ),
  parquet: K(
    '拼花木地板',
    'wood',
    ['#b98a58', '#8a5d38', '#33210f'],
    ['淺的', '深的', '縫'],
    [8, 25, 20],
    (o, u, v, a) => {
      const n = even(a.c);
      const x = u * n;
      const y = v * n;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      const turn = (cx + cy) % 2 === 1;
      const p = turn ? x - cx : y - cy;
      const strip = Math.floor(p * 4);
      const id = a.n.at(cx * 4 + strip, cy, 8);
      const fx = x - cx;
      const fy = y - cy;
      const d = Math.min(p * 4 - strip, strip + 1 - p * 4, Math.min(fx, 1 - fx, fy, 1 - fy) * 4);
      const e = step(0.03, 0.12, d);
      o.h = wood(o, u, v, id, a, turn ? 'v' : 'u') * e;
      o.g = 1 - e;
      o.k = 0.84 + id * 0.32;
      o.s = 0.55;
    },
  ),
  bark: K(
    '樹皮',
    'wood',
    ['#8a6a4c', '#59422f', '#241a13'],
    ['淺的', '深的', '縫'],
    [9, 90, 60],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 5, 4, 2) - 0.5) * 0.14 * (0.4 + a.r);
      const c = a.n.cell(u + w, v, a.c, 3, 0.9, Math.max(1, Math.round(a.c / 3)));
      const d = c.f2 - c.f1;
      const { id } = c;
      const fine = a.n.fbm(u, v, 40, 3, 4, 10);
      const e = step(0.02, 0.4, d);
      o.h = e * 0.75 + (fine - 0.5) * 0.4;
      o.t = clamp(0.35 + id * 0.3 + (fine - 0.5) * 1.2);
      o.g = 1 - step(0.02, 0.2, d);
    },
  ),
  bamboo: K(
    '竹片',
    'wood',
    ['#c7b06a', '#93803f', '#3d3319'],
    ['淺的', '深的', '縫'],
    [10, 60, 30],
    (o, u, v, a) => {
      const x = u * a.c;
      const col = Math.floor(x);
      const fx = x - col - 0.5;
      const id = a.n.at(col, 0, 3);
      const joint = v * 3 + id;
      const j = Math.abs(joint - Math.round(joint));
      const round = Math.sqrt(clamp(1 - (fx * 2.06) ** 2));
      const fibre = a.n.fbm(u, v, a.c * 14, 2, 5, 3);
      o.h = round * 0.85 + (1 - step(0.012, 0.03, j)) * 0.12;
      o.t = clamp(id * 0.4 + (fibre - 0.4) * 0.9 + (1 - step(0.01, 0.05, j)) * 0.5);
      o.g = 1 - step(0.02, 0.3, round);
      o.k = 0.9 + id * 0.2;
      o.s = 0.5;
    },
  ),
  steel: K(
    '鋼板',
    'metal',
    ['#9ba3ab', '#747c85', '#2e3338'],
    ['淺的', '深的', '縫'],
    [3, 35, 30],
    (o, u, v, a) => {
      const b = bricks(u, v, a.c, a.c, 0, a.n);
      const e = step(0.008, 0.022, b.d);
      const brush = a.n.fbm(u, v, 4, 2, 3, 220);
      const cloud = a.n.fbm(u, v, 5, 4, 6);
      const rx = Math.min(b.x, 1 - b.x);
      const ry = Math.min(b.y, 1 - b.y);
      const q = Math.hypot(rx - 0.07, ry - 0.07);
      const mid = Math.min(Math.hypot(rx - 0.07, b.y - 0.5), Math.hypot(ry - 0.07, b.x - 0.5));
      const bolt = Math.sqrt(clamp(1 - (Math.min(q, mid) / 0.028) ** 2));
      o.h = e * 0.6 + (brush - 0.5) * 0.05 + bolt * 0.4;
      o.t = clamp(cloud * 1.2 - 0.2 + (brush - 0.5) * 0.7 * (0.4 + a.r) + b.id * 0.2);
      o.g = 1 - e;
      o.s = 0.7;
      o.m = 1;
    },
  ),
  tread: K(
    '防滑鋼板',
    'metal',
    ['#a2a8ad', '#7b8288', '#50565c'],
    ['淺的', '深的', '底'],
    [10, 60, 30],
    (o, u, v, a) => {
      const n = even(a.c);
      const x = u * n;
      const y = v * n;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      const s = (cx + cy) % 2 ? 1 : -1;
      const dx = x - cx - 0.5;
      const dy = y - cy - 0.5;
      const p = (dx + dy * s) * Math.SQRT1_2;
      const q = (dy - dx * s) * Math.SQRT1_2;
      const lens = 1 - ((p / 0.52) ** 2 + (q / 0.13) ** 2);
      const cloud = a.n.fbm(u, v, 6, 4, 3);
      o.h = 0.25 + step(0, 0.55, lens) * 0.6 + (cloud - 0.5) * 0.06;
      o.t = clamp(cloud * 1.5 - 0.4);
      o.g = lens > 0 ? 0 : 0.4;
      o.s = 0.65;
      o.m = 1;
    },
  ),
  rust: K(
    '鏽鐵',
    'metal',
    ['#a8552a', '#5f3220', '#7d8287'],
    ['鏽', '深的鏽', '沒鏽的鐵'],
    [4, 45, 65],
    (o, u, v, a) => {
      const w = a.n.fbm(u, v, a.c, 5, 2);
      const fine = a.n.fbm(u, v, 40, 3, 5);
      const bare =
        1 - step(0.4 - (1 - a.r) * 0.16, 0.5 - (1 - a.r) * 0.12, w + (fine - 0.5) * 0.18);
      const pit = a.n.fbm(u, v, 22, 3, 9);
      o.g = bare;
      o.t = clamp(a.n.fbm(u, v, a.c * 3, 4, 12) * 1.8 - 0.45);
      o.h = bare ? 0.45 + (1 - bare) * 0.2 : 0.55 + (pit - 0.5) * 0.7 + (fine - 0.5) * 0.3;
      o.s = bare * 0.6;
      o.m = bare;
    },
  ),
  panel: K(
    '科幻面板',
    'metal',
    ['#69737f', '#4a525d', '#1b1f25'],
    ['淺的', '深的', '縫'],
    [3, 55, 35],
    (o, u, v, a) => {
      /* 每一大格再切成大小不同的板子 */
      let x = u * a.c;
      let y = v * a.c;
      let ix = Math.floor(x);
      let iy = Math.floor(y);
      x -= ix;
      y -= iy;
      let k = 1;
      let w = 1;
      let h = 1;
      let d = 9;
      for (let i = 0; i < 4; i++) {
        const r = a.n.at(ix, iy, 60 + i);
        if (i > 1 && r < 0.3) break;
        const at = 0.3 + a.n.at(ix, iy, 70 + i) * 0.4;
        if (w > h * (0.8 + r * 0.5)) {
          const low = x < at;
          x = low ? x / at : (x - at) / (1 - at);
          w *= low ? at : 1 - at;
          ix = ix * 2 + (low ? 0 : 1) + 31;
        } else {
          const low = y < at;
          y = low ? y / at : (y - at) / (1 - at);
          h *= low ? at : 1 - at;
          iy = iy * 2 + (low ? 0 : 1) + 57;
        }
        k++;
      }
      d = Math.min(Math.min(x, 1 - x) * w, Math.min(y, 1 - y) * h);
      const id = a.n.at(ix, iy, 80);
      const e = step(0.008, 0.02, d);
      const level = 0.45 + id * 0.45;
      const vent = id > 0.7 && w > 0.2 && h > 0.2 && d > 0.05;
      const slot = vent && (y * h * 24) % 1 < 0.45 ? 1 : 0;
      const lamp = id < 0.14 && d > Math.min(w, h) * 0.3 ? 1 : 0;
      const wear = a.n.fbm(u, v, 12, 4, 3);
      o.h = e * (level - slot * 0.3) + (wear - 0.5) * 0.04;
      o.t = clamp(id * 0.9 + (wear - 0.5) * 0.5 * a.r);
      o.g = Math.max(1 - e, slot * 0.8);
      o.k = 0.9 + ((k * 7) % 5) * 0.04;
      o.e = lamp;
      o.s = 0.5;
      o.m = 0.8;
    },
  ),
  chain: K(
    '鎖子甲',
    'metal',
    ['#a9adb2', '#6a6f76', '#17191c'],
    ['淺的', '深的', '底'],
    [16, 85, 25],
    (o, u, v, a) => {
      const n = even(a.c);
      let h = 0;
      let t = 0;
      for (let k = 0; k < 2; k++) {
        const x = u * n + k * 0.5;
        const y = v * n + k * 0.5;
        const dx = x - Math.floor(x) - 0.5;
        const dy = y - Math.floor(y) - 0.5;
        const ring = 1 - ((Math.hypot(dx, dy) - 0.4) / 0.14) ** 2;
        if (ring > 0) {
          /* 一圈壓一圈：一半在上、一半在下 */
          const z = Math.sqrt(ring) * 0.5 + 0.35 + (k ? dy : -dy) * 0.4;
          if (z > h) {
            h = z;
            t = a.n.at(Math.floor(x) % n, Math.floor(y) % n, k);
          }
        }
      }
      o.h = h;
      o.t = t;
      o.g = h > 0 ? 0 : 1;
      o.s = 0.75;
      o.m = 1;
    },
  ),
  gold: K(
    '雕花金屬',
    'metal',
    ['#d9b25a', '#8d6526', '#3c2811'],
    ['亮的', '暗的', '底'],
    [4, 75, 25],
    (o, u, v, a) => {
      const x = u * a.c;
      const y = v * a.c;
      const dx = x - Math.floor(x) - 0.5;
      const dy = y - Math.floor(y) - 0.5;
      const r = Math.hypot(dx, dy);
      const th = Math.atan2(dy, dx);
      const petal = 0.27 + 0.1 * Math.cos(th * 8);
      const rose = Math.sqrt(clamp(1 - r / petal)) * 0.8;
      const ring = 1 - step(0.012, 0.035, Math.abs(r - 0.42));
      const cx = 0.5 - Math.abs(dx);
      const cy = 0.5 - Math.abs(dy);
      const q = Math.hypot(cx, cy);
      const corner =
        Math.sqrt(clamp(1 - q / (0.17 + 0.05 * Math.cos(Math.atan2(cy, cx) * 8)))) * 0.7;
      const bud = Math.sqrt(clamp(1 - (r / 0.07) ** 2)) * 0.25;
      const wear = a.n.fbm(u, v, 16, 4, 3);
      o.h = Math.max(0.15, rose + bud, ring * 0.55, corner) + (wear - 0.5) * 0.08 * a.r;
      o.t = clamp(1 - o.h * 1.2 + (wear - 0.5) * 0.5);
      o.g = o.h < 0.2 ? 0.6 : 0;
      o.s = 0.75;
      o.m = 1;
    },
  ),
  dirt: K(
    '泥土',
    'nature',
    ['#8f6d4b', '#5f452f', '#b3a48d'],
    ['淺的', '深的', '小石頭'],
    [5, 50, 70],
    (o, u, v, a) => {
      const big = a.n.fbm(u, v, a.c, 6, 2);
      const fine = a.n.fbm(u, v, 48, 2, 5);
      const c = a.n.cell(u, v, 22, 7, 1);
      const stone = c.id > 1 - 0.4 * a.r ? Math.sqrt(clamp(1 - c.f1 / (0.16 + c.id * 0.12))) : 0;
      o.t = clamp(big * 2 - 0.55 + (fine - 0.5) * 0.7);
      o.g = stone > 0 ? 0.85 : 0;
      o.h = 0.3 + big * 0.4 + (fine - 0.5) * 0.24 + stone * 0.45;
    },
  ),
  grass: K(
    '草地',
    'nature',
    ['#7f9c45', '#4c6d2e', '#2f4420'],
    ['亮的草', '暗的草', '底'],
    [6, 60, 60],
    (o, u, v, a) => {
      /* 一根一根的草：好幾層短線，上面的蓋住下面的 */
      const patch = a.n.fbm(u, v, a.c, 4, 2);
      let h = 0;
      let t = 0.8;
      for (let k = 0; k < 9; k++) {
        const fx = 22;
        const fy = 7;
        const x = u * fx + a.n.at(k, 9, 4) * fx;
        const col = Math.floor(x);
        const cx = ((col % fx) + fx) % fx;
        const y = v * fy + a.n.at(cx, k, 5) * fy;
        const row = Math.floor(y);
        const id = a.n.at(cx, ((row % fy) + fy) % fy, 20 + k);
        const down = y - row;
        const lean = (id * 7.3) % 1;
        const side = x - col - 0.5 - (lean - 0.5) * (1 - down) * 0.75 * (0.5 + a.r);
        const wide = 0.2 * Math.sqrt(down) * (0.6 + id * 0.6);
        if (Math.abs(side) < wide) {
          const z = 0.2 + (1 - down) * 0.5 + k * 0.03 + id * 0.12 - Math.abs(side / wide) * 0.12;
          if (z > h) {
            h = z;
            t = 0.95 - (1 - down) * 0.75 - (id - 0.5) * 0.6;
          }
        }
      }
      o.h = h || 0.1;
      o.t = clamp(t * 0.7 + (patch - 0.35) * 0.9);
      o.g = h ? 0 : 0.8;
      o.k = 0.92 + patch * 0.16;
    },
  ),
  sand: K(
    '沙',
    'nature',
    ['#e0c68f', '#c09f66', '#a98650'],
    ['亮的', '暗的', '溝'],
    [9, 45, 45],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 3, 3, 2) - 0.5) * 0.3 * (0.3 + a.r);
      const wave = Math.sin((v + w) * 6.2832 * a.c + a.n.soft(u, v, 4, 6) * 2);
      const fine = a.n.at(Math.floor(u * 512), Math.floor(v * 512), 3);
      o.h = 0.5 + wave * 0.28 * (wave > 0 ? 0.8 : 1) + (fine - 0.5) * 0.06;
      o.t = clamp(0.5 - wave * 0.4 + (fine - 0.5) * 0.5);
      o.g = step(0.6, 1, -wave) * 0.3;
    },
  ),
  snow: K(
    '雪地',
    'nature',
    ['#f4f8fb', '#cfdde9', '#a9c0d4'],
    ['亮的', '影子', '凹處'],
    [4, 40, 40],
    (o, u, v, a) => {
      const big = a.n.fbm(u, v, a.c, 4, 2);
      const fine = a.n.fbm(u, v, 40, 3, 4);
      o.h = big * 0.9 + (fine - 0.5) * 0.14 * a.r;
      o.t = clamp(1.2 - big * 1.9 + (fine - 0.5) * 0.3);
      o.g = step(0.62, 0.8, 1 - big) * 0.6;
      o.s = 0.25 + (a.n.at(Math.floor(u * 400), Math.floor(v * 400), 6) > 0.985 ? 0.7 : 0);
    },
  ),
  ice: K(
    '冰',
    'nature',
    ['#cbe6ef', '#86bcd2', '#f3fbff'],
    ['亮的', '深的', '裂紋'],
    [4, 20, 40],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 5, 4, 2) - 0.5) * 0.12;
      const c = a.n.cell(u + w, v - w, a.c, 3, 1);
      const crack = 1 - step(0.004, 0.035, c.f2 - c.f1);
      const c2 = a.n.cell(u - w, v + w, a.c * 3, 5, 1);
      const thin = 1 - step(0.004, 0.05, c2.f2 - c2.f1);
      const deep = a.n.fbm(u, v, a.c, 5, 8);
      o.t = clamp(deep * 1.9 - 0.45);
      o.g = clamp(crack * 0.85 + thin * 0.3 * a.r * 2);
      o.h = 0.6 - crack * 0.35 - thin * 0.1 + (deep - 0.5) * 0.12;
      o.s = 0.95;
    },
  ),
  water: K(
    '水面',
    'nature',
    ['#3f8fae', '#1d5873', '#d5f1f5'],
    ['亮的', '深的', '反光'],
    [6, 35, 50],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, a.c, 3, 2) - 0.5) * 0.2 * (0.4 + a.r);
      const w2 = (a.n.fbm(u, v, a.c, 3, 12) - 0.5) * 0.2 * (0.4 + a.r);
      const c = a.n.cell(u + w, v + w2, a.c, 3, 0.9);
      const net = 1 - step(0, 0.16, c.f2 - c.f1);
      const deep = a.n.fbm(u, v, 3, 4, 7);
      o.t = clamp(deep * 1.5 - 0.2);
      o.g = net * 0.6;
      o.h = 0.35 + c.f1 * 0.5 + (deep - 0.5) * 0.2;
      o.s = 1;
    },
  ),
  lava: K(
    '熔岩',
    'nature',
    ['#4a3a38', '#241a1c', '#ff7a1f'],
    ['淺的殼', '深的殼', '岩漿'],
    [5, 80, 60],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 6, 4, 2) - 0.5) * 0.18 * (0.4 + a.r);
      const c = a.n.cell(u + w, v - w, a.c, 3, 1);
      const d = c.f2 - c.f1;
      const face = a.n.fbm(u, v, 18, 4, 5);
      const e = step(0.05, 0.22, d + (face - 0.5) * 0.12);
      o.h = e * (0.6 + c.id * 0.2) + (face - 0.5) * 0.35 * e;
      o.t = clamp(face * 1.6 - 0.4 + c.id * 0.2);
      o.g = 1 - e;
      o.e = (1 - e) * (0.65 + (1 - step(0, 0.09, d)) * 0.35);
    },
  ),
  weave: K(
    '麻布',
    'cloth',
    ['#cdbd9b', '#9c8b69', '#5d5037'],
    ['亮的', '暗的', '底'],
    [28, 60, 50],
    (o, u, v, a) => {
      const n = even(a.c);
      const x = u * n;
      const y = v * n;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      const over = (cx + cy) % 2 === 0;
      const dx = x - cx - 0.5;
      const dy = y - cy - 0.5;
      const id = over ? a.n.at(cy, 1, 3) : a.n.at(cx, 2, 3);
      const p = over ? dy : dx;
      const q = over ? dx : dy;
      const thread = Math.sqrt(clamp(1 - (p / (0.4 + id * 0.1 * a.r)) ** 2));
      const lift = Math.cos(q * Math.PI);
      const fibre = over ? a.n.soft(u, v, n * 2, 5, n * 10) : a.n.soft(u, v, n * 10, 5, n * 2);
      o.h = thread * (0.4 + lift * 0.5);
      o.t = clamp(0.6 - lift * 0.4 + (fibre - 0.5) * 0.8 + (id - 0.5) * a.r * 0.5);
      o.g = 1 - step(0, 0.4, thread);
    },
  ),
  denim: K(
    '斜紋布',
    'cloth',
    ['#5b7698', '#33486a', '#c8d2dd'],
    ['亮的', '暗的', '白紗'],
    [36, 45, 45],
    (o, u, v, a) => {
      const n = even(a.c);
      const x = u * n;
      const y = v * n;
      const d = (x + y) % 2;
      const s = Math.sin(d * Math.PI);
      const fibre = a.n.soft(u, v, n * 2, 5, n * 4);
      const cloud = a.n.fbm(u, v, 5, 4, 7);
      const white = a.n.at(Math.floor(x) % n, Math.floor(y * 2) % (n * 2), 6);
      o.h = 0.4 + Math.abs(s) * 0.4 + (fibre - 0.5) * 0.2;
      o.t = clamp(0.7 - Math.abs(s) * 0.55 + (cloud - 0.5) * (0.4 + a.r) + (fibre - 0.5) * 0.4);
      o.g = white > 0.86 && Math.abs(s) < 0.6 ? 0.45 : 0;
    },
  ),
  leather: K(
    '皮革',
    'cloth',
    ['#8a5a38', '#5f3a24', '#2c1a11'],
    ['亮的', '暗的', '紋'],
    [26, 50, 45],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 9, 3, 2) - 0.5) * 0.06;
      const c = a.n.cell(u + w, v + w, a.c, 3, 0.9);
      const d = c.f2 - c.f1;
      const big = a.n.fbm(u, v, 4, 4, 5);
      const e = step(0, 0.32, d);
      o.h = e * 0.55 + big * 0.35;
      o.t = clamp(1.05 - big * 1.4 + (c.id - 0.5) * 0.3);
      o.g = (1 - step(0, 0.14, d)) * 0.7;
      o.s = 0.45;
    },
  ),
  tatami: K(
    '榻榻米',
    'cloth',
    ['#c6bd7d', '#9d9556', '#6c6a3a'],
    ['亮的', '暗的', '溝'],
    [40, 45, 30],
    (o, u, v, a) => {
      const n = even(a.c);
      const y = v * n;
      const row = Math.floor(y);
      const dy = y - row - 0.5;
      const x = u * even(n * 0.35) + (row % 2) * 0.5;
      const dx = Math.abs(x - Math.floor(x) - 0.5);
      const id = a.n.at(row, 3, 5);
      const round = Math.sqrt(clamp(1 - (dy * 2.05) ** 2));
      const fibre = a.n.soft(u, v, 12, 5, n * 4);
      o.h = round * (0.55 + step(0.02, 0.16, dx) * 0.4);
      o.t = clamp(0.35 + (id - 0.5) * 0.7 * (0.4 + a.r) + (fibre - 0.5) * 0.7);
      o.g = Math.max(1 - step(0, 0.5, round), (1 - step(0.01, 0.08, dx)) * 0.6);
    },
  ),
  carpet: K(
    '地毯',
    'cloth',
    ['#8c2f3a', '#64202c', '#d0a55a'],
    ['底', '底的暗處', '花紋'],
    [4, 35, 60],
    (o, u, v, a) => {
      const x = u * a.c;
      const y = v * a.c;
      const dx = Math.abs(x - Math.floor(x) - 0.5);
      const dy = Math.abs(y - Math.floor(y) - 0.5);
      const r = Math.hypot(dx, dy);
      const th = Math.atan2(dy, dx);
      const flower = Math.abs(r - 0.17 - 0.06 * Math.cos(th * 8)) < 0.018 || r < 0.05;
      const lattice = Math.abs(dx + dy - 0.5) < 0.028;
      const knot = Math.hypot(0.5 - dx, dy) < 0.075 || Math.hypot(dx, 0.5 - dy) < 0.075;
      const tuft = a.n.at(Math.floor(u * 256), Math.floor(v * 256), 4);
      const cloud = a.n.fbm(u, v, 5, 3, 6);
      const on = flower || lattice || knot;
      o.g = on ? 0.85 + (tuft - 0.5) * 0.3 : 0;
      o.t = clamp((tuft - 0.5) * 0.9 + 0.35 + (cloud - 0.5) * a.r);
      o.h = 0.4 + tuft * 0.3 + (on ? 0.22 : 0);
    },
  ),
  paper: K(
    '羊皮紙',
    'cloth',
    ['#e8d5a9', '#c9a972', '#8a6638'],
    ['紙', '舊的', '斑'],
    [3, 14, 60],
    (o, u, v, a) => {
      const big = a.n.fbm(u, v, a.c, 5, 2);
      const fine = a.n.fbm(u, v, 60, 2, 5);
      const fibre = a.n.fbm(u, v, 12, 2, 8, 70);
      const spot = step(0.66, 0.85, a.n.fbm(u, v, a.c * 3, 4, 11));
      o.t = clamp(big * 2 - 0.65 + (fine - 0.5) * 0.3);
      o.g = spot * 0.35 * (0.4 + a.r);
      o.h = 0.5 + (fine - 0.5) * 0.3 + (fibre - 0.5) * 0.3 + (big - 0.5) * 0.4;
    },
  ),
  shingle: K(
    '屋瓦',
    'odd',
    ['#8f4a3b', '#653026', '#23120f'],
    ['淺的', '深的', '縫'],
    [10, 85, 45],
    (o, u, v, a) => {
      const n = even(a.c);
      let h = 0;
      let t = 0;
      let id = 0;
      /* 由下往上蓋：上一排的下緣壓在下一排上面 */
      for (let j = 0; j <= 1; j++) {
        const y = v * n + j;
        const row = Math.floor(y);
        const fy = y - row;
        const x = u * n + (row % 2) * 0.5;
        const col = Math.floor(x);
        const dx = x - col - 0.5;
        const len = j ? 1 + fy : fy;
        const end = 1.18 - (dx * 1.9) ** 2 * 0.3;
        if (len > end || (j && fy > 0.2)) continue;
        const z = 0.35 + (len / 1.2) * 0.5 + (0.25 - dx * dx) * 0.4;
        const edge = step(0, 0.05, 0.5 - Math.abs(dx));
        if (z * edge >= h) {
          h = z * edge;
          id = a.n.at(((col % n) + n) % n, ((row % n) + n) % n, 4);
          t = edge;
        }
      }
      const face = a.n.fbm(u, v, 20, 3, 5);
      o.h = h + (face - 0.5) * 0.08 + (id - 0.5) * 0.1 * a.r;
      o.t = clamp(id * 0.7 + (face - 0.5) * 0.8 + 0.1);
      o.g = 1 - t;
      o.k = 0.85 + id * 0.3;
      o.s = 0.3;
    },
  ),
  scales: K(
    '龍鱗',
    'odd',
    ['#4f8a6c', '#23503f', '#0f231c'],
    ['亮的', '暗的', '縫'],
    [10, 90, 40],
    (o, u, v, a) => {
      const n = even(a.c);
      let best = -1;
      /* 半排錯開的圓片，下面的壓在上面的上面 */
      let id = 0;
      let rr = 0;
      const ry = Math.floor(v * n * 2);
      for (let j = 2; j >= -1; j--) {
        const r = ry + j;
        const off = (((r % 2) + 2) % 2) * 0.5;
        const col = Math.round(u * n - off);
        const dx = u * n - off - col;
        const dy = v * n - r / 2;
        const d = Math.hypot(dx, dy * 0.8) / 0.6;
        if (d < 1 && dy < 0.75) {
          const z = 0.9 - j * 0.12 + dy * 0.35 - d * d * 0.3 + (Math.abs(dx) < 0.035 ? 0.06 : 0);
          if (z > best) {
            best = z;
            rr = d;
            id = a.n.at(((col % n) + n) % n, ((r % (n * 2)) + n * 2) % (n * 2), 4);
          }
        }
      }
      const face = a.n.fbm(u, v, 24, 3, 5);
      o.h = clamp(best * 0.75) + (face - 0.5) * 0.06;
      o.t = clamp(rr * 0.9 + (id - 0.5) * 0.5 * (0.4 + a.r) + (face - 0.5) * 0.3);
      o.g = step(0.86, 1, rr) * 0.8;
      o.s = 0.75;
    },
  ),
  flesh: K(
    '血肉',
    'odd',
    ['#b2473f', '#6d1f27', '#e8a795'],
    ['肉', '深處', '筋'],
    [6, 90, 50],
    (o, u, v, a) => {
      const w = (a.n.fbm(u, v, 5, 4, 2) - 0.5) * 0.3 * (0.4 + a.r);
      const w2 = (a.n.fbm(u, v, 5, 4, 12) - 0.5) * 0.3 * (0.4 + a.r);
      const c = a.n.cell(u + w, v + w2, a.c, 3, 1);
      const lump = 1 - c.f1;
      const vein = step(0.9, 0.99, a.n.ridge(u + w2 * 0.6, v + w * 0.6, a.c, 3, 7));
      const fine = a.n.fbm(u, v, 30, 3, 5);
      o.h = lump * 0.7 + vein * 0.22 + (fine - 0.5) * 0.12;
      o.t = clamp(1.3 - lump * 1.35 + (fine - 0.5) * 0.5);
      o.g = vein * 0.6;
      o.s = 0.85;
    },
  ),
  crystal: K(
    '水晶',
    'odd',
    ['#c9a6ee', '#6a3fa6', '#f4e9ff'],
    ['亮的', '暗的', '稜線'],
    [6, 85, 60],
    (o, u, v, a) => {
      const c = a.n.cell(u, v, a.c, 3, 0.6 + a.r * 0.4);
      const d = c.f2 - c.f1;
      /* 每一顆一個斜面 */
      const th = c.id * 6.2832;
      const sector = Math.round((Math.atan2(c.dy, c.dx) - th) / 1.0472);
      const face = Math.sin(sector * 2.4 + c.id * 20);
      o.h = clamp(1 - c.f1 * 1.05 + face * 0.05);
      o.t = clamp(0.45 + face * 0.4 + c.f1 * 0.35);
      o.g = 1 - step(0.01, 0.05, d);
      o.k = 0.85 + c.id * 0.3;
      o.s = 0.95;
      o.e = 0.12 * c.id;
    },
  ),
  circuit: K(
    '電路板',
    'odd',
    ['#1f6b4a', '#14503a', '#d8b45a'],
    ['板子', '暗的', '銅線'],
    [14, 25, 40],
    (o, u, v, a) => {
      const n = a.c;
      const x = u * n;
      const y = v * n;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      const dx = x - cx - 0.5;
      const dy = y - cy - 0.5;
      const go = (i: number, j: number, k: number) =>
        a.n.at(((i % n) + n) % n, ((j % n) + n) % n, k) > 0.62 - a.r * 0.2;
      const right = go(cx, cy, 1);
      const left = go(cx - 1, cy, 1);
      const down = go(cx, cy, 2);
      const up = go(cx, cy - 1, 2);
      let d = 9;
      if (right && dx > 0) d = Math.min(d, Math.abs(dy));
      if (left && dx < 0) d = Math.min(d, Math.abs(dy));
      if (down && dy > 0) d = Math.min(d, Math.abs(dx));
      if (up && dy < 0) d = Math.min(d, Math.abs(dx));
      const ways = +right + +left + +down + +up;
      const r = Math.hypot(dx, dy);
      if (ways) d = Math.min(d, r);
      const pad = ways === 1 ? r - 0.16 : 9;
      const line = Math.max(1 - step(0.08, 0.12, d), 1 - step(0.06, 0.1, pad));
      const hole = ways === 1 && r < 0.09;
      const fine = a.n.fbm(u, v, 30, 2, 5);
      o.t = clamp((fine - 0.5) * 0.9 + 0.4);
      o.g = hole ? 0 : line;
      o.k = hole ? 0.25 : 1;
      o.h = hole ? 0 : 0.4 + line * 0.3 + (fine - 0.5) * 0.05;
      o.s = 0.45 + line * 0.3;
      o.m = line;
    },
  ),
} satisfies Record<string, Kind>;
export type KindId = keyof typeof KIND;
export const KIND_IDS = Object.keys(KIND) as KindId[];
export const kindOf = (id: KindId): Kind => KIND[id];
