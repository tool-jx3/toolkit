/** 軌道與環、月與太陽、地球與網格 */
import { cut, joined, offset, shared, softened } from '@/core/path/clip';
import {
  arc,
  around,
  box,
  crescent,
  curve,
  disc,
  draw,
  glint,
  globe,
  hoop,
  move,
  pol,
  poly,
  put,
  range,
  ribbon,
  spark,
  spin,
  wire,
} from '../pen';
import type { PieceMap } from './catalog';

/** 一邊粗一邊細的橢圓環 */
const orbit = (rx: number, ry: number, w: number, deg = 0, lean = 0.7) =>
  spin(cut(disc(0, 0, rx, ry), disc(w * lean, 0, rx - w, ry - w * 0.55)), deg);
const beads = (n: number, r: number, size: (i: number) => number) =>
  around(n, (i) => disc(0, -r, size(i)));

export const RINGS: PieceMap = {
  'ring-atom': [
    '原子軌道',
    () => joined(...[0, 60, 120].map((a) => orbit(100, 30, 6, a, 0)), disc(0, 0, 11)),
  ],
  'ring-saturn': [
    '土星',
    () => {
      const ring = cut(disc(0, 0, 104, 27), disc(0, -3, 84, 17));
      const ball = disc(0, 0, 54);
      const front = shared(ring, box(-120, 0, 240, 60));
      return spin(
        joined(
          cut(ball, offset(front, 4.5)),
          cut(ring, cut(offset(ball, 4.5), box(-120, 0, 240, 80))),
        ),
        -20,
      );
    },
  ],
  'ring-swoosh': [
    '雙月牙環',
    () =>
      spin(
        joined(
          cut(disc(0, 0, 100, 44), disc(12, -7, 96, 40)),
          cut(disc(0, 0, 76, 28), disc(-10, 5, 73, 25)),
        ),
        -28,
      ),
  ],
  'ring-cross': [
    '交叉雙環',
    () => joined(orbit(100, 34, 9, 32, 0.9), orbit(100, 34, 9, -32, -0.9)),
  ],
  'ring-orbit': [
    '衛星軌道',
    () =>
      joined(
        orbit(98, 98, 4, 0, 0),
        orbit(68, 68, 4, 0, 0),
        disc(0, 0, 20),
        disc(...pol(96, 52), 11),
        disc(...pol(66, 214), 8),
      ),
  ],
  'ring-spiral': [
    '螺旋',
    () =>
      ribbon(
        range(150, (i) => pol(6 + i * 0.63, i * 8)),
        (t) => 3 + 12 * t * (t > 0.86 ? (1 - t) / 0.14 : 1),
      ),
  ],
  'ring-galaxy': [
    '星系',
    () => {
      const arm = (a: number) =>
        ribbon(
          range(64, (i) => {
            const [x, y] = pol(6 + i * 1.5, a + i * 5.2);
            return [x, y * 0.5] as const;
          }),
          (t) => 21 * Math.min(1, t * 5) * (1 - t) ** 0.7,
        );
      return spin(joined(arm(0), arm(180), disc(0, 0, 24, 13)), -18);
    },
  ],
  'ring-target': [
    '同心圓',
    () => joined(hoop(0, 0, 100, 5), hoop(0, 0, 80, 9), hoop(0, 0, 56, 14), disc(0, 0, 24)),
  ],
  'ring-barbs': [
    '尖刺圓環',
    () =>
      cut(
        joined(
          disc(0, 0, 70),
          around(26, (i) =>
            draw(`M-9 -66Q-4 -80 ${i % 2 ? 10 : 15} ${i % 2 ? -88 : -101}Q3 -82 9 -66Z`),
          ),
        ),
        disc(0, 0, 58),
      ),
  ],
  'ring-beads': ['珠鍊', () => beads(22, 86, (i) => (i % 2 ? 6 : 10.5))],
  'ring-dash': [
    '準星圈',
    () =>
      joined(
        cut(
          hoop(0, 0, 98, 12),
          around(3, () => box(-10, -110, 20, 40)),
        ),
        cut(
          hoop(0, 0, 76, 4),
          around(6, () => box(-5, -90, 10, 30), 30),
        ),
        around(3, () => poly([0, -58], [9, -76], [-9, -76])),
      ),
  ],
  'ring-links': [
    '鎖鍊',
    () => {
      const link = (x: number) => cut(box(x - 40, -21, 80, 42, 21), box(x - 29, -10, 58, 20, 10));
      const [a, b, c] = [link(-62), link(0), link(62)];
      const top = box(-120, -40, 240, 40);
      return spin(
        joined(
          cut(a, shared(offset(b, 3.5), top)),
          cut(b, cut(offset(a, 3.5), top), shared(offset(c, 3.5), top)),
          cut(c, cut(offset(b, 3.5), top)),
        ),
        -30,
      );
    },
  ],
  'ring-knot': [
    '三葉結',
    () => {
      const at = (t: number): readonly [number, number] => [
        (Math.sin(t) + 2 * Math.sin(2 * t)) * 32,
        -(Math.cos(t) - 2 * Math.cos(2 * t)) * 32,
      ];
      const part = (from: number, to: number) =>
        range(50, (i) => at(from + ((to - from) * i) / 49));
      const step = (Math.PI * 2) / 3;
      /* 每個交叉點下面那一條斷開 */
      return move(
        joined(
          ...[0, 1, 2].map((i) =>
            wire(part(i * step + 0.42, (i + 1) * step + 0.18), 13, { ends: 'flat' }),
          ),
        ),
        0,
        -8,
      );
    },
  ],
  'ring-coil': [
    '彈簧',
    () =>
      spin(
        joined(
          ...range(7, (i) =>
            move(cut(disc(0, 0, 18, 50), disc(3.5, 0, 14.5, 45)), -66 + i * 22, 0),
          ),
        ),
        -16,
      ),
  ],
};

const rays = (n: number, from: number, to: number, w: number) =>
  around(n, () => poly([-w, -from], [0, -to], [w, -from]));
export const MOONS: PieceMap = {
  'moon-thin': ['細月', () => spin(crescent(98, 90, 24, 0), -20)],
  'moon-star': [
    '月與星',
    () => joined(spin(move(crescent(92, 74, 34), -6, 0), -24), put(glint(34, 0.22, 1.2), 44, -6)),
  ],
  'moon-twin': [
    '雙月',
    () => joined(move(crescent(78, 66, 26), -22, 0), move(spin(crescent(78, 66, 26), 180), 22, 0)),
  ],
  'moon-drip': [
    '滴水月',
    () => {
      const m = crescent(80, 64, 30);
      return joined(
        move(m, 4, -16),
        ...(
          [
            [-44, 74, 9],
            [-22, 92, 6],
            [6, 80, 7],
          ] as const
        ).map(([x, y, r]) =>
          joined(
            disc(x, y, r),
            poly([x - r * 0.9, y - r * 0.4], [x, y - r * 2.6], [x + r * 0.9, y - r * 0.4]),
          ),
        ),
      );
    },
  ],
  'moon-phase': [
    '月相',
    () =>
      joined(
        disc(0, 0, 27),
        move(crescent(20, 20, 13), -50, 0),
        move(spin(crescent(20, 20, 13), 180), 50, 0),
        move(crescent(14, 14, 6), -84, 0),
        move(spin(crescent(14, 14, 6), 180), 84, 0),
      ),
  ],
  'moon-cage': [
    '鐵絲月',
    () => {
      const m = crescent(98, 78, 34);
      const lines = joined(
        ...range(7, (i) => box(-120, -84 + i * 27, 240, 3.4)),
        ...[-64, -40, -14].map((x) => wire(arc(100, 180, 360, { cx: x + 60, ry: 98 }), 3.4)),
      );
      return joined(cut(m, offset(m, -5)), shared(m, lines));
    },
  ],
  'sun-face': [
    '日輪',
    () =>
      joined(
        cut(disc(0, 0, 44), disc(0, 0, 30)),
        disc(0, 0, 18),
        rays(12, 52, 100, 7),
        spin(rays(12, 50, 72, 4), 15),
      ),
  ],
  'sun-wave': [
    '火焰日',
    () =>
      joined(
        disc(0, 0, 42),
        around(10, (i) =>
          draw(
            i % 2
              ? 'M-9 -46Q-14 -66 0 -78Q-2 -62 9 -46Z'
              : 'M-11 -48Q-20 -74 6 -100Q-2 -72 11 -48Z',
          ),
        ),
      ),
  ],
  'sun-half': [
    '日落',
    () =>
      move(
        joined(
          cut(
            disc(0, 0, 58),
            box(-120, 34, 240, 90),
            box(-120, 4, 240, 4),
            box(-120, 14, 240, 6),
            box(-120, 25, 240, 9),
          ),
          shared(rays(16, 66, 98, 4), box(-120, -120, 240, 112)),
        ),
        0,
        26,
      ),
  ],
  'sun-eclipse': [
    '日蝕',
    () =>
      joined(
        cut(disc(0, 0, 64), disc(8, 8, 55)),
        cut(
          spark(16, (i) => (i % 2 ? 84 : 104), 73, 1),
          disc(0, 0, 71),
        ),
      ),
  ],
};

const floor = (rows: number, cols: number, w: number) =>
  joined(
    ...range(rows, (i) => {
      const y = -6 + 92 * (i / (rows - 1)) ** 1.9;
      return box(-100, y - w / 2, 200, w * (0.6 + 0.6 * (i / rows)));
    }),
    ...range(cols, (i) => {
      const t = (i / (cols - 1)) * 2 - 1;
      return poly(
        [t * 42 - w * 0.3, -6],
        [t * 42 + w * 0.3, -6],
        [t * 230 + w, 86],
        [t * 230 - w, 86],
      );
    }),
  );
export const GLOBES: PieceMap = {
  'globe-net': ['經緯地球', () => globe(96, 3.6)],
  'globe-top': ['俯看地球', () => globe(96, 3.4, { tilt: 58, lat: 6, lon: 6, roll: 12 })],
  'globe-band': [
    '帶環地球',
    () => {
      const g = globe(66, 3.4, { lat: 4, lon: 6 });
      const ring = spin(cut(disc(0, 0, 104, 30), disc(0, -3, 92, 20)), -22);
      const front = shared(ring, spin(box(-120, 0, 240, 80), -22));
      return joined(
        cut(g, offset(front, 4)),
        cut(ring, cut(offset(disc(0, 0, 69), 4), spin(box(-120, 0, 240, 90), -22))),
      );
    },
  ],
  'globe-cut': [
    '橫切球',
    () => cut(disc(0, 0, 96), ...range(7, (i) => box(-120, -58 + i * 21, 240, 2.4 + i * 1.7))),
  ],
  'globe-stripe': [
    '斜紋球',
    () =>
      spin(
        shared(
          disc(0, 0, 96),
          joined(
            ...range(9, (i) =>
              ribbon(
                curve([
                  [-110, -92 + i * 23],
                  [0, -76 + i * 23],
                  [110, -92 + i * 23],
                ]),
                () => 12,
              ),
            ),
          ),
        ),
        32,
      ),
  ],
  'globe-half': [
    '半球',
    () =>
      move(
        shared(globe(98, 3.4, { tilt: 0, roll: 0, lat: 9, lon: 8 }), box(-120, -120, 240, 121.8)),
        0,
        48,
      ),
  ],
  'globe-shine': [
    '反光球',
    () =>
      cut(
        disc(0, 0, 96),
        spin(cut(disc(0, 0, 78), disc(14, 12, 82)), 10),
        put(disc(0, 0, 13, 8), -36, -46, 1, -38),
      ),
  ],
  'grid-floor': ['透視地板', () => move(shared(floor(8, 15, 3), box(-100, -20, 200, 120)), 0, -40)],
  'grid-sunset': [
    '網格夕陽',
    () =>
      joined(
        move(
          cut(
            disc(0, 0, 52),
            box(-90, 22, 180, 90),
            box(-90, -8, 180, 3),
            box(-90, 2, 180, 4.4),
            box(-90, 13, 180, 6),
          ),
          0,
          -22,
        ),
        move(shared(floor(7, 13, 3), box(-100, -20, 200, 120)), 0, 14),
      ),
  ],
  'grid-bulge': [
    '鼓起的網格',
    () => {
      const f = (x: number, y: number): readonly [number, number] => {
        const k = 1 + 0.5 * Math.exp(-(x * x + y * y) / 2600);
        return [x * k, y * k];
      };
      const at = range(9, (i) => -92 + i * 23);
      const line = range(61, (i) => -92 + (184 * i) / 60);
      return joined(
        ...at.map((a) =>
          wire(
            line.map((t) => f(a, t)),
            3.4,
          ),
        ),
        ...at.map((a) =>
          wire(
            line.map((t) => f(t, a)),
            3.4,
          ),
        ),
      );
    },
  ],
  'grid-tube': [
    '線框圓筒',
    () =>
      spin(
        joined(
          hoop(0, -75, 42, 3.4, 15),
          ...range(6, (i) => wire(arc(40.3, 90, 270, { cy: -50 + i * 25, ry: 13.3 }), 3.4)),
          ...range(9, (i) => {
            const a = 90 + i * 22.5;
            const [x, y] = pol(1, a);
            return box(x * 40.3 - 1.7, -75 + y * 13.3, 3.4, 150);
          }),
        ),
        24,
      ),
  ],
  'grid-donut': [
    '線框甜甜圈',
    () => {
      const [c, s] = [Math.cos(0.95), Math.sin(0.95)];
      const [big, small] = [66, 32];
      /* 只留朝著我們的那一面 */
      const run = (at: (t: number) => readonly [number, number]) => {
        const lines: (readonly [number, number])[][] = [[]];
        for (let i = 0; i <= 96; i++) {
          const [u, v] = at((i / 96) * Math.PI * 2);
          const r = big + small * Math.cos(v);
          const [x, y, z] = [r * Math.cos(u), r * Math.sin(u), small * Math.sin(v)];
          const nz = Math.sin(v) * c + Math.cos(v) * Math.sin(u) * s;
          if (nz > 0) lines[lines.length - 1]!.push([x, y * c - z * s]);
          else if (lines[lines.length - 1]!.length) lines.push([]);
        }
        return joined(...lines.filter((l) => l.length > 1).map((l) => wire(l, 2.8)));
      };
      return spin(
        joined(
          ...range(24, (i) => run((t) => [(i / 24) * Math.PI * 2, t])),
          ...range(9, (i) => run((t) => [t, (i / 9) * Math.PI * 2 + 0.2])),
        ),
        -14,
      );
    },
  ],
  'grid-checker': [
    '扭曲棋盤',
    () => {
      const f = (x: number, y: number): readonly [number, number] => [
        x + 14 * Math.sin(y / 26),
        y + 14 * Math.sin(x / 26),
      ];
      const cell = 25;
      const edge = (x: number, y: number) => [
        ...range(6, (i) => f(x + (cell * i) / 6, y)),
        ...range(6, (i) => f(x + cell, y + (cell * i) / 6)),
        ...range(6, (i) => f(x + cell - (cell * i) / 6, y + cell)),
        ...range(6, (i) => f(x, y + cell - (cell * i) / 6)),
      ];
      return softened(
        joined(
          ...range(49, (i) =>
            i % 2 ? [] : [edge(-87.5 + (i % 7) * cell, -87.5 + Math.floor(i / 7) * cell)],
          ),
        ),
        0.6,
      );
    },
  ],
  'grid-star': [
    '星光地球',
    () => {
      const s = put(glint(46, 0.2, 1.2), 50, -46);
      return joined(cut(globe(84, 3.4, { lat: 5, lon: 7 }), offset(s, 6)), s);
    },
  ],
};
