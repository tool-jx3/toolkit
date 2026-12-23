/** 載入圖示：長條與方塊。動作參考 SpinKit、loaders.css、react-spinners、svg-spinners、ldrs、SVG-Loaders、css-loaders（都是 MIT），重新用畫布寫。 */
import {
  bezierEase,
  each,
  easeInOut,
  easeOut,
  lerp,
  onCircle,
  type SpinnerDef,
  step1,
  steps,
  swell,
  TAU,
  wrap,
} from './pen';

const sway = (list: readonly number[], p: number) => {
  const q = wrap(p) * list.length;
  const i = Math.floor(q);
  return lerp(list[i % list.length], list[(i + 1) % list.length], easeInOut(q - i));
};
/** 等化器每一條的高度（頭尾相接） */
const LEVELS = [
  [0.25, 0.7, 0.4, 0.95, 0.55, 0.8, 0.3, 0.6],
  [0.9, 0.4, 0.65, 0.2, 0.85, 0.35, 0.75, 0.5],
  [0.5, 0.95, 0.3, 0.7, 0.25, 0.9, 0.6, 0.35],
  [0.35, 0.6, 0.85, 0.45, 0.7, 0.2, 0.95, 0.55],
  [0.7, 0.25, 0.55, 0.8, 0.4, 0.65, 0.3, 0.9],
];
const flipEase = bezierEase(0.09, 0.57, 0.49, 0.9);

/** 翻面：先繞橫軸、再繞直軸，各翻兩次；回傳寬高的倍率（負數是背面，圖形對稱所以取原值） */
const flip = (p: number) => {
  const [a, b] = steps(
    p,
    [
      [0, 0, 0],
      [0.25, 0.5, 0],
      [0.5, 0.5, 0.5],
      [0.75, 1, 0.5],
      [1, 1, 1],
    ],
    flipEase,
  );
  return { sy: Math.cos(a * TAU), sx: Math.cos(b * TAU) };
};

/** 四格之間順時針走一圈，每一步走完停一下；格子中心在 ±26 */
const CORNERS = [
  [-26, -26],
  [26, -26],
  [26, 26],
  [-26, 26],
] as const;
const cornerWalk = (p: number, move: number) => {
  const q = wrap(p) * 4;
  const i = Math.floor(q) % 4;
  const u = easeInOut(Math.min(1, (q - Math.floor(q)) / move));
  const a = CORNERS[i];
  const b = CORNERS[(i + 1) % 4];
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u) };
};

/** 滑塊：五塊在 4 × 3 格上，一輪之後每塊換到下一塊的位置 */
const SLIDES: readonly (readonly [number, number, number])[][] = [
  [
    [0, 0, 0],
    [1, 0, 1],
    [12, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 2],
    [2, 1, 2],
    [3, 1, 1],
    [10, 1, 1],
    [11, 1, 0],
    [12, 0, 0],
  ],
  [
    [0, 1, 1],
    [2, 1, 1],
    [3, 1, 0],
    [4, 2, 0],
    [5, 2, 1],
    [8, 2, 1],
    [9, 2, 2],
    [10, 1, 2],
    [11, 1, 1],
    [12, 1, 1],
  ],
  [
    [0, 2, 1],
    [4, 2, 1],
    [5, 2, 2],
    [6, 3, 2],
    [7, 3, 1],
    [12, 3, 1],
  ],
  [
    [0, 3, 1],
    [6, 3, 1],
    [7, 3, 0],
    [8, 2, 0],
    [9, 2, 1],
    [12, 2, 1],
  ],
];

export const BARS = {
  'bars-wave': {
    label: '長條波浪',
    period: 1.2,
    draw: (k) =>
      each(5, (i) => {
        const s = step1(wrap(k.p - i * 0.085), [
          [0, 0.4],
          [0.2, 1],
          [0.4, 0.4],
          [1, 0.4],
        ]);
        k.rect((i - 2) * 21, 0, 12 * Math.min(1.5, k.w), 88 * s, 4, i / 4);
      }),
  },
  'bars-center': {
    label: '中央擴散',
    period: 0.9,
    draw: (k) =>
      each(5, (i) => {
        const s = 1 - 0.6 * swell(wrap(k.p - Math.abs(i - 2) * 0.2));
        k.rect((i - 2) * 21, 0, 12 * Math.min(1.5, k.w), 88 * s, 6, i / 4);
      }),
  },
  'bars-fade': {
    label: '長條閃爍',
    period: 1,
    draw: (k) =>
      each(3, (i) => {
        const s = swell(wrap(k.p - i * 0.15 + 0.5));
        k.rect((i - 1) * 31, 0, 18 * Math.min(1.4, k.w), 58 + 26 * s, 4, i / 2, 0.25 + 0.75 * s);
      }),
  },
  'bars-equalizer': {
    label: '等化器',
    period: 2.4,
    draw: (k) =>
      each(5, (i) => {
        const h = 86 * sway(LEVELS[i], k.p);
        k.rect((i - 2) * 20, 43 - h / 2, 13 * Math.min(1.4, k.w), h, 4, i / 4);
      }),
  },
  'bars-spokes': {
    label: '放射線條',
    period: 1,
    draw: (k) =>
      each(12, (i) => {
        k.line(
          onCircle(i / 12, 24),
          onCircle(i / 12, 43),
          7 * Math.min(1.4, k.w),
          i / 12,
          0.12 + 0.88 * (1 - wrap(k.p - i / 12)),
        );
      }),
  },
  'bars-fan': {
    label: '扇形展開',
    period: 1.8,
    draw: (k) =>
      each(6, (j) => {
        const i = 5 - j;
        const turn = step1(wrap(k.p - i * 0.045), [
          [0, 0],
          [1, 0.5],
        ]);
        k.line(onCircle(turn, 44), onCircle(turn + 0.5, 44), 7 * k.w, 1 - i / 5, 1 - i * 0.16);
      }),
  },
  'bar-slide': {
    label: '來回滑條',
    period: 1.8,
    box: [120, 16],
    draw: (k) => {
      const { ctx } = k;
      const h = 9 * k.w;
      k.rectPath(0, 0, 116, h, h / 2);
      k.fill(k.track);
      k.rectPath(0, 0, 116, h, h / 2);
      ctx.clip();
      k.rect(-84 * Math.cos(k.p * TAU), 0, 70, h, h / 2);
    },
  },
  'bar-sweep': {
    label: '接連掃過',
    period: 2.1,
    box: [120, 16],
    draw: (k) => {
      const { ctx } = k;
      const h = 9 * k.w;
      k.rectPath(0, 0, 116, h, h / 2);
      k.fill(k.track);
      k.rectPath(0, 0, 116, h, h / 2);
      ctx.clip();
      const [a0, a1] = steps(
        k.p,
        [
          [0, -0.35, 0],
          [0.6, 1, 1.9],
          [1, 1, 1.9],
        ],
        easeInOut,
      );
      const [b0, b1] = steps(
        wrap(k.p + 0.45),
        [
          [0, -2, 0],
          [0.6, 1.07, 1.08],
          [1, 1.07, 1.08],
        ],
        easeOut,
      );
      for (const [from, to, u] of [
        [a0, a1, 0],
        [b0, b1, 1],
      ])
        k.rect(-58 + ((from + to) / 2) * 116, 0, (to - from) * 116, h, h / 2, u);
    },
  },
  'block-flip': {
    label: '翻面方塊',
    period: 2.4,
    noWeight: true,
    draw: (k) => {
      const f = flip(k.p);
      k.group({ sx: f.sx, sy: f.sy }, () => k.rect(0, 0, 70, 70, 6));
    },
  },
  'block-triangle': {
    label: '翻面三角',
    period: 2.4,
    noWeight: true,
    draw: (k) => {
      const f = flip(k.p);
      k.group({ sx: f.sx, sy: f.sy }, () => {
        k.polyPath([
          { x: 0, y: -36 },
          { x: 42, y: 36 },
          { x: -42, y: 36 },
        ]);
        k.fill(k.ink());
      });
    },
  },
  'blocks-wander': {
    label: '方塊巡迴',
    period: 1.8,
    draw: (k) =>
      each(2, (i) => {
        const p = wrap(k.p + i / 2);
        const q = cornerWalk(p, 1);
        const s = 1 - 0.5 * swell(wrap(p * 2));
        k.group({ x: q.x * 1.25, y: q.y * 1.25, turn: -p, sx: s }, () =>
          k.rect(0, 0, 26 * Math.min(1.3, k.w), 26 * Math.min(1.3, k.w), 3, i),
        );
      }),
  },
  'blocks-grid': {
    label: '九宮格縮放',
    period: 1.3,
    noWeight: true,
    draw: (k) =>
      each(9, (i) => {
        const c = i % 3;
        const r = Math.floor(i / 3);
        const s = step1(wrap(k.p - (c + 2 - r) * 0.08), [
          [0, 1],
          [0.35, 0],
          [0.7, 1],
          [1, 1],
        ]);
        k.rect((c - 1) * 32, (r - 1) * 32, 31 * s, 31 * s, 2, (c + r) / 4);
      }),
  },
  'blocks-fold': {
    label: '摺疊方塊',
    period: 2.4,
    noWeight: true,
    draw: (k) =>
      k.group({ turn: 0.125 }, () =>
        each(4, (i) => {
          /* 每一格以中心側的邊為軸翻出來、停住、再翻走 */
          const p = wrap(k.p - i * 0.125);
          const [a, b, alpha] = steps(
            p,
            [
              [0, 1, 0, 0],
              [0.1, 1, 0, 0],
              [0.25, 0, 0, 1],
              [0.75, 0, 0, 1],
              [0.9, 0, 1, 0],
              [1, 0, 1, 0],
            ],
            easeInOut,
          );
          k.group({ turn: i / 4, sx: Math.cos((b * TAU) / 4), sy: Math.cos((a * TAU) / 4) }, () =>
            k.rect(-16.5, -16.5, 32, 32, 1, i / 3, alpha),
          );
        }),
      ),
  },
  'blocks-pair': {
    label: '兩塊接力',
    period: 1.8,
    noWeight: true,
    draw: (k) => {
      each(2, (i) => {
        const q = cornerWalk(k.p + i / 2 + (i ? 0.06 : 0), 0.55);
        k.rect(q.x * 0.92, q.y * 0.92, 42, 42, 5, i);
      });
    },
  },
  'blocks-trio': {
    label: '三塊推移',
    period: 2.6,
    noWeight: true,
    draw: (k) => {
      /* 只有一個空格：三塊輪流往空格移，各走一整圈 */
      each(3, (i) => {
        const q = cornerWalk(k.p + i / 3, 1 / 3);
        k.rect(q.x * 0.92, q.y * 0.92, 42, 42, 5, i / 2);
      });
    },
  },
  'blocks-slide': {
    label: '滑塊',
    period: 2.4,
    box: [110, 84],
    noWeight: true,
    draw: (k) =>
      SLIDES.forEach((path) => {
        const [x, y] = steps(
          k.p,
          path.map(([at, c, r]) => [at / 12, c, r] as const),
        );
        k.rect((x - 1.5) * 27, (y - 1) * 27, 23.5, 23.5, 3, x / 3);
      }),
  },
  'blocks-climb': {
    label: '爬坡方塊',
    period: 2.5,
    box: [100, 104],
    draw: (k) => {
      /* 坡面固定，方塊每 1/3 輪往上翻一次，最後和坡面一起往回退：看起來一直往上爬 */
      const q = k.p * 3;
      const n = Math.floor(q);
      const u = easeInOut(q - n);
      const side = 24;
      k.group({ x: -14, y: -8, turn: -0.11 }, () => {
        k.line({ x: -46, y: 24 }, { x: 46, y: 24 }, 5 * k.w, 1);
        const back = u * side;
        k.group({ x: side / 2 - back, y: 24 - 2.5 * k.w, turn: u / 4 }, () => {
          k.rectPath(-side / 2, -side / 2, side, side, 4);
          k.stroke(k.ink(0), 5 * k.w);
        });
        /* 坡面上往後退的刻痕 */
        each(5, (i) => {
          const x = (i - 1.5) * side - back;
          k.line({ x, y: 32 }, { x: x - 6, y: 38 }, 3 * k.w, 1, (44 - Math.abs(x)) / 12);
        });
      });
    },
  },
  'blocks-hash': {
    label: '井字交織',
    period: 2,
    draw: (k) => {
      const t = 16 * Math.min(1.25, k.w);
      const [len, shift] = steps(k.p, [
        [0, 0, 1],
        [0.35, 1, 0],
        [0.7, 0, -1],
        [1, 0, 1],
      ]);
      const l = lerp(t, 88, len);
      const lat = 36 * shift;
      k.group({ turn: 165 / 360 }, () => {
        each(2, (i) => {
          const s = i ? -1 : 1;
          k.rect(lat * s, -17 * s, l, t, t / 2, 0, 0.75);
          k.rect(17 * s, lat * s, t, l, t / 2, 1);
        });
      });
    },
  },
  'blocks-tumble': {
    label: '翻滾方塊',
    period: 1.6,
    box: [126, 84],
    noWeight: true,
    draw: (k) => {
      const turn = step1(k.p, [
        [0, -0.22],
        [0.08, -0.22],
        [0.5, 0.22],
        [0.58, 0.22],
        [1, -0.22],
      ]);
      const q = onCircle(turn, 50);
      const speed = Math.abs(Math.sin(k.p * TAU));
      k.group({ x: q.x, y: q.y + 28, turn }, () =>
        k.group({ sx: 1 + 0.25 * speed, sy: 1 - 0.16 * speed }, () => k.rect(0, 0, 22, 22, 5)),
      );
    },
  },
} satisfies Record<string, SpinnerDef>;
