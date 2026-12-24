/** 可以放的東西：每一種用零件拼。位置以一格為單位，(0,0) 是左上角，正面朝 y 大的那邊（畫面左下） */
import { type Builder, paint } from './build';
import type { Paint } from './paint';

export const THING_GROUPS = ['nature', 'house', 'wall', 'room', 'town', 'relic', 'people'] as const;
export type ThingGroup = (typeof THING_GROUPS)[number];
export interface Thing {
  label: string;
  group: ThingGroup;
  /** 佔幾格 */
  w: number;
  h: number;
  /** 可以選的顏色（沒有＝只有一種） */
  colors?: readonly string[];
  build: (b: Builder, color: string, season: Season) => void;
}
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];
export const LEAF: Record<Season, readonly string[]> = {
  spring: ['#86a84c', '#9ab85a', '#74994a'],
  summer: ['#5b8a43', '#6c9a48', '#4d7c42'],
  autumn: ['#c9803a', '#b9552f', '#d3a244'],
  winter: ['#dfe9ee', '#cfdde6', '#e9f0f2'],
};
export const NEEDLE: Record<Season, string> = {
  spring: '#4f7d52',
  summer: '#3f6e4b',
  autumn: '#4a6f48',
  winter: '#b9cfd4',
};
const WOOD = '#9a6a43';
const DARKWOOD = '#6e4730';
const STONE = '#a7a19a';
const IRON = '#565b68';
const GOLD = '#e0b04a';
const ROOFS = ['#b5563f', '#4f7a8c', '#6b5b8a', '#7a8b52', '#c88a3c', '#8c4a5a'];
const CLOTHS = [
  '#c8503f',
  '#3f7fae',
  '#5a9a5c',
  '#d9a53a',
  '#8a5aa8',
  '#e8e0d0',
  '#3a4256',
  '#d98aa4',
];

const wood = paint(WOOD, 'boards');
const dark = paint(DARKWOOD);
const darkBoards = paint(DARKWOOD, 'boards');
const stone = paint(STONE, 'stone');
const plainStone = paint(STONE);
const iron = paint(IRON, 'metal');
const gold = paint(GOLD, 'metal');
const bark = paint('#7a5338', 'bark', '#7a5338', { bare: true });
const lit = paint('#ffd98a', 'window', '#7a5a34', { glow: true });
const glass = paint('#ffcf7a', 'window', '#fff', { glow: true });
const white = paint('#efe7d8');
const leaf = (hex: string, other = '#f4e3a0'): Paint => paint(hex, 'leaf', other, { bare: true });

/** 牆上的窗：外框＋玻璃 */
function pane(
  b: Builder,
  side: 's' | 'e' | 'n' | 'w',
  wall: number,
  at: number,
  z: number,
  wide = 0.34,
  tall = 0.42,
  frame = dark,
) {
  b.on(side, wall, at, z - 0.05, wide + 0.12, tall + 0.1, frame, 0.04);
  b.on(side, wall, at, z, wide, tall, lit, 0.06);
}
function door(
  b: Builder,
  side: 's' | 'e' | 'n' | 'w',
  wall: number,
  at: number,
  color = '#7a4a30',
  tall = 0.9,
) {
  b.on(side, wall, at, 0, 0.56, tall + 0.07, dark, 0.04);
  b.on(side, wall, at, 0, 0.44, tall, paint(color, 'boards'), 0.07);
}
function flowers(
  b: Builder,
  color: string,
  z: number,
  x0 = 0.1,
  y0 = 0.1,
  x1 = 0.9,
  y1 = 0.9,
  n = 9,
) {
  const p = paint(color);
  for (let i = 0; i < n; i++) {
    const x = x0 + b.rnd(i * 3) * (x1 - x0);
    const y = y0 + b.rnd(i * 3 + 1) * (y1 - y0);
    const k = z + 0.12 + b.rnd(i * 3 + 2) * 0.12;
    b.ball(x, y, k, 0.075, 0.075, 0.075, p);
  }
}
function person(
  b: Builder,
  color: string,
  o: {
    skin?: string;
    hair?: string;
    hat?: 'wizard' | 'helm' | 'hood' | 'straw' | 'crown';
    cape?: boolean;
    robe?: boolean;
  } = {},
) {
  const [x, y] = [0.5, 0.5];
  const cloth = paint(color);
  const skin = paint(o.skin ?? '#f2c9a0');
  const hair = paint(
    o.hair ?? ['#5a3a2a', '#2e2a35', '#b5793a', '#8a4a3a'][Math.floor(b.rnd(1) * 4)]!,
  );
  if (o.robe) b.cone(x, y, 0, 0.72, 0.26, 0.15, cloth);
  else {
    b.box(x - 0.13, y - 0.07, 0, x - 0.01, y + 0.08, 0.3, paint('#4a4256'));
    b.box(x + 0.02, y - 0.07, 0, x + 0.14, y + 0.08, 0.3, paint('#4a4256'));
    b.box(x - 0.16, y - 0.1, 0.28, x + 0.17, y + 0.11, 0.72, cloth);
  }
  b.box(x - 0.24, y - 0.06, 0.34, x - 0.16, y + 0.07, 0.68, cloth);
  b.box(x + 0.17, y - 0.06, 0.34, x + 0.25, y + 0.07, 0.68, cloth);
  if (o.cape) b.box(x - 0.2, y - 0.17, 0.14, x + 0.21, y - 0.1, 0.72, paint('#a83a3f'));
  b.ball(x, y, 0.94, 0.2, 0.19, 0.22, skin);
  if (o.hat === 'wizard') {
    b.cone(x, y, 1.02, 1.07, 0.33, 0.31, cloth).cone(x, y, 1.05, 1.56, 0.2, 0.01, cloth);
  } else if (o.hat === 'helm') b.ball(x, y - 0.01, 0.99, 0.225, 0.215, 0.22, iron);
  else if (o.hat === 'hood') b.ball(x, y - 0.045, 0.98, 0.235, 0.215, 0.25, cloth);
  else if (o.hat === 'straw') b.cone(x, y, 1.03, 1.2, 0.36, 0.08, paint('#dcb865'));
  else b.ball(x, y - 0.05, 1.01, 0.22, 0.2, 0.2, hair);
  if (o.hat === 'crown') b.cone(x, y, 1.12, 1.26, 0.13, 0.17, gold);
}
/** 掛著布的攤位 */
function awning(b: Builder, color: string, w: number) {
  const cloth = paint(color, 'stripes', '#f3ead8');
  for (const x of [0.08, w - 0.08])
    for (const y of [0.12, 0.88]) b.box(x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, 1.35, dark);
  b.box(0.05, 0.25, 0, w - 0.05, 0.85, 0.52, wood);
  for (let i = 0; i < w * 4; i++) {
    const c = ['#d2553f', '#e2a13a', '#7ba14c', '#b9557a', '#e9dcb4'][Math.floor(b.rnd(i) * 5)]!;
    b.ball(
      0.2 + ((i + 0.5) * (w - 0.4)) / (w * 4),
      0.45 + b.rnd(i + 20) * 0.25,
      0.58,
      0.09,
      0.09,
      0.09,
      paint(c),
    );
  }
  b.roof(-0.04, -0.06, 1.3, w + 0.04, 1.08, 1.75, 'x', cloth);
}
function house(
  b: Builder,
  color: string,
  w: number,
  h: number,
  tall: number,
  wall: Paint,
  season: Season,
) {
  const roof = season === 'winter' ? paint('#e6eef3', 'roof') : paint(color, 'roof');
  const m = 0.12;
  b.box(m - 0.05, m - 0.05, 0, w - m + 0.05, h - m + 0.05, 0.14, stone);
  b.box(m, m, 0.1, w - m, h - m, tall, wall);
  b.roof(-0.06, -0.06, tall - 0.04, w + 0.06, h + 0.06, tall + h * 0.52, 'x', roof);
  door(b, 's', h - m, w / 2);
  if (w > 1.5)
    for (const x of [w / 2 - 0.62, w / 2 + 0.62]) if (x > 0.35) pane(b, 's', h - m, x, 0.55);
  if (tall > 2) for (const x of [0.5, w / 2, w - 0.5]) pane(b, 's', h - m, x, 1.45);
  for (let y = 0.55; y < h - 0.3; y += 0.8) {
    pane(b, 'e', w - m, y, 0.55);
    pane(b, 'w', m, y, 0.55);
    if (tall > 2) {
      pane(b, 'e', w - m, y, 1.45);
      pane(b, 'w', m, y, 1.45);
    }
  }
  pane(b, 'n', m, w / 2, 0.55);
  b.box(
    w * 0.72,
    h * 0.26,
    tall,
    w * 0.72 + 0.24,
    h * 0.26 + 0.24,
    tall + h * 0.56,
    paint('#8d6a5e', 'brick', '#b7a79a'),
  );
  b.fire(w * 0.72 + 0.12, h * 0.26 + 0.12, tall + h * 0.58, 1, 'smoke');
  b.lamp(w / 2, h + 0.2, 0.9, 1.8);
}

const T = (
  label: string,
  group: ThingGroup,
  build: Thing['build'],
  more: { size?: [number, number]; colors?: readonly string[] } = {},
): Thing => ({
  label,
  group,
  w: more.size?.[0] ?? 1,
  h: more.size?.[1] ?? 1,
  colors: more.colors,
  build,
});

export const THING = {
  tree: T('大樹', 'nature', (b, _, s) => {
    const p = LEAF[s];
    b.cone(0.5, 0.5, 0, 0.95, 0.14, 0.09, bark);
    const k = 0.85 + b.rnd(1) * 0.3;
    const c = (i: number) =>
      leaf(p[Math.floor(b.rnd(i) * 3)]!, s === 'winter' ? '#ffffff' : '#e9dc8a');
    b.ball(0.5, 0.5, 1.45 * k, 0.6, 0.6, 0.55, c(2));
    b.ball(0.2, 0.7, 1.2 * k, 0.4, 0.4, 0.36, c(3));
    b.ball(0.8, 0.4, 1.25 * k, 0.4, 0.38, 0.36, c(4));
    b.ball(0.45, 0.45, 1.9 * k, 0.4, 0.4, 0.36, c(5));
  }),
  pine: T('松樹', 'nature', (b, _, s) => {
    const p = paint(NEEDLE[s], 'needle', '#fff', { bare: true });
    const k = 0.85 + b.rnd(1) * 0.35;
    b.cone(0.5, 0.5, 0, 0.4, 0.11, 0.09, bark);
    b.cone(0.5, 0.5, 0.3 * k, 1.15 * k, 0.56, 0.12, p);
    b.cone(0.5, 0.5, 0.85 * k, 1.65 * k, 0.44, 0.08, p);
    b.cone(0.5, 0.5, 1.35 * k, 2.25 * k, 0.32, 0.01, p);
  }),
  sakura: T(
    '花樹',
    'nature',
    (b, c) => {
      b.cone(0.5, 0.5, 0, 0.9, 0.15, 0.08, bark);
      b.cone(0.32, 0.6, 0.6, 1.2, 0.07, 0.05, bark);
      const p = leaf(c, '#ffffff');
      b.ball(0.5, 0.45, 1.5, 0.66, 0.62, 0.42, p);
      b.ball(0.12, 0.72, 1.25, 0.42, 0.42, 0.32, p);
      b.ball(0.9, 0.35, 1.3, 0.42, 0.4, 0.32, p);
      b.ball(0.5, 0.4, 1.85, 0.4, 0.4, 0.28, p);
    },
    { colors: ['#eda9bd', '#f6d8e0', '#c88ad0', '#e8786a', '#f0d070'] },
  ),
  palm: T('椰子樹', 'nature', (b) => {
    for (let i = 0; i < 6; i++)
      b.cone(0.5 + i * 0.035, 0.5 - i * 0.02, i * 0.3, i * 0.3 + 0.32, 0.1, 0.085, bark);
    const p = leaf('#6f9a45', '#a9c25a');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283 + 0.3;
      b.ball(
        0.7 + Math.cos(a) * 0.4,
        0.38 + Math.sin(a) * 0.4,
        1.8,
        0.12 + Math.abs(Math.cos(a)) * 0.34,
        0.12 + Math.abs(Math.sin(a)) * 0.34,
        0.09,
        p,
      );
    }
    b.ball(0.7, 0.38, 1.86, 0.2, 0.2, 0.12, p);
    b.ball(0.64, 0.5, 1.68, 0.08, 0.08, 0.08, paint('#8a5a38'));
  }),
  bare: T('枯樹', 'nature', (b) => {
    const p = paint('#75604f', 'bark');
    b.cone(0.5, 0.5, 0, 1.1, 0.15, 0.07, p);
    for (const [dx, dy, z] of [
      [0.07, 0.04, 0.8],
      [-0.06, 0.05, 0.95],
      [0.03, -0.07, 0.7],
      [-0.04, -0.03, 1.05],
    ] as const)
      for (let i = 0; i < 5; i++)
        b.cone(
          0.5 + dx * (i + 1),
          0.5 + dy * (i + 1),
          z + i * 0.13,
          z + i * 0.13 + 0.16,
          0.05,
          0.035,
          p,
        );
  }),
  bamboo: T('竹子', 'nature', (b) => {
    const p = paint('#8fae58', 'log');
    const l = leaf('#6f9a48', '#c5d888');
    for (let i = 0; i < 6; i++) {
      const x = 0.15 + b.rnd(i) * 0.7;
      const y = 0.15 + b.rnd(i + 9) * 0.7;
      const h = 1.6 + b.rnd(i + 20) * 0.9;
      b.cone(x, y, 0, h, 0.055, 0.04, p);
      b.ball(x, y, h, 0.2, 0.16, 0.13, l).ball(x + 0.08, y + 0.05, h - 0.4, 0.15, 0.13, 0.08, l);
    }
  }),
  bush: T('灌木', 'nature', (b, _, s) => {
    const p = leaf(LEAF[s][1]!, s === 'spring' ? '#f0b3c8' : '#e9dc8a');
    b.ball(0.5, 0.5, 0.2, 0.42, 0.4, 0.34, p).ball(0.25, 0.62, 0.15, 0.25, 0.25, 0.24, p);
  }),
  flowers: T(
    '花叢',
    'nature',
    (b, c) => {
      b.ball(0.5, 0.5, 0, 0.46, 0.44, 0.17, leaf('#7a9c4a', '#a9c25a'));
      flowers(b, c, 0, 0.12, 0.12, 0.88, 0.88, 12);
    },
    { colors: ['#e46a6a', '#f0c84e', '#f6f0e4', '#b088dc', '#f09ab8', '#6aa0e0'] },
  ),
  reeds: T('蘆葦', 'nature', (b) => {
    for (let i = 0; i < 12; i++) {
      const [x, y, h] = [
        0.1 + b.rnd(i) * 0.8,
        0.1 + b.rnd(i + 20) * 0.8,
        0.5 + b.rnd(i + 40) * 0.5,
      ];
      b.cone(x, y, 0, h, 0.035, 0.025, paint('#a9ac5a', 'plain', '#fff', { bare: true }));
      if (i % 2) b.cone(x, y, h - 0.04, h + 0.16, 0.05, 0.045, paint('#7a5338'));
    }
  }),
  rock: T('石頭', 'nature', (b) => {
    b.ball(0.45, 0.5, 0.1, 0.36, 0.32, 0.36, paint('#98938f'));
    b.ball(0.75, 0.7, 0.04, 0.18, 0.17, 0.2, paint('#8b8684'));
  }),
  boulder: T(
    '大石頭',
    'nature',
    (b) => {
      b.ball(1, 1, 0.25, 0.82, 0.72, 0.95, paint('#98938f', 'stone'));
      b.ball(0.45, 1.4, 0.1, 0.4, 0.38, 0.5, paint('#8b8684'));
      b.ball(1.55, 0.6, 0.1, 0.36, 0.38, 0.46, paint('#a19c96'));
    },
    { size: [2, 2] },
  ),
  stump: T('樹樁', 'nature', (b) => {
    b.cone(0.5, 0.5, 0, 0.3, 0.32, 0.27, paint('#a87850', 'log'));
  }),
  log: T('倒下的木頭', 'nature', (b) => {
    b.ball(0.5, 0.5, 0.18, 0.62, 0.19, 0.18, bark).ball(
      0.7,
      0.42,
      0.34,
      0.12,
      0.1,
      0.06,
      leaf('#7a9c4a'),
    );
  }),
  mushroom: T(
    '蘑菇',
    'nature',
    (b, c) => {
      for (const [x, y, k] of [
        [0.4, 0.45, 1],
        [0.72, 0.68, 0.6],
        [0.68, 0.25, 0.5],
      ] as const) {
        b.cone(x, y, 0, 0.36 * k, 0.09 * k, 0.07 * k, white);
        b.ball(x, y, 0.36 * k, 0.29 * k, 0.29 * k, 0.21 * k, paint(c));
        b.ball(x + 0.1 * k, y + 0.12 * k, 0.47 * k, 0.06 * k, 0.06 * k, 0.06 * k, white);
      }
    },
    { colors: ['#cf4b3f', '#5a8ec9', '#a565c0', '#c99a4a'] },
  ),
  crystal: T(
    '水晶',
    'nature',
    (b, c) => {
      const p = paint(c, 'plain', '#fff', { glow: true });
      b.roof(0.32, 0.34, 0, 0.66, 0.68, 1.2, 'x', p, 1);
      b.roof(0.1, 0.55, 0, 0.36, 0.8, 0.66, 'x', p, 1).roof(
        0.62,
        0.18,
        0,
        0.88,
        0.42,
        0.78,
        'x',
        p,
        1,
      );
      b.lamp(0.5, 0.5, 0.6, 2.2, c);
    },
    { colors: ['#8ad4f0', '#c79af0', '#8ae8b0', '#f08aa8'] },
  ),
  lily: T('睡蓮', 'nature', (b) => {
    const p = paint('#6f9a4e');
    b.cone(0.32, 0.4, 0, 0.03, 0.2, 0.2, p)
      .cone(0.7, 0.62, 0, 0.03, 0.17, 0.17, p)
      .cone(0.62, 0.22, 0, 0.03, 0.12, 0.12, p);
    b.ball(0.33, 0.4, 0.09, 0.1, 0.1, 0.08, paint('#f3c0d2'));
  }),

  cottage: T(
    '小屋',
    'house',
    (b, c, s) => house(b, c, 2, 2, 1.35, paint('#e4d3b2', 'timber', '#7a5238'), s),
    { size: [2, 2], colors: ROOFS },
  ),
  house: T(
    '兩層樓房',
    'house',
    (b, c, s) => house(b, c, 3, 2, 2.3, paint('#dccaa8', 'timber', '#6e4730'), s),
    { size: [3, 2], colors: ROOFS },
  ),
  brickhouse: T(
    '磚房',
    'house',
    (b, c, s) => house(b, c, 2, 2, 2.3, paint('#b0604a', 'brick', '#cdb9a4'), s),
    { size: [2, 2], colors: ROOFS },
  ),
  cabin: T('木屋', 'house', (b, c, s) => house(b, c, 2, 2, 1.25, paint('#96683f', 'log'), s), {
    size: [2, 2],
    colors: ['#6e5a48', '#7a8b52', '#8c4a3a'],
  }),
  hut: T(
    '茅草屋',
    'house',
    (b) => {
      b.cone(1, 1, 0, 1.05, 0.78, 0.78, paint('#cdb28a', 'boards'));
      b.cone(1, 1, 0.95, 2.1, 1.05, 0.05, paint('#c9a653', 'thatch'));
      b.on('s', 1.72, 1, 0, 0.5, 0.82, dark, 0.09).on(
        's',
        1.72,
        1,
        0,
        0.38,
        0.74,
        paint('#4a3328'),
        0.12,
      );
      b.lamp(1, 2.1, 0.7, 1.6);
    },
    { size: [2, 2] },
  ),
  tower: T(
    '石塔',
    'house',
    (b, c, s) => {
      b.cone(1, 1, 0, 3.2, 0.82, 0.72, stone);
      b.cone(1, 1, 3.1, 3.35, 0.86, 0.88, plainStone);
      b.cone(
        1,
        1,
        3.3,
        4.7,
        0.95,
        0.02,
        s === 'winter' ? paint('#e6eef3', 'roof') : paint(c, 'roof'),
      );
      b.on('s', 1.76, 1, 0, 0.5, 0.86, dark, 0.08).on(
        's',
        1.76,
        1,
        0,
        0.38,
        0.78,
        paint('#7a4a30', 'boards'),
        0.11,
      );
      for (const z of [1.3, 2.3])
        b.on('s', 1.71, 1, z, 0.24, 0.42, lit, 0.08)
          .on('e', 1.71, 1, z + 0.3, 0.24, 0.42, lit, 0.08)
          .on('w', 0.29, 1, z, 0.24, 0.42, lit, 0.08);
      b.lamp(1, 2.1, 0.9, 1.8);
    },
    { size: [2, 2], colors: ROOFS },
  ),
  lighthouse: T(
    '燈塔',
    'house',
    (b, c) => {
      const p = paint(c);
      b.cone(1, 1, 0, 0.3, 0.86, 0.82, stone);
      for (let i = 0; i < 5; i++)
        b.cone(
          1,
          1,
          0.3 + i * 0.6,
          0.9 + i * 0.6,
          0.66 - i * 0.06,
          0.6 - i * 0.06,
          i % 2 ? white : p,
        );
      b.cone(1, 1, 3.3, 3.42, 0.55, 0.55, iron)
        .cone(1, 1, 3.42, 3.95, 0.28, 0.28, glass)
        .cone(1, 1, 3.95, 4.4, 0.4, 0.03, p);
      b.on('s', 1.62, 1, 0.3, 0.36, 0.66, dark, 0.08);
      b.lamp(1, 1, 3.6, 5, '#fff0b0').lamp(1, 1.9, 0.6, 3);
    },
    { size: [2, 2], colors: ['#c8503f', '#3f7fae', '#3a4256'] },
  ),
  windmill: T(
    '風車',
    'house',
    (b, c) => {
      b.cone(1, 1, 0, 2.6, 0.8, 0.52, paint('#ded3bd'));
      b.cone(1, 1, 2.55, 3.3, 0.62, 0.04, paint(c, 'roof'));
      b.on('s', 1.72, 1, 0, 0.42, 0.78, paint('#7a4a30', 'boards'), 0.08);
      b.box(0.94, 1.5, 2.35, 1.06, 1.8, 2.47, dark);
      const sail = paint('#f1e8d4', 'cloth');
      b.box(0.97, 1.76, 2.45, 1.03, 1.82, 3.7, dark).box(0.97, 1.76, 1.15, 1.03, 1.82, 2.4, dark);
      b.box(1.02, 1.77, 2.75, 1.3, 1.81, 3.65, sail).box(0.7, 1.77, 1.2, 0.98, 1.81, 2.1, sail);
      b.box(-0.24, 1.76, 2.38, 0.98, 1.82, 2.44, dark).box(
        1.02,
        1.76,
        2.38,
        2.24,
        1.82,
        2.44,
        dark,
      );
      b.box(1.3, 1.77, 2.12, 2.2, 1.81, 2.38, sail).box(-0.2, 1.77, 2.44, 0.7, 1.81, 2.7, sail);
    },
    { size: [2, 2], colors: ROOFS },
  ),
  stall: T('攤位', 'house', (b, c) => awning(b, c, 2), { size: [2, 1], colors: CLOTHS }),
  tent: T(
    '帳篷',
    'house',
    (b, c) => {
      b.roof(0.1, 0.1, 0, 1.9, 1.9, 1.5, 'y', paint(c, 'cloth'));
      b.box(0.96, 1.85, 0, 1.04, 1.93, 1.5, dark);
      b.roof(0.72, 1.86, 0, 1.28, 1.92, 0.95, 'y', paint('#3a2c30'));
      b.lamp(1, 1.9, 0.4, 1.6);
    },
    { size: [2, 2], colors: CLOTHS },
  ),

  shrine: T(
    '神社',
    'house',
    (b, c) => {
      b.box(0.1, 0.1, 0, 2.9, 1.9, 0.3, stone).box(1.05, 1.9, 0, 1.95, 2.0, 0.15, plainStone);
      b.box(0.45, 0.35, 0.3, 2.55, 1.4, 1.5, paint('#e9dfca', 'timber', c));
      for (const x of [0.35, 1.05, 1.95, 2.65])
        b.box(x - 0.06, 1.6, 0.3, x + 0.06, 1.72, 1.55, paint(c));
      b.on('s', 1.4, 1.5, 0.3, 0.8, 0.9, lit, 0.05);
      b.roof(-0.15, -0.1, 1.45, 3.15, 2.1, 2.6, 'x', paint('#56616b', 'roof'));
      b.box(-0.2, 0.92, 2.55, 3.2, 1.08, 2.68, paint(c));
      b.lamp(1.5, 1.8, 1, 2.4);
    },
    { size: [3, 2], colors: ['#b8402f', '#7a5238'] },
  ),

  stonewall: T('石牆', 'wall', (b) => {
    b.box(0, 0.3, 0, 1, 0.7, 0.85, stone).box(-0.02, 0.26, 0.85, 1.02, 0.74, 0.95, plainStone);
  }),
  battlement: T('城牆', 'wall', (b) => {
    b.box(0, 0.2, 0, 1, 0.8, 1.5, stone)
      .box(0, 0.62, 1.5, 0.32, 0.8, 1.8, plainStone)
      .box(0.6, 0.62, 1.5, 0.92, 0.8, 1.8, plainStone);
  }),
  roomwall: T(
    '房間的牆',
    'wall',
    (b, c) => {
      b.box(0, 0, 0, 1, 0.14, 2, paint(c, 'timber', '#7a5238'))
        .box(0, 0.13, 0, 1, 0.18, 0.3, darkBoards, true)
        .box(-0.01, -0.02, 1.98, 1.01, 0.18, 2.08, dark);
    },
    { colors: ['#e4d3b2', '#b9c6b4', '#c9a78c', '#9aa8bd', '#b98a8a', '#8a8390'] },
  ),
  cornerwall: T(
    '牆角',
    'wall',
    (b, c) => {
      const p = paint(c, 'timber', '#7a5238');
      b.box(0, 0, 0, 1, 0.14, 2, p)
        .box(0, 0, 0, 0.14, 1, 2, p)
        .box(0, 0.13, 0, 1, 0.18, 0.3, darkBoards, true)
        .box(0.13, 0, 0, 0.18, 1, 0.3, darkBoards, true);
      b.box(-0.01, -0.02, 1.98, 1.01, 0.18, 2.08, dark).box(
        -0.02,
        -0.02,
        1.98,
        0.18,
        1.01,
        2.08,
        dark,
      );
    },
    { colors: ['#e4d3b2', '#b9c6b4', '#c9a78c', '#9aa8bd', '#b98a8a', '#8a8390'] },
  ),
  windowwall: T(
    '有窗的牆',
    'wall',
    (b, c) => {
      b.box(0, 0, 0, 1, 0.14, 2, paint(c, 'plain'))
        .box(0, 0.13, 0, 1, 0.18, 0.3, darkBoards, true)
        .box(-0.01, -0.02, 1.98, 1.01, 0.18, 2.08, dark);
      b.on('s', 0.14, 0.5, 0.65, 0.7, 1, dark, 0.03).on(
        's',
        0.14,
        0.5,
        0.72,
        0.58,
        0.86,
        paint('#bfe2ea', 'window', '#fff', { glow: true }),
        0.05,
      );
      b.on('s', 0.14, 0.5, 0.72, 0.06, 0.86, dark, 0.07).box(
        0.12,
        0.13,
        0.58,
        0.88,
        0.28,
        0.65,
        wood,
      );
    },
    { colors: ['#e4d3b2', '#b9c6b4', '#c9a78c', '#9aa8bd', '#b98a8a', '#8a8390'] },
  ),
  brickwall: T('磚牆', 'wall', (b) => {
    b.box(0, 0, 0, 1, 0.2, 2, paint('#a9604a', 'brick', '#c3ae98')).box(
      -0.01,
      -0.02,
      1.98,
      1.01,
      0.22,
      2.08,
      plainStone,
    );
  }),
  doorway: T(
    '門',
    'wall',
    (b, c) => {
      b.box(0, 0, 0, 1, 0.14, 2, paint('#d9c6a2', 'plain')).box(
        -0.01,
        -0.02,
        1.98,
        1.01,
        0.18,
        2.08,
        dark,
      );
      b.on('s', 0.14, 0.5, 0, 0.78, 1.5, dark, 0.04).on(
        's',
        0.14,
        0.5,
        0,
        0.62,
        1.4,
        paint(c, 'boards'),
        0.07,
      );
      b.ball(0.7, 0.24, 0.7, 0.04, 0.04, 0.04, gold);
    },
    { colors: ['#8a5a38', '#4f6f86', '#7a3a3a', '#5a7a4a'] },
  ),
  gate: T(
    '拱門',
    'wall',
    (b) => {
      b.box(0, 0.25, 0, 0.35, 0.75, 2.2, stone)
        .box(1.65, 0.25, 0, 2, 0.75, 2.2, stone)
        .box(-0.05, 0.2, 2.05, 2.05, 0.8, 2.5, stone);
      b.box(0.35, 0.3, 1.8, 0.6, 0.7, 2.1, plainStone).box(
        1.4,
        0.3,
        1.8,
        1.65,
        0.7,
        2.1,
        plainStone,
      );
    },
    { size: [2, 1] },
  ),
  fence: T('木圍籬', 'wall', (b) => {
    for (const x of [0.12, 0.5, 0.88]) b.box(x - 0.05, 0.45, 0, x + 0.05, 0.55, 0.62, dark);
    b.box(0, 0.47, 0.2, 1, 0.53, 0.28, wood).box(0, 0.47, 0.42, 1, 0.53, 0.5, wood);
  }),
  hedge: T('樹籬', 'wall', (b, _, s) => {
    b.box(0, 0.24, 0, 1, 0.76, 0.6, paint(LEAF[s][0]!, 'leaf', '#e9dc8a'));
  }),
  stairs: T('階梯', 'wall', (b) => {
    for (let i = 0; i < 4; i++) b.box(0, 0, 0, 1, 1 - i * 0.25, 0.125 * (i + 1), plainStone);
  }),
  bridge: T('木橋', 'wall', (b) => {
    b.box(0, 0.06, 0.06, 1, 0.94, 0.16, paint('#a87850', 'boards'));
    for (const y of [0.04, 0.88]) {
      b.box(0, y, 0.42, 1, y + 0.08, 0.5, dark);
      for (const x of [0.1, 0.9]) b.box(x - 0.05, y, -0.5, x + 0.05, y + 0.08, 0.55, dark);
    }
  }),
  pier: T('棧橋', 'wall', (b) => {
    b.box(0, 0, 0.06, 1, 1, 0.18, paint('#a08060', 'planks'));
    for (const x of [0.1, 0.9])
      for (const y of [0.1, 0.9]) b.cone(x, y, -0.8, 0.24, 0.07, 0.07, dark);
  }),
  pillar: T('石柱', 'wall', (b) => {
    b.box(0.2, 0.2, 0, 0.8, 0.8, 0.2, plainStone)
      .cone(0.5, 0.5, 0.2, 2, 0.22, 0.19, paint('#cbc3b4', 'metal'))
      .box(0.22, 0.22, 2, 0.78, 0.78, 2.2, plainStone);
  }),
  ruin: T('斷掉的石柱', 'wall', (b) => {
    b.box(0.2, 0.2, 0, 0.8, 0.8, 0.2, plainStone).cone(
      0.5,
      0.5,
      0.2,
      0.75 + b.rnd(1) * 0.6,
      0.22,
      0.2,
      paint('#cbc3b4', 'metal'),
    );
    b.ball(0.85, 0.85, 0.06, 0.13, 0.12, 0.12, plainStone);
  }),

  table: T(
    '長桌',
    'room',
    (b) => {
      b.box(0.08, 0.12, 0.42, 1.92, 0.88, 0.52, paint('#b07a4a', 'planks'));
      for (const x of [0.2, 1.8])
        for (const y of [0.22, 0.78]) b.box(x - 0.05, y - 0.05, 0, x + 0.05, y + 0.05, 0.42, dark);
      b.cone(0.5, 0.45, 0.52, 0.68, 0.07, 0.07, paint('#d8a24a'))
        .cone(1.4, 0.6, 0.52, 0.55, 0.16, 0.16, white)
        .ball(1.4, 0.6, 0.6, 0.1, 0.1, 0.06, paint('#c86a3f'));
    },
    { size: [2, 1] },
  ),
  roundtable: T('圓桌', 'room', (b) => {
    b.cone(0.5, 0.5, 0, 0.44, 0.08, 0.08, dark).cone(
      0.5,
      0.5,
      0.42,
      0.52,
      0.42,
      0.42,
      paint('#b07a4a'),
    );
    b.cone(0.42, 0.42, 0.52, 0.66, 0.06, 0.07, white).cone(
      0.62,
      0.6,
      0.52,
      0.56,
      0.12,
      0.12,
      white,
    );
  }),
  chair: T(
    '椅子',
    'room',
    (b, c) => {
      b.box(0.28, 0.28, 0.24, 0.72, 0.72, 0.32, paint(c));
      for (const x of [0.32, 0.68])
        for (const y of [0.32, 0.68])
          b.box(x - 0.035, y - 0.035, 0, x + 0.035, y + 0.035, 0.25, dark);
      b.box(0.28, 0.26, 0.3, 0.72, 0.33, 0.78, dark);
    },
    { colors: ['#b07a4a', '#a83f3f', '#3f7f6a', '#3f5f8a'] },
  ),
  stool: T('凳子', 'room', (b) => {
    b.cone(0.5, 0.5, 0, 0.26, 0.13, 0.1, dark).cone(
      0.5,
      0.5,
      0.24,
      0.32,
      0.22,
      0.22,
      paint('#b07a4a'),
    );
  }),
  sofa: T(
    '沙發',
    'room',
    (b, c) => {
      const p = paint(c);
      b.box(0.06, 0.1, 0.06, 1.94, 0.9, 0.3, p)
        .box(0.06, 0.1, 0.3, 1.94, 0.32, 0.75, p)
        .box(0.06, 0.1, 0.3, 0.26, 0.9, 0.5, p)
        .box(1.74, 0.1, 0.3, 1.94, 0.9, 0.5, p);
      b.box(0.3, 0.34, 0.3, 0.98, 0.86, 0.38, p).box(1.02, 0.34, 0.3, 1.7, 0.86, 0.38, p);
    },
    { size: [2, 1], colors: CLOTHS },
  ),
  bed: T(
    '床',
    'room',
    (b, c) => {
      b.box(0.08, 0.05, 0, 0.92, 1.95, 0.26, darkBoards)
        .box(0.12, 0.1, 0.24, 0.88, 1.9, 0.38, white)
        .box(0.1, 0.62, 0.26, 0.9, 1.92, 0.44, paint(c, 'cloth'));
      b.box(0.2, 0.16, 0.36, 0.8, 0.48, 0.48, white).box(0.06, 0, 0, 0.94, 0.08, 0.8, darkBoards);
    },
    { size: [1, 2], colors: CLOTHS },
  ),
  bookshelf: T('書架', 'room', (b) => {
    b.box(0.04, 0.02, 0, 0.96, 0.36, 1.6, paint('#7a5034')).box(
      0.1,
      0.34,
      0.08,
      0.9,
      0.38,
      1.52,
      paint('#7a5034', 'books', '#b0684a'),
      true,
    );
    b.box(0.02, 0, 1.6, 0.98, 0.4, 1.68, dark);
  }),
  counter: T('櫃台', 'room', (b) => {
    b.box(0, 0.2, 0, 1, 0.8, 0.62, darkBoards).box(
      -0.02,
      0.14,
      0.62,
      1.02,
      0.86,
      0.72,
      paint('#b98a56'),
    );
  }),
  shelf: T('酒架', 'room', (b) => {
    b.box(0.03, 0.02, 0, 0.97, 0.3, 1.55, paint('#5f3f2c'));
    for (let k = 0; k < 3; k++) {
      b.box(0.03, 0.28, 0.25 + k * 0.42, 0.97, 0.46, 0.3 + k * 0.42, wood);
      for (let i = 0; i < 4; i++) {
        const c = ['#5a8a6a', '#a8503f', '#c99a3a', '#5a6a9a'][Math.floor(b.rnd(k * 9 + i) * 4)]!;
        b.cone(
          0.16 + i * 0.22,
          0.38,
          0.3 + k * 0.42,
          0.5 + k * 0.42,
          0.06,
          0.05,
          paint(c, 'metal'),
        );
      }
    }
  }),
  fireplace: T(
    '壁爐',
    'room',
    (b) => {
      b.box(0.05, 0, 0, 1.95, 0.5, 1.15, stone)
        .box(0, 0, 1.12, 2, 0.6, 1.26, dark)
        .box(0.5, 0, 1.2, 1.5, 0.4, 2.5, stone);
      b.on('s', 0.5, 1, 0.06, 0.95, 0.75, paint('#2a1c20'), 0.04).box(
        0.6,
        0.5,
        0,
        1.4,
        0.72,
        0.08,
        plainStone,
      );
      b.box(0.75, 0.5, 0.08, 1.25, 0.62, 0.18, dark)
        .fire(1, 0.62, 0.16, 1.2)
        .lamp(1, 0.9, 0.5, 5.5);
    },
    { size: [2, 1] },
  ),
  barrel: T('木桶', 'room', (b) => {
    b.cone(0.5, 0.5, 0, 0.3, 0.25, 0.3, paint('#a87850', 'boards')).cone(
      0.5,
      0.5,
      0.3,
      0.62,
      0.3,
      0.25,
      paint('#a87850', 'boards'),
    );
    b.cone(0.5, 0.5, 0.12, 0.18, 0.29, 0.3, iron).cone(0.5, 0.5, 0.44, 0.5, 0.3, 0.29, iron);
  }),
  crates: T('木箱', 'room', (b) => {
    b.box(0.1, 0.1, 0, 0.72, 0.72, 0.56, paint('#b98a56', 'timber', '#8a5f3a'))
      .box(0.5, 0.56, 0, 0.94, 0.96, 0.4, paint('#a87a48', 'timber', '#7a5232'))
      .box(0.18, 0.16, 0.56, 0.58, 0.56, 0.92, paint('#c0925e', 'timber', '#8a5f3a'));
  }),
  chest: T('寶箱', 'room', (b) => {
    b.box(0.14, 0.26, 0, 0.86, 0.76, 0.34, paint('#8a4f34', 'boards'))
      .box(0.12, 0.24, 0.34, 0.88, 0.78, 0.4, gold)
      .roof(0.14, 0.26, 0.4, 0.86, 0.76, 0.58, 'x', paint('#9a5a3a', 'boards'));
    b.on('s', 0.78, 0.5, 0.26, 0.14, 0.18, gold, 0.05);
  }),
  rug: T(
    '地毯',
    'room',
    (b, c) => {
      b.box(0.04, 0.04, 0, 1.96, 1.96, 0.03, paint('#e6cf98'), true).box(
        0.14,
        0.14,
        0,
        1.86,
        1.86,
        0.04,
        paint(c, 'rug', '#e6cf98'),
        true,
      );
    },
    { size: [2, 2], colors: CLOTHS },
  ),
  cauldron: T(
    '大釜',
    'room',
    (b, c) => {
      b.box(0.3, 0.3, 0, 0.7, 0.7, 0.1, dark)
        .ball(0.5, 0.5, 0.36, 0.37, 0.37, 0.32, iron)
        .cone(0.5, 0.5, 0.58, 0.68, 0.32, 0.34, iron);
      b.cone(0.5, 0.5, 0.66, 0.7, 0.28, 0.28, paint(c, 'plain', '#fff', { glow: true }))
        .fire(0.5, 0.5, 0.75, 0.8, 'spark')
        .lamp(0.5, 0.5, 0.9, 2.2, c);
    },
    { colors: ['#7ae08a', '#c07af0', '#6ac8f0'] },
  ),
  plant: T('盆栽', 'room', (b, _, s) => {
    b.cone(0.5, 0.5, 0, 0.32, 0.17, 0.23, paint('#c0714a')).ball(
      0.5,
      0.5,
      0.66,
      0.31,
      0.3,
      0.36,
      leaf(s === 'winter' ? LEAF.summer[0]! : LEAF[s][0]!),
    );
  }),
  candles: T('燭台', 'room', (b) => {
    b.cone(0.5, 0.5, 0, 0.06, 0.2, 0.18, gold)
      .cone(0.5, 0.5, 0.05, 0.9, 0.035, 0.035, gold)
      .box(0.22, 0.47, 0.88, 0.78, 0.53, 0.93, gold);
    for (const x of [0.25, 0.5, 0.75])
      b.cone(x, 0.5, 0.93, 1.1, 0.04, 0.04, white).fire(x, 0.5, 1.1, 0.35);
    b.lamp(0.5, 0.5, 1.2, 4);
  }),

  chandelier: T('吊燈', 'room', (b) => {
    b.cone(0.5, 0.5, 2.6, 4, 0.02, 0.02, iron).cone(0.5, 0.5, 2.5, 2.6, 0.34, 0.34, dark);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      b.cone(0.5 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3, 2.6, 2.8, 0.05, 0.05, glass);
    }
    b.lamp(0.5, 0.5, 1.7, 5.5);
  }),

  lamp: T('路燈', 'town', (b) => {
    b.cone(0.5, 0.5, 0, 0.14, 0.15, 0.12, iron)
      .cone(0.5, 0.5, 0.1, 1.7, 0.045, 0.04, iron)
      .box(0.36, 0.36, 1.68, 0.64, 0.64, 1.74, iron)
      .box(0.39, 0.39, 1.74, 0.61, 0.61, 2.02, glass)
      .roof(0.33, 0.33, 2.02, 0.67, 0.67, 2.2, 'x', iron, 1);
    b.lamp(0.5, 0.5, 1.6, 3.6);
  }),
  lantern: T('石燈籠', 'town', (b) => {
    b.box(0.28, 0.28, 0, 0.72, 0.72, 0.12, plainStone)
      .cone(0.5, 0.5, 0.12, 0.6, 0.1, 0.1, plainStone)
      .box(0.28, 0.28, 0.6, 0.72, 0.72, 0.7, plainStone)
      .box(0.35, 0.35, 0.7, 0.65, 0.65, 0.98, glass)
      .roof(0.2, 0.2, 0.98, 0.8, 0.8, 1.26, 'x', plainStone, 1);
    b.lamp(0.5, 0.5, 0.9, 2.6);
  }),
  torch: T('火把', 'town', (b) => {
    b.cone(0.5, 0.5, 0, 0.95, 0.05, 0.06, dark)
      .cone(0.5, 0.5, 0.92, 1.05, 0.09, 0.12, iron)
      .fire(0.5, 0.5, 1.05, 0.8)
      .lamp(0.5, 0.5, 1.2, 3.2);
  }),
  campfire: T('營火', 'town', (b) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      b.ball(0.5 + Math.cos(a) * 0.34, 0.5 + Math.sin(a) * 0.34, 0.05, 0.1, 0.1, 0.1, plainStone);
    }
    b.ball(0.5, 0.5, 0.08, 0.26, 0.07, 0.07, bark)
      .ball(0.5, 0.5, 0.12, 0.07, 0.26, 0.07, bark)
      .fire(0.5, 0.5, 0.12, 1.3)
      .lamp(0.5, 0.5, 0.6, 4.2, '#ff9d45');
  }),
  papers: T(
    '紅燈籠串',
    'town',
    (b, c) => {
      const p = paint(c, 'cloth', '#fff', { glow: true });
      for (const x of [0.06, 1.94]) b.box(x - 0.04, 0.46, 0, x + 0.04, 0.54, 1.75, dark);
      b.box(0, 0.485, 1.68, 2, 0.515, 1.72, dark);
      for (let i = 0; i < 4; i++)
        b.ball(0.3 + i * 0.47, 0.5, 1.46, 0.16, 0.16, 0.17, p).box(
          0.27 + i * 0.47,
          0.47,
          1.6,
          0.33 + i * 0.47,
          0.53,
          1.7,
          dark,
        );
      b.lamp(1, 0.6, 1.3, 3, '#ff8f5a');
    },
    { size: [2, 1], colors: ['#e0503f', '#f0b04a', '#f0e6d0'] },
  ),
  bench: T('長椅', 'town', (b) => {
    b.box(0.08, 0.3, 0.24, 1.2, 0.7, 0.32, wood).box(0.08, 0.24, 0.3, 1.2, 0.31, 0.68, wood);
    for (const x of [0.16, 1.1]) b.box(x - 0.04, 0.3, 0, x + 0.04, 0.68, 0.25, iron);
  }),
  sign: T('路標', 'town', (b) => {
    b.box(0.46, 0.46, 0, 0.54, 0.54, 1.2, dark)
      .box(0.1, 0.52, 0.82, 0.78, 0.6, 1.08, wood)
      .box(0.3, 0.54, 0.5, 0.94, 0.62, 0.72, wood);
  }),
  board: T(
    '告示板',
    'town',
    (b) => {
      for (const x of [0.12, 1.88]) b.box(x - 0.05, 0.42, 0, x + 0.05, 0.54, 1.35, dark);
      b.box(0.1, 0.44, 0.4, 1.9, 0.5, 1.2, wood).roof(
        -0.02,
        0.25,
        1.3,
        2.02,
        0.7,
        1.52,
        'x',
        paint('#7a4a3a', 'roof'),
      );
      for (const [x, z, w, h, c] of [
        [0.3, 0.6, 0.35, 0.45, '#f1e8d4'],
        [0.8, 0.72, 0.4, 0.32, '#e8d49a'],
        [1.36, 0.55, 0.3, 0.5, '#f1e8d4'],
      ] as const)
        b.box(x, 0.5, z, x + w, 0.53, z + h, paint(c), true);
    },
    { size: [2, 1] },
  ),
  well: T('水井', 'town', (b) => {
    b.cone(0.5, 0.5, 0, 0.5, 0.42, 0.42, stone).cone(
      0.5,
      0.5,
      0.49,
      0.52,
      0.31,
      0.31,
      paint('#2f4a5a'),
    );
    for (const x of [0.1, 0.9]) b.box(x - 0.045, 0.45, 0, x + 0.045, 0.55, 1.3, dark);
    b.roof(-0.05, 0.1, 1.25, 1.05, 0.9, 1.68, 'x', paint('#8c5a3a', 'roof'));
  }),
  fountain: T(
    '噴水池',
    'town',
    (b) => {
      const w = paint('#7cc4d2', 'ice');
      b.cone(1, 1, 0, 0.36, 0.92, 0.92, plainStone)
        .cone(1, 1, 0.35, 0.38, 0.78, 0.78, w)
        .cone(1, 1, 0.3, 0.95, 0.16, 0.12, plainStone);
      b.cone(1, 1, 0.92, 1.06, 0.3, 0.44, plainStone)
        .cone(1, 1, 1.05, 1.08, 0.36, 0.36, w)
        .cone(1, 1, 1.05, 1.35, 0.08, 0.05, plainStone)
        .fire(1, 1, 1.38, 1.2, 'spray');
    },
    { size: [2, 2] },
  ),
  cart: T(
    '推車',
    'town',
    (b) => {
      b.box(0.2, 0.18, 0.36, 1.5, 0.82, 0.5, wood)
        .box(0.2, 0.16, 0.5, 1.5, 0.22, 0.72, wood)
        .box(0.2, 0.78, 0.5, 1.5, 0.84, 0.72, wood)
        .box(1.5, 0.3, 0.42, 1.95, 0.36, 0.48, dark)
        .box(1.5, 0.64, 0.42, 1.95, 0.7, 0.48, dark);
      b.ball(0.6, 0.88, 0.28, 0.28, 0.05, 0.28, dark)
        .ball(0.6, 0.93, 0.28, 0.08, 0.04, 0.08, iron)
        .ball(0.7, 0.5, 0.6, 0.45, 0.26, 0.24, paint('#d8b45a', 'thatch'));
    },
    { size: [2, 1] },
  ),
  boat: T(
    '小船',
    'town',
    (b, c) => {
      const p = paint(c, 'boards');
      b.ball(1, 0.5, 0.14, 0.98, 0.42, 0.28, p)
        .box(0.2, 0.2, 0.2, 1.8, 0.8, 0.25, paint('#5a4034'))
        .box(0.3, 0.1, 0.16, 1.7, 0.17, 0.42, p)
        .box(0.3, 0.83, 0.16, 1.7, 0.9, 0.42, p)
        .box(0.6, 0.16, 0.3, 0.75, 0.84, 0.36, wood)
        .box(1.25, 0.16, 0.3, 1.4, 0.84, 0.36, wood);
    },
    { size: [2, 1], colors: ['#a87850', '#c8503f', '#3f7fae', '#e8e0d0'] },
  ),
  car: T(
    '汽車',
    'town',
    (b, c) => {
      const p = paint(c);
      b.box(0.1, 0.14, 0.16, 1.9, 0.86, 0.5, p)
        .box(0.45, 0.18, 0.5, 1.5, 0.82, 0.84, paint('#2f3a4a'))
        .box(0.5, 0.17, 0.82, 1.45, 0.83, 0.9, p);
      for (const x of [0.45, 1.55])
        for (const y of [0.14, 0.86]) b.ball(x, y, 0.18, 0.18, 0.05, 0.18, paint('#2a2630'));
      b.on('e', 1.9, 0.28, 0.32, 0.14, 0.12, glass, 0.03).on(
        'e',
        1.9,
        0.72,
        0.32,
        0.14,
        0.12,
        glass,
        0.03,
      );
    },
    { size: [2, 1], colors: ['#e0a93a', '#c8503f', '#5a9ab0', '#efe7d8', '#4a4a58'] },
  ),
  vending: T(
    '自動販賣機',
    'town',
    (b, c) => {
      b.box(0.16, 0.16, 0, 0.84, 0.66, 1.4, paint(c))
        .on(
          's',
          0.66,
          0.46,
          0.55,
          0.48,
          0.7,
          paint('#dff2f6', 'window', '#fff', { glow: true }),
          0.04,
        )
        .on('s', 0.66, 0.5, 0.12, 0.44, 0.16, paint('#2a2630'), 0.04)
        .lamp(0.5, 0.95, 0.8, 2, '#cfeaff');
    },
    { colors: ['#c8503f', '#3f7fae', '#efe7d8'] },
  ),
  flag: T(
    '旗子',
    'town',
    (b, c) => {
      b.cone(0.5, 0.5, 0, 2.2, 0.045, 0.035, dark)
        .box(0.54, 0.48, 1.45, 1.2, 0.52, 2.1, paint(c, 'cloth'))
        .ball(0.5, 0.5, 2.24, 0.07, 0.07, 0.07, gold);
    },
    { colors: CLOTHS },
  ),
  planter: T(
    '花箱',
    'town',
    (b, c) => {
      b.box(0.06, 0.28, 0, 0.94, 0.72, 0.3, wood).box(
        0.1,
        0.32,
        0.28,
        0.9,
        0.68,
        0.34,
        paint('#6a8a44'),
      );
      flowers(b, c, 0.28, 0.12, 0.34, 0.88, 0.66, 9);
    },
    { colors: ['#e46a6a', '#f0c84e', '#f6f0e4', '#b088dc'] },
  ),

  torii: T(
    '鳥居',
    'relic',
    (b, c) => {
      const p = paint(c);
      for (const x of [0.3, 1.7])
        b.box(x - 0.16, 0.36, 0, x + 0.16, 0.64, 0.14, plainStone).cone(
          x,
          0.5,
          0.1,
          1.95,
          0.1,
          0.09,
          p,
        );
      b.box(0.1, 0.43, 1.42, 1.9, 0.57, 1.56, p)
        .box(-0.12, 0.38, 1.92, 2.12, 0.62, 2.08, p)
        .box(-0.18, 0.34, 2.06, 2.18, 0.66, 2.16, paint('#3a3238'))
        .box(0.9, 0.44, 1.56, 1.1, 0.6, 1.92, paint('#3a3238'));
    },
    { size: [2, 1], colors: ['#d0482f', '#a7a19a'] },
  ),
  grave: T('墓碑', 'relic', (b) => {
    b.box(0.2, 0.3, 0, 0.8, 0.7, 0.12, plainStone)
      .box(0.28, 0.36, 0.1, 0.72, 0.56, 0.7, paint('#9d9a9c'))
      .ball(0.5, 0.46, 0.7, 0.22, 0.1, 0.2, paint('#9d9a9c'));
    b.on('s', 0.56, 0.5, 0.4, 0.26, 0.05, paint('#5f5a62'), 0.02).on(
      's',
      0.56,
      0.5,
      0.52,
      0.26,
      0.05,
      paint('#5f5a62'),
      0.02,
    );
  }),
  cross: T('十字架', 'relic', (b) => {
    b.box(0.3, 0.32, 0, 0.7, 0.68, 0.14, plainStone)
      .box(0.44, 0.44, 0.1, 0.56, 0.56, 1.1, paint('#9d9a9c'))
      .box(0.24, 0.44, 0.7, 0.76, 0.56, 0.84, paint('#9d9a9c'));
  }),
  coffin: T(
    '棺材',
    'relic',
    (b) => {
      b.box(0.14, 0.1, 0, 0.86, 1.9, 0.36, paint('#5a4038', 'boards'))
        .box(0.1, 0.06, 0.36, 0.9, 1.94, 0.46, paint('#6e4e42'))
        .box(0.46, 0.4, 0.46, 0.54, 1.2, 0.49, gold, true)
        .box(0.32, 0.6, 0.46, 0.68, 0.68, 0.49, gold, true);
    },
    { size: [1, 2] },
  ),
  statue: T('雕像', 'relic', (b) => {
    const p = paint('#b9b4ac');
    b.box(0.14, 0.14, 0, 0.86, 0.86, 0.5, stone)
      .box(0.1, 0.1, 0.48, 0.9, 0.9, 0.58, plainStone)
      .cone(0.5, 0.5, 0.58, 1.35, 0.28, 0.15, p)
      .ball(0.5, 0.5, 1.5, 0.16, 0.16, 0.18, p);
    b.box(0.18, 0.44, 0.95, 0.36, 0.56, 1.32, p)
      .box(0.66, 0.44, 0.95, 0.82, 0.56, 1.7, p)
      .cone(0.74, 0.5, 1.2, 2.2, 0.025, 0.025, iron);
  }),
  altar: T(
    '祭壇',
    'relic',
    (b, c) => {
      b.box(0.05, 0.15, 0, 1.95, 0.85, 0.16, plainStone)
        .box(0.2, 0.25, 0.16, 1.8, 0.75, 0.62, stone)
        .box(0.1, 0.2, 0.62, 1.9, 0.8, 0.74, plainStone)
        .box(0.7, 0.18, 0.4, 1.3, 0.83, 0.77, paint(c, 'cloth'));
      for (const x of [0.3, 1.7])
        b.cone(x, 0.5, 0.74, 0.98, 0.05, 0.05, white).fire(x, 0.5, 0.98, 0.4);
      b.ball(1, 0.5, 0.92, 0.14, 0.14, 0.15, paint('#efe7d8')).lamp(1, 0.6, 1.1, 2.6);
    },
    { size: [2, 1], colors: ['#a83f3f', '#5a3f8a', '#2f4a5a'] },
  ),
  portal: T(
    '傳送門',
    'relic',
    (b, c) => {
      b.box(0, 0.3, 0, 0.3, 0.7, 2, stone)
        .box(1.7, 0.3, 0, 2, 0.7, 2, stone)
        .box(-0.05, 0.26, 1.9, 2.05, 0.74, 2.25, stone);
      b.box(0.3, 0.46, 0, 1.7, 0.54, 1.9, paint(c, 'lava', '#ffffff', { glow: true })).lamp(
        1,
        0.9,
        1,
        3.6,
        c,
      );
    },
    { size: [2, 1], colors: ['#7a5af0', '#4ac8f0', '#f05a5a', '#5ae08a'] },
  ),
  sword: T('插在石頭上的劍', 'relic', (b) => {
    b.ball(0.5, 0.5, 0.1, 0.4, 0.36, 0.34, paint('#98938f'))
      .box(0.47, 0.44, 0.35, 0.53, 0.56, 1.15, paint('#dfe6ea', 'metal'))
      .box(0.3, 0.46, 1.1, 0.7, 0.54, 1.18, gold)
      .box(0.47, 0.47, 1.18, 0.53, 0.53, 1.42, dark)
      .lamp(0.5, 0.5, 1, 1.6, '#cfeaff');
  }),
  skull: T('大骨頭', 'relic', (b) => {
    const p = paint('#e8dfc9');
    b.ball(0.45, 0.55, 0.34, 0.36, 0.38, 0.36, p)
      .box(0.26, 0.72, 0, 0.62, 0.96, 0.22, p)
      .ball(0.32, 0.9, 0.36, 0.08, 0.05, 0.09, paint('#3a2c30'))
      .ball(0.56, 0.9, 0.36, 0.08, 0.05, 0.09, paint('#3a2c30'));
    for (let i = 0; i < 3; i++) b.cone(0.9, 0.2 + i * 0.26, 0, 0.6, 0.045, 0.03, p);
  }),

  hero: T('冒險者', 'people', (b, c) => person(b, c, { cape: true }), { colors: CLOTHS }),
  mage: T(
    '法師',
    'people',
    (b, c) => {
      person(b, c, { hat: 'wizard', robe: true });
      b.cone(0.8, 0.6, 0, 1.15, 0.03, 0.03, dark)
        .ball(0.8, 0.6, 1.2, 0.08, 0.08, 0.08, paint('#8ad4f0', 'plain', '#fff', { glow: true }))
        .lamp(0.8, 0.6, 1.2, 1.4, '#8ad4f0');
    },
    { colors: ['#5a4f9a', '#8a3f5a', '#3f6f6a', '#4a4a58'] },
  ),
  knight: T(
    '騎士',
    'people',
    (b, c) => {
      person(b, '#8d93a0', { hat: 'helm' });
      b.box(0.2, 0.62, 0.22, 0.54, 0.68, 0.72, paint(c)).box(
        0.76,
        0.52,
        0.25,
        0.8,
        0.56,
        1.2,
        paint('#dfe6ea', 'metal'),
      );
    },
    { colors: CLOTHS },
  ),
  villager: T(
    '村民',
    'people',
    (b, c) => person(b, c, { hat: b.rnd(4) > 0.5 ? 'straw' : undefined }),
    { colors: CLOTHS },
  ),
  hooded: T(
    '戴兜帽的人',
    'people',
    (b, c) => person(b, c, { hat: 'hood', robe: true, skin: '#4a3a44' }),
    { colors: ['#4a3f5a', '#6a3a3a', '#3a4a44', '#d9d2c4'] },
  ),
  king: T('國王', 'people', (b, c) => person(b, c, { hat: 'crown', robe: true, cape: true }), {
    colors: ['#a83f3f', '#5a3f8a', '#2f5a7a'],
  }),
  slime: T(
    '史萊姆',
    'people',
    (b, c) => {
      b.ball(0.5, 0.5, 0.18, 0.36, 0.36, 0.34, paint(c))
        .ball(0.42, 0.8, 0.3, 0.045, 0.04, 0.06, dark)
        .ball(0.62, 0.76, 0.3, 0.045, 0.04, 0.06, dark);
    },
    { colors: ['#7ac8a0', '#7aa8e8', '#e88a8a', '#c79af0'] },
  ),
  ghost: T('幽靈', 'people', (b) => {
    const p = paint('#e4eef6', 'plain', '#fff', { glow: true });
    b.cone(0.5, 0.5, 0.2, 0.75, 0.2, 0.26, p)
      .ball(0.5, 0.5, 0.78, 0.26, 0.26, 0.28, p)
      .ball(0.42, 0.72, 0.84, 0.045, 0.04, 0.07, dark)
      .ball(0.6, 0.7, 0.84, 0.045, 0.04, 0.07, dark)
      .lamp(0.5, 0.5, 0.8, 1.6, '#cfe4ff');
  }),
  cat: T(
    '貓',
    'people',
    (b, c) => {
      const p = paint(c);
      b.ball(0.45, 0.5, 0.18, 0.24, 0.15, 0.16, p).ball(0.68, 0.52, 0.32, 0.14, 0.13, 0.13, p);
      b.roof(0.6, 0.42, 0.4, 0.67, 0.5, 0.53, 'x', p, 1).roof(
        0.7,
        0.55,
        0.4,
        0.77,
        0.63,
        0.53,
        'x',
        p,
        1,
      );
      for (let i = 0; i < 4; i++)
        b.ball(0.24 - i * 0.025, 0.48, 0.22 + i * 0.08, 0.05, 0.05, 0.06, p);
    },
    { colors: ['#e0a04a', '#3a3640', '#efe7d8', '#9a948f'] },
  ),
  dog: T(
    '狗',
    'people',
    (b, c) => {
      const p = paint(c);
      b.box(0.24, 0.4, 0.16, 0.66, 0.6, 0.36, p);
      for (const x of [0.28, 0.6])
        for (const y of [0.43, 0.57]) b.box(x - 0.035, y - 0.035, 0, x + 0.035, y + 0.035, 0.18, p);
      b.box(0.62, 0.38, 0.32, 0.84, 0.62, 0.56, p)
        .box(0.82, 0.44, 0.34, 0.94, 0.56, 0.44, p)
        .box(0.64, 0.34, 0.4, 0.72, 0.4, 0.58, dark)
        .box(0.64, 0.6, 0.4, 0.72, 0.66, 0.58, dark)
        .box(0.14, 0.47, 0.32, 0.26, 0.53, 0.5, p);
    },
    { colors: ['#c08a52', '#efe7d8', '#4a3f3c'] },
  ),
} satisfies Record<string, Thing>;
export type ThingId = keyof typeof THING;
export const THING_IDS = Object.keys(THING) as ThingId[];
export const thingOf = (id: ThingId): Thing => THING[id];
