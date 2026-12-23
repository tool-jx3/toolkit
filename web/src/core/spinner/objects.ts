/** 載入圖示：沿著圖形走的線，以及小物件。動作參考 ldrs、loaders.css、svg-spinners、SVG-Loaders、react-spinners（都是 MIT），重新用畫布寫。 */
import { type ShapeKind, type ShapeOptions, shapePolygon } from '@/core/shapes';
import {
  clamp01,
  each,
  easeInOut,
  frac,
  lerp,
  linear,
  makeTrack,
  onCircle,
  type Pen,
  type Pt,
  type SpinnerDef,
  step1,
  steps,
  swell,
  TAU,
  type Track,
  trackPoint,
  trackSlice,
  wrap,
} from './pen';

const curve = (n: number, f: (u: number) => Pt): Track =>
  makeTrack(Array.from({ length: n }, (_, i) => f(i / n)));

/** 八字：伯努利雙紐線 */
const INFINITY_TRACK = curve(160, (u) => {
  const a = u * TAU;
  const d = 1 + Math.sin(a) ** 2;
  return { x: (50 * Math.cos(a)) / d, y: (62 * Math.sin(a) * Math.cos(a)) / d };
});
/** 三葉：半徑隨角度起伏三次的外擺線 */
const TREFOIL = curve(180, (u) => {
  const a = u * TAU;
  return {
    x: 14.2 * (Math.sin(a) + 2 * Math.sin(2 * a)),
    y: -14.2 * (Math.cos(a) - 2 * Math.cos(2 * a)) + 4,
  };
});
/** 勒洛三角形：三段圓弧，圓心各在對面的角 */
const REULEAUX = (() => {
  const v = [onCircle(0, 45), onCircle(1 / 3, 45), onCircle(2 / 3, 45)];
  const r = 45 * Math.sqrt(3);
  const pts: Pt[] = [];
  each(3, (i) => {
    const c = v[(i + 2) % 3];
    const from = Math.atan2(v[i].y - c.y, v[i].x - c.x);
    each(24, (j) => {
      const a = from + ((j / 24) * TAU) / 6;
      pts.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r + 5 });
    });
  });
  return makeTrack(pts);
})();
const shapeTrack = (kind: ShapeKind, size: number, o?: ShapeOptions, dy = 0) =>
  makeTrack(shapePolygon(kind, 0, dy, size, { segments: 120, ...o }));

const SQUARE = shapeTrack('roundRect', 40, { width: 78, height: 78, radius: 14 });
const HEART = shapeTrack('heart', 42);
const STAR = shapeTrack('star', 46, { innerRatio: 0.46 }, 3);
const CARDIO = makeTrack(
  [
    [-54, 4],
    [-30, 4],
    [-22, -8],
    [-14, 4],
    [-7, 4],
    [2, -32],
    [13, 30],
    [21, 4],
    [30, 4],
    [36, -4],
    [42, 4],
    [54, 4],
  ].map(([x, y]) => ({ x, y })),
  false,
);

/** 底色的整條路徑＋主色的一段沿著走 */
function run(k: Pen, t: Track, len: number, width: number) {
  const { ctx } = k;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  k.polyPath(t.points.slice(0, -1));
  k.stroke(k.track, width);
  k.polyPath(trackSlice(t, k.p, k.p + len, 120), false);
  k.stroke(k.ink(), width);
}

const sector = (k: Pen, r0: number, r1: number, half: number) => {
  const { ctx } = k;
  ctx.beginPath();
  ctx.arc(0, 0, r1, (-0.25 - half) * TAU, (-0.25 + half) * TAU);
  if (r0 > 0) ctx.arc(0, 0, r0, (-0.25 + half) * TAU, (-0.25 - half) * TAU, true);
  else ctx.lineTo(0, 0);
  ctx.closePath();
};

export const TRACES = {
  'trace-infinity': {
    label: '無限符號',
    period: 1.3,
    box: [112, 56],
    draw: (k) => run(k, INFINITY_TRACK, 0.2, 7 * k.w),
  },
  'trace-square': {
    label: '方形軌跡',
    period: 1.2,
    draw: (k) => run(k, SQUARE, 0.25, 7 * k.w),
  },
  'trace-reuleaux': {
    label: '圓三角軌跡',
    period: 1.2,
    draw: (k) => run(k, REULEAUX, 0.25, 7 * k.w),
  },
  'trace-trefoil': {
    label: '三葉軌跡',
    period: 1.8,
    draw: (k) => run(k, TREFOIL, 0.15, 6 * k.w),
  },
  'trace-heart': {
    label: '愛心軌跡',
    period: 1.4,
    draw: (k) => run(k, HEART, 0.25, 7 * k.w),
  },
  'trace-star': {
    label: '星星軌跡',
    period: 1.6,
    draw: (k) => run(k, STAR, 0.2, 6 * k.w),
  },
  'trace-cardio': {
    label: '心電圖',
    period: 1.8,
    box: [120, 76],
    draw: (k) => {
      const { ctx } = k;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const w = 6 * k.w;
      k.polyPath(CARDIO.points, false);
      k.stroke(k.track, w);
      const head = clamp01(k.p / 0.72);
      const tail = clamp01((k.p - 0.34) / 0.6);
      if (head <= tail) return;
      const n = 36;
      each(n, (i) => {
        const a = lerp(tail, head, i / n);
        const b = lerp(tail, head, (i + 1) / n);
        k.polyPath([trackPoint(CARDIO, a), trackPoint(CARDIO, b)], false);
        k.stroke(
          k.ink((a + b) / 2),
          w,
          Math.min(1, ((i + 1) / n) * 1.6) * Math.min(1, (1 - k.p) * 8),
        );
      });
    },
  },
} satisfies Record<string, SpinnerDef>;

/** 沙漏的上半（尖端在 (0, 0)、朝下），h 是高 */
const BULB = 34;

export const OBJECTS = {
  'thing-pacman': {
    label: '吃豆子',
    period: 0.7,
    box: [120, 66],
    noWeight: true,
    draw: (k) => {
      const { ctx } = k;
      each(3, (i) => {
        const u = (i + 1 - k.p) / 3;
        k.dot(-20 + u * 78, 0, 6, 1, Math.min(1, (1 - u) * 5 + 0.001) * Math.min(1, u * 8));
      });
      const open = 0.02 + 0.11 * (0.5 + 0.5 * Math.cos(k.p * TAU));
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.arc(-26, 0, 31, open * TAU, -open * TAU);
      ctx.closePath();
      k.fill(k.ink(0));
    },
  },
  'thing-hearts': {
    label: '愛心跳動',
    period: 1.2,
    box: [124, 70],
    noWeight: true,
    draw: (k) => {
      each(2, (i) => {
        const s = swell(wrap(k.p + i / 2));
        k.group({ x: i ? 38 : -38, y: 4, turn: i ? 0.06 : -0.06, sx: 0.86 + 0.14 * s }, () => {
          k.heartPath(0, 0, 21);
          k.fill(k.ink(i), 0.3 + 0.6 * s);
        });
      });
      const beat = step1(k.p, [
        [0, 1],
        [0.12, 1.18],
        [0.26, 1],
        [0.4, 1.12],
        [0.58, 1],
        [1, 1],
      ]);
      k.group({ sx: beat }, () => {
        k.heartPath(0, 0, 28);
        k.fill(k.ink(0.5));
      });
    },
  },
  'thing-hourglass': {
    label: '沙漏',
    period: 3,
    draw: (k) => {
      const { ctx } = k;
      const flow = clamp01(k.p / 0.72);
      const turn = k.p < 0.76 ? 0 : easeInOut((k.p - 0.76) / 0.24) / 2;
      const half = 27;
      const bulb = (s: number, top: number) => {
        /* 一半的玻璃裡、從 y＝top 到底邊的沙（s＝-1 上半、1 下半） */
        ctx.beginPath();
        if (s < 0) {
          const w = half * (top / BULB);
          ctx.moveTo(0, 0);
          ctx.lineTo(-w, -top);
          ctx.lineTo(w, -top);
        } else {
          const w = half * ((BULB - top) / BULB);
          ctx.moveTo(-half, BULB);
          ctx.lineTo(-w, BULB - top);
          ctx.lineTo(w, BULB - top);
          ctx.lineTo(half, BULB);
        }
        ctx.closePath();
      };
      k.group({ turn, sx: 0.9 }, () => {
        ctx.beginPath();
        ctx.moveTo(-half - 2, -BULB - 4);
        ctx.lineTo(half + 2, -BULB - 4);
        ctx.lineTo(4, 0);
        ctx.lineTo(half + 2, BULB + 4);
        ctx.lineTo(-half - 2, BULB + 4);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        k.fill(k.track);
        /* 沙的面積隨時間等速增減：高度取平方根 */
        const up = BULB * Math.sqrt(1 - flow);
        const down = BULB * (1 - Math.sqrt(1 - flow));
        if (up > 0.5) {
          bulb(-1, up);
          k.fill(k.ink(0.3));
        }
        if (down > 0.2) {
          bulb(1, down);
          k.fill(k.ink(0.3));
        }
        if (flow > 0 && flow < 1) k.rect(0, (BULB - down) / 2, 2.4, BULB - down, 1, 0.3);
        const bar = 6 * Math.min(1.4, k.w);
        k.rect(0, -BULB - 7, half * 2 + 12, bar, 3, 1);
        k.rect(0, BULB + 7, half * 2 + 12, bar, 3, 1);
      });
    },
  },
  'thing-windmill': {
    label: '風車',
    period: 1.8,
    noWeight: true,
    draw: (k) => {
      const { ctx } = k;
      k.group({ turn: k.p }, () => {
        each(6, (i) =>
          k.group({ turn: i / 6 }, () => {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-4, -20, 8, -44, 30, -36);
            ctx.bezierCurveTo(16, -34, 10, -18, 0, 0);
            ctx.closePath();
            k.fill(k.ink(i / 5));
          }),
        );
        k.dot(0, 0, 5, 0);
      });
    },
  },
  'thing-clock': {
    label: '時鐘',
    period: 6,
    draw: (k) => {
      k.ring(42, 7 * k.w);
      each(12, (i) =>
        k.line(onCircle(i / 12, 31), onCircle(i / 12, 33), 2.4, frac(i, 12), i % 3 ? 0.4 : 1),
      );
      k.line({ x: 0, y: 0 }, onCircle(k.p, 17), 6 * k.w, 0);
      k.line({ x: 0, y: 0 }, onCircle(k.p * 6, 27), 4.5 * k.w, 1);
      k.dot(0, 0, 4.5, 0);
    },
  },
  'thing-signal': {
    label: '訊號',
    period: 1.6,
    draw: (k) =>
      k.group({ y: 34 }, () =>
        each(4, (i) => {
          const on = steps(
            wrap(k.p),
            [
              [0, 0],
              [0.08 + i * 0.15, 0],
              [0.14 + i * 0.15, 1],
              [0.86, 1],
              [0.94, 0],
              [1, 0],
            ],
            linear,
          )[0];
          sector(k, i ? i * 21 - 5 * k.w : 0, i ? i * 21 + 5 * k.w : 10, i ? 0.125 : 0.5);
          k.fill(k.track, 0.8);
          k.fill(k.ink(i / 3), on);
        }),
      ),
  },
} satisfies Record<string, SpinnerDef>;
