/** 自己調的形狀：七種家族，每一種幾個滑桿；加上「變形與排列」 */
import {
  cut,
  frameOf,
  joined,
  type Loops,
  melted,
  moved,
  offset,
  type Spot,
  softened,
} from '@/core/path/clip';
import { createRandom } from '@/core/timeline/random';
import {
  around,
  both,
  curve,
  disc,
  flip,
  globe,
  move,
  pol,
  put,
  range,
  ribbon,
  spark,
  spin,
} from './pen';
import { centred } from './pieces/catalog';

/** 滑桿：名字、最小、最大、預設、單位、隨機的時候用哪個範圍（超出最小最大的算最小最大） */
export type Knob = readonly [
  label: string,
  min: number,
  max: number,
  start: number,
  unit: string,
  low: number,
  high: number,
];
interface Family {
  name: string;
  knobs: readonly Knob[];
  /** 有亂數的：可以換一種長相 */
  random?: boolean;
  make: (v: readonly number[], seed: number) => Loops;
}

const FAMILY = {
  spark: {
    name: '星芒',
    knobs: [
      ['幾個角', 3, 24, 4, '', 4, 14],
      ['凹進去', 5, 95, 82, '%', 50, 92],
      ['彎曲', 0, 100, 100, '%', 30, 130],
      ['長短交錯', 0, 85, 0, '%', -40, 65],
      ['上下拉長', 40, 260, 130, '%', 80, 190],
      ['中間挖洞', 0, 90, 0, '%', -90, 62],
      ['角磨圓', 0, 12, 0, '', -6, 5],
    ],
    make: ([many, bite, bend, step, tall, hole, soft]) => {
      /* 長短交錯要成對 */
      const n = many! + (step! ? many! % 2 : 0);
      const inner = 100 * (1 - bite! / 100);
      const s = moved(
        spark(
          n,
          (i) => (i % 2 ? 100 * (1 - step! / 100) + inner * (step! / 100) : 100),
          inner,
          bend! / 100,
        ),
        (x, y) => [x, (y * tall!) / 100],
      );
      const round = soft! ? softened(s, soft!) : s;
      return hole!
        ? cut(
            round,
            moved(round, (x, y) => [(x * hole!) / 100, (y * hole!) / 100]),
          )
        : round;
    },
  },
  blob: {
    name: '融在一起的水滴',
    random: true,
    knobs: [
      ['幾顆', 2, 16, 7, '', 4, 13],
      ['大小', 10, 60, 32, '', 22, 42],
      ['大小不一', 0, 90, 45, '%', 20, 75],
      ['黏在一起', 0, 40, 20, '', 14, 30],
      ['散開', 20, 100, 68, '', 48, 84],
      ['整齊', 0, 100, 0, '%', -60, 90],
      ['空心', 0, 24, 0, '', -24, 13],
    ],
    make: ([n, size, vary, glue, far, order, rim], seed) => {
      const r = createRandom(`y2k-blob-${seed}`);
      const at = range(n!, (i) => {
        const neat = pol(far!, (360 / n!) * i);
        const loose = pol(far! * Math.sqrt(r.next()), r.next() * 360);
        const k = order! / 100;
        const big = size! * (1 - (vary! / 100) * r.next());
        return disc(neat[0] * k + loose[0] * (1 - k), neat[1] * k + loose[1] * (1 - k), big);
      });
      const b = glue! ? softened(melted(joined(...at), glue!), 3) : joined(...at);
      return rim! ? cut(b, offset(b, -Math.max(3, rim!), 'round')) : b;
    },
  },
  orbit: {
    name: '軌道',
    knobs: [
      ['幾圈', 1, 7, 3, '', 1, 4],
      ['扁', 10, 100, 34, '%', 18, 52],
      ['粗細', 2, 24, 9, '', 4, 14],
      ['一邊細', 0, 100, 70, '%', 20, 100],
      ['傾斜', -90, 90, -24, '°', -50, 50],
      ['錯開', 0, 180, 60, '°', 25, 130],
      ['中間的閃光', 0, 90, 40, '', -20, 60],
    ],
    make: ([n, flat, w, lean, tilt, turn, core]) => {
      const c = core! ? spark(4, (i) => (i % 2 ? core! * 0.75 : core!), core! * 0.18) : [];
      const rings = joined(
        ...range(n!, (i) => {
          const ry = Math.max(w! * 0.8, flat!);
          return spin(
            cut(
              disc(0, 0, 100, ry),
              disc(
                ((w! * lean!) / 100) * 0.94,
                0,
                100 - w!,
                Math.max(1, ry - w! * (0.35 + (0.65 * flat!) / 100)),
              ),
            ),
            tilt! + turn! * i,
          );
        }),
      );
      return core! ? joined(cut(rings, offset(c, 4)), c) : rings;
    },
  },
  globe: {
    name: '地球',
    knobs: [
      ['橫線', 1, 14, 5, '', 3, 9],
      ['直線', 2, 18, 8, '', 5, 12],
      ['俯仰', -90, 90, 18, '°', -60, 60],
      ['轉動', 0, 90, 0, '°', 0, 90],
      ['歪斜', -90, 90, -14, '°', -45, 45],
      ['粗細', 1, 10, 4, '', 2, 6],
    ],
    make: ([lat, lon, tilt, turn, roll, w]) =>
      globe(96, w!, { lat: lat!, lon: lon!, tilt: tilt!, turn: turn!, roll: roll! }),
  },
  burst: {
    name: '尖刺圈',
    random: true,
    knobs: [
      ['幾根刺', 5, 90, 36, '', 14, 70],
      ['刺多長', 4, 80, 34, '%', 16, 58],
      ['往旁邊倒', -60, 60, 18, '°', -45, 45],
      ['長短不一', 0, 90, 35, '%', 5, 70],
      ['中間的洞', 0, 95, 78, '%', 20, 94],
      ['上下壓扁', 25, 100, 100, '%', 55, 140],
    ],
    make: ([n, long, lean, vary, hole, flat], seed) => {
      const r = createRandom(`y2k-burst-${seed}`);
      const base = 100 - long!;
      const half = 180 / n!;
      const spikes = range(n!, (i) => {
        const a = half * 2 * i;
        const tip = base + long! * (1 - (vary! / 100) * r.next());
        const top = pol(tip, a + lean!);
        const side = (k: number) => pol(base - 1, a + half * 1.25 * k);
        const mid = pol((base + tip) / 2, a + lean! * 0.28);
        const [l, q] = [side(-1), side(1)];
        return [
          curve(
            [l, [mid[0] + (l[0] - mid[0]) * 0.28, mid[1] + (l[1] - mid[1]) * 0.28], top],
            false,
            6,
          ),
          curve(
            [top, [mid[0] + (q[0] - mid[0]) * 0.28, mid[1] + (q[1] - mid[1]) * 0.28], q],
            false,
            6,
          ).slice(1),
        ].flat();
      });
      const all = joined(disc(0, 0, base), ...spikes.map((s) => [s]));
      const ring = hole! ? cut(all, disc(0, 0, (base * hole!) / 100)) : all;
      return moved(ring, (x, y) => [x, (y * flat!) / 100]);
    },
  },
  tribal: {
    name: '尖刺刺青',
    random: true,
    knobs: [
      ['一邊幾根', 2, 10, 6, '', 3, 7],
      ['粗細', 5, 30, 15, '', 8, 18],
      ['彎曲', 0, 100, 55, '%', 25, 85],
      ['張開', 40, 180, 130, '°', 80, 165],
      ['長短不一', 0, 80, 30, '%', 10, 55],
      ['小刺', 0, 100, 60, '%', 20, 100],
    ],
    make: ([n, w, bend, open, vary, thorns], seed) => {
      const r = createRandom(`y2k-tribal-${seed}`);
      const arm = (i: number): Loops => {
        const a = 90 + open! * (n! < 2 ? 0 : i / (n! - 1) - 0.5) - 8;
        const len =
          96 * (1 - (vary! / 100) * r.next()) * (0.82 + 0.18 * Math.sin((Math.PI * i) / (n! - 1)));
        const hook = (bend! / 100) * (r.next() < 0.5 ? -1 : 1) * (26 + 22 * r.next());
        const pts = curve([
          [0, 0],
          pol(len * 0.36, a + hook * 0.7),
          pol(len * 0.72, a - hook * 0.35),
          pol(len, a - hook * 0.9),
        ]);
        const body = ribbon(
          pts,
          (t) =>
            w! * (0.55 + 0.45 * Math.sin(Math.min(1, t * 2.4) * (Math.PI / 2))) * (1 - t) ** 0.72,
        );
        if (r.next() * 100 >= thorns!) return body;
        const k = Math.round(pts.length * (0.34 + 0.24 * r.next()));
        const p = pts[k]!;
        const q = pol(len * 0.34, a + hook * 1.3 + (hook > 0 ? 34 : -34));
        return joined(
          body,
          ribbon(
            curve([p, [p[0] + q[0] * 0.45, p[1] + q[1] * 0.4], [p[0] + q[0] * 0.8, p[1] + q[1]]]),
            (t) => w! * 0.62 * (1 - t) ** 0.8,
          ),
        );
      };
      return both(
        ...range(n!, arm),
        ribbon(
          [
            [0, -14],
            [0, 74],
          ],
          (t) => w! * 0.9 * (1 - t) ** 0.8,
        ),
        ribbon(
          [
            [0, 14],
            [0, -58],
          ],
          (t) => w! * 0.8 * (1 - t) ** 0.8,
        ),
      );
    },
  },
  speed: {
    name: '速度線',
    random: true,
    knobs: [
      ['幾條', 3, 24, 11, '', 6, 18],
      ['粗細', 1, 16, 7, '', 3, 9],
      ['粗細不一', 0, 90, 55, '%', 20, 80],
      ['長短不一', 0, 90, 60, '%', 5, 70],
      ['傾斜', -80, 80, 0, '°', -40, 40],
      ['整體的高', 10, 100, 46, '', 24, 64],
      ['頭尾變尖', 0, 100, 100, '%', 30, 150],
    ],
    make: ([n, w, vary, ragged, skew, tall, sharp], seed) => {
      const r = createRandom(`y2k-speed-${seed}`);
      const lines = joined(
        ...range(n!, (i) => {
          const y = n! < 2 ? 0 : tall! * ((2 * i) / (n! - 1) - 1);
          const cutL = (ragged! / 100) * r.next() * 110;
          const cutR = (ragged! / 100) * r.next() * 110;
          const h = Math.max(0.6, w! * (1 - (vary! / 100) * r.next()));
          const p = sharp! / 100;
          const [a, b] = [-100 + cutL, 100 - cutR * 0.8];
          return ribbon(
            range(21, (k): Spot => [a + ((b - a) * k) / 20, y]),
            (t) => h * (1 - p + p * Math.sin(Math.PI * t) ** 0.7),
          );
        }),
      );
      const s = Math.tan((skew! * Math.PI) / 180) * 0.6;
      return moved(lines, (x, y) => [x - y * s, y]);
    },
  },
} satisfies Record<string, Family>;
export type FamilyId = keyof typeof FAMILY;
export const FAMILIES = FAMILY as Record<FamilyId, Family>;
export const FAMILY_IDS = Object.keys(FAMILY) as FamilyId[];
export type Knobs = Record<FamilyId, number[]>;
export const startKnobs = (): Knobs =>
  Object.fromEntries(FAMILY_IDS.map((id) => [id, FAMILIES[id].knobs.map((k) => k[3])])) as Knobs;
/** 每個滑桿隨機一個值，只用好看的範圍 */
export function rollKnobs(id: FamilyId, seed: number): number[] {
  const r = createRandom(`y2k-knobs-${id}-${seed}`);
  return FAMILIES[id].knobs.map(([, min, max, , , low, high]) =>
    Math.min(max, Math.max(min, Math.round(low + (high - low) * r.next()))),
  );
}
export const buildShape = (id: FamilyId, knobs: readonly number[], seed: number): Loops =>
  centred(FAMILIES[id].make(knobs, seed));

/* ---------- 變形與排列 ---------- */

export const REPEATS = {
  none: '一個',
  mirror: '左右一對',
  ring: '排一圈',
  row: '排一排',
  echo: '越來越小',
} as const;
export type RepeatId = keyof typeof REPEATS;
export interface Arrange {
  /** 寬、高（%） */
  wide: number;
  tall: number;
  /** 斜（度）、轉（度） */
  skew: number;
  turn: number;
  repeat: RepeatId;
  count: number;
  /** 間隔（%；負的會重疊） */
  gap: number;
}
export const PLAIN: Arrange = {
  wide: 100,
  tall: 100,
  skew: 0,
  turn: 0,
  repeat: 'none',
  count: 5,
  gap: 10,
};
export function arranged(a: Loops, o: Arrange): Loops {
  let s = a;
  if (o.wide !== 100 || o.tall !== 100 || o.skew) {
    const k = Math.tan((o.skew * Math.PI) / 180);
    s = moved(s, (x, y) => [(x * o.wide) / 100 - (y * o.tall * k) / 100, (y * o.tall) / 100]);
  }
  if (o.turn) s = spin(s, o.turn);
  if (o.repeat === 'none') return s === a ? a : centred(s);
  const b = frameOf(s);
  s = move(s, -b.x - b.w / 2, -b.y - b.h / 2);
  const gap = 1 + o.gap / 100;
  if (o.repeat === 'mirror') {
    const dx = (b.w / 2) * gap;
    return centred(joined(move(s, -dx, 0), move(flip(s), dx, 0)));
  }
  if (o.repeat === 'row')
    return centred(joined(...range(o.count, (i) => move(s, i * b.w * gap, 0))));
  if (o.repeat === 'ring') {
    const r = Math.max(b.h * 0.5, (b.w * o.count) / (Math.PI * 2)) * gap + b.h * 0.12;
    return centred(around(o.count, () => move(s, 0, -r)));
  }
  let x = 0;
  return centred(
    joined(
      ...range(o.count, (i) => {
        const k = 0.76 ** i;
        const at = put(s, x + (b.w * k) / 2, 0, k);
        x += b.w * k * gap;
        return at;
      }),
    ),
  );
}
