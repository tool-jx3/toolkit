/** 二十二張大牌的圖：用共用紋樣和簡單的形狀排出來（自己畫的）。畫面 320 × 430，原點在正中間 */
import type { Shape } from '@/core/vector';
import { type EmblemId, emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  line,
  mix,
  type Pt,
  path,
  polygon,
  rect,
  smooth,
  star,
} from '@/core/vector/kit';
import type { Style } from './model';

export const SW = 320;
export const SH = 430;
export interface Ink {
  /** 紙（天空） */
  sky: string;
  /** 主要的線與形狀 */
  ink: string;
  /** 強調色 */
  gold: string;
  red: string;
  green: string;
  blue: string;
  pale: string;
  ground: string;
}
export function inks(style: Style, accent: string): Ink {
  if (style === 'woodcut')
    return {
      sky: '#efe4c8',
      ink: '#231d16',
      gold: mix(accent, '#231d16', 0.25),
      red: '#a23a26',
      green: '#5d6b3a',
      blue: '#3d5a68',
      pale: '#fbf5e4',
      ground: '#cdbd93',
    };
  if (style === 'gilded')
    return {
      sky: '#141a33',
      ink: accent,
      gold: mix(accent, '#ffffff', 0.35),
      red: mix(accent, '#c2543a', 0.5),
      green: mix(accent, '#4b8a6a', 0.5),
      blue: mix(accent, '#4d78b8', 0.6),
      pale: mix(accent, '#ffffff', 0.72),
      ground: '#0c1022',
    };
  return {
    sky: '#8cc4d8',
    ink: '#2b2840',
    gold: mix(accent, '#ffcf3a', 0.5),
    red: '#d2493c',
    green: '#4e9a57',
    blue: '#2f6fae',
    pale: '#fffaf0',
    ground: '#7fae62',
  };
}
type Tone = keyof Ink;
/** 每張的天色（彩繪風格才看得出差別） */
const SKY: Record<number, string> = {
  2: '#33406f',
  5: '#b99ac4',
  9: '#28345c',
  11: '#d9c3a0',
  13: '#c98f86',
  15: '#3a1f33',
  16: '#2c2b45',
  17: '#23386d',
  18: '#1f2a52',
  21: '#7b6fc0',
};
export const skyOf = (n: number, style: Style, c: Ink): string =>
  style === 'painted' ? (SKY[n] ?? c.sky) : c.sky;

export function scene(n: number, style: Style, c: Ink): Shape[] {
  const flat = style !== 'painted';
  const night = style === 'painted' && [2, 9, 15, 16, 17, 18].includes(n);
  /** 天空上的線要看得到 */
  const onSky = night ? c.pale : c.ink;
  const e = (
    id: EmblemId,
    x: number,
    y: number,
    size: number,
    tone: Tone = 'ink',
    rotate = 0,
    mirror = false,
  ): Shape => ({
    type: 'group',
    x,
    y,
    rotate,
    mirror,
    items: [
      emblem(id, 0, 0, size, {
        fill: c[tone],
        outline:
          flat && !(style === 'woodcut' && tone === 'pale')
            ? c.sky
            : tone === 'ink'
              ? c.pale
              : c.ink,
        outlineWidth: flat ? 4 : 3,
        line:
          flat && !(style === 'woodcut' && tone === 'pale')
            ? c.sky
            : tone === 'ink'
              ? c.pale
              : c.ink,
      }),
    ],
  });
  const ln = (pts: readonly Pt[], w = 3, tone: Tone | null = null, closed = false): Shape =>
    path(polygon(pts, closed), {
      stroke: tone ? c[tone] : onSky,
      width: w,
      cap: 'round',
      join: 'round',
    });
  const rays = (x: number, y: number, r1: number, r2: number, count: number, w = 2): Shape =>
    path(
      Array.from({ length: count }, (_, i) => {
        const a = ((i + 0.5) * Math.PI * 2) / count;
        const far = i % 2 ? r2 : r2 * 0.82;
        const p = (r: number) =>
          `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
        return `M${p(r1)}L${p(far)}`;
      }).join(''),
      {
        stroke: night ? c.gold : flat ? c.gold : mix(c.gold, '#ffffff', 0.4),
        width: w,
        cap: 'round',
      },
    );
  const stars = (count: number, seed: string, bottom = 60): Shape[] => {
    const r = createRandom(seed);
    return Array.from({ length: count }, () => {
      const x = r.range(-148, 148);
      const y = r.range(-205, bottom);
      const s = r.range(3, 7);
      return r.next() < 0.4
        ? path(polygon(star(x, y, s, 4, 0.3)), { fill: c.gold })
        : circle(x, y, s * 0.28, { fill: c.gold });
    });
  };
  const hills = (y: number, tone: Tone = 'ground', seed = `h${n}`): Shape => {
    const r = createRandom(seed);
    const top: Pt[] = Array.from({ length: 6 }, (_, i) => [-180 + i * 72, y + r.range(-20, 20)]);
    return path(`${smooth(top)}L180 240L-180 240Z`, {
      fill: c[tone],
      stroke: c.ink,
      width: flat ? 2.5 : 3,
    });
  };
  const water = (y: number): Shape[] => [
    rect(-170, y, 340, 260 - y, { fill: flat ? c.ground : c.blue }),
    ...Array.from({ length: Math.floor((215 - y) / 17) }, (_, i) => {
      const w = 26;
      const start = -168 - (i % 2) * 13;
      return path(
        `M${start} ${y + 9 + i * 17}${Array.from({ length: 13 }, () => `q${w / 4} -7 ${w / 2} 0t${w / 2} 0`).join('')}`,
        { stroke: flat ? c.ink : c.pale, width: 2, opacity: flat ? 0.75 : 0.6 },
      );
    }),
  ];
  const pillar = (x: number, dark: boolean, top = -150, bottom = 170): Shape[] => {
    const p = { fill: dark ? c.ink : c.pale, stroke: dark && !flat ? c.pale : c.ink, width: 2.5 };
    return [
      rect(x - 19, top, 38, bottom - top, p),
      rect(x - 27, top - 16, 54, 18, p),
      rect(x - 27, bottom - 4, 54, 18, p),
      ...[-7, 7].map((dx) =>
        line(x + dx, top + 10, x + dx, bottom - 12, {
          stroke: dark ? (flat ? c.sky : c.pale) : c.ink,
          width: 1.6,
          opacity: 0.6,
        }),
      ),
    ];
  };
  const infinity = (y: number): Shape =>
    path(
      `M0 ${y}C14 ${y - 22} 42 ${y - 22} 42 ${y}S14 ${y + 22} 0 ${y}S-42 ${y - 22} -42 ${y}S-14 ${y + 22} 0 ${y}Z`,
      {
        stroke: night || flat ? c.gold : c.ink,
        width: 5,
      },
    );
  const cloud = (x: number, y: number, k = 1, flip = false): Shape => ({
    type: 'group',
    x,
    y,
    scale: k,
    mirror: flip,
    items: [
      path(
        'M-60 18C-78 16 -74 -8 -54 -6C-52 -28 -22 -30 -16 -14C-4 -34 30 -28 28 -8C50 -14 62 14 42 18Z',
        {
          fill: flat ? c.sky : c.pale,
          stroke: c.ink,
          width: 3,
        },
      ),
    ],
  });
  const table = (y: number): Shape[] => [
    rect(-120, y, 240, 14, { fill: c.red, stroke: c.ink, width: 2.5 }),
    rect(-104, y + 14, 208, 240 - y, {
      fill: c.pale,
      stroke: c.ink,
      width: 2.5,
      opacity: flat && style === 'gilded' ? 0.28 : 1,
    }),
    line(-52, y + 14, -52, 230, { stroke: c.ink, width: 1.8, opacity: 0.6 }),
    line(52, y + 14, 52, 230, { stroke: c.ink, width: 1.8, opacity: 0.6 }),
  ];
  switch (n) {
    case 0:
      return [
        rays(88, -138, 42, 108, 20),
        e('sun', 88, -138, 78, 'gold'),
        path('M-170 40L-40 62L6 88L-8 128L30 162L10 240H-170Z', {
          fill: c.ground,
          stroke: c.ink,
          width: 3,
        }),
        path('M170 150L120 128L84 176L50 240H170Z', {
          fill: flat ? c.sky : c.green,
          stroke: c.ink,
          width: 3,
        }),
        ln(
          [
            [-146, 52],
            [-104, -52],
          ],
          6,
          'ink',
        ),
        path('M-108 -44C-84 -72 -56 -56 -62 -30C-68 -4 -106 -10 -108 -44Z', {
          fill: c.red,
          stroke: c.ink,
          width: 3,
        }),
        e('feather', -112, -112, 84, 'red', 18),
        e('wolf', -34, 22, 104, 'pale'),
        e('rose', 118, 90, 56, 'pale'),
      ];
    case 1:
      return [
        rays(0, -78, 78, 150, 28),
        infinity(-172),
        e('hand', 0, -68, 158, 'ink'),
        e('star5', 0, -44, 34, 'gold'),
        ...table(68),
        e('chalice', -86, 38, 62, 'gold'),
        e('sword', -30, 34, 72, 'pale', 24),
        e('candle', 34, 34, 70, 'pale'),
        e('annulet', 88, 44, 46, 'gold'),
        e('rose', -128, -170, 48, 'red'),
        e('rose', 128, -170, 48, 'red'),
      ];
    case 2:
      return [
        ...stars(16, 'priestess'),
        ...pillar(-112, true),
        ...pillar(112, false),
        path('M-86 -150C-40 -118 40 -118 86 -150V-86C40 -60 -40 -60 -86 -86Z', {
          fill: flat ? c.ground : c.blue,
          stroke: c.ink,
          width: 3,
        }),
        e('crescentUp', 0, -36, 128, 'gold'),
        e('eye', 0, -58, 62, 'pale'),
        e('book', 0, 84, 138, 'pale'),
        ...water(168),
      ];
    case 3:
      return [
        rays(0, -72, 88, 158, 32),
        hills(66),
        ...[-116, -78, 78, 116].map((x, i) => e('tree', x, 40 + (i % 2) * 10, 88, 'green')),
        circle(0, -72, 76, { fill: flat ? c.sky : c.pale, stroke: c.ink, width: 3 }),
        e('heart', 0, -58, 78, 'red'),
        e('crown', 0, -138, 92, 'gold'),
        ...Array.from({ length: 9 }, (_, i) =>
          e('wheat', -128 + i * 32, 158 + (i % 2) * 12, 92, 'gold', (i - 4) * 4),
        ),
      ];
    case 4:
      return [
        ...[-110, 0, 110].map((x, i) =>
          path(
            `M${x - 96} 110L${x - 18} ${-60 - (i % 2) * 40}L${x + 8} ${-26 - (i % 2) * 40}L${x + 96} 110Z`,
            { fill: flat ? c.ground : '#c98a55', stroke: c.ink, width: 3 },
          ),
        ),
        rect(-74, -96, 148, 262, { fill: c.red, stroke: c.ink, width: 3 }),
        rect(-92, 60, 184, 116, { fill: c.pale, stroke: c.ink, width: 3 }),
        e('lion', 0, 116, 96, 'gold'),
        e('eagle', 0, -30, 130, 'ink'),
        e('crown', 0, -132, 96, 'gold'),
        e('sword', -120, 86, 128, 'pale'),
        e('annulet', 120, 96, 58, 'gold'),
        hills(192),
      ];
    case 5:
      return [
        ...pillar(-120, false),
        ...pillar(120, false),
        path('M-150 -166C-90 -214 90 -214 150 -166', { stroke: c.ink, width: 6 }),
        rays(0, -92, 58, 100, 24),
        e('crossPattee', 0, -92, 98, 'gold'),
        e('key', -26, 44, 158, 'gold', 42),
        e('key', 26, 44, 158, 'pale', -42, true),
        e('candle', -72, 144, 72, 'red'),
        e('candle', 72, 144, 72, 'red'),
        e('book', 0, 156, 78, 'pale'),
      ];
    case 6:
      return [
        rays(0, -146, 48, 126, 26),
        e('sun', 0, -146, 92, 'gold'),
        hills(100),
        e('tree', -112, 40, 128, 'green'),
        e('tree', 112, 40, 128, 'green'),
        e('snake', 112, 50, 74, 'red'),
        e('hand', -44, 84, 122, 'pale', 14),
        e('hand', 44, 84, 122, 'pale', -14, true),
        e('heart', 0, -22, 88, 'red'),
      ];
    case 7:
      return [
        ...stars(12, 'chariot', -90),
        path('M-104 -96C-60 -156 60 -156 104 -96L92 -66C40 -96 -40 -96 -92 -66Z', {
          fill: c.blue,
          stroke: c.ink,
          width: 3,
        }),
        ln(
          [
            [-88, -70],
            [-76, 40],
          ],
          5,
          'ink',
        ),
        ln(
          [
            [88, -70],
            [76, 40],
          ],
          5,
          'ink',
        ),
        e('crown', 0, -20, 86, 'gold'),
        path('M-92 30H92L70 118H-70Z', { fill: c.red, stroke: c.ink, width: 3 }),
        e('star8', 0, 72, 66, 'gold'),
        e('gear', -100, 122, 92, 'pale'),
        e('gear', 100, 122, 92, 'pale'),
        hills(178),
        e('lion', -56, 168, 88, 'ink'),
        e('lion', 56, 168, 88, 'pale', 0, true),
      ];
    case 8:
      return [
        infinity(-158),
        rays(0, -10, 108, 160, 36),
        hills(110),
        e('lion', 0, 8, 214, 'gold'),
        ...[-116, -58, 0, 58, 116].map((x, i) => e('rose', x, 158 + (i % 2) * 18, 56, 'red')),
      ];
    case 9:
      return [
        ...stars(24, 'hermit', 0),
        path('M-170 240L-80 40L-46 84L-2 -14L60 96L96 56L170 240Z', {
          fill: c.ground,
          stroke: c.ink,
          width: 3,
        }),
        path('M-20 22L-2 -14L22 26L8 18L-4 30Z', { fill: c.pale }),
        rays(0, -96, 50, 96, 24),
        path('M0 -152L34 -128V-66H-34V-128Z', { fill: c.ink, stroke: onSky, width: 3 }),
        rect(-24, -122, 48, 48, { fill: c.pale }),
        e('star6', 0, -98, 46, 'gold'),
        circle(0, -160, 9, { stroke: onSky, width: 4 }),
        ln(
          [
            [96, -170],
            [76, 200],
          ],
          7,
        ),
      ];
    case 10:
      return [
        rays(0, 0, 112, 142, 48),
        circle(0, 0, 108, { fill: c.pale, stroke: c.ink, width: 4 }),
        circle(0, 0, 70, { fill: flat ? c.ground : c.gold, stroke: c.ink, width: 4 }),
        ...Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return line(Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * 106, Math.sin(a) * 106, {
            stroke: c.ink,
            width: 4,
          });
        }),
        circle(0, 0, 22, { fill: c.red, stroke: c.ink, width: 4 }),
        ...(
          ['sun', 'crescent', 'flame', 'drop', 'crown', 'skull', 'heart', 'hourglass'] as const
        ).map((id, i) => {
          const a = ((i + 0.5) * Math.PI) / 4 - Math.PI / 2;
          return e(id, Math.cos(a) * 88, Math.sin(a) * 88, 32, i % 2 ? 'red' : 'ink');
        }),
        e('eagle', -112, -166, 74, 'gold'),
        e('lion', 112, -166, 74, 'gold'),
        e('snake', -112, 168, 74, 'green'),
        e('wolf', 112, 168, 74, 'ink'),
      ];
    case 11:
      return [
        ...pillar(-126, false, -150, 180),
        ...pillar(126, false, -150, 180),
        path('M-98 -166H98V-120C40 -104 -40 -104 -98 -120Z', {
          fill: c.red,
          stroke: c.ink,
          width: 3,
        }),
        e('crown', 0, -146, 70, 'gold'),
        e('sword', 0, 40, 250, 'ink', 180),
        e('scales', 0, 6, 190, 'gold'),
        rect(-170, 188, 340, 40, { fill: c.ground, stroke: c.ink, width: 3 }),
      ];
    case 12:
      return [
        e('tree', -118, 100, 150, 'green'),
        e('tree', 118, 100, 150, 'green'),
        hills(158),
        ln(
          [
            [-92, 176],
            [-92, -156],
            [92, -156],
            [92, 176],
          ],
          13,
          'ink',
        ),
        ln(
          [
            [0, -154],
            [0, -104],
          ],
          4,
          'gold',
        ),
        /* 倒吊的人 */
        ln(
          [
            [0, -106],
            [0, -14],
          ],
          14,
          'red',
        ),
        ln(
          [
            [0, -16],
            [34, -52],
            [-2, -62],
          ],
          12,
          'red',
        ),
        path('M-22 -18H22L28 54H-28Z', { fill: c.blue, stroke: c.ink, width: 3 }),
        ln(
          [
            [-24, 48],
            [-46, 18],
            [-18, 4],
          ],
          10,
          'blue',
        ),
        ln(
          [
            [24, 48],
            [46, 18],
            [18, 4],
          ],
          10,
          'blue',
        ),
        rays(0, 84, 36, 66, 20),
        circle(0, 84, 25, { fill: c.pale, stroke: c.ink, width: 3 }),
        path('M-8 88H-7M8 88H9M-7 74Q0 68 7 74', { stroke: c.ink, width: 4, cap: 'round' }),
        path('M-24 92C-20 118 20 118 24 92C10 102 -10 102 -24 92Z', {
          fill: c.gold,
          stroke: c.ink,
          width: 2,
        }),
      ];
    case 13:
      return [
        rays(0, 40, 40, 170, 30),
        circle(0, 40, 38, { fill: c.gold, stroke: c.ink, width: 3 }),
        ...water(92),
        hills(124),
        e('tower', -128, 66, 78, 'pale'),
        e('tower', 128, 66, 78, 'pale'),
        ln(
          [
            [92, -170],
            [-66, 172],
          ],
          9,
          'ink',
        ),
        path('M88 -164C20 -196 -72 -178 -112 -96C-60 -140 10 -146 78 -136Z', {
          fill: c.pale,
          stroke: c.ink,
          width: 3.5,
        }),
        e('skull', 0, -34, 142, 'pale'),
        e('rose', -96, 160, 64, 'pale'),
        e('rose', 96, 164, 64, 'red'),
      ];
    case 14:
      return [
        rays(0, -138, 40, 92, 22),
        e('sun', 0, -138, 66, 'gold'),
        e('feather', -92, -50, 158, 'pale', -26),
        e('feather', 92, -50, 158, 'pale', 26, true),
        path('M-38 -28C16 -22 -14 44 42 58', { stroke: c.blue, width: 15, cap: 'round' }),
        path('M-38 -28C16 -22 -14 44 42 58', { stroke: c.pale, width: 4, cap: 'round' }),
        e('chalice', -52, -34, 98, 'gold', 34),
        e('chalice', 50, 86, 98, 'gold'),
        ...water(140),
        hills(196, 'green'),
      ];
    case 15:
      return [
        path(polygon(star(0, -120, 78, 5, 0.42, 90)), {
          fill: flat ? c.ground : c.red,
          stroke: onSky,
          width: 3,
        }),
        ...[-128, -86, 86, 128].map((x, i) =>
          e('flame', x, 92 + (i % 3 ? 12 : 0), 124, i % 3 ? 'gold' : 'red'),
        ),
        e('stag', 0, -52, 196, 'ink'),
        rect(-70, 108, 140, 62, { fill: c.pale, stroke: c.ink, width: 3 }),
        circle(0, 138, 15, { stroke: c.ink, width: 6 }),
        ...[-1, 1].flatMap((s) =>
          Array.from({ length: 5 }, (_, i) =>
            circle(s * (24 + i * 22), 142 + Math.sin(i * 0.9) * 16, 9, {
              stroke: c.gold,
              width: 4.5,
            }),
          ),
        ),
        hills(204, 'ink'),
      ];
    case 16:
      return [
        cloud(-96, -160, 1.1),
        cloud(108, -128, 1, true),
        e('tower', 0, 50, 250, 'pale'),
        e('flame', -38, -72, 78, 'red', -18),
        e('flame', 40, -76, 88, 'gold', 16),
        e('flame', 0, -92, 96, 'red'),
        e('lightning', 84, -84, 158, 'gold', 24),
        e('crown', -92, -40, 66, 'gold', -38),
        ...Array.from({ length: 12 }, (_, i) => {
          const r = createRandom(`t${i}`);
          return e(
            'drop',
            (i % 2 ? 1 : -1) * r.range(84, 144),
            r.range(-20, 130),
            20,
            i % 3 ? 'gold' : 'red',
            180,
          );
        }),
        path('M-170 240L-118 158L-60 176L0 160L62 178L122 150L170 240Z', {
          fill: c.ground,
          stroke: onSky,
          width: 3,
        }),
      ];
    case 17:
      return [
        rays(0, -84, 62, 126, 16, 3),
        e('star8', 0, -84, 138, 'gold'),
        ...(
          [
            [-112, -158],
            [112, -158],
            [-126, -76],
            [126, -76],
            [-104, 0],
            [104, 0],
            [0, 22],
          ] as const
        ).map(([x, y]) => e('star8', x, y, 38, 'pale')),
        hills(84, 'green'),
        ...water(128),
        e('chalice', -88, 78, 84, 'gold', 52),
        path('M-52 92C-34 104 -36 122 -34 142', { stroke: c.pale, width: 7, cap: 'round' }),
        e('chalice', 88, 78, 84, 'gold', -52),
        path('M52 92C34 104 36 122 34 142', { stroke: c.pale, width: 7, cap: 'round' }),
      ];
    case 18:
      return [
        rays(0, -112, 66, 116, 32),
        circle(0, -112, 60, { fill: c.gold, stroke: c.ink, width: 3 }),
        path(
          'M14 -168C-34 -150 -34 -74 14 -56C-4 -76 -10 -96 -20 -104L-8 -112C-14 -132 0 -152 14 -168Z',
          { fill: c.pale, stroke: c.ink, width: 2 },
        ),
        ...[-46, 0, 46].map((x, i) => e('drop', x, -16 + (i % 2) * 22, 22, 'gold')),
        e('tower', -120, 28, 118, 'ink'),
        e('tower', 120, 28, 118, 'ink'),
        hills(86),
        path('M-18 84C-8 110 30 116 6 150L40 150C52 118 14 108 14 84Z', {
          fill: c.gold,
          opacity: 0.8,
        }),
        e('wolf', -66, 84, 100, 'ink'),
        e('wolf', 72, 84, 100, 'pale', 0, true),
        ...water(148),
        e('spider', 0, 182, 54, 'red'),
      ];
    case 19:
      return [
        rays(0, -70, 88, 190, 40, 4),
        e('sun', 0, -70, 196, 'gold'),
        rect(-170, 86, 340, 140, { fill: flat ? c.ground : '#d98a5b', stroke: c.ink, width: 3 }),
        ...Array.from({ length: 4 }, (_, i) =>
          line(-170, 86 + i * 32, 170, 86 + i * 32, { stroke: c.ink, width: 2, opacity: 0.6 }),
        ),
        ...Array.from({ length: 14 }, (_, i) => {
          const row = Math.floor(i / 4);
          const x = -150 + (i % 4) * 90 + (row % 2) * 45;
          return line(x, 86 + row * 32, x, 118 + row * 32, {
            stroke: c.ink,
            width: 2,
            opacity: 0.6,
          });
        }),
        ...[-120, -40, 40, 120].flatMap((x) => [
          ln(
            [
              [x, 88],
              [x, 48],
            ],
            5,
            'green',
          ),
          path(polygon(star(x, 40, 27, 12, 0.6)), { fill: c.gold, stroke: c.ink, width: 2.5 }),
          circle(x, 40, 11, { fill: c.red, stroke: c.ink, width: 2 }),
        ]),
      ];
    case 20:
      return [
        rays(0, -138, 70, 170, 34),
        cloud(-84, -130, 1.3),
        cloud(84, -130, 1.3, true),
        path('M-20 -168H20L64 -46C24 -30 -24 -30 -64 -46Z', {
          fill: c.gold,
          stroke: c.ink,
          width: 3.5,
        }),
        path('M-66 -46C-24 -26 24 -26 66 -46C40 -62 -40 -62 -66 -46Z', { fill: c.ink }),
        rect(18, -140, 74, 66, { fill: c.pale, stroke: c.ink, width: 3 }),
        rect(48, -140, 14, 66, { fill: c.red }),
        rect(18, -114, 74, 14, { fill: c.red }),
        ...water(66),
        ...[-98, 0, 98].flatMap((x, i) => [
          rect(x - 40, 128 + (i % 2) * 16, 80, 96, {
            fill: c.ink,
            stroke: onSky === c.ink && !flat ? c.pale : c.ink,
            width: 3,
          }),
          e('hand', x, 96 + (i % 2) * 16, 104, 'pale'),
        ]),
      ];
    default:
      return [
        ...stars(20, 'world', 200),
        ...Array.from({ length: 36 }, (_, i) => {
          const a = (i * Math.PI * 2) / 36;
          return {
            type: 'group' as const,
            x: Math.cos(a) * 98,
            y: Math.sin(a) * 138,
            rotate: (a * 180) / Math.PI + 90 + (i % 2 ? 34 : -34),
            items: [
              path('M0 0C14 -8 14 -26 0 -40C-14 -26 -14 -8 0 0Z', {
                fill: c.green,
                stroke: c.ink,
                width: 2,
              }),
            ],
          };
        }),
        path(
          polygon([
            [-26, -154],
            [0, -138],
            [26, -154],
            [26, -122],
            [0, -138],
            [-26, -122],
          ]),
          { fill: c.red, stroke: c.ink, width: 2.5, join: 'round' },
        ),
        path(
          polygon([
            [-26, 122],
            [0, 138],
            [26, 122],
            [26, 154],
            [0, 138],
            [-26, 154],
          ]),
          { fill: c.red, stroke: c.ink, width: 2.5, join: 'round' },
        ),
        circle(0, 0, 62, { fill: flat ? c.ground : c.blue, stroke: c.ink, width: 4 }),
        path(
          'M-46 -30C-26 -52 6 -46 0 -26C-6 -8 -34 -14 -30 6C-28 22 -52 14 -58 2ZM14 6C34 -6 54 2 46 24C38 42 16 50 14 32C12 20 4 14 14 6Z',
          { fill: flat ? c.gold : c.green, stroke: c.ink, width: 2 },
        ),
        path('M-62 0H62M-54 -30H54M-54 30H54', { stroke: c.pale, width: 1.5, opacity: 0.6 }),
        e('eagle', -112, -166, 74, 'gold'),
        e('lion', 112, -166, 74, 'gold'),
        e('snake', -112, 168, 74, 'gold'),
        e('raven', 112, 168, 74, 'gold'),
      ];
  }
}
