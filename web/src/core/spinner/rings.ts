/** 載入圖示：圓環與漣漪。動作參考 svg-spinners、react-spinners、ldrs、css-loaders、SVG-Loaders（都是 MIT），重新用畫布寫。 */
import { bezierEase, each, frac, onCircle, type SpinnerDef, step1, swell, TAU, wrap } from './pen';

const puffSize = bezierEase(0.165, 0.84, 0.44, 1);

/** 日蝕的月牙：外圓 46、內圓 40 往右偏 8 */
const CRESCENT = (() => {
  const x = (8 * 8 + 46 * 46 - 40 * 40) / 16;
  const y = Math.sqrt(46 * 46 - x * x);
  return { outer: Math.atan2(y, x), inner: Math.atan2(y, x - 8) };
})();

export const RINGS = {
  'ring-quarter': {
    label: '四分之一圈',
    period: 0.75,
    draw: (k) => {
      k.ring(43, 10 * k.w);
      k.arc(43, k.p, k.p + 0.25, 10 * k.w);
    },
  },
  'ring-most': {
    label: '四分之三圈',
    period: 0.9,
    draw: (k) => k.arc(43, k.p, k.p + 0.72, 9 * k.w),
  },
  'ring-grow': {
    label: '伸縮圈',
    period: 1.8,
    draw: (k) => {
      const from = step1(k.p, [
        [0, 0],
        [0.5, 0.25],
        [1, 1],
      ]);
      const to = step1(k.p, [
        [0, 0.02],
        [0.5, 0.95],
        [1, 1.02],
      ]);
      k.arc(43, from + k.p, to + k.p, 9 * k.w);
    },
  },
  'ring-tail': {
    label: '彗尾圈',
    period: 1,
    draw: (k) => {
      const { ctx } = k;
      const n = 48;
      ctx.lineCap = 'butt';
      each(n, (i) => {
        const a = (k.p + (i / n) * 0.86 - 0.86 - 0.25) * TAU;
        ctx.beginPath();
        ctx.arc(0, 0, 43, a, a + (0.86 / n) * TAU * 1.06);
        k.stroke(k.ink(frac(i, n)), 8 * k.w, ((i + 1) / n) ** 1.4);
      });
      const h = onCircle(k.p, 43);
      k.dot(h.x, h.y, 4 * k.w, 1);
    },
  },
  'ring-tadpole': {
    label: '蝌蚪圈',
    period: 0.9,
    draw: (k) => {
      const n = 40;
      each(n, (i) => {
        const u = frac(i, n);
        const q = onCircle(k.p - 0.6 * (1 - u), 40);
        k.dot(q.x, q.y, (1 + 7 * u) * Math.min(1.25, k.w), u);
      });
    },
  },
  'ring-dual': {
    label: '內外反轉',
    period: 1.2,
    draw: (k) => {
      each(2, (i) => {
        k.arc(44, k.p + i / 2, k.p + i / 2 + 0.27, 7 * k.w, 0);
        k.arc(25, -k.p + i / 2 + 0.25, -k.p + i / 2 + 0.52, 7 * k.w, 1);
      });
    },
  },
  'ring-triple': {
    label: '三層圈',
    period: 2.4,
    draw: (k) => {
      each(3, (i) => {
        const start = k.p * (3 - i) + i * 0.33;
        k.arc(45 - i * 14, start, start + 0.62, 5 * k.w, frac(i, 3));
      });
    },
  },
  'ring-gyro': {
    label: '立體雙環',
    period: 1.6,
    draw: (k) => {
      const { ctx } = k;
      each(2, (i) => {
        k.group({ turn: i ? -0.125 : 0.125 }, () => {
          const flat = Math.abs(Math.cos((k.p + i / 4) * TAU));
          ctx.beginPath();
          ctx.ellipse(0, 0, 45, Math.max(0.5, 45 * flat), 0, 0, TAU);
          k.stroke(k.ink(i), 6 * k.w, i ? 0.7 : 1);
        });
      });
    },
  },
  'ring-moon': {
    label: '小球繞圈',
    period: 0.9,
    draw: (k) => {
      k.ring(41, 5 * k.w);
      const q = onCircle(k.p, 41);
      k.dot(q.x, q.y, 8 * Math.min(1.2, k.w));
    },
  },
  'ring-eclipse': {
    label: '日蝕',
    period: 0.9,
    noWeight: true,
    draw: (k) => {
      const { ctx } = k;
      k.group({ turn: k.p }, () => {
        ctx.beginPath();
        ctx.arc(0, 0, 46, CRESCENT.outer, TAU - CRESCENT.outer);
        ctx.arc(8, 0, 40, TAU - CRESCENT.inner, CRESCENT.inner, true);
        ctx.closePath();
        k.fill(k.ink());
      });
    },
  },
  'ring-half-disc': {
    label: '半圓旋轉',
    period: 0.9,
    noWeight: true,
    draw: (k) => {
      const { ctx } = k;
      k.group({ turn: k.p }, () => {
        ctx.beginPath();
        ctx.arc(0, 0, 46, Math.PI, TAU);
        ctx.closePath();
        k.fill(k.ink());
      });
    },
  },
  'ring-core': {
    label: '圈心脈動',
    period: 1.2,
    draw: (k) => {
      k.dot(0, 0, 17 * (1 - 0.6 * swell(k.p)), 0);
      each(2, (i) => {
        k.arc(43, k.p + i / 2 - 0.13, k.p + i / 2 + 0.13, 7 * k.w, 1);
      });
    },
  },
  'wave-puff': {
    label: '漣漪',
    period: 1.8,
    draw: (k) => {
      each(2, (i) => {
        const u = wrap(k.p + i / 2);
        k.ctx.beginPath();
        k.ctx.arc(0, 0, 2 + 44 * puffSize(u), 0, TAU);
        k.stroke(k.ink(i), 5 * k.w, Math.min(1, u * 8) * (1 - u));
      });
    },
  },
  'wave-target': {
    label: '同心波',
    period: 2,
    draw: (k) => {
      k.dot(0, 0, 7 + 3 * swell(wrap(k.p * 3)), 0);
      each(3, (i) => {
        const u = wrap(k.p + i / 3);
        k.ctx.beginPath();
        k.ctx.arc(0, 0, 10 + 36 * u, 0, TAU);
        k.stroke(k.ink(frac(i, 3)), 4 * k.w * (1 - u * 0.6), Math.min(1, u * 6) * (1 - u));
      });
    },
  },
  'wave-ripples': {
    label: '層層擴散',
    period: 2,
    noWeight: true,
    draw: (k) => {
      each(4, (i) => {
        const u = wrap(k.p + i / 4);
        k.dot(0, 0, 48 * u, frac(i, 4), (1 - u) * 0.85);
      });
    },
  },
  'wave-pulsar': {
    label: '交替脈動',
    period: 2,
    noWeight: true,
    draw: (k) => {
      each(2, (i) => {
        const s = swell(wrap(k.p + i / 2));
        k.dot(0, 0, 48 * s, i, 1 - 0.65 * s);
      });
    },
  },
  'wave-pulse': {
    label: '單圈脈動',
    period: 1.2,
    noWeight: true,
    draw: (k) => k.dot(0, 0, 48 * puffSize(k.p), 0.5, 1 - k.p),
  },
} satisfies Record<string, SpinnerDef>;
