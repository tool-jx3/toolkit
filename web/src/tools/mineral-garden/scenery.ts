/**
 * 礦石底下的場景（展示座、浮空島、祭壇、洞窟、雪地、書桌）與石頭，都是用程式疊出來的低面數模型。
 *
 * `sceneryKit` 是自給自足的函式（匯出玩家的 HTML 時用 toString() 放進去），裡面不可以用到函式外面的東西；型別除外。
 * 頂點一筆 10 個數字：位置 3、法線 3、顏色 3（線性）、自己發光的程度 1。
 */
import type { StageKind } from './look';
import type { CrystalKit, Lump, Vec3 } from './solids';

export interface StageMesh {
  data: Float32Array;
  /** 半徑、最低點、最高點（不含礦石） */
  radius: number;
  bottom: number;
  top: number;
}

export function sceneryKit(kit: CrystalKit) {
  const TAU = Math.PI * 2;
  type P = Vec3;
  /** #rrggbb → 線性的三個數字 */
  const rgb = (hex: string): P => {
    const n = Number.parseInt(hex.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2) as P;
  };
  const builder = (seed: number) => {
    const out: number[] = [];
    const rand = kit.random(seed);
    const tri = (a: P, b: P, c: P, col: P, emit = 0, vary = 0.1) => {
      const n = kit.unit(
        kit.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]),
      );
      const k = 1 + (rand() - 0.5) * 2 * vary;
      for (const p of [a, b, c])
        out.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0] * k, col[1] * k, col[2] * k, emit);
    };
    const quad = (a: P, b: P, c: P, d: P, col: P, emit = 0, vary = 0.1) => {
      tri(a, b, c, col, emit, vary);
      tri(a, c, d, col, emit, vary);
    };
    /** 轉出來的形狀：rows 是 [半徑, 高, 顏色]，由上往下 */
    const lathe = (
      at: P,
      rows: readonly (readonly [number, number, string, number?])[],
      sides: number,
      wob = 0,
      vary = 0.1,
      phase = 0,
    ) => {
      const rings = rows.map(([r, y]) =>
        Array.from({ length: sides }, (_, i): P => {
          const a = (i / sides) * TAU + phase;
          const k = r * (1 + (rand() - 0.5) * wob);
          return [
            at[0] + Math.cos(a) * k,
            at[1] + y + (rand() - 0.5) * wob * r * 0.35,
            at[2] + Math.sin(a) * k,
          ];
        }),
      );
      for (let j = 0; j + 1 < rows.length; j++) {
        const up = rings[j] as P[];
        const down = rings[j + 1] as P[];
        const [, , col, emit = 0] = rows[j + 1] as [number, number, string, number?];
        const c = rgb(col);
        for (let i = 0; i < sides; i++) {
          const k = (i + 1) % sides;
          const [a, b, d, e] = [up[i], up[k], down[k], down[i]] as [P, P, P, P];
          if (rows[j]?.[0]) tri(a, b, e, c, emit, vary);
          if (rows[j + 1]?.[0]) tri(b, d, e, c, emit, vary);
        }
      }
    };
    /** 不規則的一團（石頭、樹葉） */
    const blob = (
      at: P,
      size: P,
      col: string,
      wob: number,
      turn = 0,
      emit = 0,
      vary = 0.12,
      low = -2,
    ) => {
      const c = rgb(col);
      const rows = 5;
      const sides = 7;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const place = (x: number, y: number, z: number): P => {
        const k = 1 + (rand() - 0.5) * wob;
        const [px, py, pz] = [x * size[0] * k, Math.max(low, y * k) * size[1], z * size[2] * k];
        return [at[0] + px * cos - pz * sin, at[1] + py, at[2] + px * sin + pz * cos];
      };
      const top = place(0, 1, 0);
      const bottom = place(0, -1, 0);
      const rings = Array.from({ length: rows - 1 }, (_, j) => {
        const f = ((j + 1) / rows) * Math.PI;
        return Array.from({ length: sides }, (_, i) => {
          const a = ((i + (j % 2) / 2) / sides) * TAU;
          return place(Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a));
        });
      });
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        tri(top, (rings[0] as P[])[k] as P, (rings[0] as P[])[i] as P, c, emit, vary);
        tri(
          bottom,
          (rings[rows - 2] as P[])[i] as P,
          (rings[rows - 2] as P[])[k] as P,
          c,
          emit,
          vary,
        );
        for (let j = 0; j + 1 < rings.length; j++) {
          const u = rings[j] as P[];
          const d = rings[j + 1] as P[];
          if (j % 2) {
            tri(u[i] as P, u[k] as P, d[k] as P, c, emit, vary);
            tri(u[i] as P, d[k] as P, d[i] as P, c, emit, vary);
          } else {
            tri(u[i] as P, u[k] as P, d[i] as P, c, emit, vary);
            tri(u[k] as P, d[k] as P, d[i] as P, c, emit, vary);
          }
        }
      }
    };
    const box = (at: P, size: P, col: string, turn = 0, emit = 0, vary = 0.05, tilt = 0) => {
      const c = rgb(col);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const v = (x: number, y: number, z: number): P => {
        const lx = x * size[0] + y * size[1] * tilt;
        const lz = z * size[2];
        return [at[0] + lx * cos - lz * sin, at[1] + y * size[1], at[2] + lx * sin + lz * cos];
      };
      const [a, b, d, e] = [v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1)];
      const [f, g, h, i] = [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)];
      quad(a, e, d, b, c, emit, vary);
      quad(f, g, h, i, c, emit, vary);
      quad(e, i, h, d, c, emit, vary);
      quad(b, g, f, a, c, emit, vary);
      quad(d, h, g, b, c, emit, vary);
      quad(a, f, i, e, c, emit, vary);
    };
    /** 一小撮草 */
    const grass = (at: P, h: number, col: string) => {
      const c = rgb(col);
      for (let i = 0; i < 4; i++) {
        const a = rand() * TAU;
        const [dx, dz] = [Math.cos(a), Math.sin(a)];
        const w = h * 0.16;
        const tip: P = [
          at[0] + dx * h * 0.55,
          at[1] + h * (0.7 + rand() * 0.5),
          at[2] + dz * h * 0.55,
        ];
        const l: P = [at[0] - dz * w, at[1], at[2] + dx * w];
        const r: P = [at[0] + dz * w, at[1], at[2] - dx * w];
        tri(l, tip, r, c, 0, 0.25);
        tri(r, tip, l, c, 0, 0.25);
      }
    };
    const flower = (at: P, h: number, col: string) => {
      const c = rgb(col);
      const y = at[1] + h;
      box([at[0], at[1] + h / 2, at[2]], [h * 0.03, h / 2, h * 0.03], '#4f8a3c');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        const b = a + 0.5;
        const m: P = [at[0], y, at[2]];
        const p: P = [at[0] + Math.cos(a) * h * 0.32, y + h * 0.12, at[2] + Math.sin(a) * h * 0.32];
        const q: P = [at[0] + Math.cos(b) * h * 0.32, y + h * 0.12, at[2] + Math.sin(b) * h * 0.32];
        tri(m, q, p, c, 0.06);
        tri(m, p, q, c, 0.06);
      }
    };
    const mushroom = (at: P, h: number, cap: string, emit: number) => {
      lathe(
        at,
        [
          [h * 0.09, h * 0.7, '#e9dfcf'],
          [h * 0.13, 0, '#e9dfcf'],
        ],
        6,
      );
      lathe(
        [at[0], at[1] + h * 0.62, at[2]],
        [
          [0, h * 0.42, cap],
          [h * 0.26, h * 0.3, cap, emit],
          [h * 0.42, 0.02, cap, emit],
          [h * 0.1, 0, '#f3e6d2', emit * 0.6],
        ],
        8,
        0.06,
      );
    };
    const pine = (at: P, h: number, leaf: string, snow: boolean) => {
      lathe(
        at,
        [
          [h * 0.05, h * 0.3, '#5b4232'],
          [h * 0.07, 0, '#5b4232'],
        ],
        6,
      );
      for (let i = 0; i < 3; i++) {
        const y = h * (0.2 + i * 0.23);
        const r = h * (0.3 - i * 0.075);
        lathe(
          [at[0], at[1] + y, at[2]],
          [
            [0, h * 0.36, leaf],
            [r * 0.5, h * 0.17, snow ? '#f4f8ff' : leaf],
            [r, 0, leaf],
            [0, 0.03, leaf],
          ],
          8,
          0.12,
        );
      }
    };
    return { out, rand, tri, quad, lathe, blob, box, grass, flower, mushroom, pine };
  };
  type B = ReturnType<typeof builder>;

  /** 在一圈裡面撒東西；front 是正前方不要擋到的寬度 */
  const around = (
    b: B,
    n: number,
    r0: number,
    r1: number,
    fn: (x: number, z: number, i: number) => void,
  ) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + b.rand() * 0.7;
      const r = r0 + (r1 - r0) * Math.sqrt(b.rand());
      fn(Math.cos(a) * r, Math.sin(a) * r, i);
    }
  };

  const MAKE: Record<StageKind, (b: B) => Omit<StageMesh, 'data'>> = {
    none: () => ({ radius: 0, bottom: 0, top: 0 }),
    stand: (b) => {
      b.lathe(
        [0, 0, 0],
        [
          [0, 0, '#2a2530'],
          [1.12, 0, '#2a2530'],
          [1.18, -0.03, '#c69a4e'],
          [1.18, -0.07, '#c69a4e'],
          [1.24, -0.1, '#231e29'],
          [1.24, -0.2, '#231e29'],
          [1.1, -0.26, '#3a3241'],
          [1.34, -0.32, '#c69a4e'],
          [1.38, -0.44, '#231e29'],
          [0, -0.44, '#231e29'],
        ],
        56,
        0,
        0.02,
      );
      return { radius: 1.38, bottom: -0.44, top: 0 };
    },
    island: (b) => {
      const g = ['#6fae3d', '#86c04a', '#5c9b3a'];
      b.lathe(
        [0, 0, 0],
        [
          [0, 0.0, g[0] as string],
          [0.95, -0.01, g[0] as string],
          [1.55, 0.02, g[1] as string],
          [1.95, -0.05, g[2] as string],
          [2.02, -0.2, '#7a6248'],
          [1.8, -0.55, '#6c625c'],
          [1.35, -0.95, '#5b545a'],
          [0.75, -1.4, '#4b4650'],
          [0.22, -1.75, '#3f3b47'],
          [0, -1.9, '#3f3b47'],
        ],
        17,
        0.16,
        0.12,
      );
      /* 中間的石板 */
      b.lathe(
        [0, 0.02, 0],
        [
          [0, 0.03, '#d9cfb8'],
          [0.72, 0.03, '#d9cfb8'],
          [0.76, 0.03, '#b98f4c'],
          [0.92, 0.03, '#efe6d0'],
          [0.98, -0.02, '#b8ab92'],
          [1, -0.12, '#a79a83'],
        ],
        32,
        0,
        0.05,
      );
      /* 樹 */
      b.lathe(
        [-1.35, -0.02, -0.75],
        [
          [0.07, 0.95, '#5d4030'],
          [0.1, 0.5, '#5d4030'],
          [0.2, 0, '#4d3527'],
        ],
        7,
        0.18,
      );
      for (const [x, y, z, s, c] of [
        [-1.35, 1.2, -0.75, 0.5, '#4d9a4a'],
        [-1.7, 1.02, -0.6, 0.34, '#3f8746'],
        [-1.02, 1.05, -0.62, 0.36, '#6bb04c'],
        [-1.4, 1.0, -0.38, 0.32, '#83c455'],
        [-1.25, 1.5, -0.85, 0.3, '#93cf5c'],
      ] as const)
        b.blob([x, y, z], [s, s * 0.72, s], c, 0.34);
      /* 立石 */
      for (const [a, h] of [
        [-0.35, 0.62],
        [-0.85, 0.85],
        [-1.5, 0.5],
      ] as const) {
        const x = Math.cos(a) * 1.5;
        const z = Math.sin(a) * 1.5;
        b.lathe(
          [x, 0, z],
          [
            [0, h, '#8f8a86'],
            [0.1, h - 0.02, '#8f8a86'],
            [0.15, h * 0.5, '#7d7875'],
            [0.17, -0.05, '#6f6a69'],
          ],
          5,
          0.16,
          0.1,
          a,
        );
        b.box(
          [x - Math.cos(a) * 0.15, h * 0.55, z - Math.sin(a) * 0.15],
          [0.02, 0.07, 0.03],
          '#7fe9ff',
          a,
          0.9,
        );
      }
      around(b, 26, 1.12, 1.78, (x, z) =>
        b.grass([x, 0, z], 0.12 + b.rand() * 0.1, g[Math.floor(b.rand() * 3)] as string),
      );
      const petals = ['#f6d35b', '#f28ba8', '#ffffff', '#b99bf2'];
      around(b, 13, 1.15, 1.75, (x, z, i) =>
        b.flower([x, 0, z], 0.12 + b.rand() * 0.06, petals[i % 4] as string),
      );
      for (const [x, z, h] of [
        [1.2, 0.75, 0.24],
        [1.36, 0.62, 0.17],
        [1.18, 0.92, 0.14],
      ] as const)
        b.mushroom([x, 0, z], h, '#e2643f', 0.05);
      around(b, 7, 1.3, 1.85, (x, z) => b.blob([x, 0, z], [0.1, 0.07, 0.09], '#8b8580', 0.4));
      for (const [x, y, z, s] of [
        [2.2, -0.7, 0.35, 0.18],
        [-2.05, -1.0, 0.7, 0.13],
        [1.5, -1.35, 0.9, 0.1],
      ] as const) {
        b.blob([x, y, z], [s, s * 1.2, s], '#5b545a', 0.35);
        b.blob([x, y + s * 0.85, z], [s * 0.95, s * 0.35, s * 0.95], g[1] as string, 0.25);
      }
      return { radius: 2.05, bottom: -1.75, top: 1.6 };
    },
    altar: (b) => {
      const s = '#9b95a5';
      const d = '#7d7789';
      b.lathe(
        [0, 0, 0],
        [
          [0, 0, s],
          [1.02, 0, s],
          [1.02, -0.05, '#7ee0d8', 0.55],
          [1.08, -0.05, d],
          [1.08, -0.18, d],
          [1.45, -0.18, s],
          [1.45, -0.34, d],
          [1.85, -0.34, s],
          [1.85, -0.54, d],
          [0, -0.54, d],
        ],
        8,
        0,
        0.05,
        TAU / 16,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        b.box(
          [Math.cos(a) * 0.86, 0.002, Math.sin(a) * 0.86],
          [0.02, 0.004, 0.06],
          '#7ee0d8',
          a,
          0.9,
        );
        b.box(
          [Math.cos(a + 0.12) * 0.86, 0.002, Math.sin(a + 0.12) * 0.86],
          [0.05, 0.004, 0.012],
          '#7ee0d8',
          a,
          0.9,
        );
      }
      [1.25, 0.62, 1.05, 0.3].forEach((h, i) => {
        const a = -TAU / 4 + (i - 1.5) * 0.92;
        const at: P = [Math.cos(a) * 1.62, -0.34, Math.sin(a) * 1.62];
        b.box([at[0], at[1] + 0.05, at[2]], [0.18, 0.05, 0.18], d, a);
        b.lathe(
          [at[0], at[1] + 0.1, at[2]],
          [
            [0, h, s],
            [0.115, h + 0.02, s],
            [0.12, h * 0.5, s],
            [0.14, 0, s],
          ],
          10,
          i % 2 ? 0.05 : 0.02,
        );
        if (i % 2 === 0) b.box([at[0], at[1] + 0.15 + h, at[2]], [0.19, 0.05, 0.19], d, a);
      });
      around(b, 9, 1.3, 1.75, (x, z) => b.blob([x, -0.3, z], [0.07, 0.05, 0.06], d, 0.4));
      return { radius: 1.86, bottom: -0.54, top: 1.05 };
    },
    cave: (b) => {
      const c = ['#4a4657', '#565062', '#3d3a4b'];
      b.lathe(
        [0, 0, 0],
        [
          [0, -0.01, c[0] as string],
          [0.8, 0, c[1] as string],
          [1.4, 0.03, c[0] as string],
          [1.95, 0.0, c[2] as string],
          [1.9, -0.3, c[2] as string],
          [0, -0.42, c[2] as string],
        ],
        15,
        0.12,
        0.12,
      );
      for (let i = 0; i < 12; i++) {
        const a = -TAU / 4 + ((i / 11) * 2 - 1) * 1.55;
        const r = 1.5 + b.rand() * 0.3;
        const h = 0.55 + b.rand() * 0.95 * (1 - Math.abs(i / 11 - 0.5));
        b.lathe(
          [Math.cos(a) * r, -0.05, Math.sin(a) * r],
          [
            [0, h, c[1] as string],
            [0.09, h * 0.6, c[1] as string],
            [0.2 + b.rand() * 0.12, 0, c[i % 3] as string],
          ],
          6,
          0.2,
          0.12,
          b.rand(),
        );
      }
      around(b, 12, 1.05, 1.75, (x, z) =>
        b.blob(
          [x, 0, z],
          [0.13 + b.rand() * 0.1, 0.09, 0.12],
          c[Math.floor(b.rand() * 3)] as string,
          0.4,
        ),
      );
      for (const [x, z, h, col] of [
        [-1.12, 0.55, 0.32, '#58e6d2'],
        [-1.3, 0.35, 0.22, '#58e6d2'],
        [1.2, 0.3, 0.28, '#7aa8ff'],
        [1.02, 0.62, 0.16, '#7aa8ff'],
        [-0.95, 0.8, 0.14, '#58e6d2'],
        [0.55, -1.25, 0.34, '#58e6d2'],
      ] as const)
        b.mushroom([x, 0, z], h, col, 0.75);
      return { radius: 1.95, bottom: -0.42, top: 1.3 };
    },
    snow: (b) => {
      const w = '#eef4ff';
      b.lathe(
        [0, 0, 0],
        [
          [0, 0, w],
          [0.7, 0.01, w],
          [1.3, 0.05, w],
          [1.85, -0.02, '#dfe9fb'],
          [1.9, -0.18, '#c4d3ec'],
          [1.6, -0.45, '#8f9db8'],
          [0.9, -0.75, '#77839d'],
          [0, -0.85, '#77839d'],
        ],
        17,
        0.1,
        0.05,
      );
      b.pine([-1.3, 0, -0.55], 1.25, '#3f6f63', true);
      b.pine([1.3, 0, -0.72], 0.95, '#4a7c6c', true);
      b.pine([-0.72, 0, -1.3], 0.8, '#4a7c6c', true);
      around(b, 12, 1.05, 1.65, (x, z, i) =>
        i % 3
          ? b.blob([x, 0.02, z], [0.16, 0.07, 0.13], w, 0.3)
          : b.lathe(
              [x, 0, z],
              [
                [0, 0.18 + b.rand() * 0.2, '#a9d8f5'],
                [0.05, 0, '#8cc4ea'],
              ],
              5,
              0.1,
              0.1,
              0,
            ),
      );
      return { radius: 1.9, bottom: -0.85, top: 1.2 };
    },
    desk: (b) => {
      const wood = ['#7a4f30', '#855837', '#70482c', '#8d6040'];
      for (let i = 0; i < 7; i++)
        b.box([0, -0.08, (i - 3) * 0.42], [1.9, 0.06, 0.205], wood[i % 4] as string, 0, 0, 0.03);
      b.box([0, -0.19, 0], [1.8, 0.05, 1.36], '#4d311f');
      /* 墊布 */
      b.lathe(
        [0, -0.02, 0],
        [
          [0, 0.018, '#2f4c56'],
          [0.88, 0.018, '#2f4c56'],
          [0.94, 0.018, '#c7a660'],
          [0.95, 0, '#c7a660'],
        ],
        40,
        0,
        0.03,
      );
      /* 書 */
      b.box([-1.28, 0.02, 0.5], [0.34, 0.035, 0.25], '#7c2f35', 0.35);
      b.box([-1.28, 0.065, 0.5], [0.32, 0.02, 0.235], '#efe4c8', 0.35);
      b.box([-1.28, 0.1, 0.5], [0.34, 0.012, 0.25], '#7c2f35', 0.35);
      b.box([-1.22, 0.15, 0.48], [0.28, 0.03, 0.2], '#3a5a48', -0.1);
      /* 燭台與燭火 */
      b.lathe(
        [1.35, -0.02, -0.6],
        [
          [0.05, 0.12, '#c69a4e'],
          [0.16, 0.05, '#c69a4e'],
          [0.18, 0, '#c69a4e'],
        ],
        14,
      );
      b.lathe(
        [1.35, 0.1, -0.6],
        [
          [0, 0.44, '#f5ead2'],
          [0.06, 0.45, '#f5ead2', 0.25],
          [0.065, 0, '#f5ead2'],
        ],
        10,
        0.05,
      );
      b.lathe(
        [1.35, 0.56, -0.6],
        [
          [0, 0.17, '#ffd27a', 2.6],
          [0.03, 0.06, '#ffd27a', 2.6],
          [0.02, 0, '#ff9a3c', 1.6],
        ],
        7,
      );
      /* 小瓶子 */
      for (const [x, z, h, col] of [
        [-1.35, -0.75, 0.36, '#5f9ea0'],
        [-1.05, -0.95, 0.27, '#a06a8e'],
        [-1.6, -0.45, 0.24, '#b8863b'],
      ] as const) {
        b.lathe(
          [x, -0.02, z],
          [
            [0, h, '#8a6a45'],
            [h * 0.12, h, '#8a6a45'],
            [h * 0.12, h * 0.8, '#8a6a45'],
            [h * 0.15, h * 0.62, col],
            [h * 0.33, h * 0.5, col],
            [h * 0.34, 0, col, 0.05],
          ],
          12,
        );
      }
      return { radius: 1.95, bottom: -0.24, top: 0.75 };
    },
  };

  const stage = (kind: StageKind): StageMesh => {
    const b = builder(41);
    const size = MAKE[kind](b);
    return { data: new Float32Array(b.out), ...size };
  };

  /** 礦石底下的石頭；晶洞另外有一個碗 */
  const rocks = (
    lumps: readonly Lump[],
    shell: number,
    color: string,
    moss: string | null,
  ): Float32Array => {
    const b = builder(7);
    const shade = (k: number) => {
      const n = Number.parseInt(color.slice(1), 16);
      const f = (v: number) =>
        Math.max(0, Math.min(255, Math.round(v * (1 + k))))
          .toString(16)
          .padStart(2, '0');
      return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
    };
    for (const l of lumps) {
      b.blob(l.at, l.size, shade(l.shade), 0.42, l.turn, 0, 0.1, -0.35);
      if (moss && l.shade > -0.1)
        b.blob(
          [l.at[0], l.at[1] + l.size[1] * 0.35, l.at[2]],
          [l.size[0] * 0.9, l.size[1] * 0.75, l.size[2] * 0.9],
          moss,
          0.4,
          l.turn,
          0,
          0.2,
          -0.2,
        );
    }
    if (shell) {
      const m = kit.aim([0, 0.62, 0.78], 0);
      const sides = 22;
      const rows = 9;
      const at = (r: number, j: number, i: number, wob: number): P => {
        const c = -1 + (j / rows) * 1.12;
        const s = Math.sqrt(Math.max(0, 1 - c * c));
        const a = (i / sides) * TAU;
        const k = r * (1 + (b.rand() - 0.5) * wob);
        const v = kit.spun(m, [Math.cos(a) * s * k, c * k, Math.sin(a) * s * k]);
        return [v[0] * shell, (v[1] + 0.72) * shell, v[2] * shell];
      };
      const net = (r: number, wob: number) =>
        Array.from({ length: rows + 1 }, (_, j) =>
          Array.from({ length: sides }, (_, i) => at(r, j, i, wob)),
        );
      const outer = net(0.98, 0.09);
      const inner = net(0.82, 0.05);
      for (const row of [outer, inner]) (row[0] as P[]).fill((row[0] as P[])[0] as P);
      const lin = (h: string) => rgb(h);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < sides; i++) {
          const k = (i + 1) % sides;
          const o = [outer[j]?.[i], outer[j]?.[k], outer[j + 1]?.[k], outer[j + 1]?.[i]] as [
            P,
            P,
            P,
            P,
          ];
          const n = [inner[j]?.[i], inner[j]?.[k], inner[j + 1]?.[k], inner[j + 1]?.[i]] as [
            P,
            P,
            P,
            P,
          ];
          b.quad(o[3], o[2], o[1], o[0], lin(shade(-0.15)));
          b.quad(n[0], n[1], n[2], n[3], lin(shade(0.25)));
        }
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        b.quad(
          inner[rows]?.[i] as P,
          inner[rows]?.[k] as P,
          outer[rows]?.[k] as P,
          outer[rows]?.[i] as P,
          lin(shade(0.45)),
        );
      }
    }
    return new Float32Array(b.out);
  };

  return { stage, rocks, rgb };
}
export type SceneryKit = ReturnType<typeof sceneryKit>;
