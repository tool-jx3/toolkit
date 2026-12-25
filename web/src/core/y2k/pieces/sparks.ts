/** 星芒、星星、流星 */
import { cut, joined, melted, offset, shared, softened } from '@/core/path/clip';
import {
  arc,
  around,
  box,
  curve,
  disc,
  glint,
  hoop,
  move,
  pol,
  poly,
  put,
  range,
  ribbon,
  spark,
  spin,
  star,
  tail,
  taper,
  wire,
} from '../pen';
import type { PieceMap } from './catalog';

/** 每一條橫線都切一刀的光芒 */
const slits = (from: number, to: number, n: number, thin: number, thick: number) =>
  range(n, (i) => {
    const y = from + ((to - from) * i) / (n - 1);
    return box(-120, y, 240, thin + ((thick - thin) * i) / (n - 1));
  });

export const SPARKS: PieceMap = {
  'spark-thin': ['細閃光', () => glint(74, 0.11, 1.34)],
  'spark-full': ['胖閃光', () => softened(spark(4, 98, 40, 1), 3)],
  'spark-drop': [
    '長尾閃光',
    () => spark(4, (i) => [56, 52, 100, 52][i]!, 10, 1).map((r) => r.map(([x, y]) => [x, y - 22])),
  ],
  'spark-eight': ['八芒', () => spark(8, (i) => (i % 2 ? 52 : 100), 17, 0.75)],
  'spark-six': ['六芒', () => spark(6, 98, 20, 1)],
  'spark-three': ['三芒', () => move(spark(3, 100, 13, 1), 0, 18)],
  'spark-needles': ['針芒', () => spark(24, (i) => [100, 46, 68, 46][i % 4]!, 21, 0)],
  'spark-sun': [
    '日芒',
    () =>
      cut(
        spark(20, (i) => (i % 2 ? 70 : 100), 47, 0),
        disc(0, 0, 30),
      ),
  ],
  'spark-split': [
    '四瓣閃光',
    () =>
      cut(
        glint(100, 0.24),
        spin(box(-120, -3.5, 240, 7), 45),
        spin(box(-120, -3.5, 240, 7), -45),
        disc(0, 0, 9),
      ),
  ],
  'spark-core': ['空心閃光', () => cut(glint(100, 0.3), glint(52, 0.24))],
  'spark-eye': [
    '光圈閃光',
    () =>
      joined(
        glint(100, 0.1),
        cut(
          hoop(0, 0, 56, 6),
          around(4, () => box(-9, -70, 18, 40)),
        ),
      ),
  ],
  'spark-planet': [
    '環星閃光',
    () => {
      const orbit = spin(cut(disc(0, 0, 98, 30), disc(0, -4, 90, 22)), -24);
      const core = glint(62, 0.17, 1.5);
      return joined(core, cut(orbit, offset(core, 5)));
    },
  ],
  'spark-trio': [
    '三顆閃光',
    () =>
      joined(
        put(glint(62, 0.17, 1.25), -20, 14),
        put(glint(34, 0.17, 1.2), 54, -48),
        put(glint(20, 0.17, 1.2), 62, 44),
      ),
  ],
  'spark-blade': [
    '風車閃光',
    () =>
      around(
        4,
        () => [
          [
            ...curve([
              [0, 0],
              [15, -28],
              [17, -60],
              [-3, -100],
            ]),
            ...curve([
              [-3, -100],
              [-6, -62],
              [-9, -30],
              [0, 0],
            ]).slice(1, -1),
          ],
        ],
        12,
      ),
  ],
  'spark-bars': ['切線閃光', () => cut(spark(4, 98, 34, 1), ...slits(-34, 78, 7, 2.4, 9))],
  'spark-pin': [
    '十字針',
    () =>
      joined(
        poly([0, -100], [5, 0], [0, 100], [-5, 0]),
        poly([-62, 0], [0, -5], [62, 0], [0, 5]),
        softened(spin(box(-15, -15, 30, 30), 45), 2),
      ),
  ],
  'spark-gem': [
    '四角碎光',
    () =>
      joined(
        around(4, () => poly([0, -100], [13, -48], [0, -26], [-13, -48])),
        around(4, () => poly([0, -60], [6, -42], [0, -33], [-6, -42]), 45),
        spin(box(-7, -7, 14, 14), 45),
      ),
  ],
  'spark-warp': [
    '扭轉八芒',
    () =>
      around(8, (i) =>
        ribbon(
          curve([[0, 0], pol(i % 2 ? 34 : 50, 14), pol(i % 2 ? 62 : 100, 4)]),
          tail(i % 2 ? 15 : 20, 0.9),
        ),
      ),
  ],
};

export const STARS: PieceMap = {
  'star-plain': ['尖角星', () => star(104, 0.4)],
  'star-round': ['圓角星', () => softened(star(108, 0.52), 9)],
  'star-slim': ['細長星', () => star(104, 0.24)],
  'star-rim': [
    '星中星',
    () => joined(cut(star(104, 0.46), offset(star(104, 0.46), -8)), star(56, 0.46)),
  ],
  'star-coin': ['圓底星', () => cut(disc(0, 0, 98), move(star(82, 0.42), 0, 2))],
  'star-orbit': [
    '環星',
    () => {
      const s = softened(star(74, 0.46), 3);
      return joined(
        s,
        cut(
          spin(cut(disc(0, 0, 100, 34), disc(3, -5, 91, 25)), -22),
          cut(offset(s, 5), poly([-120, 20], [120, -60], [120, 120], [-120, 120])),
        ),
      );
    },
  ],
  'star-melt': [
    '融化的星',
    () =>
      melted(
        joined(
          move(softened(star(84, 0.52), 6), 0, -16),
          box(-34, 20, 11, 56, 5.5),
          box(-9, 20, 13, 74, 6.5),
          box(20, 20, 11, 44, 5.5),
          disc(-3, 98, 5),
        ),
        5,
      ),
  ],
  'star-steps': [
    '疊影星',
    () => {
      const at = (i: number) => put(star(72, 0.42), -28 + i * 19, -26 + i * 17);
      return joined(
        at(3),
        ...[2, 1, 0].map((i) =>
          cut(at(i), offset(at(i + 1), 4), ...range(3 - i, (k) => at(i + 1 + k))),
        ),
      );
    },
  ],
  'star-row': [
    '三連星',
    () =>
      joined(
        star(46, 0.42),
        put(star(32, 0.42), -72, 6, 1, -14),
        put(star(32, 0.42), 72, 6, 1, 14),
      ),
  ],
  'star-fold': [
    '摺紙星',
    () =>
      cut(
        star(104, 0.4),
        ...range(5, (i) => offset(poly([0, 0], pol(104, i * 72), pol(41.6, 36 + i * 72)), -4.5)),
      ),
  ],
  'star-wire': [
    '一筆星',
    () =>
      wire(
        range(5, (i) => pol(98, i * 144)),
        7,
        { closed: true, joint: 'sharp' },
      ),
  ],
  'star-ten': ['十角徽章', () => cut(star(100, 0.78, 14), star(62, 0.42))],
  'star-zoom': [
    '速度星',
    () =>
      joined(
        put(star(64, 0.42), 36, 0, 1, 18),
        ...[-34, -12, 10, 32].map((y, i) =>
          poly([-100 + [14, 0, 24, 6][i]!, y + 3], [-24, y - 3 - (i % 2)], [-24, y + 6]),
        ),
      ),
  ],
  'star-hollow': ['粗框星', () => cut(star(106, 0.5), offset(star(106, 0.5), -17))],
};

export const TRAILS: PieceMap = {
  'trail-comet': [
    '彗星',
    () =>
      joined(
        put(glint(40, 0.24, 1.1), -58, 34, 1, 14),
        ribbon(
          curve([
            [-50, 28],
            [0, -2],
            [98, -52],
          ]),
          tail(20, 1.2),
        ),
      ),
  ],
  'trail-arc': [
    '弧線流星',
    () =>
      joined(
        put(star(30, 0.42), -72, -22, 1, -24),
        ribbon(
          curve([
            [-66, -8],
            [-30, 42],
            [30, 48],
            [100, -34],
          ]),
          tail(16, 0.9),
        ),
      ),
  ],
  'trail-three': [
    '三道光尾',
    () =>
      joined(
        put(star(38, 0.44), -58, 26, 1, 10),
        ...[0, 1, 2].map((i) =>
          ribbon(
            curve([
              [-46 + i * 6, 12 + i * 12],
              [8, -14 + i * 10],
              [100 - i * 16, -58 + i * 18],
            ]),
            tail(9, 0.8),
          ),
        ),
      ),
  ],
  'trail-bolt': [
    '閃電尾',
    () =>
      joined(
        put(glint(46, 0.26), -58, 26, 1, 20),
        poly([-60, 20], [0, -20], [-4, -2], [98, -56], [16, 22], [18, 4], [-52, 34]),
      ),
  ],
  'trail-swoop': [
    '大迴旋',
    () =>
      joined(
        put(glint(36, 0.24, 1.2), 70, -50),
        ribbon(
          curve([
            [70, -50],
            [52, 24],
            [-12, 52],
            [-76, 24],
            [-76, -26],
            [-30, -48],
            [14, -26],
          ]),
          tail(17, 0.75),
        ),
      ),
  ],
  'trail-fall': [
    '流星雨',
    () =>
      joined(
        ...(
          [
            [-60, 60, 1],
            [6, 20, 0.8],
            [58, 70, 0.6],
            [44, -34, 0.5],
            [-52, -28, 0.55],
          ] as const
        ).map(([x, y, k]) =>
          joined(
            put(glint(24, 0.2), x, y, k),
            ribbon(
              [
                [x, y],
                [x + 62 * k, y - 84 * k],
              ],
              tail(8 * k, 0.8),
            ),
          ),
        ),
      ),
  ],
  'trail-ring': [
    '穿環流星',
    () => {
      const line = ribbon(
        [
          [-80, 44],
          [100, -58],
        ],
        tail(17, 0.8),
      );
      const loop = cut(spin(cut(disc(0, 0, 34, 66), disc(-3, 0, 27, 58)), 28), []);
      const front = shared(loop, poly([0, -120], [120, -120], [120, 120], [30, 120]));
      return joined(cut(line, offset(front, 4)), loop, put(glint(34, 0.22), -78, 42, 1, 20));
    },
  ],
  'trail-wave': [
    '波浪光尾',
    () =>
      joined(
        put(star(28, 0.42), -78, 0),
        ribbon(
          range(60, (i) => [-68 + i * 2.85, Math.sin(i / 7.6) * 26 * (1 - i / 90)] as const),
          tail(17, 0.8),
        ),
      ),
  ],
  'trail-rocket': [
    '衝刺線',
    () =>
      joined(
        ...[-46, -28, -10, 8, 26, 44].map((y, i) =>
          ribbon(
            curve([
              [-100 + Math.abs(i - 2.5) * 16, y],
              [0, y - 4],
              [96 - Math.abs(i - 2) * 22, y - 8],
            ]),
            taper(8 - Math.abs(i - 2.5), 0.8),
          ),
        ),
      ),
  ],
  'trail-crown': [
    '環繞光跡',
    () => {
      const g = put(glint(32, 0.22, 1.3), 80, 22);
      return joined(
        ribbon(arc(98, 122, -140, { ry: 40 }), tail(15, 0.7)),
        g,
        ribbon(arc(70, 250, 60, { ry: 24 }), taper(9, 0.6)),
      );
    },
  ],
};
