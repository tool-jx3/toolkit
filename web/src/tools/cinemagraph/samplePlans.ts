/** 範例圖裡哪些地方會動。座標照 sampleArt.ts 的 1200 × 800。 */
import type { Kind } from './kinds';
import type { SpotPatch } from './model';
import type { Pt } from './rules';

export const SAMPLE_IDS = ['room', 'lake', 'tavern', 'street'] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];
export const SAMPLE_W = 1200;
export const SAMPLE_H = 800;

/** 畫圖和圈範圍共用的位置 */
export const ROOM = {
  window: [620, 70, 1100, 520] as const,
  tv: [
    [118, 262],
    [432, 286],
    [432, 478],
    [118, 500],
  ] as readonly Pt[],
  mug: [560, 640] as const,
  lamp: [512, 330] as const,
  cat: [905, 520] as const,
};
export const LAKE = { horizon: 430, sun: [780, 380] as const };
export const TAVERN = {
  fire: [600, 560] as const,
  candle: [180, 555] as const,
  bowl: [345, 600] as const,
  lamp: [930, 150] as const,
};
export const STREET = {
  signs: [
    [150, 150, 90, 250],
    [930, 120, 190, 80],
    [960, 260, 110, 110],
  ] as const,
  tv: [
    [318, 300],
    [404, 318],
    [404, 398],
    [318, 392],
  ] as readonly Pt[],
  ground: 610,
};

type Plan = SpotPatch & { id: string; kind: Kind };
const at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [x / SAMPLE_W, y / SAMPLE_H]);
const rect = (l: number, t: number, r: number, b: number): Pt[] =>
  at([
    [l, t],
    [r, t],
    [r, b],
    [l, b],
  ]);
const oval = (x: number, y: number, rx: number, ry: number): Pt[] =>
  at(
    Array.from({ length: 8 }, (_, i): Pt => {
      const a = (i * Math.PI) / 4;
      return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
    }),
  );

const [cx, cy] = ROOM.cat;
const [mx, my] = ROOM.mug;
const [lx, ly] = ROOM.lamp;
const [fx, fy] = TAVERN.fire;
const [ax, ay] = TAVERN.candle;
const [bx, by] = TAVERN.bowl;
const [hx, hy] = TAVERN.lamp;

export const SAMPLES: Readonly<Record<SampleId, { name: string; spots: readonly Plan[] }>> = {
  room: {
    name: '雨夜的房間',
    spots: [
      {
        id: 'rain',
        kind: 'rain',
        name: '窗外的雨',
        points: at([
          [656, 80],
          [1068, 80],
          [1068, 511],
          [653, 511],
        ]),
        pick: 'all',
        strokes: [
          /* 貓、窗框不要淋到 */
          { erase: true, size: 0.012, points: [860 / 1200, 0.05, 860 / 1200, 0.68] },
          { erase: true, size: 0.066, points: [(cx - 29) / 1200, (cy - 102) / 800] },
          {
            erase: true,
            size: 0.085,
            points: [(cx - 9) / 1200, (cy - 38) / 800, (cx + 3) / 1200, cy / 800],
          },
          { erase: true, size: 0.022, points: [(cx - 56) / 1200, (cy - 138) / 800] },
          { erase: true, size: 0.022, points: [(cx - 2) / 1200, (cy - 138) / 800] },
        ],
        n: { amount: 62, blur: 22, bloom: 60, drops: 55, angle: 9 },
      },
      {
        id: 'tv',
        kind: 'screen',
        name: '電視',
        style: 'wave',
        points: at(ROOM.tv),
        n: { lines: 45, spill: 45, bright: 110 },
      },
      {
        id: 'steam',
        kind: 'steam',
        name: '熱可可的熱氣',
        points: at([
          [mx, my - 38],
          [mx - 14, my - 120],
          [mx + 22, my - 225],
        ]),
        color: '#ffeedd',
        n: { amount: 62, size: 38 },
      },
      {
        id: 'lamp',
        kind: 'light',
        name: '檯燈',
        style: 'breath',
        points: oval(lx, ly + 20, 130, 150),
        n: { amount: 17, speed: 10, spill: 0 },
      },
      {
        id: 'tail',
        kind: 'sway',
        name: '貓的尾巴',
        style: 'top',
        points: at([
          [cx + 45, cy + 32],
          [cx + 125, cy + 32],
          [cx + 138, cy + 128],
          [cx + 30, cy + 128],
        ]),
        n: { amount: 85, speed: 22, wave: 30 },
      },
      {
        id: 'eye1',
        kind: 'blink',
        name: '貓的左眼',
        points: oval(cx - 47, cy - 107, 12, 11),
        n: { every: 3.5, line: 80, curve: 30, low: 60 },
      },
      {
        id: 'eye2',
        kind: 'blink',
        name: '貓的右眼',
        points: oval(cx - 11, cy - 107, 12, 11),
        n: { every: 3.5, line: 80, curve: 30, low: 60 },
      },
    ],
  },
  lake: {
    name: '湖邊的黃昏',
    spots: [
      {
        id: 'cloud',
        kind: 'flow',
        name: '雲',
        points: at([
          [0, 112],
          [1200, 112],
          [1200, 296],
          [0, 296],
        ]),
        n: { amount: 30, speed: 12 },
      },
      {
        id: 'star',
        kind: 'twinkle',
        name: '星星',
        style: 'star',
        points: rect(0, 0, 1200, 118),
        n: { amount: 70, level: 45, size: 35, speed: 30 },
      },
      {
        id: 'water',
        kind: 'water',
        name: '湖水',
        points: rect(0, LAKE.horizon + 2, 1200, 800),
        strokes: [
          /* 小船 */
          { erase: true, size: 0.034, points: [0.727, 0.704, 0.823, 0.704] },
          { erase: true, size: 0.02, points: [0.776, 0.6, 0.776, 0.68, 0.806, 0.68, 0.782, 0.62] },
        ],
        n: { amount: 48, shine: 55, size: 35 },
      },
      {
        id: 'reed',
        kind: 'sway',
        name: '蘆葦',
        style: 'bottom',
        points: at([
          [0, 420],
          [250, 420],
          [300, 800],
          [0, 800],
        ]),
        n: { amount: 40, speed: 22, wave: 60 },
      },
      {
        id: 'fly',
        kind: 'fall',
        name: '螢火蟲',
        style: 'firefly',
        points: rect(0, 430, 1200, 800),
        n: { amount: 32, size: 36, speed: 45 },
      },
    ],
  },
  tavern: {
    name: '酒館的壁爐',
    spots: [
      {
        id: 'fire',
        kind: 'fire',
        name: '爐火',
        points: at([
          [fx - 95, fy + 4],
          [fx - 105, fy - 70],
          [fx - 50, fy - 165],
          [fx + 5, fy - 190],
          [fx + 60, fy - 160],
          [fx + 105, fy - 70],
          [fx + 95, fy + 4],
        ]),
        n: { amount: 52, spill: 60, flick: 60 },
      },
      {
        id: 'ember',
        kind: 'fall',
        name: '火星',
        style: 'ember',
        points: rect(fx - 110, fy - 235, fx + 110, fy - 10),
        n: { amount: 60, size: 34, speed: 40, angle: 5 },
      },
      {
        id: 'candle',
        kind: 'fire',
        name: '蠟燭',
        points: oval(ax, ay - 62, 15, 26),
        n: { amount: 45, speed: 30, spill: 70 },
      },
      {
        id: 'soup',
        kind: 'steam',
        name: '燉湯的熱氣',
        points: at([
          [bx + 6, by - 30],
          [bx - 6, by - 120],
          [bx + 26, by - 230],
        ]),
        color: '#ffe9cf',
        n: { amount: 48, size: 52 },
      },
      {
        id: 'lamp',
        kind: 'sway',
        name: '吊燈',
        style: 'top',
        points: at([
          [hx - 70, 0],
          [hx + 70, 0],
          [hx + 95, hy + 100],
          [hx - 95, hy + 100],
        ]),
        n: { amount: 32, speed: 18, wave: 0, gust: 20 },
      },
      {
        id: 'glow',
        kind: 'light',
        name: '吊燈的光',
        points: oval(hx, hy + 40, 130, 110),
        n: { amount: 34, speed: 30, spill: 15 },
      },
      {
        id: 'dust',
        kind: 'fall',
        name: '光塵',
        style: 'dust',
        points: rect(60, 120, 1140, 640),
        n: { amount: 26, size: 22, speed: 25 },
      },
    ],
  },
  street: {
    name: '霓虹巷子',
    spots: [
      {
        id: 'windows',
        kind: 'twinkle',
        name: '遠方的燈',
        points: rect(430, 120, 780, 520),
        n: { amount: 55, level: 40, size: 25, flick: 70 },
      },
      {
        id: 'tv',
        kind: 'screen',
        name: '櫥窗的電視',
        style: 'noise',
        points: at(STREET.tv),
        n: { lines: 50, spill: 50, bright: 95 },
      },
      {
        id: 'sign1',
        kind: 'light',
        name: '直的招牌',
        style: 'neon',
        points: rect(140, 140, 250, 410),
        color: '#ff4fa3',
        n: { amount: 85, spill: 25 },
      },
      {
        id: 'sign2',
        kind: 'light',
        name: '圓的招牌',
        style: 'breath',
        points: oval(1015, 315, 75, 75),
        color: '#5de0ff',
        n: { amount: 55, speed: 45, spill: 25 },
      },
      {
        id: 'puddle',
        kind: 'water',
        name: '積水的倒影',
        points: at([
          [230, 640],
          [980, 640],
          [1130, 800],
          [60, 800],
        ]),
        soft: 14,
        strokes: [{ erase: true, size: 0.03, points: [0.632, 0.865, 0.702, 0.865] }],
        n: { amount: 45, size: 22, shine: 30 },
      },
      {
        id: 'steam',
        kind: 'steam',
        name: '人孔蓋的白煙',
        points: at([
          [800, 690],
          [770, 560],
          [840, 400],
        ]),
        color: '#d6d2ff',
        n: { amount: 48, size: 90, soft: 70 },
      },
      {
        id: 'rain',
        kind: 'rain',
        name: '雨',
        style: 'open',
        points: rect(0, 0, 1200, 800),
        pick: 'all',
        n: { amount: 45, angle: 6 },
      },
    ],
  },
};
export const sampleSpots = (id: SampleId): readonly Plan[] => SAMPLES[id].spots;
