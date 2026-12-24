/** 10 種樣子：底、字的顏色、題號、每一題的框。每一種都是一組參數加一個畫底的函式 */
import { PICTURE_FONT, PICTURE_MONO, PICTURE_SERIF, type Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  mix,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { HAND_FONT } from '@/core/vector/paper';
import type { LookId } from './model';

export type Layout = 'list' | 'chat' | 'cards';
export interface Look {
  label: string;
  layout: Layout;
  ink: string;
  soft: string;
  accent: string;
  /** 回答的字型、題目的字型 */
  family: string;
  qFamily: string;
  qWeight: number;
  /** 左右留白 */
  margin: number;
  back: (w: number, h: number, accent: string) => Shape[];
  /** 題號 */
  mark: (n: number, x: number, y: number, s: number, accent: string) => Shape[];
  /** 每一題的框（list 與 cards） */
  box?: (x: number, y: number, w: number, h: number, i: number, accent: string) => Shape[];
  /** 框裡的留白 */
  pad: number;
  /** 沒寫答案時畫的線 */
  rule: string;
  /** 照片的外框 */
  photo: 'round' | 'square' | 'tilt' | 'arch';
  /** 標題小字 */
  over: string;
  head: 'left' | 'center' | 'band';
}
const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
const badge =
  (shape: 'circle' | 'square' | 'plain', prefix = ''): Look['mark'] =>
  (n, x, y, s, c) => [
    ...(shape === 'circle'
      ? [circle(x + s * 0.7, y, s * 0.72, { fill: c })]
      : shape === 'square'
        ? [rect(x, y - s * 0.62, s * 1.4, s * 1.24, { fill: c, radius: 4 })]
        : []),
    text(`${prefix}${n}`, x + s * 0.7, y + 1, s * (prefix ? 0.68 : 0.74), {
      anchor: 'middle',
      weight: 800,
      fill: shape === 'plain' ? c : '#ffffff',
    }),
  ];

export const LOOKS: Readonly<Record<LookId, Look>> = {
  note: {
    label: '筆記本',
    layout: 'list',
    ink: '#3a3540',
    soft: '#8b8392',
    accent: '#d3566f',
    family: HAND,
    qFamily: HAND,
    qWeight: 700,
    margin: 120,
    pad: 0,
    rule: '#c9d4e6',
    photo: 'tilt',
    over: 'Q & A',
    head: 'left',
    mark: badge('circle'),
    back: (w, h, c) => {
      const list: Shape[] = [rect(0, 0, w, h, { fill: '#fdfbf4' })];
      let d = '';
      for (let y = 48; y < h; y += 48) d += `M0 ${y}H${w}`;
      list.push(path(d, { stroke: '#dbe5f1', width: 1.6 }));
      list.push(line(84, 0, 84, h, { stroke: alpha(c, 0.45), width: 2.4 }));
      let holes = '';
      for (let y = 70; y < h - 30; y += 104)
        holes += `M26 ${y}a15 15 0 1 0 30 0a15 15 0 1 0 -30 0z`;
      list.push(path(holes, { fill: '#cfcabf' }), path(holes, { stroke: '#b9b3a6', width: 1.5 }));
      return list;
    },
  },
  file: {
    label: '調查檔案',
    layout: 'list',
    ink: '#2e2a24',
    soft: '#7d705c',
    accent: '#a5352a',
    family: PICTURE_SERIF,
    qFamily: PICTURE_SERIF,
    qWeight: 700,
    margin: 96,
    pad: 0,
    rule: '#b8a88a',
    photo: 'square',
    over: '訪談紀錄　CONFIDENTIAL',
    head: 'left',
    mark: badge('square'),
    back: (w, h, c) => [
      rect(0, 0, w, h, { fill: '#d9c7a0' }),
      ...paperGrain(w, h, 'qa-file', { amount: 0.8 }),
      rect(36, 48, w - 72, h - 88, { fill: '#000000', opacity: 0.12 }),
      rect(30, 40, w - 60, h - 80, { fill: '#f6efdf' }),
      ...paperGrain(w, h, 'qa-file2', { amount: 0.4 }),
      line(56, 66, w - 56, 66, { stroke: '#8d7a5a', width: 3 }),
      line(56, 74, w - 56, 74, { stroke: '#8d7a5a', width: 1 }),
      {
        type: 'group',
        x: w - 210,
        y: h - 120,
        rotate: -13,
        opacity: 0.32,
        items: [
          rect(-120, -38, 240, 76, { stroke: c, width: 6, radius: 6 }),
          text('機密', 0, 2, 50, { anchor: 'middle', weight: 800, fill: c, family: PICTURE_SERIF }),
        ],
      },
      path(`M${w - 150} 18v70a16 16 0 0 0 32 0v-84a11 11 0 0 0 -22 0v78`, {
        stroke: '#7f8894',
        width: 5,
        cap: 'round',
      }),
    ],
  },
  magazine: {
    label: '雜誌訪談',
    layout: 'list',
    ink: '#181818',
    soft: '#777777',
    accent: '#e0402c',
    family: PICTURE_SERIF,
    qFamily: PICTURE_FONT,
    qWeight: 800,
    margin: 84,
    pad: 0,
    rule: '#d5d5d5',
    photo: 'square',
    over: 'INTERVIEW',
    head: 'band',
    mark: badge('plain', 'Q'),
    back: (w, h, c) => [
      rect(0, 0, w, h, { fill: '#ffffff' }),
      rect(0, 0, 28, h, { fill: c }),
      line(w - 40, 60, w - 40, h - 60, { stroke: '#e6e6e6', width: 2 }),
    ],
  },
  chat: {
    label: '聊天訊息',
    layout: 'chat',
    ink: '#1f2a33',
    soft: '#5d7383',
    accent: '#5bb974',
    family: PICTURE_FONT,
    qFamily: PICTURE_FONT,
    qWeight: 500,
    margin: 48,
    pad: 26,
    rule: 'rgba(0,0,0,0.18)',
    photo: 'round',
    over: '',
    head: 'center',
    mark: () => [],
    back: (w, h) => {
      const r = createRandom('chat');
      const dots = Array.from({ length: Math.round((w * h) / 26000) }, () => {
        const [x, y, s] = [r.next() * w, r.next() * h, r.range(5, 13)];
        return r.next() < 0.5
          ? circle(x, y, s, { stroke: '#ffffff', width: 2, opacity: 0.35 })
          : path(polygon(star(x, y, s, 4, 0.35)), { fill: '#ffffff', opacity: 0.3 });
      });
      return [
        rect(0, 0, w, h, { fill: linear(0, 0, 0, h, [0, '#a9cbdd'], [1, '#c4d9e2']) }),
        ...dots,
      ];
    },
  },
  sticker: {
    label: '可愛貼紙',
    layout: 'list',
    ink: '#5b4456',
    soft: '#b08aa4',
    accent: '#f07ba5',
    family: PICTURE_FONT,
    qFamily: PICTURE_FONT,
    qWeight: 800,
    margin: 76,
    pad: 30,
    rule: '#f2c6d8',
    photo: 'round',
    over: 'ONE QUESTION, ONE ANSWER',
    head: 'center',
    mark: (n, x, y, s, c) => [
      path(polygon(star(x + s * 0.72, y, s * 0.98, 5, 0.62)), {
        fill: c,
        stroke: c,
        width: 8,
        join: 'round',
      }),
      text(String(n), x + s * 0.72, y + 2, s * 0.68, {
        anchor: 'middle',
        weight: 800,
        fill: '#ffffff',
      }),
    ],
    box: (x, y, w, h, i, c) => [
      rect(x + 5, y + 8, w, h, { fill: alpha(c, 0.2), radius: 30 }),
      rect(x, y, w, h, {
        fill: '#ffffff',
        stroke: i % 2 ? '#f5c4d6' : '#c9d8f5',
        width: 4,
        radius: 30,
      }),
    ],
    back: (w, h, c) => {
      const list: Shape[] = [rect(0, 0, w, h, { fill: mix(c, '#ffffff', 0.84) })];
      let d = '';
      const s = 60;
      for (let y = 0; y < h; y += s)
        for (let x = (y / s) % 2 ? s : 0; x < w; x += s * 2) d += `M${x} ${y}h${s}v${s}h${-s}z`;
      list.push(path(d, { fill: c, opacity: 0.08 }));
      return list;
    },
  },
  night: {
    label: '星空',
    layout: 'list',
    ink: '#eef2ff',
    soft: '#9fb0dd',
    accent: '#f3cf7a',
    family: PICTURE_SERIF,
    qFamily: PICTURE_SERIF,
    qWeight: 700,
    margin: 100,
    pad: 0,
    rule: 'rgba(190,205,255,0.32)',
    photo: 'round',
    over: '✦',
    head: 'center',
    mark: (n, x, y, s, c) => [
      path(polygon(star(x + s * 0.7, y, s * 0.95, 4, 0.55)), {
        fill: alpha(c, 0.18),
        stroke: c,
        width: 2,
      }),
      text(String(n), x + s * 0.7, y + 1, s * 0.6, { anchor: 'middle', weight: 700, fill: c }),
    ],
    back: (w, h, c) => {
      const r = createRandom('qa-night');
      return [
        rect(0, 0, w, h, {
          fill: linear(0, 0, 0, h, [0, '#0e1536'], [0.6, '#232a5e'], [1, '#43386f']),
        }),
        ...Array.from({ length: Math.round((w * h) / 9000) }, () => {
          const [x, y] = [r.next() * w, r.next() * h];
          return circle(x, y, r.range(0.8, 2.6), { fill: '#ffffff', opacity: r.range(0.2, 0.9) });
        }),
        circle(w - 130, 130, 54, { fill: c, opacity: 0.9 }),
        circle(w - 108, 116, 50, { fill: '#121a3f' }),
      ];
    },
  },
  cards: {
    label: '問答卡',
    layout: 'cards',
    ink: '#24303a',
    soft: '#6d7d88',
    accent: '#2f8f83',
    family: PICTURE_FONT,
    qFamily: PICTURE_FONT,
    qWeight: 800,
    margin: 56,
    pad: 28,
    rule: '#cbd6d8',
    photo: 'square',
    over: 'QUESTION CARDS',
    head: 'band',
    mark: badge('square'),
    box: (x, y, w, h, _i, c) => [
      rect(x + 4, y + 7, w, h, { fill: '#20303a', opacity: 0.16, radius: 14 }),
      rect(x, y, w, h, { fill: '#ffffff', radius: 14 }),
      path(`M${x} ${y + 14}a14 14 0 0 1 14 -14h${w - 28}a14 14 0 0 1 14 14z`, { fill: c }),
    ],
    back: (w, h, c) => {
      const list: Shape[] = [rect(0, 0, w, h, { fill: mix(c, '#f4f4ee', 0.82) })];
      let d = '';
      for (let x = -h; x < w; x += 46) d += `M${x} ${h}L${x + h} 0`;
      list.push(path(d, { stroke: c, width: 10, opacity: 0.06 }));
      return list;
    },
  },
  typed: {
    label: '打字稿',
    layout: 'list',
    ink: '#29282c',
    soft: '#77747a',
    accent: '#8c2f2f',
    family: PICTURE_MONO,
    qFamily: PICTURE_MONO,
    qWeight: 700,
    margin: 110,
    pad: 0,
    rule: '#bdb9b0',
    photo: 'square',
    over: '－ 1 －',
    head: 'center',
    mark: badge('plain', 'Q'),
    back: (w, h) => [
      rect(0, 0, w, h, { fill: '#efece4' }),
      ...paperGrain(w, h, 'qa-typed', { color: '#6d6a62', amount: 1.2 }),
      rect(0, 0, w, h, {
        fill: radial(
          w / 2,
          h / 2,
          Math.hypot(w, h) * 0.6,
          [0, 'rgba(120,100,60,0)'],
          [0.75, 'rgba(120,100,60,0.03)'],
          [1, 'rgba(120,100,60,0.22)'],
        ),
      }),
      ...[0.2, 0.52, 0.84].map((k) => circle(38, h * k, 14, { fill: '#c9c4b8' })),
    ],
  },
  game: {
    label: '遊戲視窗',
    layout: 'list',
    ink: '#f4f6ff',
    soft: '#a9b8ec',
    accent: '#ffd24a',
    family: PICTURE_FONT,
    qFamily: PICTURE_FONT,
    qWeight: 800,
    margin: 64,
    pad: 30,
    rule: 'rgba(255,255,255,0.28)',
    photo: 'square',
    over: 'STATUS',
    head: 'left',
    mark: (n, x, y, s, c) => [
      path(`M${x + 2} ${y - s * 0.46}l${s * 0.7} ${s * 0.46}l${-s * 0.7} ${s * 0.46}z`, {
        fill: c,
      }),
      text(String(n), x + s * 0.92, y + 1, s * 0.66, { weight: 800, fill: c }),
    ],
    box: (x, y, w, h) => [
      rect(x, y, w, h, { fill: '#05081c', radius: 12 }),
      rect(x + 4, y + 4, w - 8, h - 8, {
        fill: linear(0, y, 0, y + h, [0, '#2b3d9c'], [1, '#161f5c']),
        stroke: '#eef1ff',
        width: 4,
        radius: 9,
      }),
    ],
    back: (w, h) => {
      const list: Shape[] = [rect(0, 0, w, h, { fill: '#0d1230' })];
      let d = '';
      for (let y = 0; y < h; y += 32)
        for (let x = (y / 32) % 2 ? 32 : 0; x < w; x += 64) d += `M${x} ${y}h32v32h-32z`;
      list.push(path(d, { fill: '#141b45' }));
      return list;
    },
  },
  gothic: {
    label: '古書',
    layout: 'list',
    ink: '#33241c',
    soft: '#8d7358',
    accent: '#7c1f2c',
    family: PICTURE_SERIF,
    qFamily: PICTURE_SERIF,
    qWeight: 800,
    margin: 130,
    pad: 0,
    rule: '#c3ab84',
    photo: 'arch',
    over: '❦',
    head: 'center',
    mark: (n, x, y, s, c) => [
      path(
        `M${x + s * 0.7} ${y - s * 0.92}l${s * 0.86} ${s * 0.92}l${-s * 0.86} ${s * 0.92}l${-s * 0.86} ${-s * 0.92}z`,
        { fill: c },
      ),
      text(String(n), x + s * 0.7, y + 1, s * 0.62, {
        anchor: 'middle',
        weight: 700,
        fill: '#f6e8c8',
        family: PICTURE_SERIF,
      }),
    ],
    back: (w, h, c) => {
      const corner = (x: number, y: number, a: number, b: number): Shape => ({
        type: 'group',
        x,
        y,
        mirror: a < 0,
        rotate: b < 0 ? (a < 0 ? 90 : -90) : 0,
        items: [
          path(
            'M0 0H120M0 0V120M14 14H96M14 14V96M14 60C44 58 58 44 60 14M24 84C54 82 82 54 84 24',
            { stroke: c, width: 3.4 },
          ),
          circle(62, 62, 6, { fill: c }),
          circle(96, 14, 4, { fill: c }),
          circle(14, 96, 4, { fill: c }),
        ],
      });
      return [
        rect(0, 0, w, h, { fill: '#e8d6ae' }),
        ...paperGrain(w, h, 'qa-gothic', { amount: 1 }),
        rect(0, 0, w, h, {
          fill: radial(
            w / 2,
            h / 2,
            Math.hypot(w, h) * 0.58,
            [0, 'rgba(96,52,20,0)'],
            [0.7, 'rgba(96,52,20,0.05)'],
            [1, 'rgba(70,34,12,0.5)'],
          ),
        }),
        rect(44, 44, w - 88, h - 88, { stroke: c, width: 2.4 }),
        rect(54, 54, w - 108, h - 108, { stroke: c, width: 1 }),
        corner(44, 44, 1, 1),
        corner(w - 44, 44, -1, 1),
        corner(44, h - 44, 1, -1),
        corner(w - 44, h - 44, -1, -1),
      ];
    },
  },
};
