/** 頭上戴的、眼鏡、脖子上的、背後的、手套。 */
import {
  ball,
  box,
  chain,
  egg,
  type Field,
  grown,
  type P3,
  plate,
  ring,
  type Shape,
  stick,
  union,
} from '@/core/sdf';
import { armShapes, headSolid, onHead, put, stickOn, torso } from './base';
import type { Item } from './clothes';
import { any, band, even, line, type Maker, not, oval, pair, puff, stripes } from './kit';
import {
  above,
  alice,
  bow,
  cap,
  chest,
  cross,
  flower,
  headband,
  heartPlate,
  hood,
  hoop,
  knob,
  onEars,
  pin,
  starPlate,
} from './shapes';

const GOLD = '#e9bd55';
const WHITE = '#fffdf8';
const hat = (label: string, ink: Item['ink'], make: Item['make'], hideEars = false): Item => ({
  label,
  ink,
  make,
  ...(hideEars ? { hideEars } : null),
});
/** 夾在旁邊的 */
const clip = (...a: Parameters<typeof hat>): Item => ({ ...hat(...a), light: true });
/** 蓋住尾巴的背包、披風 */
const pack = (...a: Parameters<typeof hat>): Item => ({ ...hat(...a), hideTail: true });

/** 立著的圓柱：底在 y＝0，下面半徑 a、上面半徑 b、高 h */
const tub = (a: number, b: number, h: number, round = 0.25): Shape => ({
  f: (x, y, z) => {
    const t = Math.max(0, Math.min(1, y / h));
    const d = Math.hypot(x, z) - (a + (b - a) * t) + round;
    const e = Math.max(-y, y - h) + round;
    return (d > 0 && e > 0 ? Math.hypot(d, e) - round : Math.max(d, e) - round) * 0.92;
  },
  at: [0, h / 2, 0],
  r: Math.hypot(h / 2, Math.max(a, b)) + 0.2,
});
/** 帽簷：半徑 r、厚 t，邊緣往下 drop，wave＝起伏 */
const brim = (r: number, t = 0.26, drop = 0.6, wave = 0): Shape => ({
  f: (x, y, z) => {
    const q = Math.hypot(x, z);
    const w = q / r;
    const h = -drop * w * w + (wave ? Math.sin(Math.atan2(x, z) * 5) * wave * w * w : 0);
    const e = q - r + t;
    const d = Math.abs(y - h) - 0;
    return (Math.hypot(Math.max(0, e), d) - t) * 0.8;
  },
  at: [0, -drop / 2, 0],
  r: r + 0.6,
});
/** 頭頂：y＝0 是頭頂往下一點，往後仰 back 度、往旁邊歪 side 度 */
const seat = (
  s: Shape | readonly Shape[],
  back = -8,
  side = 0,
  at: P3 = [0, 9.05, -0.4],
  k = 1,
): Shape[] =>
  (Array.isArray(s) ? (s as Shape[]) : [s as Shape]).map((v) => put(v, at, back, 0, side, k));
const tuft = (r: number, at: P3): Shape[] => {
  const list: Shape[] = [ball(at, r)];
  for (let i = 0; i < 26; i++) {
    const y = 1 - ((i + 0.5) / 26) * 2;
    const a = i * 2.399;
    const q = Math.sqrt(1 - y * y);
    list.push(
      ball(
        [
          at[0] + Math.cos(a) * q * r * 0.82,
          at[1] + y * r * 0.82,
          at[2] + Math.sin(a) * q * r * 0.82,
        ],
        r * 0.34,
      ),
    );
  }
  return list;
};
const ribs = (s: Shape, n: number, deep: number): Shape => ({
  ...s,
  f: (x, y, z) => (s.f(x, y, z) + deep * (0.5 - 0.5 * Math.cos(Math.atan2(x, z) * n))) * 0.85,
  r: s.r + deep,
});
const eyesOnTop = (m: Maker, at: P3 = [2.5, 9.2, 2.6], r = 1.25) => {
  m.put('head', 'a', pair(ball(at, r)), { mat: 'fur', print: false });
  m.put('head', WHITE, pair(ball([at[0], at[1] + 0.1, at[2] + 0.42], r * 0.82)), {
    mat: 'plastic',
    print: false,
    ink1: '#33272f',
    m1: even((x, y, z) => Math.max(Math.hypot(x - at[0], y - at[1] - 0.15) - r * 0.45, at[2] - z)),
  });
};

export const HEAD_LIST = {
  beanie: hat('毛線帽', ['#e2685f', WHITE, WHITE], (m) => {
    m.put('head', 'a', cap(0.5, above(6.7, 5.7)), { mat: 'knit' });
    m.put('head', 'b', headband(0.62, 6.75, 5.75, 0.75), { mat: 'knit', print: false });
    m.put('head', 'c', tuft(1.35, [0, 11, -0.4]), { mat: 'fur', k: 0.2 });
  }),
  beret: hat('貝雷帽', ['#c5454f', '#a3323d', '#a3323d'], (m) => {
    m.put(
      'head',
      'a',
      seat([puff([0, 0.75, 0], [4.7, 1.5, 4.5], 2.2)], -12, 12, [-0.6, 9.0, -0.3]),
      {},
    );
    m.put(
      'head',
      'b',
      seat(
        [ring([0, -0.25, 0], 3.5, 0.32), stick([0, 2.1, 0], [0.15, 2.9, 0], 0.22, 0.16)],
        -12,
        12,
        [-0.6, 9.0, -0.3],
      ),
      { print: false },
    );
  }),
  cap: hat('棒球帽', ['#4c73c4', WHITE, '#f1c14e'], (m) => {
    m.put('head', 'a', cap(0.42, above(7.3, 6.1)), {
      m1: any(
        ...[0, 60, 120].map((a) => {
          const [s, c] = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
          return ((x, _y, z) => Math.abs(x * c - z * s) - 0.05) as Field;
        }),
      ),
      ink1: 'b',
    });
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const h = 7.35 + (z - 4) * 0.12 - x * x * 0.035;
          const e = Math.hypot(x / 1.12, z - 3.6) - 4.9;
          return Math.max(Math.hypot(Math.max(0, e + 0.24), y - h) - 0.24, 3 - z) * 0.8;
        },
        at: [0, 7.2, 5.5],
        r: 5.8,
      },
      { print: false },
    );
    m.put('head', 'b', stickOn(starPlate(0.95, 0.3, 0.2), 0, 40, 0.42), {
      print: false,
      cell: 0.12,
    });
    m.put('head', 'b', ball([0, 10.35, 0], 0.42), { print: false });
  }),
  bucket: hat('漁夫帽', ['#8fb7a0', '#6f9a84', WHITE], (m) => {
    m.put('head', 'a', seat(tub(4.6, 3.7, 2.6, 0.7), -6, 0, [0, 7.7, -0.3]), {});
    m.put(
      'head',
      'a',
      seat(
        {
          f: (x, y, z) => {
            const q = Math.hypot(x, z);
            const h = -(q - 4.4) * 0.75;
            return Math.max(Math.abs(y - h) - 0.24, q - 6.9, 4.2 - q) * 0.75;
          },
          at: [0, -0.8, 0],
          r: 7.4,
        },
        -6,
        0,
        [0, 8.0, -0.3],
      ),
      { m1: any((x, _y, z) => Math.abs(Math.hypot(x, z) - 6.2) - 0.06), ink1: 'b' },
    );
    m.put('head', 'b', seat(ring([0, 0.25, 0], 4.42, 0.4), -6, 0, [0, 7.8, -0.3]), {
      print: false,
    });
  }),
  straw: hat('草帽', ['#efcf86', '#d9534f', '#f6e3b0'], (m) => {
    m.put('head', 'a', seat(tub(4.0, 3.3, 2.5, 1), -10, 0, [0, 8.1, -0.4]), { mat: 'knit' });
    m.put('head', 'a', seat(brim(7.6, 0.26, 0.9), -10, 0, [0, 8.5, -0.4]), { mat: 'knit' });
    m.put('head', 'b', seat(ring([0, 0.55, 0], 3.86, 0.5), -10, 0, [0, 8.1, -0.4]), {
      mat: 'satin',
      print: false,
    });
  }),
  flowerhat: hat('花邊寬帽', ['#fbe6ea', '#e88aa0', '#ffffff'], (m) => {
    m.put('head', 'a', seat(tub(3.9, 3.4, 2.3, 1), -14, 0, [0, 8.2, -0.5]), {});
    m.put('head', 'a', seat(brim(7.8, 0.24, 1.0, 0.45), -14, 0, [0, 8.6, -0.5]), {});
    m.put('head', 'b', seat(ring([0, 0.55, 0], 3.75, 0.5), -14, 0, [0, 8.2, -0.5]), {
      mat: 'satin',
      print: false,
    });
    m.put(
      'head',
      'b',
      bow(1.4).map((s) => put(s, [2.6, 9.0, 3.1], -10, 40, -10, 1.35)),
      { mat: 'satin', print: false, k: 0.1 },
    );
    m.put(
      'head',
      'c',
      flower(1.1).map((s) => put(s, [1.0, 9.0, 3.9], -10, 14)),
      { print: false, k: 0.1, m1: (x, y) => Math.hypot(x - 1, y - 9) - 0.36, ink1: GOLD },
    );
  }),
  tophat: hat('高禮帽', ['#3a3644', '#b8404c', '#b8404c'], (m) => {
    m.put(
      'head',
      'a',
      seat([tub(2.6, 2.95, 4, 0.25), brim(4.4, 0.24, -0.5)], -6, -10, [0.6, 9.1, 0.2]),
      { mat: 'satin' },
    );
    m.put('head', 'b', seat(tub(2.76, 2.82, 0.95, 0.12), -6, -10, [0.6, 9.35, 0.2]), {
      mat: 'satin',
      print: false,
    });
  }),
  witch: hat('女巫帽', ['#4c3f78', '#f0a93d', GOLD], (m) => {
    m.put('head', 'a', seat([brim(7.4, 0.26, 0.7, 0.25)], -10, 0, [0, 8.7, -0.3]), {});
    m.put(
      'head',
      'a',
      seat(
        [
          stick([0, 0, 0], [0.1, 3.2, -0.2], 3.9, 1.9),
          stick([0.1, 3.2, -0.2], [1.2, 5.7, -0.7], 1.9, 0.85),
          stick([1.2, 5.7, -0.7], [2.9, 6.4, -0.6], 0.8, 0.22),
        ],
        -10,
        0,
        [0, 8.6, -0.3],
      ),
      { k: 0.8, cut: seat(box([0, -5, 0], [9, 5, 9]), -10, 0, [0, 8.4, -0.3]) },
    );
    m.put('head', 'b', seat(tub(3.95, 3.55, 1.0, 0.2), -10, 0, [0, 8.8, -0.3]), {
      mat: 'satin',
      print: false,
    });
    m.put('head', 'c', put(box([0, 0, 0], [0.85, 0.7, 0.2], 0.12), [0, 9.7, 3.55], -14), {
      mat: 'metal',
      print: false,
      cut: [put(box([0, 0, 0], [0.45, 0.32, 1], 0.05), [0, 9.7, 3.55], -14)],
    });
  }),
  wizard: hat('星星巫師帽', ['#3f57a6', '#ffdf7e', '#ffdf7e'], (m) => {
    m.put(
      'head',
      'a',
      seat(
        [stick([0, 0, 0], [0, 3.6, 0], 4.0, 2.0), stick([0, 3.6, 0], [-0.5, 7.6, -0.4], 2.0, 0.3)],
        -10,
        0,
        [0, 8.4, -0.3],
      ),
      { k: 0.6, mat: 'satin', cut: seat(box([0, -5, 0], [9, 5, 9]), -10, 0, [0, 8.2, -0.3]) },
    );
    m.put('head', 'b', seat(ring([0, 0.1, 0], 4.05, 0.5), -10, 0, [0, 8.4, -0.3]), {
      mat: 'metal',
      print: false,
    });
    m.put(
      'head',
      'c',
      (
        [
          [-1.5, 10.2, 3.0, -20, 0.85],
          [1.2, 11.8, 2.05, 14, 0.7],
          [0.1, 13.8, 0.9, 0, 0.5],
          [1.9, 9.9, 3.0, 24, 0.5],
        ] as const
      ).map(([x, y, z, r, k]) => put(starPlate(1, 0.3, 0.2), [x, y, z], -18, x * 14, r, k)),
      { mat: 'metal', print: false, cell: 0.11 },
    );
  }),
  crown: hat('皇冠', ['#f0c04e', '#e0505c', '#5b9be0'], (m) => {
    m.put(
      'head',
      'a',
      seat(
        {
          f: (x, y, z) => {
            const a = Math.atan2(x, z);
            const q = Math.hypot(x, z);
            const top = 1.15 + 1.5 * Math.abs((((a / (Math.PI * 2)) * 6 + 6.5) % 1) - 0.5) * 2;
            return Math.max(Math.abs(q - 2.7 - y * 0.16) - 0.24, -y, (y - top) * 0.55) * 0.85;
          },
          at: [0, 1.3, 0],
          r: 4,
        },
        -6,
        8,
        [-0.3, 9.4, 0],
      ),
      { mat: 'metal', print: false },
    );
    m.put(
      'head',
      'a',
      seat(
        Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return ball([Math.sin(a) * 3.15, 2.85, Math.cos(a) * 3.15], 0.4);
        }),
        -6,
        8,
        [-0.3, 9.4, 0],
      ),
      { mat: 'metal', print: false },
    );
    m.put(
      'head',
      'b',
      seat(
        Array.from({ length: 3 }, (_, i) => {
          const a = (i / 3) * Math.PI * 2;
          return egg([Math.sin(a) * 2.95, 0.75, Math.cos(a) * 2.95], [0.45, 0.45, 0.45]);
        }),
        -6,
        8,
        [-0.3, 9.4, 0],
      ),
      { mat: 'plastic' },
    );
    m.put(
      'head',
      'c',
      seat(
        Array.from({ length: 3 }, (_, i) => {
          const a = ((i + 0.5) / 3) * Math.PI * 2;
          return egg([Math.sin(a) * 2.95, 0.75, Math.cos(a) * 2.95], [0.4, 0.4, 0.4]);
        }),
        -6,
        8,
        [-0.3, 9.4, 0],
      ),
      { mat: 'plastic' },
    );
  }),
  tiara: hat('公主頭冠', ['#dfe6f3', '#f59bc0', '#f59bc0'], (m) => {
    m.put('head', 'a', alice(0.3, 1.9, 6.4), { mat: 'metal', print: false });
    const at = (x: number): P3 => [x, 9.45 - x * x * 0.075, 2.25];
    m.put(
      'head',
      'a',
      [-2.6, -1.35, 0, 1.35, 2.6].flatMap((x, i) => {
        const h = [1.0, 1.5, 2.2, 1.5, 1.0][i] as number;
        const p = at(x);
        return [
          stick([x - 0.55, p[1], p[2]], [x, p[1] + h, p[2] + 0.1], 0.2, 0.14),
          stick([x + 0.55, p[1], p[2]], [x, p[1] + h, p[2] + 0.1], 0.2, 0.14),
        ];
      }),
      { mat: 'metal', print: false, cell: 0.12 },
    );
    m.put(
      'head',
      'b',
      [
        put(heartPlate(0.72, 0.4, 0.3), [0, 10.35, 2.5], -10),
        ball([1.35, 10.15, 2.4], 0.3),
        ball([-1.35, 10.15, 2.4], 0.3),
      ],
      { mat: 'plastic', cell: 0.1 },
    );
  }),
  santa: hat('聖誕帽', ['#d2404a', WHITE, WHITE], (m) => {
    m.put(
      'head',
      'a',
      [
        stick([0, 7.4, -0.3], [0.4, 10.4, -0.6], 4.5, 2.4),
        stick([0.4, 10.4, -0.6], [3.4, 11.4, -0.4], 2.3, 1.1),
        stick([3.4, 11.4, -0.4], [5.4, 9.2, 0.2], 1.0, 0.6),
      ],
      { k: 1, cut: [{ f: (x, y, z) => above(7.6, 6.6)(x, y, z) * -1, at: [0, 2, 0], r: 12 }] },
    );
    m.put('head', 'b', headband(0.95, 7.3, 6.5, 0.95), { mat: 'fur', print: false });
    m.put('head', 'c', tuft(1.15, [5.6, 8.4, 0.4]), { mat: 'fur', k: 0.2 });
  }),
  party: hat('派對帽', ['#ff9fb6', '#ffe08a', '#7fc4f0'], (m) => {
    m.put('head', 'a', seat(stick([0, 0.4, 0], [0, 4.6, 0], 2.5, 0.25), -4, -12, [0.8, 9.2, 0.3]), {
      mat: 'satin',
      m1: (x, y, z) => stripes(1.3, 0.5)(x, y + x * 0.5 + z * 0, z),
      ink1: 'b',
      cut: seat(box([0, -4, 0], [5, 4, 5]), -4, -12, [0.8, 9.2, 0.3]),
    });
    m.put('head', 'c', tuft(0.85, [1.85, 14.0, 0]), { mat: 'fur', k: 0.15 });
  }),
  chef: hat('廚師帽', [WHITE, '#eef0f4', '#eef0f4'], (m) => {
    m.put('head', 'b', seat(ribs(tub(3.1, 3.1, 1.9, 0.2), 20, 0.08), -5, 0, [0, 9.0, -0.2]), {
      print: false,
    });
    m.put(
      'head',
      'a',
      seat(
        [
          egg([0, 3.2, 0], [3.4, 1.9, 3.3]),
          ...Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2;
            return egg([Math.sin(a) * 2.4, 3.1, Math.cos(a) * 2.4], [1.9, 1.7, 1.9]);
          }),
        ],
        -5,
        0,
        [0, 9.0, -0.2],
      ),
      { k: 0.35 },
    );
  }),
  nurse: hat('護士帽', [WHITE, '#e2574c', '#e2574c'], (m) => {
    m.put(
      'head',
      'a',
      put(
        {
          f: (x, y, z) =>
            Math.max(
              Math.abs(z + x * x * 0.05) - 0.75,
              y - 1.8 + x * x * 0.03,
              -y - 0.6,
              Math.abs(x) - 2.9 - y * 0.35,
            ) *
              0.8 -
            0.15,
          at: [0, 0.6, 0],
          r: 4.2,
        },
        [0, 9.7, 1.4],
        -18,
      ),
      {},
    );
    m.put(
      'head',
      'b',
      cross(0.72, 0.22).map((s) => put(s, [0, 10.35, 2.05], -18)),
      { print: false, cell: 0.1 },
    );
  }),
  sailor: hat('水手帽', [WHITE, '#3f5687', '#e0505c'], (m) => {
    m.put(
      'head',
      'a',
      seat(
        [puff([0, 1.6, 0], [3.9, 0.95, 3.9], 2.6), tub(3.1, 3.2, 1.3, 0.2)],
        -8,
        12,
        [-0.6, 9.0, 0],
      ),
      {},
    );
    m.put('head', 'b', seat(tub(3.22, 3.3, 0.85, 0.16), -8, 12, [-0.6, 9.1, 0]), { print: false });
    m.put('head', 'c', seat(ball([0, 2.75, 0], 0.5), -8, 12, [-0.6, 9, 0]), { mat: 'knit' });
  }),
  officer: hat('軍官帽', ['#35406a', GOLD, '#23262f'], (m) => {
    m.put(
      'head',
      'a',
      seat(
        [puff([0, 2.1, 0.1], [4.6, 0.95, 4.4], 2.6), tub(3.3, 3.5, 1.7, 0.2)],
        -4,
        0,
        [0, 8.9, 0],
      ),
      {},
    );
    m.put('head', 'b', seat(tub(3.45, 3.5, 0.5, 0.14), -4, 0, [0, 9.1, 0]), {
      mat: 'metal',
      print: false,
    });
    m.put(
      'head',
      'c',
      put(
        {
          f: (x, y, z) =>
            Math.max(
              Math.hypot(Math.max(0, Math.hypot(x, z) - 4.3), y + z * 0.35 - 0.6) - 0.2,
              1.6 - z,
            ) * 0.85,
          at: [0, -0.5, 3],
          r: 4.6,
        },
        [0, 8.9, 0.4],
      ),
      { mat: 'leather', print: false },
    );
    m.put('head', 'b', put(starPlate(0.8, 0.3, 0.2), [0, 10.5, 4.15], -8), {
      mat: 'metal',
      print: false,
      cell: 0.1,
    });
  }),
  detective: hat('獵鹿帽', ['#b08d5f', '#7f6140', '#7f6140'], (m) => {
    const check: Field = (x, y, z) =>
      Math.min(
        Math.abs(((((Math.atan2(x, z) * 4) % 1) + 1) % 1) - 0.5) - 0.09,
        Math.abs(((((y * 0.75) % 1) + 1) % 1) - 0.5) - 0.09,
      );
    m.put('head', 'a', cap(0.45, above(7.5, 6.8)), { m1: check, ink1: 'b', print: false });
    for (const k of [1, -1])
      m.put(
        'head',
        'a',
        {
          f: (x, y, z) => {
            const v = z * k;
            const h = 7.75 - (v - 4) * 0.16 - x * x * 0.05;
            return (
              Math.max(
                Math.hypot(Math.max(0, Math.hypot(x * 1.1, v - 3.8) - 3.6), y - h) - 0.26,
                3 - v,
              ) * 0.8
            );
          },
          at: [0, 7, 5.2 * k],
          r: 4.6,
        },
        { print: false, m1: (x) => Math.abs(((((x * 0.7) % 1) + 1) % 1) - 0.5) - 0.09, ink1: 'b' },
      );
    m.put(
      'head',
      'b',
      bow(0).map((s) => put(s, [0, 10.6, 0], 0, 0, 0, 0.9)),
      { print: false, k: 0.1 },
    );
  }),
  pirate: hat('海盜帽', ['#33303c', GOLD, WHITE], (m) => {
    m.put('head', 'a', cap(0.45, above(8, 7)), { print: false });
    m.put(
      'head',
      'a',
      put(
        {
          f: (x, y, z) => {
            const top = 3.4 - x * x * 0.055 + 1.0 * Math.exp(-x * x * 0.12);
            return (
              Math.max(
                Math.abs(z + x * x * 0.035) - 0.3,
                y - top,
                -y - 0.6 + x * x * 0.012,
                Math.abs(x) - 6.8,
              ) * 0.7
            );
          },
          at: [0, 1.6, -0.6],
          r: 7.6,
        },
        [0, 7.9, 3.7],
        -14,
      ),
      {
        m1: (x, y) => 7.9 + 3.35 - x * x * 0.055 + Math.exp(-x * x * 0.12) - y - 0.42,
        ink1: 'b',
        print: false,
      },
    );
    m.put(
      'head',
      'c',
      [egg([0, 0, 0], [0.95, 0.85, 0.3]), box([0, -0.75, 0], [0.5, 0.4, 0.22], 0.15)].map((s) =>
        put(s, [0, 9.7, 3.75], -14),
      ),
      {
        k: 0.2,
        print: false,
        cell: 0.1,
        m1: even((x, y, z) => Math.max(Math.hypot(x - 0.38, y - 9.72) - 0.24, 2 - z)),
        ink1: 'a',
      },
    );
  }),
  knight: hat(
    '騎士頭盔',
    ['#cbd3de', '#c8434b', GOLD],
    (m) => {
      m.put(
        'head',
        'a',
        cap(0.55, (x, y, z) => Math.max(above(6.2, 1.5)(x, y, z), -9)),
        {
          mat: 'metal',
          print: false,
          m1: any(
            (x) => Math.abs(x) - 0.4,
            (x, y, z) => above(6.75, 2.05)(x, y, z) * -1,
          ),
          ink1: 'c',
        },
      );
      m.put(
        'head',
        'b',
        chain(
          [
            [0, 10.4, 1.4],
            [0, 12.4, 0],
            [0, 12, -3.4],
            [0, 8.6, -6.6],
          ],
          [0.5, 1.05, 1.15, 0.5],
        ),
        { mat: 'fur' },
      );
    },
    true,
  ),
  viking: hat('維京頭盔', ['#b9c0cc', '#8a5f3a', '#fbf1dc'], (m) => {
    m.put('head', 'a', cap(0.5, above(7, 6.2)), {
      mat: 'metal',
      print: false,
      m1: any(
        even((x) => Math.abs(x) - 0.45),
        (x, y, z) => above(7.9, 7.1)(x, y, z) * -1,
      ),
      ink1: 'b',
    });
    m.put(
      'head',
      'c',
      pair(
        chain(
          [
            [5.0, 8.1, 0],
            [7.0, 8.7, 0],
            [7.9, 10.6, 0.2],
            [7.3, 12.2, 0.3],
          ],
          [1.0, 0.85, 0.6, 0.15],
        ),
      ),
      { mat: 'plastic', print: false },
    );
  }),
  kabuto: hat(
    '武士盔',
    ['#a8323c', GOLD, '#2e2a33'],
    (m) => {
      m.put('head', 'c', cap(0.55, above(7.2, 5.4)), {
        mat: 'metal',
        print: false,
        m1: even((x, _y, z) => Math.abs(Math.sin(Math.atan2(x, z) * 5)) * 3 - 0.25),
        ink1: 'b',
      });
      m.put(
        'head',
        'a',
        {
          f: (x, y, z) => {
            const d = headSolid.f(x, y, z) - 0.7 - (7.2 - y) * 0.28;
            return Math.max(Math.abs(d) - 0.2, y - 7.2, 3.4 - y, z - 1.4) * 0.75;
          },
          at: [0, 5, -1],
          r: 9,
        },
        { print: false, m1: stripes(0.95, 0.18), ink1: 'b' },
      );
      m.put(
        'head',
        'b',
        [
          pair(
            chain(
              [
                [0.3, 8.3, 4.6],
                [2.2, 10.2, 4.6],
                [3.6, 13.2, 4.2],
              ],
              [0.5, 0.6, 0.2],
            ),
          ),
          put(ball([0, 0, 0], 0.95), [0, 8.6, 4.8]),
        ],
        { mat: 'metal', print: false },
      );
    },
    true,
  ),
  nun: hat(
    '修女頭巾',
    ['#3a3848', WHITE, WHITE],
    (m) => {
      m.put(
        'head',
        'a',
        cap(0.62, (x, y, z) =>
          Math.max(
            -9,
            any(
              (_a, b, c) => (c - 0.6 + (b - 6) * -0.45) * 0.9,
              (_a, b, c) => above(8.2, 8.2)(0, b, c),
            )(x, y, z),
          ),
        ),
        { mat: 'cloth' },
      );
      m.put(
        'head',
        'b',
        cap(0.42, (x, y, z) =>
          Math.min((z - 2.2 - (y - 6) * 0.45) * 0.9, above(7.5, 7.5)(x, y, z)),
        ),
        { print: false },
      );
    },
    true,
  ),
  veil: hat('新娘頭紗', [WHITE, '#f8dfe6', '#f2a9ba'], (m) => {
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const t = Math.max(0, 9.5 - y);
          const d =
            Math.hypot(x, (z + 0.6) * 1.05) -
            (5.5 + t * 0.32 + 0.35 * Math.sin(Math.atan2(x, z) * 9) * Math.min(1, t / 4));
          return (
            Math.max(
              y > 9.2
                ? headSolid.f(x, y, z) - 0.6
                : Math.abs(Math.max(d, headSolid.f(x, y, z) - 0.6 - t * 0.3)) - 0.3,
              z - 0.4,
              -2 - y,
            ) * 0.7
          );
        },
        at: [0, 4, -2.5],
        r: 10.5,
      },
      { mat: 'film', print: false, cell: 0.24 },
    );
    m.put(
      'head',
      'c',
      [-50, -30, -10, 10, 30, 50].flatMap((a, i) =>
        flower(i % 2 ? 0.95 : 1.15).map((s) =>
          put(
            s,
            [Math.sin((a * Math.PI) / 180) * 5.0, 5.3 + Math.cos((a * Math.PI) / 180) * 4.5, 1.7],
            -18,
            0,
            a * 0.7,
          ),
        ),
      ),
      { print: false, cell: 0.12, k: 0.06 },
    );
  }),
  halo: clip('天使光環', ['#ffe48a', WHITE, WHITE], (m) =>
    m.put('head', 'a', put(ring([0, 0, 0], 2.9, 0.42), [0, 12.4, -0.6], 14), {
      mat: 'glow',
      print: false,
    }),
  ),
  horns: clip('惡魔角', ['#b3323f', '#7f1f2c', '#7f1f2c'], (m) =>
    m.put(
      'head',
      'a',
      pair(
        chain(
          [
            [2.1, 9.0, 1.4],
            [2.9, 10.4, 1.5],
            [2.7, 11.8, 1.6],
          ],
          [0.95, 0.68, 0.14],
        ),
      ),
      { mat: 'plastic', print: false },
    ),
  ),
  bow: hat('大蝴蝶結', ['#ee6f7c', WHITE, WHITE], (m) =>
    m.put(
      'head',
      'a',
      bow(1.0).map((s) => put(s, [0, 10.5, 0.6], -14, 0, 0, 2.4)),
      { mat: 'satin', k: 0.15 },
    ),
  ),
  bows: clip('兩邊蝴蝶結', ['#8fb8ec', WHITE, WHITE], (m) =>
    m.put(
      'head',
      'a',
      pair(
        union(
          bow(1.5).map((s) => put(s, [4.3, 8.1, 2.4], -24, 34, -24, 1.35)),
          0.12,
        ),
      ),
      { mat: 'satin' },
    ),
  ),
  sidebow: clip('耳邊蝴蝶結', ['#ee6f7c', WHITE, WHITE], (m) =>
    m.put(
      'head',
      'a',
      bow(0).map((s) => put(s, [3.4, 8.5, 2.6], -26, 26, -26, 1.75)),
      { mat: 'satin', k: 0.15 },
    ),
  ),
  flowers: clip('花圈', ['#f8b6c5', '#fdf3d8', '#8fbf7c'], (m) => {
    m.put('head', 'c', headband(0.42, 8.2, 7.2, 0.42), { print: false });
    const all: Shape[][] = [[], []];
    for (let i = 0; i < 14; i++) {
      const az = (i / 14) * 360;
      const el = 42 - 6 * (1 - Math.cos((az * Math.PI) / 180));
      (all[i % 2] as Shape[]).push(
        ...flower(i % 2 ? 1.05 : 1.3).map((s) => stickOn(s, az, el, 0.5, i * 20)),
      );
    }
    m.put('head', 'a', all[0] as Shape[], { print: false, cell: 0.13 });
    m.put('head', 'b', all[1] as Shape[], { print: false, cell: 0.13 });
    m.put(
      'head',
      GOLD,
      Array.from({ length: 14 }, (_, i) => {
        const az = (i / 14) * 360;
        return ball(onHead(az, 42 - 6 * (1 - Math.cos((az * Math.PI) / 180)), 0.68), 0.34);
      }),
      { print: false, cell: 0.13 },
    );
  }),
  flowerpin: clip('小花髮夾', ['#ffffff', '#f7c948', '#f7c948'], (m) => {
    m.put(
      'head',
      'a',
      [
        ...flower(1.5).map((s) => stickOn(s, 34, 40, 0.3)),
        ...flower(1.0).map((s) => stickOn(s, 52, 30, 0.3, 20)),
      ],
      { print: false, k: 0.08 },
    );
    m.put('head', 'b', [ball(onHead(34, 40, 0.6), 0.42), ball(onHead(52, 30, 0.5), 0.3)], {
      print: false,
      cell: 0.1,
    });
  }),
  starpin: clip('星星髮夾', ['#ffd45e', '#8fb8ec', '#f59db4'], (m) => {
    m.put('head', 'a', stickOn(starPlate(1.15, 0.45, 0.3), 32, 38, 0.3, 12), {
      mat: 'plastic',
      cell: 0.12,
      print: false,
    });
    m.put('head', 'b', stickOn(starPlate(0.8, 0.4, 0.28), 48, 27, 0.3, -14), {
      mat: 'plastic',
      cell: 0.12,
      print: false,
    });
    m.put('head', 'c', stickOn(heartPlate(0.72, 0.4, 0.3), 20, 48, 0.3, 8), {
      mat: 'plastic',
      cell: 0.12,
      print: false,
    });
  }),
  cherry: clip('櫻桃髮飾', ['#e0424e', '#5f9a50', '#5f9a50'], (m) => {
    m.put('head', 'a', [ball([3.4, 8.9, 3.1], 0.95), ball([5.0, 8.2, 2.3], 0.85)], {
      mat: 'plastic',
      print: false,
    });
    m.put(
      'head',
      'b',
      [
        chain(
          [
            [3.4, 9.6, 3.1],
            [3.9, 10.9, 2.4],
            [4.3, 11.4, 1.9],
          ],
          [0.14, 0.14, 0.18],
        ),
        chain(
          [
            [5.0, 8.9, 2.3],
            [4.8, 10.4, 2.1],
            [4.3, 11.4, 1.9],
          ],
          [0.14, 0.14, 0.18],
        ),
        put(egg([0.8, 0, 0], [0.95, 0.42, 0.2]), [4.3, 11.4, 1.9], 0, 0, 20),
      ],
      { print: false, cell: 0.1 },
    );
  }),
  maid: hat('女僕頭飾', [WHITE, '#3d3f52', '#3d3f52'], (m) => {
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const a = Math.atan2(x, y - 4.6);
          const d = headSolid.f(x, y, z) - 0.95 - 0.28 * Math.cos(a * 15);
          return Math.max(d, 0.1 - headSolid.f(x, y, z), Math.abs(z - 1.9) - 0.34, 6.8 - y) * 0.8;
        },
        at: [0, 8, 1.9],
        r: 7,
      },
      {},
    );
    m.put('head', 'b', alice(0.36, 1.9, 5.6), { mat: 'satin', print: false });
  }),
  alice: hat('髮箍', ['#3d3f52', '#ee6f7c', '#ee6f7c'], (m) => {
    m.put('head', 'a', alice(0.42, 1.2, 4.6), { mat: 'satin' });
    m.put(
      'head',
      'b',
      bow(0).map((s) => put(s, [2.5, 9.4, 1.6], -10, 10, -24, 1.2)),
      { mat: 'satin', print: false, k: 0.1 },
    );
  }),
  headphones: clip('耳機', ['#f59db4', '#fff3f6', '#6f83e0'], (m) => {
    m.put('head', 'a', alice(0.5, 0, 5.6), { mat: 'plastic', print: false });
    m.put('head', 'a', pair(put(tub(2.3, 1.9, 1.5, 0.5), [6.1, 4.5, 0.4], 0, 0, -90)), {
      mat: 'plastic',
      print: false,
    });
    m.put('head', 'b', pair(put(ring([0, 0, 0], 1.9, 0.62), [6.15, 4.5, 0.4], 0, 0, -90)), {
      mat: 'leather',
      print: false,
    });
    m.put('head', 'b', pair(egg([7.55, 4.5, 0.4], [0.3, 1.0, 1.0])), { mat: 'glow', print: false });
  }),
  catears: hat('貓耳髮箍', ['#3b3444', '#f7a9b8', '#f7a9b8'], (m) => {
    m.put('head', 'a', alice(0.34, 1.0, 4.6), { print: false });
    m.put(
      'head',
      'a',
      onEars(
        plate(
          [
            [-1.5, -0.6],
            [1.5, -0.6],
            [0.1, 2.5],
          ],
          0.8,
          { round: 0.5 },
        ),
        [3.1, 9.1, 1.2],
        -22,
      ),
      {
        mat: 'fur',
        m1: even((x, y, z) =>
          Math.max(Math.abs(x - 3.45 - (y - 9.6) * 0.35) - 0.95 + (y - 9) * 0.42, 1.3 - z),
        ),
        ink1: 'b',
      },
    );
  }),
  antlers: clip('麋鹿髮箍', ['#8a5f3a', '#d2404a', '#d2404a'], (m) => {
    m.put('head', 'b', alice(0.4, 1.0, 4.6), { mat: 'satin', print: false });
    m.put(
      'head',
      'a',
      pair(
        union(
          [
            chain(
              [
                [2.4, 9.1, 1],
                [3.4, 11.2, 0.9],
                [3.2, 13.2, 0.8],
              ],
              [0.5, 0.48, 0.38],
            ),
            stick([3.3, 11.0, 0.9], [4.9, 12.3, 0.9], 0.42, 0.34),
            stick([3.0, 10.4, 1], [2.0, 11.6, 1], 0.38, 0.3),
          ],
          0.25,
        ),
      ),
      { mat: 'fur' },
    );
  }),
  sprout: clip('小芽', ['#8fc56b', '#6fa552', '#6fa552'], (m) => {
    m.put(
      'head',
      'b',
      chain(
        [
          [0, 9.6, 0.4],
          [0.15, 11.1, 0.4],
          [0, 11.9, 0.4],
        ],
        [0.24, 0.2, 0.2],
      ),
      { print: false, cell: 0.1 },
    );
    m.put(
      'head',
      'a',
      [
        put(egg([1.25, 0.1, 0], [1.35, 0.72, 0.28]), [0, 11.8, 0.4], -20, 0, 22),
        put(egg([-1.05, 0.1, 0], [1.15, 0.62, 0.28]), [0, 11.8, 0.4], -20, 0, -18),
      ],
      { cell: 0.12, print: false },
    );
  }),
  egg: hat('蛋殼帽', ['#fff6e4', '#f3e2c0', '#f3e2c0'], (m) =>
    m.put(
      'head',
      'a',
      cap(0.5, (x, y, z) => {
        const a = Math.atan2(x, z);
        const u = Math.abs((((((a * 11) / (Math.PI * 2)) % 1) + 1) % 1) - 0.5) * 2;
        return (7.4 + u * 1.3 - y) * 0.6;
      }),
      { mat: 'plastic', print: false },
    ),
  ),
  fried: hat('荷包蛋', [WHITE, '#ffc73a', '#ffc73a'], (m) => {
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const a = Math.atan2(x, z);
          const r = 3.7 + 0.45 * Math.sin(a * 3 + 1) + 0.25 * Math.sin(a * 5);
          return Math.max(headSolid.f(x, y, z) - 0.42, Math.hypot(x, z) - r, 5 - y) * 0.85;
        },
        at: [0, 9, 0],
        r: 4.8,
      },
      { mat: 'plastic', print: false },
    );
    m.put('head', 'b', egg([0.3, 9.95, 0.4], [1.65, 1.15, 1.65]), { mat: 'plastic' });
  }),
  orange: hat('頭上一顆橘子', ['#f7993c', '#6fa552', '#6fa552'], (m) => {
    m.put('head', 'a', egg([0, 11.5, 0], [2.2, 1.9, 2.2]), { mat: 'leather', print: false });
    m.put(
      'head',
      'b',
      [
        stick([0, 13.2, 0], [0, 13.75, 0], 0.2, 0.18),
        put(egg([0.8, 0, 0], [0.95, 0.5, 0.16]), [0, 13.4, 0], -30, -20, 14),
      ],
      { cell: 0.1, print: false },
    );
  }),
  mushroom: hat('香菇帽', ['#e04f4f', WHITE, WHITE], (m) => {
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const d = Math.hypot(x / 6.9, (y - 7.3) / 4.3, z / 6.6) - 1;
          return Math.max(d * 4, 7.3 - y - (Math.hypot(x, z) > 5 ? 0.3 : 0)) * 0.9;
        },
        at: [0, 9, 0],
        r: 7.4,
      },
      {
        print: false,
        m1: (x, y, z) => {
          let d = 9;
          for (const [a, e, r] of [
            [0, 38, 1.2],
            [48, 22, 0.95],
            [-46, 26, 1.05],
            [90, 40, 1.2],
            [-95, 24, 1],
            [150, 32, 1.2],
            [-150, 40, 1],
            [20, 72, 1.1],
          ] as const) {
            const [s, c] = [(a * Math.PI) / 180, (e * Math.PI) / 180];
            const v = [
              Math.sin(s) * Math.cos(c) * 6.9,
              Math.sin(c) * 4.3 + 7.3,
              Math.cos(s) * Math.cos(c) * 6.6,
            ] as const;
            d = Math.min(d, Math.hypot(x - v[0], y - v[1], z - v[2]) - r);
          }
          return d;
        },
        ink1: 'b',
      },
    );
    m.put(
      'head',
      'b',
      {
        f: (x, y, z) => Math.max(Math.hypot(x, z) - 6.3, Math.abs(y - 7.25) - 0.3),
        at: [0, 7.2, 0],
        r: 6.6,
      },
      { print: false, cut: [grown(headSolid, -0.3)] },
    );
  }),
  strawberry: hat('草莓帽', ['#ee5765', '#6fa552', '#fff0b8'], (m) => {
    m.put('head', 'a', cap(0.6, above(6.9, 5.4)), {
      mat: 'knit',
      print: false,
      m1: (x, y, z) => {
        const u = ((Math.atan2(x, z) * 5) / Math.PI) * 1.2;
        const v = y * 0.62;
        const row = Math.floor(v);
        const a = u + (row % 2) * 0.5;
        return Math.hypot((a - Math.round(a)) * 2, (v - row - 0.5) * 1.3) * 0.8 - 0.17;
      },
      ink1: 'c',
    });
    m.put(
      'head',
      'b',
      [
        ...Array.from({ length: 6 }, (_, i) =>
          put(egg([0, 0, 1.6], [0.75, 0.24, 1.7]), [0, 10.35, 0], 24, i * 60),
        ),
        chain(
          [
            [0, 10.4, 0],
            [0.2, 11.6, 0],
            [0.8, 12.3, 0],
          ],
          [0.42, 0.3, 0.3],
        ),
      ],
      { k: 0.2, print: false },
    );
  }),
  pumpkin: hat('南瓜帽', ['#f08a35', '#5f8a4a', '#5f8a4a'], (m) => {
    m.put('head', 'a', ribs(cap(0.75, above(7, 5.8)), 9, 0.35), { print: false });
    m.put(
      'head',
      'b',
      chain(
        [
          [0, 10.4, 0],
          [0.2, 11.7, 0],
          [0.9, 12.4, 0.1],
        ],
        [0.85, 0.5, 0.42],
      ),
      { print: false },
    );
  }),
  sleepcap: hat('睡帽', ['#a9c4f2', WHITE, '#ffe08a'], (m) => {
    m.put(
      'head',
      'a',
      [
        stick([0, 7.6, -0.3], [-0.5, 10.6, -0.8], 4.4, 2.3),
        stick([-0.5, 10.6, -0.8], [-4.2, 11.2, -0.6], 2.1, 1.2),
        stick([-4.2, 11.2, -0.6], [-6.8, 8.6, 0.2], 1.1, 0.55),
      ],
      { k: 1, cut: [{ f: (x, y, z) => above(7.6, 6.6)(x, y, z) * -1, at: [0, 2, 0], r: 12 }] },
    );
    m.put('head', 'b', headband(0.6, 7.4, 6.6, 0.7), { mat: 'knit', print: false });
    m.put('head', 'c', put(starPlate(1.3, 0.6, 0.35), [-7.1, 7.4, 0.5], 0, 0, 12), {
      mat: 'plastic',
      print: false,
    });
  }),
  aviator: hat(
    '飛行帽',
    ['#8a5a3c', '#fbf1dc', '#9ed4ea'],
    (m) => {
      m.put(
        'head',
        'a',
        cap(0.45, (x, y, z) =>
          Math.min(above(7.2, 3.5)(x, y, z), Math.max(2.2 - y, z - 2.4) * 0.9),
        ),
        { mat: 'leather', print: false },
      );
      m.put('head', '#5a4632', pair(stickOn(hoop(1.55, 0.38), 24, 44, 0.75)), {
        mat: 'metal',
        print: false,
      });
      m.put('head', 'c', pair(stickOn(egg([0, 0, 0], [1.4, 1.4, 0.35]), 24, 44, 0.75)), {
        mat: 'plastic',
        print: false,
      });
      m.put('head', '#5a4632', headband(0.55, 8.9, 6.3, 0.36), { mat: 'leather', print: false });
    },
    true,
  ),
  graduate: hat('學士帽', ['#33323f', GOLD, GOLD], (m) => {
    m.put(
      'head',
      'a',
      seat(
        [tub(3.6, 3.4, 1.7, 0.2), put(box([0, 0, 0], [4.4, 0.22, 4.4], 0.12), [0, 1.9, 0], 0, 45)],
        -6,
        5,
        [0, 8.9, 0],
      ),
      { print: false },
    );
    m.put(
      'head',
      'b',
      [
        ...seat(ball([0, 2.2, 0], 0.35), -6, 5, [0, 8.9, 0]),
        chain(
          [
            [0.2, 11.2, 0.2],
            [3.4, 11.2, 2.8],
            [4.0, 10.4, 3.6],
            [4.1, 9.2, 3.7],
          ],
          [0.12, 0.12, 0.13, 0.13],
        ),
        stick([4.1, 9.2, 3.7], [4.15, 7.9, 3.7], 0.22, 0.42),
      ],
      { cell: 0.11, print: false },
    );
  }),
  headband: hat('必勝頭帶', [WHITE, '#d2404a', '#d2404a'], (m) => {
    m.put('head', 'a', headband(0.34, 7.0, 6.1, 0.72), {
      print: false,
      m1: (x, y, z) => Math.max(Math.hypot(x, y - 7) - 0.52, 2 - z),
      ink1: 'b',
    });
    m.put(
      'head',
      'a',
      [
        stick([0.4, 5.9, -5.5], [2.6, 3.6, -6.6], 0.35, 0.55),
        stick([-0.4, 5.9, -5.5], [-2.2, 3.2, -6.8], 0.35, 0.55),
        ball([0, 6.0, -5.7], 0.6),
      ],
      { print: false },
    );
  }),
  ninja: hat(
    '忍者頭巾',
    ['#3d4260', '#b9c0cc', '#b9c0cc'],
    (m) => {
      m.put('head', 'a', cap(0.42, not(oval(0, 3.85, 4.9, 1.6, 0.5))), { print: false });
      m.put('head', 'b', stickOn(box([0, 0, 0], [2.0, 0.85, 0.2], 0.15), 0, 30, 0.5), {
        mat: 'metal',
        print: false,
      });
    },
    true,
  ),
  space: hat(
    '太空頭盔',
    ['#f3f4f8', '#f0894b', '#d8efff'],
    (m) => {
      m.put(
        'head',
        'c',
        {
          f: (x, y, z) => (Math.hypot(x / 7.6, (y - 5.1) / 7.1, z / 7.2) - 1) * 6.6,
          at: [0, 5.1, 0],
          r: 8.2,
        },
        { mat: 'glass', print: false, cell: 0.24 },
      );
      m.put(
        'head',
        'a',
        {
          f: (x, y, z) =>
            Math.max(
              Math.hypot(x / 7.8, (y - 5.1) / 7.3, z / 7.4) - 1,
              -(Math.hypot(x / 7.4, (y - 5.1) / 6.9, z / 7.0) - 1),
              (z + 1.4 - Math.max(0, 1 - y) * 6) / 7,
            ) * 6.4,
          at: [0, 5.1, 0],
          r: 8.4,
        },
        { mat: 'plastic', print: false, cell: 0.22 },
      );
      m.put('head', 'b', pair(put(tub(1.3, 1.1, 0.7, 0.25), [7.2, 4.7, -1.2], 0, 0, -90)), {
        mat: 'plastic',
        print: false,
      });
    },
    true,
  ),
  frog: hat(
    '青蛙帽',
    ['#8fcf74', '#f59db4', '#f59db4'],
    (m) => {
      hood(m, 'a', {
        print: false,
        m1: even((x, y, z) => Math.max(Math.hypot(x - 3.4, y - 7.6) - 0.8, 2 - z)),
        ink1: 'b',
      });
      eyesOnTop(m);
    },
    true,
  ),
  bunny: hat(
    '兔子帽',
    [WHITE, '#f8b6c5', '#f8b6c5'],
    (m) => {
      hood(m, 'a', { print: false });
      m.put('head', 'a', onEars(egg([0, 2.6, 0], [1.25, 3.4, 0.7]), [2.5, 8.7, 0], -14), {
        mat: 'fur',
        print: false,
        m1: even((x, y, z) =>
          Math.max(
            Math.hypot((x - 3.3 - (y - 11.3) * 0.25) / 0.72, (y - 11.4) / 2.5) - 1,
            0.15 - z,
          ),
        ),
        ink1: 'b',
      });
    },
    true,
  ),
  bear: hat(
    '小熊帽',
    ['#b27a4e', '#f3dcb8', '#f3dcb8'],
    (m) => {
      hood(m, 'a', { print: false });
      m.put('head', 'a', pair(put(egg([0, 0, 0], [1.75, 1.75, 0.95]), [4.1, 9.0, 0.4], -6, 10)), {
        mat: 'fur',
        print: false,
        m1: even((x, y, z) => Math.max(Math.hypot(x - 4.2, y - 9.1) - 1.0, 0.7 - z)),
        ink1: 'b',
      });
    },
    true,
  ),
  cathood: hat(
    '貓咪帽',
    ['#5a5468', '#f7a9b8', '#f7a9b8'],
    (m) => {
      hood(m, 'a', { print: false });
      m.put(
        'head',
        'a',
        onEars(
          plate(
            [
              [-1.9, -0.8],
              [1.9, -0.8],
              [0.2, 2.9],
            ],
            1.0,
            { round: 0.6 },
          ),
          [3.6, 8.8, 0.3],
          -24,
        ),
        {
          mat: 'fur',
          print: false,
          m1: even((x, y, z) =>
            Math.max(Math.abs(x - 4.1 - (y - 9.6) * 0.36) - 1.15 + (y - 9) * 0.42, 0.4 - z),
          ),
          ink1: 'b',
        },
      );
    },
    true,
  ),
  chickhood: hat(
    '小雞帽',
    ['#ffd966', '#f59b3d', '#33272f'],
    (m) => {
      hood(m, 'a', { print: false });
      m.put('head', 'b', stickOn(egg([0, 0, 0.3], [1.0, 0.62, 0.95]), 0, 41, 0.4), {
        print: false,
        mat: 'plastic',
      });
      m.put('head', 'c', pair(ball(onHead(24, 45, 0.4), 0.42)), {
        mat: 'plastic',
        print: false,
        cell: 0.12,
      });
      m.put(
        'head',
        'a',
        [0, 24, -24].map((a) => put(egg([0, 0.9, 0], [0.4, 1.2, 0.4]), [0, 10, 0], 0, 0, a)),
        { mat: 'fur', k: 0.2, print: false },
      );
    },
    true,
  ),
  shark: hat(
    '鯊魚帽',
    ['#6f93b8', WHITE, '#33272f'],
    (m) => {
      hood(m, 'a', { t: 0.5, print: false, hole: [5.2, 4.1, 5.8] });
      m.put(
        'head',
        'b',
        Array.from({ length: 9 }, (_, i) => {
          const a = -64 + i * 16;
          const [s, c] = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
          const [x, y] = [s * 4.7, 3.75 + c * 3.85];
          const z = 5.35 - s * s * 2.6 - (c > 0.6 ? 0.5 : 0);
          return put(
            plate(
              [
                [-0.62, 0.35],
                [0.62, 0.35],
                [0, -0.95],
              ],
              0.3,
              { round: 0.12 },
            ),
            [x, y, z],
            -26 * c,
            s * 40,
            -a,
          );
        }),
        { mat: 'plastic', print: false },
      );
      m.put('head', 'c', pair(ball(onHead(46, 44, 0.35), 0.5)), {
        mat: 'plastic',
        print: false,
        cell: 0.12,
      });
      m.put(
        'head',
        'a',
        put(
          plate(
            [
              [-1.6, -0.4],
              [1.8, -0.4],
              [-1.2, 2.9],
            ],
            0.7,
            { round: 0.4 },
          ),
          [0, 10, -0.6],
          0,
          -90,
        ),
        { mat: 'fur', print: false },
      );
    },
    true,
  ),
  dino: hat(
    '恐龍帽',
    ['#7fc48f', '#f7c95c', WHITE],
    (m) => {
      hood(m, 'a', { t: 0.5, print: false });
      m.put(
        'head',
        'b',
        [
          [84, 1.5],
          [112, 1.6],
          [140, 1.5],
          [168, 1.25],
          [56, 1.15],
        ].map(([e, k]) => {
          const a = ((e as number) * Math.PI) / 180;
          const z = Math.cos(a) * 5.4;
          const y = 4.6 + Math.sin(a) * 5.5;
          return put(
            plate(
              [
                [-0.95, -0.4],
                [0.95, -0.4],
                [0, 1.35],
              ],
              0.55,
              { round: 0.3 },
            ),
            [0, y, z],
            90 - (e as number),
            90,
            0,
            k as number,
          );
        }),
        { print: false },
      );
      m.put('head', '#33272f', pair(ball(onHead(26, 48, 0.4), 0.45)), {
        mat: 'plastic',
        print: false,
        cell: 0.12,
      });
    },
    true,
  ),
  sheephood: hat(
    '綿羊帽',
    [WHITE, '#f3cdbb', '#f3cdbb'],
    (m) => {
      const curls: Shape[] = [];
      for (let i = 0; i < 60; i++) {
        const y = 1 - ((i + 0.5) / 60) * 1.7;
        const az = (i * 137.5) % 360;
        const el = (Math.asin(Math.max(-1, Math.min(1, y))) * 180) / Math.PI;
        const front = az < 180 ? az : az - 360;
        if (el < 32 && Math.abs(front) < 62) continue;
        curls.push(ball(onHead(az, el, 0.2), 1.25));
      }
      hood(m, 'a', { print: false });
      m.put('head', 'a', curls, {
        mat: 'fur',
        k: 0.35,
        cell: 0.2,
        cut: [egg([0, 3.6, 6.8], [4.9, 4.1, 5.6])],
        cutK: 0.3,
      });
      m.put('head', 'b', pair(put(egg([1.2, 0, 0], [1.7, 0.8, 0.5]), [5.9, 6.1, 0.3], 0, 0, -26)), {
        mat: 'fur',
        print: false,
      });
    },
    true,
  ),
} as const satisfies Record<string, Item>;

/* ---------- 眼鏡 ---------- */
function onFace(x: number, y: number, out = 0): P3 {
  let z = 9;
  for (let i = 0; i < 40; i++) z -= headSolid.f(x, y, z) * 0.9;
  return [x, y, z + out];
}
const [EX, EY] = [2.85, 3.95];
const frames = (
  m: Maker,
  lens: (s: Shape) => Shape,
  ink = 'a',
  mat: 'plastic' | 'metal' = 'plastic',
  out = 0.55,
  x = EX,
) => {
  const p = onFace(x, EY, out);
  m.put(
    'head',
    ink,
    [
      pair(put(lens(ball([0, 0, 0], 0)), p, 0, 24)),
      chain(
        [
          onFace(1.15, EY + 0.25, out + 0.2),
          onFace(0, EY + 0.45, out + 0.15),
          onFace(-1.15, EY + 0.25, out + 0.2),
        ],
        [0.17, 0.17, 0.17],
      ),
      pair(
        chain(
          [onFace(4.55, EY + 0.2, out), [6.35, 4.35, 2.0], [6.55, 4.4, 0.3]],
          [0.17, 0.17, 0.17],
        ),
      ),
    ],
    { mat, cell: 0.12, print: false },
  );
};
const pane = (m: Maker, s: Shape, ink: string, mat: 'glass' | 'plastic', out = 0.5, x = EX) =>
  m.put('head', ink, pair(put(s, onFace(x, EY, out), 0, 24)), { mat, print: false, cell: 0.13 });
const rim = (pts: readonly (readonly [number, number])[], r = 0.2): Shape =>
  chain(
    [...pts, pts[0] as readonly [number, number]].map(([x, y]) => [x, y, 0] as P3),
    Array(pts.length + 1).fill(r),
  );
export const EYES_LIST = {
  round: hat('圓框眼鏡', ['#5a4038', '#eaf6ff', '#eaf6ff'], (m) => {
    frames(m, () => hoop(1.6, 0.19));
    pane(m, egg([0, 0, 0], [1.55, 1.55, 0.3]), 'b', 'glass');
  }),
  thin: hat('細框眼鏡', ['#d9a95c', '#eaf6ff', '#eaf6ff'], (m) =>
    frames(m, () => hoop(1.7, 0.12), 'a', 'metal'),
  ),
  square: hat('方框眼鏡', ['#33303c', '#eaf6ff', '#eaf6ff'], (m) => {
    frames(m, () =>
      rim(
        [
          [-1.6, 1.05],
          [1.6, 1.15],
          [1.45, -1.15],
          [-1.35, -1.15],
        ],
        0.24,
      ),
    );
    pane(m, box([0, 0, 0], [1.45, 1.05, 0.2], 0.15), 'b', 'glass');
  }),
  sun: hat('太陽眼鏡', ['#2f2c36', '#4a4358', '#4a4358'], (m) => {
    frames(m, () =>
      rim(
        [
          [-1.6, 1.0],
          [1.7, 1.1],
          [1.3, -1.2],
          [-1.0, -1.3],
        ],
        0.26,
      ),
    );
    pane(
      m,
      plate(
        [
          [-1.6, 1.0],
          [1.7, 1.1],
          [1.3, -1.2],
          [-1.0, -1.3],
        ],
        0.2,
        { round: 0.2 },
      ),
      'b',
      'plastic',
    );
  }),
  heart: hat('愛心墨鏡', ['#f2647c', '#ff9fb4', '#ff9fb4'], (m) => {
    frames(m, () => heartPlate(1.95, 0.34, 0.2));
    pane(m, heartPlate(1.55, 0.3, 0.12), 'b', 'plastic', 0.75);
  }),
  star: hat('星星墨鏡', ['#f3c23f', '#fff0a8', '#fff0a8'], (m) => {
    frames(m, () => starPlate(2.0, 0.34, 0.22));
    pane(m, starPlate(1.5, 0.3, 0.14), 'b', 'plastic', 0.75);
  }),
  goggles: hat('護目鏡', ['#5a4632', '#ffb84d', '#c9ced8'], (m) => {
    m.put('head', 'a', headband(0.4, EY + 0.1, EY, 0.5), { mat: 'leather', print: false });
    m.put('head', 'c', pair(put(tub(1.85, 1.75, 0.9, 0.2), onFace(EX, EY, 0), 90, 24)), {
      mat: 'metal',
      print: false,
    });
    pane(m, egg([0, 0, 0], [1.45, 1.45, 0.4]), 'b', 'plastic', 0.8);
  }),
  monocle: hat('單片眼鏡', [GOLD, '#eaf6ff', GOLD], (m) => {
    const p = onFace(EX, EY, 0.5);
    m.put(
      'head',
      'a',
      [
        put(hoop(1.65, 0.18), p, 0, 24),
        chain(
          [
            [p[0] + 1.3, p[1] - 1.1, p[2] - 0.5],
            [5.3, 1.6, 3.2],
            [4.6, 0.0, 3.2],
          ],
          [0.08, 0.08, 0.08],
        ),
      ],
      { mat: 'metal', cell: 0.09, print: false },
    );
    m.put('head', 'b', put(egg([0, 0, 0], [1.55, 1.55, 0.3]), p, 0, 24), {
      mat: 'glass',
      print: false,
    });
  }),
  patch: hat('眼罩', ['#2f2c36', WHITE, WHITE], (m) => {
    m.put('head', 'a', put(egg([0, 0, 0], [1.75, 1.6, 0.35]), onFace(EX, EY, 0.1), 0, 26), {
      mat: 'leather',
      print: false,
    });
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) =>
          Math.hypot(headSolid.f(x, y, z) - 0.05, (y - 5.7 + x * 0.62) * 0.85) * 0.9 - 0.2,
        at: [0, 5, 0],
        r: 8,
      },
      { mat: 'leather', cell: 0.13, print: false },
    );
  }),
  medpatch: hat('醫療眼罩', ['#f4f7fb', '#a9b8cc', '#a9b8cc'], (m) => {
    m.put('head', 'a', put(box([0, 0, 0], [1.55, 1.25, 0.22], 0.2), onFace(EX, EY, 0.45), 0, 26), {
      print: false,
    });
    m.put(
      'head',
      'b',
      {
        f: (x, y, z) => Math.hypot(headSolid.f(x, y, z), (y - 5.0 + x * 0.38) * 0.93) * 0.9 - 0.13,
        at: [0, 5, 0],
        r: 8,
      },
      { cell: 0.1, print: false },
    );
  }),
  mask: hat('舞會面具', ['#6a4a9c', GOLD, GOLD], (m) =>
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const v = Math.abs(x);
          const d = headSolid.f(x, y, z);
          const shape =
            Math.max(Math.hypot((v - 2.7) / 3.2, (y - 4.0 - (v - 2.5) * 0.24) / 2.1) - 1, 0) * 2 -
            0 +
            (Math.hypot((v - 2.7) / 3.2, (y - 4.0 - (v - 2.5) * 0.24) / 2.1) < 1
              ? (Math.hypot((v - 2.7) / 3.2, (y - 4.0 - (v - 2.5) * 0.24) / 2.1) - 1) * 2
              : 0);
          return (
            Math.max(
              d - 0.42,
              0.02 - d,
              shape,
              1 - z,
              -(Math.hypot((v - EX) / 1.55, (y - EY) / 1.35) - 1) * 1.3,
            ) * 0.8
          );
        },
        at: [0, 4, 4],
        r: 7,
      },
      {
        mat: 'satin',
        print: false,
        cell: 0.13,
        m1: even((x, y) => Math.abs(Math.hypot((x - EX) / 1.55, (y - EY) / 1.35) - 1.12) - 0.09),
        ink1: 'b',
      },
    ),
  ),
  glitch: hat('像素墨鏡', ['#26242c', WHITE, WHITE], (m) =>
    m.put(
      'head',
      'a',
      [
        box([0, 0, 0], [5.0, 0.4, 0.3], 0.04),
        box([-2.6, -0.8, 0], [1.9, 0.6, 0.3], 0.04),
        box([2.6, -0.8, 0], [1.9, 0.6, 0.3], 0.04),
        box([-2.6, -1.4, 0], [1.2, 0.6, 0.3], 0.04),
        box([2.6, -1.4, 0], [1.2, 0.6, 0.3], 0.04),
      ].map((s) => put(s, [0, EY + 0.9, 6.0], 0)),
      {
        mat: 'plastic',
        print: false,
        ink1: 'b',
        m1: any(
          ...[-3.4, 1.8].flatMap((x) =>
            [
              [x, 4.1],
              [x + 0.55, 3.55],
              [x + 0.55, 4.1],
            ].map(
              ([a, b]) =>
                ((p, q) =>
                  Math.max(Math.abs(p - (a as number)), Math.abs(q - (b as number))) -
                  0.26) as Field,
            ),
          ),
        ),
      },
    ),
  ),
  facemask: hat('口罩', [WHITE, '#cfd8e6', '#cfd8e6'], (m) => {
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const d = headSolid.f(x, y, z);
          return (
            Math.max(
              d - 0.5 - Math.max(0, 1 - Math.hypot(x, y - 1.8) / 2.6) * 0.9,
              0.05 - d,
              Math.abs(x) - 3.4,
              Math.abs(y - 1.6) - 1.45 + x * x * 0.03,
              1 - z,
            ) * 0.85
          );
        },
        at: [0, 1.6, 4.5],
        r: 4.4,
      },
      { m1: any(band(1.95, 2.03), band(1.35, 1.43), band(0.75, 0.83)), ink1: 'b', print: true },
    );
    m.put(
      'head',
      'b',
      pair(
        union(
          [0.65, 2.5].map((y) =>
            chain([onFace(3.3, y, 0.2), [5.9, 2.8, 2.6], [6.3, 3.8, 0.8]], [0.1, 0.1, 0.1]),
          ),
        ),
      ),
      { print: false, cell: 0.09 },
    );
  }),
  bandaid: hat('鼻樑 OK 繃', ['#f2c9a0', '#e3ae7e', '#e3ae7e'], (m) =>
    m.put(
      'head',
      'a',
      {
        f: (x, y, z) => {
          const d = headSolid.f(x, y, z);
          return (
            Math.max(
              d - 0.2,
              -0.1 - d,
              Math.hypot(Math.max(0, Math.abs(x) - 1.15), y - 4.35) - 0.42,
              2 - z,
            ) * 0.9
          );
        },
        at: [0, 4.3, 5.2],
        r: 2,
      },
      { print: false, cell: 0.09, m1: (x) => Math.abs(x) - 0.42, ink1: 'b' },
    ),
  ),
} as const satisfies Record<string, Item>;

/* ---------- 脖子 ---------- */
const strap = (m: Maker, ink: string, r = 0.13, low = 2.4, wide = 2.0) =>
  m.put(
    'body',
    ink,
    pair(
      chain(
        [
          [2.0, 4.9, -0.6],
          chest(wide, 4.0, 0.62),
          chest(wide * 0.62, 3.2, 0.66),
          chest(0.12, low, 0.62),
        ],
        [r, r, r, r],
      ),
    ),
    { print: false, cell: 0.1 },
  );
export const NECK_LIST = {
  scarf: hat('圍巾', ['#d9534f', WHITE, WHITE], (m) => {
    m.put('body', 'a', torso(1.05, 3.25, 4.7, 0.05), { mat: 'knit' });
    m.put(
      'body',
      'a',
      plate(
        [
          [-0.75, 0],
          [0.75, 0],
          [0.9, -2.7],
          [-0.9, -2.7],
        ],
        0.5,
        { round: 0.3 },
      ) &&
        put(
          plate(
            [
              [-0.75, 0],
              [0.75, 0],
              [0.9, -2.7],
              [-0.9, -2.7],
            ],
            0.5,
            { round: 0.3 },
          ),
          [1.5, 3.7, chest(1.5, 2.6, 0.85)[2]],
          0,
          12,
          -4,
        ),
      { mat: 'knit', m1: band(1.25, 1.6), ink1: 'b' },
    );
  }),
  snood: hat('毛毛圍脖', ['#fdf6ee', WHITE, WHITE], (m) =>
    m.put('body', 'a', torso(1.35, 3.3, 4.8, 0), { mat: 'fur', print: false }),
  ),
  bow: hat('蝴蝶結', ['#ee6f7c', WHITE, WHITE], (m) =>
    m.put(
      'body',
      'a',
      bow(1.2).map((s) => pin(s, 0, 3.5, 0.7, 0, 1.45)),
      { mat: 'satin', k: 0.1 },
    ),
  ),
  bowtie: hat('領結', ['#33303c', WHITE, WHITE], (m) =>
    m.put(
      'body',
      'a',
      [
        pair(
          plate(
            [
              [0.1, 0.22],
              [1.3, 0.75],
              [1.3, -0.75],
              [0.1, -0.22],
            ],
            0.4,
            { round: 0.22 },
          ),
        ),
        ball([0, 0, 0.12], 0.36),
      ].map((s) => pin(s, 0, 3.65, 0.65)),
      { mat: 'satin' },
    ),
  ),
  tie: hat('領帶', ['#3f5fa8', WHITE, WHITE], (m) =>
    m.put(
      'body',
      'a',
      [
        plate(
          [
            [-0.42, 0.35],
            [0.42, 0.35],
            [0.28, -0.35],
            [-0.28, -0.35],
          ],
          0.4,
          { round: 0.18 },
        ),
        plate(
          [
            [-0.25, -0.3],
            [0.25, -0.3],
            [0.58, -2.3],
            [0, -2.9],
            [-0.58, -2.3],
          ],
          0.24,
          { round: 0.14 },
        ),
      ].map((s) => put(s, [0, 3.7, chest(0, 3.0, 0.62)[2]], 9)),
      { mat: 'satin' },
    ),
  ),
  bell: hat('鈴鐺項圈', ['#d9434f', GOLD, '#6b4f22'], (m) => {
    m.put('body', 'a', torso(0.65, 3.55, 4.15, 0), { mat: 'leather', print: false });
    m.put('body', 'b', pin(ball([0, 0, 0], 0.72), 0, 3.15, 1.15), {
      mat: 'metal',
      cell: 0.1,
      m1: any(
        (_x, y, z) => Math.max(Math.abs(y - 2.95) - 0.07, 1 - z),
        (x, y, z) => Math.max(Math.abs(x) - 0.07, y - 2.95, 1 - z),
      ),
      ink1: 'c',
    });
  }),
  bandana: hat('領巾', ['#4f86c6', WHITE, WHITE], (m) =>
    m.put(
      'body',
      'a',
      {
        f: (x, y, z) => {
          const t = bodyOut(x, y, z);
          return (
            Math.max(
              Math.abs(t - 0.6) - 0.16,
              y - 4.5,
              z > 0 ? (3.9 - y - (2.0 - Math.abs(x) * 0.75)) * 0.75 : 3.6 - y,
            ) * 0.85
          );
        },
        at: [0, 3.2, 0.5],
        r: 5,
      },
      {},
    ),
  ),
  necklace: hat('珍珠項鍊', ['#fdf6ee', '#e2574c', '#e2574c'], (m) =>
    m.put(
      'body',
      'a',
      Array.from({ length: 13 }, (_, i) => {
        const x = -1.8 + i * 0.3;
        return ball(chest(x, 3.0 + x * x * 0.27, 0.62), 0.22);
      }),
      { mat: 'plastic', print: false, cell: 0.09 },
    ),
  ),
  pendant: hat('寶石墜子', ['#58b7d8', GOLD, GOLD], (m) => {
    strap(m, 'b', 0.09);
    m.put('body', 'b', pin(hoop(0.55, 0.14), 0, 2.0, 0.8), {
      mat: 'metal',
      print: false,
      cell: 0.08,
    });
    m.put('body', 'a', pin(egg([0, 0, 0], [0.5, 0.5, 0.34]), 0, 2.0, 0.82), {
      mat: 'plastic',
      print: false,
      cell: 0.09,
    });
  }),
  cross: hat('十字架項鍊', [GOLD, GOLD, GOLD], (m) => {
    strap(m, 'a', 0.08);
    m.put(
      'body',
      'a',
      cross(0.72, 0.17).map((s) => pin(s, 0, 1.9, 0.8)),
      { mat: 'metal', cell: 0.08, print: false },
    );
  }),
  medal: hat('獎牌', [GOLD, '#4f7fd0', WHITE], (m) => {
    m.put(
      'body',
      'b',
      pair(
        chain([[1.9, 4.8, 0], chest(1.5, 3.8, 0.62), chest(0.15, 2.2, 0.62)], [0.28, 0.28, 0.28]),
      ),
      { print: false, cell: 0.12 },
    );
    m.put('body', 'a', pin(put(tub(0.85, 0.85, 0.3, 0.1), [0, 0, 0], 90), 0, 1.6, 0.6), {
      mat: 'metal',
      cell: 0.09,
      print: false,
    });
    m.put('body', 'c', pin(starPlate(0.45, 0.14, 0.08), 0, 1.6, 0.95), {
      mat: 'metal',
      cell: 0.07,
      print: false,
    });
  }),
  camera: hat('掛著相機', ['#33303c', '#8a5a3c', '#8fd0ea'], (m) => {
    strap(m, 'b', 0.13, 2.5);
    m.put(
      'body',
      'a',
      [
        pin(box([0, 0, 0], [1.25, 0.75, 0.4], 0.2), 0, 1.7, 0.8),
        pin(box([0, 0.85, 0], [0.4, 0.25, 0.3], 0.1), 0, 1.7, 0.8),
        pin(put(tub(0.62, 0.55, 0.65, 0.12), [0, 0, 0.3], 90), 0, 1.7, 0.8),
      ],
      { mat: 'plastic', cell: 0.1, print: false },
    );
    m.put('body', 'c', pin(egg([0, 0, 0.98], [0.42, 0.42, 0.12]), 0, 1.7, 0.8), {
      mat: 'plastic',
      cell: 0.07,
      print: false,
    });
  }),
  lanyard: hat('識別證', [WHITE, '#4f7fd0', '#7fa3da'], (m) => {
    strap(m, 'b', 0.12, 2.6);
    m.put('body', 'a', pin(box([0, 0, 0], [0.85, 1.05, 0.08], 0.08), 0, 1.55, 0.7), {
      mat: 'paper',
      cell: 0.09,
      print: false,
      m1: any(band(2.3, 9), (x, y) => Math.max(Math.abs(y - 0.95) - 0.07, Math.abs(x) - 0.55)),
      ink1: 'b',
      m2: (x, y) => Math.hypot(x, y - 1.7) - 0.32,
      ink2: 'c',
    });
  }),
  ruff: hat('荷葉領圈', [WHITE, '#f3dfe6', '#f3dfe6'], (m) =>
    m.put(
      'body',
      'a',
      {
        f: (x, y, z) => {
          const a = Math.atan2(x, z);
          const q = Math.hypot(x, z * 1.08);
          const h = 3.95 - (q - 2.6) * 0.32 + 0.3 * Math.sin(a * 14) * Math.min(1, (q - 2.2) / 2);
          return Math.max(Math.abs(y - h) - 0.2, q - 4.7, 2.0 - q) * 0.6;
        },
        at: [0, 3.8, 0],
        r: 5.2,
      },
      { cell: 0.14, print: false },
    ),
  ),
  bib: hat('圍兜', [WHITE, '#f8b6c5', '#f2869c'], (m) =>
    m.put(
      'body',
      'a',
      {
        f: (x, y, z) => {
          const t = bodyOut(x, y, z);
          return (
            Math.max(
              Math.abs(t - 0.55) - 0.16,
              y - 4.4,
              z > 0 ? Math.hypot(x, y - 3.4) - 2.35 : 3.75 - y,
            ) * 0.9
          );
        },
        at: [0, 3, 0.5],
        r: 5,
      },
      {
        m1: (x, y, z) => (z > 0 ? 2.05 - Math.hypot(x, y - 3.4) : 9),
        ink1: 'b',
        m2: (x, y, z) => {
          const [u, v] = [x / 0.72, (y - 2.35) / 0.72];
          return Math.max(((u * u + v * v - 0.6) ** 3 - u * u * v ** 3) * 0.6, 1 - z);
        },
        ink2: 'c',
      },
    ),
  ),
  stole: hat('聖帶', ['#fdf6e6', GOLD, GOLD], (m) =>
    m.put(
      'body',
      'a',
      {
        f: (x, y, z) => {
          const t = bodyOut(x, y, z);
          const c = 1.7 - Math.max(0, 3.8 - y) * 0.05;
          return (
            Math.max(
              Math.abs(t - 0.66) - 0.14,
              z > 0 ? Math.abs(Math.abs(x) - c) - 0.6 : 3.8 - y,
              y - 4.7,
              -0.1 - y,
            ) * 0.85
          );
        },
        at: [0, 2.3, 0.5],
        r: 5.2,
      },
      {
        mat: 'satin',
        m1: any(
          band(-1, 0.25),
          even((x, y, z) =>
            Math.max(
              Math.min(
                Math.max(Math.abs(x - 1.6) - 0.09, Math.abs(y - 1.2) - 0.45),
                Math.max(Math.abs(x - 1.6) - 0.32, Math.abs(y - 1.3) - 0.09),
              ),
              0.5 - z,
            ),
          ),
        ),
        ink1: 'b',
        print: false,
      },
    ),
  ),
  lei: hat('花環', ['#ff9fb6', '#ffd45e', WHITE], (m) => {
    const L: Shape[][] = [[], []];
    for (let i = 0; i < 13; i++) {
      const x = -2.4 + i * 0.4;
      (L[i % 2] as Shape[]).push(
        ...flower(0.62).map((s) => pin(s, x, 2.85 + x * x * 0.22, 0.75, i * 25)),
      );
    }
    m.put('body', 'a', L[0] as Shape[], { print: false, cell: 0.1 });
    m.put('body', 'b', L[1] as Shape[], { print: false, cell: 0.1 });
  }),
  whistle: hat('哨子', ['#f3c23f', '#d9434f', '#d9434f'], (m) => {
    strap(m, 'b', 0.11, 2.3);
    m.put(
      'body',
      'a',
      [
        put(tub(0.55, 0.55, 0.6, 0.12), [0.3, 0, 0], 0, 0, 90),
        box([0.55, 0.32, 0], [0.75, 0.2, 0.28], 0.1),
      ].map((s) => pin(s, 0, 1.75, 0.95)),
      { mat: 'plastic', cell: 0.08, print: false },
    );
  }),
} as const satisfies Record<string, Item>;
function bodyOut(x: number, y: number, z: number): number {
  return torso(0, -9, 99).f(x, y, z);
}

/* ---------- 背後（wing：原點在背上，-z 是後面） ---------- */
const feathered = (rows: readonly (readonly [number, number, number])[], thick = 0.42): Shape[] =>
  rows.map(([a, len, w]) =>
    put(egg([len / 2, 0, 0], [len / 2, w, thick]), [0.5, 0, -0.4], 0, 14, a),
  );
/** 龜殼一塊一塊的中心 */
const SCUTES = [
  [0, -1],
  ...Array.from({ length: 6 }, (_, i) => [
    Math.sin((i * Math.PI) / 3) * 2.5,
    -1 + Math.cos((i * Math.PI) / 3) * 2.5,
  ]),
  ...Array.from({ length: 12 }, (_, i) => [
    Math.sin((i * Math.PI) / 6 + 0.26) * 4.7,
    -1 + Math.cos((i * Math.PI) / 6 + 0.26) * 4.7,
  ]),
] as [number, number][];
export const BACK_LIST = {
  angel: hat('天使翅膀', [WHITE, '#eef3fb', '#eef3fb'], (m) =>
    m.put(
      'wing',
      'a',
      pair(
        union(
          feathered([
            [44, 8.6, 1.5],
            [24, 9.6, 1.45],
            [5, 9.0, 1.3],
            [-14, 7.4, 1.15],
            [-32, 5.6, 1.0],
          ]),
          0.25,
        ),
      ),
      { mat: 'fur' },
    ),
  ),
  bat: hat('惡魔翅膀', ['#4a3458', '#8f3a5c', '#8f3a5c'], (m) => {
    m.put(
      'wing',
      'a',
      pair(
        put(
          plate(
            [
              [0, 0.6],
              [2.6, 3.4],
              [8.4, 4.0],
              [9.8, 1.0],
              [8.2, 0.2],
              [7.3, -1.7],
              [5.4, -0.9],
              [3.9, -2.4],
              [2.6, -1.0],
              [0, -1.0],
            ],
            0.35,
            { round: 0.12 },
          ),
          [0.4, 0, -0.5],
          0,
          16,
        ),
      ),
      {
        mat: 'leather',
        m1: even((x, y) =>
          line(
            [
              [0.4, 0],
              [2.6, 3.2],
              [8.2, 3.9],
            ],
            0.32,
            -99,
          )(x, y, 0),
        ),
        ink1: 'b',
        print: false,
      },
    );
  }),
  fairy: hat('仙子翅膀', ['#c9f0f2', '#f7c8e6', '#f7c8e6'], (m) => {
    m.put(
      'wing',
      'a',
      pair(
        union([
          put(egg([5.0, 0, 0], [5.0, 2.1, 0.26]), [0.3, 0.4, -0.5], 0, 14, 30),
          put(egg([4.0, 0, 0], [4.0, 1.6, 0.26]), [0.3, -0.2, -0.5], 0, 14, -20),
        ]),
      ),
      { mat: 'film', print: false },
    );
    m.put(
      'wing',
      WHITE,
      pair(
        union([
          put(
            rim(
              Array.from({ length: 18 }, (_, i) => {
                const a = (i / 18) * Math.PI * 2;
                return [5 + Math.cos(a) * 5, Math.sin(a) * 2.1] as const;
              }),
              0.14,
            ),
            [0.3, 0.4, -0.5],
            0,
            14,
            30,
          ),
          put(
            rim(
              Array.from({ length: 18 }, (_, i) => {
                const a = (i / 18) * Math.PI * 2;
                return [4 + Math.cos(a) * 4, Math.sin(a) * 1.6] as const;
              }),
              0.14,
            ),
            [0.3, -0.2, -0.5],
            0,
            14,
            -20,
          ),
        ]),
      ),
      { mat: 'plastic', cell: 0.1, print: false },
    );
  }),
  butterfly: hat('蝴蝶翅膀', ['#6fa8ef', '#33405e', '#fff3c0'], (m) =>
    m.put(
      'wing',
      'a',
      pair(
        put(
          union(
            [
              egg([4.2, 2.3, 0], [3.9, 2.9, 0.28]),
              egg([3.4, -1.9, 0], [3.0, 2.3, 0.28]),
              stick([0, 0, 0], [3, 0.4, 0], 0.5, 0.9),
            ],
            0.5,
          ),
          [0.2, 0, -0.5],
          0,
          16,
        ),
      ),
      {
        mat: 'satin',
        print: false,
        m1: even((x, y) => {
          const up = 0.86 - Math.hypot((x - 4.1) / 3.7, (y - 2.3) / 2.9);
          const low = 0.82 - Math.hypot((x - 3.4) / 2.9, (y + 1.9) / 2.3);
          return Math.min(up, 9) > -9 && y > 0 ? up * 2.5 : Math.min(low, y > -0.4 ? up : 9) * 2;
        }),
        ink1: 'b',
        m2: even((x, y) =>
          Math.min(Math.hypot(x - 5.2, y - 2.9) - 0.75, Math.hypot(x - 3.9, y + 2.1) - 0.6),
        ),
        ink2: 'c',
      },
    ),
  ),
  bee: hat('蜜蜂翅膀', ['#e8f6ff', WHITE, WHITE], (m) =>
    m.put(
      'wing',
      'a',
      pair(
        union([
          put(egg([4.4, 0, 0], [4.4, 1.9, 0.26]), [0.3, 0.3, -0.5], 0, 18, 26),
          put(egg([3.4, 0, 0], [3.4, 1.4, 0.26]), [0.3, -0.3, -0.5], 0, 18, -10),
        ]),
      ),
      { mat: 'film', print: false },
    ),
  ),
  backpack: pack('後背包', ['#e8894a', '#a9582a', '#ffe2b0'], (m) => {
    m.put(
      'wing',
      'a',
      [puff([0, -0.4, -1.7], [2.7, 2.7, 1.6], 3), puff([0, -1.4, -3.0], [1.9, 1.3, 0.75], 3)],
      { k: 0.1 },
    );
    m.put(
      'wing',
      'b',
      [
        put(box([0, 0, 0], [2.4, 0.9, 1.5], 0.6), [0, 1.3, -1.9], 12),
        pair(
          chain(
            [
              [1.5, 2.2, -0.6],
              [2.0, 2.2, 1.6],
              [2.15, 0.7, 5.6],
              [2.6, -1.6, 4.9],
              [2.3, -2.2, 0],
            ],
            [0.34, 0.34, 0.34, 0.34, 0.34],
          ),
        ),
      ],
      { print: false },
    );
    m.put('wing', 'c', put(knob(0.4), [0, -1.0, -3.8], 0, 180), { mat: 'metal', cell: 0.1 });
  }),
  randoseru: pack('小學生書包', ['#c8353f', '#9c2530', GOLD], (m) => {
    m.put(
      'wing',
      'a',
      [
        box([0, -0.5, -1.7], [2.7, 2.6, 1.4], 0.45),
        put(box([0, 0, 0], [2.75, 2.4, 0.3], 0.25), [0, -0.2, -3.25], 3),
      ],
      { mat: 'leather', print: false },
    );
    m.put(
      'wing',
      'b',
      pair(
        chain(
          [
            [1.5, 2.2, -0.6],
            [2.0, 2.2, 1.6],
            [2.15, 0.7, 5.6],
            [2.6, -1.6, 4.9],
            [2.3, -2.2, 0],
          ],
          [0.32, 0.32, 0.32, 0.32, 0.32],
        ),
      ),
      { mat: 'leather', print: false },
    );
    m.put('wing', 'c', [put(knob(0.4), [0, -2.3, -3.6], 0, 180), ball([2.8, 0.8, -1.4], 0.25)], {
      mat: 'metal',
      cell: 0.1,
    });
  }),
  cape: pack('披風', ['#c8353f', GOLD, GOLD], (m) => {
    m.put(
      'wing',
      'a',
      {
        f: (x, y, z) => {
          const v = 1.6 - y;
          const t = Math.max(0, Math.min(1, v / 7.2));
          const a = Math.atan2(x, -(z - 2.6));
          const r = 3.5 + t * 2.2 + 0.24 * t * Math.cos(a * 9);
          const d = Math.abs(Math.hypot(x, (z - 2.6) * 1.05) - r) - 0.17;
          return Math.max(d, -v, -5.6 - y, (Math.abs(a) - 1.75) * 2.5) * 0.78;
        },
        at: [0, -2, 0.5],
        r: 7.6,
      },
      { mat: 'satin', cell: 0.16 },
    );
    m.put(
      'body',
      'b',
      [
        pair(pin(knob(0.45), 1.35, 3.75, 0.7)),
        chain(
          [chest(1.35, 3.7, 0.7), chest(0, 3.35, 0.75), chest(-1.35, 3.7, 0.7)],
          [0.13, 0.13, 0.13],
        ),
      ],
      { mat: 'metal', cell: 0.09, print: false },
    );
  }),
  shell: pack('龜殼', ['#6fa552', '#8a6a3e', '#f3dcb0'], (m) => {
    m.put('wing', 'a', egg([0, -1, -0.8], [4.5, 4.3, 2.6]), {
      mat: 'plastic',
      print: false,
      m1: (x, y) => {
        let [p, q] = [9, 9];
        for (const [u, v] of SCUTES) {
          const d = Math.hypot(x - u, y - v);
          if (d < p) [p, q] = [d, p];
          else if (d < q) q = d;
        }
        return (q - p) / 2 - 0.14;
      },
      ink1: 'b',
    });
    m.put(
      'wing',
      'c',
      {
        ...ring([0, 0, 0], 4.4, 0.5),
        f: (x, y, z) => Math.hypot(Math.hypot(x, y + 1) - 4.35, z + 0.6) - 0.5,
        at: [0, -1, -0.6],
        r: 5,
      },
      { print: false },
    );
  }),
  jetpack: pack('噴射背包', ['#d5dae4', '#e2574c', '#ffb347'], (m) => {
    m.put(
      'wing',
      'a',
      [
        pair(put(stick([0, -2.2, 0], [0, 1.6, 0], 1.35, 1.35), [1.6, 0, -1.6])),
        box([0, 0, -1], [1.6, 1.4, 0.6], 0.3),
      ],
      { mat: 'metal', print: false, m1: band(0.4, 0.8), ink1: 'b' },
    );
    m.put('wing', 'b', pair(put(stick([0, 0, 0], [0, 1.4, 0], 1.35, 0.3), [1.6, 2.2, -1.6])), {
      mat: 'plastic',
      print: false,
    });
    m.put('wing', 'c', pair(put(stick([0, 0, 0], [0, -2.0, 0], 0.95, 0.25), [1.6, -3.6, -1.6])), {
      mat: 'glow',
      print: false,
    });
  }),
  swords: hat('背上雙劍', ['#dfe5ee', '#7a4f38', GOLD], (m) => {
    const at = (s: Shape, k: number) =>
      put(put(s, [0, 3.2, 0]), [0, 0, -1.2 - (k > 0 ? 0 : 0.5)], 0, 0, k * 47);
    m.put(
      'wing',
      'a',
      [1, -1].map((k) => at(box([0, -0.6, 0], [0.42, 5.2, 0.14], 0.12), k)),
      { mat: 'metal', print: false },
    );
    m.put(
      'wing',
      'b',
      [1, -1].map((k) => at(stick([0, 5.0, 0], [0, 6.8, 0], 0.3, 0.3), k)),
      { mat: 'leather', print: false },
    );
    m.put(
      'wing',
      'c',
      [1, -1].flatMap((k) => [
        at(box([0, 4.8, 0], [1.2, 0.24, 0.3], 0.2), k),
        at(ball([0, 7.1, 0], 0.46), k),
      ]),
      { mat: 'metal', print: false },
    );
  }),
  quiver: pack('箭筒', ['#8a5a3c', '#e2574c', '#f3e6cc'], (m) => {
    m.put('wing', 'a', put(tub(1.0, 1.25, 5, 0.2), [-1.2, -2.6, -1.5], 0, 0, -44, 1.45), {
      mat: 'leather',
      print: false,
      m1: band(0.6, 0.95),
      ink1: 'c',
    });
    m.put(
      'wing',
      'c',
      [-0.5, 0, 0.5].map((x) =>
        put(stick([x, 2, 0], [x, 6.4, 0], 0.1, 0.1), [-1.2, -2.6, -1.5], 0, 0, -44, 1.45),
      ),
      { cell: 0.08, print: false },
    );
    m.put(
      'wing',
      'b',
      [-0.5, 0, 0.5].map((x) =>
        put(box([x, 6.1, 0], [0.36, 0.75, 0.08], 0.07), [-1.2, -2.6, -1.5], 0, 0, -44, 1.45),
      ),
      { print: false, cell: 0.09 },
    );
  }),
  bigbow: hat('背後大蝴蝶結', ['#ee6f7c', WHITE, WHITE], (m) =>
    m.put(
      'wing',
      'a',
      bow(1.6).map((s) => put(s, [0, -0.8, -1.4], 0, 180, 0, 4.6)),
      { mat: 'satin', k: 0.2 },
    ),
  ),
  balloon: hat('綁著氣球', ['#ff8fa8', '#8fc4f5', '#ffe08a'], (m) => {
    const at = [
      [-6.6, 9.5, -1.5],
      [6.9, 8.2, -1.5],
      [8.0, 11.9, -2],
    ] as const;
    (['a', 'b', 'c'] as const).forEach((ink, i) => {
      const p = at[i] as P3;
      m.put(
        'wing',
        ink,
        [
          egg(p, [1.75, 2.1, 1.75]),
          stick([p[0], p[1] - 2.3, p[2]], [p[0], p[1] - 2, p[2]], 0.35, 0.12),
        ],
        { mat: 'plastic', print: false },
      );
    });
    m.put(
      'wing',
      WHITE,
      at.map((p) =>
        chain(
          [
            [0, -0.8, -0.6],
            [p[0] * 0.7, p[1] * 0.3, p[2]],
            [p[0], p[1] - 2.2, p[2]],
          ],
          [0.07, 0.07, 0.07],
        ),
      ),
      { cell: 0.08, print: false },
    );
  }),
} as const satisfies Record<string, Item>;

/* ---------- 手上（兩手都有） ---------- */
const armSolid = union(armShapes, 0.8);
const mitt = (t: number, high: number): Shape => ({
  ...armSolid,
  f: (x, y, z) => Math.max(armSolid.f(x, y, z) - t, y - high),
  r: armSolid.r + t,
});
export const PAW_LIST = {
  gloves: hat('白手套', [WHITE, '#dfe3ec', '#dfe3ec'], (m) => {
    m.put('arm', 'a', mitt(0.2, -1.9), {
      m1: any(
        ...[-0.42, 0, 0.42].map(
          (v) => (x: number, y: number, z: number) =>
            Math.max(Math.abs(z - v) - 0.05, -x, Math.abs(y + 2.6) - 0.4),
        ),
      ),
      ink1: 'b',
    });
    m.put('arm', 'a', put(ring([0, 0, 0], 1.25, 0.28), [0, -1.95, 0]), { print: false });
  }),
  mittens: hat('毛線手套', ['#e2685f', WHITE, WHITE], (m) => {
    m.put(
      'arm',
      'a',
      [mitt(0.26, -1.9), put(egg([0, 0, 0], [0.5, 0.75, 0.55]), [0, -2.5, 1.35], 0, 0, 0)],
      { mat: 'knit', k: 0.3 },
    );
    m.put('arm', 'b', put(ring([0, 0, 0], 1.3, 0.38), [0, -1.95, 0]), {
      mat: 'knit',
      print: false,
    });
  }),
  boxing: hat('拳擊手套', ['#d9434f', WHITE, WHITE], (m) => {
    m.put(
      'arm',
      'a',
      [egg([0, -2.95, 0.15], [1.85, 1.7, 1.8]), egg([0, -2.4, 1.5], [0.75, 1.0, 0.75])],
      { mat: 'leather', k: 0.3, print: false },
    );
    m.put('arm', 'b', put(tub(1.35, 1.4, 0.8, 0.2), [0, -2.0, 0]), { print: false });
  }),
  paws: hat('貓掌手套', ['#fff3e6', '#f59db4', '#f59db4'], (m) =>
    m.put('arm', 'a', egg([0, -2.95, 0.1], [1.95, 1.75, 1.75]), {
      mat: 'fur',
      print: false,
      m1: any(
        (x, y, z) => Math.max(Math.hypot(z - 0.1, (y + 3.2) * 1.2) - 0.72, x),
        ...[-0.85, 0.1, 1.05].map(
          (v) => (x: number, y: number, z: number) =>
            Math.max(Math.hypot(z - v, y + 2.1 - Math.abs(v - 0.1) * -0.3) - 0.34, x),
        ),
      ),
      ink1: 'b',
    }),
  ),
  bracelet: hat('手環', [GOLD, '#ee6f7c', '#ee6f7c'], (m) => {
    m.put('arm', 'a', put(ring([0, 0, 0], 1.18, 0.22), [0, -1.8, 0]), {
      mat: 'metal',
      print: false,
      cell: 0.11,
    });
    m.put('arm', 'b', put(heartPlate(0.42, 0.24, 0.16), [0, -1.8, 1.4]), {
      mat: 'plastic',
      print: false,
      cell: 0.08,
    });
  }),
  cuffs: hat('蕾絲袖口', [WHITE, '#3d3f52', '#3d3f52'], (m) => {
    m.put(
      'arm',
      'a',
      {
        f: (x, y, z) => {
          const a = Math.atan2(x, z);
          const r = 1.35 + (-1.5 - y) * 0.75 + 0.13 * Math.cos(a * 9);
          return Math.max(Math.abs(Math.hypot(x, z) - r) - 0.14, y + 1.5, -2.25 - y) * 0.75;
        },
        at: [0, -1.9, 0],
        r: 2.3,
      },
      { print: false },
    );
    m.put('arm', 'b', put(ring([0, 0, 0], 1.24, 0.2), [0, -1.5, 0]), {
      mat: 'satin',
      print: false,
    });
  }),
  gauntlets: hat('鐵護手', ['#c3cad6', GOLD, GOLD], (m) =>
    m.put(
      'arm',
      'a',
      [
        mitt(0.24, -1.9),
        {
          f: (x, y, z) => {
            const r = 1.35 + Math.max(0, y + 2.2) * 0.42;
            return Math.max(Math.hypot(x, z) - r, y + 0.9, -2.3 - y) * 0.85;
          },
          at: [0, -1.6, 0],
          r: 2.2,
        },
      ],
      { mat: 'metal', print: false, m1: (_x, y) => Math.abs(y + 1.05) - 0.13, ink1: 'b' },
    ),
  ),
  bandage: hat('繃帶', ['#fbf6ea', '#ded3bd', '#ded3bd'], (m) =>
    m.put(
      'arm',
      'a',
      {
        ...armSolid,
        f: (x, y, z) => Math.max(armSolid.f(x, y, z) - 0.13, y + 1.0, -2.7 - y),
        r: armSolid.r,
      },
      { m1: (x, y, z) => stripes(0.42, 0.07)(x, y + x * 0.2, z), ink1: 'b', print: false },
    ),
  ),
} as const satisfies Record<string, Item>;
