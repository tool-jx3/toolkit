/** 載入圖示：圓點。動作參考 svg-spinners、SpinKit、loaders.css、react-spinners、ldrs、SVG-Loaders（都是 MIT），重新用畫布寫。 */
import {
  bezierEase,
  each,
  easeIn,
  easeInOut,
  easeOut,
  lerp,
  linear,
  onCircle,
  type Pen,
  type SpinnerDef,
  step1,
  steps,
  swell,
  TAU,
  wrap,
} from './pen';

/** 圓點半徑：粗細倍率只在不會互相重疊的範圍內作用 */
const dotR = (k: Pen, r: number) => r * Math.min(1.35, Math.max(0.5, k.w));

/** 有遠近感的來回：x 是左右位置（−1～1）、size 是大小（近 1、遠 0.47）、alpha 是濃淡 */
const swing = (p: number) => {
  const near = 0.5 + 0.5 * Math.cos((p - 0.75) * TAU);
  return { x: Math.cos(p * TAU), size: lerp(0.47, 1, near), alpha: lerp(0.3, 1, near), near };
};

const hop = (p: number) =>
  step1(p, [
    [0, 0],
    [0.25, 1],
    [0.5, 0],
    [1, 0],
  ]);

const relay = bezierEase(0.36, 0.6, 0.31, 1);
const GRID = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ c: (i % 3) - 1, r: Math.floor(i / 3) - 1 }));
/** 點陣閃爍各點的先後（看起來隨機、每次相同） */
const GRID_DELAY = [0.12, 0.68, 0.4, 0.86, 0.25, 0.55, 0.32, 0.95, 0.74];

const TRIANGLE = [onCircle(0, 36), onCircle(1 / 3, 36), onCircle(2 / 3, 36)];
/** 三角形三個角之間移動 */
const triangleAt = (p: number) => {
  const q = wrap(p) * 3;
  const i = Math.floor(q) % 3;
  const u = easeInOut(q - Math.floor(q));
  const a = TRIANGLE[i];
  const b = TRIANGLE[(i + 1) % 3];
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
};

/** 兩顆圓之間黏住的頸部（靠近時相連、拉遠後斷開）；兩圓在 x 軸上 */
function gooPair(k: Pen, x1: number, r1: number, x2: number, r2: number) {
  /* 兩顆是同一團：多色時也用同一個左右漸層 */
  k.dot(x1, 0, r1);
  k.dot(x2, 0, r2);
  const gap = Math.abs(x2 - x1) - r1 - r2;
  const reach = 9;
  if (gap >= reach || r1 < 1 || r2 < 1) return;
  /* 快斷開前還留著一點寬度，才不會變成一條細線 */
  const near = 0.35 + 0.65 * Math.min(1, Math.max(0, 1 - gap / reach));
  const a = 0.95;
  const dir = x2 > x1 ? 1 : -1;
  const waist = Math.min(r1, r2) * near * 0.85;
  const mid = (x1 + dir * r1 + (x2 - dir * r2)) / 2;
  const { ctx } = k;
  const [ax, ay] = [x1 + dir * r1 * Math.cos(a), r1 * Math.sin(a) * near];
  const [bx, by] = [x2 - dir * r2 * Math.cos(a), r2 * Math.sin(a) * near];
  ctx.beginPath();
  ctx.moveTo(ax, -ay);
  ctx.quadraticCurveTo(mid, -waist * 0.6, bx, -by);
  ctx.lineTo(bx, by);
  ctx.quadraticCurveTo(mid, waist * 0.6, ax, ay);
  ctx.closePath();
  k.fill(k.ink());
}

export const DOTS = {
  'dots-bounce': {
    label: '三點彈跳',
    period: 1,
    box: [100, 70],
    draw: (k) =>
      each(3, (i) => k.dot((i - 1) * 34, 14 - 30 * hop(wrap(k.p - i * 0.1)), dotR(k, 12), i / 2)),
  },
  'dots-fade': {
    label: '三點閃爍',
    period: 1,
    box: [100, 36],
    draw: (k) =>
      each(3, (i) =>
        k.dot((i - 1) * 34, 0, dotR(k, 13), i / 2, 0.2 + 0.8 * swell(wrap(k.p - i * 0.18 + 0.5))),
      ),
  },
  'dots-scale': {
    label: '三點縮放',
    period: 1.4,
    box: [100, 36],
    draw: (k) =>
      each(3, (i) => {
        const s = step1(wrap(k.p - i * 0.12), [
          [0, 0.15],
          [0.4, 1],
          [0.8, 0.15],
          [1, 0.15],
        ]);
        k.dot((i - 1) * 34, 0, dotR(k, 14) * s, i / 2);
      }),
  },
  'dots-relay': {
    label: '三點接力',
    period: 2,
    box: [100, 36],
    draw: (k) =>
      each(4, (i) => {
        const p = wrap(k.p + i / 4);
        const [x, r] = steps(
          p,
          [
            [0, -34, 0],
            [0.25, -34, 1],
            [0.5, 0, 1],
            [0.75, 34, 1],
            [1, 34, 0],
          ],
          relay,
        );
        k.dot(x, 0, dotR(k, 13) * r, (x + 34) / 68);
      }),
  },
  'dots-wave': {
    label: '五點波浪',
    period: 1.2,
    box: [120, 60],
    draw: (k) =>
      each(5, (i) => k.dot((i - 2) * 25, 16 * Math.sin((k.p - i * 0.13) * TAU), dotR(k, 9), i / 4)),
  },
  'dots-rise': {
    label: '五點交錯',
    period: 1.1,
    box: [120, 64],
    draw: (k) =>
      each(5, (i) => {
        const p = wrap(k.p + (i % 2) * 0.5);
        k.dot(
          (i - 2) * 25,
          -20 * Math.sin(p * TAU),
          dotR(k, 11) * (0.4 + 0.6 * (0.5 + 0.5 * Math.cos(p * TAU))),
          i / 4,
        );
      }),
  },
  'dots-stream': {
    label: '流動圓點',
    period: 2.2,
    box: [120, 30],
    draw: (k) =>
      each(5, (i) => {
        const u = wrap(k.p + i / 5);
        k.dot(-52 + 104 * u, 0, dotR(k, 12) * Math.sin(u * Math.PI), u);
      }),
  },
  'dots-spread': {
    label: '擴散收攏',
    period: 1.5,
    box: [136, 34],
    draw: (k) => {
      const far = [58, 36, 14];
      const s = swell(k.p);
      each(6, (i) => {
        const side = i < 3 ? -1 : 1;
        const m = i < 3 ? i : 5 - i;
        const reach = far[m];
        const u = Math.min(1, (s * 58) / reach);
        k.dot(side * Math.min(reach, s * 58), 0, dotR(k, 13) * lerp(1, 0.45 + 0.12 * m, u), i / 5);
      });
    },
  },
  'dots-turn': {
    label: '三點翻轉',
    period: 1.4,
    draw: (k) => {
      const turn = step1(k.p, [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ]);
      k.dot(0, 0, dotR(k, 13), 0.5);
      k.group({ turn }, () => {
        k.dot(-34, 0, dotR(k, 13), 0);
        k.dot(34, 0, dotR(k, 13), 1);
      });
    },
  },
  'dots-trail': {
    label: '來回殘影',
    period: 1.4,
    box: [120, 34],
    draw: (k) =>
      each(6, (j) => {
        const i = 5 - j;
        const x = -44 * Math.cos((k.p - i * 0.03) * TAU);
        k.dot(x, 0, dotR(k, 13) * (1 - i * 0.09), 1 - i / 5, i ? 0.42 - i * 0.06 : 1);
      }),
  },
  'dots-circle-fade': {
    label: '圓點淡出環',
    period: 0.9,
    draw: (k) =>
      each(8, (i) => {
        const q = onCircle(i / 8, 38);
        k.dot(q.x, q.y, dotR(k, 8), i / 8, 0.15 + 0.85 * (1 - wrap(k.p - i / 8)));
      }),
  },
  'dots-circle-scale': {
    label: '圓點縮放環',
    period: 1.2,
    draw: (k) =>
      each(12, (i) => {
        const q = onCircle(i / 12, 40);
        k.dot(
          q.x,
          q.y,
          dotR(k, 8) *
            step1(wrap(k.p - i / 12), [
              [0, 0.15],
              [0.4, 1],
              [0.8, 0.15],
              [1, 0.15],
            ]),
          i / 12,
        );
      }),
  },
  'dots-chase': {
    label: '追逐圓點',
    period: 2,
    draw: (k) =>
      each(6, (i) => {
        const p = wrap(k.p - i * 0.045);
        const turn = step1(p, [
          [0, 0],
          [0.72, 1],
          [1, 1],
        ]);
        const q = onCircle(turn + k.p, 39);
        k.dot(q.x, q.y, dotR(k, 10) * (1 - i * 0.1), 1 - i / 5);
      }),
  },
  'dots-swap': {
    label: '雙點消長',
    period: 2,
    draw: (k) =>
      k.group({ turn: k.p }, () => {
        const s = swell(k.p);
        k.dot(0, -25, dotR(k, 21) * (0.15 + 0.85 * s), 0);
        k.dot(0, 25, dotR(k, 21) * (1 - 0.85 * s), 1);
      }),
  },
  'dots-momentum': {
    label: '甩開雙點',
    period: 2.2,
    draw: (k) =>
      k.group({ turn: k.p * 2 }, () => {
        const d = 14 + 22 * swell(k.p);
        k.dot(-d, 0, dotR(k, 13), 0);
        k.dot(d, 0, dotR(k, 13), 1);
      }),
  },
  'dots-trio': {
    label: '三點開合',
    period: 1.3,
    draw: (k) =>
      each(3, (i) => {
        const q = onCircle(i / 3 + k.p, 34 - 22 * swell(k.p));
        k.dot(q.x, q.y, dotR(k, 13), i / 2);
      }),
  },
  'dots-planets': {
    label: '行星環',
    period: 4,
    draw: (k) => {
      each(8, (i) => {
        const q = onCircle(i / 8 + k.p, 41);
        k.dot(q.x, q.y, dotR(k, 7.5), i / 8);
      });
      each(4, (i) => {
        const q = onCircle(i / 4 - k.p, 19);
        k.dot(q.x, q.y, dotR(k, 6), i / 4);
      });
    },
  },
  'dots-orbit': {
    label: '交錯軌道',
    period: 3,
    draw: (k) =>
      k.group({ turn: k.p }, () => {
        const list = [0, 1]
          .map((i) => ({ i, s: swing(wrap(k.p * 2 + i / 2)) }))
          .sort((a, b) => a.s.near - b.s.near);
        for (const { i, s } of list) k.dot(s.x * 27, 0, dotR(k, 19) * s.size, i, s.alpha);
      }),
  },
  'dots-cross': {
    label: '交叉擺動',
    period: 1.4,
    draw: (k) =>
      each(2, (i) => {
        const s = swing(wrap(k.p + (i ? 0.5 : 0.143)));
        const q = onCircle(i ? 0.125 : 0.375, 34 * s.x);
        k.dot(q.x, q.y, dotR(k, 16) * s.size, i, s.alpha);
      }),
  },
  'dots-quantum': {
    label: '粒子雲',
    period: 6,
    draw: (k) =>
      k.group({ turn: k.p }, () =>
        each(13, (i) => {
          const s = swing(wrap(k.p * 4 + i * 0.382));
          const q = onCircle(i / 13, 40 * s.x);
          k.dot(q.x, q.y, dotR(k, 8.5) * s.size, i / 12, s.alpha);
        }),
      ),
  },
  'dots-spiral': {
    label: '螺旋收放',
    period: 4.8,
    draw: (k) =>
      k.group({ turn: k.p }, () =>
        each(8, (i) => {
          const s = swell(wrap(k.p * 2 + i / 16));
          const q = onCircle(i / 8, 38 * s);
          k.dot(q.x, q.y, dotR(k, 10) * s, i / 7, 0.25 + 0.75 * s);
        }),
      ),
  },
  'dots-metronome': {
    label: '節拍擺動',
    period: 1.6,
    draw: (k) =>
      each(4, (j) => {
        const i = 3 - j;
        const turn = step1(wrap(k.p - i * 0.05), [
          [0, 0],
          [0.12, 0],
          [0.5, 0.5],
          [0.62, 0.5],
          [1, 0],
        ]);
        const q = onCircle(turn - 0.25, 36);
        k.dot(q.x, q.y + 14, dotR(k, 12) * (1 - i * 0.1), 1 - i / 3, 1 - i * 0.22);
      }),
  },
  'dots-cradle': {
    label: '牛頓擺',
    period: 1.4,
    box: [142, 84],
    draw: (k) => {
      const top = -38;
      const len = 66;
      each(4, (i) => {
        const x = (i - 1.5) * 21;
        const p = i === 0 ? k.p : wrap(k.p + 0.5);
        const lift =
          i === 0 || i === 3
            ? p < 0.25
              ? easeOut(p / 0.25)
              : p < 0.5
                ? 1 - easeIn((p - 0.25) / 0.25)
                : 0
            : 0;
        const a = (i ? -1 : 1) * lift * 0.42;
        const bx = x - Math.sin(a) * len;
        const by = top + Math.cos(a) * len;
        k.line({ x, y: top }, { x: bx, y: by }, 1.6 * k.w, i / 3, 0.45);
        k.dot(bx, by, 10.5, i / 3);
      });
    },
  },
  'dots-leap': {
    label: '跳蛙',
    period: 2.4,
    box: [110, 74],
    draw: (k) => {
      /* 每 1/3 輪最左邊的一顆跳到最右邊，同時整排往左退一格 */
      const q = k.p * 3;
      const n = Math.floor(q) % 3;
      const u = easeInOut(q - Math.floor(q));
      each(3, (i) => {
        const slot = (((i - n) % 3) + 3) % 3;
        const hopper = slot === 0;
        const x = hopper ? -36 + 72 * u : (slot - 1) * 36 - 36 * u;
        k.dot(x, 14 - (hopper ? 36 * Math.sin(u * Math.PI) : 0), dotR(k, 13), i / 2);
      });
    },
  },
  'dots-triangle': {
    label: '三角巡迴',
    period: 2.1,
    draw: (k) => {
      each(3, (i) => {
        const q = triangleAt(k.p + i / 3);
        k.dot(q.x, q.y + 8, dotR(k, 11), i / 2);
      });
    },
  },
  'dots-zigzag': {
    label: '之字交會',
    period: 1.6,
    draw: (k) =>
      each(2, (i) => {
        const [x, y] = steps(
          k.p,
          [
            [0, 0, 0],
            [0.17, -24, -34],
            [0.34, 24, -34],
            [0.5, 0, 0],
            [0.67, 24, -34],
            [0.84, -24, -34],
            [1, 0, 0],
          ],
          linear,
        );
        const s = i ? -1 : 1;
        k.dot(x * s, y * s, dotR(k, 12), i);
      }),
  },
  'dots-grid': {
    label: '點陣閃爍',
    period: 1.2,
    draw: (k) =>
      each(9, (i) => {
        const s = swell(wrap(k.p + GRID_DELAY[i]));
        k.dot(GRID[i].c * 32, GRID[i].r * 32, dotR(k, 12) * (1 - 0.5 * s), i / 8, 1 - 0.6 * s);
      }),
  },
  'dots-field': {
    label: '立體點陣',
    period: 1.6,
    box: [110, 92],
    draw: (k) =>
      each(16, (i) => {
        const c = i % 4;
        const r = Math.floor(i / 4);
        const x = (c - r) * 14.5;
        const y = (c + r - 3) * 8;
        const depth = (c + r) / 6;
        const lift = Math.cos((k.p - (c + r) * 0.09) * TAU);
        k.dot(x, y + lift * 13, dotR(k, 6.5) * lerp(0.7, 1, depth), depth, lerp(0.6, 1, depth));
      }),
  },
  'dots-helix': {
    label: '雙螺旋',
    period: 2,
    box: [120, 56],
    draw: (k) => {
      const list: { x: number; y: number; near: number; side: number }[] = [];
      each(8, (i) =>
        each(2, (side) => {
          const a = (k.p - i * 0.085 + side / 2) * TAU;
          list.push({
            x: (i - 3.5) * 14.5,
            y: Math.sin(a) * 20,
            near: 0.5 + 0.5 * Math.cos(a),
            side,
          });
        }),
      );
      for (const d of list.sort((a, b) => a.near - b.near))
        k.dot(d.x, d.y, dotR(k, 7) * lerp(0.5, 1, d.near), d.side, lerp(0.35, 1, d.near));
    },
  },
  'dots-goo': {
    label: '黏黏雙球',
    period: 1.6,
    draw: (k) => {
      const s = swell(k.p);
      k.group({ turn: k.p }, () => {
        const d = 11 + 21 * s;
        const r = dotR(k, 17) - 3 * s;
        gooPair(k, -d, r, d, r);
      });
    },
  },
  'dots-goo-pass': {
    label: '黏黏傳球',
    period: 1.5,
    box: [110, 60],
    draw: (k) => {
      const s = swell(k.p);
      gooPair(k, lerp(-31, -8, s), lerp(9, 24, s), lerp(8, 31, s), lerp(24, 9, s));
    },
    noWeight: true,
  },
  'dots-ball': {
    label: '彈跳球',
    period: 0.8,
    noWeight: true,
    draw: (k) => {
      const [y, sx, sy] =
        k.p < 0.46
          ? [lerp(-30, 30, (k.p / 0.46) ** 2), 1, 1]
          : k.p < 0.54
            ? [
                30 + 3 * swell((k.p - 0.46) / 0.08),
                1 + 0.25 * swell((k.p - 0.46) / 0.08),
                1 - 0.28 * swell((k.p - 0.46) / 0.08),
              ]
            : [lerp(-30, 30, ((1 - k.p) / 0.46) ** 2), 1, 1];
      const near = (y + 30) / 60;
      const { ctx } = k;
      ctx.beginPath();
      ctx.ellipse(0, 47, 6 + 12 * near, 1.5 + 1.5 * near, 0, 0, TAU);
      k.fill(k.track, 0.4 + 0.6 * near);
      k.group({ x: 0, y, sx, sy }, () => k.dot(0, 0, 15));
    },
  },
} satisfies Record<string, SpinnerDef>;
