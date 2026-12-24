/** 側面的頭：輪廓、五官、耳朵、綁起來的頭髮（規格 3.8）。臉朝左。沒綁的頭髮由 side/turn.ts 從正面、背面轉過來。 */
import { num, type Shape } from '@/core/vector';
import { circle, mix, type Pt, path } from '@/core/vector/kit';
import { at, cloth, dark, fillOnly, fold, INK, light, oval, ramp, seam } from '../body';
import { braid, bun, type FaceLook, fall, hl, type MoodId, type Strand, tail, tie } from '../head';
import { fur } from '../sew';

/** 臉往前多少（不算鼻子）：眼鏡、口罩、鬍子貼著它 */
export const faceFront = (y: number): number =>
  ramp(y, [
    [-14, 6],
    [6, 34],
    [40, 48],
    [72, 50],
    [104, 47],
    [134, 45],
    [146, 40],
    [200, 34],
  ]);
const HEAD =
  'M2 4C-24 4 -44 22 -47 48C-48 60 -50 68 -49 77Q-47 85 -51 92L-59 103Q-60 108 -51 109.5Q-54 113 -53 116Q-51 118.5 -48 119Q-52 121.5 -51 125Q-49 128 -46 129Q-50 136 -45 141Q-38 147 -28 143Q-10 136 4 120Q16 112 24 112C46 104 54 84 53 60C52 24 30 4 2 4Z';

export function sideFace(l: FaceLook): Shape[] {
  const m = l.mood;
  const line = mix(l.skin, '#5a2f2a', 0.62);
  const out: Shape[] = [cloth(HEAD, l.skin)];
  if (m === 'shy' || m === 'smile' || m === 'grin' || l.child)
    out.push(fillOnly(oval(-27, 105, 9, 5.5), '#e88b86', m === 'shy' ? 0.55 : 0.3));

  /* 眼睛：側面是朝前的三角形 */
  const [ex, ey] = [-36, 88];
  const open =
    m === 'surprised' || m === 'scared'
      ? 1.22
      : m === 'tired' || m === 'smirk'
        ? 0.72
        : m === 'serious' || m === 'angry'
          ? 0.84
          : 1;
  const h =
    (l.shape === 'narrow' ? 6 : l.shape === 'round' ? 9.6 : 8) * open * (l.child ? 1.16 : 1);
  if (m === 'closed' || m === 'grin' || m === 'wink')
    out.push(
      seam(
        m === 'closed'
          ? `M${ex - 7} ${ey + 2}Q${ex} ${ey + 8} ${ex + 9} ${ey - 1}`
          : `M${ex - 7} ${ey + 1}Q${ex - 1} ${ey - 7} ${ex + 9} ${ey + 3}`,
        INK,
        3,
      ),
    );
  else {
    const lid = `M-7 ${num(-h * 0.75)}C-2 ${num(-h * 1.15)} 5 ${num(-h * 0.8)} 9 -1C5 ${num(h * 0.75)} 0 ${num(h * 0.95)} -5 ${num(h * 0.85)}Q-9 0 -7 ${num(-h * 0.75)}Z`;
    const small = m === 'surprised' || m === 'scared' ? 0.8 : 1;
    out.push(
      at(
        ex,
        ey,
        [
          fillOnly(lid, '#ffffff'),
          {
            type: 'group',
            clip: lid,
            items: [
              path(oval(-4.4, 0, 4.6 * small, 7.8 * small), {
                fill: l.eye,
                stroke: dark(l.eye, 0.5),
                width: 1.4,
              }),
              fillOnly(oval(-5, 0, 2, 3.5), dark(l.eye, 0.78)),
              circle(-5.4, -3, 1.7, { fill: '#ffffff' }),
            ],
          },
          seam(
            `M-7.5 ${num(-h * 0.7)}C-2 ${num(-h * 1.15)} 5 ${num(-h * 0.8)} 9.5 -1`,
            INK,
            l.lash ? 3.4 : 2.8,
          ),
          ...(l.lash
            ? [seam(`M-7 ${num(-h * 0.72)}l-4.6 -3M-2 ${num(-h * 0.95)}l-3 -4.6`, INK, 2)]
            : []),
        ],
        { rotate: l.shape === 'droopy' ? 6 : l.shape === 'upturned' ? -7 : 0 },
      ),
    );
  }
  /* 眉毛：前端、尾端的高度 */
  const [a, b] = (
    {
      angry: [79, 67],
      serious: [75, 69],
      sad: [67, 74],
      cry: [66, 74],
      scared: [63, 70],
      shy: [68, 72],
      surprised: [62, 61],
      tired: [71, 72],
    } as Partial<Record<MoodId, Pt>>
  )[m] ?? [71, 68];
  const up = m === 'smirk' ? 4 : 0;
  out.push(
    seam(
      `M-46 ${a - up}Q-36 ${Math.min(a, b) - 5 - up} -23 ${b + 1 - up}`,
      mix(l.hair, INK, 0.45),
      l.old ? 3 : 3.6,
    ),
    path('M-52 108Q-48 107 -47 103', { stroke: line, width: 1.7, cap: 'round' }),
  );

  const mouth = mix(line, '#8c2f35', 0.35);
  const curve: Partial<Record<MoodId, string>> = {
    smile: 'M-49 119Q-42 121 -35 114',
    wink: 'M-49 119Q-42 121 -35 114',
    smirk: 'M-49 119Q-42 120 -35 113',
    sad: 'M-49 119Q-42 117 -37 122',
    tired: 'M-49 119Q-42 118 -38 121',
    calm: 'M-49 119Q-43 120 -38 119',
  };
  if (m === 'grin' || m === 'surprised' || m === 'cry' || m === 'scared' || m === 'angry')
    out.push(
      cloth(
        m === 'grin'
          ? 'M-50 118Q-42 118 -34 113Q-36 128 -48 127Z'
          : m === 'surprised'
            ? 'M-51 115Q-41 114 -41 121Q-41 128 -49 128Z'
            : 'M-50 117Q-42 114 -38 122Q-42 125 -48 126Z',
        m === 'grin' ? '#8c2f35' : '#7a2a30',
        { width: 2 },
      ),
    );
  else out.push(seam(curve[m] ?? curve.calm!, mouth, 2.6));
  if (m === 'cry')
    out.push(fillOnly('M-38 98C-30 108 -30 122 -36 126C-42 122 -42 108 -38 98Z', '#8fc8e8', 0.85));
  if (m === 'scared')
    out.push(fillOnly('M-22 62C-16 70 -17 77 -21 79C-26 77 -26 70 -22 62Z', '#8fc8e8', 0.85));
  if (m === 'tired')
    out.push(path('M-44 99Q-37 103 -29 98', { stroke: line, width: 1.8, opacity: 0.7 }));
  if (l.old)
    out.push(
      path(
        'M-46 109Q-37 114 -39 126M-24 84l7 -3M-24 90l8 1M-44 100q8 4 14 0M-46 52Q-36 48 -26 52M-46 59Q-37 56 -30 59',
        {
          stroke: line,
          width: 1.6,
          opacity: 0.7,
          cap: 'round',
        },
      ),
    );
  if (l.robot) out.push(seam('M-30 100V124M-30 108H-4M-40 130L-36 143', line, 1.8));
  return out;
}

/** 看得到的那隻耳朵 */
export function sideEar(kind: 'human' | 'elf' | 'none' | 'fin', skin: string): Shape[] {
  if (kind === 'none') return [];
  if (kind === 'elf')
    return [
      cloth('M-6 78C2 66 26 56 56 46C46 74 24 98 4 107C-6 106 -10 90 -6 78Z', skin),
      fold('M2 94Q18 84 40 60', skin, 0.5),
    ];
  if (kind === 'fin') {
    const c = mix(skin, '#4a9aa8', 0.6);
    return [
      cloth('M-6 72L44 46L34 70L52 78L34 90L40 108L-4 108Z', c),
      fold('M2 82L36 54M2 90L44 79M2 99L32 103', '#4a9aa8', 0.6),
    ];
  }
  return [
    cloth('M-6 80C-6 66 14 66 14 82C14 94 6 100 4 106C0 112 -7 108 -6 98Z', skin),
    fold('M-1 82Q7 74 9 84Q8 92 1 96', skin, 0.5),
  ];
}

/* ---------- 頭髮 ---------- */

const skull = (h: Strand, nape = 130): Shape => ({
  ...cloth(
    `M-12 -11C34 -16 62 12 58 64C56 96 46 ${nape - 10} 32 ${nape}Q22 ${nape + 5} 14 ${nape - 6}Q14 108 10 96L-14 84L-30 20Z`,
    h.c,
  ),
});
/** 往 (x, y) 梳過去的線 */
const comb = (h: Strand, x: number, y: number): Shape =>
  hl(
    h,
    (
      [
        [-30, 22],
        [-26, 46],
        [-12, 78],
        [12, 100],
        [22, 122],
      ] as const
    )
      .map(([a, b]) => `M${a} ${b}Q${num((a + x) / 2)} ${num((b + y) / 2 - 8)} ${x} ${y}`)
      .join(''),
  );
const RED = '#c9544d';
const GOLD = '#d3a84a';
export interface SideHair {
  /** 頭後面；`loose` ＝先畫這麼長的披髮（長度、寬） */
  rear: (h: Strand) => Shape[];
  loose?: (h: Strand) => Shape[];
  /** 瀏海上面 */
  over?: (h: Strand) => Shape[];
  /** 不要正面的頭上那一塊 */
  plain?: boolean;
}
export const SIDE_HAIR: Readonly<Record<string, SideHair>> = {
  ponytail: {
    rear: (h) => [...tail(h, 46, 14, 262, 27, 34), skull(h), comb(h, 50, 18), tie(51, 17, RED, 10)],
  },
  'low-pony': {
    rear: (h) => [...tail(h, 34, 120, 190, 21, 14), skull(h, 126), comb(h, 36, 118), tie(37, 121)],
  },
  'side-pony': {
    rear: (h) => [skull(h), comb(h, 22, 36)],
    over: (h) => [...tail(h, 22, 36, 210, 25, 14, 1), tie(22, 36, RED, 9)],
    plain: true,
  },
  twintails: {
    rear: (h) => [skull(h), comb(h, 24, 30)],
    over: (h) => [...tail(h, 24, 30, 280, 26, 26), tie(24, 30, RED, 9)],
    plain: true,
  },
  drills: {
    rear: (h) => [skull(h), comb(h, 24, 30)],
    over: (h) => [...tail(h, 24, 30, 240, 24, 24, 1), tie(24, 30, RED, 9)],
    plain: true,
  },
  'low-twin': {
    rear: (h) => [...tail(h, 22, 118, 196, 19, 8), skull(h, 124), comb(h, 22, 116), tie(23, 119)],
  },
  braids: {
    rear: (h) => [skull(h, 122), comb(h, 8, 112)],
    over: (h) => [
      cloth('M-22 34C-4 44 14 78 12 116L-2 118Q-8 84 -28 58Z', h.c),
      ...braid(
        h,
        [
          [4, 118],
          [-4, 184],
          [-10, 292],
        ],
        19,
      ),
    ],
    plain: true,
  },
  braid: {
    rear: (h) => [
      skull(h, 126),
      comb(h, 36, 116),
      ...braid(
        h,
        [
          [36, 124],
          [44, 200],
          [38, 330],
        ],
        24,
      ),
    ],
  },
  'side-braid': { rear: (h) => [skull(h, 126), comb(h, 14, 120)], plain: true },
  bun: { rear: (h) => [...bun(h, 24, -18, 30), skull(h), comb(h, 26, 2)] },
  'low-bun': { rear: (h) => [skull(h, 124), comb(h, 46, 104), ...bun(h, 53, 112, 27)] },
  'double-bun': { rear: (h) => [skull(h), comb(h, 14, 12)], over: (h) => bun(h, 12, -4, 24) },
  'crown-braid': {
    rear: (h) => [skull(h, 124), comb(h, 46, 76)],
    over: (h) =>
      braid(
        h,
        [
          [-46, 30],
          [-30, 6],
          [-4, -6],
          [26, 2],
          [46, 32],
          [50, 78],
        ],
        18,
        h.c,
      ),
    plain: true,
  },
  topknot: {
    loose: (h) => fall(h, 310, 64, 'straight'),
    rear: (h) => [...bun(h, 14, -20, 18), comb(h, 14, -4)],
    over: () => [cloth('M0 -12H26L23 -24H4Z', GOLD), seam('M-10 -18H36', GOLD, 4)],
    plain: true,
  },
  'updo-ancient': {
    loose: (h) => fall(h, 300, 62, 'straight'),
    rear: (h) => [
      cloth('M-6 0C-22 -56 30 -72 42 -36C48 -12 26 0 14 4Z', h.c),
      hl(h, 'M2 -8C-8 -46 22 -56 32 -32'),
    ],
  },
  shimada: {
    rear: (h) => [
      cloth(
        'M-14 -10C26 -18 62 6 68 56C72 100 54 138 30 134C20 130 16 116 12 98L-14 84L-30 20Z',
        h.c,
      ),
      hl(h, 'M-18 14Q24 4 50 46M-10 60Q26 44 56 84'),
      ...bun(h, 28, -16, 34),
      cloth('M4 14H52V24H4Z', '#c0433f'),
    ],
  },
  'half-up': {
    loose: (h) => fall(h, 320, 72, 'wavy'),
    rear: (h) => [
      cloth('M-12 -11C34 -16 62 12 57 62Q58 72 50 78Q30 62 -10 66L-30 20Z', light(h.c, 0.06)),
      tie(52, 76),
    ],
  },
  mohawk: {
    rear: (h) => [
      cloth(
        'M-12 -4C32 -8 58 14 55 64C53 96 44 110 30 118Q20 120 14 112Q14 104 10 94L-14 84L-34 20Z',
        mix(h.c, '#d9b9a0', 0.62),
      ),
    ],
    over: (h) => [
      cloth(
        'M-46 34L-62 8L-44 4L-48 -28L-24 -12L-18 -46L0 -20L14 -50L24 -18L46 -36L46 -4L70 -10L60 18L82 26L64 42L80 62L58 70L66 96L44 122L38 100Q52 74 46 46Q36 10 0 8Q-30 10 -46 34Z',
        h.c,
      ),
    ],
    plain: true,
  },
  afro: {
    rear: (h) => fur([4, 44], 84, 78, h.c),
    over: (h) => [
      cloth(
        'M-46 72C-58 50 -48 34 -36 38Q-22 40 -18 56Q-6 60 -8 80L12 82L44 60L40 0L0 -20L-50 0L-62 40Z',
        h.c,
        { stroke: h.c },
      ),
    ],
    plain: true,
  },
};
