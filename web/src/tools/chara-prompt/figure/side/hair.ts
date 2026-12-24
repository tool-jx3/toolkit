/**
 * 側面的頭髮（規格 3.8）。臉朝左，中心 x＝0 是頭的中線。整個頭髮是一個外框：
 * 頭頂 → 額頭前面 → 瀏海 → 臉旁邊 → 耳朵 → 髮尾 → 後腦勺，這樣前後不會有接縫；馬尾、丸子、辮子另外畫。純資料。
 */
import { num, type Shape } from '@/core/vector';
import { mix, type Pt } from '@/core/vector/kit';
import { at, cloth, dark, fillOnly, light, seam } from '../body';
import { type BangId, bun, type Hair, TOUSLED_BACK, tie } from '../head';
import {
  braid,
  type Clump,
  type End,
  flow,
  glow,
  hairFill,
  hem,
  hl,
  type Strand,
  shine,
  strandInk,
  tail,
} from '../locks';
import { fur } from '../sew';

const RED = '#c9544d';
const GOLD = '#d3a84a';
const p2 = (x: number, y: number) => `${num(x)} ${num(y)}`;

/* ---------- 瀏海：從額頭前面到太陽穴（-18, 62） ---------- */
interface Front {
  /** 頭頂 (2, -14) 到額頭前面 */
  top: string;
  cut: string;
  to: readonly Pt[];
}
const FULL = 'C-36 -15 -59 8 -56 46';
const front = (top: string, from: Pt, list: readonly Clump[]): Front => ({
  top,
  cut: hem(from, list),
  to: list.map((c): Pt => [c[2], c[3]]),
});
const FRONT: Record<BangId, Front> = {
  none: {
    top: 'C-30 -17 -53 2 -50 30',
    cut: 'C-42 27 -30 32 -25 43Q-22 52 -18 62',
    to: [
      [-44, 28.5],
      [-34, 32],
      [-26, 41],
      [-21, 54],
    ],
  },
  full: {
    top: FULL,
    cut: 'L-55 67Q-46 71 -37 70L-35 59L-32 70Q-26 70 -20 68L-18 62',
    to: [
      [-50, 60],
      [-35, 59],
      [-27, 68],
      [-18, 62],
    ],
  },
  airy: front(
    FULL,
    [-56, 46],
    [
      [-58, 70, -47, 46],
      [-45, 75, -37, 50],
      [-33, 67, -27, 53],
      [-22, 78, -18, 62],
    ],
  ),
  side: front(
    FULL,
    [-56, 46],
    [
      [-58, 66, -46, 50],
      [-41, 74, -32, 55],
      [-23, 88, -18, 62],
    ],
  ),
  curtain: front(
    'C-32 -17 -55 0 -52 26',
    [-52, 26],
    [
      [-52, 40, -46, 30],
      [-38, 104, -18, 66],
    ],
  ),
  middle: {
    top: 'C-31 -16 -54 2 -50 27',
    cut: 'C-46 30 -34 40 -18 62',
    to: [
      [-46, 30],
      [-36, 38],
      [-26, 50],
      [-19, 60],
    ],
  },
  choppy: front(
    FULL,
    [-56, 46],
    [
      [-60, 76, -48, 48],
      [-47, 84, -38, 52],
      [-34, 70, -27, 54],
      [-20, 88, -18, 62],
    ],
  ),
  oneeye: front(
    FULL,
    [-56, 46],
    [
      [-57, 106, -42, 88],
      [-32, 114, -18, 66],
    ],
  ),
  swept: front(
    'C-34 -17 -60 0 -58 30',
    [-58, 30],
    [
      [-66, 48, -47, 40],
      [-50, 60, -35, 47],
      [-32, 64, -18, 62],
    ],
  ),
  spiky: front(
    FULL,
    [-56, 46],
    [
      [-66, 66, -48, 46],
      [-50, 76, -36, 50],
      [-30, 74, -18, 62],
    ],
  ),
};

/* ---------- 臉旁邊：從太陽穴到耳朵後面或髮尾的前緣 ---------- */
const OVER_EAR = 'C-7 70 8 66 15 77C19 88 17 100 13 110';
const SIDE: Record<NonNullable<Hair['side']>, readonly [shape: string, lines: string]> = {
  none: [`Q-14 72 -9 78${OVER_EAR}`, ''],
  burn: [`Q-18 80 -17 92Q-15 100 -12 104Q-9 94 -8 82${OVER_EAR}`, ''],
  chin: [
    'C-23 96 -23 132 -17 162Q-11 153 -10 143Q-8 154 0 162Q3 140 4 118',
    'M-14 60Q-18 104 -10 143M-4 60Q-6 100 -2 142',
  ],
  chest: [
    'C-24 100 -26 190 -20 268Q-12 256 -11 244Q-8 256 0 262Q4 190 5 122',
    'M-14 60Q-20 140 -11 244M-4 60Q-7 140 -4 236',
  ],
  hime: [
    'C-23 90 -23 118 -21 143Q-10 147 3 144L4 116',
    'M-14 60Q-17 104 -13 143M-4 60Q-6 104 -4 144',
  ],
};

interface Outline {
  bangs: BangId;
  side: NonNullable<Hair['side']>;
  /** 綁起來的（髮際）、剪短的、披下來的 */
  back: { nape: number; cut?: boolean } | { loose: readonly [number, number, End]; rest: number };
  tousled?: boolean;
}
/** 頭髮的外框。`rest` 是披下來的頭髮在肩膀以下離中線多遠 */
function outline(h: Strand, o: Outline): Shape[] {
  const f = FRONT[o.bangs];
  const [side, sideLines] = SIDE[o.side];
  const ends: Pt[] = [];
  let lower = '';
  let extra = '';
  if ('nape' in o.back) {
    const y = o.back.nape;
    lower = o.back.cut
      ? hem(
          [13, 110],
          [
            [17, y + 3, 24, y - 6],
            [32, y + 2, 40, y - 9],
            [48, y - 8, 54, y - 30],
          ],
        )
      : `Q14 ${y - 6} 22 ${y}C42 ${y - 3} 50 ${y - 14} 53 ${y - 30}`;
    if (o.back.cut) ends.push([24, y - 6], [40, y - 9], [52, 74]);
    lower += 'C60 84 62 74 61 60';
  } else {
    const [len, wide, end] = o.back.loose;
    const amp = end === 'wavy' ? 5 : end === 'curly' ? 7 : 0;
    const pace = end === 'curly' ? 15 : 22;
    const short = len < 165;
    const outer = short ? 58 + (wide - 54) * 0.5 : o.back.rest + (wide - 54) * 0.55;
    const inner = short ? -6 : Math.max(4, outer - 44 - (wide - 54) * 0.6);
    const narrow = { straight: 4, wavy: 2, curly: 0, layer: 10, point: 16, blunt: 0 }[end];
    const ease = (t: number) => {
      const v = Math.max(0, Math.min(1, t));
      return v * v * (3 - 2 * v);
    };
    const reach = short ? len - 66 : 120;
    const backAt = (y: number) =>
      61 +
      (outer - 61) * ease((y - 62) / reach) +
      Math.sin(y / pace) * amp * ease((y - 70) / 60) -
      narrow * ease((y - len * 0.6) / (len * 0.4)) -
      (short ? 9 * ease((y - 92) / (len - 92)) : 0);
    const foreAt = (y: number) =>
      4 +
      (inner - 4) * ease((y - 112) / 90) +
      Math.sin(y / pace + 0.6) * amp * 0.6 * ease((y - 120) / 60);
    const L: Pt[] = [];
    for (let y = short ? len : 122; y < len; y += 7) L.push([foreAt(y), y]);
    const [fx, bx] = [foreAt(len), backAt(len)];
    const deep = { straight: 14, wavy: 16, curly: 14, layer: 24, point: 44, blunt: 4 }[end];
    const w = bx - fx;
    const list: Clump[] =
      end === 'blunt'
        ? []
        : [
            [fx + w * 0.16, len + deep * 0.8, fx + w * 0.3, len + deep * 0.1],
            [fx + w * 0.52, len + deep * 1.2, fx + w * 0.66, len + deep * 0.1],
            [fx + w * 0.92, len + deep * 0.9, bx, len],
          ];
    for (const c of list.slice(0, -1)) ends.push([c[2], c[3]]);
    const R: Pt[] = [];
    for (let y = len - 7; y > 66; y -= 7) R.push([backAt(y), y]);
    const line = (v: readonly Pt[]) => v.map(([a, b]) => `L${p2(a, b)}`).join('');
    lower = `${line(L)}L${p2(fx, len)}${end === 'blunt' ? `Q${p2(fx + w * 0.5, len + 9)} ${p2(bx, len - 2)}` : hem([fx, len], list)}${line(R)}L61 60`;
    /* 裡面的線順著前後兩條邊 */
    for (const [u, y0, y1] of [
      [0.24, 80, 0],
      [0.45, 30, deep * 0.1],
      [0.66, 60, deep * 0.1],
      [0.84, 96, -deep],
    ] as const) {
      const a = (y: number) => (y < 122 ? -4 + 8 * ease((y - 20) / 90) : foreAt(y));
      for (let y = y0; y < len + y1; y += 8)
        extra += `${y === y0 ? 'M' : 'L'}${p2(a(y) + (backAt(Math.max(62, y)) - a(y)) * u, y)}`;
    }
  }
  const d = o.tousled
    ? `${TOUSLED_BACK}L-55 52${f.cut}${side}${lower}Z`
    : `M2 -14${f.top}${f.cut}${side}${lower}C64 6 38 -14 2 -14Z`;
  return [
    ...hairFill(h, d),
    hl(h, flow([...f.to, ...ends.filter(() => 'nape' in o.back)], [10, -8])),
    ...(sideLines ? [hl(h, sideLines)] : []),
    ...(extra ? [hl(h, extra)] : []),
    at(4, 0, [shine(h.c, 1.04)]),
  ];
}

/** 往 (x, y) 梳過去的線 */
const comb = (h: Strand, x: number, y: number): Shape =>
  hl(
    h,
    (
      [
        [-30, 40],
        [-14, 64],
        [15, 78],
        [16, 104],
        [30, 122],
        [50, 92],
      ] as const
    )
      .map(
        ([a, b]) =>
          `M${a} ${b}Q${num((a + x) / 2)} ${num((b + y) / 2 - 6)} ${num(x + (a - x) * 0.1)} ${num(y + (b - y) * 0.1)}`,
      )
      .join(''),
  );
/** 推短的那一塊 */
const shaved = (h: Strand, t: number, top = -8): Shape[] => [
  cloth(
    `M2 ${top}C-28 ${top} -49 6 -48 34C-38 32 -28 38 -24 48Q-20 58 -17 68Q-14 74 -9 78${OVER_EAR}Q18 118 26 120C46 112 56 90 55 62C56 14 34 ${top} 2 ${top}Z`,
    mix(h.c, '#d9b9a0', t),
  ),
];

/** 有自己樣子的髮型。`base` 是頭上那一整塊（不寫就照瀏海與長度畫），`behind` 在它後面，`over` 在它上面 */
interface Own {
  base?: (h: Strand) => Shape[];
  behind?: (h: Strand) => Shape[];
  over?: (h: Strand) => Shape[];
}
const OWN: Readonly<Record<string, Own>> = {
  undercut: {
    base: (h) => [
      ...shaved(h, 0.42),
      cloth(
        `M4 -22C-34 -24 -64 0 -56 42${hem(
          [-56, 42],
          [
            [-48, 58, -36, 44],
            [-26, 62, -12, 46],
            [6, 62, 20, 44],
            [38, 60, 59, 44],
          ],
        )}C64 4 40 -21 4 -22Z`,
        h.c,
      ),
      hl(
        h,
        'M-36 44Q-44 14 -18 -10M-12 46Q-20 14 2 -10M20 44Q24 16 14 -8M-50 34Q-52 10 -30 -8M46 38Q44 14 26 -4',
      ),
      at(4, -4, [shine(h.c)]),
    ],
  },
  slick: {
    over: (h) => [hl(h, 'M-40 24Q-16 -2 24 0T56 50M-32 32Q-4 14 26 20T54 78M-24 46Q4 36 26 50')],
  },
  sidepart: {
    over: (h) => [hl(h, 'M-44 22Q-20 0 20 2M-30 32Q-4 18 30 26T56 70')],
  },
  buzz: { base: (h) => shaved(h, 0.3) },
  mohawk: {
    base: (h) => [
      ...shaved(h, 0.62, -4),
      cloth(
        'M-46 34L-62 8L-44 4L-48 -28L-24 -12L-18 -46L0 -20L14 -50L24 -18L46 -36L46 -4L70 -10L60 18L82 26L64 42L80 62L58 70L66 96L44 122L38 100Q52 74 46 46Q36 10 0 8Q-30 10 -46 34Z',
        h.c,
      ),
    ],
  },
  finger: {
    base: (h) => [
      cloth(
        'M2 -16C-32 -18 -56 2 -52 34C-46 28 -40 30 -36 38C-32 48 -34 58 -24 62C-14 67 -24 78 -24 87C-24 96 -34 102 -30 112C-20 122 -6 118 0 110C6 122 20 126 30 118C44 124 58 116 57 104C64 92 60 78 61 62C66 6 38 -14 2 -16Z',
        h.c,
      ),
      fillOnly(
        'M-50 22C-34 14 -20 30 0 28C20 26 34 12 58 30C36 26 22 38 0 38C-20 38 -34 26 -50 22ZM-30 50C-14 48 -4 62 16 60C34 58 44 48 61 60C46 60 34 70 16 70C-2 70 -14 60 -30 50ZM-22 84C-6 80 4 94 22 92C36 90 48 82 60 88C48 92 36 102 22 102C4 102 -8 92 -22 84Z',
        strandInk(h.c),
        0.32,
      ),
      fillOnly(
        'M-46 14C-30 6 -16 20 2 18C20 16 34 4 54 18C36 14 22 26 2 25C-16 24 -30 14 -46 14ZM-26 44C-10 42 0 54 18 52C34 50 46 40 61 50C46 50 34 60 18 59C0 58 -10 50 -26 44Z',
        glow(h.c),
        0.6,
      ),
    ],
  },
  afro: {
    base: (h) => [
      ...fur([4, 44], 84, 78, h.c),
      fillOnly('M-60 10Q-30 -22 10 -20Q-20 -8 -44 20Z', glow(h.c), 0.3),
    ],
  },
  dreads: {
    behind: (h) =>
      [54, 42, 29, 16, 4].flatMap((x, i) => {
        const d = `M${num(x * 0.7 + 6)} 40Q${num(x * 1.1 + 4)} 120 ${num(x + 2)} ${200 + ((i * 2) % 3) * 13}`;
        return [seam(d, dark(h.c, 0.66), 15), seam(d, h.c, 10.4)];
      }),
  },
  ponytail: {
    behind: (h) => tail(h, 46, 12, 252, 27, 34),
    over: (h) => [comb(h, 50, 16), tie(52, 14, RED, 10)],
  },
  'low-pony': {
    behind: (h) => tail(h, 38, 120, 190, 21, 14),
    over: (h) => [comb(h, 40, 118), tie(41, 121)],
  },
  'side-pony': {
    over: (h) => [comb(h, 22, 36), ...tail(h, 22, 36, 210, 25, 14, 1), tie(22, 36, RED, 9)],
  },
  twintails: {
    over: (h) => [comb(h, 24, 30), ...tail(h, 24, 30, 270, 26, 26), tie(24, 30, RED, 9)],
  },
  drills: {
    over: (h) => [comb(h, 24, 30), ...tail(h, 24, 30, 240, 25, 22, 2), tie(24, 30, RED, 9)],
  },
  'low-twin': {
    over: (h) => [comb(h, 24, 118), ...tail(h, 24, 118, 196, 19, 10), tie(25, 119)],
  },
  braids: {
    over: (h) => [
      comb(h, 10, 114),
      ...braid(
        h,
        [
          [8, 116],
          [2, 184],
          [-6, 292],
        ],
        20,
      ),
    ],
  },
  braid: {
    behind: (h) =>
      braid(
        h,
        [
          [38, 122],
          [46, 200],
          [40, 330],
        ],
        24,
      ),
    over: (h) => [comb(h, 38, 118)],
  },
  'side-braid': { over: (h) => [comb(h, 14, 120)] },
  bun: { behind: (h) => bun(h, 26, -18, 30), over: (h) => [comb(h, 26, 4)] },
  'low-bun': { over: (h) => [comb(h, 48, 104), ...bun(h, 53, 112, 27)] },
  'double-bun': { over: (h) => [comb(h, 14, 12), ...bun(h, 12, -4, 24)] },
  'crown-braid': {
    over: (h) => [
      comb(h, 50, 70),
      ...braid(
        h,
        [
          [-50, 30],
          [-32, 4],
          [-4, -8],
          [28, 0],
          [50, 30],
          [55, 76],
        ],
        19,
        h.c,
      ),
    ],
  },
  topknot: {
    behind: (h) => bun(h, 14, -22, 18),
    over: (h) => [
      comb(h, 14, -8),
      cloth('M0 -12H26L23 -24H4Z', GOLD),
      seam('M-10 -18H36', GOLD, 4),
    ],
  },
  'updo-ancient': {
    behind: (h) => [
      cloth('M-6 0C-22 -56 30 -72 42 -36C48 -12 26 0 14 4Z', h.c),
      hl(h, 'M2 -8C-8 -46 22 -56 32 -32'),
    ],
  },
  shimada: {
    base: (h) => [
      ...bun(h, 28, -18, 34),
      cloth(
        'M2 -14C-34 -16 -60 2 -52 30C-40 24 -30 34 -26 46C-22 58 -18 68 -12 72C-6 66 6 66 13 76C18 90 16 104 22 122C44 134 66 122 72 98C78 60 58 14 40 0Q24 -13 2 -14Z',
        h.c,
      ),
      hl(h, 'M-44 24Q-20 -4 20 0M-26 46Q0 10 40 24M-10 68Q20 40 60 70M20 116Q44 90 68 100'),
      at(4, 0, [shine(h.c)]),
      cloth('M4 -2Q28 -8 50 6L46 16Q26 4 4 8Z', '#c0433f'),
    ],
  },
  'half-up': {
    over: (h) => [
      hl(h, 'M-26 44Q14 40 56 74M-16 62Q20 60 54 78M-30 22Q20 14 58 68'),
      cloth('M52 78C64 100 66 136 54 166C46 140 42 104 48 80Z', light(h.c, 0.05)),
      tie(54, 78, RED, 8),
    ],
  },
};

/** 正面是「兩側垂下來」的髮型，側面耳朵看不到 */
export const earShown = (hair: Hair): boolean =>
  !['finger', 'afro'].includes(hair.id) &&
  (!hair.side || hair.side === 'none' || hair.side === 'burn');

/** 側面的頭髮：`behind` 在身體後面也要畫一次，`front` 蓋在臉上面。`rest` 是背後離中線多遠 */
export function hairSide(
  hair: Hair,
  bangs: BangId,
  h: Strand,
  rest: number,
): { behind: Shape[]; base: Shape[]; over: Shape[] } {
  if (hair.id === 'bald') return { behind: [], base: [], over: [] };
  const own = OWN[hair.id];
  const base =
    own?.base?.(h) ??
    outline(h, {
      bangs: hair.bare && bangs !== 'middle' ? 'none' : bangs,
      side: hair.side ?? 'none',
      tousled: hair.id === 'textured',
      back: hair.loose
        ? { loose: hair.loose, rest }
        : { nape: hair.group === 'short' ? 116 : 128, cut: hair.group === 'short' },
    });
  return { behind: own?.behind?.(h) ?? [], base, over: own?.over?.(h) ?? [] };
}
