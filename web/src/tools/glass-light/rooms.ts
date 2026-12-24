/** 桌面、場景（背景與燈箱）、主要的光、光穿過的東西。背景都是用畫布畫的，再由引擎模糊。 */
import type { Panel, V3 } from './scene';

/* ---------- 桌面 ---------- */
export interface TableDef {
  name: string;
  /** shaders.ts 的 TABLE 裡的種類 */
  kind: number;
  a: string;
  b: string;
  gloss: number;
  rough: number;
  bump: number;
  size: number;
}
const t = (
  name: string,
  kind: number,
  a: string,
  b: string,
  gloss: number,
  rough: number,
  bump: number,
  size = 64,
): TableDef => ({ name, kind, a, b, gloss, rough, bump, size });
export const TABLES = {
  none: t('不要桌面', 5, '#808080', '#808080', 0, 0, 0),
  stone: t('淺色石面', 0, '#d3c8b4', '#bdb09a', 14, 0.35, 0.5),
  concrete: t('水泥', 0, '#a3a09b', '#87847f', 10, 0.4, 0.5),
  slate: t('黑石板', 0, '#3c3f45', '#2a2c31', 40, 0.22, 0.6),
  marble: t('白大理石', 1, '#eeece8', '#8f8c8b', 60, 0.03, 0),
  'marble-black': t('黑大理石', 1, '#17161a', '#c7b48c', 80, 0.02, 0),
  'marble-green': t('綠大理石', 1, '#163a30', '#a9cbb8', 75, 0.02, 0),
  oak: t('淺木桌', 2, '#c89a63', '#8f5f33', 22, 0.2, 0.25),
  walnut: t('深木桌', 2, '#6f4527', '#331b0e', 40, 0.13, 0.2),
  plank: t('酒館舊木板', 3, '#7a5333', '#38220f', 20, 0.26, 0.9),
  linen: t('亞麻布', 4, '#ece5d6', '#c9bea8', 0, 0, 0.4, 32),
  velvet: t('紅絨布', 4, '#7d1220', '#3c050d', 0, 0, 0.3, 32),
  night: t('藍絨布', 4, '#26337a', '#0d1236', 0, 0, 0.3, 32),
  acrylic: t('黑色壓克力', 5, '#101013', '#0b0b0e', 100, 0, 0),
  white: t('白色桌面', 5, '#f1f0ee', '#e8e6e3', 30, 0.06, 0),
  color: t('單色', 5, '#e7a7a0', '#e09c95', 26, 0.08, 0),
  parchment: t('舊地圖', 6, '#dcc08c', '#a57d49', 5, 0.4, 0.3),
  tile: t('花磚', 7, '#f1ede2', '#2a5f9a', 45, 0.05, 0.6, 48),
  moss: t('草與苔', 8, '#6f8f35', '#27380f', 0, 0, 1.6, 32),
  sand: t('沙灘', 9, '#ecd6a6', '#cfae76', 0, 0, 1.1, 48),
  frost: t('冰面', 10, '#eef7fc', '#9ec6de', 85, 0.06, 0.2),
  brass: t('銅盤', 11, '#d9ab5a', '#a87428', 100, 0.09, 0.15),
} satisfies Record<string, TableDef>;
export type TableId = keyof typeof TABLES;

/* ---------- 主要的光 ---------- */
export interface LightDef {
  name: string;
  az: number;
  alt: number;
  /** 光源多大 0～100：越大影子越柔 */
  size: number;
  color: string;
  power: number;
  /** 多遠（公分） */
  dist: number;
}
const l = (
  name: string,
  az: number,
  alt: number,
  size: number,
  color: string,
  power: number,
  dist = 2000,
): LightDef => ({ name, az, alt, size, color, power, dist });
/* 方位：0 是鏡頭這邊，90 是右邊，180 是後面 */
export const LIGHTS = {
  sun: l('斜陽', 138, 27, 6, '#ffe2b8', 3.6),
  noon: l('正午', 150, 62, 5, '#fff6e6', 4.4),
  sunset: l('夕陽', 118, 15, 8, '#ff9d58', 4),
  moon: l('月光', -146, 36, 7, '#a9c4ff', 2.2),
  lamp: l('檯燈', 150, 58, 26, '#ffd8a0', 3.6, 60),
  candle: l('燭光', -154, 24, 30, '#ffab52', 3, 34),
  spot: l('舞台聚光', 168, 52, 4, '#ffffff', 5.2, 200),
  magic: l('魔法光', 160, 34, 12, '#7fd8ff', 3.4, 80),
  soft: l('柔光', -160, 52, 80, '#ffffff', 2.6, 90),
  none: l('關掉', 140, 40, 10, '#ffffff', 0),
} satisfies Record<string, LightDef>;
export type LightId = keyof typeof LIGHTS;

/* ---------- 場景 ---------- */
type Paint = (c: CanvasRenderingContext2D, w: number, h: number, color: string) => void;
export interface StudioDef {
  name: string;
  paint: Paint;
  /** 背景畫的圖有多亮 */
  art: number;
  panels: Panel[];
}
const rgb = (hex: string): V3 => {
  const n = Number.parseInt(hex.slice(1, 7), 16) || 0;
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2) as V3;
};
/** 燈箱：顏色、亮度、方位、高度、半寬、半高 */
const p = (
  color: string,
  power: number,
  az: number,
  alt: number,
  w: number,
  h: number,
  o: Partial<Panel> = {},
): Panel => ({
  az,
  alt,
  w,
  h,
  color: rgb(color).map((c) => c * power) as V3,
  soft: 0.05,
  cols: 0,
  rows: 0,
  turn: 0,
  ...o,
});
const random = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const wash = (c: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [k, v] of stops) g.addColorStop(k, v);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};
/** 一團光；靠邊的在另一邊再畫一次，整圈才接得起來 */
const glow = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  a = 1,
  hard = 0,
) => {
  const w = c.canvas.width;
  for (const dx of [-w, 0, w]) {
    if (x + dx + r < 0 || x + dx - r > w) continue;
    const g = c.createRadialGradient(x + dx, y, r * hard, x + dx, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, `${color}00`);
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(x + dx - r, y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
};
const shelf = (
  c: CanvasRenderingContext2D,
  w: number,
  y: number,
  high: number,
  colors: readonly string[],
  seed: number,
  board: string,
) => {
  const r = random(seed);
  let x = 0;
  while (x < w) {
    const wide = high * (0.2 + r() * 0.35);
    const tall = high * (0.5 + r() * 0.45);
    c.globalAlpha = 0.55 + r() * 0.45;
    c.fillStyle = colors[Math.floor(r() * colors.length)];
    c.fillRect(x, y - tall, wide * 0.86, tall);
    if (r() > 0.4) c.fillRect(x + wide * 0.28, y - tall - high * 0.14, wide * 0.3, high * 0.16);
    x += wide;
  }
  c.globalAlpha = 1;
  c.fillStyle = board;
  c.fillRect(0, y, w, high * 0.12);
};
const dots = (
  c: CanvasRenderingContext2D,
  w: number,
  y0: number,
  y1: number,
  n: number,
  r0: number,
  r1: number,
  colors: readonly string[],
  seed: number,
  a = 0.9,
) => {
  const r = random(seed);
  for (let i = 0; i < n; i++)
    glow(
      c,
      r() * w,
      y0 + r() * (y1 - y0),
      r0 + r() * (r1 - r0),
      colors[Math.floor(r() * colors.length)],
      a * (0.4 + r() * 0.6),
      0.75,
    );
};
const s = (name: string, art: number, paint: Paint, panels: Panel[] = []): StudioDef => ({
  name,
  art,
  paint,
  panels,
});

export const STUDIOS = {
  window: s(
    '窗邊的房間',
    1,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#5c5852'],
        [0.4, '#3a3633'],
        [0.52, '#2a2623'],
        [1, '#4c443a'],
      ]);
      c.fillStyle = '#171412';
      c.fillRect(w * 0.42, h * 0.18, w * 0.3, h * 0.4);
      c.fillStyle = '#26211d';
      c.fillRect(w * 0.6, h * 0.2, w * 0.04, h * 0.36);
      glow(c, w * 0.3, h * 0.44, h * 0.34, '#cfd4d8', 0.5);
    },
    [
      p('#eef3fa', 2.2, -34, 12, 13, 26, { cols: 2, rows: 3, soft: 0.012 }),
      p('#dfe6ee', 0.9, 31, 10, 8, 24, { cols: 2, rows: 3, soft: 0.02 }),
      p('#eef3fa', 3.4, 88, 24, 24, 30, { cols: 3, rows: 3, soft: 0.012 }),
      p('#fff2dc', 1.3, 180, 40, 34, 20, { soft: 0.3 }),
    ],
  ),
  dark: s(
    '黑色攝影棚',
    1,
    (c, w, h) =>
      wash(c, w, h, [
        [0, '#26262a'],
        [0.45, '#161618'],
        [1, '#0b0b0c'],
      ]),
    [
      p('#ffffff', 5, -78, 18, 10, 42, { soft: 0.02 }),
      p('#ffffff', 5, 78, 18, 10, 42, { soft: 0.02 }),
      p('#ffffff', 2.4, 180, 66, 34, 18, { soft: 0.08 }),
    ],
  ),
  bright: s(
    '白色攝影棚',
    0.62,
    (c, w, h) =>
      wash(c, w, h, [
        [0, '#ffffff'],
        [0.4, '#eef0f2'],
        [0.55, '#dfe2e5'],
        [1, '#c9cdd1'],
      ]),
    [
      p('#1a1a1c', 1, -96, 12, 9, 50, { soft: 0.05 }),
      p('#1a1a1c', 1, 96, 12, 9, 50, { soft: 0.05 }),
      p('#ffffff', 2.2, 180, 58, 40, 20, { soft: 0.1 }),
    ],
  ),
  plain: s(
    '單色背景',
    1,
    (c, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(0, 0, w, h);
      wash(c, w, h, [
        [0, 'rgba(255,255,255,.25)'],
        [0.5, 'rgba(255,255,255,0)'],
        [1, 'rgba(0,0,0,.35)'],
      ]);
    },
    [
      p('#ffffff', 3.6, -84, 20, 11, 40, { soft: 0.03 }),
      p('#ffffff', 4.2, 70, 30, 13, 32, { soft: 0.03 }),
    ],
  ),
  tavern: s(
    '酒館',
    1.1,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#1c0f07'],
        [0.4, '#4a2a12'],
        [0.55, '#2c170a'],
        [1, '#1a0d06'],
      ]);
      shelf(
        c,
        w,
        h * 0.4,
        h * 0.13,
        ['#7a3a12', '#3b4a1c', '#8a5a1e', '#4a1a10', '#a0701e'],
        11,
        '#1f1008',
      );
      shelf(c, w, h * 0.54, h * 0.11, ['#6a2a10', '#2f3a18', '#9a6a26', '#3c2412'], 5, '#1b0e06');
      dots(c, w, h * 0.2, h * 0.48, 26, 12, 34, ['#ffb648', '#ff8a2a', '#ffd890'], 3, 0.95);
    },
    [
      p('#ffb760', 14, -32, 22, 2.4, 2.4, { round: true, soft: 0.02 }),
      p('#ffb760', 14, 38, 26, 2.4, 2.4, { round: true, soft: 0.02 }),
      p('#ff9a40', 3.4, 112, 14, 16, 22, { soft: 0.2 }),
      p('#ffd9a0', 3, -112, 26, 9, 26, { soft: 0.05 }),
    ],
  ),
  lab: s(
    '魔女的藥房',
    1.05,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#0e0a1c'],
        [0.42, '#241a3c'],
        [0.56, '#171026'],
        [1, '#0d0915'],
      ]);
      shelf(
        c,
        w,
        h * 0.42,
        h * 0.13,
        ['#3adf8a', '#9a4aff', '#ff6ab0', '#3a5aa0', '#2a1c40'],
        23,
        '#120b1e',
      );
      shelf(c, w, h * 0.55, h * 0.1, ['#2a9a70', '#5a2aa0', '#d8a040', '#241a3c'], 41, '#100a1a');
      dots(c, w, h * 0.22, h * 0.52, 20, 8, 26, ['#8affc0', '#c08aff', '#ffd080'], 9, 0.85);
    },
    [
      p('#a070ff', 5, -80, 20, 10, 34, { soft: 0.06 }),
      p('#50ffb0', 4.2, 84, 16, 9, 30, { soft: 0.06 }),
      p('#ffd9a0', 9, 24, 24, 2.2, 3.2, { round: true, soft: 0.02 }),
    ],
  ),
  library: s(
    '書房',
    1,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#1d130b'],
        [0.45, '#3f2917'],
        [1, '#1a1009'],
      ]);
      const book = ['#5a1a14', '#1f3a2a', '#2a2a4a', '#7a5a24', '#3a2414', '#8a7a5a'];
      for (let i = 0; i < 4; i++)
        shelf(c, w, h * (0.22 + i * 0.11), h * 0.1, book, 31 + i * 7, '#160d07');
      glow(c, w * 0.64, h * 0.42, h * 0.16, '#ffcf80', 0.95, 0.15);
    },
    [
      p('#ffd690', 8, 46, 16, 4.6, 5, { soft: 0.02 }),
      p('#dfe8f4', 3.6, -92, 24, 14, 36, { cols: 2, rows: 4, soft: 0.012 }),
      p('#ffe2b0', 1.6, 180, 40, 30, 20, { soft: 0.3 }),
    ],
  ),
  forest: s(
    '森林',
    1.15,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#a9c46a'],
        [0.36, '#5f8a3a'],
        [0.52, '#35561f'],
        [1, '#26351a'],
      ]);
      const r = random(17);
      for (let i = 0; i < 34; i++) {
        c.globalAlpha = 0.5;
        c.fillStyle = ['#22350f', '#2e4418', '#3b2f1a'][i % 3];
        c.fillRect(r() * w, 0, 6 + r() * 26, h * 0.58);
      }
      c.globalAlpha = 1;
      dots(c, w, 0, h * 0.5, 90, 10, 42, ['#e6f7a0', '#fff6c0', '#a8d860', '#d0f080'], 77, 0.8);
    },
    [
      p('#fff7d0', 5, -40, 46, 16, 14, { soft: 0.2 }),
      p('#e6ffc0', 3, 80, 26, 16, 24, { soft: 0.1 }),
      p('#1a2a10', 1, -100, 0, 10, 40, { soft: 0.1 }),
    ],
  ),
  city: s(
    '夜晚的城市',
    1.2,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#0a0c1c'],
        [0.44, '#1c1b3a'],
        [0.54, '#2a1c3a'],
        [1, '#0b0910'],
      ]);
      dots(
        c,
        w,
        h * 0.3,
        h * 0.54,
        110,
        6,
        24,
        ['#ffb648', '#ff5a7a', '#5ad0ff', '#ffe0a0', '#a070ff', '#ffffff'],
        13,
        0.95,
      );
    },
    [
      p('#5ab8ff', 5, -82, 14, 6, 34, { soft: 0.03 }),
      p('#ff5aa0', 5, 80, 14, 6, 34, { soft: 0.03 }),
      p('#ffffff', 1.2, 180, 50, 30, 16, { soft: 0.2 }),
    ],
  ),
  church: s(
    '彩繪玻璃的教堂',
    1,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#15131a'],
        [0.45, '#2c2730'],
        [1, '#17141a'],
      ]);
      const r = random(5);
      const colors = ['#d8303a', '#2a6ad8', '#f0b030', '#2aa060', '#8a40c0'];
      for (const at of [0.2, 0.36, 0.5, 0.64, 0.8]) {
        const x = at * w;
        const wide = w * 0.036;
        c.save();
        c.beginPath();
        c.moveTo(x - wide, h * 0.54);
        c.lineTo(x - wide, h * 0.28);
        c.quadraticCurveTo(x - wide, h * 0.2, x, h * 0.14);
        c.quadraticCurveTo(x + wide, h * 0.2, x + wide, h * 0.28);
        c.lineTo(x + wide, h * 0.54);
        c.clip();
        for (let i = 0; i < 90; i++) {
          c.fillStyle = colors[Math.floor(r() * colors.length)];
          c.fillRect(x - wide + r() * wide * 2, h * (0.12 + r() * 0.42), wide * 0.5, h * 0.05);
        }
        c.restore();
      }
    },
    [
      p('#f4f0ff', 3.4, 100, 26, 8, 34, { cols: 2, rows: 5, soft: 0.012 }),
      p('#ffd9a0', 2.4, -110, 10, 12, 20, { soft: 0.1 }),
    ],
  ),
  dungeon: s(
    '地城火把',
    1,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#08080a'],
        [0.45, '#1c1a1a'],
        [1, '#0a0908'],
      ]);
      c.strokeStyle = '#0b0a0a';
      c.lineWidth = 5;
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 26; x++)
          c.strokeRect(((x + (y % 2) / 2) * w) / 26, h * (0.1 + y * 0.055), w / 26, h * 0.055);
      for (const x of [0.36, 0.66, 0.02]) {
        glow(c, w * x, h * 0.36, h * 0.24, '#ff7a1c', 0.7);
        glow(c, w * x, h * 0.35, h * 0.06, '#ffe08a', 1, 0.3);
      }
    },
    [
      p('#ffb050', 16, -50, 23, 2, 4, { round: true, soft: 0.03 }),
      p('#ffb050', 16, 58, 23, 2, 4, { round: true, soft: 0.03 }),
      p('#ff7a28', 2.2, 150, 20, 22, 24, { soft: 0.3 }),
    ],
  ),
  sea: s(
    '海底',
    1.1,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#a8f4f0'],
        [0.3, '#2aa8c8'],
        [0.55, '#0c4a80'],
        [1, '#04203c'],
      ]);
      dots(c, w, h * 0.1, h * 0.6, 50, 4, 22, ['#d8ffff', '#90f0f0'], 21, 0.6);
    },
    [
      p('#e0ffff', 5, 0, 78, 34, 34, { round: true, soft: 0.2 }),
      p('#60e0f0', 2, -90, 10, 10, 34, { soft: 0.1 }),
      p('#60e0f0', 2, 90, 10, 10, 34, { soft: 0.1 }),
    ],
  ),
  stars: s(
    '星空',
    1.2,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#05061a'],
        [0.4, '#141a4a'],
        [0.53, '#3a2a6a'],
        [1, '#0a0716'],
      ]);
      glow(c, w * 0.42, h * 0.3, h * 0.36, '#7a4ac8', 0.6);
      glow(c, w * 0.62, h * 0.24, h * 0.3, '#2a6ad8', 0.5);
      dots(c, w, 0, h * 0.54, 420, 1.2, 4.6, ['#ffffff', '#cfe0ff', '#ffe8c8'], 99, 1);
    },
    [
      p('#c8d8ff', 6, 52, 42, 5, 5, { round: true, soft: 0.01 }),
      p('#8a6aff', 3.4, -84, 18, 9, 34, { soft: 0.08 }),
      p('#5ab0ff', 3, 96, 14, 9, 34, { soft: 0.08 }),
    ],
  ),
  dusk: s(
    '海邊的黃昏',
    1.25,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#3a5a9a'],
        [0.28, '#c880a0'],
        [0.42, '#ff9a5a'],
        [0.5, '#ffd88a'],
        [0.505, '#9a6a7a'],
        [0.62, '#4a4a78'],
        [1, '#1c1e38'],
      ]);
      glow(c, w * 0.6, h * 0.47, h * 0.12, '#fff0b8', 1, 0.3);
    },
    [
      p('#ffe0a0', 12, 36, 5, 4, 4, { round: true, soft: 0.02 }),
      p('#ffc0a0', 2.6, -92, 22, 14, 34, { soft: 0.1 }),
    ],
  ),
  garden: s(
    '花園',
    1.2,
    (c, w, h) => {
      wash(c, w, h, [
        [0, '#cfe8ff'],
        [0.32, '#e8f4e0'],
        [0.45, '#a8cc84'],
        [1, '#5a7a3c'],
      ]);
      dots(
        c,
        w,
        h * 0.3,
        h * 0.56,
        130,
        9,
        30,
        ['#ff9ac0', '#ffd0e0', '#ffffff', '#ffe08a', '#7ab050', '#c090f0'],
        6,
        0.85,
      );
    },
    [
      p('#ffffff', 4, -60, 46, 20, 18, { soft: 0.15 }),
      p('#ffffff', 2.8, 86, 24, 12, 30, { soft: 0.05 }),
    ],
  ),
  image: s('自己的照片', 1.1, () => undefined, [
    p('#ffffff', 3.2, -96, 20, 9, 36, { soft: 0.03 }),
    p('#ffffff', 3.6, 96, 26, 10, 32, { soft: 0.03 }),
  ]),
} satisfies Record<string, StudioDef>;
export type StudioId = keyof typeof STUDIOS;

export function paintStudio(id: StudioId, color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('這個瀏覽器沒辦法建立畫布。');
  STUDIOS[id].paint(c, canvas.width, canvas.height, color);
  return canvas;
}

/* ---------- 光穿過的東西 ---------- */
type Shade = {
  name: string;
  blur: number;
  paint: (c: CanvasRenderingContext2D, s: number) => void;
};
const base = (c: CanvasRenderingContext2D, z: number, color = '#0a0a0a') => {
  c.fillStyle = color;
  c.fillRect(0, 0, z, z);
};
const leaf = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  len: number,
  wide: number,
) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.4, -wide, len, 0);
  c.quadraticCurveTo(len * 0.4, wide, 0, 0);
  c.fill();
  c.restore();
};
export const LAMPS = {
  none: { name: '沒有', blur: 0, paint: () => undefined },
  panes: {
    name: '窗格',
    blur: 5,
    paint: (c, z) => {
      base(c, z);
      c.fillStyle = '#ffffff';
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 3; x++)
          c.fillRect(z * (0.14 + x * 0.25), z * (0.08 + y * 0.29), z * 0.22, z * 0.26);
    },
  },
  blinds: {
    name: '百葉窗',
    blur: 5,
    paint: (c, z) => {
      base(c, z);
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 11; i++)
        c.fillRect(z * 0.06, z * (0.05 + i * 0.084), z * 0.88, z * 0.046);
    },
  },
  palm: {
    name: '棕櫚葉',
    blur: 7,
    paint: (c, z) => {
      base(c, z, '#ffffff');
      c.fillStyle = '#141414';
      const frond = (x: number, y: number, a: number, len: number) => {
        for (let i = 2; i < 17; i++) {
          const k = i / 17;
          const px = x + Math.cos(a + k * 0.5) * len * k;
          const py = y + Math.sin(a + k * 0.5) * len * k;
          const s0 = Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.12)) * len * 0.42;
          leaf(c, px, py, a + 0.95, s0, len * 0.022);
          leaf(c, px, py, a - 0.62, s0, len * 0.022);
        }
      };
      frond(z * 1.02, z * 0.02, 2.42, z * 0.86);
      frond(z * 0.98, z * 0.62, 2.9, z * 0.62);
      frond(z * 0.1, z * 1.02, -1.1, z * 0.56);
    },
  },
  leaves: {
    name: '樹影',
    blur: 9,
    paint: (c, z) => {
      base(c, z, '#ffffff');
      const r = random(8);
      c.fillStyle = 'rgba(16,16,16,.82)';
      for (let i = 0; i < 190; i++)
        leaf(c, r() * z, r() * z, r() * 6.3, z * (0.04 + r() * 0.07), z * 0.018);
    },
  },
  stained: {
    name: '彩繪玻璃',
    blur: 4,
    paint: (c, z) => {
      base(c, z);
      const colors = ['#ff4a50', '#4a90ff', '#ffc840', '#50d890', '#b070ff', '#ff90c0'];
      const m = z / 2;
      for (let ring = 0; ring < 4; ring++) {
        const n = ring ? 6 * ring : 1;
        const r0 = ring ? z * (0.02 + ring * 0.11) : 0;
        const r1 = z * (0.115 + ring * 0.11);
        for (let i = 0; i < n; i++) {
          const a0 = (Math.PI * 2 * i) / n + ring * 0.3;
          const a1 = a0 + (Math.PI * 2) / n - (ring ? 0.05 : 0);
          c.fillStyle = colors[(i * 5 + ring * 2) % colors.length];
          c.beginPath();
          c.arc(m, m, r1, a0, a1);
          c.arc(m, m, r0, a1, a0, true);
          c.fill();
        }
      }
    },
  },
  bars: {
    name: '鐵窗',
    blur: 6,
    paint: (c, z) => {
      base(c, z);
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) c.fillRect(z * (0.12 + i * 0.13), z * 0.14, z * 0.1, z * 0.72);
    },
  },
  circle: {
    name: '魔法陣',
    blur: 2,
    paint: (c, z) => {
      base(c, z, '#ffffff');
      c.strokeStyle = '#141414';
      const m = z / 2;
      for (const [r, wide] of [
        [0.44, 12],
        [0.4, 5],
        [0.27, 6],
      ]) {
        c.lineWidth = wide;
        c.beginPath();
        c.arc(m, m, z * r, 0, 7);
        c.stroke();
      }
      c.lineWidth = 7;
      for (const turn of [0, Math.PI]) {
        c.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = turn - Math.PI / 2 + (i * Math.PI * 2) / 3;
          c.lineTo(m + Math.cos(a) * z * 0.4, m + Math.sin(a) * z * 0.4);
        }
        c.stroke();
      }
      c.fillStyle = '#141414';
      for (let i = 0; i < 24; i++) {
        c.save();
        c.translate(m, m);
        c.rotate((i * Math.PI) / 12);
        c.fillRect(-4, -z * 0.436, 5 + (i % 3) * 5, z * 0.026);
        c.restore();
      }
    },
  },
} satisfies Record<string, Shade>;
export type LampId = keyof typeof LAMPS;

export function paintShade(id: LampId): HTMLCanvasElement | null {
  if (id === 'none') return null;
  const z = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = z;
  canvas.height = z;
  const c = canvas.getContext('2d');
  if (!c) return null;
  LAMPS[id].paint(c, z);
  if (!LAMPS[id].blur || typeof c.filter !== 'string') return canvas;
  const soft = document.createElement('canvas');
  soft.width = z;
  soft.height = z;
  const s2 = soft.getContext('2d');
  if (!s2) return canvas;
  s2.filter = `blur(${LAMPS[id].blur}px)`;
  s2.drawImage(canvas, 0, 0);
  return soft;
}
