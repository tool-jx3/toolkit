/** 臉：臉型、耳朵、眼睛、眉毛、嘴巴、臉上的記號。臉的中心是 (0, 0)，寬約 390、下巴在 y＝206 */
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, mix, polygon, star } from '@/core/vector/kit';
import { bar, fill, group, mirrored, pair, strand } from './draw';
import type { BangsId, Colors, EyeId, FaceId, LashId, Look, MarkId, PupilId } from './parts';

export const EYE_X = 96;
export const EYE_Y = 46;

/** 臉的外框；c 是下巴往左右偏多少（轉頭） */
export function facePath(face: FaceId, c = 0): string {
  const f = {
    round: { w: 198, jaw: 158, jy: 128, chin: 202, flat: 62 },
    slim: { w: 188, jaw: 140, jy: 122, chin: 222, flat: 34 },
    soft: { w: 204, jaw: 176, jy: 136, chin: 192, flat: 88 },
  }[face];
  const side = (s: 1 | -1) => (v: number) => num(s * v + c * 0.4);
  const [r, l] = [side(1), side(-1)];
  return `M${l(f.w)} -90C${l(f.w + 8)} 10 ${l(f.w)} 74 ${l(f.jaw)} ${f.jy}C${l(f.jaw * 0.74)} ${
    f.jy + 44
  } ${num(-f.flat - 28 + c)} ${f.chin - 6} ${num(-f.flat * 0.4 + c)} ${f.chin}C${num(c)} ${f.chin + 3} ${num(
    c,
  )} ${f.chin + 3} ${num(f.flat * 0.4 + c)} ${f.chin}C${num(f.flat + 28 + c)} ${f.chin - 6} ${r(
    f.jaw * 0.74,
  )} ${f.jy + 44} ${r(f.jaw)} ${f.jy}C${r(f.w)} 74 ${r(f.w + 8)} 10 ${r(f.w)} -90C${r(140)} -230 ${l(
    140,
  )} -230 ${l(f.w)} -90Z`;
}

export function ears(look: Look, c: Colors): Shape[] {
  if (look.ear === 'none') return [];
  const inner = mix(c.skin, c.mouth, 0.42);
  return pair(
    look.ear === 'human'
      ? [
          fill('M180 -10C204 -38 244 -24 238 18C234 52 206 74 184 58Z', c.skin),
          bar('M203 6C216 -4 226 8 220 24', inner, 7),
        ]
      : [
          fill('M176 -22C222 -40 300 -76 356 -96C330 -28 262 54 184 62Z', c.skin, 6),
          fill('M202 -4C240 -22 284 -46 318 -66C292 -22 246 24 204 34Z', inner),
        ],
  );
}

/* ---------- 眼睛（畫的是右邊的，外側在 +x；左邊的左右相反） ---------- */

/** 睫毛：中線（決定眼珠的上緣）、粗細、外側多的東西 */
const LASH: Record<LashId, { d: (y: number) => string; w: number; extra: (y: number) => string }> =
  {
    soft: {
      d: (y) => `M-58 ${y + 6}C-40 ${y - 26} 26 ${y - 34} 60 ${y + 4}`,
      w: 17,
      extra: (y) =>
        `M40 ${y - 20}C62 ${y - 8} 72 ${y + 8} 78 ${y + 26}C64 ${y + 24} 50 ${y + 14} 44 ${y + 2}Z`,
    },
    bold: {
      d: (y) => `M-60 ${y + 2}C-34 ${y - 16} 24 ${y - 18} 64 ${y + 2}`,
      w: 29,
      extra: (y) => `M50 ${y - 6}L76 ${y + 8}L74 ${y + 30}L52 ${y + 16}Z`,
    },
    cat: {
      d: (y) => `M-60 ${y + 14}C-40 ${y - 20} 20 ${y - 36} 62 ${y - 10}`,
      w: 20,
      extra: (y) =>
        `M28 ${y - 34}C54 ${y - 32} 80 ${y - 38} 98 ${y - 50}C94 ${y - 26} 82 ${y + 2} 64 ${y + 20}C64 ${y + 6} 52 ${y - 8} 34 ${y - 14}Z`,
    },
    droop: {
      d: (y) => `M-58 ${y - 4}C-34 ${y - 30} 24 ${y - 26} 62 ${y + 14}`,
      w: 19,
      extra: (y) =>
        `M34 ${y - 18}C64 ${y - 4} 82 ${y + 20} 96 ${y + 40}C76 ${y + 40} 56 ${y + 32} 44 ${y + 12}Z`,
    },
    spiky: {
      d: (y) => `M-58 ${y + 6}C-38 ${y - 28} 26 ${y - 36} 62 ${y + 2}`,
      w: 18,
      extra: (y) =>
        `M26 ${y - 28}C46 ${y - 30} 66 ${y - 40} 78 ${y - 54}C78 ${y - 36} 74 ${y - 26} 66 ${y - 18}C80 ${y - 18} 94 ${y - 24} 104 ${y - 32}C100 ${y - 14} 90 ${y - 2} 78 ${y + 4}C88 ${y + 8} 98 ${y + 8} 106 ${y + 4}C98 ${y + 22} 82 ${y + 30} 66 ${y + 28}C60 ${y + 8} 46 ${y - 6} 28 ${y - 14}Z`,
    },
    sharp: {
      d: (y) => `M-64 ${y + 24}C-30 ${y - 2} 22 ${y - 24} 66 ${y - 22}`,
      w: 22,
      extra: (y) =>
        `M40 ${y - 34}C62 ${y - 36} 84 ${y - 44} 98 ${y - 54}C96 ${y - 26} 84 ${y - 2} 66 ${y + 10}C62 ${y - 4} 54 ${y - 12} 42 ${y - 14}Z`,
    },
  };

function pupil(id: PupilId, color: string): Shape[] {
  switch (id) {
    case 'oval':
      return [
        group([circle(0, 0, 20, { fill: color })], { x: -3, y: 6, rotate: 9, stretch: 1.75 }),
      ];
    case 'round':
      return [circle(-2, 6, 22, { fill: color })];
    case 'slit':
      return [fill('M-2 -34C10 -10 10 24 -2 46C-14 24 -14 -10 -2 -34Z', color)];
    case 'heart':
      return [
        fill(
          'M-2 38C-46 8 -34 -28 -14 -24C-7 -23 -3 -17 -2 -11C-1 -17 3 -23 10 -24C30 -28 42 8 -2 38Z',
          color,
        ),
      ];
    case 'star':
      return [fill(polygon(star(-2, 8, 30, 5, 0.48)), color, 5)];
    case 'cross':
      return [bar('M-2 -16V30M-25 7H21', color, 15)];
    case 'ring':
      return [circle(-2, 8, 23, { stroke: color, width: 9 }), circle(-2, 8, 7, { fill: color })];
    case 'diamond':
      return [fill('M-2 -28L20 8L-2 44L-24 8Z', color, 4)];
    default:
      return [];
  }
}

/** 眼睛分成兩層：眼珠在頭髮下面，睫毛蓋在瀏海上面 */
function eye(
  lash: LashId,
  state: EyeId,
  iris: string,
  pupilId: PupilId,
  c: Colors,
  layer: 'iris' | 'lash',
): Shape[] {
  const line = c.line;
  const open = !['closed', 'happy', 'squeeze'].includes(state);
  if (!open) {
    if (layer === 'iris') return [];
    if (state === 'happy') return [bar('M-58 30C-40 -20 32 -26 60 26', line, 18)];
    if (state === 'squeeze') return [bar('M48 -20L-36 10L50 38', line, 17)];
    return [
      bar('M-60 6C-34 34 28 38 62 12', line, 16),
      bar(lash === 'spiky' ? 'M56 18L80 14M42 27L64 36M22 32L34 48' : 'M54 18L78 12', line, 10),
    ];
  }
  const L = LASH[lash];
  const y = { open: -34, wide: -48, half: -8, glare: -22 }[
    state as 'open' | 'wide' | 'half' | 'glare'
  ];
  const mid = L.d(y);
  /* 眼珠只畫睫毛的中線以下 */
  const below = `${mid}L120 60V140H-120V60Z`;
  const ry = state === 'wide' ? 64 : 58;
  return [
    group(
      layer === 'lash'
        ? [bar(mid, line, L.w), fill(L.extra(y), line, 5)]
        : [
            group(
              [
                group([circle(0, 0, 50, { fill: iris })], { y: 8, stretch: ry / 50 }),
                ...pupil(pupilId, c.pupil),
              ],
              { clip: below },
            ),
          ],
      { rotate: state === 'glare' ? 9 : 0 },
    ),
  ];
}

/** 被瀏海蓋住、睫毛也不露出來的眼睛（畫面的左、右） */
const COVERED: Partial<Record<BangsId, readonly (1 | -1)[]>> = { oneeye: [1], heavy: [-1, 1] };

/** t＝轉頭（-1 往左看、1 往右看）；遠的那隻眼睛比較窄。front：瀏海上面的那一層 */
export function eyes(look: Look, c: Colors, t: number, size: number, front: boolean): Shape[] {
  return ([-1, 1] as const).map((s) => {
    const far = Math.max(0, s * t);
    const k = 1 - far * 0.2;
    const at = [
      look.lash,
      s > 0 ? look.eyeR : look.eyeL,
      s > 0 ? c.eyeR : c.eyeL,
      look.pupil,
      c,
    ] as const;
    const hidden = !!COVERED[look.bangs]?.includes(s);
    const inner = [
      ...(front ? [] : eye(...at, 'iris')),
      ...(front !== hidden ? eye(...at, 'lash') : []),
    ];
    return group([s > 0 ? group(inner) : mirrored(inner)], {
      x: s * EYE_X * (1 - far * 0.1) + t * 46,
      y: EYE_Y,
      scale: k * size,
      stretch: 1 / k,
    });
  });
}

export function brows(look: Look, c: Colors, t: number): Shape[] {
  if (look.brow === 'none') return [];
  const color = mix(c.line, c.shade, 0.25);
  const d = {
    flat: fill('M-42 -4C-10 -14 24 -14 50 -4C26 -2 -8 2 -40 8Z', color, 5),
    soft: fill('M-40 -4C-16 -24 22 -22 50 2C26 -8 -8 -10 -38 6Z', color, 5),
    angry: fill('M-44 20C-16 0 20 -16 54 -18C28 -4 -4 14 -38 32Z', color, 5),
    worried: fill('M-42 -16C-14 -14 22 0 48 18C20 10 -12 0 -44 -4Z', color, 5),
    raised: fill('M-40 -8C-16 -34 26 -34 50 -6C26 -20 -8 -20 -36 0Z', color, 5),
    short: fill('M-16 -6C-4 -14 12 -14 22 -6C24 4 10 8 -2 8C-14 8 -22 2 -16 -6Z', color, 3),
  }[look.brow];
  return ([-1, 1] as const).map((s) =>
    group([s > 0 ? d : mirrored([d])], { x: s * (EYE_X - 2) + t * 44, y: -46 }),
  );
}

export function mouth(look: Look, c: Colors, t: number): Shape[] {
  const line = mix(c.line, c.mouth, 0.35);
  const dark = mix(c.mouth, '#000000', 0.32);
  const white = '#fffdfb';
  const items = ((): Shape[] => {
    switch (look.mouth) {
      case 'open':
        return [
          fill('M-24 -20C-8 -28 14 -26 24 -16C34 -2 20 32 2 34C-20 34 -34 2 -24 -20Z', c.mouth),
        ];
      case 'smile':
        return [bar('M-34 -6C-16 14 16 14 34 -8', line, 9)];
      case 'laugh':
        return [
          fill('M-50 -20C-18 -10 18 -10 50 -20C48 22 24 44 0 44C-24 44 -48 22 -50 -20Z', dark, 4),
          fill('M-27 28C-14 12 14 12 27 28C18 40 9 43 0 43C-9 43 -18 40 -27 28Z', c.mouth),
        ];
      case 'grin':
        return [
          fill('M-64 -12C-26 6 22 4 66 -22C58 18 32 34 2 34C-26 34 -52 18 -64 -12Z', line, 8),
          fill('M-56 -5C-24 10 20 9 58 -13C50 15 28 27 2 27C-22 27 -44 15 -56 -5Z', white),
          bar('M-48 10L-34 1L-24 20L-8 5L4 26L18 3L30 20L42 -5L50 6', line, 5),
        ];
      case 'smirk':
        return [bar('M-26 2C-6 10 20 6 36 -14', line, 9)];
      case 'flat':
        return [bar('M-20 0H20', line, 9)];
      case 'small':
        return [bar('M-9 -1L9 3', line, 9)];
      case 'frown':
        return [bar('M-26 10C-12 -8 14 -8 28 10', line, 9)];
      case 'wobble':
        return [
          fill(
            'M-58 6C-60 -16 -36 -24 -20 -14C-6 -26 14 -22 24 -8C44 -8 62 6 58 24C52 34 34 32 24 28C4 24 -14 20 -30 20C-44 20 -56 16 -58 6Z',
            c.mouth,
          ),
        ];
      case 'cat':
        return [bar('M-34 -6C-30 12 -6 14 0 -4C6 14 30 12 34 -6', line, 8)];
      case 'fang':
        return [bar('M-34 -8C-16 10 16 10 34 -8', line, 9), fill('M10 2L27 -4L22 22Z', white, 3)];
      case 'tongue':
        return [
          fill('M-2 0C8 2 22 0 30 -6C36 20 28 34 16 34C4 34 -4 20 -2 0Z', c.mouth, 3),
          bar('M-34 -8C-16 8 16 8 34 -8', line, 9),
        ];
      case 'shout':
        return [
          fill(
            'M-30 -34C-10 -44 14 -44 32 -32C52 -4 48 40 30 50C10 58 -12 58 -30 50C-48 38 -50 -4 -30 -34Z',
            dark,
            4,
          ),
          fill('M-30 28C-14 10 16 10 32 28C30 48 12 54 0 54C-14 54 -28 48 -30 28Z', c.mouth),
          fill('M-26 -32C-10 -40 12 -40 28 -30L24 -18C8 -24 -8 -24 -22 -19Z', white),
        ];
      default:
        return [];
    }
  })();
  return items.length ? [group(items, { x: t * 52, y: 134 })] : [];
}

/** 臉上的記號；under：畫在眼睛下面的（腮紅），其他畫在眼睛上面 */
export function marks(look: Look, c: Colors, t: number, under: boolean): Shape[] {
  const x = t * 46;
  const pink = mix(c.skin, c.mouth, 0.55);
  const line = c.line;
  const white = '#fffdfb';
  const draw: Record<MarkId, () => Shape[]> = {
    blush: () =>
      pair([group([circle(0, 0, 32, { fill: pink })], { x: 138, y: 98, stretch: 0.62 })]).map((s) =>
        group([s], { x }),
      ),
    shy: () => [
      group(
        [
          fill(
            'M-150 78C-90 62 90 62 150 78C160 102 128 116 92 110C40 100 -40 100 -92 110C-128 116 -160 102 -150 78Z',
            mix(c.skin, c.mouth, 0.38),
          ),
          bar(
            'M-126 78L-138 104M-104 74L-116 102M104 74L92 102M126 78L114 104',
            mix(pink, c.mouth, 0.5),
            6,
          ),
        ],
        { x },
      ),
    ],
    freckles: () =>
      [-118, -96, -76, 76, 96, 118].map((v, i) =>
        circle(v + x, i % 3 === 1 ? 112 : 100, 5, { fill: mix(c.skin, c.line, 0.4) }),
      ),
    mole: () => [circle(108 + x, 108, 6, { fill: line })],
    tears: () =>
      ([-1, 1] as const).flatMap((s): Shape[] => [
        fill(
          `M${s * 118 + x} 78C${s * 118 + x + 26} 120 ${s * 118 + x + 22} 156 ${s * 118 + x} 156C${s * 118 + x - 22} 156 ${s * 118 + x - 26} 120 ${s * 118 + x} 78Z`,
          '#8fa6d8',
          0,
        ),
        fill(
          `M${s * 118 + x} 100C${s * 118 + x + 15} 126 ${s * 118 + x + 14} 147 ${s * 118 + x} 147C${s * 118 + x - 14} 147 ${s * 118 + x - 15} 126 ${s * 118 + x} 100Z`,
          white,
        ),
      ]),
    sweat: () => [
      fill(
        `M${166 + x * 0.5} -46C${196 + x * 0.5} 0 ${192 + x * 0.5} 34 ${166 + x * 0.5} 34C${140 + x * 0.5} 34 ${136 + x * 0.5} 0 ${166 + x * 0.5} -46Z`,
        '#8fbbe8',
      ),
      fill(
        `M${166 + x * 0.5} -20C${184 + x * 0.5} 6 ${180 + x * 0.5} 25 ${166 + x * 0.5} 25C${152 + x * 0.5} 25 ${148 + x * 0.5} 6 ${166 + x * 0.5} -20Z`,
        white,
      ),
    ],
    scar: () => [
      bar(`M${72 + x} -58L${118 + x} 118`, mix(c.skin, c.mouth, 0.85), 9),
      bar(`M${66 + x} 92L${128 + x} 76M${60 + x} -32L${98 + x} -42`, mix(c.skin, c.mouth, 0.85), 7),
    ],
    stitches: () => [
      bar(`M${-150 + x} 66C${-120 + x} 92 ${-90 + x} 104 ${-56 + x} 108`, line, 7),
      bar(
        `M${-136 + x} 94L${-122 + x} 68M${-110 + x} 110L${-98 + x} 82M${-80 + x} 120L${-72 + x} 92`,
        line,
        7,
      ),
    ],
    plaster: () => [
      group(
        [
          { type: 'rect', x: -40, y: -15, w: 80, h: 30, radius: 15, fill: '#e9b888' },
          { type: 'rect', x: -14, y: -15, w: 28, h: 30, fill: '#f8dcbb' },
          ...[-5, 5].flatMap((a) => [-5, 5].map((b) => circle(a, b, 2.2, { fill: '#c98f5c' }))),
        ],
        { x: -112 + x, y: 106, rotate: -18 },
      ),
    ],
    warpaint: () =>
      pair([
        fill(strand([176, 74], [70, 96], 15, 2), c.accent),
        fill(strand([170, 100], [84, 118], 14, 2), c.accent),
      ]).map((s) => group([s], { x })),
  };
  return look.marks
    .filter((m) => ['blush', 'shy', 'freckles', 'warpaint'].includes(m) === under)
    .flatMap((m) => draw[m]());
}
