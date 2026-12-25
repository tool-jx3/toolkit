/**
 * 給遊戲用的輕量模型：每一束做成一片帶透明貼圖的髮片，或一根實心的髮束。
 * 貼圖是把那一束真的髮絲攤平畫上去的，所以和髮絲的顏色、疏密一樣。
 */
import type { Fibers } from './finish';
import { bundle, type Strands } from './solve/groom';

export const SHELLS = ['card', 'tube'] as const;
export type ShellKind = (typeof SHELLS)[number];
export interface ShellOptions {
  kind: ShellKind;
  /** 大約幾束 */
  count: number;
  /** 一束從根到尾幾格 */
  rows: number;
}
export interface Shell {
  kind: ShellKind;
  pos: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  idx: Uint32Array;
  locks: number;
  /** 貼圖切成幾欄幾列 */
  cols: number;
  lines: number;
  /** 每一根屬於哪一格、每一點在格子裡的左右（0～1） */
  cell: Uint16Array;
  across: Float32Array;
}

/** 照顏色設定算出每一點的顏色（0～1），和畫面一樣 */
export type Tint = (parent: number, luck: number, lock: number, t: number, j: number) => number[];

const SIDES = 8;
/** 圓管的粗細：根部收一點、尾端變尖 */
const tubeAt = (t: number): number =>
  (0.75 + 0.25 * Math.min(1, t / 0.15)) * (1 - Math.max(0, (t - 0.55) / 0.45) ** 1.6 * 0.94);

export function makeShell(s: Strands, f: Fibers, o: ShellOptions): Shell {
  const N = s.points;
  const { lock, lead } = bundle(s.pos, s.n, N, s.piece, 1, 3, o.count);
  const G = lead.length;
  const R = Math.max(4, Math.min(N, o.rows));
  /* 每一束的成員；亂翹的不算 */
  const members: number[][] = Array.from({ length: G }, () => []);
  const cell = new Uint16Array(f.n);
  for (let i = 0; i < f.n; i++) {
    const g = lock[f.parent[i]!]!;
    cell[i] = g;
    if (!f.stray[i]) members[g]!.push(i);
  }
  const across = new Float32Array(f.n * N).fill(-1);
  const cols = Math.max(1, Math.ceil(Math.sqrt(G * 1.7)));
  const lines = Math.max(1, Math.ceil(G / cols));
  const tube = o.kind === 'tube';
  const wide = tube ? SIDES : 3;
  const pos: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  const mid = new Float32Array(N * 3);
  const up = new Float32Array(N * 3);
  const half = new Float32Array(N);
  const high = new Float32Array(N);
  const bend = new Float32Array(N * 3);
  for (let g = 0; g < G; g++) {
    const own = members[g]!;
    if (own.length < 2) continue;
    mid.fill(0);
    up.fill(0);
    for (const i of own)
      for (let j = 0; j < N; j++)
        for (let k = 0; k < 3; k++) {
          mid[j * 3 + k]! += f.pos[(i * N + j) * 3 + k]! / own.length;
          up[j * 3 + k]! += s.normal[(f.parent[i]! * N + j) * 3 + k]!;
        }
    const B = new Float32Array(N * 3);
    const U = new Float32Array(N * 3);
    for (let j = 0; j < N; j++) {
      const a = Math.max(0, j - 1) * 3;
      const b = Math.min(N - 1, j + 1) * 3;
      const t = unit([mid[b]! - mid[a]!, mid[b + 1]! - mid[a + 1]!, mid[b + 2]! - mid[a + 2]!]);
      const n = unit([up[j * 3]!, up[j * 3 + 1]!, up[j * 3 + 2]!]);
      const side = unit(cross(t, n));
      B.set(side, j * 3);
      U.set(unit(cross(side, t)), j * 3);
    }
    /* 往兩旁、往外散開多少 */
    half.fill(0);
    high.fill(0);
    const du = (i: number, j: number, axis: Float32Array): number => {
      const a = (i * N + j) * 3;
      return (
        (f.pos[a]! - mid[j * 3]!) * axis[j * 3]! +
        (f.pos[a + 1]! - mid[j * 3 + 1]!) * axis[j * 3 + 1]! +
        (f.pos[a + 2]! - mid[j * 3 + 2]!) * axis[j * 3 + 2]!
      );
    };
    for (const i of own)
      for (let j = 0; j < N; j++) {
        half[j]! += du(i, j, B) ** 2 / own.length;
        high[j]! += du(i, j, U) ** 2 / own.length;
      }
    for (let j = 0; j < N; j++) {
      half[j] = Math.max(0.014, Math.sqrt(half[j]!) * 2);
      high[j] = Math.max(0.012, Math.sqrt(high[j]!) * 1.7);
    }
    even(half);
    even(high);
    /* 髮片的彎度：左、中、右三段各自平均離中間多高 */
    bend.fill(0);
    if (!tube) {
      const c = new Float32Array(N * 3);
      for (const i of own)
        for (let j = 0; j < N; j++) {
          const w = du(i, j, B) / half[j]!;
          const k = w < -0.45 ? 0 : w > 0.45 ? 2 : 1;
          bend[j * 3 + k]! += du(i, j, U);
          c[j * 3 + k]!++;
        }
      for (let j = 0; j < N * 3; j++) bend[j] = c[j] ? bend[j]! / c[j]! : 0;
      for (let k = 0; k < 3; k++) {
        const v = Float32Array.from({ length: N }, (_, j) => bend[j * 3 + k]!);
        even(v);
        /* 邊緣的彎度多算一點：平均的位置比邊緣靠裡面 */
        for (let j = 0; j < N; j++) bend[j * 3 + k] = v[j]! * (k === 1 ? 1 : 1.35);
      }
    }
    for (const i of own)
      for (let j = 0; j < N; j++) across[i * N + j] = 0.5 + (du(i, j, B) / half[j]!) * 0.5;

    const [cx, cy] = [g % cols, Math.floor(g / cols)];
    const put = (x: number, t: number) => {
      uv.push((cx + 0.04 + 0.92 * x) / cols, (cy + 0.02 + 0.96 * t) / lines);
    };
    const first = pos.length / 3;
    for (let r = 0; r < R; r++) {
      const w = (r / (R - 1)) * (N - 1);
      const j = Math.min(N - 2, Math.floor(w));
      const m = w - j;
      const at = (v: Float32Array, k: number) =>
        v[j * 3 + k]! + (v[j * 3 + 3 + k]! - v[j * 3 + k]!) * m;
      const one = (v: Float32Array) => v[j]! + (v[j + 1]! - v[j]!) * m;
      const t = r / (R - 1);
      const [hw, hh] = [one(half), one(high)];
      const b = [at(B, 0), at(B, 1), at(B, 2)];
      const n = [at(U, 0), at(U, 1), at(U, 2)];
      if (tube) {
        const k0 = tubeAt(t);
        for (let k = 0; k < SIDES; k++) {
          const a = (k / SIDES) * Math.PI * 2;
          const [x, y] = [Math.cos(a), Math.sin(a)];
          for (let q = 0; q < 3; q++)
            pos.push(at(mid, q) + b[q]! * hw * k0 * x + n[q]! * hh * k0 * y);
          normal.push(...unit([0, 1, 2].map((q) => (b[q]! * x) / hw + (n[q]! * y) / hh)));
          put(0.5 + x * 0.5, t);
        }
      } else
        for (let k = 0; k < 3; k++) {
          const x = k - 1;
          const lift = at(bend, k);
          for (let q = 0; q < 3; q++) pos.push(at(mid, q) + b[q]! * hw * x + n[q]! * lift);
          const tilt =
            ((at(bend, 2) - at(bend, 0)) * 0.5 +
              (at(bend, 0) + at(bend, 2) - 2 * at(bend, 1)) * x) /
            hw;
          normal.push(...unit([0, 1, 2].map((q) => n[q]! - b[q]! * tilt)));
          put(k / 2, t);
        }
      if (!r) continue;
      const span = tube ? SIDES : 2;
      for (let k = 0; k < span; k++) {
        const a = first + (r - 1) * wide + k;
        const c = first + (r - 1) * wide + ((k + 1) % wide);
        idx.push(a, a + wide, c, c, a + wide, c + wide);
      }
    }
    if (tube)
      for (const r of [0, R - 1]) {
        /* 兩頭封起來 */
        const o0 = first + r * wide;
        for (let k = 1; k < SIDES - 1; k++)
          if (r) idx.push(o0, o0 + k + 1, o0 + k);
          else idx.push(o0, o0 + k, o0 + k + 1);
      }
  }
  return {
    kind: o.kind,
    pos: Float32Array.from(pos),
    normal: Float32Array.from(normal),
    uv: Float32Array.from(uv),
    idx: Uint32Array.from(idx),
    locks: G,
    cols,
    lines,
    cell,
    across,
  };
}

const cross = (a: number[], b: number[]): number[] => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];
const unit = (v: number[]): number[] => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};
function even(v: Float32Array): void {
  for (let r = 0; r < 3; r++) {
    const c = v.slice();
    for (let j = 0; j < v.length; j++)
      v[j] = c[j]! * 0.5 + (c[Math.max(0, j - 1)]! + c[Math.min(v.length - 1, j + 1)]!) * 0.25;
  }
}

/** 把每一束的髮絲攤平畫成貼圖：顏色與透明度 */
export function paintShell(
  h: Shell,
  s: Strands,
  f: Fibers,
  tint: Tint,
  size: number,
): HTMLCanvasElement {
  const page = () => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('canvas');
    return { c, g };
  };
  const { c, g } = page();
  const mask = page();
  const N = s.points;
  const [w, t] = [size / h.cols, size / h.lines];
  const css = (v: number[], k = 1) =>
    `rgb(${v.map((x) => Math.round(Math.min(1, Math.max(0, x * k)) * 255)).join()})`;
  /* 每一格的底：這一束從根到尾的平均顏色（透明的地方也要有顏色，邊緣才不會有黑邊） */
  const own: number[][] = Array.from({ length: h.locks }, () => []);
  for (let i = 0; i < f.n; i++) if (!f.stray[i]) own[h.cell[i]!]!.push(i);
  g.lineWidth = Math.max(0.8, size / 1700);
  mask.g.strokeStyle = '#fff';
  mask.g.lineWidth = Math.max(1, size / 1300);
  const STOPS = 6;
  own.forEach((list, k) => {
    if (list.length < 2) return;
    const [x0, y0] = [(k % h.cols) * w, Math.floor(k / h.cols) * t];
    const mean = Array.from({ length: STOPS + 1 }, (_, q) => {
      const j = Math.round((q / STOPS) * (N - 1));
      const v = [0, 0, 0];
      const some = list.filter((_, i) => i % Math.ceil(list.length / 24) === 0);
      for (const i of some) {
        const p = f.parent[i]!;
        tint(p, f.luck[i]!, s.lock[p]!, q / STOPS, j).forEach((x, n) => {
          v[n]! += x / some.length;
        });
      }
      return v;
    });
    const ramp = (dark: number) => {
      const l = g.createLinearGradient(0, y0, 0, y0 + t);
      for (const [q, v] of mean.entries()) l.addColorStop(q / STOPS, css(v, dark));
      return l;
    };
    g.fillStyle = ramp(0.72);
    g.fillRect(x0, y0, Math.ceil(w), Math.ceil(t));
    const shades = [0.78, 0.92, 1.04, 1.18].map(ramp);
    for (const o of [g, mask.g]) {
      o.save();
      o.beginPath();
      o.rect(x0, y0, w, t);
      o.clip();
    }
    list.forEach((i, n) => {
      const line = new Path2D();
      /* 太短的髮絲不要全部拉到底：照長度決定畫到哪裡 */
      for (let j = 0; j < N; j++) {
        const x = x0 + (0.04 + 0.92 * h.across[i * N + j]!) * w;
        const y = y0 + (0.02 + 0.96 * (j / (N - 1)) * (0.86 + 0.14 * f.luck[i]!)) * t;
        if (j) line.lineTo(x, y);
        else line.moveTo(x, y);
      }
      g.strokeStyle = shades[n % 4]!;
      g.stroke(line);
      mask.g.stroke(line);
    });
    g.restore();
    mask.g.restore();
  });
  const a = g.getImageData(0, 0, size, size);
  if (h.kind === 'card') {
    const b = mask.g.getImageData(0, 0, size, size);
    for (let i = 0; i < a.data.length; i += 4) a.data[i + 3] = Math.max(10, b.data[i]!);
  }
  g.putImageData(a, 0, 0);
  return c;
}
