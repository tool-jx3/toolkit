/** 底座：形狀、地面、磁鐵洞、前面的名字。單位 mm；上緣在 y＝height，中心在原點。 */
import {
  ball,
  box,
  chain,
  drum,
  egg,
  HERE,
  minus,
  moved,
  type P3,
  type Shape,
  spin,
  stick,
  union,
} from '@/core/sdf';
import { dice, type Kit, type Tone } from './kit';

export const BASES = ['round', 'square', 'hex', 'tall', 'none'] as const;
export type BaseShape = (typeof BASES)[number];
export const GROUNDS = [
  'plain',
  'slab',
  'cobble',
  'wood',
  'grass',
  'rock',
  'sand',
  'snow',
  'water',
  'ruin',
  'grave',
  'circle',
] as const;
export type Ground = (typeof GROUNDS)[number];

export interface BaseSpec {
  shape: BaseShape;
  ground: Ground;
  /** 直徑（邊長）mm */
  size: number;
  /** 磁鐵洞：直徑、深度；0＝不要 */
  magnet: number;
  depth: number;
  seed: number;
}
/** 底座的厚度（mm） */
export const thickOf = (b: Pick<BaseSpec, 'shape'>): number =>
  b.shape === 'none' ? 1.2 : b.shape === 'tall' ? 7 : 3;
/** 人站的地方有多高 */
export const floorOf = (b: Pick<BaseSpec, 'shape' | 'ground'>): number =>
  thickOf(b) + (b.shape === 'none' || b.ground === 'plain' ? 0 : 0.5);

/** 名字：平面的距離（mm），畫在底座前面 */
export interface Plate {
  width: number;
  height: number;
  /** 每格 mm */
  step: number;
  cols: number;
  rows: number;
  data: Float32Array;
}

const noise = (seed: number) => {
  const a = dice(seed);
  const [p, q, r, s] = [a() * 9, a() * 9, a() * 9, a() * 9];
  return (x: number, z: number) =>
    (Math.sin(x * 0.9 + p) * Math.cos(z * 0.8 + q) +
      Math.sin(x * 0.45 - z * 0.6 + r) +
      Math.sin(z * 1.7 + x * 0.7 + s) * 0.4) /
    2.4;
};

function rim(b: BaseSpec): {
  shape: Shape;
  inside: (x: number, z: number, m: number) => boolean;
  half: number;
} {
  const h = b.size / 2;
  const t = thickOf(b);
  if (b.shape === 'square')
    return {
      shape: b.size
        ? moved(
            {
              f: (x, y, z) => {
                const slope = (y - t / 2) * 0.22;
                const u = Math.abs(x) - (h - 0.5 - slope);
                const w = Math.abs(z) - (h - 0.5 - slope);
                const d =
                  Math.hypot(Math.max(u, 0), Math.max(w, 0)) + Math.min(Math.max(u, w), 0) - 0.4;
                return Math.max(d, Math.abs(y - t / 2) - t / 2) * 0.95;
              },
              at: [0, t / 2, 0],
              r: Math.hypot(h, h) + t,
            },
            [0, 0, 0],
          )
        : ball([0, 0, 0], 1),
      inside: (x, z, m) => Math.abs(x) < h - 1 - m && Math.abs(z) < h - 1 - m,
      half: h,
    };
  if (b.shape === 'hex')
    return {
      shape: drum([0, 0, 0], t, h, h - t * 0.22, { sides: 6, turn: 30, round: 0.3 }),
      inside: (x, z, m) => {
        for (let i = 0; i < 6; i++) {
          const a = (i * 60 * Math.PI) / 180 + Math.PI / 6;
          if (x * Math.cos(a) + z * Math.sin(a) > h - 1 - m) return false;
        }
        return true;
      },
      half: h,
    };
  if (b.shape === 'tall')
    return {
      shape: union([
        drum([0, 0, 0], 1.6, h, h, { round: 0.3 }),
        drum([0, 1.2, 0], 5.6, h - 1.4, h - 2, { round: 0.2 }),
        drum([0, 5.2, 0], t, h - 0.8, h - 0.8, { round: 0.3 }),
      ]),
      inside: (x, z, m) => Math.hypot(x, z) < h - 1.4 - m,
      half: h,
    };
  return {
    shape: drum([0, 0, 0], t, h, h - t * 0.22, { round: 0.3 }),
    inside: (x, z, m) => Math.hypot(x, z) < h - 1 - m,
    half: h,
  };
}

export function putBase(k: Kit, b: BaseSpec, feet: readonly P3[], plate: Plate | null): void {
  const t = thickOf(b);
  const add = (s: Shape, tone: Tone, g?: string, kk = 0) =>
    k.put(HERE, s, tone, { g, k: kk / k.scale });
  const rnd = dice(b.seed + 31);
  if (b.shape === 'none') {
    /* 只有腳底下的一小片，給有自己底座的人黏上去 */
    add(
      chain(
        feet.map(([x, , z]): P3 => [x, 0.3, z]),
        feet.map(() => 1.9),
      ),
      'base',
      'pad',
      1,
    );
    /* 上面切平 */
    k.put(HERE, { f: (_x, y) => 1.2 - y, at: [0, 60, 0], r: 60 }, 'base', {
      g: 'pad',
      mode: 'cut',
    });
    return;
  }
  const { shape, inside, half } = rim(b);
  add(shape, 'base', 'base');
  const top = (s: Shape): Shape => {
    /* 地面不可以超出底座 */
    const f = s.f;
    return {
      ...s,
      f: (x, y, z) => Math.max(f(x, y, z), Math.min(y - t + 0.4, shape.f(x, t * 0.6, z) + 0.7)),
    };
  };
  const free = (x: number, z: number, r: number) =>
    feet.every((p) => Math.hypot(p[0] - x, p[2] - z) > r);
  const spots = (n: number, r: number, m = 1): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i < n * 30 && out.length < n; i++) {
      const [x, z] = [(rnd() * 2 - 1) * half, (rnd() * 2 - 1) * half];
      if (
        inside(x, z, m) &&
        free(x, z, r) &&
        out.every((p) => Math.hypot(p[0] - x, p[1] - z) > r * 0.7)
      )
        out.push([x, z]);
    }
    return out;
  };
  const disc = (fn: (x: number, z: number) => number, slope = 0.75): Shape => ({
    f: (x, y, z) => Math.max((y - t - fn(x, z)) * slope, t - 1 - y, shape.f(x, t * 0.5, z) + 0.6),
    at: [0, t, 0],
    r: half * 1.5 + 2,
  });
  const n = noise(b.seed);
  const pebbles = (count: number, tone: Tone = 'ground', big = 1) => {
    for (const [x, z] of spots(count, 2.6 * big, 0.8)) {
      const r = (0.6 + rnd() * 0.8) * big;
      add(
        moved(
          union([
            box([0, 0, 0], [r, r * 0.66, r * 0.85], r * 0.35),
            box([r * 0.3, r * 0.2, 0], [r * 0.6, r * 0.6, r * 0.7], r * 0.3),
          ]),
          [x, t + 0.4, z],
          spin(rnd() * 30, rnd() * 360, rnd() * 30),
        ),
        tone,
      );
    }
  };
  const tuft = (count: number, tone: Tone = 'plant') => {
    for (const [x, z] of spots(count, 2.4)) {
      const m = 6;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * Math.PI * 2 + rnd();
        const h = 1.6 + rnd() * 1.6;
        add(
          stick(
            [x + Math.cos(a) * 0.35, t, z + Math.sin(a) * 0.35],
            [x + Math.cos(a) * (0.7 + h * 0.3), t + h, z + Math.sin(a) * (0.7 + h * 0.3)],
            0.45,
            0.2,
          ),
          tone,
          `tuft${x}`,
          0.1,
        );
      }
    }
  };
  switch (b.ground) {
    case 'plain':
      break;
    case 'slab': {
      const s = 5.4;
      const turn = 0.24;
      add(
        disc((x0, z0) => {
          const x = x0 * Math.cos(turn) - z0 * Math.sin(turn);
          const z = x0 * Math.sin(turn) + z0 * Math.cos(turn);
          const row = Math.floor(z / s);
          const u = x / (s * 1.4) + (row & 1) * 0.5;
          const e = Math.min(
            Math.min(u - Math.floor(u), 1 - (u - Math.floor(u))) * s * 1.4,
            Math.min(z / s - row, 1 - z / s + row) * s,
          );
          const lift = Math.sin(Math.floor(u) * 12.9 + row * 78.2) * 0.12;
          return Math.min(0.5 + lift, (e - 0.12) * 1.3) + n(x0, z0) * 0.05;
        }, 0.6),
        'ground',
        'top',
      );
      pebbles(4);
      break;
    }
    case 'cobble': {
      const pts: [number, number, number][] = [];
      for (let i = 0; i < 900 && pts.length < 240; i++) {
        const [x, z] = [(rnd() * 2 - 1) * half, (rnd() * 2 - 1) * half];
        if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > 2.5)) pts.push([x, z, rnd()]);
      }
      /* 只跟附近的石頭比 */
      const step = 2.5;
      const side = Math.ceil((half * 2) / step) + 1;
      const near = Array.from({ length: side * side }, (_, i) => {
        const [cx, cz] = [
          ((i % side) + 0.5) * step - half,
          (Math.floor(i / side) + 0.5) * step - half,
        ];
        return pts.filter(
          (p) => Math.abs(p[0] - cx) < step * 2.1 && Math.abs(p[1] - cz) < step * 2.1,
        );
      });
      const at = (v: number) => Math.max(0, Math.min(side - 1, Math.floor((v + half) / step)));
      add(
        disc((x, z) => {
          let a = 9;
          let c = 9;
          for (const p of near[at(z) * side + at(x)] ?? []) {
            const d = Math.hypot(p[0] - x, p[1] - z);
            if (d < a) {
              c = a;
              a = d;
            } else if (d < c) c = d;
          }
          return Math.min(0.55, (c - a - 0.18) * 0.62);
        }, 0.6),
        'ground',
        'top',
      );
      break;
    }
    case 'wood': {
      const w = 4.6;
      add(
        disc((x, z) => {
          const u = z / w + 0.5;
          const i = Math.floor(u);
          const e = Math.min(u - i, 1 - u + i) * w;
          return (
            Math.min(0.5, (e - 0.1) * 1.5) -
            0.12 * Math.abs(Math.sin(z * 4.4 + Math.sin(x * 0.3 + i * 2) * 1.4)) * (e > 0.4 ? 1 : 0)
          );
        }, 0.6),
        'wood',
        'top',
      );
      for (let i = -4; i <= 4; i++)
        for (const s of [1, -1]) {
          const [x, z] = [s * (half - 3.4 - (i & 1)), i * w];
          if (inside(x, z, 0.8)) add(ball([x, t + 0.35, z], 0.5), 'metal');
        }
      break;
    }
    case 'grass':
      add(
        disc((x, z) => 0.45 + n(x, z) * 0.35),
        'ground',
        'top',
      );
      tuft(Math.round(half * 0.55));
      pebbles(4, 'base');
      break;
    case 'rock':
      add(
        disc(
          (x, z) => 0.5 + Math.round((n(x * 0.8, z * 0.8) + 0.4) * 3) * 0.22 + n(z, x) * 0.12,
          0.45,
        ),
        'ground',
        'top',
      );
      pebbles(9, 'ground', 1.5);
      break;
    case 'sand':
      add(
        disc((x, z) => 0.4 + 0.24 * Math.sin((x + n(x, z) * 1.6) * 1.8 + z * 0.5)),
        'ground',
        'top',
      );
      pebbles(3);
      break;
    case 'snow':
      add(
        disc((x, z) => 0.5 + n(x * 0.6, z * 0.6) * 0.5),
        'light',
        'top',
      );
      for (const [x, z] of spots(4, 3))
        add(egg([x, t + 0.2, z], [1.8 + rnd(), 1, 1.5 + rnd()]), 'light', 'top', 1);
      tuft(3, 'wood');
      break;
    case 'water': {
      const rings = [...feet.slice(0, 2)].map((p) => [p[0], p[2]] as const);
      add(
        disc((x, z) => {
          let v = 0.42 + n(x, z) * 0.16;
          for (const [a, c] of rings) {
            const d = Math.hypot(x - a, z - c);
            v += (0.26 * Math.cos(d * 2.4)) / (1 + d * 0.28);
          }
          return v;
        }, 0.6),
        'glow',
        'top',
      );
      pebbles(4, 'base', 1.4);
      break;
    }
    case 'ruin': {
      add(
        disc((x, z) => 0.45 + n(x, z) * 0.2),
        'ground',
        'top',
      );
      const [x, z] = [half * 0.42, -half * 0.5];
      add(
        top(
          moved(
            union([
              drum([0, -1, 0], 1.4, 3, 3, { sides: 4, turn: 45, round: 0.2 }),
              minus(
                drum([0, 1, 0], 8.4, 2.1, 2, { round: 0.1 }),
                union(
                  Array.from({ length: 10 }, (_, i) =>
                    stick(
                      [Math.cos((i / 10) * 6.283) * 2.3, 0, Math.sin((i / 10) * 6.283) * 2.3],
                      [Math.cos((i / 10) * 6.283) * 2.2, 12, Math.sin((i / 10) * 6.283) * 2.2],
                      0.42,
                    ),
                  ),
                ),
              ),
            ]),
            [x, t, z],
            spin(0, 20, 0),
          ),
        ),
        'light',
        'col',
      );
      k.put(HERE, moved(box([0, 3, 0], [4, 3, 4], 0.4), [x, t + 8, z], spin(24, 0, 18)), 'light', {
        g: 'col',
        mode: 'cut',
      });
      pebbles(8, 'light', 1.2);
      break;
    }
    case 'grave': {
      add(
        disc((x, z) => 0.45 + n(x, z) * 0.35),
        'ground',
        'top',
      );
      const [x, z] = [half * 0.36, -half * 0.52];
      add(
        moved(
          minus(
            union([
              box([0, 2.6, 0], [2.6, 3.2, 0.8], 0.3),
              moved(drum([0, -0.8, 0], 0.8, 2.6, 2.6, { round: 0.2 }), [0, 5.8, 0], spin(90, 0, 0)),
            ]),
            union([box([0, 5.4, 0.9], [0.35, 1.9, 0.4]), box([0, 6, 0.9], [1.2, 0.35, 0.4])]),
          ),
          [x, t, z],
          spin(-7, -14, 5),
        ),
        'light',
      );
      for (const [a, c] of spots(2, 3.4))
        add(
          union(
            [ball([a, t + 1.3, c], 1.25), box([a, t + 0.6, c + 0.6], [0.7, 0.6, 0.7], 0.2)],
            0.3,
          ),
          'light',
        );
      tuft(4);
      break;
    }
    case 'circle': {
      const R = half - 2.4;
      const line = (d: number) => Math.min(0.55, 0.62 - Math.abs(d) * 1.5);
      add(
        disc((x, z) => {
          const d = Math.hypot(x, z);
          const a = Math.atan2(x, z);
          let v = Math.max(line(d - R), line(d - R * 0.78), line(d - R * 0.34));
          for (let s = 0; s < 2; s++)
            for (let i = 0; i < 3; i++) {
              const b2 = ((i * 120 + s * 60 + 60) * Math.PI) / 180;
              const e = x * Math.sin(b2) + z * Math.cos(b2) - R * 0.39;
              if (d < R * 0.78) v = Math.max(v, line(e));
            }
          const m = Math.abs((((a / 6.2832) * 24 + 24) % 1) - 0.5);
          if (d > R * 0.8 && d < R * 0.97) v = Math.max(v, 0.5 - Math.max(0, m - 0.16) * 6);
          return Math.max(0.06, v);
        }, 0.5),
        'glow',
        'top',
      );
      break;
    }
  }
  if (plate) {
    /* 前面的名牌：微微往外斜的一小塊，字凸出來 */
    const w = Math.min(plate.width + 2.4, b.size * 0.92);
    const h = Math.max(2.4, Math.min(t - 0.2, 4.6));
    const z =
      half +
      (b.shape === 'hex' || b.shape === 'square'
        ? 0
        : -(half - Math.sqrt(Math.max(0, half * half - (w * w) / 4))) * 0.45);
    add(box([0, h / 2 + 0.1, z - 1.2], [w / 2, h / 2, 2.2], 0.3), 'base', 'name');
    const k0 = Math.min(1, (h - 0.7) / plate.height, (w - 1.4) / plate.width);
    const face = z + 1;
    add(
      {
        f: (x, y, zz) => {
          const u = (x / k0 / plate.step + plate.cols / 2) | 0;
          const v = (plate.rows / 2 - (y - h / 2 - 0.1) / k0 / plate.step) | 0;
          const inR = u >= 0 && v >= 0 && u < plate.cols && v < plate.rows;
          const d = inR
            ? (plate.data[v * plate.cols + u] as number) * k0
            : Math.max(
                0.6,
                Math.hypot(
                  Math.max(0, Math.abs(x) - (plate.width * k0) / 2),
                  Math.max(0, Math.abs(y - h / 2) - (plate.height * k0) / 2),
                ),
              );
          return Math.max(d * 0.8, Math.abs(zz - face) - 0.42);
        },
        at: [0, h / 2, face],
        r: Math.hypot(plate.width, plate.height) / 2 + 1,
      },
      'trim',
      'letters',
    );
  }
  if (b.magnet > 0)
    k.put(HERE, drum([0, -1, 0], Math.min(b.depth, t - 0.8), b.magnet / 2), 'base', {
      g: 'magnet',
      mode: 'bore',
    });
}
