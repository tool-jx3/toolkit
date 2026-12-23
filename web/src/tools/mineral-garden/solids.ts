/**
 * 晶體的形狀：每一根都是「幾個平面圍起來的立體」。畫面要在晶體裡面追光線，所以平面本身也要留著，不能只有三角形。
 *
 * `crystalKit` 是自給自足的函式（匯出玩家的 HTML 時用 toString() 放進去），裡面不可以用到函式外面的東西；型別除外。
 * 座標：y 朝上，0 是長出來的地方；整叢大約在半徑 1、高 1.7 以內。
 */
import type { GemLook, Habit } from './look';

export type Vec3 = [number, number, number];
/** 平面：法線朝外，n·p = d（相對於這一塊的中心） */
export type Plane = [number, number, number, number];
/** 3 × 3 的轉動，直行排列（和 WebGL 一樣） */
export type Turn = number[];

export interface Solid {
  /** 球（葡萄狀）時沒有平面 */
  planes: Plane[];
  round: number;
  center: Vec3;
}
export interface Crystal {
  solids: Solid[];
  at: Vec3;
  turn: Turn;
  scale: number;
  /** 長到多少（0～1）時冒出來 */
  born: number;
  /** 顏色深淺的差別 −1～1 */
  tint: number;
  /** 沿著生長方向的最低與最高點，上色用 */
  span: [number, number];
}
export interface Lump {
  at: Vec3;
  size: Vec3;
  turn: number;
  seed: number;
  shade: number;
}
export interface Cluster {
  crystals: Crystal[];
  lumps: Lump[];
  /** 晶洞的殼：半徑（沒有時 0） */
  shell: number;
  /** 半徑與最高點 */
  radius: number;
  top: number;
}

export function crystalKit() {
  const TAU = Math.PI * 2;
  /** 同一個編號每次都一樣的亂數 */
  const random = (seed: number) => {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const unit = (v: Vec3): Vec3 => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
    (a[0] as number) * (b[0] as number) +
    (a[1] as number) * (b[1] as number) +
    (a[2] as number) * (b[2] as number);
  const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const plane = (n: Vec3, d: number): Plane => {
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0] / l, n[1] / l, n[2] / l, d / l];
  };
  /** 把 y 軸轉到 up，再繞著它轉 spin */
  const aim = (up: Vec3, spin: number): Turn => {
    const y = unit(up);
    const seed: Vec3 = Math.abs(y[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    const x0 = unit(cross(seed, y));
    const z0 = cross(x0, y);
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    const x: Vec3 = [x0[0] * c + z0[0] * s, x0[1] * c + z0[1] * s, x0[2] * c + z0[2] * s];
    const z = cross(x, y);
    return [...x, ...y, ...z];
  };
  const spun = (m: Turn, v: ArrayLike<number>): Vec3 => {
    const [a, b, c] = [v[0] as number, v[1] as number, v[2] as number];
    const e = (i: number) => m[i] as number;
    return [
      e(0) * a + e(3) * b + e(6) * c,
      e(1) * a + e(4) * b + e(7) * c,
      e(2) * a + e(5) * b + e(8) * c,
    ];
  };

  /** 平面圍出來的每一面：依序的頂點（從外面看逆時針） */
  const faces = (planes: readonly Plane[]): { plane: number; ring: Vec3[] }[] => {
    const out: { plane: number; ring: Vec3[] }[] = [];
    planes.forEach((p, i) => {
      const n: Vec3 = [p[0], p[1], p[2]];
      const u = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n));
      const v = cross(n, u);
      const big = 40;
      let ring: Vec3[] = (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const
      ).map(([a, b]) => [
        n[0] * p[3] + (u[0] * a + v[0] * b) * big,
        n[1] * p[3] + (u[1] * a + v[1] * b) * big,
        n[2] * p[3] + (u[2] * a + v[2] * b) * big,
      ]);
      for (let j = 0; j < planes.length && ring.length; j++) {
        if (j === i) continue;
        const q = planes[j] as Plane;
        const next: Vec3[] = [];
        for (let k = 0; k < ring.length; k++) {
          const a = ring[k] as Vec3;
          const b = ring[(k + 1) % ring.length] as Vec3;
          const da = dot(q, a) - q[3];
          const db = dot(q, b) - q[3];
          if (da <= 0) next.push(a);
          if (da < 0 !== db < 0 && da !== db) {
            const t = da / (da - db);
            /* t 剛好是 1 時 b 可能在外面一點點，也要放；重複的點最後會併掉 */
            next.push([
              a[0] + (b[0] - a[0]) * t,
              a[1] + (b[1] - a[1]) * t,
              a[2] + (b[2] - a[2]) * t,
            ]);
          }
        }
        ring = next;
      }
      /* 太近的點併成一個，不然細長的三角形會閃 */
      const tidy = ring.filter((a, k) => {
        const b = ring[(k + 1) % ring.length] as Vec3;
        return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-5;
      });
      if (tidy.length > 2) out.push({ plane: i, ring: tidy });
    });
    return out;
  };

  /* ---------- 各種晶形 ---------- */

  type Rand = () => number;
  /** 柱子：n 邊、半徑 r、高 h，頂端照 tip */
  const column = (
    n: number,
    r: number,
    h: number,
    tip: 'point' | 'flat' | 'low' | 'wedge',
    wob: number,
    rand: Rand,
    wide: (a: number) => number = () => 1,
  ): Plane[] => {
    const j = () => 1 + (rand() - 0.5) * wob;
    const out: Plane[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      out.push(plane([Math.cos(a), 0, Math.sin(a)], r * wide(a) * j()));
    }
    if (tip === 'point' || tip === 'low') {
      const m = tip === 'low' ? 3 : n;
      const rise = tip === 'low' ? 1.9 : 0.78;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * TAU;
        const nrm: Vec3 = [Math.cos(a), rise, Math.sin(a)];
        out.push(plane(nrm, rise * h * (1 + (rand() - 0.5) * wob * (tip === 'low' ? 0.08 : 0.3))));
      }
    } else if (tip === 'wedge') {
      for (const s of [1, -1])
        out.push(plane([s * 0.9, 1, 0], h * (1 + (rand() - 0.5) * wob * 0.2)));
      for (const s of [1, -1])
        out.push(plane([0, 1, s * 0.55], h * 1.04 * (1 + rand() * wob * 0.1)));
    } else {
      out.push(plane([0, 1, 0], h));
      if (n < 8)
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * TAU;
          out.push(plane([Math.cos(a), 1.2, Math.sin(a)], 1.2 * h + r * 0.86 * j()));
        }
    }
    return out;
  };
  /** 上下都封起來的一塊：把中心搬到 c，平面改成相對於中心 */
  const centered = (planes: Plane[], c: Vec3): Solid => ({
    planes: planes.map((p) => [p[0], p[1], p[2], p[3] - dot(p, c)]),
    round: 0,
    center: c,
  });
  const ball = (list: readonly Vec3[], r: number, wob: number, rand: Rand): Plane[] =>
    list.map((n) => plane(n, Math.hypot(n[0], n[1], n[2]) * r * (1 + (rand() - 0.5) * wob)));
  const signs = (list: readonly Vec3[]): Vec3[] => {
    const seen = new Map<string, Vec3>();
    for (const v of list)
      for (const a of [1, -1])
        for (const b of [1, -1])
          for (const c of [1, -1]) {
            const w: Vec3 = [v[0] * a + 0, v[1] * b + 0, v[2] * c + 0];
            seen.set(w.map((x) => x.toFixed(3).replace('-0.000', '0.000')).join(), w);
          }
    return [...seen.values()];
  };
  const PHI = (1 + Math.sqrt(5)) / 2;
  const AXES: Record<string, Vec3[]> = {
    cube: signs([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]),
    octa: signs([[1, 1, 1]]),
    dodeca: signs([
      [1, 1, 0],
      [1, 0, 1],
      [0, 1, 1],
    ]),
    trapezo: signs([
      [2, 1, 1],
      [1, 2, 1],
      [1, 1, 2],
    ]),
    pyrito: signs([
      [2, 1, 0],
      [0, 2, 1],
      [1, 0, 2],
    ]),
    icosa: signs([
      [1, 1, 1],
      [0, 1 / PHI, PHI],
      [1 / PHI, PHI, 0],
      [PHI, 0, 1 / PHI],
    ]),
  };

  const LONG = [
    'quartz',
    'beryl',
    'tourmaline',
    'zircon',
    'topaz',
    'needle',
    'blade',
    'scaleno',
    'bipyramid',
    'shard',
  ];
  const isLong = (h: Habit) => LONG.includes(h);

  /** 一根晶體（大小是 1） */
  const shape = (habit: Habit, look: GemLook, rand: Rand): Solid[] => {
    const wob = (look.rough / 100) * 0.55;
    const k = look.slender / 100;
    const floor = (y: number): Plane => plane([0, -1, 0], y);
    const long = (list: Plane[], h: number, r: number) => {
      const root = r * 0.6;
      return [centered([...list, floor(root)], [0, (h - root) * 0.45, 0])];
    };
    const equant = (list: Plane[], r: number, sink = 0.55): Solid[] => [
      { planes: list, round: 0, center: [0, r * sink, 0] },
    ];
    switch (habit) {
      case 'quartz':
        return long(column(6, 0.25, 1.35 * k, 'point', wob, rand), 1.35 * k, 0.25);
      case 'beryl':
        return long(column(6, 0.25, 1.15 * k, 'flat', wob * 0.5, rand), 1.15 * k, 0.25);
      case 'tourmaline':
        return long(
          column(9, 0.24, 1.3 * k, 'low', wob * 0.4, rand, (a) => 0.93 + 0.1 * Math.cos(a * 3)),
          1.3 * k,
          0.24,
        );
      case 'zircon':
        return long(column(4, 0.27, 1.1 * k, 'point', wob * 0.6, rand), 1.1 * k, 0.27);
      case 'topaz':
        return long(
          column(
            8,
            0.27,
            1.1 * k,
            'wedge',
            wob * 0.6,
            rand,
            (a) => 0.82 + 0.2 * Math.abs(Math.cos(a)),
          ),
          1.1 * k,
          0.27,
        );
      case 'needle':
        return long(column(5, 0.055, 1.5 * k, 'point', wob, rand), 1.5 * k, 0.055);
      case 'blade': {
        const w = 0.3;
        const t = 0.075;
        const h = 1.35 * k;
        const list = [
          plane([1, 0, 0], w * (1 - rand() * wob * 0.4)),
          plane([-1, 0, 0], w * (1 - rand() * wob * 0.4)),
          plane([0, 0, 1], t),
          plane([0, 0, -1], t),
          plane([1, 0, 0.42], w * 0.93),
          plane([-1, 0, 0.42], w * 0.93),
          plane([1, 0, -0.42], w * 0.93),
          plane([-1, 0, -0.42], w * 0.93),
          plane([0.85, 1, 0], h * (1 + (rand() - 0.5) * wob * 0.3)),
          plane([-0.6, 1, 0], h * (1 + (rand() - 0.5) * wob * 0.3)),
        ];
        return long(list, h, 0.16);
      }
      case 'cube':
      case 'octa':
      case 'dodeca':
      case 'trapezo':
      case 'pyrito':
      case 'icosa': {
        const r = habit === 'cube' ? 0.4 : 0.46;
        const list = ball(AXES[habit] as Vec3[], r, wob * 0.35, rand);
        /* 立方體的角磨掉一點點 */
        if (habit === 'cube')
          for (const n of AXES.octa as Vec3[]) list.push(plane(n, 1.7 * r * 1.725));
        return equant(
          list.map((p) => (Math.abs(p[1]) > 0.9 ? [p[0], p[1], p[2], p[3] * Math.min(1.6, k)] : p)),
          r,
        );
      }
      case 'cubocta':
        return equant(
          [
            ...ball(AXES.cube as Vec3[], 0.42, wob * 0.3, rand),
            ...ball(AXES.octa as Vec3[], 0.45, wob * 0.3, rand),
          ],
          0.42,
        );
      case 'tetra': {
        const list: Vec3[] = [[0, -1, 0]];
        for (let i = 0; i < 3; i++)
          list.push([Math.cos((i / 3) * TAU), 0.354, Math.sin((i / 3) * TAU)]);
        const out = ball(list, 0.32, wob * 0.3, rand);
        for (const n of list) out.push(plane([-n[0], -n[1], -n[2]], Math.hypot(...n) * 0.8));
        return equant(out, 0.32, 0.8);
      }
      case 'rhomb': {
        const list: Vec3[] = [];
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * TAU;
          list.push([Math.cos(a), 0.98, Math.sin(a)], [-Math.cos(a), -0.98, -Math.sin(a)]);
        }
        return equant(ball(list, 0.4, wob * 0.35, rand), 0.42);
      }
      case 'scaleno': {
        const h = 1.2 * k;
        const list: Plane[] = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + (i % 2 ? 0.2 : -0.2);
          const n: Vec3 = [Math.cos(a), 0.3 / k, Math.sin(a)];
          list.push(plane(n, 0.3 * (1 + (rand() - 0.5) * wob * 0.5) + (0.3 / k) * h * 0.25));
          list.push(plane([-n[0], -n[1], -n[2]], 0.34));
        }
        return [centered(list, [0, h * 0.3, 0])];
      }
      case 'bipyramid': {
        const h = 0.85 * k;
        const list: Plane[] = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          for (const s of [1, -1])
            list.push(
              plane(
                [Math.cos(a), (s * 0.32) / h, Math.sin(a)],
                0.32 * (1 + (rand() - 0.5) * wob * 0.35),
              ),
            );
        }
        list.push(plane([0, 1, 0], h * 0.82), plane([0, -1, 0], h * 0.82));
        return [{ planes: list, round: 0, center: [0, h * 0.5, 0] }];
      }
      case 'plate':
      case 'tablet': {
        const n = habit === 'plate' ? 6 : 4;
        const list: Plane[] = [];
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * TAU;
          const r = 0.5 * (1 + (rand() - 0.5) * wob * 0.5);
          list.push(
            plane([Math.cos(a), Math.sin(a), 0.5], r * 1.02),
            plane([Math.cos(a), Math.sin(a), -0.5], r * 1.02),
          );
        }
        const t = 0.07 / Math.max(0.35, k);
        list.push(plane([0, 0, 1], t), plane([0, 0, -1], t));
        return equant(list, 0.5, 0.72);
      }
      case 'hopper': {
        /* 骸晶：一層一層往上縮的方塊 */
        const out: Solid[] = [];
        const steps = 5;
        for (let i = 0; i < steps; i++) {
          const w = 0.42 * (1 - i * 0.17);
          const t = 0.07 * k;
          const slip = i * 0.022;
          out.push({
            planes: [
              plane([1, 0, 0], w),
              plane([-1, 0, 0], w * (1 - rand() * wob * 0.4)),
              plane([0, 1, 0], t),
              plane([0, -1, 0], i ? t : t + 0.3),
              plane([0, 0, 1], w * (1 - rand() * wob * 0.4)),
              plane([0, 0, -1], w),
            ],
            round: 0,
            center: [slip, t + i * t * 2 + 0.04, -slip],
          });
        }
        return out;
      }
      case 'bubble':
        return [{ planes: [], round: 0.36, center: [0, 0.18, 0] }];
      case 'shard': {
        const h = 1.05 * k;
        const list: Plane[] = [];
        const n = 7 + Math.floor(rand() * 3);
        for (let i = 0; i < n; i++) {
          const a = ((i + rand() * 0.8) / n) * TAU;
          list.push(
            plane([Math.cos(a), 0.12 + rand() * 0.42, Math.sin(a)], 0.2 + rand() * 0.14 + 0.1 * h),
          );
        }
        list.push(plane([rand() - 0.5, 1, rand() - 0.5], h * 0.86));
        return long(list, h, 0.25);
      }
      case 'spike': {
        /* 每個方向都長出一根尖刺 */
        const out: Solid[] = [];
        const dirs = [...(AXES.cube as Vec3[]), ...(AXES.octa as Vec3[])];
        for (const dir of dirs) {
          const m = aim(dir, rand() * TAU);
          const h =
            (Math.abs(dir[0] * dir[1]) > 0 ? 0.5 : 0.72) *
            Math.sqrt(k) *
            (1 + (rand() - 0.5) * wob);
          const list = [...column(4, 0.12, h, 'point', 0, rand).slice(0, 4), floor(0.02)];
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU;
            list.push(plane([Math.cos(a), 0.2, Math.sin(a)], 0.2 * h));
          }
          const c: Vec3 = [0, h * 0.3, 0];
          const s = centered(list, c);
          const at = spun(m, c);
          out.push({
            planes: s.planes.map((p) => [...spun(m, p), p[3]] as Plane),
            round: 0,
            center: [at[0], at[1] + 0.42, at[2]],
          });
        }
        return out;
      }
      case 'brilliant': {
        const list: Plane[] = [plane([0, 1, 0], 0.19), plane([0, -1, 0], 0.4)];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const b = a + TAU / 16;
          const at = (t: number, up: number): Vec3 => [Math.cos(t), up, Math.sin(t)];
          list.push(plane(at(a, 1.3), 0.5 + 1.3 * 0.03));
          list.push(plane(at(b, 0.95), 0.505 + 0.95 * 0.02));
          list.push(plane(at(a, -1.12), 0.5 + 1.12 * 0.025));
          list.push(plane(at(b, 0), 0.5));
        }
        return equant(list, 0.42, 1);
      }
      case 'stepcut': {
        const list: Plane[] = [plane([0, 1, 0], 0.19), plane([0, -1, 0], 0.4)];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const corner = i % 2 === 1;
          const r = corner ? 0.52 : i % 4 === 0 ? 0.36 : 0.5;
          const n = (up: number): Vec3 => [Math.cos(a), up, Math.sin(a)];
          list.push(plane(n(0), r), plane(n(1.1), r + 0.05), plane(n(-0.75), r + 0.03));
        }
        return equant(list, 0.42, 1);
      }
    }
  };

  const spanOf = (solids: readonly Solid[]): [number, number] => {
    let lo = 99;
    let hi = -99;
    for (const s of solids) {
      if (s.round) {
        lo = Math.min(lo, s.center[1] - s.round);
        hi = Math.max(hi, s.center[1] + s.round);
        continue;
      }
      for (const f of faces(s.planes))
        for (const p of f.ring) {
          lo = Math.min(lo, p[1] + s.center[1]);
          hi = Math.max(hi, p[1] + s.center[1]);
        }
    }
    return [Math.max(0, lo), hi];
  };

  /** 整叢：每一根放在哪、朝哪裡、多大 */
  const cluster = (look: GemLook): Cluster => {
    const rand = random(look.seed + 11);
    const vary = look.vary / 100;
    const lean = look.lean / 100;
    const long = isLong(look.habit);
    const thin = look.habit === 'needle';
    const n = look.arrange === 'single' ? 1 : look.arrange === 'twin' ? 2 : Math.max(1, look.count);
    const list: Crystal[] = [];
    const put = (at: Vec3, up: Vec3, spin: number, scale: number, born: number) => {
      const solids = shape(look.habit, look, rand);
      list.push({
        solids,
        at,
        turn: aim(up, spin),
        scale,
        born: Math.min(0.75, Math.max(0, born)),
        tint: rand() * 2 - 1,
        span: spanOf(solids),
      });
    };
    let shell = 0;
    const gold = 2.399963;
    const start = rand() * TAU;
    switch (look.arrange) {
      case 'single':
        put([0, 0, 0], [0.06, 1, 0.04], 0.35 + rand() * 0.5, 1.3, 0);
        break;
      case 'twin': {
        const a = 0.12 + lean * 0.75;
        const d = long ? 0.12 : 0.24;
        put([-d, 0, 0], [-a, 1, 0.08], 0.3, 1.15, 0);
        put([d, 0, 0.06], [a * 1.15, 1, 0.12], 0.9 + rand(), 1.15 * (1 - vary * 0.35), 0.12);
        break;
      }
      case 'cluster':
      case 'crowd':
        for (let i = 0; i < n; i++) {
          const f = i / Math.max(1, n - 1);
          const reach = (thin ? 0.32 : long ? 0.52 : 0.66) * (look.arrange === 'crowd' ? 1.35 : 1);
          const r = reach * Math.sqrt(i / Math.max(4, n)) * (0.85 + rand() * 0.3);
          const a = start + i * gold + (rand() - 0.5) * 0.5;
          const out = (r / reach) * (0.15 + lean * 1.15);
          const s =
            look.arrange === 'crowd'
              ? 0.62 * (1 - vary * 0.75 * rand())
              : i
                ? (1 - vary * (0.35 + 0.5 * f)) * (0.82 + rand() * 0.3) * 0.92
                : 1.12;
          put(
            [Math.cos(a) * r, long ? -0.05 : -0.06 * f, Math.sin(a) * r],
            [
              Math.cos(a) * out + (rand() - 0.5) * 0.25,
              1,
              Math.sin(a) * out + (rand() - 0.5) * 0.25,
            ],
            rand() * TAU,
            s,
            i ? 0.08 + f * 0.5 * (0.6 + rand() * 0.6) : 0,
          );
        }
        break;
      case 'spray':
        for (let i = 0; i < n; i++) {
          const f = (i + 0.5) / n;
          const tilt = Math.acos(1 - f * (0.25 + lean * 0.85));
          const a = start + i * gold;
          put(
            [Math.cos(a) * 0.05, thin ? 0 : -0.04, Math.sin(a) * 0.05],
            [Math.sin(tilt) * Math.cos(a), Math.cos(tilt) + 0.02, Math.sin(tilt) * Math.sin(a)],
            rand() * TAU,
            (thin ? 0.95 : 0.88) * (1 - vary * 0.6 * rand()),
            rand() * 0.5,
          );
        }
        break;
      case 'rosette':
        for (let i = 0; i < n; i++) {
          const f = i / Math.max(1, n - 1);
          const a = start + i * gold;
          const open = f * (0.35 + lean * 1.25);
          const s = (0.5 + 0.42 * f) * (1 - vary * 0.35 * rand());
          const dir: Vec3 = [
            Math.cos(a) * Math.sin(open),
            Math.cos(open),
            Math.sin(a) * Math.sin(open),
          ];
          /* 花瓣：寬的那一面對著中心 */
          const up = unit(dir);
          const face = unit(cross([-Math.sin(a), 0, Math.cos(a)], up));
          const side = cross(up, face);
          const solids = shape(look.habit, look, rand);
          list.push({
            solids,
            at: [Math.cos(a) * 0.1 * f, 0, Math.sin(a) * 0.1 * f],
            turn: [...side, ...up, ...face],
            scale: s,
            born: f * 0.5,
            tint: rand() * 2 - 1,
            span: spanOf(solids),
          });
        }
        break;
      case 'row':
        for (let i = 0; i < n; i++) {
          const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
          put(
            [f * 0.95, -0.03, (rand() - 0.5) * 0.24],
            [f * lean * 0.9, 1, (rand() - 0.5) * 0.3],
            rand() * TAU,
            (1.05 - f * f * 0.45) * (1 - vary * 0.6 * rand()) * (long ? 0.95 : 0.8),
            Math.abs(f) * 0.5,
          );
        }
        break;
      case 'ring':
        for (let i = 0; i < n; i++) {
          const a = start + (i / n) * TAU;
          put(
            [Math.cos(a) * 0.72, -0.04, Math.sin(a) * 0.72],
            [Math.cos(a) * (lean * 1.6 - 0.35), 1, Math.sin(a) * (lean * 1.6 - 0.35)],
            rand() * TAU,
            0.62 * (1 - vary * 0.6 * rand()),
            (i / n) * 0.6,
          );
        }
        break;
      case 'geode': {
        /* 晶洞：碗朝前上方打開，晶體往中間長 */
        shell = 1;
        const m = aim([0, 0.62, 0.78], 0);
        for (let i = 0; i < n; i++) {
          const f = (i + 0.5) / n;
          const c = -1 + f * 1.02;
          const s = Math.sqrt(Math.max(0, 1 - c * c));
          const a = start + i * gold;
          const v = spun(m, [Math.cos(a) * s, c, Math.sin(a) * s]);
          put(
            [v[0] * 0.8, v[1] * 0.8 + 0.72, v[2] * 0.8],
            [
              -v[0] + (rand() - 0.5) * lean,
              -v[1] + (rand() - 0.5) * lean,
              -v[2] + (rand() - 0.5) * lean,
            ],
            rand() * TAU,
            (long ? 0.44 : 0.4) * (1 - vary * 0.6 * rand()),
            rand() * 0.6,
          );
        }
        break;
      }
      case 'float':
        put([0, 0.42, 0], [0.12, 1, 0.08], 0.5, 0.95, 0);
        for (let i = 1; i < n; i++) {
          const a = start + i * gold;
          const r = 0.55 + rand() * 0.4;
          put(
            [Math.cos(a) * r, 0.25 + rand() * 0.95, Math.sin(a) * r],
            [rand() - 0.5, 0.3 + rand(), rand() - 0.5],
            rand() * TAU,
            0.3 * (1 - vary * 0.7 * rand()),
            0.2 + (i / n) * 0.5,
          );
        }
        break;
    }

    /* 底下的小晶體 */
    const small = Math.round((look.druse / 100) * 26);
    if (look.arrange !== 'geode' && look.arrange !== 'float') {
      const r0 = look.arrange === 'single' || look.arrange === 'twin' ? 0.26 : 0.36;
      for (let i = 0; i < small; i++) {
        const a = rand() * TAU;
        const r = r0 + rand() * 0.24;
        put(
          [Math.cos(a) * r, 0.01, Math.sin(a) * r],
          [Math.cos(a) * 0.5 + rand() - 0.5, 1, Math.sin(a) * 0.5 + rand() - 0.5],
          rand() * TAU,
          (long ? 0.2 : 0.17) * (0.5 + rand() * 0.8),
          0.42 + rand() * 0.4,
        );
      }
    }

    /* 量大小，縮到放得進畫面 */
    let radius = 0.2;
    let top = 0.2;
    for (const c of list)
      for (const s of c.solids) {
        const pts: Vec3[] = s.round
          ? [
              [s.round, 0, 0],
              [0, s.round, 0],
              [-s.round, 0, 0],
              [0, 0, s.round],
            ]
          : faces(s.planes).flatMap((f) => f.ring);
        for (const p of pts) {
          const v = spun(c.turn, [p[0] + s.center[0], p[1] + s.center[1], p[2] + s.center[2]]);
          radius = Math.max(radius, Math.hypot(v[0] * c.scale + c.at[0], v[2] * c.scale + c.at[2]));
          top = Math.max(top, v[1] * c.scale + c.at[1]);
        }
      }
    const fit =
      Math.min(1.12 / (shell ? Math.max(1, radius) : radius), 1.75 / top) * (look.size / 100);
    const k = Math.min(fit, 1.6 * (look.size / 100));
    for (const c of list) {
      c.at = [c.at[0] * k, c.at[1] * k, c.at[2] * k];
      c.scale *= k;
    }
    radius *= k;
    top *= k;

    /* 底下的石頭 */
    const lumps: Lump[] = [];
    const rock = look.rock === 'none' || shell ? 0 : look.rockSize / 100;
    if (rock > 0) {
      const wide = look.arrange === 'float' ? 0.45 : Math.min(0.85, 0.22 + radius * 0.55);
      lumps.push({
        at: [0, -0.02, 0],
        size: [wide * (0.55 + rock * 0.5), 0.1 + rock * 0.14, wide * (0.5 + rock * 0.5)],
        turn: rand() * TAU,
        seed: look.seed,
        shade: 0,
      });
      const m = 5 + Math.round(rock * 9);
      for (let i = 0; i < m; i++) {
        const a = start + (i / m) * TAU + rand() * 0.4;
        const r = wide * (0.55 + rand() * 0.4) * (0.6 + rock * 0.45);
        const s = (0.09 + rand() * 0.15) * (0.6 + rock * 0.7);
        lumps.push({
          at: [Math.cos(a) * r, rand() * 0.05, Math.sin(a) * r],
          size: [s * (0.9 + rand() * 0.6), s * (0.7 + rand() * 0.6), s * (0.9 + rand() * 0.5)],
          turn: rand() * TAU,
          seed: look.seed + i * 7 + 3,
          shade: rand() * 0.5 - 0.25,
        });
      }
    }
    return {
      crystals: list,
      lumps,
      shell: shell ? k : 0,
      radius: Math.max(radius, shell ? 1.05 * k : 0),
      top: shell ? 1.7 * k : top,
    };
  };

  return { random, faces, cluster, shape, spun, aim, unit, dot, cross };
}
export type CrystalKit = ReturnType<typeof crystalKit>;
