import {
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { twinkle } from '@/core/vector/charms';
import { emblem } from '@/core/vector/emblems';
import { heroine } from '@/core/vector/heroine';
import {
  type Bitmap,
  circle,
  createRandom,
  fitSize,
  lightness,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { CardDoc, Frame } from './model';

export const CARD_W = 750;
export const CARD_H = 1050;
export const RADIUS = 38;
/** 「圖的左右、上下」100 是框的 60% */
export const PLACE = 100 / 0.6;
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 每種卡框放圖的範圍 */
export const WINDOW: Record<Frame, Box> = {
  classic: { x: 48, y: 124, w: 654, h: 500 },
  full: { x: 0, y: 0, w: CARD_W, h: CARD_H },
  royal: { x: 34, y: 34, w: 682, h: 982 },
  tech: { x: 40, y: 100, w: 670, h: 590 },
  retro: { x: 78, y: 142, w: 594, h: 452 },
  idol: { x: 26, y: 26, w: 698, h: 998 },
};
export const roundBox = ({ x, y, w, h }: Box, r: number): string =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
export const CARD_PATH = roundBox({ x: 0, y: 0, w: CARD_W, h: CARD_H }, RADIUS);
const onDark = (c: string) => (lightness(c) < 0.6 ? '#ffffff' : '#1e1b22');

/** 圖的後面：放射的光 */
function burst(d: CardDoc, b: Box): Shape[] {
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h * 0.42];
  const R = Math.hypot(b.w, b.h);
  let rays = '';
  for (let i = 0; i < 18; i++) {
    const [a0, a1] = [(i / 18) * Math.PI * 2, ((i + 0.5) / 18) * Math.PI * 2];
    rays += `M${num(cx)} ${num(cy)}L${num(cx + Math.cos(a0) * R)} ${num(cy + Math.sin(a0) * R)}L${num(cx + Math.cos(a1) * R)} ${num(cy + Math.sin(a1) * R)}Z`;
  }
  const r = createRandom(`burst-${d.seed}`);
  return [
    rect(b.x, b.y, b.w, b.h, {
      fill: radial(
        cx,
        cy,
        R * 0.62,
        [0, mix(d.color, '#ffffff', 0.62)],
        [0.5, mix(d.color, '#ffffff', 0.16)],
        [1, mix(d.color, '#000000', 0.4)],
      ),
    }),
    path(rays, { fill: '#ffffff', opacity: 0.1 }),
    ...Array.from({ length: 16 }, () =>
      twinkle(b.x + r.range(0, b.w), b.y + r.range(0, b.h), r.range(8, 26), '#ffffff', 0.7),
    ),
  ];
}
const windowPath = (b: Box) => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`;
/** 圖放在框裡的哪裡 */
export function imageBox(d: CardDoc, size: { width: number; height: number }): Box {
  const b = WINDOW[d.frame];
  const cover = Math.max(b.w / size.width, b.h / size.height) * (d.zoom / 100);
  const [w, h] = [size.width * cover, size.height * cover];
  return {
    x: b.x + (b.w - w) / 2 + (d.px / PLACE) * b.w,
    y: b.y + (b.h - h) / 2 + (d.py / PLACE) * b.h,
    w,
    h,
  };
}
/** 只有圖（沒有放圖時是範例的角色），後面是透明的 */
function figure(d: CardDoc, img: Bitmap | null): Shape[] {
  const b = WINDOW[d.frame];
  if (img) return [{ type: 'image', source: img.source, ...imageBox(d, img) }];
  if (d.image) return [];
  const tall = b.h > b.w * 1.2;
  const k = ((tall ? b.w * 1.02 : b.h * 0.92) / 700) * (d.zoom / 100);
  return [
    {
      type: 'group',
      x: b.x + b.w / 2 + k * 20 + (d.px / 100) * b.w * 0.6,
      y: b.y + (tall ? b.h * 0.47 : b.h * 0.6) + (d.py / 100) * b.h * 0.6,
      scale: k,
      items: heroine({
        hair: 'long',
        hairColor: '#2f2a4d',
        main: mix(d.color, '#ffffff', 0.22),
        sub: d.sub2,
        charm: 'moon',
        weapon: 'book',
      }),
    },
  ];
}
const artShapes = (d: CardDoc, img: Bitmap | null, b: Box): Shape[] => [
  { type: 'group', clip: windowPath(b), items: [...burst(d, b), ...figure(d, img)] },
];
const stars = (
  d: CardDoc,
  x: number,
  y: number,
  size: number,
  step: number,
  fill: string,
  edge: string,
): Shape[] =>
  Array.from({ length: d.stars }, (_, i) =>
    path(polygon(star(x + i * step, y, size, 5, 0.45)), {
      fill,
      stroke: edge,
      width: size * 0.16,
      join: 'round',
    }),
  );
/** 描邊的字 */
function bold(
  t: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  edge: string,
  o: Parameters<typeof text>[4] = {},
): Shape[] {
  const p = { weight: 900, ...o };
  return [
    text(t, x, y, size, { ...p, fill: edge, stroke: edge, width: size * 0.2, join: 'round' }),
    text(t, x, y, size, { ...p, fill }),
  ];
}
/** 金屬漸層 */
const metal = (c: string, x1: number, y1: number, x2: number, y2: number) =>
  linear(
    x1,
    y1,
    x2,
    y2,
    [0, mix(c, '#ffffff', 0.55)],
    [0.28, c],
    [0.5, mix(c, '#ffffff', 0.75)],
    [0.72, mix(c, '#3a2408', 0.35)],
    [1, mix(c, '#ffffff', 0.4)],
  );
/** 招式與說明，回傳畫到哪裡 */
function moves(
  d: CardDoc,
  x: number,
  y: number,
  w: number,
  ink: string,
  soft: string,
  family = PICTURE_FONT,
): Shape[] {
  const out: Shape[] = [];
  let at = y;
  for (const m of d.moves) {
    if (!m.name.trim()) continue;
    const lines = wrapEstimated(m.text.trim(), 21, w).slice(0, 2);
    out.push(
      text(m.name, x, at, fitSize(m.name, 31, w * 0.7), { weight: 900, fill: ink, family }),
      text(m.power, x + w, at, fitSize(m.power, 36, w * 0.25), {
        weight: 900,
        anchor: 'end',
        fill: ink,
        family,
      }),
      ...lines.map((l, i) => text(l, x, at + 36 + i * 29, 21, { fill: soft, family })),
    );
    at += 48 + lines.length * 29 + 10;
  }
  return out;
}
/** 有多高（放得下兩個招式的框要多大） */
const movesHeight = (d: CardDoc, w: number): number =>
  d.moves.reduce(
    (s, m) =>
      m.name.trim() ? s + 58 + wrapEstimated(m.text.trim(), 21, w).slice(0, 2).length * 29 : s,
    0,
  );

const DRAW: Record<Frame, (d: CardDoc, art: Shape[]) => Shape[]> = {
  classic(d, art) {
    const b = WINDOW.classic;
    const pale = mix(d.color, '#ffffff', 0.86);
    return [
      rect(0, 0, CARD_W, CARD_H, { fill: metal(d.sub2, 0, 0, CARD_W, CARD_H) }),
      path(roundBox({ x: 24, y: 24, w: 702, h: 1002 }, 22), {
        fill: linear(0, 0, 0, CARD_H, [0, d.color], [1, mix(d.color, '#000000', 0.45)]),
      }),
      ...art,
      rect(b.x, b.y, b.w, b.h, { stroke: metal2(d.sub2), width: 8 }),
      text(d.name, 52, 74, fitSize(d.name, 46, 420), { weight: 900, fill: onDark(d.color) }),
      ...(d.hp.trim()
        ? [text(`SAN ${d.hp}`, 612, 76, 34, { anchor: 'end', weight: 900, fill: d.sub2 })]
        : []),
      circle(662, 74, 34, { fill: d.sub2 }),
      emblem(d.mark, 662, 74, 46, { fill: d.color }),
      rect(b.x + 22, 604, b.w - 44, 42, { fill: metal(d.sub2, 0, 604, 700, 646), radius: 6 }),
      text(d.sub, CARD_W / 2, 625, fitSize(d.sub, 24, 560), {
        anchor: 'middle',
        weight: 700,
        fill: '#241a08',
      }),
      path(roundBox({ x: 48, y: 666, w: 654, h: 336 }, 14), { fill: pale }),
      ...moves(d, 76, 706, 598, '#1e1b22', '#4c4652'),
      ...flavor(d, 76, 936, 598, '#6a6270'),
      ...foot(d, 76, 982, 598, '#1e1b22'),
      ...bold(d.rarity, 74, 166, 62, d.sub2, mix(d.color, '#000000', 0.5), {
        family: PICTURE_SERIF,
      }),
      ...stars(d, 82, 224, 17, 38, d.sub2, mix(d.color, '#000000', 0.5)),
    ];
  },
  full(d, art) {
    const h = movesHeight(d, 630);
    const top = 940 - h;
    return [
      ...art,
      rect(0, top - 230, CARD_W, CARD_H - top + 230, {
        fill: linear(
          0,
          top - 230,
          0,
          CARD_H,
          [0, `${d.color}00`],
          [0.36, `${mix(d.color, '#000000', 0.55)}d0`],
          [1, mix(d.color, '#000000', 0.75)],
        ),
      }),
      rect(0, 0, CARD_W, 180, {
        fill: linear(0, 0, 0, 180, [0, `${mix(d.color, '#000000', 0.6)}cc`], [1, `${d.color}00`]),
      }),
      ...bold(
        d.name,
        60,
        top - 74,
        fitSize(d.name, 74, 620),
        '#ffffff',
        mix(d.color, '#000000', 0.6),
      ),
      text(d.sub, 62, top - 136, fitSize(d.sub, 26, 560), { weight: 700, fill: d.sub2 }),
      ...moves(d, 60, top, 630, '#ffffff', '#dcd8e2'),
      ...flavor(d, 60, 966, 630, '#c8c2d2'),
      ...foot(d, 60, 1008, 630, '#ffffff'),
      ...bold(d.rarity, 54, 74, 78, d.sub2, mix(d.color, '#000000', 0.6), {
        family: PICTURE_SERIF,
      }),
      ...stars(d, 64, 138, 18, 40, d.sub2, mix(d.color, '#000000', 0.6)),
      emblem(d.mark, 676, 78, 84, { fill: d.sub2 }),
      path(CARD_PATH, { stroke: d.sub2, width: 14 }),
    ];
  },
  royal(d, art) {
    const h = movesHeight(d, 560);
    const top = 902 - h;
    const gold = metal(d.sub2, 0, 0, CARD_W, CARD_H);
    const dark = mix(d.color, '#000000', 0.62);
    const corner = (x: number, y: number, sx: number, sy: number): Shape => ({
      type: 'group',
      x,
      y,
      rotate: sx * sy > 0 ? (sx > 0 ? 0 : 180) : sx > 0 ? -90 : 90,
      items: [
        path('M0 0H150C110 14 96 34 60 30C70 50 44 60 30 60C34 96 14 110 0 150Z', {
          fill: gold,
          stroke: dark,
          width: 3,
        }),
        path('M16 16H92M16 16V92', { stroke: dark, width: 3 }),
        circle(34, 34, 11, { fill: d.color, stroke: dark, width: 3 }),
      ],
    });
    return [
      rect(0, 0, CARD_W, CARD_H, { fill: dark }),
      ...art,
      path(roundBox({ x: 74, y: top - 128, w: 602, h: 1132 - top }, 20), {
        fill: dark,
        opacity: 0.82,
        stroke: d.sub2,
        width: 4,
      }),
      path(`M100 ${top - 34}H650`, { stroke: d.sub2, width: 2 }),
      text(d.name, CARD_W / 2, top - 70, fitSize(d.name, 54, 480), {
        anchor: 'middle',
        weight: 900,
        fill: '#ffffff',
        family: PICTURE_SERIF,
      }),
      ...moves(d, 96, top, 558, '#ffffff', '#ddd6ea', PICTURE_SERIF),
      ...flavor(d, 96, 930, 558, '#c4bad6'),
      ...foot(d, 96, 972, 558, d.sub2),
      ...framed(d.sub2),
      corner(26, 26, 1, 1),
      corner(CARD_W - 26, 26, -1, 1),
      corner(CARD_W - 26, CARD_H - 26, -1, -1),
      corner(26, CARD_H - 26, 1, -1),
      path(roundBox({ x: 235, y: 22, w: 280, h: 96 }, 24), {
        fill: dark,
        stroke: d.sub2,
        width: 5,
      }),
      text(d.rarity, CARD_W / 2, 68, fitSize(d.rarity, 68, 240), {
        anchor: 'middle',
        weight: 900,
        fill: d.sub2,
        family: PICTURE_SERIF,
      }),
      ...stars(d, CARD_W / 2 - ((d.stars - 1) * 42) / 2, 146, 19, 42, d.sub2, dark),
      circle(112, top - 122, 46, { fill: dark, stroke: d.sub2, width: 5 }),
      emblem(d.mark, 112, top - 122, 62, { fill: d.sub2 }),
      ...(d.sub.trim()
        ? [
            path(ribbon(CARD_W / 2, top - 128, 400, 46), {
              fill: d.sub2,
              stroke: dark,
              width: 4,
              join: 'round',
            }),
            text(d.sub, CARD_W / 2, top - 128, fitSize(d.sub, 24, 320), {
              anchor: 'middle',
              weight: 700,
              fill: onDark(d.sub2),
            }),
          ]
        : []),
    ];
  },
  tech(d, art) {
    const b = WINDOW.tech;
    const dark = mix(d.color, '#0a0d14', 0.72);
    let grid = '';
    for (let x = 0; x < CARD_W; x += 25) grid += `M${x} 0V${CARD_H}`;
    for (let y = 0; y < CARD_H; y += 25) grid += `M0 ${y}H${CARD_W}`;
    const cut = `M${b.x + 40} ${b.y}H${b.x + b.w}V${b.y + b.h - 60}L${b.x + b.w - 60} ${b.y + b.h}H${b.x}V${b.y + 40}Z`;
    return [
      rect(0, 0, CARD_W, CARD_H, { fill: dark }),
      path(grid, { stroke: d.sub2, width: 1, opacity: 0.14 }),
      { type: 'group', clip: cut, items: art },
      path(cut, { stroke: d.sub2, width: 5 }),
      path(
        `M${b.x - 14} ${b.y + 90}V${b.y + 34}L${b.x + 34} ${b.y - 14}H${b.x + 190}M${b.x + b.w + 14} ${b.y + b.h - 150}V${b.y + b.h - 54}L${b.x + b.w - 54} ${b.y + b.h + 14}H${b.x + b.w - 220}`,
        { stroke: d.sub2, width: 3, opacity: 0.8 },
      ),
      path('M40 34H470L440 84H40Z', { fill: d.sub2 }),
      text(d.name, 60, 60, fitSize(d.name, 40, 360), { weight: 900, fill: onDark(d.sub2) }),
      text(d.rarity, 706, 62, 54, { anchor: 'end', weight: 900, fill: d.sub2 }),
      path(`M40 ${b.y + b.h - 58}H330L300 ${b.y + b.h - 8}H40Z`, { fill: dark, opacity: 0.86 }),
      text(d.sub, 56, b.y + b.h - 33, fitSize(d.sub, 24, 230), { weight: 700, fill: d.sub2 }),
      ...stars(d, 420, b.y + b.h + 26, 12, 28, d.sub2, dark),
      ...moves(d, 48, 754, 654, '#ffffff', '#b9c4cf'),
      ...flavor(d, 48, 966, 654, '#8a97a5'),
      ...foot(d, 48, 1010, 654, d.sub2),
      emblem(d.mark, 76, b.y + b.h + 28, 40, { fill: d.sub2 }),
    ];
  },
  retro(d, art) {
    const b = WINDOW.retro;
    const paper = '#f3e6c8';
    const ink = '#33231a';
    return [
      rect(0, 0, CARD_W, CARD_H, { fill: mix(d.color, '#6b3d1e', 0.4) }),
      path(roundBox({ x: 30, y: 30, w: 690, h: 990 }, 16), { fill: paper }),
      path(roundBox({ x: 44, y: 44, w: 662, h: 962 }, 10), { stroke: d.color, width: 4 }),
      path(roundBox({ x: 54, y: 54, w: 642, h: 942 }, 6), { stroke: d.color, width: 1.5 }),
      ...art,
      rect(b.x, b.y, b.w, b.h, { fill: '#c98f3c', opacity: 0.14 }),
      rect(b.x, b.y, b.w, b.h, { stroke: ink, width: 5 }),
      text(d.name, CARD_W / 2, 98, fitSize(d.name, 50, 400), {
        anchor: 'middle',
        weight: 900,
        fill: ink,
        family: PICTURE_SERIF,
      }),
      emblem(d.mark, 108, 98, 52, { fill: d.color }),
      text(d.rarity, 672, 98, fitSize(d.rarity, 44, 110), {
        anchor: 'end',
        weight: 900,
        fill: d.color,
        family: PICTURE_SERIF,
      }),
      text(d.sub, CARD_W / 2, 630, fitSize(d.sub, 27, 560), {
        anchor: 'middle',
        weight: 700,
        fill: d.color,
        family: PICTURE_SERIF,
      }),
      path('M90 660H660', { stroke: ink, width: 2 }),
      ...moves(d, 90, 702, 570, ink, '#5d4a3c', PICTURE_SERIF),
      ...flavor(d, 90, 930, 570, '#7b6551'),
      ...foot(d, 90, 972, 570, ink),
      ...stars(d, b.x + 26, b.y + 28, 14, 32, d.sub2, ink),
    ];
  },
  idol(d, art) {
    const pale = mix(d.color, '#ffffff', 0.8);
    const h = movesHeight(d, 590);
    const top = 896 - h;
    const r = createRandom(`idol-${d.seed}`);
    return [
      rect(0, 0, CARD_W, CARD_H, {
        fill: linear(
          0,
          0,
          CARD_W,
          CARD_H,
          [0, pale],
          [0.5, mix(d.sub2, '#ffffff', 0.6)],
          [1, pale],
        ),
      }),
      { type: 'group', clip: roundBox(WINDOW.idol, 26), items: art },
      path(roundBox(WINDOW.idol, 26), { stroke: '#ffffff', width: 8 }),
      ...Array.from({ length: 11 }, (_, i) => {
        const side = i % 2 ? CARD_W - 28 : 28;
        return path(
          polygon(
            star(side + r.signed() * 14, 60 + i * 92, r.range(14, 28), 5, 0.5, r.range(0, 72)),
          ),
          { fill: i % 3 ? d.sub2 : '#ffffff', stroke: '#ffffff', width: 5, join: 'round' },
        );
      }),
      path(roundBox({ x: 60, y: top - 46, w: 630, h: 1010 - top + 30 }, 30), {
        fill: '#ffffff',
        opacity: 0.86,
      }),
      path(ribbon(CARD_W / 2, top - 74, 520, 84), {
        fill: d.color,
        stroke: '#ffffff',
        width: 6,
        join: 'round',
      }),
      text(d.name, CARD_W / 2, top - 74, fitSize(d.name, 50, 400), {
        anchor: 'middle',
        weight: 900,
        fill: onDark(d.color),
      }),
      ...bold(d.sub, CARD_W / 2, top - 142, fitSize(d.sub, 27, 540), d.color, '#ffffff', {
        anchor: 'middle',
      }),
      ...moves(d, 80, top + 4, 590, mix(d.color, '#000000', 0.35), '#5b5360'),
      ...flavor(d, 80, 936, 590, '#7c7484'),
      ...foot(d, 80, 974, 590, mix(d.color, '#000000', 0.2)),
      ...bold(d.rarity, 66, 86, 78, d.sub2, '#ffffff'),
      ...bold(d.rarity, 66, 86, 78, mix(d.color, '#ffffff', 0.1), '#ffffff'),
      ...stars(d, 78, 156, 19, 42, d.sub2, '#ffffff'),
    ];
  },
};
const metal2 = (c: string) => mix(c, '#5a3a10', 0.18);
/** 金框：外亮內暗的幾條線（線不能用漸層） */
const framed = (c: string): Shape[] => [
  path(roundBox({ x: 11, y: 11, w: CARD_W - 22, h: CARD_H - 22 }, 30), {
    stroke: mix(c, '#4a2d08', 0.35),
    width: 22,
  }),
  path(roundBox({ x: 10, y: 10, w: CARD_W - 20, h: CARD_H - 20 }, 31), { stroke: c, width: 14 }),
  path(roundBox({ x: 8, y: 8, w: CARD_W - 16, h: CARD_H - 16 }, 32), {
    stroke: mix(c, '#ffffff', 0.55),
    width: 4,
  }),
];
const ribbon = (x: number, y: number, w: number, h: number): string => {
  const [a, b] = [w / 2, h / 2];
  const pts: Pt[] = [
    [x - a, y - b],
    [x + a, y - b],
    [x + a - 26, y],
    [x + a, y + b],
    [x - a, y + b],
    [x - a + 26, y],
  ];
  return polygon(pts);
};
const flavor = (d: CardDoc, x: number, y: number, w: number, fill: string): Shape[] =>
  d.flavor.trim()
    ? [
        text(d.flavor.trim(), x, y, fitSize(d.flavor.trim(), 20, w), {
          fill,
          family: PICTURE_SERIF,
        }),
      ]
    : [];
const foot = (d: CardDoc, x: number, y: number, w: number, fill: string): Shape[] => [
  text(d.serial, x, y, 19, { fill, weight: 700, opacity: 0.85 }),
  text(d.backTitle, x + w, y, 17, { fill, anchor: 'end', opacity: 0.7 }),
];

const EMPTY_MOVE = { name: '', power: '', text: '' };
function card(d: CardDoc, art: Shape[]): Picture {
  const v: CardDoc = d.text ? d : { ...d, moves: [EMPTY_MOVE, EMPTY_MOVE], flavor: '' };
  return {
    width: CARD_W,
    height: CARD_H,
    items: [{ type: 'group', clip: CARD_PATH, items: DRAW[d.frame](v, art) }],
  };
}
/** 正面（還沒貼閃膜） */
export const frontPicture = (d: CardDoc, img: Bitmap | null): Picture =>
  card(d, artShapes(d, img, WINDOW[d.frame]));
/** 放圖的地方換成一個顏色：白的減黑的，就是圖沒被框和字蓋住的地方 */
export const windowPicture = (d: CardDoc, fill: string): Picture => {
  const b = WINDOW[d.frame];
  return card(d, [rect(b.x, b.y, b.w, b.h, { fill })]);
};
export const figurePicture = (d: CardDoc, img: Bitmap | null): Picture => ({
  width: CARD_W,
  height: CARD_H,
  items: [{ type: 'group', clip: windowPath(WINDOW[d.frame]), items: figure(d, img) }],
});
export function backPicture(d: CardDoc): Picture {
  const dark = mix(d.color, '#000000', 0.35);
  let net = '';
  for (let i = -20; i < 40; i++)
    net += `M${i * 40} 0L${i * 40 + CARD_H} ${CARD_H}M${i * 40} ${CARD_H}L${i * 40 + CARD_H} 0`;
  const [cx, cy] = [CARD_W / 2, CARD_H / 2];
  return {
    width: CARD_W,
    height: CARD_H,
    items: [
      {
        type: 'group',
        clip: CARD_PATH,
        items: [
          rect(0, 0, CARD_W, CARD_H, {
            fill: radial(cx, cy, 700, [0, mix(d.color, '#ffffff', 0.2)], [1, dark]),
          }),
          path(net, { stroke: d.sub2, width: 2, opacity: 0.28 }),
          ...framed(d.sub2),
          path(roundBox({ x: 40, y: 40, w: CARD_W - 80, h: CARD_H - 80 }, 18), {
            stroke: d.sub2,
            width: 3,
          }),
          circle(cx, cy, 214, { fill: dark, stroke: d.sub2, width: 10 }),
          circle(cx, cy, 190, { stroke: d.sub2, width: 2 }),
          ...Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return path(
              polygon(
                star(cx + Math.cos(a) * 250, cy + Math.sin(a) * 250, i % 2 ? 8 : 15, 4, 0.35),
              ),
              { fill: d.sub2 },
            );
          }),
          emblem(d.mark, cx, cy, 230, { fill: d.sub2 }),
          text(d.backTitle, cx, 900, fitSize(d.backTitle, 46, 560), {
            anchor: 'middle',
            weight: 900,
            fill: d.sub2,
            family: PICTURE_SERIF,
          }),
          {
            type: 'group',
            x: cx,
            y: cy,
            rotate: 180,
            items: [
              text(d.backTitle, 0, 375, fitSize(d.backTitle, 46, 560), {
                anchor: 'middle',
                weight: 900,
                fill: d.sub2,
                family: PICTURE_SERIF,
              }),
            ],
          },
        ],
      },
    ],
  };
}
