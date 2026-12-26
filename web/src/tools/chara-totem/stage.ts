/** 後面的圓環、環上的小記號、底部的紋樣；座標同 head.ts（圓環的中心在 (0, 40)、半徑約 390） */
import type { Piece, Tone } from './ink';
import {
  arc,
  around,
  bar,
  box,
  crescent,
  cut,
  disc,
  flip,
  grow,
  heart,
  hoop,
  joined,
  type Loops,
  lock,
  move,
  pol,
  poly,
  put,
  range,
  sm,
  spark,
  spin,
  twin,
} from './shape';

export interface Paints {
  main: Tone;
  trim: Tone;
}
const on = (t: Tone, ...s: Loops[]): Piece => ({ s: joined(...s), t });
const carve = (...s: Loops[]): Piece => ({ s: joined(...s), t: 'paper', bare: true });
const pair = (s: Loops): Loops => joined(s, flip(s));
const CY = 40;
/** 圓環的半徑：小記號放在它的正上方 */
export const RING = 392;
const ring = (r: number, w: number, y = CY) => hoop(0, y, r, w);
/** 圓環挖掉幾個缺口（度） */
const broken = (r: number, w: number, ...gaps: (readonly [number, number])[]): Loops =>
  cut(
    ring(r, w),
    ...gaps.map(([a, b]) =>
      poly([0, CY], ...range(9, (i) => pol(r * 1.5, a + ((b - a) * i) / 8, 0, CY))),
    ),
  );

export const BACKDROPS = {
  ring: (o) => [on(o.main, ring(RING, 15))],
  broken: (o) => [
    on(o.main, broken(RING, 15, [28, 44], [96, 128], [200, 246], [318, 326])),
    on(o.trim, broken(RING - 34, 7, [60, 150], [180, 300])),
    on(o.trim, put(disc(0, 0, 20), ...pol(RING - 8, 300, 0, CY))),
  ],
  disc: (o) => [
    on(o.main, broken(RING, 13, [66, 74], [246, 254])),
    on(o.main, disc(0, CY, RING - 38)),
  ],
  moon: (o) => [
    on(o.main, ring(RING, 9)),
    on(o.trim, cut(disc(0, CY, RING - 30), disc(96, CY - 60, RING - 74))),
  ],
  sun: (o) => [
    on(o.main, disc(0, CY, 300)),
    on(
      o.trim,
      move(
        around(16, (i) =>
          i % 2
            ? poly([0, -386], [24, -322], [-24, -322])
            : sm([0, -420, 1], [16, -366], [30, -318, 1], [-30, -318, 1], [-16, -366]),
        ),
        0,
        CY,
      ),
    ),
  ],
  rays: (o) => [
    on(
      o.main,
      move(
        around(36, (i) =>
          poly(
            [-7, -250],
            [7, -250],
            [i % 3 ? 9 : 13, i % 3 ? -350 : -410],
            [i % 3 ? -9 : -13, i % 3 ? -350 : -410],
          ),
        ),
        0,
        CY,
      ),
    ),
    on(o.trim, ring(236, 13)),
  ],
  gate: (o) => [
    on(o.main, cut(arch(330, 0), arch(312, 0))),
    on(o.main, arch(290, 0)),
    on(o.trim, ...[-1, 1].map((k) => put(spark(4, 40, 8), k * 350, -300))),
  ],
  diamond: (o) => [
    on(
      o.main,
      cut(
        poly([0, CY - 520], [400, CY], [0, CY + 520], [-400, CY]),
        poly([0, CY - 496], [380, CY], [0, CY + 496], [-380, CY]),
      ),
    ),
    on(o.main, poly([0, CY - 452], [344, CY], [0, CY + 452], [-344, CY])),
    on(o.trim, ...[-1, 1].map((k) => put(poly([0, -34], [24, 0], [0, 34], [-24, 0]), k * 400, CY))),
  ],
  eight: (o) => [
    on(
      o.main,
      cut(
        joined(disc(0, -130, 300), disc(0, 440, 330)),
        joined(disc(0, -130, 285), disc(0, 440, 315)),
      ),
    ),
    on(o.main, disc(0, -130, 262)),
    on(o.trim, hoop(0, 440, 292, 8)),
  ],
  clock: (o) => [
    on(o.main, ring(RING, 14)),
    on(o.main, ring(RING - 30, 6)),
    on(
      o.trim,
      move(
        around(12, (i) => box(i % 3 ? -5 : -10, -346, i % 3 ? 10 : 20, i % 3 ? 34 : 62)),
        0,
        CY,
      ),
    ),
    on(
      o.main,
      put(sm([0, -300, 1], [14, -200], [10, 0], [-10, 0], [-14, -200]), 0, CY, 1, 38),
      put(sm([0, -230, 1], [18, -150], [12, 0], [-12, 0], [-18, -150]), 0, CY, 1, -52),
    ),
  ],
  circle: (o) => [
    on(o.main, ring(RING, 10), ring(RING - 52, 7)),
    on(o.trim, move(joined(...[0, 45].map((a) => cut(square(338, a), square(322, a)))), 0, CY)),
    on(
      o.main,
      move(
        around(12, () => put(poly([0, -11], [9, 0], [0, 11], [-9, 0]), 0, -(RING - 31))),
        0,
        CY,
      ),
    ),
  ],
  hex: (o) => [
    on(o.main, cut(hexa(420), hexa(400))),
    on(o.main, hexa(372)),
    on(o.trim, ...range(6, (i) => disc(...pol(410, i * 60, 0, CY), 18))),
  ],
  web: (o) => [
    on(
      o.main,
      move(
        joined(
          ...range(12, (i) =>
            spin(
              bar(
                [
                  [0, -60],
                  [0, -416],
                ],
                6,
              ),
              i * 30,
            ),
          ),
          ...[130, 210, 300, 390].flatMap((r) =>
            range(12, (i) => {
              const [a, b] = [pol(r, i * 30), pol(r, i * 30 + 30)];
              const m = pol(r * 0.86, i * 30 + 15);
              return bar([a, m, b], 6);
            }),
          ),
        ),
        0,
        CY,
      ),
    ),
  ],
  phases: (o) => [
    on(o.main, ring(RING - 70, 11)),
    ...range(7, (i) => {
      const [x, y] = pol(RING + 6, -78 + i * 26, 0, CY);
      const k = i - 3;
      const r = 42 - Math.abs(k) * 4;
      if (!k) return on(o.trim, disc(x, y, r));
      return on(
        o.trim,
        cut(disc(x, y, r), disc(x + (k > 0 ? -1 : 1) * (r * 1.7 - Math.abs(k) * r * 0.42), y, r)),
      );
    }),
  ],
  gear: (o) => [
    on(
      o.main,
      move(
        cut(
          joined(
            disc(0, 0, 366),
            around(16, () => poly([-30, -350], [30, -350], [22, -412], [-22, -412])),
          ),
          disc(0, 0, 326),
        ),
        0,
        CY,
      ),
    ),
    on(o.trim, ring(300, 9)),
  ],
  window: (o) => [
    on(o.main, disc(0, CY, RING)),
    carve(
      move(
        around(12, () => cut(petal(86, 372, 116), [])),
        0,
        CY,
      ),
    ),
    ...range(12, (i) => ({
      s: move(spin(petal(70, 356, 132), i * 30), 0, CY),
      t: i % 2 ? o.trim : o.main,
    })),
  ],
  brush: (o) => [on(o.main, enso())],
  none: () => [],
} satisfies Record<string, (o: Paints) => Piece[]>;
export type BackdropId = keyof typeof BACKDROPS;

function arch(w: number, d: number): Loops {
  const h = 330 + w * 0.3;
  return sm(
    [-w, 500 - d, 1],
    [-w, -60 - d, 1],
    [-w * 0.8, -240 - d],
    [0, -60 - h * 1.05 - d, 1],
    [w * 0.8, -240 - d],
    [w, -60 - d, 1],
    [w, 500 - d, 1],
  );
}
const square = (r: number, a: number): Loops => poly(...range(4, (i) => pol(r, a + i * 90)));
const hexa = (r: number): Loops => poly(...range(6, (i) => pol(r, i * 60, 0, CY)));
/** 花窗的一瓣：離中心 a 到 b、最寬 w */
const petal = (a: number, b: number, w: number): Loops =>
  sm(
    [0, -a, 1],
    [w * 0.36, -(a + (b - a) * 0.6)],
    [w * 0.4, -(b - w * 0.36)],
    [0, -b],
    [-w * 0.4, -(b - w * 0.36)],
    [-w * 0.36, -(a + (b - a) * 0.6)],
  );
/** 一筆畫的圓：粗細會變、頭尾不接 */
function enso(): Loops {
  const line = arc(RING - 14, 24, 366, { cy: CY });
  return lock(line, 50, { from: 0.16, fat: 0.34, end: 0.04 });
}

/* ---------- 環上的小記號：中心在圓環的正上方 (0, 0) ---------- */

export const MARKS = {
  spark: (o) => [
    on(
      o.trim,
      spark(4, (i) => (i % 2 ? 40 : i ? 96 : 84), 8),
    ),
  ],
  cat: (o) => [on(o.main, pair(sm([26, 6, 1], [48, -46, 1], [96, 22, 1], [66, 26], [44, 12])))],
  horns: (o) => [
    on(o.main, pair(sm([18, 8, 1], [70, -10], [66, -76, 1], [116, -14], [80, 32, 1], [46, 22]))),
  ],
  crown: (o) => [
    on(o.trim, twin([0, -58, 1], [20, -14, 1], [54, -44, 1], [46, 20, 1], [0, 26, 1])),
  ],
  sun: (o) => [
    on(
      o.trim,
      disc(0, 0, 26),
      around(8, () => poly([0, -62], [9, -36], [-9, -36])),
    ),
  ],
  moon: (o) => [on(o.trim, spin(crescent(44, 37, 0, -17), 180))],
  gem: (o) => [
    on(o.trim, poly([0, -62], [34, 0], [0, 62], [-34, 0])),
    carve(
      bar(
        [
          [-34, 0],
          [34, 0],
        ],
        5,
      ),
      bar(
        [
          [0, -62],
          [0, 62],
        ],
        5,
      ),
    ),
  ],
  eye: (o) => [
    on(o.main, sm([-72, 0, 1], [0, -44], [72, 0, 1], [0, 44])),
    carve(disc(0, 0, 26)),
    on(o.trim, disc(0, 0, 15)),
  ],
  wing: (o) => [
    on(
      o.trim,
      pair(
        joined(
          ...range(3, (i) =>
            put(
              sm([0, 0, 1], [40, -26], [100, -20, 1], [50, 14]),
              8,
              i * 8,
              1 - i * 0.2,
              -34 + i * 26,
            ),
          ),
        ),
      ),
    ),
    on(o.main, disc(0, 0, 15)),
  ],
  heart: (o) => [on(o.trim, heart(0.4))],
  none: () => [],
} satisfies Record<string, (o: Paints) => Piece[]>;
export type MarkId = keyof typeof MARKS;

/* ---------- 底部：中心在 (0, 0)，直徑約 300；motif 是放進去的圖案（約 100 × 100） ---------- */

interface BaseOf extends Paints {
  motif: Loops;
}
export const BASES = {
  medal: (o) => [
    on(o.main, hoop(0, 0, 156, 12)),
    on(o.main, disc(0, 0, 132)),
    carve(grow(o.motif, 1.62)),
  ],
  spike: (o) => [
    on(o.main, sm([-62, 120, 1], [62, 120, 1], [34, 190], [0, 292, 1], [-34, 190])),
    on(o.main, hoop(0, 0, 150, 10)),
    on(o.trim, disc(0, 0, 118)),
    carve(grow(o.motif, 1.45)),
  ],
  sash: (o) => [
    on(o.trim, sm([-330, 176, 1], [-250, 60], [-120, 0], [-150, 90], [-240, 160, 1], [-280, 190])),
    on(
      o.main,
      sm(
        [-150, 300, 1],
        [-210, 210],
        [-120, 60],
        [80, -40],
        [250, -130],
        [306, -230, 1],
        [330, -90],
        [240, 60],
        [60, 130],
        [-80, 180],
        [-150, 300, 1],
      ),
    ),
    carve(put(o.motif, 96, 22, 1.12, -18)),
    carve(
      put(leaf(), 226, -76, 1, 30),
      put(leaf(), -56, 122, 1, -20),
      put(leaf(), -20, 60, 0.7, 70),
    ),
  ],
  swirl: (o) => [
    on(
      o.main,
      lock(
        [
          [230, -170],
          [264, 0],
          [190, 150],
          [40, 210],
          [-110, 170],
          [-150, 40],
          [-70, -40],
          [10, 10],
          [-10, 70],
          [-50, 70],
        ],
        176,
        { from: 0.4, fat: 0.36, end: 0.1 },
      ),
    ),
    on(o.trim, sm([290, -110, 1], [336, 40], [262, 190], [110, 282, 1], [210, 160], [262, 30])),
    carve(put(o.motif, 96, 132, 1.02, 12)),
    on(o.main, disc(-196, -10, 15), disc(-226, 56, 9), disc(-20, 268, 10), disc(-66, 276, 15)),
  ],
  banner: (o) => [
    on(o.trim, pair(sm([190, -40, 1], [340, -70, 1], [300, 6, 1], [350, 76, 1], [190, 60, 1]))),
    on(o.main, sm([-236, -56, 1], [0, -10], [236, -56, 1], [236, 50, 1], [0, 98], [-236, 50, 1])),
    carve(
      put(o.motif, 0, 42, 0.78),
      pair(
        bar(
          [
            [70, 34],
            [206, 8],
          ],
          7,
        ),
      ),
    ),
  ],
  lotus: (o) => [
    ...[2, 1].flatMap((i) =>
      [-1, 1].map((k) =>
        on(i % 2 ? o.trim : o.main, put(lotus(1 - i * 0.05), k * i * 34, 24, 1, k * i * 36)),
      ),
    ),
    on(o.main, put(lotus(1.1), 0, 20)),
    carve(put(o.motif, 0, -70, 0.62)),
    on(
      o.main,
      ...[0, 1].map((i) =>
        bar(
          [
            [-170 + i * 50, 58 + i * 26],
            [170 - i * 50, 58 + i * 26],
          ],
          10,
        ),
      ),
    ),
  ],
  wings: (o) => [
    ...range(4, (i) =>
      on(
        i % 2 ? o.trim : o.main,
        pair(
          put(
            sm([0, 0, 1], [90, -46], [250, -30, 1], [130, 30]),
            40,
            10 + i * 6,
            1 - i * 0.16,
            -30 + i * 24,
          ),
        ),
      ),
    ),
    on(o.main, disc(0, 0, 96)),
    carve(grow(o.motif, 1.2)),
  ],
  book: (o) => [
    on(
      o.main,
      pair(sm([4, -40, 1], [110, -90], [230, -66, 1], [230, 90, 1], [110, 66], [4, 116, 1])),
    ),
    carve(
      pair(
        joined(
          ...range(3, (i) =>
            bar(
              [
                [40, 6 + i * 32],
                [120, -30 + i * 32],
                [200, -22 + i * 32],
              ],
              7,
            ),
          ),
        ),
      ),
    ),
    on(o.trim, put(o.motif, 0, -132, 1.1)),
    on(
      o.main,
      sm(
        [-240, 106, 1],
        [-110, 84],
        [0, 132, 1],
        [110, 84],
        [240, 106, 1],
        [110, 106],
        [0, 156],
        [-110, 106],
      ),
    ),
  ],
  shield: (o) => [
    on(o.main, twin([0, -170, 1], [70, -140], [150, -150, 1], [150, 10], [90, 120], [0, 200, 1])),
    carve(
      cut(
        twin([0, -144, 1], [66, -116], [126, -124, 1], [126, 8], [74, 102], [0, 170, 1]),
        twin([0, -132, 1], [62, -105], [115, -112, 1], [115, 6], [66, 94], [0, 156, 1]),
      ),
      put(o.motif, 0, 0, 1.36),
    ),
  ],
  none: () => [],
} satisfies Record<string, (o: BaseOf) => Piece[]>;
export type BaseId = keyof typeof BASES;
const leaf = (): Loops => sm([0, -26, 1], [14, 0], [0, 26, 1], [-14, 0]);
const lotus = (k: number): Loops => grow(sm([0, 40, 1], [-70, -40], [0, -190, 1], [70, -40]), k);
