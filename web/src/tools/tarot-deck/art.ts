import { PICTURE_SERIF, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  circle,
  fitSize,
  line,
  linear,
  mix,
  path,
  polygon,
  rect,
  shadow,
  star,
  text,
} from '@/core/vector/kit';
import { type Drawn, SPREADS, type Style, type TarotDoc } from './model';
import { type Ink, inks, SH, SW, scene, skyOf } from './scenes';

export const CW = 400;
export const CH = 680;
export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
interface Frame {
  paper: string;
  edge: string;
  plate: string;
  letter: string;
}
const frameOf = (style: Style, c: Ink): Frame =>
  style === 'woodcut'
    ? { paper: '#e4d6b2', edge: c.ink, plate: c.sky, letter: c.ink }
    : style === 'gilded'
      ? { paper: '#0b0f20', edge: c.ink, plate: '#141a33', letter: c.gold }
      : { paper: '#fbf4e2', edge: c.ink, plate: c.gold, letter: c.ink };

/** 正面（400 × 680） */
export function cardShapes(d: TarotDoc, index: number, images: Images = new Map()): Shape[] {
  const card = d.cards[index]!;
  const c = inks(d.style, d.accent);
  const f = frameOf(d.style, c);
  const [x, y] = [(CW - SW) / 2, 92];
  const bitmap = card.image ? images.get(card.image.id) : undefined;
  let art: Shape;
  if (bitmap) {
    const k = Math.max(SW / bitmap.width, SH / bitmap.height);
    art = {
      type: 'image',
      source: bitmap,
      x,
      y,
      w: SW,
      h: SH,
      crop: {
        x: (bitmap.width - SW / k) / 2,
        y: (bitmap.height - SH / k) / 2,
        w: SW / k,
        h: SH / k,
      },
    };
  } else
    art = {
      type: 'group',
      x: CW / 2,
      y: y + SH / 2,
      clip: `M${-SW / 2} ${-SH / 2}h${SW}v${SH}h${-SW}Z`,
      items: [
        rect(-SW / 2, -SH / 2, SW, SH, {
          fill:
            d.style === 'painted'
              ? linear(
                  0,
                  -SH / 2,
                  0,
                  SH / 2,
                  [0, skyOf(index, d.style, c)],
                  [1, mix(skyOf(index, d.style, c), '#fff3d6', 0.45)],
                )
              : c.sky,
        }),
        ...scene(index, d.style, c),
      ],
    };
  const number = card.number.trim();
  const name = card.name.trim();
  const corner = (cx: number, cy: number): Shape[] => [
    path(polygon(star(cx, cy, 11, 4, 0.35)), { fill: f.edge }),
    circle(cx, cy, 2.6, { fill: f.paper }),
  ];
  return [
    rect(0, 0, CW, CH, { fill: f.paper, radius: 22 }),
    rect(12, 12, CW - 24, CH - 24, { stroke: f.edge, width: 3, radius: 14 }),
    rect(20, 20, CW - 40, CH - 40, { stroke: f.edge, width: 1.2, radius: 9 }),
    art,
    rect(x, y, SW, SH, { stroke: f.edge, width: 4 }),
    ...[36, CW - 36].flatMap((cx) => [36, CH - 36].flatMap((cy) => corner(cx, cy))),
    ...(number
      ? [
          text(number, CW / 2, 57, fitSize(number, 38, 220), {
            anchor: 'middle' as const,
            weight: 700,
            family: PICTURE_SERIF,
            fill: f.letter,
          }),
        ]
      : []),
    rect(x, 552, SW, 72, { fill: f.plate, stroke: f.edge, width: 3, radius: 6 }),
    text(name, CW / 2, 588, fitSize(name, 40, SW - 36), {
      anchor: 'middle',
      weight: 700,
      family: PICTURE_SERIF,
      fill: f.letter,
    }),
  ];
}
/** 牌背：上下顛倒看起來一樣 */
export function backShapes(d: TarotDoc): Shape[] {
  const c = inks(d.style, d.accent);
  const f = frameOf(d.style, c);
  const deep = d.style === 'woodcut' ? c.red : d.style === 'gilded' ? c.sky : c.blue;
  const ink = d.style === 'woodcut' ? c.sky : d.style === 'gilded' ? c.ink : c.gold;
  const half: Shape[] = [
    path(
      Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        const r = i % 2 ? 118 : 146;
        return `M${(Math.cos(a) * 76).toFixed(1)} ${(Math.sin(a) * 76).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
      }).join(''),
      { stroke: ink, width: 3, cap: 'round' },
    ),
    path('M-52 -196A54 54 0 1 0 52 -196A42 42 0 1 1 -52 -196Z', { fill: ink }),
    path(polygon(star(0, -232, 20, 8, 0.42)), { fill: ink }),
    ...[-118, 118].flatMap((x) => [
      path(polygon(star(x, -250, 15, 4, 0.3)), { fill: ink }),
      circle(x, -196, 4, { fill: ink }),
      circle(x, -160, 2.6, { fill: ink }),
    ]),
  ];
  return [
    rect(0, 0, CW, CH, { fill: f.paper, radius: 22 }),
    rect(16, 16, CW - 32, CH - 32, { fill: deep, stroke: f.edge, width: 3, radius: 12 }),
    rect(28, 28, CW - 56, CH - 56, { stroke: ink, width: 1.6, radius: 7 }),
    { type: 'group', x: CW / 2, y: CH / 2, items: half },
    { type: 'group', x: CW / 2, y: CH / 2, rotate: 180, items: half },
    {
      type: 'group',
      x: CW / 2,
      y: CH / 2,
      items: [
        circle(0, 0, 64, { fill: deep, stroke: ink, width: 4 }),
        path('M-46 0C-24 -31 24 -31 46 0C24 31 -24 31 -46 0Z', { stroke: ink, width: 4 }),
        circle(0, 0, 17, { fill: ink }),
        circle(0, 0, 7, { fill: deep }),
      ],
    },
  ];
}
export const cardPicture = (d: TarotDoc, i: number, images?: Images): Picture => ({
  width: CW,
  height: CH,
  items: cardShapes(d, i, images),
});
export const backPicture = (d: TarotDoc): Picture => ({
  width: CW,
  height: CH,
  items: backShapes(d),
});

/** 整副牌一覽 */
export function deckPicture(d: TarotDoc, images?: Images): Picture {
  const k = 0.42;
  const [w, h, gap, cols] = [CW * k, CH * k, 18, 6];
  const all = [...d.cards.map((_, i) => cardShapes(d, i, images)), backShapes(d)];
  const rows = Math.ceil(all.length / cols);
  return {
    width: cols * (w + gap) + gap,
    height: rows * (h + gap) + gap,
    background: '#2a2730',
    items: all.map((items, i) => ({
      type: 'group' as const,
      x: gap + (i % cols) * (w + gap),
      y: gap + Math.floor(i / cols) * (h + gap),
      scale: k,
      items,
    })),
  };
}

/** 牌陣：每張牌的左上角（以牌寬 1、牌高 1.7 計） */
const PLACES: Record<TarotDoc['spread'], readonly (readonly [number, number])[]> = {
  one: [[0, 0]],
  three: [
    [0, 0],
    [1.28, 0],
    [2.56, 0],
  ],
  choice: [
    [1.92, 1.25],
    [0.64, 0.62],
    [0, 0],
    [3.2, 0.62],
    [3.84, 0],
  ],
  cross: [
    [1.28, 2.36],
    [0, 2.36],
    [1.28, 4.72],
    [1.28, 0],
    [2.56, 2.36],
  ],
};
/** covered：第幾張開始還蓋著 */
export function spreadPicture(d: TarotDoc, images?: Images, covered = 99): Picture {
  const list = d.drawn.slice(0, SPREADS[d.spread]);
  /* 二選一的五張左右拉開，字才不會撞在一起 */
  const spots: (readonly [number, number])[] =
    d.spread === 'choice'
      ? [
          [2.56, 1.18],
          [1.28, 2.36],
          [0, 0],
          [3.84, 2.36],
          [5.12, 0],
        ]
      : [...PLACES[d.spread]];
  const w = d.spread === 'one' ? 320 : 240;
  const k = w / CW;
  const h = CH * k;
  const pad = 64;
  const top = d.title.trim() ? 118 : pad;
  const note = 92;
  const maxX = Math.max(...spots.map((p) => p[0]));
  const maxY = Math.max(...spots.map((p) => p[1]));
  /* y 的 2.36 格＝一張牌加說明 */
  const rowH = (h + note + 16) / 2.36;
  const width = Math.max(520, pad * 2 + (maxX + 1) * w);
  const height = top + maxY * rowH + h + note + 40;
  const c = inks('gilded', d.accent);
  const left = (width - (maxX + 1) * w) / 2;
  const items: Shape[] = [
    rect(0, 0, width, height, { fill: '#241a2b' }),
    rect(18, 18, width - 36, height - 36, { stroke: alphaGold(d.accent), width: 2, radius: 10 }),
  ];
  const title = d.title.trim();
  if (title)
    items.push(
      text(title, width / 2, 66, fitSize(title, 34, width - 120), {
        anchor: 'middle',
        weight: 700,
        family: PICTURE_SERIF,
        fill: c.gold,
      }),
      line(width / 2 - 60, 94, width / 2 + 60, 94, { stroke: d.accent, width: 2 }),
    );
  const places = d.places[d.spread].split('\n');
  list.forEach((one: Drawn, i) => {
    const [px, py] = spots[i]!;
    const x = left + px * w;
    const y = top + py * rowH;
    const card = d.cards[one.card]!;
    const shown = i < covered;
    items.push(...shadow(x, y, w, h, { opacity: 0.5, radius: 13 }), {
      type: 'group',
      x: x + w / 2,
      y: y + h / 2,
      rotate: shown && one.reversed ? 180 : 0,
      items: [
        {
          type: 'group',
          x: -w / 2,
          y: -h / 2,
          scale: k,
          items: shown ? cardShapes(d, one.card, images) : backShapes(d),
        },
      ],
    });
    const where = places[i]?.trim() || `第 ${i + 1} 張`;
    items.push(
      text(where, x + w / 2, y + h + 22, fitSize(where, 20, w * 1.2), {
        anchor: 'middle',
        weight: 700,
        fill: c.gold,
      }),
    );
    if (!shown) return;
    const say = `${one.reversed ? '逆位' : '正位'}・${one.reversed ? card.down : card.up}`;
    wrapEstimated(say, 16, w * 1.18)
      .slice(0, 3)
      .forEach((t, n) => {
        items.push(
          text(t, x + w / 2, y + h + 47 + n * 21, 16, { anchor: 'middle', fill: '#e9dfe8' }),
        );
      });
  });
  return { width, height, items };
}
const alphaGold = (accent: string) => mix(accent, '#241a2b', 0.45);

/** 翻牌：蓋著 0.5 秒 → 翻 0.7 秒 → 停 1.6 秒；背景透明 */
export const FLIP = 2.8;
export function flipPicture(d: TarotDoc, one: Drawn, t: number, images?: Images): Picture {
  const p = Math.min(1, Math.max(0, (t - 0.5) / 0.7));
  const ease = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
  const turn = Math.cos(ease * Math.PI);
  const sx = Math.max(0.02, Math.abs(turn));
  const lift = Math.sin(ease * Math.PI) * 14;
  const front = turn < 0;
  const [W, H] = [460, 730];
  return {
    width: W,
    height: H,
    items: [
      {
        type: 'group',
        x: W / 2,
        y: H / 2 - lift,
        scale: sx,
        stretch: 1 / sx,
        items: [
          {
            type: 'group',
            rotate: front && one.reversed ? 180 : 0,
            items: [
              {
                type: 'group',
                x: -CW / 2,
                y: -CH / 2,
                items: front ? cardShapes(d, one.card, images) : backShapes(d),
              },
            ],
          },
        ],
      },
    ],
  };
}
