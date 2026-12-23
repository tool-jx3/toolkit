/** 載入圖示：跑團主題的小物件（骰子、魔法陣、腳印、書、蠟燭、羽毛筆、藥水、怪物的眼睛）。本站自己設計。 */
import { withAlpha } from '@/core/color';
import {
  bezierEase,
  clamp01,
  each,
  easeInOut,
  easeOut,
  lerp,
  mix,
  onCircle,
  type Pen,
  type Pt,
  rotate3,
  type SpinnerDef,
  step1,
  swell,
  TAU,
  type V3,
  wrap,
} from './pen';

const PHI = (1 + Math.sqrt(5)) / 2;
/** 正二十面體：12 個頂點、20 個面（面＝三個兩兩相鄰的頂點） */
const D20 = (() => {
  const v: V3[] = [];
  for (const a of [-1, 1]) for (const b of [-PHI, PHI]) v.push([0, a, b], [a, b, 0], [b, 0, a]);
  const near = (p: V3, q: V3) =>
    Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - 2) < 1e-6;
  const faces: [number, number, number][] = [];
  each(12, (i) => {
    for (let j = i + 1; j < 12; j++)
      for (let m = j + 1; m < 12; m++)
        if (near(v[i], v[j]) && near(v[j], v[m]) && near(v[i], v[m])) faces.push([i, j, m]);
  });
  const r = Math.hypot(1, PHI);
  return { v: v.map((p) => p.map((c) => c / r) as unknown as V3), faces };
})();

/** 光從左上前方來 */
const LIGHT: V3 = [-0.45, -0.65, 0.61];
const dotProduct = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 面的顏色：亮面混白、暗面混黑 */
const shade = (k: Pen, u: number, light: number) =>
  light > 0.5
    ? mix(k.solid(u), '#ffffff', (light - 0.5) * 0.7)
    : mix(k.solid(u), '#000000', (0.5 - light) * 0.75);

/** 拋起、落下、彈一下：回傳離地的高度（0～1） */
const toss = (p: number) =>
  p < 0.7
    ? 4 * (p / 0.7) * (1 - p / 0.7)
    : p < 0.9
      ? 0.6 * ((p - 0.7) / 0.2) * (1 - (p - 0.7) / 0.2)
      : 0;

const groundShadow = (k: Pen, y: number, height: number, r = 24) => {
  k.ctx.beginPath();
  k.ctx.ellipse(0, y, r * (1 - 0.45 * height), 3.5 * (1 - 0.4 * height), 0, 0, TAU);
  k.fill(k.track, 1 - 0.5 * height);
};

/** 骰子六面：法線、面上的兩個方向、點數的位置（−1～1） */
const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [
    [-0.5, -0.5],
    [0.5, 0.5],
  ],
  3: [
    [-0.5, -0.5],
    [0, 0],
    [0.5, 0.5],
  ],
  4: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ],
  5: [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0, 0],
    [-0.5, 0.5],
    [0.5, 0.5],
  ],
  6: [
    [-0.5, -0.55],
    [-0.5, 0],
    [-0.5, 0.55],
    [0.5, -0.55],
    [0.5, 0],
    [0.5, 0.55],
  ],
};
const D6: { n: V3; a: V3; b: V3; pips: number }[] = [
  { n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0], pips: 1 },
  { n: [0, 0, -1], a: [1, 0, 0], b: [0, 1, 0], pips: 6 },
  { n: [1, 0, 0], a: [0, 1, 0], b: [0, 0, 1], pips: 3 },
  { n: [-1, 0, 0], a: [0, 1, 0], b: [0, 0, 1], pips: 4 },
  { n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1], pips: 2 },
  { n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, 1], pips: 5 },
];

/** 一隻鞋印（朝上；前掌與後跟） */
function shoe(k: Pen, u: number, alpha: number) {
  const { ctx } = k;
  ctx.beginPath();
  ctx.ellipse(0, -5, 6.2, 9.5, 0, 0, TAU);
  k.fill(k.ink(u), alpha);
  ctx.beginPath();
  ctx.ellipse(0, 10.5, 4.6, 5, 0, 0, TAU);
  k.fill(k.ink(u), alpha);
}

const flutter = (p: number, i: number) =>
  Math.sin(p * TAU * 2 + i) * 0.6 + Math.sin(p * TAU * 5 + i * 2.1) * 0.4;

/** 火焰：底在 (0, 0)、高 h、尖端左右偏 bend */
function flamePath(k: Pen, h: number, w: number, bend: number) {
  const { ctx } = k;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-w * 1.25, -h * 0.08, -w * 0.75, -h * 0.55, bend, -h);
  ctx.bezierCurveTo(w * 0.95 + bend * 0.4, -h * 0.5, w * 1.2, -h * 0.06, 0, 0);
  ctx.closePath();
}

const pageEase = bezierEase(0.45, 0.05, 0.4, 1);

/** 羽毛筆寫字的筆跡 */
const SCRIPT: Pt[] = Array.from({ length: 90 }, (_, i) => {
  const u = i / 89;
  const a = u * TAU * 3.5;
  return {
    x: -45 + 54 * u + 5 * Math.sin(a),
    y: 32 - 8 * Math.cos(a) * (0.7 + 0.3 * Math.sin(u * 9)),
  };
});

export const TRPG = {
  'trpg-d20': {
    label: '二十面骰',
    period: 1.8,
    noWeight: true,
    still: 0.1,
    draw: (k) => {
      const { ctx } = k;
      const h = toss(k.p);
      groundShadow(k, 45, h);
      const spin = easeOut(clamp01(k.p / 0.92));
      const pts = D20.v.map((p) => rotate3(p, spin + 0.06, spin * 2 + 0.03, 0.03));
      ctx.lineJoin = 'round';
      k.group({ y: 12 - 28 * h }, () => {
        D20.faces.forEach((f, i) => {
          const [a, b, c] = f.map((j) => pts[j]);
          const n: V3 = [
            (a[0] + b[0] + c[0]) / 2.385,
            (a[1] + b[1] + c[1]) / 2.385,
            (a[2] + b[2] + c[2]) / 2.385,
          ];
          if (n[2] <= 0) return;
          k.polyPath([a, b, c].map((q) => ({ x: q[0] * 32, y: q[1] * 32 })));
          const color = shade(k, i / 19, 0.5 + 0.5 * dotProduct(n, LIGHT));
          k.fill(color);
          k.stroke(mix(color, '#ffffff', 0.35), 1);
        });
      });
    },
  },
  'trpg-d6': {
    label: '六面骰',
    period: 1.8,
    noWeight: true,
    still: 0.1,
    draw: (k) => {
      const { ctx } = k;
      const h = toss(k.p);
      groundShadow(k, 45, h);
      const spin = easeOut(clamp01(k.p / 0.92));
      const turn = (p: V3) => rotate3(p, spin + 0.09, spin + 0.12);
      ctx.lineJoin = 'round';
      k.group({ y: 14 - 28 * h }, () => {
        D6.forEach((f, i) => {
          const n = turn(f.n);
          if (n[2] <= 0.001) return;
          const a = turn(f.a);
          const b = turn(f.b);
          const at = (x: number, y: number): Pt => ({
            x: (n[0] + a[0] * x + b[0] * y) * 20,
            y: (n[1] + a[1] * x + b[1] * y) * 20,
          });
          const color = shade(k, i / 5, 0.5 + 0.5 * dotProduct(n, LIGHT));
          k.polyPath([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)]);
          k.fill(color);
          k.stroke(color, 5);
          for (const [x, y] of PIPS[f.pips]) {
            const r = f.pips === 1 ? 0.32 : 0.2;
            k.polyPath(
              Array.from({ length: 16 }, (_, j) =>
                at(x + r * Math.cos((j / 16) * TAU), y + r * Math.sin((j / 16) * TAU)),
              ),
            );
            k.fill('#ffffff');
          }
        });
      });
    },
  },
  'trpg-circle': {
    label: '魔法陣',
    period: 6,
    draw: (k) => {
      const { ctx } = k;
      ctx.lineJoin = 'round';
      const glow = 0.65 + 0.35 * swell(wrap(k.p * 3));
      k.ring(46, 2 * k.w);
      k.ring(36, 2 * k.w);
      k.group({ turn: k.p }, () => {
        each(12, (i) => {
          /* 圈上的符文：三種簡單的刻痕輪流 */
          k.group({ turn: i / 12 }, () => {
            const w = 2.2 * k.w;
            const u = i / 11;
            k.line({ x: 0, y: -44 }, { x: 0, y: -38 }, w, u);
            if (i % 3 === 1) k.line({ x: 0, y: -44 }, { x: 4, y: -41 }, w, u);
            if (i % 3 === 2) k.line({ x: -4, y: -41 }, { x: 4, y: -41 }, w, u);
          });
        });
      });
      each(2, (i) =>
        k.group({ turn: -k.p + i / 6 }, () => {
          k.polyPath([onCircle(0, 36), onCircle(1 / 3, 36), onCircle(2 / 3, 36)]);
          k.stroke(k.ink(i), 2.4 * k.w, glow);
        }),
      );
      k.arc(18, k.p * 2, k.p * 2 + 0.7, 2.4 * k.w, 0.5);
      k.dot(0, 0, 5 + 3 * swell(wrap(k.p * 3)), 0.5, glow);
    },
  },
  'trpg-steps': {
    label: '腳印',
    period: 2.4,
    box: [140, 66],
    noWeight: true,
    draw: (k) =>
      each(5, (i) => {
        /* 依序踩下、停一下再淡掉 */
        const p = wrap(k.p - i * 0.13);
        const alpha = step1(p, [
          [0, 0],
          [0.05, 1],
          [0.45, 1],
          [0.8, 0],
          [1, 0],
        ]);
        const press = 1 + 0.25 * (1 - clamp01(p / 0.08));
        k.group({ x: (i - 2) * 25, y: i % 2 ? 12 : -12, turn: 0.25, sx: press }, () => {
          shoe(k, i / 4, alpha);
        });
      }),
  },
  'trpg-book': {
    label: '翻書',
    period: 1.8,
    box: [116, 84],
    noWeight: true,
    draw: (k) => {
      const { ctx } = k;
      const page = (lift: number, color: string | CanvasGradient, alpha = 1) => {
        /* lift：1＝平放在右邊、−1＝平放在左邊、0＝直立 */
        const x = 48 * lift;
        const up = 34 * Math.sqrt(Math.max(0, 1 - lift * lift));
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.quadraticCurveTo(x * 0.5, -36 - up * 0.45, x, -28 - up * 0.45);
        ctx.lineTo(x, 26 - up * 0.45);
        ctx.quadraticCurveTo(x * 0.5, 18 - up * 0.45, 0, 28);
        ctx.closePath();
        k.fill(color, alpha);
      };
      k.group({ y: 6 }, () => {
        k.rect(0, 1, 104, 60, 5, 0);
        const paper = mix(k.track, '#ffffff', 0.55);
        page(1, paper);
        page(-1, paper);
        each(4, (i) => {
          const y = -16 + i * 11;
          for (const s of [-1, 1]) {
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s * 9, y - 1.5);
            ctx.quadraticCurveTo(s * 24, y - 7, s * (i === 3 ? 28 : 39), y - 4);
            k.stroke(k.ink(1), 2, 0.35);
          }
        });
        each(3, (i) => {
          const u = pageEase(clamp01((k.p - i * 0.12) / 0.7));
          if (u <= 0 || u >= 1) return;
          const lift = Math.cos(u * Math.PI);
          page(lift, mix(paper, k.solid(0), 0.12 + 0.18 * (1 - Math.abs(lift))));
        });
      });
    },
  },
  'trpg-candle': {
    label: '燭火',
    period: 2,
    noWeight: true,
    draw: (k) => {
      const { ctx } = k;
      const f = flutter(k.p, 0);
      const h = 34 + 3.5 * flutter(k.p, 1.7);
      const glow = ctx.createRadialGradient(0, -20, 2, 0, -20, 34);
      glow.addColorStop(0, k.solid(0));
      glow.addColorStop(1, withAlpha(k.solid(0), 0));
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.arc(0, -20, 34, 0, TAU);
      k.fill(glow, 0.22 + 0.06 * f);
      ctx.restore();
      ctx.beginPath();
      ctx.roundRect(-13, 6, 26, 40, [5, 5, 3, 3]);
      k.fill(k.track);
      ctx.beginPath();
      ctx.moveTo(-13, 12);
      ctx.bezierCurveTo(-13, 3, 13, 3, 13, 12);
      ctx.bezierCurveTo(13, 26, 7, 26, 7, 15);
      ctx.bezierCurveTo(4, 12, -2, 12, -4, 16);
      ctx.bezierCurveTo(-5, 21, -13, 21, -13, 12);
      ctx.closePath();
      k.fill(mix(k.track, '#ffffff', 0.45));
      k.rect(0, 2, 2, 9, 1, 0.5, 0.8);
      k.group({ y: 2 }, () => {
        flamePath(k, h, 11, f * 5);
        k.fill(k.ink(0));
        flamePath(k, h * 0.58, 6.5, f * 2.6);
        k.fill(mix(k.solid(0), '#ffffff', 0.6));
      });
    },
  },
  'trpg-quill': {
    label: '羽毛筆',
    period: 2.6,
    box: [116, 100],
    draw: (k) => {
      const { ctx } = k;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const drawn = clamp01(k.p / 0.66);
      const fade = 1 - clamp01((k.p - 0.76) / 0.18);
      const n = Math.round(drawn * (SCRIPT.length - 1));
      if (n > 0) {
        k.polyPath(SCRIPT.slice(0, n + 1), false);
        k.stroke(k.ink(), 3 * k.w, fade);
      }
      const back = easeInOut(clamp01((k.p - 0.7) / 0.3));
      const end = SCRIPT[SCRIPT.length - 1];
      const tip =
        k.p < 0.7
          ? SCRIPT[n]
          : {
              x: lerp(end.x, SCRIPT[0].x, back),
              y: lerp(end.y, SCRIPT[0].y, back) - 14 * Math.sin(back * Math.PI),
            };
      k.group({ x: tip.x, y: tip.y, turn: 0.085 + 0.008 * Math.sin(k.p * TAU * 6) }, () => {
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.bezierCurveTo(-13, -28, -12, -54, 3, -72);
        ctx.bezierCurveTo(14, -52, 13, -30, 0, -14);
        ctx.closePath();
        k.fill(k.track);
        k.line({ x: 0, y: 0 }, { x: 2, y: -64 }, 2, 1);
        each(3, (i) => k.line({ x: 0.5, y: -26 - i * 12 }, { x: 8, y: -36 - i * 11 }, 1.3, 1, 0.5));
      });
    },
  },
  'trpg-potion': {
    label: '藥水',
    period: 2.4,
    draw: (k) => {
      const { ctx } = k;
      const flask = () => {
        ctx.beginPath();
        ctx.moveTo(-9, -40);
        ctx.lineTo(-9, -16);
        ctx.bezierCurveTo(-46, -2, -40, 45, 0, 45);
        ctx.bezierCurveTo(40, 45, 46, -2, 9, -16);
        ctx.lineTo(9, -40);
      };
      ctx.save();
      flask();
      ctx.closePath();
      k.fill(k.track, 0.45);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(-50, 50);
      each(26, (i) => {
        const x = -50 + i * 4;
        ctx.lineTo(x, 8 + 3 * Math.sin((x / 34 + k.p * 2) * TAU));
      });
      ctx.lineTo(50, 50);
      ctx.closePath();
      k.fill(k.ink());
      each(5, (i) => {
        const u = wrap(k.p + i * 0.37);
        k.ctx.beginPath();
        k.ctx.arc(
          [-15, 12, -3, 19, -9][i] + 2 * Math.sin((u * 2 + i) * TAU),
          42 - 32 * u,
          (1.6 + (i % 3) * 1.1) * Math.min(1, u * 5) * Math.min(1, (1 - u) * 8),
          0,
          TAU,
        );
        k.fill('#ffffff', 0.7);
      });
      ctx.restore();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      flask();
      k.stroke(k.ink(), 4 * k.w);
      k.line({ x: -13, y: -41 }, { x: 13, y: -41 }, 5 * k.w, 0.5);
    },
  },
  'trpg-eye': {
    label: '怪物之眼',
    period: 3.2,
    box: [112, 70],
    draw: (k) => {
      const { ctx } = k;
      const open = step1(k.p, [
        [0, 1],
        [0.06, 0.04],
        [0.13, 1],
        [1, 1],
      ]);
      const look = step1(k.p, [
        [0, 0],
        [0.24, 0],
        [0.32, -13],
        [0.5, -13],
        [0.6, 13],
        [0.8, 13],
        [0.9, 0],
        [1, 0],
      ]);
      const lid = () => {
        ctx.beginPath();
        ctx.moveTo(-50, 0);
        ctx.quadraticCurveTo(0, -58 * open, 50, 0);
        ctx.quadraticCurveTo(0, 58 * open, -50, 0);
        ctx.closePath();
      };
      ctx.lineJoin = 'round';
      lid();
      k.fill(k.track);
      ctx.save();
      lid();
      ctx.clip();
      k.dot(look, 0, 20, 0);
      ctx.beginPath();
      ctx.ellipse(look, 0, 4.5, 16, 0, 0, TAU);
      k.fill(mix(k.solid(0), '#000000', 0.75));
      ctx.beginPath();
      ctx.arc(look - 7, -8, 3.6, 0, TAU);
      k.fill('#ffffff', 0.85);
      ctx.restore();
      lid();
      k.stroke(k.ink(1), 4 * k.w);
    },
  },
} satisfies Record<string, SpinnerDef>;
