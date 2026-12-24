/**
 * 紋樣（2026-12-22，紋章、印章、聲音頻譜謎題、密碼鎖共用）：54 個單色的小圖案（動物、武器、器物、天象、幾何），
 * 畫在中心 (0, 0)、大約 100 × 100 的框裡，用 `@/core/vector` 的圖元，所以 canvas 與 SVG 都能用。
 *
 * 一個紋樣由幾個部分組成：`body` 是實心的形狀（要挖洞時內圈的方向相反，nonzero 就會空出來），`bone` 是有粗細的線
 * （蛇、鹿角、錨的桿子），`line` 是蓋在上面的細節線（給了 `line` 顏色才畫）。
 * 鳶尾花、新月、星、環、菱形的比例參考 TiltTek/heraldry（MIT），其他是本站畫的。
 */
import { type Gradient, num, type Shape } from './index';

type P = readonly [number, number];
interface Part {
  /** 實心 */
  body?: string;
  /** 有粗細的線 */
  bone?: string;
  /** bone 的粗細 */
  w?: number;
  /** 細節線 */
  line?: string;
}

/* ---------- 路徑的小工具 ---------- */

const at = (p: P) => `${num(p[0])} ${num(p[1])}`;
const poly = (pts: readonly P[]) => `M${pts.map(at).join('L')}Z`;
const mirror = (pts: readonly P[]): P[] => pts.map(([x, y]) => [-x, y]);
/** 右半邊（由上到下）加上左右相反的左半邊 */
const both = (right: readonly P[]): P[] => [...right, ...mirror(right).reverse()];
/** 平滑的封閉曲線（通過每一點） */
function smooth(pts: readonly P[], k = 1 / 6): string {
  const n = pts.length;
  const g = (i: number) => pts[(i + n) % n] as P;
  let d = `M${at(g(0))}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    d += `C${at([b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k])} ${at([
      c[0] - (e[0] - b[0]) * k,
      c[1] - (e[1] - b[1]) * k,
    ])} ${at(c)}`;
  }
  return `${d}Z`;
}
/** 圓；hole＝反方向（挖洞） */
const disc = (x: number, y: number, r: number, hole = false) => {
  const s = hole ? 0 : 1;
  return `M${num(x - r)} ${num(y)}A${num(r)} ${num(r)} 0 1 ${s} ${num(x + r)} ${num(y)}A${num(r)} ${num(r)} 0 1 ${s} ${num(x - r)} ${num(y)}Z`;
};
const box = (x: number, y: number, w: number, h: number, hole = false) =>
  hole
    ? `M${num(x)} ${num(y)}V${num(y + h)}H${num(x + w)}V${num(y)}Z`
    : `M${num(x)} ${num(y)}H${num(x + w)}V${num(y + h)}H${num(x)}Z`;
const polar = (r: number, deg: number, cx = 0, cy = 0): P => [
  cx + r * Math.sin((deg * Math.PI) / 180),
  cy - r * Math.cos((deg * Math.PI) / 180),
];
const star = (n: number, r: number, inner: number, turn = 0) =>
  poly(Array.from({ length: n * 2 }, (_, i) => polar(i % 2 ? inner : r, turn + (180 / n) * i)));
const around = (n: number, make: (deg: number) => string, turn = 0) =>
  Array.from({ length: n }, (_, i) => make(turn + (360 / n) * i)).join('');
/** 把一串點轉到某個角度 */
const turned = (pts: readonly P[], deg: number, dx = 0, dy = 0): P[] => {
  const a = (deg * Math.PI) / 180;
  return pts.map(([x, y]) => [
    x * Math.cos(a) - y * Math.sin(a) + dx,
    x * Math.sin(a) + y * Math.cos(a) + dy,
  ]);
};

/* ---------- 圖案 ---------- */

const gear = () => {
  const pts: P[] = [];
  for (let i = 0; i < 10; i++)
    for (const [r, a] of [
      [36, -13],
      [48, -8],
      [48, 8],
      [36, 13],
    ] as const)
      pts.push(polar(r, i * 36 + a));
  return poly(pts) + disc(0, 0, 16, true);
};

const leaf = (len: number, wide: number): P[] => [
  [0, 0],
  [wide, -len * 0.35],
  [wide * 0.8, -len * 0.7],
  [0, -len],
  [-wide * 0.8, -len * 0.7],
  [-wide, -len * 0.35],
];

const wing: readonly P[] = [
  [6, 6],
  [14, -14],
  [30, -34],
  [49, -42],
  [46, -28],
  [48, -14],
  [42, -10],
  [43, 4],
  [35, 6],
  [35, 18],
  [26, 17],
  [24, 28],
  [15, 24],
];

/** 頂點順序：id、名稱、部分 */
const RAW = {
  star5: ['五芒星', [{ body: star(5, 50, 19.1) }]],
  star6: ['六芒星', [{ body: star(6, 50, 28.9) }]],
  star8: ['八角星', [{ body: star(8, 50, 24) }]],
  sun: [
    '太陽',
    [
      {
        body:
          disc(0, 0, 24) +
          around(12, (a) => poly([polar(50, a), polar(27, a + 11), polar(27, a - 11)])),
        line: `${disc(0, 0, 24)}M-10 -4h1M9 -4h1M-9 8Q0 15 9 8`,
      },
    ],
  ],
  crescent: ['新月', [{ body: 'M14 -46A47 47 0 1 0 14 46A38 38 0 1 1 14 -46Z' }]],
  crescentUp: ['仰月', [{ body: 'M-44 -27A45 45 0 1 0 44 -27A50 50 0 0 1 -44 -27Z' }]],
  comet: [
    '彗星',
    [
      {
        body:
          star(5, 24, 10, 0).replace(/-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?/g, (m) =>
            at(
              (m.split(' ').map(Number) as [number, number]).map(
                (v, i) => v + (i ? 24 : -22),
              ) as unknown as P,
            ),
          ) +
          'M-6 6Q14 -18 46 -46Q30 -14 6 14ZM-18 0Q-6 -26 18 -48Q8 -22 -8 4ZM2 26Q24 14 48 -14Q38 20 6 34Z',
      },
    ],
  ],
  lightning: [
    '閃電',
    [
      {
        body: poly([
          [10, -50],
          [-26, 6],
          [-4, 6],
          [-14, 50],
          [28, -12],
          [6, -12],
          [24, -50],
        ]),
      },
    ],
  ],
  flame: [
    '火焰',
    [
      {
        body:
          'M4 -50C8 -30 32 -18 32 14C32 36 18 48 0 48C-18 48 -32 36 -32 14C-32 0 -24 -8 -20 -20C-14 -14 -12 -8 -12 -2C-2 -14 0 -32 4 -50Z' +
          'M0 40C10 40 16 32 16 22C16 10 6 4 2 -6C0 6 -14 10 -14 24C-14 34 -8 40 0 40Z',
      },
    ],
  ],
  drop: [
    '水滴',
    [
      {
        body: 'M0 -50C10 -24 32 -4 32 17A32 32 0 0 1 -32 17C-32 -4 -10 -24 0 -50Z',
        line: 'M-18 18A18 18 0 0 0 -2 34',
      },
    ],
  ],
  mountain: [
    '山',
    [
      {
        body: poly([
          [-50, 38],
          [-16, -34],
          [-2, -8],
          [14, -40],
          [50, 38],
        ]),
        line: 'M-26 -13L-18 -8L-12 -16L-7 -10M4 -20L13 -14L20 -22L24 -18',
      },
    ],
  ],
  rose: [
    '薔薇',
    [
      {
        body: around(5, (a) =>
          smooth(
            turned(
              [
                [0, -8],
                [17, -16],
                [22, -34],
                [12, -46],
                [0, -42],
                [-12, -46],
                [-22, -34],
                [-17, -16],
              ],
              a,
            ),
          ),
        ),
      },
      {
        body: around(5, (a) =>
          poly(
            turned(
              [
                [0, -42],
                [5, -30],
                [-5, -30],
              ],
              a + 36,
            ),
          ),
        ),
        line:
          disc(0, 0, 12) + around(5, (a) => `M${at(polar(14, a + 36))}L${at(polar(30, a + 36))}`),
      },
    ],
  ],
  fleur: [
    '鳶尾花',
    [
      {
        body:
          'M0 -50C16 -32 15 -12 6 2H-6C-15 -12 -16 -32 0 -50Z' +
          'M6 2C14 -10 28 -22 40 -18C50 -14 48 0 38 2C42 -6 36 -12 30 -8C22 -4 16 0 14 6Z' +
          'M-6 2L-14 6C-16 0 -22 -4 -30 -8C-36 -12 -42 -6 -38 2C-48 0 -50 -14 -40 -18C-28 -22 -14 -10 -6 2Z' +
          'M-8 14L-8 24C-16 26 -24 32 -32 40C-30 26 -20 16 -8 14Z' +
          'M8 14C20 16 30 26 32 40C24 32 16 26 8 24Z' +
          'M-6 14H6L10 42L0 34L-10 42Z' +
          'M-24 4H24V14H-24Z',
      },
    ],
  ],
  tree: [
    '大樹',
    [
      {
        body: poly([
          [-6, 10],
          [6, 10],
          [8, 36],
          [20, 48],
          [4, 44],
          [0, 50],
          [-4, 44],
          [-20, 48],
          [-8, 36],
        ]),
      },
      {
        body: smooth([
          [0, -50],
          [18, -46],
          [26, -34],
          [42, -26],
          [44, -8],
          [34, 6],
          [18, 10],
          [8, 18],
          [-8, 18],
          [-18, 10],
          [-34, 6],
          [-44, -8],
          [-42, -26],
          [-26, -34],
          [-18, -46],
        ]),
        line: 'M0 12V-22M0 -2L16 -18M0 4L-16 -12',
      },
    ],
  ],
  wheat: [
    '麥穗',
    [
      { bone: 'M0 48V-30', w: 5 },
      {
        body: [-40, -26, -12, 2, 16]
          .map((y, i) =>
            i
              ? smooth(turned(leaf(24, 6), 38, 2, y + 14)) +
                smooth(turned(leaf(24, 6), -38, -2, y + 14))
              : smooth(turned(leaf(24, 6), 0, 0, -26)),
          )
          .join(''),
      },
    ],
  ],
  feather: [
    '羽毛',
    [
      {
        body: smooth([
          [30, -48],
          [36, -24],
          [26, 2],
          [4, 22],
          [-12, 28],
          [-16, 8],
          [-8, -16],
          [10, -38],
        ]),
        line: 'M26 -38Q8 -8 -14 28M12 -14L26 -18M2 2L18 2M6 -22L8 -10M-8 6L-2 14',
      },
      { bone: 'M-10 24L-28 48', w: 5 },
    ],
  ],
  crown: [
    '王冠',
    [
      {
        body:
          poly([
            [-42, 30],
            [-48, -22],
            [-24, 2],
            [0, -34],
            [24, 2],
            [48, -22],
            [42, 30],
          ]) +
          disc(-48, -26, 6) +
          disc(0, -40, 7) +
          disc(48, -26, 6),
        line: 'M-40 16H40',
      },
    ],
  ],
  sword: [
    '長劍',
    [
      {
        body: poly([
          [0, -50],
          [7, -40],
          [7, 18],
          [-7, 18],
          [-7, -40],
        ]),
        line: 'M0 -38V16',
      },
      { body: `${box(-24, 18, 48, 8)}${box(-4, 26, 8, 16)}${disc(0, 45, 6)}` },
    ],
  ],
  swords: [
    '交叉的劍',
    [-42, 42].flatMap((a) => [
      {
        body: poly(
          turned(
            [
              [0, -50],
              [6, -41],
              [6, 24],
              [-6, 24],
              [-6, -41],
            ],
            a,
          ),
        ),
        line: `M${at(turned([[0, -36]], a)[0] as P)}L${at(turned([[0, 22]], a)[0] as P)}`,
      },
      {
        body: poly(
          turned(
            [
              [-17, 24],
              [17, 24],
              [17, 31],
              [4, 31],
              [4, 48],
              [-4, 48],
              [-4, 31],
              [-17, 31],
            ],
            a,
          ),
        ),
      },
    ]),
  ],
  axe: [
    '戰斧',
    [
      { body: box(-4, -46, 8, 96) },
      {
        body: 'M4 -34C16 -36 26 -44 32 -50C44 -30 44 -6 32 12C26 4 16 -4 4 -6ZM-4 -34V-6L-20 -20Z',
        line: 'M30 -38Q37 -19 30 0',
      },
    ],
  ],
  hammer: [
    '鎚子',
    [
      { body: box(-5, -14, 10, 64) },
      {
        body: poly([
          [-34, -44],
          [24, -44],
          [36, -34],
          [36, -24],
          [24, -14],
          [-34, -14],
        ]),
        line: 'M-22 -44V-14',
      },
    ],
  ],
  key: [
    '鑰匙',
    [
      {
        body:
          disc(0, -30, 20) +
          disc(0, -30, 10, true) +
          box(-5, -12, 10, 60) +
          box(5, 20, 16, 8) +
          box(5, 36, 20, 9),
      },
    ],
  ],
  anchor: [
    '船錨',
    [
      {
        body:
          disc(0, -40, 10) + disc(0, -40, 4.5, true) + box(-4.5, -31, 9, 72) + box(-22, -22, 44, 8),
      },
      { bone: 'M-37 12C-34 32 -18 42 0 42C18 42 34 32 37 12', w: 9 },
      {
        body:
          poly([
            [-48, 18],
            [-38, -2],
            [-26, 18],
          ]) +
          poly([
            [48, 18],
            [26, 18],
            [38, -2],
          ]),
      },
    ],
  ],
  ship: [
    '帆船',
    [
      { bone: 'M0 20V-48', w: 4 },
      { body: 'M-48 16H48C44 34 34 44 22 44H-22C-34 44 -44 34 -48 16Z', line: 'M-42 27H42' },
      { body: 'M4 -42C28 -34 38 -10 36 8H4ZM-4 -36C-20 -26 -30 -8 -32 8H-4Z' },
    ],
  ],
  tower: [
    '塔樓',
    [
      {
        body:
          poly([
            [-34, -48],
            [-20, -48],
            [-20, -38],
            [-8, -38],
            [-8, -48],
            [8, -48],
            [8, -38],
            [20, -38],
            [20, -48],
            [34, -48],
            [34, -24],
            [26, -18],
            [30, 48],
            [-30, 48],
            [-26, -18],
            [-34, -24],
          ]) +
          'M-10 48H10V28A10 10 0 0 0 -10 28Z' +
          box(-4, -8, 8, 16, true),
        line: 'M-26 -18H26',
      },
    ],
  ],
  gate: [
    '城堡',
    [
      {
        body:
          poly([
            [-50, -30],
            [-42, -30],
            [-42, -22],
            [-34, -22],
            [-34, -30],
            [-24, -30],
            [-24, -8],
            [-10, -8],
            [-10, -40],
            [-4, -40],
            [-4, -34],
            [4, -34],
            [4, -40],
            [10, -40],
            [10, -8],
            [24, -8],
            [24, -30],
            [34, -30],
            [34, -22],
            [42, -22],
            [42, -30],
            [50, -30],
            [50, 40],
            [-50, 40],
          ]) +
          'M-11 40H11V24A11 11 0 0 0 -11 24Z' +
          box(-40, -4, 6, 14, true) +
          box(34, -4, 6, 14, true),
      },
    ],
  ],
  book: [
    '書',
    [
      {
        body: 'M0 -28C-12 -38 -32 -38 -48 -32V34C-32 28 -12 28 0 38C12 28 32 28 48 34V-32C32 -38 12 -38 0 -28Z',
        line: 'M0 -28V38M-38 -20Q-22 -24 -10 -17M-38 -6Q-22 -10 -10 -3M-38 8Q-22 4 -10 11M38 -20Q22 -24 10 -17M38 -6Q22 -10 10 -3M38 8Q22 4 10 11',
      },
    ],
  ],
  scales: [
    '天平',
    [
      {
        body:
          box(-3, -40, 6, 78) +
          poly([
            [-20, 46],
            [-14, 38],
            [14, 38],
            [20, 46],
          ]) +
          disc(0, -42, 7),
      },
      { bone: 'M-36 -28H36', w: 5 },
      { bone: 'M-36 -28L-48 8M-36 -28L-24 8M36 -28L24 8M36 -28L48 8', w: 2.5 },
      { body: 'M-50 8H-22A14 14 0 0 1 -50 8ZM22 8H50A14 14 0 0 1 22 8Z' },
    ],
  ],
  bell: [
    '鐘',
    [
      {
        body: `M0 -42C20 -42 28 -26 28 -6C28 12 34 22 42 30H-42C-34 22 -28 12 -28 -6C-28 -26 -20 -42 0 -42Z${disc(0, 38, 9)}${disc(0, -44, 6)}`,
        line: 'M-32 18H32',
      },
    ],
  ],
  hourglass: [
    '沙漏',
    [
      { body: `${box(-32, -48, 64, 9)}${box(-32, 39, 64, 9)}` },
      {
        body: 'M-25 -39H25C25 -16 6 -10 6 0C6 10 25 16 25 39H-25C-25 16 -6 10 -6 0C-6 -10 -25 -16 -25 -39Z',
        line: 'M-17 -22H17M-15 34Q0 14 15 34',
      },
    ],
  ],
  chalice: [
    '聖杯',
    [
      {
        body: 'M-30 -46H30C32 -14 20 2 5 7V28C10 34 18 38 24 46H-24C-18 38 -10 34 -5 28V7C-20 2 -32 -14 -30 -46Z',
        line: 'M-29 -32H29M-8 16H8',
      },
    ],
  ],
  horseshoe: [
    '馬蹄鐵',
    [
      {
        body: `M-24 48H-42C-30 24 -46 6 -46 -10C-46 -34 -26 -48 0 -48C26 -48 46 -34 46 -10C46 6 30 24 42 48H24C14 26 28 8 28 -8C28 -22 16 -31 0 -31C-16 -31 -28 -22 -28 -8C-28 8 -14 26 -24 48Z`,
        line: 'M-37 -12h.5M36 -12h.5M-28 -30h.5M28 -30h.5M-33 8h.5M33 8h.5',
      },
    ],
  ],
  gear: ['齒輪', [{ body: gear() }]],
  candle: [
    '蠟燭',
    [
      { body: box(-10, -14, 20, 46), line: 'M-10 -4Q-4 2 -4 10' },
      { body: 'M0 -50C6 -40 9 -34 9 -28A9 9 0 0 1 -9 -28C-9 -34 -6 -40 0 -50Z' },
      { body: 'M-34 32H34C32 42 24 48 12 48H-12C-24 48 -32 42 -34 32Z' },
    ],
  ],
  eye: [
    '眼睛',
    [
      {
        body: `M-50 0C-32 -28 -14 -34 0 -34C14 -34 32 -28 50 0C32 28 14 34 0 34C-14 34 -32 28 -50 0ZM-38 0C-24 18 -12 24 0 24C12 24 24 18 38 0C24 -18 12 -24 0 -24C-12 -24 -24 -18 -38 0Z${disc(0, 0, 17)}${disc(0, 0, 6, true)}`,
      },
    ],
  ],
  hand: [
    '手掌',
    [
      {
        body: 'M-22 48L-24 18L-44 -6C-48 -12 -40 -18 -34 -13L-22 0V-32C-22 -40 -11 -40 -11 -32V-8H-9V-42C-9 -51 3 -51 3 -42V-8H5V-38C5 -46 16 -46 16 -38V-6H18V-26C18 -34 29 -34 29 -26V14C29 28 24 34 22 48Z',
        line: 'M-14 18Q2 6 20 12M-10 34Q-4 18 8 14',
      },
    ],
  ],
  heart: [
    '心',
    [
      {
        body: 'M0 44C-26 24 -46 6 -46 -16C-46 -32 -34 -42 -22 -42C-12 -42 -4 -36 0 -26C4 -36 12 -42 22 -42C34 -42 46 -32 46 -16C46 6 26 24 0 44Z',
      },
    ],
  ],
  skull: [
    '骷髏',
    [
      {
        body:
          'M0 -48C28 -48 42 -30 42 -8C42 6 36 14 26 20V34C26 42 20 46 12 46H-12C-20 46 -26 42 -26 34V20C-36 14 -42 6 -42 -8C-42 -30 -28 -48 0 -48Z' +
          disc(-17, -4, 11, true) +
          disc(17, -4, 11, true) +
          'M0 10L-6 22H6Z',
        line: 'M-9 32V46M0 32V46M9 32V46',
      },
    ],
  ],
  lion: [
    '獅首',
    [
      { body: star(16, 50, 38, 0) },
      {
        body: smooth(
          both([
            [6, -28],
            [20, -34],
            [28, -26],
            [25, -12],
            [26, 4],
            [18, 20],
            [10, 32],
            [0, 36],
          ]),
        ),
        line: 'M-17 -8L-7 -5M17 -8L7 -5M-5 12H5L0 18ZM0 18V24M0 24Q-6 30 -12 25M0 24Q6 30 12 25M-3 -20V-2M3 -20V-2',
      },
    ],
  ],
  wolf: [
    '狼首',
    [
      {
        body: poly(
          both([
            [8, -22],
            [28, -50],
            [36, -14],
            [48, 6],
            [36, 10],
            [38, 22],
            [22, 22],
            [12, 44],
            [0, 50],
          ]),
        ),
        line: 'M-24 -2L-10 6M24 -2L10 6M-6 32H6L0 40ZM-12 10L-8 30M12 10L8 30',
      },
    ],
  ],
  stag: [
    '鹿首',
    [
      {
        bone: 'M-9 -8C-14 -22 -34 -20 -40 -46M9 -8C14 -22 34 -20 40 -46M-33 -26C-26 -30 -24 -38 -24 -46M33 -26C26 -30 24 -38 24 -46M-19 -16C-12 -22 -10 -30 -10 -38M19 -16C12 -22 10 -30 10 -38',
        w: 5,
      },
      {
        body: poly(
          both([
            [8, -8],
            [16, -2],
            [38, -8],
            [32, 8],
            [17, 10],
            [12, 32],
            [9, 46],
            [0, 50],
          ]),
        ),
        line: 'M-12 8L-7 11M12 8L7 11M-5 40H5',
      },
    ],
  ],
  eagle: [
    '展翅的鷹',
    [
      {
        body: poly(wing.map((p) => p)) + poly([...mirror(wing)].reverse()),
        line: 'M18 8L40 -26M12 14L34 -4M-18 8L-40 -26M-12 14L-34 -4',
      },
      {
        body: 'M-3 -48C6 -52 14 -46 13 -38L22 -34L12 -31C10 -26 12 -22 13 -16C16 0 12 16 6 26H-6C-12 16 -14 0 -9 -16C-7 -24 -12 -30 -10 -38C-9 -44 -7 -46 -3 -48Z',
        line: 'M4 -40h1',
      },
      {
        body: poly([
          [-6, 24],
          [6, 24],
          [16, 46],
          [7, 42],
          [0, 50],
          [-7, 42],
          [-16, 46],
        ]),
      },
      {
        bone: 'M-9 22L-20 34M-20 34L-28 32M-20 34L-22 42M9 22L20 34M20 34L28 32M20 34L22 42',
        w: 3,
      },
    ],
  ],
  raven: [
    '渡鴉',
    [
      {
        body: 'M-46 -26L-28 -32C-26 -42 -8 -44 -2 -32C2 -22 14 -14 26 -4L50 26L24 18C14 28 0 30 -10 24C-26 16 -32 -2 -28 -20Z',
        line: 'M-20 -30h1M-6 -6C2 6 14 12 26 14M-8 4C0 14 8 18 16 18',
      },
      { bone: 'M-4 26L-8 46M8 25L6 46M-16 47H0M-1 47H14', w: 3.5 },
    ],
  ],
  snake: [
    '蛇',
    [
      { bone: 'M-22 -34C6 -46 34 -34 24 -16C14 0 -30 -8 -30 12C-30 30 24 20 34 44', w: 10 },
      {
        body: smooth([
          [-14, -42],
          [-30, -46],
          [-46, -36],
          [-42, -26],
          [-26, -24],
          [-14, -30],
        ]),
        line: 'M-34 -37h1',
      },
      { bone: 'M-44 -32L-52 -26M-44 -32L-54 -34', w: 2.5 },
    ],
  ],
  fish: [
    '魚',
    [
      {
        body: 'M-46 2C-30 -24 6 -28 26 -4L46 -24C42 -8 42 10 46 26L26 6C6 30 -30 28 -46 2Z',
        line: 'M-32 -2h1M-18 -14Q-10 2 -18 16M0 -10Q6 2 0 12M12 -6Q16 1 12 8',
      },
    ],
  ],
  octopus: [
    '章魚',
    [
      {
        bone: 'M-12 8C-20 22 -44 14 -44 0C-44 -8 -34 -8 -34 -2M12 8C20 22 44 14 44 0C44 -8 34 -8 34 -2M-8 12C-14 32 -36 28 -36 42C-34 50 -24 46 -26 40M8 12C14 32 36 28 36 42C34 50 24 46 26 40M-3 12C-4 30 -14 34 -12 48M3 12C4 30 14 34 12 48',
        w: 7,
      },
      {
        body: smooth(
          both([
            [6, -49],
            [22, -40],
            [26, -22],
            [18, -6],
            [20, 8],
            [8, 16],
          ]),
        ),
        line: 'M-9 -4h1M9 -4h1',
      },
    ],
  ],
  moth: [
    '蛾',
    [
      {
        body:
          smooth([
            [4, -14],
            [20, -34],
            [46, -38],
            [44, -16],
            [28, 0],
            [6, 2],
          ]) +
          smooth([
            [5, 2],
            [24, 4],
            [34, 18],
            [26, 38],
            [12, 30],
            [4, 14],
          ]) +
          smooth([
            [-6, 2],
            [-28, 0],
            [-44, -16],
            [-46, -38],
            [-20, -34],
            [-4, -14],
          ]) +
          smooth([
            [-4, 14],
            [-12, 30],
            [-26, 38],
            [-34, 18],
            [-24, 4],
            [-5, 2],
          ]),
        line: `${disc(30, -22, 5)}${disc(-30, -22, 5)}`,
      },
      {
        body: smooth(
          both([
            [0, -22],
            [5, -14],
            [6, 4],
            [4, 24],
            [0, 32],
          ]),
        ),
      },
      { bone: 'M-2 -20C-6 -32 -14 -38 -20 -40M2 -20C6 -32 14 -38 20 -40', w: 2.5 },
    ],
  ],
  spider: [
    '蜘蛛',
    [
      {
        bone: 'M-6 -10L-26 -30L-32 -48M6 -10L26 -30L32 -48M-8 -4L-34 -12L-48 -26M8 -4L34 -12L48 -26M-8 2L-34 12L-46 30M8 2L34 12L46 30M-6 6L-22 28L-24 48M6 6L22 28L24 48',
        w: 3.5,
      },
      {
        body:
          disc(0, -8, 11) +
          smooth(
            both([
              [0, 0],
              [14, 8],
              [16, 24],
              [8, 38],
              [0, 40],
            ]),
          ),
        line: 'M0 14L6 22L0 30L-6 22Z',
      },
    ],
  ],
  crossPattee: [
    '寬臂十字',
    [
      {
        body:
          around(4, (a) =>
            poly(
              turned(
                [
                  [-5, 0],
                  [-20, -50],
                  [20, -50],
                  [5, 0],
                ],
                a,
              ),
            ),
          ) + box(-6, -6, 12, 12),
      },
    ],
  ],
  crossLatin: [
    '十字',
    [{ body: `${box(-8, -50, 16, 100)}${box(-32, -26, 24, 16)}${box(8, -26, 24, 16)}` }],
  ],
  lozenge: ['菱形', [{ body: 'M0 -50L34 0L0 50L-34 0Z' }]],
  roundel: ['圓', [{ body: disc(0, 0, 42) }]],
  annulet: ['圓環', [{ body: disc(0, 0, 45) + disc(0, 0, 29, true) }]],
  billet: ['長方', [{ body: box(-24, -45, 48, 90) }]],
} as const satisfies Record<string, readonly [string, readonly Part[]]>;

export type EmblemId = keyof typeof RAW;
export const EMBLEM_IDS = Object.keys(RAW) as EmblemId[];
export const emblemName = (id: EmblemId): string => RAW[id][0];

/** 選單的分組 */
export const EMBLEM_GROUPS: readonly { label: string; ids: readonly EmblemId[] }[] = [
  {
    label: '動物',
    ids: ['lion', 'eagle', 'wolf', 'stag', 'raven', 'snake', 'fish', 'octopus', 'moth', 'spider'],
  },
  {
    label: '武器與建築',
    ids: ['sword', 'swords', 'axe', 'hammer', 'tower', 'gate', 'ship', 'anchor', 'crown'],
  },
  {
    label: '器物',
    ids: [
      'key',
      'book',
      'scales',
      'bell',
      'hourglass',
      'chalice',
      'candle',
      'gear',
      'horseshoe',
      'feather',
    ],
  },
  { label: '植物與身體', ids: ['fleur', 'rose', 'tree', 'wheat', 'eye', 'hand', 'heart', 'skull'] },
  {
    label: '天象',
    ids: [
      'sun',
      'crescent',
      'crescentUp',
      'star5',
      'star6',
      'star8',
      'comet',
      'lightning',
      'flame',
      'drop',
      'mountain',
    ],
  },
  { label: '幾何', ids: ['crossPattee', 'crossLatin', 'lozenge', 'roundel', 'annulet', 'billet'] },
];
/** Select 的分組選項 */
export const emblemOptions = (): {
  label: string;
  options: { value: EmblemId; label: string }[];
}[] =>
  EMBLEM_GROUPS.map((g) => ({
    label: g.label,
    options: g.ids.map((id) => ({ value: id, label: emblemName(id) })),
  }));

export interface EmblemPaint {
  /** 漸層的座標以 100 的框計（中心 0, 0） */
  fill: string | Gradient;
  /** 外框線的顏色（不給＝沒有） */
  outline?: string;
  /** 外框線的粗細（以 100 的框計） */
  outlineWidth?: number;
  /** 細節線的顏色（不給＝不畫細節） */
  line?: string;
  lineWidth?: number;
}

/** 紋樣的圖元：中心 (0, 0)、約 100 × 100；放大縮小與搬移用外面的 group */
export function emblemShapes(id: EmblemId, p: EmblemPaint): Shape[] {
  const parts: readonly Part[] = RAW[id][1];
  const out: Shape[] = [];
  const o = p.outlineWidth ?? 3;
  /* 線條不能用漸層：取中間的顏色 */
  const solid =
    typeof p.fill === 'string' ? p.fill : p.fill.stops[Math.floor(p.fill.stops.length / 2)]![1];
  for (const s of parts) {
    if (p.outline) {
      if (s.bone)
        out.push({
          type: 'path',
          d: s.bone,
          stroke: p.outline,
          width: (s.w ?? 4) + o,
          cap: 'round',
          join: 'round',
        });
      if (s.body) out.push({ type: 'path', d: s.body, stroke: p.outline, width: o, join: 'round' });
    }
    if (s.bone)
      out.push({
        type: 'path',
        d: s.bone,
        stroke: solid,
        width: s.w ?? 4,
        cap: 'round',
        join: 'round',
      });
    if (s.body) out.push({ type: 'path', d: s.body, fill: p.fill });
    if (s.line && p.line)
      out.push({
        type: 'path',
        d: s.line,
        stroke: p.line,
        width: p.lineWidth ?? 2.4,
        cap: 'round',
        join: 'round',
      });
  }
  return out;
}

/** 放到 (x, y)、大小 size 的一個紋樣 */
export const emblem = (
  id: EmblemId,
  x: number,
  y: number,
  size: number,
  p: EmblemPaint,
): Shape => ({
  type: 'group',
  x,
  y,
  scale: size / 100,
  items: emblemShapes(id, p),
});
