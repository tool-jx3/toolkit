/** 款式表：上衣、連身、下身、外套、襪子、鞋子（規格 3.3）。中文、英文（給提示詞）、預設顏色、打版。 */
import type { Shape } from '@/core/vector';
import { circle, path, rect } from '@/core/vector/kit';
import {
  at,
  bodyAt,
  cloth,
  dark,
  fabric,
  fillOnly,
  fold,
  half,
  INK,
  light,
  oval,
  type PatternId,
  type Pen,
  pair,
  type Side,
  seam,
  slope,
  Y,
} from './body';
import {
  button,
  type CoatSpec,
  closing,
  drawCoat,
  drawPants,
  drawShoe,
  drawSkirt,
  drawTop,
  fur,
  type PantsSpec,
  type ShoeSpec,
  type SkirtSpec,
  sock,
  type TopSpec,
} from './sew';

import { creases, cuff, sideLaces, strapOver } from './side/feet';

export const SLOTS = ['top', 'dress', 'bottom', 'outer', 'legwear', 'shoes'] as const;
export type Slot = (typeof SLOTS)[number];
/** 疊在一起時的位置 */
export interface Drawn {
  /** 身體後面（斗篷） */
  back?: Shape[];
  arms?: Shape[];
  items: Shape[];
}
export interface Garment {
  id: string;
  slot: Slot;
  zh: string;
  en: string;
  c: string;
  c2: string;
  /** 高跟：側面的腳跟要抬起來 */
  heel?: boolean;
  /** 上衣塞進下身裡 */
  tuck?: boolean;
  /** 一開始的花紋 */
  pattern?: PatternId;
  draw: (k: Pen) => Drawn;
}
const NAVY = '#2f3b5c';
const WHITE = '#f6f4ef';
const BLACK = '#2c2a31';
const GRAY = '#8e939c';
const BROWN = '#7a5238';
const RED = '#b23a3f';
const GOLD = '#d3a84a';
const STEEL = '#aeb6c2';

/* ---------- 上衣 ---------- */
const top = (id: string, zh: string, en: string, c: string, c2: string, t: TopSpec): Garment => ({
  id,
  slot: 'top',
  zh,
  en,
  c,
  c2,
  tuck: t.tuck,
  draw: (k) => drawTop(k, t),
});
const long = { to: 0.985, ease: 5, end: 5 } as const;
/** 皮甲、胸甲的分塊 */
const plates = (k: Pen): Shape[] => {
  const w = k.f.chest;
  if (k.rear) return [fold(`M0 190V400M${-w * 0.8} 260Q0 275 ${w * 0.8} 260`, k.c, 0.6)];
  return [
    fold(
      `M0 214V400M${-w * 0.86} 276Q${-w * 0.4} 306 0 284Q${w * 0.4} 306 ${w * 0.86} 276`,
      k.c,
      0.8,
      2.6,
    ),
    fold(`M${-w * 0.8} 326Q0 346 ${w * 0.8} 326M${-w * 0.82} 362Q0 382 ${w * 0.82} 362`, k.c, 0.6),
    path(`M${-w * 0.6} 226Q${-w * 0.7} 246 ${-w * 0.62} 268`, {
      stroke: '#ffffff',
      width: 5,
      opacity: 0.5,
      cap: 'round',
    }),
  ];
};
const rivets = (k: Pen, pts: readonly (readonly [number, number])[]): Shape[] =>
  pts.flatMap(([x, y]) => [button(x, y, k.c2, 3), button(-x, y, k.c2, 3)]);
const TOPS: Garment[] = [
  top('shirt', '襯衫', 'button-up shirt', WHITE, '#d9d5cb', {
    neck: 'shirt',
    sleeve: { ...long, end: 6, cuff: 'button' },
    hem: 372,
    tuck: true,
    close: 'button',
  }),
  top('rolled-shirt', '捲袖襯衫', 'button-up shirt with rolled-up sleeves', '#bcd6ec', WHITE, {
    neck: 'shirt',
    sleeve: { to: 0.6, ease: 7, cuff: 'roll' },
    hem: 372,
    tuck: true,
    close: 'button',
  }),
  top('short-shirt', '短袖襯衫', 'short-sleeved button-up shirt', WHITE, '#d9d5cb', {
    neck: 'camp',
    sleeve: { to: 0.33, ease: 9, end: 13 },
    hem: 446,
    ease: 9,
    fit: 0.2,
    close: 'button',
    hemline: 'curve',
  }),
  top('band-shirt', '立領襯衫', 'band-collar shirt', WHITE, '#cfc8b8', {
    neck: 'mock',
    sleeve: { ...long, end: 6, cuff: 'button' },
    hem: 372,
    tuck: true,
    close: 'button',
  }),
  top('wing-shirt', '翼領襯衫', 'wing-collar dress shirt', '#ffffff', BLACK, {
    neck: 'wing',
    sleeve: { ...long, cuff: 'button' },
    hem: 372,
    tuck: true,
    close: 'button',
    extra: (k) => (k.rear ? [] : pair([fold('M12 214V360M19 216V360M26 220V360', k.c, 0.4, 1.5)])),
  }),
  top(
    'puffy-shirt',
    '寬袖海盜襯衫',
    'loose poet shirt with billowing sleeves',
    '#f3ecdd',
    '#e6dcc6',
    {
      neck: 'deepv',
      sleeve: { to: 0.98, ease: 17, end: 6, kind: 'bishop', cuff: 'band' },
      hem: 376,
      tuck: true,
      ease: 8,
      close: undefined,
      extra: (k) =>
        k.rear ? [] : [seam('M-14 208L12 226M14 208L-12 226M-9 228L8 242', '#8a7a5e', 2.4)],
    },
  ),
  top('blouse', '荷葉領襯衫', 'blouse with a ruffled collar', WHITE, '#ffffff', {
    neck: 'jabot',
    sleeve: { to: 0.98, ease: 9, end: 6, kind: 'bishop', cuff: 'lace' },
    hem: 372,
    tuck: true,
  }),
  top('bow-blouse', '蝴蝶結襯衫', 'pussy-bow blouse', '#f2e4dc', '#d9a7a0', {
    neck: 'bow',
    sleeve: { to: 0.98, ease: 10, end: 5, kind: 'bishop', cuff: 'band' },
    hem: 372,
    tuck: true,
    close: 'button',
  }),
  top('round-blouse', '圓領襯衫', 'Peter Pan collar blouse', '#ffffff', '#ffffff', {
    neck: 'round',
    sleeve: { to: 0.31, ease: 15, kind: 'puff' },
    hem: 372,
    tuck: true,
    close: 'button',
  }),
  top('off-blouse', '露肩上衣', 'off-shoulder ruffled top', '#ffffff', '#ffffff', {
    neck: 'off',
    sleeve: { to: 0 },
    hem: 374,
    tuck: true,
    ease: 4,
  }),
  top('tee', 'T 恤', 't-shirt', '#ffffff', GRAY, {
    neck: 'crew',
    sleeve: { to: 0.36, ease: 9, end: 12 },
    hem: 440,
    ease: 8,
    fit: 0.25,
  }),
  top('print-tee', '印花 T 恤', 'graphic t-shirt', BLACK, '#e3574f', {
    neck: 'crew',
    sleeve: { to: 0.38, ease: 11, end: 15 },
    hem: 448,
    ease: 12,
    fit: 0.1,
    extra: (k) =>
      k.rear
        ? []
        : [
            fillOnly('M-24 262L0 246L24 262L18 300L-18 300Z', k.c2),
            fillOnly('M-30 310H30V316H-30ZM-22 321H22V326H-22Z', light(k.c2, 0.4)),
          ],
  }),
  top('long-tee', '長袖 T 恤', 'long-sleeved t-shirt', '#b9c4cf', GRAY, {
    neck: 'crew',
    sleeve: { ...long },
    hem: 440,
    ease: 6,
    fit: 0.4,
  }),
  top('henley', '亨利衫', 'henley shirt', '#d8cbb3', BROWN, {
    neck: 'crew',
    sleeve: { ...long },
    hem: 442,
    ease: 6,
    fit: 0.4,
    close: 'henley',
  }),
  top('polo', 'Polo 衫', 'polo shirt', '#4e7a68', WHITE, {
    neck: 'polo',
    sleeve: { to: 0.36, ease: 6, end: 7, cuff: 'band' },
    hem: 438,
    ease: 6,
    fit: 0.4,
    close: 'henley',
  }),
  top('tank', '背心', 'tank top', '#ffffff', GRAY, {
    neck: 'scoop',
    sleeve: { to: 0 },
    hem: 436,
    ease: 2,
  }),
  top('camisole', '細肩帶上衣', 'camisole', '#e8d9cf', '#ffffff', {
    neck: 'strap',
    sleeve: { to: 0 },
    hem: 380,
    ease: 2,
    tuck: true,
  }),
  top('crop', '短版上衣', 'cropped top', BLACK, GRAY, {
    neck: 'square',
    sleeve: { to: 0.3, ease: 4 },
    hem: 334,
    ease: 2,
  }),
  top('turtleneck', '高領毛衣', 'turtleneck sweater', '#4a4650', '#4a4650', {
    neck: 'turtle',
    sleeve: { ...long, ease: 6, cuff: 'rib' },
    hem: 430,
    ease: 6,
    fit: 0.6,
    hemline: 'rib',
  }),
  top('thin-turtle', '高領薄針織', 'fitted turtleneck', BLACK, BLACK, {
    neck: 'turtle',
    sleeve: { ...long, ease: 2, end: 2 },
    hem: 376,
    ease: 1,
    tuck: true,
  }),
  top('sweater', '圓領毛衣', 'crew-neck sweater', '#c8785a', '#b3664a', {
    neck: 'crew',
    sleeve: { ...long, ease: 9, end: 8, cuff: 'rib' },
    hem: 432,
    ease: 10,
    fit: 0.3,
    hemline: 'rib',
  }),
  top('cable', '麻花針織毛衣', 'cable-knit sweater', '#efe7d6', '#e3d8c1', {
    neck: 'mock',
    sleeve: { ...long, ease: 10, end: 9, cuff: 'rib' },
    hem: 434,
    ease: 11,
    fit: 0.2,
    hemline: 'rib',
    extra: (k) => {
      let d = '';
      for (const x of [-30, 0, 30])
        for (let y = 204; y < 408; y += 22)
          d += `M${x - 6} ${y}q14 6 12 11q-14 5 -12 11M${x + 6} ${y}q-14 6 -12 11q14 5 12 11`;
      return [fold(d, k.c, 0.42, 1.8)];
    },
  }),
  top('sweatshirt', '大學 T', 'sweatshirt', '#7e93ab', '#6b8099', {
    neck: 'crew',
    sleeve: { ...long, ease: 11, end: 9, cuff: 'rib' },
    hem: 436,
    ease: 13,
    fit: 0.1,
    hemline: 'rib',
  }),
  top('hoodie', '帽 T', 'hoodie', '#6a6f7a', '#e8e6e1', {
    neck: 'hood',
    sleeve: { ...long, ease: 12, end: 9, cuff: 'rib', contrast: false },
    hem: 442,
    ease: 14,
    fit: 0.1,
    extra: (k) => [
      ...(k.rear
        ? []
        : [
            cloth('M-34 356H34L46 414H-46Z', k.c),
            fold('M-34 360L-45 410M34 360L45 410', k.c, 0.8),
          ]),
    ],
  }),
  top('vest-shirt', '西裝背心與襯衫', 'waistcoat over a dress shirt', '#5a5148', WHITE, {
    neck: 'shirt',
    collar: 'sub',
    sleeve: { ...long, end: 6, cuff: 'button', contrast: true },
    hem: 408,
    ease: 7,
    extra: (k) =>
      k.rear
        ? [cloth('M-24 338H24V350H-24Z', dark(k.c, 0.1))]
        : [
            cloth(
              `M${-k.f.neck - 6} 178L0 268L${k.f.neck + 6} 178Q0 196 ${-k.f.neck - 6} 178Z`,
              k.c2,
            ),
            ...closing(k, 'button', 268, 402),
            ...pair([fold('M22 356L48 351', k.c, 0.8)]),
          ],
  }),
  top('knit-vest', '針織背心與襯衫', 'knit sweater vest over a shirt', '#8a9a6b', WHITE, {
    neck: 'shirt',
    collar: 'sub',
    sleeve: { ...long, end: 6, cuff: 'button', contrast: true },
    hem: 420,
    ease: 8,
    fit: 0.5,
    hemline: 'rib',
    extra: (k) =>
      k.rear
        ? []
        : [
            cloth(
              `M${-k.f.neck - 6} 178L0 246L${k.f.neck + 6} 178Q0 196 ${-k.f.neck - 6} 178Z`,
              k.c2,
            ),
          ],
  }),
  top('sailor-top', '水手服上衣', 'sailor uniform top', '#ffffff', NAVY, {
    neck: 'sailor',
    sleeve: { to: 0.36, ease: 9, end: 9, cuff: 'band' },
    hem: 392,
    ease: 8,
    fit: 0.4,
  }),
  top('sailor-long', '長袖水手服上衣', 'long-sleeved sailor uniform top', NAVY, '#3b4a72', {
    neck: 'sailor',
    sleeve: { ...long, ease: 8, end: 7, cuff: 'band' },
    hem: 392,
    ease: 8,
    fit: 0.4,
  }),
  top('gakuran', '立領學生服', 'gakuran school uniform jacket', '#26293a', GOLD, {
    neck: 'mandarin',
    sleeve: { ...long, ease: 8, end: 9 },
    hem: 446,
    ease: 9,
    fit: 0.4,
    close: 'button',
  }),
  top('sport-jersey', '運動服上衣', 'track jacket', '#3f6fb0', '#ffffff', {
    neck: 'mock',
    sleeve: { ...long, ease: 10, end: 6, cuff: 'rib' },
    hem: 434,
    ease: 11,
    fit: 0.2,
    hemline: 'rib',
    close: 'zip',
  }),
  top('mandarin-top', '盤扣上衣', 'mandarin-collar top with frog buttons', '#e9e2d0', '#9c3a34', {
    neck: 'mandarin',
    sleeve: { to: 0.8, ease: 8, end: 18, kind: 'bell' },
    hem: 420,
    ease: 6,
    close: 'slant',
  }),
  top(
    'changshan-top',
    '對襟唐裝上衣',
    'tangzhuang jacket with frog closures',
    '#2b3a5c',
    '#d8c48c',
    {
      neck: 'mandarin',
      sleeve: { ...long, ease: 10, end: 12, cuff: 'band' },
      hem: 440,
      ease: 10,
      fit: 0.2,
      close: 'frog',
    },
  ),
  top('kimono-top', '和服上衣', 'kimono top', '#f2efe8', '#f2efe8', {
    neck: 'cross',
    sleeve: { to: 1, ease: 6, end: 12, kind: 'kimono' },
    hem: 380,
    tuck: true,
    ease: 7,
  }),
  top('hanfu-top', '交領襦衫', 'cross-collar hanfu top with wide sleeves', '#dfe9e2', '#7fa08c', {
    neck: 'cross',
    sleeve: { to: 1, ease: 7, end: 26, kind: 'kimono' },
    hem: 380,
    tuck: true,
    ease: 6,
  }),
  top('tunic', '束腰長衫', 'belted medieval tunic', '#6f8a5e', '#d8c79a', {
    neck: 'v',
    sleeve: { ...long, ease: 7, end: 6, cuff: 'band' },
    hem: 520,
    ease: 7,
    flare: 16,
    extra: (k, s) => {
      const w = bodyAt(k.f, 354, s) + 1;
      return [
        cloth(`M${-w} 346Q0 355 ${w} 346V362Q0 371 ${-w} 362Z`, BROWN),
        ...(k.rear ? [] : [rect(-10, 347, 20, 20, { stroke: GOLD, width: 4, radius: 2 })]),
        seam(`M${-bodyAt(k.f, 510, s)} 512Q0 528 ${bodyAt(k.f, 510, s)} 512`, k.c2, 5),
      ];
    },
  }),
  top('corset-top', '馬甲與襯衫', 'corset over a loose blouse', '#5b3440', '#f3ecdf', {
    neck: 'scoop',
    sleeve: { to: 0.98, ease: 14, end: 5, kind: 'bishop', cuff: 'band', contrast: true },
    hem: 376,
    tuck: true,
    ease: 4,
    extra: (k, s) => {
      const w = bodyAt(k.f, 250, s);
      const pts = `M${-w - 1} 246Q0 ${k.rear ? 246 : 278} ${w + 1} 246`;
      return [
        cloth(
          `M${-k.f.neck - 20} ${slope(k.f, k.f.neck + 20)}${k.rear ? `L${k.f.neck + 20} ${slope(k.f, k.f.neck + 20)}` : `C${-k.f.neck - 18} 228 ${k.f.neck + 18} 228 ${k.f.neck + 20} ${slope(k.f, k.f.neck + 20)}`}L${k.f.shoulder - 8} 196Q${w - 8} 226 ${w + 1} 246Q0 ${k.rear ? 246 : 278} ${-w - 1} 246Q${-w + 8} 226 ${-k.f.shoulder + 8} 196Z`,
          k.c2,
        ),
        fold(pts, k.c, 0.6),
        ...pair([
          fold(
            `M${w * 0.42} 258L${half(k.f, 360) * 0.4} 372M${w * 0.76} 252L${half(k.f, 360) * 0.76} 370`,
            k.c,
            0.6,
          ),
        ]),
        ...(k.rear
          ? closing({ ...k, rear: false }, 'lace', 256, 370)
          : closing(k, 'lace', 268, 370)),
      ];
    },
  }),
  top('leather-armor', '皮甲', 'studded leather armor', '#8a5a3a', GOLD, {
    neck: 'v',
    sleeve: { ...long, ease: 6, end: 5, contrast: true, cuff: 'band' },
    hem: 470,
    ease: 8,
    flare: 10,
    extra: (k) => [
      ...plates(k),
      ...rivets(k, [
        [k.f.chest * 0.5, 300],
        [k.f.chest * 0.7, 340],
        [k.f.chest * 0.3, 344],
      ]),
    ],
  }),
  top('plate', '板甲', 'polished steel plate armor', STEEL, '#7d8795', {
    neck: 'mock',
    sleeve: { ...long, ease: 8, end: 9, contrast: true, cuff: 'band' },
    hem: 420,
    ease: 9,
    extra: (k) => {
      const s = k.f.shoulder;
      return [
        ...plates(k),
        cloth(
          `M${-half(k.f, 380) - 9} 380Q0 398 ${half(k.f, 380) + 9} 380L${k.f.hip + 13} 440L${k.f.hip * 0.4} 470L0 448L${-k.f.hip * 0.4} 470L${-k.f.hip - 13} 440Z`,
          k.c,
        ),
        fold(`M${-k.f.hip * 0.4} 390V466M${k.f.hip * 0.4} 390V466`, k.c, 0.7),
        ...pair([
          cloth(
            `M${s - 40} 188C${s - 14} 168 ${s + 26} 182 ${s + 25} 232C${s + 12} 246 ${s - 14} 246 ${s - 24} 232Z`,
            light(k.c, 0.12),
          ),
          fold(`M${s - 26} 214Q${s} 206 ${s + 24} 218`, k.c, 0.7),
          cloth(oval(s + 17, 356, 17, 14), light(k.c, 0.12)),
        ]),
      ];
    },
  }),
  top('chainmail', '鎖子甲與罩袍', 'heraldic tabard over chainmail', '#8d3440', '#9aa3ae', {
    neck: 'crew',
    sleeve: { ...long, ease: 6, end: 6, contrast: true },
    hem: 560,
    ease: 8,
    flare: 20,
    extra: (k) => [
      ...(k.rear
        ? []
        : [fillOnly('M0 238L18 266L0 294L-18 266ZM0 300L10 316L0 332L-10 316Z', GOLD)]),
      cloth(
        `M${-half(k.f, 354) - 9} 348Q0 358 ${half(k.f, 354) + 9} 348V364Q0 374 ${-half(k.f, 354) - 9} 364Z`,
        '#4a3527',
      ),
    ],
  }),
  top('tactical', '戰術背心', 'tactical vest over a combat shirt', '#565b45', '#3e4338', {
    neck: 'mock',
    collar: 'sub',
    sleeve: { ...long, ease: 8, end: 6, contrast: true, cuff: 'band' },
    hem: 402,
    ease: 11,
    fit: 0.3,
    extra: (k) =>
      k.rear
        ? [cloth('M-38 232H38V256H-38Z', dark(k.c, 0.1))]
        : [
            ...pair([
              cloth('M8 316H34V362H8ZM38 318H60V360H38Z', dark(k.c, 0.12)),
              cloth('M7 312H35V324H7ZM37 314H61V325H37Z', dark(k.c, 0.2)),
              fold('M10 246H54M10 262H54M10 278H54', k.c, 0.6, 4),
            ]),
          ],
  }),
];

/* ---------- 連身 ---------- */
type Dress = {
  pattern?: PatternId;
  t: TopSpec;
  s?: SkirtSpec;
  p?: PantsSpec;
  over?: (k: Pen) => Shape[];
  skirtFirst?: boolean;
};
const dress = (id: string, zh: string, en: string, c: string, c2: string, d: Dress): Garment => ({
  id,
  slot: 'dress',
  zh,
  en,
  c,
  c2,
  pattern: d.pattern,
  draw: (k) => {
    const low = d.s ? drawSkirt(k, d.s) : d.p ? drawPants(k, d.p) : [];
    const { arms, items } = drawTop(k, d.t);
    return {
      arms,
      items: [...(d.skirtFirst ? [...low, ...items] : [...items, ...low]), ...(d.over?.(k) ?? [])],
    };
  },
});
/** 一件到底的裙襬開衩 */
const slit =
  (y: number, long: number, at = 0.62) =>
  (k: Pen, s: Side): Shape[] => {
    const w = bodyAt(k.f, y, s);
    return k.rear
      ? [fold(`M0 ${y - long * 0.6}V${y + 7}`, k.c, 0.9)]
      : [
          cloth(
            `M${w * (at - 0.13)} ${y + 7}L${w * at} ${y - long}L${w * (at + 0.13)} ${y + 5}Z`,
            dark(k.c, 0.5),
          ),
        ];
  };
const drapes =
  (y: number, us: readonly number[] = [-0.55, 0.1, 0.5]) =>
  (k: Pen, s: Side): Shape[] => [
    fold(
      us
        .map(
          (u) =>
            `M${(u * bodyAt(k.f, 470, s)).toFixed(1)} 470L${(u * bodyAt(k.f, y, s)).toFixed(1)} ${y + 3}`,
        )
        .join(''),
      k.c,
      0.34,
    ),
  ];
const wrapBelt = (k: Pen, y: number, h: number, c: string, grow = 7): Shape => {
  const w = half(k.f, y + h / 2) + grow;
  return cloth(
    `M${-w} ${y}Q0 ${y + 8} ${w} ${y}L${w + 1} ${y + h}Q0 ${y + h + 9} ${-w - 1} ${y + h}Z`,
    c,
  );
};
const obi = (k: Pen, c: string, knot: string): Shape[] => [
  wrapBelt(k, 300, 62, c, 8),
  ...(k.rear
    ? [
        cloth('M-46 288H46V372H-46Z', c),
        cloth('M-32 306H32V354H-32Z', light(c, 0.16)),
        seam('M-46 330H46', knot, 6),
      ]
    : [
        seam(`M${-half(k.f, 330) - 8} 330Q0 339 ${half(k.f, 330) + 8} 330`, knot, 6),
        circle(0, 335, 6, { fill: knot, stroke: INK, width: 1.4 }),
      ]),
];
const APRON = '#ffffff';
const apron = (k: Pen, bottom: number, wide: number, bib = true): Shape[] => {
  const w = k.f.chest * 0.62;
  let hem = '';
  const n = 9;
  for (let i = 0; i < n; i++) hem += `q${-wide / n} 13 ${(-2 * wide) / n} 0`;
  return k.rear
    ? [
        ...pair([
          cloth('M4 344C34 312 78 322 74 344C76 366 30 370 4 354Z', APRON),
          cloth(`M2 352L40 ${bottom - 60}L22 ${bottom - 48}L-2 356Z`, APRON),
        ]),
        cloth(oval(0, 349, 9, 10), APRON),
        ...(bib
          ? pair([
              seam(`M6 342L${k.f.neck + 18} 182`, INK, 13),
              seam(`M6 342L${k.f.neck + 18} 183`, APRON, 8.5),
            ])
          : []),
      ]
    : [
        ...(bib
          ? [
              ...pair([
                cloth(
                  `M${w - 8} 246L${k.f.neck + 12} 178L${k.f.neck + 28} 186L${w + 6} 250Z`,
                  APRON,
                ),
              ]),
              cloth(
                `M${-w} 244Q0 252 ${w} 244L${half(k.f, 350) * 0.85} 352H${-half(k.f, 350) * 0.85}Z`,
                APRON,
              ),
            ]
          : []),
        cloth(
          `M${-half(k.f, 350) * 0.9} 350H${half(k.f, 350) * 0.9}L${wide} ${bottom}${hem}Z`,
          APRON,
        ),
        wrapBelt(k, 342, 13, APRON, 6),
        fold(
          `M-24 372L-32 ${bottom - 10}M24 372L32 ${bottom - 10}M0 374V${bottom - 2}`,
          APRON,
          0.35,
        ),
      ];
};
const DRESSES: Garment[] = [
  dress('aline', 'A 字洋裝', 'A-line dress', '#6d8fb8', '#ffffff', {
    t: { neck: 'scoop', sleeve: { to: 0.3, ease: 6 }, hem: 352, ease: 3 },
    s: { kind: 'flare', to: 690, wide: 1.95, band: 10 },
  }),
  dress('tea-dress', '茶歇洋裝', 'tea dress', '#8fae86', '#f4efe2', {
    pattern: 'floral',
    t: {
      neck: 'v',
      sleeve: { to: 0.32, ease: 13, kind: 'puff' },
      hem: 352,
      ease: 3,
      close: 'button',
    },
    s: { kind: 'gather', to: 760, wide: 1.9, band: 10 },
  }),
  dress('shirt-dress', '襯衫洋裝', 'belted shirt dress', '#c9b592', BROWN, {
    t: {
      neck: 'shirt',
      sleeve: { to: 0.6, ease: 7, cuff: 'roll' },
      hem: 352,
      ease: 5,
      close: 'button',
    },
    s: { kind: 'flare', to: 720, wide: 1.6, band: 0 },
    over: (k) => [
      ...(k.rear ? [] : closing(k, 'button', 376, 700)),
      wrapBelt(k, 342, 15, k.c2, 6),
      ...(k.rear ? [] : [rect(-10, 343, 20, 19, { stroke: GOLD, width: 3.6, radius: 2 })]),
    ],
  }),
  dress('slip', '細肩帶緞面洋裝', 'satin slip dress', '#762339', '#762339', {
    t: {
      neck: 'strap',
      sleeve: { to: 0 },
      hem: 770,
      ease: 3,
      flare: 14,
      extra: (k, s) => [...slit(770, 150)(k, s), ...drapes(770)(k, s)],
    },
  }),
  dress('sheath', '合身連身裙', 'fitted sheath dress', NAVY, NAVY, {
    t: {
      neck: 'crew',
      sleeve: { ...long, ease: 3, end: 3 },
      hem: 676,
      ease: 2,
      flare: -4,
      extra: slit(676, 70, 0),
    },
  }),
  dress('gown', '露肩晚禮服', 'strapless ball gown', '#7a2b46', '#e9c3cf', {
    t: { neck: 'strapless', sleeve: { to: 0 }, hem: 362, ease: 2 },
    s: { kind: 'gather', from: 350, to: 962, wide: 2.75, band: 9 },
    skirtFirst: false,
  }),
  dress('mermaid', '魚尾禮服', 'mermaid evening gown', '#1f4a4d', GOLD, {
    t: { neck: 'heart', sleeve: { to: 0 }, hem: 740, ease: 2, flare: -6 },
    over: (k) => {
      const w = k.f.hip * 0.94;
      let hem = '';
      for (let i = 0; i < 6; i++) hem += `q${-w * 0.3} ${i % 2 ? 6 : 16} ${-w * 0.6} 0`;
      return [
        ...fabric(
          k,
          `M${-w} 724Q0 748 ${w} 724C${w * 1.05} 820 ${w * 1.5} 900 ${w * 1.8} 962${hem}C${-w * 1.5} 900 ${-w * 1.05} 820 ${-w} 724Z`,
        ),
        fold(
          `M${-w * 0.5} 736Q${-w * 0.6} 860 ${-w} 960M0 742V968M${w * 0.5} 736Q${w * 0.6} 860 ${w} 960`,
          k.c,
        ),
      ];
    },
  }),
  dress('flapper', '流蘇舞裙（1920 年代）', '1920s flapper dress with fringe', '#2f4a48', GOLD, {
    t: { neck: 'deepv', sleeve: { to: 0 }, hem: 452, ease: 6, fit: 0.1 },
    s: { kind: 'pencil', from: 440, to: 664, wide: 1.16, band: 12 },
    over: (k) => {
      const w = k.f.hip * 1.13;
      let d = '';
      for (const [y, h] of [
        [516, 42],
        [576, 44],
        [636, 46],
      ])
        for (let x = -w; x <= w; x += 6)
          d += `M${x.toFixed(1)} ${y! + (1 - (x / w) ** 2) * 8}v${h}`;
      let bead = '';
      for (let y = 232; y < 420; y += 22) bead += `M0 ${y}l9 11l-9 11l-9 -11Z`;
      return [
        path(d, { stroke: k.c2, width: 1.8, opacity: 0.85 }),
        path(bead, { stroke: k.c2, width: 2 }),
      ];
    },
  }),
  dress('dropwaist', '低腰洋裝（1920 年代）', '1920s drop-waist day dress', '#b9a5c4', '#f4eef6', {
    t: { neck: 'sailor', sleeve: { to: 0.62, ease: 6 }, hem: 446, ease: 8, fit: 0.05 },
    s: { kind: 'pleat', from: 440, to: 706, wide: 1.32, band: 13 },
  }),
  dress(
    'victorian',
    '維多利亞長洋裝',
    'high-necked Victorian dress with a bustle skirt',
    '#3f3550',
    '#e9e0cf',
    {
      t: {
        neck: 'frill',
        sleeve: { to: 0.985, ease: 17, end: 3, kind: 'bishop', cuff: 'lace' },
        hem: 360,
        ease: 2,
        close: 'button',
      },
      s: { kind: 'gather', to: 962, wide: 2.2, band: 10 },
    },
  ),
  dress('gothic', '歌德蘿莉塔洋裝', 'gothic lolita dress with ruffles', BLACK, '#e9e4e6', {
    t: {
      neck: 'round',
      sleeve: { to: 0.36, ease: 19, kind: 'puff' },
      hem: 354,
      ease: 2,
      close: 'lace',
    },
    s: { kind: 'tier', to: 636, wide: 2.05, band: 10 },
  }),
  dress('pinafore', '吊帶裙與襯衫', 'pinafore dress over a white blouse', '#7b4a3c', WHITE, {
    t: {
      neck: 'round',
      sleeve: { ...long, ease: 8, end: 6, cuff: 'button', contrast: true },
      hem: 356,
      ease: 3,
      extra: (k) => {
        const w = k.f.chest;
        return [
          cloth(
            k.rear
              ? `M${-k.f.neck - 12} 180H${k.f.neck + 12}L${k.f.shoulder - 6} 194Q${w - 10} 226 ${w + 1} 244L24 262L0 336L-24 262L${-w - 1} 244Q${-w + 10} 226 ${-k.f.shoulder + 6} 194Z`
              : `M${-k.f.neck - 8} 178Q0 210 ${k.f.neck + 8} 178L${k.f.shoulder - 6} 194Q${w - 10} 226 ${w + 1} 244L${w * 0.62} 262H${-w * 0.62}L${-w - 1} 244Q${-w + 10} 226 ${-k.f.shoulder + 6} 194Z`,
            k.c2,
          ),
          ...pair([
            seam(`M${w * 0.5} 262L${k.f.neck + 20} 186`, INK, 15),
            seam(`M${w * 0.5} 264L${k.f.neck + 20} 187`, k.c, 10),
            button(w * 0.48, 270, GOLD, 3.6),
          ]),
        ];
      },
    },
    s: { kind: 'flare', to: 668, wide: 1.75, band: 12 },
  }),
  dress('maid', '女僕裝', 'classic maid dress with a white apron', '#2b2a33', '#ffffff', {
    t: {
      neck: 'round',
      sleeve: { to: 0.985, ease: 14, end: 4, kind: 'bishop', cuff: 'band' },
      hem: 354,
      ease: 3,
    },
    s: { kind: 'gather', to: 800, wide: 2, band: 0 },
    over: (k) => apron(k, 720, 74),
  }),
  dress('nurse', '護理師服（復古）', 'vintage nurse uniform dress', '#f4f6f8', '#a9c2d6', {
    t: {
      neck: 'round',
      sleeve: { to: 0.34, ease: 10, kind: 'puff' },
      hem: 354,
      ease: 4,
      close: 'button',
    },
    s: { kind: 'flare', to: 720, wide: 1.5, band: 12 },
    over: (k) => (k.rear ? [] : pair([fold('M30 420h34v36h-34Z', k.c, 0.5)])),
  }),
  dress('qipao', '旗袍', 'qipao (cheongsam) with side slits', '#9c2f3b', GOLD, {
    t: {
      neck: 'mandarin',
      sleeve: { to: 0.18, ease: 3, end: 3, cuff: 'band' },
      hem: 780,
      ease: 1,
      flare: -5,
      close: 'slant',
      extra: slit(780, 170, 0.72),
    },
  }),
  dress('long-qipao', '長袖長旗袍', 'ankle-length long-sleeved qipao', '#2f4f7d', '#c7d3dc', {
    t: {
      neck: 'mandarin',
      sleeve: { to: 0.98, ease: 4, end: 6, cuff: 'band' },
      hem: 894,
      ease: 3,
      fit: 0.8,
      flare: 4,
      close: 'slant',
      extra: slit(894, 190, 0.72),
    },
  }),
  dress('changshan', '長衫', 'changshan (long scholar gown)', '#5d6b7a', '#cfd6dc', {
    t: {
      neck: 'mandarin',
      sleeve: { ...long, ease: 11, end: 14 },
      hem: 890,
      ease: 9,
      fit: 0.15,
      flare: 12,
      close: 'slant',
      extra: (k, s) => [...slit(890, 200, 0.72)(k, s), ...drapes(890)(k, s)],
    },
  }),
  dress('ruqun', '齊胸襦裙', 'high-waisted Tang dynasty ruqun', '#d98f86', '#f6e7c8', {
    t: {
      neck: 'v',
      sleeve: { to: 1, ease: 8, end: 34, kind: 'kimono', contrast: true },
      hem: 262,
      ease: 4,
      collar: 'sub',
      extra: (k) =>
        k.rear
          ? [
              cloth(
                `M${-k.f.neck - 8} 180H${k.f.neck + 8}L${k.f.shoulder - 4} 194Q${k.f.chest - 6} 226 ${k.f.chest + 3} 262H${-k.f.chest - 3}Q${-k.f.chest + 6} 226 ${-k.f.shoulder + 4} 194Z`,
                k.c2,
              ),
            ]
          : pair([
              cloth(
                `M${k.f.neck + 8} 178L${k.f.shoulder - 4} 194Q${k.f.chest - 6} 226 ${k.f.chest + 3} 262H12Z`,
                k.c2,
              ),
            ]),
    },
    s: { kind: 'gather', from: 248, to: 958, wide: 1.75, band: 20 },
    over: (k) =>
      k.rear
        ? []
        : [
            seam('M-6 268L-14 420M6 268L12 440', RED, 6),
            cloth(oval(-15, 424, 5, 9), RED),
            cloth(oval(13, 444, 5, 9), RED),
          ],
  }),
  dress(
    'hanfu-robe',
    '交領長袍（俠客）',
    'cross-collar hanfu robe with a sash, wuxia style',
    '#f6f8f9',
    '#4d6a86',
    {
      t: { neck: 'cross', sleeve: { to: 1, ease: 7, end: 24, kind: 'kimono' }, hem: 356, ease: 5 },
      s: { kind: 'wrap', to: 940, wide: 1.62, band: 0 },
      over: (k) => [
        wrapBelt(k, 328, 34, k.c2, 7),
        ...(k.rear
          ? []
          : [
              seam('M10 362L16 520', dark(k.c2, 0.2), 7),
              cloth(oval(-38, 392, 9, 9), '#8fc2a4'),
              seam('M-38 366V382M-38 401V452', '#8fc2a4', 3),
            ]),
      ],
    },
  ),
  dress('kimono', '和服', 'kimono with an obi sash', '#4b5f8a', '#f0ece4', {
    t: {
      neck: 'cross',
      sleeve: { to: 1, ease: 6, end: 16, kind: 'kimono' },
      hem: 936,
      ease: 5,
      fit: 0.6,
      flare: -8,
    },
    over: (k) => [
      ...(k.rear
        ? []
        : [
            fold(`M${-k.f.hip * 0.7} 420Q${k.f.hip * 0.2} 620 ${k.f.hip * 0.5} 944`, k.c, 0.8, 2.6),
          ]),
      ...obi(k, '#c99a4b', RED),
    ],
  }),
  dress(
    'furisode',
    '振袖和服',
    'furisode kimono with long swinging sleeves',
    '#b8455c',
    '#fbeee4',
    {
      t: {
        neck: 'cross',
        sleeve: { to: 1, ease: 6, end: 84, kind: 'kimono' },
        hem: 940,
        ease: 5,
        fit: 0.6,
        flare: -6,
      },
      over: (k) => [
        ...(k.rear
          ? []
          : [
              fold(
                `M${-k.f.hip * 0.7} 420Q${k.f.hip * 0.2} 620 ${k.f.hip * 0.5} 944`,
                k.c,
                0.8,
                2.6,
              ),
            ]),
        ...obi(k, '#e0b65a', '#3f7a72'),
      ],
    },
  ),
  dress('yukata', '浴衣', 'summer yukata', '#f2f2ee', '#3c5a8c', {
    t: {
      neck: 'cross',
      sleeve: { to: 0.92, ease: 7, end: 6, kind: 'kimono' },
      hem: 910,
      ease: 6,
      fit: 0.5,
      flare: -6,
    },
    over: (k) => [
      ...(k.rear
        ? []
        : [
            fold(`M${-k.f.hip * 0.7} 420Q${k.f.hip * 0.2} 600 ${k.f.hip * 0.5} 914`, k.c, 0.8, 2.6),
          ]),
      wrapBelt(k, 326, 34, k.c2, 7),
    ],
  }),
  dress('robe', '法師長袍', "wizard's robe with wide sleeves", '#3a3a6b', GOLD, {
    t: {
      neck: 'v',
      sleeve: { to: 0.99, ease: 9, end: 30, kind: 'bell' },
      hem: 356,
      ease: 8,
      fit: 0.4,
    },
    s: { kind: 'flare', to: 950, wide: 1.85, band: 0 },
    over: (k) => [
      ...(k.rear ? [] : pair([seam('M9 372L16 962', k.c2, 7)])),
      wrapBelt(k, 340, 20, '#7a5534', 8),
      ...(k.rear ? [] : [seam('M-8 360L-16 470M6 360L10 500', '#7a5534', 7)]),
    ],
  }),
  dress('cassock', '神父長袍', "priest's cassock", '#26252c', '#26252c', {
    t: {
      neck: 'roman',
      sleeve: { ...long, ease: 7, end: 9 },
      hem: 356,
      ease: 6,
      fit: 0.6,
      close: 'button',
    },
    s: { kind: 'flare', to: 938, wide: 1.4, band: 0 },
    over: (k) => [
      ...(k.rear ? [] : closing({ ...k, c2: '#6b6870' }, 'button', 366, 920)),
      wrapBelt(k, 336, 24, dark(k.c, 0.3), 7),
    ],
  }),
  dress('nun', '修女服', "nun's habit with a white collar", '#25242b', '#ffffff', {
    t: {
      neck: 'crew',
      sleeve: { to: 0.99, ease: 9, end: 16, kind: 'bell' },
      hem: 356,
      ease: 7,
      fit: 0.4,
      extra: (k) => [
        cloth(
          `M${-k.f.neck - 9} 172Q0 ${k.rear ? 176 : 190} ${k.f.neck + 9} 172C${k.f.shoulder * 0.8} 190 ${k.f.shoulder * 0.74} 242 0 252C${-k.f.shoulder * 0.74} 242 ${-k.f.shoulder * 0.8} 190 ${-k.f.neck - 9} 172Z`,
          k.c2,
        ),
      ],
    },
    s: { kind: 'flare', to: 930, wide: 1.5, band: 0 },
    over: (k) => (k.rear ? [] : [seam(`M${half(k.f, 350) * 0.5} 356V520`, '#5b4334', 3.4)]),
  }),
  dress('miko', '巫女服', 'shrine maiden kimono top with hakama', '#ffffff', RED, {
    t: {
      neck: 'cross',
      sleeve: { to: 1, ease: 7, end: 24, kind: 'kimono' },
      hem: 356,
      ease: 6,
      collar: 'main',
    },
    over: (k) => [
      ...drawSkirt(
        { ...k, c: k.c2, pattern: 'plain' },
        { kind: 'pleat', from: 322, to: 932, wide: 1.7, band: 20 },
      ),
      ...(k.rear
        ? []
        : [
            cloth(
              'M-4 336C-26 322 -38 334 -30 346C-22 354 -10 348 -4 340ZM4 336C26 322 38 334 30 346C22 354 10 348 4 340Z',
              k.c2,
            ),
            seam('M-3 342L-12 398M3 342L12 398', k.c2, 6),
          ]),
    ],
  }),
  dress('jumpsuit', '連身工作服', 'mechanic jumpsuit', '#4f6d8c', '#e2a33d', {
    t: {
      neck: 'shirt',
      sleeve: { ...long, ease: 10, end: 8, cuff: 'button' },
      hem: 360,
      ease: 9,
      fit: 0.3,
      close: 'zip',
    },
    p: { to: 920, ease: [10, 9, 8], detail: 'cargo', band: 13 },
    over: (k) =>
      k.rear
        ? [cloth('M-44 236H44V262H-44Z', k.c2)]
        : [
            cloth(`M${k.f.chest * 0.26} 250H${k.f.chest * 0.76}V282H${k.f.chest * 0.26}Z`, k.c),
            fillOnly(
              `M${-k.f.chest * 0.74} 254H${-k.f.chest * 0.28}V268H${-k.f.chest * 0.74}Z`,
              k.c2,
            ),
          ],
  }),
  dress('overalls', '吊帶褲與 T 恤', 'denim overalls over a t-shirt', '#56779c', '#f1ede4', {
    t: {
      neck: 'crew',
      sleeve: { to: 0.38, ease: 10, end: 13, contrast: true },
      hem: 360,
      ease: 8,
      fit: 0.3,
      collar: 'sub',
      extra: (k, s) => {
        const w = k.f.chest;
        const tee = { ...k, c: k.c2, pattern: 'plain' as const };
        return [
          ...drawTop(tee, { neck: 'crew', sleeve: { to: 0 }, hem: 350, ease: s.ease, fit: 0.3 })
            .items,
          ...pair([
            seam(
              k.rear ? `M10 330L${k.f.neck + 16} 180` : `M${w * 0.56} 262L${k.f.neck + 16} 180`,
              INK,
              14,
            ),
            seam(
              k.rear ? `M10 330L${k.f.neck + 16} 181` : `M${w * 0.56} 264L${k.f.neck + 16} 181`,
              k.c,
              9.5,
            ),
          ]),
          ...(k.rear
            ? [cloth(`M-22 312H22L${half(k.f, 350) + 8} 350H${-half(k.f, 350) - 8}Z`, k.c)]
            : [
                cloth(
                  `M${-w * 0.68} 258H${w * 0.68}L${half(k.f, 350) + 8} 354H${-half(k.f, 350) - 8}Z`,
                  k.c,
                ),
                cloth('M-24 284H24V322H-24Z', k.c),
                button(w * 0.56, 266, GOLD, 3.8),
                button(-w * 0.56, 266, GOLD, 3.8),
              ]),
        ];
      },
    },
    p: { to: 918, ease: [10, 10, 9], detail: 'jeans', band: 12 },
  }),
  dress('pilot', '科幻緊身衣', 'futuristic bodysuit with glowing seams', '#2d3547', '#58d6e0', {
    t: {
      neck: 'turtle',
      sleeve: { ...long, ease: 2, end: 3, cuff: 'band' },
      hem: 360,
      ease: 1,
      extra: (k) =>
        pair([
          seam(`M${k.f.neck + 12} 186L${k.f.chest * 0.62} 236L${k.f.waist * 0.6} 350`, k.c2, 3.4),
        ]),
    },
    p: { to: 936, ease: [1, 1, 2], detail: 'side', band: 0 },
    over: (k) =>
      k.rear
        ? [seam('M0 190V440', k.c2, 3.4)]
        : [circle(0, 246, 9, { fill: k.c2, stroke: INK, width: 2 })],
  }),
  dress('spacesuit', '太空衣', 'space suit with life-support pack', '#fafbfc', '#e2743a', {
    t: {
      neck: 'mock',
      sleeve: { ...long, ease: 16, end: 14, cuff: 'band' },
      hem: 360,
      ease: 16,
      fit: 0.1,
    },
    p: { to: 926, ease: [16, 16, 15], detail: 'gather', band: 16 },
    over: (k) =>
      k.rear
        ? [cloth('M-46 210H46V356H-46Z', '#cfd5dc'), fold('M-46 250H46M-46 300H46', '#cfd5dc', 0.6)]
        : [
            cloth('M-30 254H30V302H-30Z', '#cfd5dc'),
            rect(-23, 261, 18, 12, { fill: '#58d6e0', stroke: INK, width: 1.4 }),
            circle(12, 267, 5, { fill: RED, stroke: INK, width: 1.2 }),
            seam(
              `M-26 302C-50 340 -${half(k.f, 380) + 14} 330 -${half(k.f, 380) + 12} 380`,
              k.c2,
              7,
            ),
          ],
  }),
  dress('prison', '條紋囚服', 'prison uniform', '#eceae4', '#3b3a40', {
    pattern: 'hstripe',
    t: {
      neck: 'crew',
      sleeve: { ...long, ease: 11, end: 10 },
      hem: 440,
      ease: 12,
      fit: 0.05,
      close: 'button',
    },
    p: { from: 420, to: 926, ease: [11, 11, 11], detail: 'plain', band: 0 },
    skirtFirst: true,
  }),
  dress('patient', '病人服', 'hospital gown', '#bfe0e6', '#8fb4b8', {
    t: { neck: 'v', sleeve: { to: 0.52, ease: 12, end: 16 }, hem: 372, ease: 13, fit: 0 },
    s: { kind: 'wrap', from: 350, to: 726, wide: 1.36, band: 0 },
  }),
];

/* ---------- 下身 ---------- */
const bottom = (
  id: string,
  zh: string,
  en: string,
  c: string,
  c2: string,
  draw: (k: Pen) => Shape[],
): Garment => ({
  id,
  slot: 'bottom',
  zh,
  en,
  c,
  c2,
  draw: (k) => ({ items: draw(k) }),
});
const pants = (id: string, zh: string, en: string, c: string, c2: string, s: PantsSpec) =>
  bottom(id, zh, en, c, c2, (k) => drawPants(k, s));
const skirt = (id: string, zh: string, en: string, c: string, c2: string, s: SkirtSpec) =>
  bottom(id, zh, en, c, c2, (k) => drawSkirt(k, s));
const BOTTOMS: Garment[] = [
  pants('slacks', '西裝褲', 'tailored dress trousers', '#3a3f4a', '#3a3f4a', {
    to: 940,
    ease: [6, 7, 9],
    detail: 'crease',
  }),
  pants('jeans', '牛仔褲', 'straight-leg jeans', '#4a6b94', '#d9a35b', {
    to: 938,
    ease: [4, 6, 9],
    detail: 'jeans',
  }),
  pants('skinny', '緊身褲', 'skinny pants', BLACK, BLACK, {
    to: 930,
    ease: [2, 2, 2],
    detail: 'plain',
  }),
  pants('wide', '寬褲', 'wide-leg trousers', '#cbb89a', BROWN, {
    to: 950,
    ease: [9, 18, 26],
    detail: 'crease',
  }),
  pants('flared', '喇叭褲', 'flared bell-bottom pants', '#7c4a35', '#7c4a35', {
    to: 956,
    ease: [3, 3, 30],
    detail: 'jeans',
  }),
  pants('cargo', '工裝褲', 'cargo pants', '#6b6a4c', '#4c4b38', {
    to: 926,
    ease: [9, 11, 8],
    detail: 'cargo',
  }),
  pants('jogger', '運動長褲', 'jogger sweatpants', '#8a8e96', '#6f737b', {
    to: 918,
    ease: [9, 10, 4],
    detail: 'gather',
  }),
  pants('track', '側線運動褲', 'track pants with side stripes', '#3f6fb0', '#ffffff', {
    to: 934,
    ease: [8, 9, 9],
    detail: 'side',
  }),
  pants('leather', '皮褲', 'leather pants', '#29272d', '#29272d', {
    to: 930,
    ease: [2, 2, 3],
    detail: 'leather',
  }),
  pants('breeches', '馬褲', 'riding breeches', '#c2ab85', BROWN, {
    to: 770,
    ease: [17, 3, 3],
    detail: 'gather',
  }),
  pants('knickers', '燈籠褲', 'knee-length tweed knickerbockers', '#8b7355', '#6e5a41', {
    to: 744,
    ease: [9, 14, 4],
    detail: 'gather',
  }),
  pants('rolled', '反摺九分褲', 'cropped trousers with rolled cuffs', '#9c8a6e', '#9c8a6e', {
    to: 862,
    ease: [6, 7, 7],
    detail: 'cuff',
  }),
  pants('shorts', '短褲', 'shorts', '#b7a27c', '#b7a27c', {
    to: 596,
    ease: [7, 10, 12],
    detail: 'crease',
  }),
  pants('denim-shorts', '牛仔短褲', 'denim shorts', '#6d8fb8', '#d9a35b', {
    to: 562,
    ease: [4, 8, 8],
    detail: 'jeans',
  }),
  pants('knee-shorts', '及膝短褲', 'knee-length shorts', '#4b5468', '#4b5468', {
    to: 684,
    ease: [7, 10, 12],
    detail: 'crease',
  }),
  pants('hakama', '袴', 'pleated hakama', '#3a3f55', '#3a3f55', {
    from: 330,
    to: 938,
    ease: [12, 34, 48],
    detail: 'hakama',
    band: 20,
  }),
  pants('peasant', '粗布長褲', 'loose linen peasant trousers', '#a08c6b', '#7a6546', {
    to: 900,
    ease: [9, 12, 10],
    detail: 'plain',
  }),
  pants('greaves', '護腿甲', 'trousers with steel leg plates', '#4b4c55', STEEL, {
    to: 930,
    ease: [4, 4, 4],
    detail: 'plain',
    extra: (k, x) => {
      const box = (a: number, b: number, g = 2) =>
        `M${x(a)[0] - g} ${a}L${x(a)[1] + g} ${a - 4}L${x(b)[1] + g} ${b}Q${(x(b)[0] + x(b)[1]) / 2} ${b + 9} ${x(b)[0] - g} ${b}Z`;
      const m = (x(700)[0] + x(700)[1]) / 2;
      return pair([
        cloth(box(520, 660), k.c2),
        cloth(box(734, 916), k.c2),
        cloth(oval(m, 700, 27, 24), light(k.c2, 0.2)),
        fold(`M${m} 746V906`, k.c2, 0.6),
      ]);
    },
  }),
  skirt('pleated', '百褶短裙', 'pleated mini skirt', '#4a5472', '#c2b48c', {
    kind: 'pleat',
    to: 584,
    wide: 1.6,
  }),
  skirt('pleated-knee', '及膝百褶裙', 'knee-length pleated skirt', NAVY, '#6f7fae', {
    kind: 'pleat',
    to: 700,
    wide: 1.7,
  }),
  skirt('pleated-long', '長百褶裙', 'long pleated skirt', '#5a4030', '#8c7762', {
    kind: 'pleat',
    to: 860,
    wide: 1.8,
  }),
  skirt('box-pleat', '寬褶裙', 'box-pleat skirt', '#6f7b83', '#aab2b8', {
    kind: 'box',
    to: 660,
    wide: 1.65,
  }),
  skirt('flare-skirt', 'A 字裙', 'A-line skirt', '#a8574a', '#e7c9b3', {
    kind: 'flare',
    to: 660,
    wide: 1.75,
  }),
  skirt('circle', '大圓裙', 'full circle skirt', '#3d6b63', '#e4ead9', {
    kind: 'gather',
    to: 716,
    wide: 2.25,
  }),
  skirt('pencil', '鉛筆裙', 'pencil skirt', '#3a3c46', '#3a3c46', {
    kind: 'pencil',
    to: 690,
    wide: 0.98,
  }),
  skirt('mini', '迷你裙', 'mini skirt', '#2f2e35', '#2f2e35', {
    kind: 'pencil',
    to: 560,
    wide: 1.14,
  }),
  skirt('long-skirt', '長裙', 'long flowing skirt', '#7a6a8c', '#cbbfd8', {
    kind: 'flare',
    to: 900,
    wide: 1.85,
  }),
  skirt('tiered', '荷葉蛋糕裙', 'tiered ruffle skirt', '#e9dfd2', '#d8c8b3', {
    kind: 'tier',
    to: 720,
    wide: 1.8,
  }),
  skirt('tulle', '蓬蓬紗裙', 'puffy tulle skirt', '#e2b9c6', '#ffffff', {
    kind: 'tulle',
    to: 640,
    wide: 2.2,
  }),
  skirt('wrap-skirt', '一片裙', 'wrap skirt', '#b98a4e', '#6b4a28', {
    kind: 'wrap',
    to: 740,
    wide: 1.5,
  }),
  skirt('mamian', '馬面裙', 'mamianqun (horse-face skirt) with woven gold trim', '#274060', GOLD, {
    kind: 'mamian',
    to: 926,
    wide: 1.85,
    band: 18,
  }),
  skirt('petal', '花瓣裙', 'petal-shaped layered skirt', '#8fb58a', '#c9deb0', {
    kind: 'petal',
    to: 640,
    wide: 1.5,
  }),
];

/* ---------- 外套 ---------- */
const coat = (id: string, zh: string, en: string, c: string, c2: string, t: CoatSpec): Garment => ({
  id,
  slot: 'outer',
  zh,
  en,
  c,
  c2,
  draw: (k) => drawCoat(k, t),
});
interface CapeSpec {
  to: number;
  wide: number;
  hood?: boolean;
  fur?: boolean;
  /** 只到手肘的短披肩：前面也蓋住 */
  short?: boolean;
  torn?: boolean;
}
function drawCape(k: Pen, s: CapeSpec): Drawn {
  const { f, c, c2, rear } = k;
  const x = f.shoulder + 6;
  const w = f.shoulder * s.wide;
  const n = s.torn ? 13 : 7;
  const hem = (from: number, to: number) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 1)) / n;
      const m = from + ((to - from) * (i + 0.5)) / n;
      d += s.torn
        ? `L${m.toFixed(1)} ${s.to + ((i * 37) % 23) + 14}L${a.toFixed(1)} ${s.to + ((i * 53) % 19) - 14}`
        : `Q${m.toFixed(1)} ${s.to + (i % 2 ? 4 : 22)} ${a.toFixed(1)} ${s.to}`;
    }
    return d;
  };
  const folds = fold(
    [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7]
      .map(
        (u) =>
          `M${(u * x * 0.8).toFixed(1)} 214Q${(u * w * 0.9).toFixed(1)} ${(s.to * 0.62).toFixed(0)} ${(u * w).toFixed(1)} ${s.to - 2}`,
      )
      .join(''),
    c,
  );
  const whole = `M${-f.neck - 8} 174Q0 168 ${f.neck + 8} 174Q${x - 6} 180 ${x + 3} 208C${x + 16} 300 ${w * 0.96} ${s.to * 0.7} ${w} ${s.to}${hem(w, -w)}C${-w * 0.96} ${s.to * 0.7} ${-x - 16} 300 ${-x - 3} 208Q${-x + 6} 180 ${-f.neck - 8} 174Z`;
  const collar = s.hood
    ? lapelsHood(k)
    : s.fur
      ? rear
        ? fur([0, 186], f.neck + 46, 26, c2)
        : pair(fur([f.neck + 24, 200], 26, 27, c2))
      : rear
        ? [
            cloth(
              `M${-f.neck - 10} 166Q0 156 ${f.neck + 10} 166L${f.neck + 26} 192Q0 206 ${-f.neck - 26} 192Z`,
              c2,
            ),
          ]
        : pair([
            cloth(
              `M${f.neck + 4} 160L${f.neck + 14} 168L${f.neck + 34} 196L${f.neck + 6} 212L4 196Q${f.neck} 186 ${f.neck + 4} 160Z`,
              c2,
            ),
          ]);
  const clasp = rear
    ? []
    : [
        seam(`M${-f.neck - 6} 206Q0 220 ${f.neck + 6} 206`, GOLD, 4),
        button(-f.neck - 6, 206, GOLD, 6),
        button(f.neck + 6, 206, GOLD, 6),
      ];
  if (rear) return { items: [...fabric(k, whole), folds, ...collar] };
  if (s.short) {
    const front = `M${f.neck + 7} 176Q${x - 6} 180 ${x + 3} 208C${x + 14} 260 ${w} ${s.to * 0.8} ${w} ${s.to}${hem(w, 4)}L4 206Q${f.neck} 196 ${f.neck + 7} 176Z`;
    return {
      items: [
        ...pair([
          ...fabric(k, front),
          fold(
            `M${x * 0.4} 206Q${w * 0.42} ${s.to * 0.8} ${w * 0.38} ${s.to}M${x * 0.75} 204Q${w * 0.78} ${s.to * 0.8} ${w * 0.74} ${s.to}`,
            c,
          ),
        ]),
        ...collar,
        ...clasp,
      ],
    };
  }
  const front = `M${f.neck + 7} 176Q${x - 6} 180 ${x + 4} 208C${x + 17} 300 ${w * 0.96} ${s.to * 0.7} ${w} ${s.to}L${w * 0.72} ${s.to - 6}C${w * 0.7} ${s.to * 0.66} ${x + 4} 300 ${x - 16} 236Q${f.neck + 22} 210 ${f.neck - 2} 208Z`;
  return {
    back: [cloth(whole, dark(c, 0.3))],
    items: [
      ...pair([
        ...fabric(k, front),
        fold(`M${x - 4} 236C${x + 14} 330 ${w * 0.86} ${s.to * 0.7} ${w * 0.86} ${s.to - 6}`, c),
      ]),
      ...collar,
      ...clasp,
    ],
  };
}
const lapelsHood = (k: Pen): Shape[] => {
  const w = k.f.neck;
  return k.rear
    ? [
        cloth(
          `M${-w - 26} 178C${-w - 34} 146 ${w + 34} 146 ${w + 26} 178C${w + 38} 220 22 276 0 282C-22 276 ${-w - 38} 220 ${-w - 26} 178Z`,
          k.c,
        ),
        fold('M0 170V272', k.c, 0.6),
      ]
    : pair([
        cloth(
          `M${w} 146C${w + 32} 142 ${w + 46} 172 ${w + 32} 200C${w + 14} 218 14 216 2 210Q${w} 192 ${w} 146Z`,
          k.c,
        ),
        fold(`M${w + 6} 158Q${w + 26} 172 ${w + 8} 204`, k.c),
      ]);
};
const cape = (id: string, zh: string, en: string, c: string, c2: string, s: CapeSpec): Garment => ({
  id,
  slot: 'outer',
  zh,
  en,
  c,
  c2,
  draw: (k) => drawCape(k, s),
});
const coatSleeve = { to: 1, ease: 11, end: 12 } as const;
const OUTERS: Garment[] = [
  coat('blazer', '西裝外套', 'tailored blazer', '#4a4f5c', '#4a4f5c', {
    hem: 462,
    sleeve: coatSleeve,
    lapel: 'notch',
    open: 15,
    close: 'button',
    pockets: 'flap',
    fit: 0.8,
    ease: 9,
  }),
  coat('double-blazer', '雙排扣西裝外套', 'double-breasted suit jacket', '#2f3a52', '#2f3a52', {
    hem: 462,
    sleeve: coatSleeve,
    lapel: 'peak',
    open: 0,
    close: 'double',
    pockets: 'flap',
    fit: 0.8,
    ease: 9,
  }),
  coat(
    'school-blazer',
    '學院西裝外套',
    'school blazer with an embroidered crest',
    '#2c3a5e',
    '#e8dfc4',
    {
      hem: 456,
      sleeve: coatSleeve,
      lapel: 'notch',
      open: 13,
      close: 'button',
      pockets: 'patch',
      fit: 0.8,
      ease: 8,
      extra: (k) =>
        k.rear ? [] : [cloth(`M${k.f.chest * 0.5} 262h20v14q-2 12 -10 15q-8 -3 -10 -15Z`, GOLD)],
    },
  ),
  coat('tuxedo', '燕尾服', 'formal tailcoat', '#232228', '#3b3a42', {
    hem: 408,
    sleeve: coatSleeve,
    lapel: 'peak',
    open: 20,
    fit: 0.9,
    ease: 7,
    extra: (k) =>
      k.rear
        ? pair([cloth(`M1 390H${k.f.hip * 0.82}L40 716L14 730Z`, k.c)])
        : pair([
            cloth(
              `M${k.f.waist * 0.9} 398L${k.f.hip + 10} 404L${k.f.hip * 0.9} 700L${k.f.hip * 0.62} 640Z`,
              k.c,
            ),
          ]),
  }),
  coat('trench', '風衣', 'belted trench coat', '#c4a67a', '#c4a67a', {
    hem: 716,
    flare: 26,
    sleeve: { ...coatSleeve, ease: 13, cuff: 'roll' },
    lapel: 'peak',
    open: 22,
    close: 'double',
    belt: true,
    pockets: 'slant',
    vent: true,
    ease: 13,
  }),
  coat('overcoat', '長大衣', 'long wool overcoat', '#5a5048', '#5a5048', {
    hem: 760,
    flare: 20,
    sleeve: { ...coatSleeve, ease: 14, end: 15 },
    lapel: 'notch',
    open: 26,
    close: 'button',
    pockets: 'flap',
    vent: true,
    ease: 15,
    fit: 0.3,
  }),
  coat('fur-coat', '毛領大衣', 'long coat with a fur collar', '#4b2f3a', '#cbb79f', {
    hem: 780,
    flare: 26,
    sleeve: { ...coatSleeve, ease: 14, end: 15, cuff: 'fur' },
    lapel: 'fur',
    open: 22,
    close: 'button',
    pockets: 'none',
    ease: 15,
    fit: 0.4,
  }),
  coat('duffle', '牛角扣大衣', 'duffle coat with toggle buttons', '#a5713f', '#e9dcc0', {
    hem: 640,
    flare: 12,
    sleeve: { ...coatSleeve, ease: 13 },
    lapel: 'hood',
    open: 0,
    close: 'frog',
    pockets: 'patch',
    ease: 14,
    fit: 0.2,
  }),
  coat(
    'military',
    '軍裝大衣',
    'military greatcoat with brass buttons and epaulettes',
    '#3a4450',
    GOLD,
    {
      hem: 742,
      flare: 26,
      sleeve: { ...coatSleeve, cuff: 'band' },
      lapel: 'stand',
      open: 0,
      close: 'double',
      belt: true,
      ease: 11,
      fit: 0.8,
      vent: true,
      extra: (k) =>
        pair([
          cloth(
            `M${k.f.neck + 18} 180L${k.f.shoulder - 2} 190L${k.f.shoulder - 1} 203L${k.f.neck + 17} 192Z`,
            k.c2,
          ),
        ]),
    },
  ),
  coat('naval', '海軍禮服外套', 'ornate naval officer coat with gold trim', '#24375c', GOLD, {
    hem: 600,
    flare: 26,
    sleeve: { ...coatSleeve, cuff: 'band' },
    lapel: 'peak',
    open: 30,
    close: 'double',
    pockets: 'flap',
    ease: 9,
    fit: 0.9,
    extra: (k) => pair(fur([k.f.shoulder - 6, 200], 20, 8, k.c2)),
  }),
  coat('pirate', '海盜長外套', 'long pirate coat with wide cuffs', '#6b2f33', GOLD, {
    hem: 730,
    flare: 38,
    sleeve: { to: 0.95, ease: 12, end: 20, cuff: 'band' },
    lapel: 'shawl',
    open: 34,
    close: 'button',
    pockets: 'flap',
    ease: 11,
    fit: 0.9,
  }),
  coat('biker', '機車皮衣', 'leather biker jacket', '#2a282d', '#2a282d', {
    hem: 398,
    sleeve: { to: 1, ease: 9, end: 7 },
    lapel: 'biker',
    open: 20,
    close: 'zip',
    pockets: 'slant',
    ease: 10,
    fit: 0.6,
  }),
  coat('flight', '飛行外套', 'aviator jacket with a shearling collar', '#6e4a30', '#e8dcc3', {
    hem: 408,
    sleeve: { ...coatSleeve, ease: 13, cuff: 'rib' },
    lapel: 'fur',
    open: 18,
    close: 'zip',
    pockets: 'slant',
    hemline: 'rib',
    ease: 14,
    fit: 0.2,
  }),
  coat('bomber', '棒球外套', 'varsity bomber jacket', '#2f4a6b', '#ece5d6', {
    hem: 420,
    sleeve: { ...coatSleeve, ease: 14, cuff: 'rib', contrast: true },
    lapel: 'none',
    open: 16,
    close: 'button',
    pockets: 'slant',
    hemline: 'rib',
    ease: 14,
    fit: 0.1,
    extra: (k) =>
      k.rear ? [] : [fillOnly(`M${k.f.chest * 0.36} 250h9v10h9v-10h9v28h-9v-10h-9v10h-9Z`, k.c2)],
  }),
  coat('denim', '牛仔外套', 'denim jacket', '#5f82a8', '#d9a35b', {
    hem: 404,
    sleeve: { ...coatSleeve, ease: 10, end: 9, cuff: 'button' },
    lapel: 'flat',
    open: 18,
    close: 'button',
    pockets: 'chest',
    ease: 11,
    fit: 0.4,
  }),
  coat('windbreaker', '連帽風衣外套', 'hooded windbreaker', '#f1bd3c', '#33415c', {
    hem: 446,
    sleeve: { ...coatSleeve, ease: 13, end: 10, cuff: 'band' },
    lapel: 'hood',
    open: 16,
    close: 'zip',
    pockets: 'slant',
    ease: 15,
    fit: 0.1,
  }),
  coat('parka', '連帽派克大衣', 'parka with a fur-lined hood', '#6b7050', '#d8cbb0', {
    hem: 560,
    sleeve: { ...coatSleeve, ease: 15, end: 13 },
    lapel: 'hood',
    open: 20,
    close: 'zip',
    pockets: 'patch',
    ease: 17,
    fit: 0.1,
    extra: (k) => (k.rear ? fur([0, 168], k.f.neck + 26, 9, k.c2) : []),
  }),
  coat('cardigan', '開襟毛衣', 'knit cardigan', '#b98f7a', '#b98f7a', {
    hem: 456,
    sleeve: { ...long, ease: 10, end: 9, cuff: 'rib' },
    lapel: 'none',
    open: 18,
    close: 'button',
    pockets: 'patch',
    hemline: 'rib',
    ease: 11,
    fit: 0.3,
  }),
  coat('long-cardigan', '長版開襟毛衣', 'long open cardigan', '#a7aa9c', '#a7aa9c', {
    hem: 690,
    sleeve: { ...long, ease: 11, end: 11, cuff: 'rib' },
    lapel: 'shawl',
    open: 34,
    pockets: 'patch',
    ease: 12,
    fit: 0.2,
    flare: 8,
  }),
  coat('labcoat', '實驗白袍', 'lab coat', '#fbfbfa', '#fbfbfa', {
    hem: 690,
    sleeve: { ...coatSleeve, ease: 12 },
    lapel: 'notch',
    open: 26,
    close: 'button',
    pockets: 'patch',
    vent: true,
    ease: 13,
    fit: 0.3,
    flare: 12,
    extra: (k) =>
      k.rear
        ? []
        : [
            fold(`M${k.f.chest * 0.42} 268h26v28h-26Z`, k.c, 0.6),
            seam(`M${k.f.chest * 0.42 + 8} 260v18`, '#3b5fa0', 3.4),
          ],
  }),
  coat('haori', '羽織', 'haori jacket', '#3a4a4f', '#dfe3df', {
    hem: 610,
    sleeve: { to: 1, ease: 10, end: 20, kind: 'kimono' },
    lapel: 'haori',
    open: 24,
    ease: 12,
    fit: 0.2,
    flare: 8,
  }),
  coat('beizi', '褙子', 'beizi (long Song dynasty overcoat)', '#a9c0b4', '#f4efe0', {
    hem: 830,
    sleeve: { to: 1, ease: 9, end: 16, kind: 'kimono' },
    lapel: 'haori',
    open: 20,
    ease: 9,
    fit: 0.4,
    flare: 10,
  }),
  coat('raincoat', '雨衣', 'raincoat', '#efc23c', '#efc23c', {
    hem: 680,
    flare: 24,
    sleeve: { ...coatSleeve, ease: 15, end: 16 },
    lapel: 'hood',
    open: 0,
    close: 'button',
    pockets: 'flap',
    ease: 17,
    fit: 0.05,
  }),
  coat('hivis', '反光背心', 'high-visibility safety vest', '#f08a2c', '#e9edc4', {
    hem: 420,
    sleeve: { to: 0 },
    lapel: 'none',
    open: 14,
    close: 'zip',
    ease: 13,
    fit: 0.1,
    extra: (k, s) => {
      const w = bodyAt(k.f, 340, s) - 1;
      return k.rear
        ? [seam(`M${-w} 336H${w}M${-w} 384H${w}`, k.c2, 13)]
        : pair([seam(`M14 336H${w}M15 384H${w}M${k.f.neck + 18} 192V324`, k.c2, 12)]);
    },
  }),
  coat(
    'steampunk',
    '蒸汽龐克大衣',
    'steampunk coat with brass fittings and buckled straps',
    '#5c4030',
    GOLD,
    {
      hem: 700,
      flare: 30,
      sleeve: { ...coatSleeve, cuff: 'band' },
      lapel: 'stand',
      open: 28,
      close: 'button',
      pockets: 'flap',
      belt: true,
      ease: 11,
      fit: 0.9,
      extra: (k) =>
        k.rear
          ? []
          : [
              ...pair([seam(`M${k.f.chest * 0.3} 236L${k.f.chest * 0.98} 250`, '#3a2518', 9)]),
              circle(-k.f.chest * 0.62, 290, 12, { fill: k.c2, stroke: INK, width: 2 }),
              circle(-k.f.chest * 0.62, 290, 5, { fill: '#f7f0da', stroke: INK, width: 1.4 }),
            ],
    },
  ),
  cape('cloak', '連帽斗篷', 'hooded traveling cloak', '#4d5a45', '#4d5a45', {
    to: 860,
    wide: 1.7,
    hood: true,
  }),
  cape('torn-cloak', '破舊的斗篷', 'tattered hooded cloak', '#4a4038', '#4a4038', {
    to: 820,
    wide: 1.72,
    hood: true,
    torn: true,
  }),
  cape('royal-cape', '毛邊披風', 'royal cape with a fur trim', '#7c2436', '#f3eee4', {
    to: 900,
    wide: 1.8,
    fur: true,
  }),
  cape('hero-cape', '披風', 'flowing cape', '#8e2f36', '#6c2229', { to: 800, wide: 1.78 }),
  cape('capelet', '短披肩', 'capelet', '#54607c', '#d9c48e', { to: 372, wide: 1.45, short: true }),
  cape('shawl', '披肩', 'knitted shawl', '#b79aa6', '#b79aa6', { to: 402, wide: 1.5, short: true }),
];

/* ---------- 襪子、鞋子 ---------- */
const wear = (
  id: string,
  zh: string,
  en: string,
  c: string,
  c2: string,
  draw: (k: Pen) => Shape[],
): Garment => ({ id, slot: 'legwear', zh, en, c, c2, draw: (k) => ({ items: draw(k) }) });
const LEGWEAR: Garment[] = [
  wear('ankle-socks', '短襪', 'ankle socks', '#ffffff', '#ffffff', (k) => sock(k, 896, 2, 'rib')),
  wear('lace-socks', '蕾絲短襪', 'lace-trimmed ankle socks', '#ffffff', '#ffffff', (k) =>
    sock(k, 890, 2, 'lace'),
  ),
  wear('crew-socks', '中筒襪', 'crew socks', '#ffffff', '#3f6fb0', (k) =>
    sock(k, 836, 2.5, 'stripe'),
  ),
  wear('knee-socks', '及膝襪', 'knee-high socks', '#2c3350', '#ffffff', (k) =>
    sock(k, 736, 2, 'rib'),
  ),
  wear('thigh-highs', '過膝襪', 'over-the-knee socks', '#29272f', '#ffffff', (k) =>
    sock(k, 610, 1.6, 'rib'),
  ),
  wear('tights', '褲襪', 'opaque tights', '#33303a', '#33303a', (k) => sock(k, 452, 1)),
  wear('sheer', '透膚絲襪', 'sheer stockings', '#5a4a4e', '#5a4a4e', (k) =>
    sock(k, 452, 0.6, undefined, true),
  ),
  wear('leg-wraps', '綁腿', 'cloth leg wraps', '#cdbd9c', '#cdbd9c', (k) => [
    ...sock(k, 730, 3.5),
    ...(k.side ? (v: Shape[]) => [at(-k.f.hip * 0.5 - 6, 0, v)] : pair)([
      fold(
        [748, 772, 796, 820, 844, 868, 892]
          .map(
            (y, i) =>
              `M${k.f.hip * 0.5 + 9 - 24 * k.f.leg} ${y + (i % 2 ? 9 : 0)}L${k.f.hip * 0.5 + 9 + 24 * k.f.leg} ${y + (i % 2 ? 0 : 10)}`,
          )
          .join(''),
        k.c,
        0.6,
      ),
    ]),
  ]),
];
const shoe = (id: string, zh: string, en: string, c: string, c2: string, s: ShoeSpec): Garment => ({
  id,
  slot: 'shoes',
  zh,
  en,
  c,
  c2,
  heel: s.heel,
  draw: (k) => ({ items: drawShoe(k, s) }),
});
const laces =
  (from: number, to: number) =>
  (k: Pen, x: number): Shape[] => {
    if (k.rear) return [];
    let d = '';
    for (let y = from; y < to; y += 8)
      d += `M${x - 6} ${y}L${x + 7} ${y + 5}M${x + 7} ${y}L${x - 6} ${y + 5}`;
    return [seam(d, k.c2, 1.9)];
  };
const RUBBER = '#f3f1ea';
const SHOES: Garment[] = [
  shoe('oxford', '牛津鞋', 'leather oxford shoes', '#4b3021', '#d8c3a0', {
    profile: (k, d) => [
      ...sideLaces(942, 958)(k, d),
      fold('M-38 966Q-34 956 -26 954M-8 978V956L10 950', k.c, 0.7),
    ],
    toe: 'round',
    extra: (k, x, w) => [
      ...laces(940, 956)(k, x),
      ...(k.rear ? [] : [fold(`M${x - w} 966Q${x} 958 ${x + w + 2} 966`, k.c, 0.8)]),
    ],
  }),
  shoe('loafer', '樂福鞋', 'loafers', '#5a3324', '#5a3324', {
    profile: (k) => [cloth('M-40 958L-22 952L-14 966L-30 973Z', dark(k.c, 0.1))],
    mouth: 3,
    extra: (k, x, w) =>
      k.rear
        ? []
        : [
            cloth(
              `M${x - w + 1} 955Q${x} 961 ${x + w} 955L${x + w + 1} 963Q${x} 969 ${x - w} 963Z`,
              dark(k.c, 0.1),
            ),
          ],
  }),
  shoe('maryjane', '瑪莉珍鞋', 'Mary Jane shoes', '#2b2529', '#2b2529', {
    profile: (k) => [...strapOver(k.c), button(2, 948, GOLD, 2.4)],
    mouth: 8,
    extra: (k, x, w) =>
      k.rear
        ? []
        : [
            cloth(
              `M${x - w - 1} 942Q${x} 948 ${x + w + 1} 942V949Q${x} 955 ${x - w - 1} 949Z`,
              k.c,
            ),
            button(x + w - 3, 946, GOLD, 2.4),
          ],
  }),
  shoe('sneaker', '帆布鞋', 'canvas sneakers', '#ffffff', '#b9bfc7', {
    profile: (k, d) => [
      ...sideLaces(940, 958)(k, d),
      fold('M-42 975Q-42 962 -32 958', k.c, 0.7),
      circle(4, 958, 4.5, { stroke: k.c2, width: 1.8 }),
    ],
    toe: 'round',
    sole: 9,
    soleColor: RUBBER,
    extra: (k, x, w) => [
      ...laces(938, 958)(k, x),
      ...(k.rear ? [] : [fold(`M${x - w - 2} 969Q${x} 958 ${x + w + 4} 969`, k.c, 0.7)]),
    ],
  }),
  shoe('hightop', '高筒帆布鞋', 'high-top sneakers', '#a83a3a', '#ffffff', {
    profile: (k, d) => [
      ...sideLaces(894)(k, d),
      circle(4, 914, 6, { fill: k.c2, stroke: INK, width: 1.4 }),
    ],
    shaft: 886,
    ease: 5,
    sole: 9,
    soleColor: RUBBER,
    extra: laces(894, 956),
  }),
  shoe('runner', '運動鞋', 'chunky running shoes', '#e7e9ec', '#e2743a', {
    profile: (k, d) => [...sideLaces(938, 958)(k, d), seam('M12 948Q-6 972 -34 966', k.c2, 4.5)],
    toe: 'chunky',
    sole: 13,
    soleColor: '#ffffff',
    extra: (k, x, w) => [
      ...laces(938, 956)(k, x),
      ...(k.rear ? [] : [seam(`M${x + w + 5} 962Q${x + w - 4} 950 ${x + 8} 964`, k.c2, 4)]),
    ],
  }),
  shoe('ankle-boots', '短靴', 'ankle boots', '#3a2c28', '#3a2c28', {
    profile: (k) => [fold('M-4 886L0 932L8 886', k.c, 0.7)],
    shaft: 878,
    ease: 5,
    extra: (k, x, w) => (k.rear ? [] : [fold(`M${x + w - 5} 884V940`, k.c, 0.7)]),
  }),
  shoe('combat', '軍靴', 'lace-up combat boots', '#2a282b', '#8b8678', {
    profile: (k, d) => [...sideLaces(832)(k, d), creases(k, d)],
    shaft: 822,
    ease: 6,
    toe: 'chunky',
    sole: 10,
    extra: laces(832, 958),
  }),
  shoe('work', '工作靴', 'worn leather work boots', '#8a5f38', '#d9c49b', {
    profile: (k, d) => [...sideLaces(856)(k, d), creases(k, d)],
    shaft: 846,
    ease: 6,
    toe: 'chunky',
    sole: 11,
    soleColor: '#4a3a2c',
    extra: laces(856, 958),
  }),
  shoe('knee-boots', '長靴', 'knee-high leather boots', '#4b3022', GOLD, {
    profile: (k, d) => [
      cuff(d, 736, 7, 6, dark(k.c, 0.3)),
      rect(-6, 734, 12, 12, { stroke: k.c2, width: 2.6 }),
      creases(k, d),
    ],
    shaft: 726,
    ease: 5,
    extra: (k, x, w, l) => {
      const [a, y] = l.at(0.6);
      return [
        seam(
          `M${a - l.skin(0.6) - 5} ${y}Q${a} ${y + 6} ${a + l.skin(0.6) + 5} ${y}`,
          dark(k.c, 0.3),
          7,
        ),
        ...(k.rear ? [] : [rect(a - 5, y - 3, 12, 12, { stroke: k.c2, width: 2.6 })]),
        fold(`M${x - w} 912Q${x} 920 ${x + w} 911M${x - w} 926Q${x} 932 ${x + w} 924`, k.c),
      ];
    },
  }),
  shoe('thigh-boots', '過膝長靴', 'thigh-high boots', '#26232a', '#26232a', {
    profile: (k, d) => [creases(k, d)],
    shaft: 616,
    ease: 4,
    heel: true,
    toe: 'point',
    extra: (k, x, w) => [fold(`M${x - w} 912Q${x} 920 ${x + w} 911`, k.c)],
  }),
  shoe('fold-boots', '反摺長靴', 'cuffed adventurer boots', '#6e4a30', '#8d6545', {
    profile: (k, d) => [cuff(d, 746, 38, 13, k.c2), creases(k, d)],
    shaft: 752,
    ease: 6,
    extra: (k, _x, _w, l) => {
      const [a, y] = l.at(0.645);
      const w = l.skin(0.645) + 13;
      return [
        cloth(
          `M${a - w} ${y - 12}Q${a} ${y - 6} ${a + w} ${y - 12}L${a + w - 3} ${y + 26}Q${a} ${y + 36} ${a - w + 3} ${y + 26}Z`,
          k.c2,
        ),
      ];
    },
  }),
  shoe('riding', '馬靴', 'polished riding boots', '#231f22', '#6e4a30', {
    profile: (k, d) => [
      cuff(d, 716, 23, 5.5, k.c2),
      path('M-6 764V860', { stroke: '#ffffff', width: 4, opacity: 0.4, cap: 'round' }),
    ],
    shaft: 716,
    ease: 4,
    extra: (k, _x, _w, l) => {
      const [a, y] = l.at(0.575);
      const w = l.skin(0.575) + 5.5;
      return [
        cloth(
          `M${a - w} ${y - 9}Q${a} ${y - 4} ${a + w} ${y - 9}L${a + w} ${y + 14}Q${a} ${y + 21} ${a - w} ${y + 14}Z`,
          k.c2,
        ),
        path(`M${a - w * 0.4} ${y + 40}V${y + 130}`, {
          stroke: '#ffffff',
          width: 4,
          opacity: 0.4,
          cap: 'round',
        }),
      ];
    },
  }),
  shoe('armored', '鐵靴', 'steel sabatons and greaves', STEEL, '#7d8795', {
    profile: (k) => [fold('M-4 752V900M-20 946L10 940M-30 954L10 952M-42 964L10 964', k.c, 0.8)],
    shaft: 740,
    ease: 6,
    toe: 'point',
    extra: (k, x, w, l) => {
      const [a] = l.at(0.7);
      return [
        fold(
          `M${a} 752V900M${x - w} 944Q${x} 952 ${x + w} 944M${x - w - 2} 958Q${x} 966 ${x + w + 3} 958`,
          k.c,
          0.8,
        ),
      ];
    },
  }),
  shoe('heels', '高跟鞋', 'high heels', '#8e2f3c', '#8e2f3c', {
    toe: 'point',
    heel: true,
    mouth: 11,
    sole: 3,
  }),
  shoe('strap-heels', '繫帶高跟鞋', 'T-strap heels', '#c9a24c', '#c9a24c', {
    profile: (k) => [
      seam('M-13 924L13 920M-13 924L-36 966', INK, 6.4),
      seam('M-13 924L13 920M-13 924L-36 966', k.c, 3.6),
    ],
    toe: 'point',
    heel: true,
    mouth: 12,
    sole: 3,
    extra: (k, x, w) =>
      k.rear
        ? [seam(`M${x - w + 2} 922H${x + w - 2}`, k.c, 5)]
        : [
            seam(`M${x - w + 1} 924Q${x} 930 ${x + w - 1} 924M${x} 928V968`, INK, 6.4),
            seam(`M${x - w + 1} 924Q${x} 930 ${x + w - 1} 924M${x} 928V968`, k.c, 3.6),
          ],
  }),
  shoe('flats', '平底娃娃鞋', 'ballet flats', '#c98d92', '#c98d92', {
    profile: (k) => [cloth('M-42 966l-7 -7v11ZM-42 966l9 -4v9Z', k.c)],
    mouth: 13,
    sole: 3,
    extra: (k, x) => (k.rear ? [] : [cloth(`M${x} 967l-9 -5v10ZM${x} 967l9 -5v10Z`, k.c)]),
  }),
  {
    id: 'sandals',
    slot: 'shoes',
    zh: '涼鞋',
    en: 'leather sandals',
    c: '#7a4f30',
    c2: '#7a4f30',
    draw: (k) => {
      if (k.side)
        return {
          items: [
            cloth('M-52 975H19V987H-46Q-54 984 -52 975Z', dark(k.c, 0.15)),
            seam('M-12 928L13 924M-12 928L-40 972M-22 972L-30 954L-14 948L6 972', INK, 7),
            seam('M-12 928L13 924M-12 928L-40 972M-22 972L-30 954L-14 948L6 972', k.c, 4.4),
          ],
        };
      const l = k.f.hip * 0.5 + 11;
      const w = 14 * Math.max(0.94, k.f.leg);
      return {
        items: pair([
          cloth(
            `M${l - w - 5} 976Q${l + 3} 984 ${l + w + 11} 976V986Q${l + 3} 994 ${l - w - 5} 986Z`,
            dark(k.c, 0.15),
          ),
          seam(
            `M${l - w - 3} 968Q${l + 3} 956 ${l + w + 9} 968M${l - w} 926Q${l} 932 ${l + w} 926M${l} 930V958`,
            INK,
            8,
          ),
          seam(
            `M${l - w - 3} 968Q${l + 3} 956 ${l + w + 9} 968M${l - w} 926Q${l} 932 ${l + w} 926M${l} 930V958`,
            k.c,
            5,
          ),
        ]),
      };
    },
  },
  {
    id: 'geta',
    slot: 'shoes',
    zh: '木屐',
    en: 'wooden geta sandals',
    c: '#b98a54',
    c2: RED,
    draw: (k) => {
      if (k.side)
        return {
          items: [
            cloth('M-36 984H-24V1000H-36ZM-2 984H10V1000H-2Z', dark(k.c, 0.2)),
            cloth('M-54 974H22V986H-54Z', k.c),
            seam('M-36 973Q-28 950 -4 973', k.c2, 5),
          ],
        };
      const l = k.f.hip * 0.5 + 13;
      return {
        items: pair([
          cloth(
            `M${l - 17} 984H${l - 6}V1000H${l - 17}ZM${l + 8} 984H${l + 19}V1000H${l + 8}Z`,
            dark(k.c, 0.2),
          ),
          cloth(`M${l - 21} 973H${l + 24}V986H${l - 21}Z`, k.c),
          ...(k.rear
            ? []
            : [
                seam(
                  `M${l - 14} 966Q${l - 2} 952 ${l + 1} 972Q${l + 6} 952 ${l + 18} 966`,
                  k.c2,
                  5,
                ),
              ]),
        ]),
      };
    },
  },
  shoe('cloth-shoes', '繡花布鞋', 'embroidered cloth shoes', '#3a4a6b', '#e9b9b9', {
    profile: (k) => [
      circle(-36, 966, 4, { fill: k.c2, stroke: INK, width: 1 }),
      circle(-27, 969, 2.6, { fill: k.c2 }),
      circle(-43, 971, 2.4, { fill: k.c2 }),
    ],
    mouth: 9,
    sole: 5,
    soleColor: '#f3efe4',
    extra: (k, x) =>
      k.rear
        ? []
        : [
            circle(x, 968, 3.6, { fill: k.c2, stroke: INK, width: 1 }),
            circle(x - 6, 971, 2.4, { fill: k.c2 }),
            circle(x + 6, 971, 2.4, { fill: k.c2 }),
          ],
  }),
  shoe(
    'cloud-boots',
    '雲頭靴（古裝）',
    'ancient Chinese cloth boots with upturned toes and white soles',
    '#2a2a30',
    '#f3efe4',
    {
      shaft: 800,
      ease: 6,
      sole: 9,
      soleColor: '#f3efe4',
      profile: (k) => [cloth('M-46 974C-66 976 -70 958 -58 952Q-60 964 -44 960Z', k.c)],
    },
  ),
  shoe('rain-boots', '雨鞋', 'rubber rain boots', '#f0c03a', '#f0c03a', {
    profile: () => [
      path('M-6 816V884', { stroke: '#ffffff', width: 5, opacity: 0.55, cap: 'round' }),
    ],
    shaft: 790,
    ease: 9,
    toe: 'chunky',
    sole: 7,
    extra: (_k, _x, _w, l) => {
      const [a] = l.at(0.74);
      return [
        path(`M${a - 12} 816V884`, { stroke: '#ffffff', width: 5, opacity: 0.55, cap: 'round' }),
      ];
    },
  }),
  shoe('slippers', '拖鞋', 'house slippers', '#a9b3a4', '#a9b3a4', {
    mouth: 6,
    toe: 'chunky',
    sole: 5,
    soleColor: '#e9e3d4',
  }),
];

export const GARMENTS: readonly Garment[] = [
  ...TOPS,
  ...DRESSES,
  ...BOTTOMS,
  ...OUTERS,
  ...LEGWEAR,
  ...SHOES,
];
export const GARMENT_BY_ID: ReadonlyMap<string, Garment> = new Map(GARMENTS.map((g) => [g.id, g]));
export const garmentsOf = (slot: Slot): Garment[] => GARMENTS.filter((g) => g.slot === slot);
export const hipLine = Y.hip;
