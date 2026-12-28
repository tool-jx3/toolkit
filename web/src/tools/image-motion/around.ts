/**
 * 畫在圖四周的效果：不跟著圖轉或翻面，只跟著圖的中心移動。back 畫在圖的後面、front 畫在前面。
 * 要加新的一種：rules.ts 的 AROUND_IDS、EFFECTS 加一項，strings.ts 加名字，這裡加畫法。
 */
import { makeCanvas } from '@/core/image';
import {
  defaultPopFx,
  defaultPopLook,
  type Mark,
  type PopFx,
  type PopKind,
  type PopShape,
  paintMarks,
  popMarks,
} from '@/core/popfx';
import { hashUnit } from '@/core/timeline';
import { twinklePath } from '@/core/vector/charms';
import { alpha, mix } from '@/core/vector/kit';
import { type Ctx, ctxOf, type Layer } from './canvas';
import { type AroundId, clamp01, frac, lerp } from './rules';

const TAU = Math.PI * 2;

export interface AroundEnv {
  /** 圖的中心、長邊、圖的寬高（像素） */
  x: number;
  y: number;
  u: number;
  w: number;
  h: number;
  /** 整段的進度，p＝0 與 p＝1 一樣 */
  p: number;
  strength: number;
  times: number;
  random: number;
  color: string;
  seed: number;
  /** 登場退場時跟著淡入淡出（0～1） */
  presence: number;
}
type Paint = (c: Ctx, e: AroundEnv) => void;

/** 一粒一粒的：每粒有自己的起點，在一次裡從 0 活到 1；同一粒每次的位置不同，整段走完回到第一次 */
function each(
  e: AroundEnv,
  n: number,
  paint: (life: number, r: (channel: number) => number, i: number) => void,
): void {
  for (let i = 0; i < n; i++) {
    const q = e.p * e.times + hashUnit(e.seed, i, 60);
    const round = ((Math.floor(q) % e.times) + e.times) % e.times;
    paint(frac(q), (channel) => hashUnit(e.seed, i * 131 + round, 61 + channel), i);
  }
}
const many = (e: AroundEnv, most: number): number => Math.max(2, Math.round(most * e.strength));
const dot = (c: Ctx, x: number, y: number, r: number, color: string, a: number): void => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(0.4, alpha(color, a * 0.6));
  g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

/* 動畫風的圖案會挖洞，要先畫在自己的一層；各處輪流用同一張 */
let popLayer: Layer | null = null;
/** 動畫風的平塗圖案（core/popfx）鋪在圖的四周；keep 只留一部分（繞圈時分成圖前面與後面） */
function pop(
  kind: PopKind,
  shape: PopShape,
  change: Partial<PopFx> = {},
  keep: (m: Mark, fx: PopFx) => boolean = () => true,
): Paint {
  return (c, e) => {
    if (e.strength <= 0 || e.presence <= 0) return;
    const [w, h] = [Math.ceil(e.w + e.u * 0.5), Math.ceil(e.h + e.u * 0.5)];
    const fx: PopFx = {
      ...defaultPopFx(kind, w, h),
      shape,
      seconds: 1,
      amount: lerp(0.4, 1.8, e.strength),
      seed: e.seed,
      ...change,
    };
    /* 圖案有大小，留一圈邊才不會被切齊 */
    const pad = Math.ceil(Math.min(w, h) * 0.2);
    const [W, H] = [w + pad * 2, h + pad * 2];
    popLayer ??= makeCanvas(W, H);
    popLayer.width = W;
    popLayer.height = H;
    const x = ctxOf(popLayer);
    x.translate(pad, pad);
    const marks = popMarks(fx, frac(e.p * e.times)).filter((m) => keep(m, fx));
    paintMarks(x, marks, fx, { ...defaultPopLook(), colors: [e.color] });
    if (kind === 'fall') {
      /* 從上面落到下面：進來和出去的地方淡掉 */
      const g = x.createLinearGradient(0, -pad / 2, 0, h + pad / 2);
      for (const [at, v] of [
        [0, 0],
        [0.2, 1],
        [0.8, 1],
        [1, 0],
      ] as const)
        g.addColorStop(at, alpha('#000000', v));
      x.globalCompositeOperation = 'destination-in';
      x.fillStyle = g;
      x.fillRect(-pad, -pad, W, H);
    }
    c.globalAlpha = e.presence;
    c.drawImage(popLayer, e.x - W / 2, e.y - H / 2);
  };
}
/** 繞圈的圖案在圖的前面還是後面 */
const nearSide = (m: Mark, fx: PopFx): boolean => m.type === 'shape' && m.y >= fx.y * fx.height;

export const AROUND: Record<AroundId, { back?: Paint; front?: Paint }> = {
  rays: {
    back(c, e) {
      const n = 12;
      const r = Math.hypot(e.w, e.h) / 2 + e.u * 0.16;
      /* 每次轉過兩道光的距離：看起來一直轉，頭尾也接得起來 */
      const turn = (e.p * e.times * 2 * TAU) / n;
      const g = c.createRadialGradient(e.x, e.y, e.u * 0.05, e.x, e.y, r);
      g.addColorStop(0, alpha(e.color, 0.95 * e.strength * e.presence));
      g.addColorStop(0.55, alpha(e.color, 0.5 * e.strength * e.presence));
      g.addColorStop(1, alpha(e.color, 0));
      c.fillStyle = g;
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + turn;
        const half = ((i % 2 ? 0.2 : 0.36) * TAU) / n;
        c.moveTo(e.x, e.y);
        c.lineTo(e.x + Math.cos(a - half) * r, e.y + Math.sin(a - half) * r);
        c.lineTo(e.x + Math.cos(a + half) * r, e.y + Math.sin(a + half) * r);
        c.closePath();
      }
      c.fill();
    },
  },
  /* 殘影、動態模糊要重畫圖本身，在 scene.ts */
  after: {},
  mblur: {},
  sparkle: {
    front(c, e) {
      each(e, many(e, 14), (life, r) => {
        const v = Math.sin(clamp01(life / 0.6) * Math.PI);
        if (v <= 0.01) return;
        const x = e.x + (r(1) - 0.5) * e.w * 1.08;
        const y = e.y + (r(2) - 0.5) * e.h * 1.08;
        const size = e.u * (0.03 + 0.06 * r(3)) * v;
        dot(c, x, y, size * 1.1, e.color, 0.5 * v * e.presence);
        c.globalAlpha = v * e.presence;
        c.fillStyle = mix(e.color, '#ffffff', 0.55);
        c.fill(new Path2D(twinklePath(x, y, size)));
        c.globalAlpha = 1;
      });
    },
  },
  ember: {
    front(c, e) {
      each(e, many(e, 34), (life, r) => {
        const x =
          e.x +
          (r(1) - 0.5) * e.w * 0.95 +
          Math.sin(life * TAU * (0.6 + r(2)) + r(3) * TAU) * e.u * 0.035;
        const y = e.y + e.h * (0.5 - r(4) * 0.45) - life * e.u * (0.45 + 0.4 * r(5));
        const a = Math.min(1, life * 8) * (1 - life) ** 1.2 * e.presence;
        const s = e.u * (0.005 + 0.009 * r(6)) * (1 - life * 0.5);
        dot(c, x, y, s * 4, e.color, a * 0.7);
        c.fillStyle = alpha(mix(e.color, '#fff4c8', 0.7 * (1 - life)), a);
        c.beginPath();
        c.arc(x, y, s, 0, TAU);
        c.fill();
      });
    },
  },
  bubble: {
    front(c, e) {
      each(e, many(e, 18), (life, r) => {
        const s = e.u * (0.01 + 0.032 * r(1) ** 2) * Math.min(1, 0.4 + life * 2);
        const x =
          e.x + (r(2) - 0.5) * e.w * 1.05 + Math.sin(life * TAU * 1.5 + r(3) * TAU) * e.u * 0.025;
        const y = e.y + e.h * (0.52 - r(4) * 0.3) - life * e.u * (0.5 + 0.35 * r(5));
        const a = Math.min(1, life * 6) * (life > 0.92 ? (1 - life) / 0.08 : 1) * e.presence;
        c.lineWidth = Math.max(1, s * 0.14);
        c.fillStyle = alpha(e.color, a * 0.16);
        c.strokeStyle = alpha(e.color, a * 0.9);
        c.beginPath();
        c.arc(x, y, s, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = alpha('#ffffff', a * 0.9);
        c.beginPath();
        c.arc(x - s * 0.36, y - s * 0.36, s * 0.2, 0, TAU);
        c.fill();
      });
    },
  },
  smoke: {
    back(c, e) {
      each(e, 26, (life, r) => {
        const a = Math.sin(life * Math.PI) * 0.5 * e.strength * e.presence;
        const x = e.x + (r(1) - 0.5) * e.w * 1.05 + (r(2) - 0.5) * life * e.u * 0.25;
        const y = e.y + (r(3) - 0.35) * e.h * 0.9 - life * e.u * 0.3;
        dot(c, x, y, e.u * lerp(0.1, 0.27, life) * (0.7 + 0.6 * r(4)), e.color, a);
      });
    },
    front(c, e) {
      each({ ...e, seed: e.seed + 1 }, 10, (life, r) => {
        const a = Math.sin(life * Math.PI) * 0.26 * e.strength * e.presence;
        const x = e.x + (r(1) - 0.5) * e.w * 1.1;
        const y = e.y + e.h * (0.5 - r(3) * 0.25) - life * e.u * 0.16;
        dot(c, x, y, e.u * lerp(0.09, 0.22, life), e.color, a);
      });
    },
  },
  spark: {
    front(c, e) {
      const slots = 8;
      const q = e.p * e.times;
      const i = ((Math.floor(q) % e.times) + e.times) % e.times;
      const slot = Math.floor(frac(q) * slots);
      const id = i * slots + slot;
      const calm = slot < 3;
      const wild = hashUnit(e.seed, id, 70) < 0.45;
      if (!(hashUnit(e.seed, i, 71) < e.random ? wild : calm)) return;
      const n = 1 + Math.round(3 * e.strength);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      for (let k = 0; k < n; k++) {
        const r = (ch: number) => hashUnit(e.seed, id * 17 + k, 72 + ch);
        /* 從邊緣的一點沿著圖的外圈爬到另一點 */
        const from = r(1) * TAU;
        const span = (0.5 + r(2) * 1.1) * (r(3) < 0.5 ? -1 : 1);
        const pts: [number, number][] = [];
        for (let j = 0; j <= 9; j++) {
          const a = from + (span * j) / 9;
          const off = 0.92 + (hashUnit(e.seed, id * 17 + k, 90 + j) - 0.5) * 0.3;
          pts.push([e.x + (Math.cos(a) * e.w * off) / 2, e.y + (Math.sin(a) * e.h * off) / 2]);
        }
        const line = () => {
          c.beginPath();
          for (const [j, [x, y]] of pts.entries()) j ? c.lineTo(x, y) : c.moveTo(x, y);
          c.stroke();
        };
        for (const [wide, color, a] of [
          [0.03, e.color, 0.22],
          [0.014, e.color, 0.6],
          [0.005, '#ffffff', 1],
        ] as const) {
          c.lineWidth = Math.max(1, e.u * wide);
          c.strokeStyle = alpha(color, a * e.presence);
          line();
        }
      }
    },
  },
  ring: {
    back(c, e) {
      for (let i = 0; i < 3; i++) {
        const life = frac(e.p * e.times + i / 3);
        const k = 1 - (1 - life) ** 2;
        const a = Math.min(1, life * 6) * (1 - life) ** 1.4 * e.strength * e.presence;
        const r = Math.max(e.w, e.h) * lerp(0.2, 0.72, k);
        c.lineWidth = Math.max(1, e.u * 0.022 * (1 - life));
        c.strokeStyle = alpha(e.color, a);
        c.beginPath();
        c.arc(e.x, e.y, r, 0, TAU);
        c.stroke();
      }
    },
  },
  hearts: { front: pop('rise', 'heart') },
  puff: { front: pop('puff', 'heart', { y: 0.3 }) },
  stars: {
    back: pop('orbit', 'star', {}, (m, fx) => !nearSide(m, fx)),
    front: pop('orbit', 'star', {}, nearSide),
  },
  petals: { front: pop('fall', 'flower') },
  notes: { front: pop('rise', 'note') },
  drip: {
    front(c, e) {
      each(e, many(e, 24), (life, r) => {
        const s = e.u * (0.016 + 0.026 * r(1));
        const x = e.x + (r(2) - 0.5) * e.w * 0.86;
        /* 先在原地變大，再越掉越快 */
        const grow = clamp01(life / 0.35);
        const fall = clamp01((life - 0.35) / 0.65) ** 2;
        const y = e.y + e.h * (0.5 * r(3) - 0.02) + fall * e.u * (0.45 + 0.25 * r(4));
        const a = Math.min(1, life * 8) * clamp01((1 - life) * 5) * e.presence;
        const R = s * (0.35 + 0.65 * grow);
        const tail = R * (1.5 + 2.2 * fall);
        c.globalAlpha = a;
        const g = c.createLinearGradient(x - R, y, x + R, y);
        g.addColorStop(0, mix(e.color, '#ffffff', 0.55));
        g.addColorStop(0.45, e.color);
        g.addColorStop(1, mix(e.color, '#08243c', 0.35));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, y - tail);
        c.bezierCurveTo(x + R * 0.35, y - R * 1.1, x + R, y - R * 0.6, x + R, y);
        c.arc(x, y, R, 0, Math.PI);
        c.bezierCurveTo(x - R, y - R * 0.6, x - R * 0.35, y - R * 1.1, x, y - tail);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.9)';
        c.beginPath();
        c.ellipse(x - R * 0.38, y - R * 0.1, R * 0.16, R * 0.3, 0.3, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      });
    },
  },
  bolt: {
    front(c, e) {
      const slots = 9;
      const q = e.p * e.times;
      const i = ((Math.floor(q) % e.times) + e.times) % e.times;
      const slot = Math.floor(frac(q) * slots);
      const id = i * slots + slot;
      const wild = hashUnit(e.seed, id, 170) < 0.4;
      if (!(hashUnit(e.seed, i, 171) < e.random ? wild : slot < 3)) return;
      /* 從一邊穿過圖到對面，中間岔出幾條細的 */
      const from = hashUnit(e.seed, i, 172) * TAU;
      const far = Math.hypot(e.w, e.h) * 0.56;
      const [dx, dy] = [Math.cos(from), Math.sin(from)];
      const jag = (n: number, wide: number, ch: number) =>
        Array.from({ length: n + 1 }, (_, j) =>
          j && j < n ? (hashUnit(e.seed, id * 31 + j, ch) - 0.5) * wide * e.u : 0,
        );
      const main = jag(14, 0.17, 173).map((off, j): [number, number] => {
        const k = lerp(-far, far, j / 14);
        return [e.x + dx * k - dy * off, e.y + dy * k + dx * off];
      });
      const lines = [{ pts: main, k: 1 }];
      const forks = 1 + Math.round(4 * e.strength);
      for (let n = 0; n < forks; n++) {
        const r = (ch: number) => hashUnit(e.seed, id * 17 + n, 180 + ch);
        const [x, y] = main[2 + Math.floor(r(0) * 10)]!;
        const a = from + (r(1) < 0.5 ? -1 : 1) * (0.4 + r(2) * 0.7);
        const long = e.u * (0.14 + 0.2 * r(3));
        const pts = jag(6, 0.07, 190 + n).map((off, j): [number, number] => {
          const k = (j / 6) * long;
          return [x + Math.cos(a) * k - Math.sin(a) * off, y + Math.sin(a) * k + Math.cos(a) * off];
        });
        lines.push({ pts, k: 0.45 });
      }
      c.lineJoin = 'round';
      c.lineCap = 'round';
      for (const { pts, k } of lines)
        for (const [wide, color, a] of [
          [0.05, e.color, 0.16],
          [0.022, e.color, 0.5],
          [0.008, '#ffffff', 1],
        ] as const) {
          c.lineWidth = Math.max(1, e.u * wide * k);
          c.strokeStyle = alpha(color, a * e.presence * (0.4 + 0.6 * e.strength));
          c.beginPath();
          for (const [j, [x, y]] of pts.entries()) j ? c.lineTo(x, y) : c.moveTo(x, y);
          c.stroke();
        }
    },
  },
};
