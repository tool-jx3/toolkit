/**
 * 臉與表情（規格 3.1）。臉的中心 x＝0，頭頂 y＝0、下巴 y＝139；整顆頭最後由 `headGroup` 放大。純資料。
 * 比例：眼睛在頭頂到下巴的一半偏下，兩眼之間約一隻眼睛寬，鼻子、嘴巴畫小。
 */
import { num, type Shape } from '@/core/vector';
import { circle, mix, type Pt, path } from '@/core/vector/kit';
import { at, cloth, dark, fillOnly, fold, INK, mirror, oval, pair, type Sex, seam } from './body';

export const MOODS = [
  'calm',
  'smile',
  'grin',
  'smirk',
  'serious',
  'angry',
  'sad',
  'cry',
  'shy',
  'surprised',
  'tired',
  'scared',
  'closed',
  'wink',
] as const;
export type MoodId = (typeof MOODS)[number];
export const EYES = ['round', 'almond', 'droopy', 'upturned', 'narrow'] as const;
export type EyeId = (typeof EYES)[number];

export interface FaceLook {
  skin: string;
  eye: string;
  /** 另一隻眼睛（異色瞳）；'' ＝一樣 */
  eye2: string;
  shape: EyeId;
  mood: MoodId;
  hair: string;
  /** 老人的皺紋 */
  old: boolean;
  child: boolean;
  sex: Sex;
  robot: boolean;
}

/** 臉的外框：女性下巴尖、男性下顎寬、小孩臉頰圓 */
export const FACE_PATH =
  'M-47 58C-48.5 82 -46.5 98 -39 111C-30 125 -12 138.5 0 140C12 138.5 30 125 39 111C46.5 98 48.5 82 47 58C45 8 -45 8 -47 58Z';
const FACES: Record<'m' | 'child', string> = {
  m: 'M-47 58C-48 84 -46.5 101 -41 113C-34 126 -15 140 0 141C15 140 34 126 41 113C46.5 101 48 84 47 58C45 8 -45 8 -47 58Z',
  child:
    'M-47.5 58C-50 84 -49.5 100 -43 112C-34 126 -13 136.5 0 137.5C13 136.5 34 126 43 112C49.5 100 50 84 47.5 58C45 8 -45 8 -47.5 58Z',
};
export const facePath = (sex: Sex, child: boolean): string =>
  child ? FACES.child : sex === 'm' ? FACES.m : FACE_PATH;

/** 整顆頭（臉、頭髮、帽子、頭上的東西）放大的倍率：身高大約是 6.5 個頭，小孩的頭更大 */
export function headGroup(p: { sex: Sex; child: boolean }, items: readonly Shape[]): Shape {
  const k = p.child ? 1.25 : p.sex === 'm' ? 1.12 : 1.16;
  const stretch = 0.94;
  return { type: 'group', y: num2(140 * (1 - k * stretch)), scale: k, stretch, items };
}
const num2 = (v: number) => Math.round(v * 100) / 100;

/** 眼睛睜多開 */
export const openness = (m: MoodId): number =>
  m === 'surprised' || m === 'scared'
    ? 1.14
    : m === 'tired' || m === 'smirk'
      ? 0.72
      : m === 'serious' || m === 'angry'
        ? 0.84
        : 1;
export const isShut = (m: MoodId, side: 1 | -1): boolean =>
  m === 'closed' || m === 'grin' || (m === 'wink' && side === 1);
/** 眼睛的半寬、半高 */
export function eyeSize(l: FaceLook): Pt {
  const w = { round: 12, almond: 12.6, droopy: 12.4, upturned: 12.8, narrow: 13 }[l.shape];
  const h = { round: 13, almond: 11, droopy: 11.4, upturned: 10.6, narrow: 7.6 }[l.shape];
  const k = l.child ? 1.12 : l.old ? 0.78 : l.sex === 'm' ? 0.8 : 1;
  return [w * (l.sex === 'm' ? 0.98 : 1), h * k * openness(l.mood)];
}
/** 虹膜：上面深、下面亮，加兩顆亮點。`x` 是中心、`rx` 是半寬（側面比較窄） */
export function iris(color: string, x: number, rx: number, ry: number, side: 1 | -1): Shape[] {
  return [
    path(oval(x, 0, rx, ry), {
      fill: {
        kind: 'linear',
        x1: 0,
        y1: -ry,
        x2: 0,
        y2: ry,
        stops: [
          [0, dark(color, 0.62)],
          [0.42, dark(color, 0.16)],
          [1, mix(color, '#ffe2b8', 0.36)],
        ],
      },
      stroke: dark(color, 0.62),
      width: 1.3,
    }),
    fillOnly(oval(x, -0.4, rx * 0.42, ry * 0.42), dark(color, 0.78)),
    fillOnly(oval(x, ry * 0.56, rx * 0.56, ry * 0.2), mix(color, '#fff0d8', 0.6), 0.7),
    fillOnly(oval(x - rx * 0.38 * side, -ry * 0.42, rx * 0.34, ry * 0.25), '#ffffff'),
    circle(x + rx * 0.4 * side, ry * 0.36, rx * 0.15, { fill: '#ffffff', opacity: 0.9 }),
  ];
}
/** 線的顏色（鼻子、皺紋、雙眼皮） */
export const faceLine = (skin: string): string => mix(skin, '#6a2f2c', 0.62);
/** 眉毛的顏色跟著頭髮 */
export const browInk = (hair: string): string => mix(hair, '#2a1a2e', 0.5);

function eyeShapes(l: FaceLook, color: string, side: 1 | -1): Shape[] {
  const [w, h] = eyeSize(l);
  const line = faceLine(l.skin);
  const lash = mix(INK, l.hair, 0.12);
  const soft = l.sex !== 'm';
  const tilt = { droopy: 7, upturned: -8, narrow: -3, round: 0, almond: -2 }[l.shape];
  const n = (x: number, y: number) => `${num(x * w)} ${num(y * h)}`;
  const m = l.mood;
  if (isShut(m, side)) {
    const down = m === 'closed';
    const y = down ? 4 : 1;
    const arc = down ? 6.5 : -7.5;
    return [
      at(22, 87, [
        cloth(
          `M${-w * 0.95} ${y - (down ? 1 : -3)}Q0 ${num(y + arc * 1.55)} ${w} ${y - (down ? 2 : -2)}Q0 ${num(y + arc * 1.55 - 5)} ${-w * 0.95} ${y - (down ? 1 : -3)}Z`,
          lash,
          { stroke: lash, width: 0.8 },
        ),
        ...(soft && down
          ? [seam(`M${w * 0.55} ${y + 3}l4 4M${w * 0.85} ${y}l5 2.6`, lash, 1.7)]
          : []),
      ]),
    ];
  }
  const lid = `M${n(-0.92, 0.16)}C${n(-0.78, -0.66)} ${n(-0.3, -1)} ${n(0.2, -1)}C${n(0.68, -0.98)} ${n(0.96, -0.5)} ${n(1, 0.02)}C${n(0.86, 0.7)} ${n(0.46, 0.98)} ${n(0, 1)}C${n(-0.5, 1)} ${n(-0.8, 0.66)} ${n(-0.92, 0.16)}Z`;
  const t = soft ? 3 : 2.2;
  /* 上睫毛：中間到眼尾最粗，眼尾往外翹 */
  const wing = soft ? 1.32 : 1.14;
  const top = `M${num(-w * 1.02)} ${num(h * 0.24)}C${num(-w * 0.86)} ${num(-h * 0.7 - 1)} ${num(-w * 0.34)} ${num(-h - t * 0.8)} ${num(w * 0.2)} ${num(-h - t)}C${num(w * 0.76)} ${num(-h - t * 0.9)} ${num(w * 1.04)} ${num(-h * 0.6 - t * 0.4)} ${num(w * wing)} ${num(-h * 0.16 - (soft ? 2 : 0))}C${num(w * 1.12)} ${num(-h * 0.14)} ${num(w * 1.06)} ${num(-h * 0.06)} ${num(w * 1.0)} ${num(h * 0.12)}C${num(w * 0.92)} ${num(-h * 0.42)} ${num(w * 0.62)} ${num(-h * 0.8)} ${num(w * 0.2)} ${num(-h * 0.84)}C${num(-w * 0.32)} ${num(-h * 0.84)} ${num(-w * 0.74)} ${num(-h * 0.52)} ${num(-w * 1.02)} ${num(h * 0.24)}Z`;
  const small = m === 'surprised' || m === 'scared' ? 0.72 : 1;
  const ry = Math.max(h * 0.98, l.shape === 'narrow' ? 9 : 10) * small;
  return [
    at(
      22,
      86,
      [
        fillOnly(lid, '#fffdfb'),
        {
          type: 'group',
          clip: lid,
          items: [
            ...iris(color, -0.5, Math.min(w * 0.7, ry * 0.86), ry, side),
            fillOnly(
              `M${n(-1.1, -1.2)}H${num(w * 1.1)}V${num(-h * 0.56)}Q0 ${num(-h * 0.8)} ${num(-w * 1.1)} ${num(-h * 0.3)}Z`,
              '#4a3a68',
              0.28,
            ),
          ],
        },
        fillOnly(top, lash),
        ...(soft
          ? [
              fillOnly(
                `M${num(w * 0.9)} ${num(-h * 0.62)}L${num(w * 1.4)} ${num(-h * 0.72 - 2)}L${num(w * 1.06)} ${num(-h * 0.3)}Z`,
                lash,
              ),
            ]
          : []),
        path(`M${n(0.1, 1.04)}Q${n(0.62, 0.98)} ${n(0.9, 0.52)}`, {
          stroke: mix(lash, l.skin, 0.25),
          width: soft ? 1.6 : 1.3,
          cap: 'round',
        }),
        path(
          `M${num(-w * 0.55)} ${num(-h - t * 0.8)}Q${num(w * 0.2)} ${num(-h - t - 5)} ${num(w * 0.95)} ${num(-h * 0.72 - t - 1)}`,
          { stroke: line, width: 1.2, opacity: 0.55, cap: 'round' },
        ),
      ],
      { rotate: tilt },
    ),
  ];
}

/** 眉毛的里、外兩端多高 */
export const browEnds = (m: MoodId): Pt =>
  (
    ({
      angry: [73, 60],
      serious: [70, 63],
      sad: [58, 67],
      cry: [57, 67],
      scared: [55, 64],
      shy: [60, 66],
      surprised: [55, 56],
      tired: [64, 66],
    }) as Partial<Record<MoodId, Pt>>
  )[m] ?? [64, 63];

export function face(l: FaceLook): Shape[] {
  const out: Shape[] = [cloth(facePath(l.sex, l.child), l.skin)];
  const line = faceLine(l.skin);
  const brow = browInk(l.hair);
  const m = l.mood;
  const soft = l.sex !== 'm';
  const flush =
    m === 'shy' ? 0.5 : m === 'smile' || m === 'grin' || l.child ? 0.32 : soft ? 0.16 : 0;
  if (flush)
    out.push(
      ...pair([
        fillOnly(oval(29, 105, 10.5, 5.2), '#ee7f78', flush),
        ...(flush > 0.2
          ? [
              path('M24 107l2.6 -4.6M29 107.4l2.6 -4.6M34 106.6l2.4 -4.2', {
                stroke: mix(l.skin, '#d2514e', 0.6),
                width: 1.2,
                opacity: 0.65,
                cap: 'round',
              }),
            ]
          : []),
      ]),
    );
  /* 眼睛：右邊畫一次，左邊鏡像（顏色可以不同） */
  out.push(...eyeShapes(l, l.eye, 1), mirror(eyeShapes(l, l.eye2 || l.eye, -1)));
  /* 眉毛：中間粗、尾端尖 */
  const [a, b] = browEnds(m);
  const t = l.old ? 2.4 : soft ? 2.5 : 4;
  const br = (up: number): Shape => {
    const [y0, y1] = [a - up, b - up];
    const mid = Math.min(y0, y1) - 3.6;
    return fillOnly(
      `M9.5 ${num(y0 + t * 0.4)}Q9 ${num(y0 - t * 0.4)} 10.5 ${num(y0 - t * 0.55)}Q24 ${num(mid - t * 0.5)} 37 ${num(y1 + 1.6)}Q24 ${num(mid + t * 0.75)} 9.5 ${num(y0 + t * 0.4)}Z`,
      brow,
    );
  };
  out.push(br(m === 'smirk' ? 4 : 0), mirror([br(0)]));
  /* 鼻子：一小塊影子和鼻尖 */
  out.push(
    fillOnly('M0.4 99L4.6 108.4Q2.4 110.6 -1.4 109.6Z', mix(l.skin, '#b0584e', 0.3), 0.75),
    path(soft ? 'M-1.8 109.4Q0.4 110.6 2.6 109' : 'M2 94Q5 103 4.6 107.6Q1.4 111 -2.6 109.2', {
      stroke: line,
      width: 1.5,
      cap: 'round',
    }),
  );
  /* 嘴巴 */
  const mouth = mix(line, '#8c2f35', 0.4);
  const teeth = '#fffaf5';
  const lip = (): Shape =>
    path('M-3.4 128.4Q0 129.6 3.4 128.4', {
      stroke: line,
      width: 1.2,
      opacity: 0.45,
      cap: 'round',
    });
  switch (m) {
    case 'smile':
    case 'wink':
      out.push(seam('M-9.5 119.4Q-5 123.4 0 123.4Q5 123.4 9.5 119.4', mouth, 2));
      break;
    case 'grin':
      out.push(
        cloth('M-12 117Q0 120 12 117Q9 131 0 131Q-9 131 -12 117Z', '#8c2f35', {
          width: 1.8,
          stroke: mouth,
        }),
        fillOnly('M-9.4 118.6Q0 120.6 9.4 118.6L8.2 121.4Q0 123 -8.2 121.4Z', teeth),
        fillOnly('M-5 128.4Q0 124.6 5 128.4Q0 131.6 -5 128.4Z', '#e08a86'),
      );
      break;
    case 'smirk':
      out.push(seam('M-6.5 121.6Q2 123.6 9.5 117', mouth, 2), lip());
      break;
    case 'angry':
      out.push(
        cloth('M-8 124Q0 116.6 8 124Q0 126 -8 124Z', '#7a2a30', { width: 1.8, stroke: mouth }),
      );
      break;
    case 'sad':
    case 'tired':
      out.push(seam('M-7 122.6Q0 118.6 7 122.6', mouth, 2));
      break;
    case 'cry':
      out.push(
        cloth('M-8.5 126Q-7 116 0 116Q7 116 8.5 126Q0 122.6 -8.5 126Z', '#7a2a30', {
          width: 1.8,
          stroke: mouth,
        }),
        ...pair([
          fillOnly('M19 97H27C28 108 29 118 27 126H20C18 118 18 108 19 97Z', '#a9d6ee', 0.8),
          path('M23 100V122', { stroke: '#ffffff', width: 1.6, opacity: 0.8, cap: 'round' }),
        ]),
      );
      break;
    case 'surprised':
      out.push(cloth(oval(0, 122, 4.6, 6), '#7a2a30', { width: 1.8, stroke: mouth }));
      break;
    case 'scared':
      out.push(
        cloth(
          'M-9 122Q-5 117.6 0 120.4Q5 117.6 9 122Q5 125.6 0 123.4Q-5 125.6 -9 122Z',
          '#7a2a30',
          {
            width: 1.8,
            stroke: mouth,
          },
        ),
        fillOnly('M39 64C45 72 44 79 40 81C35 79 35 72 39 64Z', '#a9d6ee', 0.9),
      );
      break;
    default:
      out.push(seam('M-6.4 121Q0 122.8 6.4 121', mouth, 2), lip());
  }
  if (m === 'tired')
    out.push(...pair([path('M14 101Q22 105 31 100', { stroke: line, width: 1.5, opacity: 0.7 })]));
  if (l.old)
    out.push(
      ...pair([
        path('M11 110Q18 117 15 126M37 84l6 -3M37 90l7 1M14 101q8 4 16 -0.6', {
          stroke: line,
          width: 1.5,
          opacity: 0.7,
          cap: 'round',
        }),
      ]),
      path('M-16 46H16M-12 53H12', { stroke: line, width: 1.4, opacity: 0.45 }),
    );
  if (l.robot)
    out.push(...pair([seam('M29 101V121M29 108H40', line, 1.7)]), seam('M0 130V139', line, 1.7));
  return out;
}

export function ears(kind: 'human' | 'elf' | 'none' | 'fin', skin: string): Shape[] {
  switch (kind) {
    case 'none':
      return [];
    case 'elf':
      return pair([
        cloth('M43 76C56 64 78 54 102 50C94 74 72 98 45 104Z', skin),
        fold('M51 89Q66 74 86 61', skin, 0.5),
      ]);
    case 'fin':
      return pair([
        cloth('M43 70L92 48L80 72L96 78L78 90L86 106L45 106Z', mix(skin, '#4a9aa8', 0.6)),
        fold('M48 80L84 56M48 88L88 79M48 97L80 101', '#4a9aa8', 0.6),
      ]);
    default:
      return pair([
        cloth('M44 79C51 70 58 78 56 90C55 99 50 106 44 104Z', skin),
        fold('M48.5 82Q53 83 52 91Q51.5 96 48.5 99', skin, 0.45, 1.5),
      ]);
  }
}
