/** 立體小物：氣球、膠囊、燒瓶、光碟…顏色用調色盤，光影用 puff 或漸層 */

import { rng } from '@/core/artlib/photo/plate';
import type { Prop } from '../model';
import { blend, type Ctx, type Layer, layer, lum, maskPath, type Pt, rgba, toPath } from './base';
import { flow, ribbonPath, spark, TAU } from './pen';
import { puff } from './puff';
import { memo } from './treat';

export interface PropSpec {
  style: Prop;
  w: number;
  h: number;
  a: string;
  b: string;
  c: string;
  line: number;
  amount: number;
  seed: number;
}
const WHITE = '#ffffff';
const up = (c: string, t: number) => blend(c, WHITE, t);
const down = (c: string, t: number) => blend(c, '#000000', t);
const place = (ctx: Ctx, c: Layer, x: number, y: number, w: number, h: number) => {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c as CanvasImageSource, x, y, w, h);
};
const poly = (ctx: Ctx, pts: readonly Pt[], fill: string) => {
  ctx.fillStyle = fill;
  ctx.fill(toPath(pts));
};

/** 綁在下面的線和小蝴蝶結 */
function string(ctx: Ctx, x: number, y: number, h: number, color: string, s: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, s * 0.012);
  ctx.beginPath();
  flow(ctx, [
    [x, y],
    [x + s * 0.05, y + h * 0.25],
    [x - s * 0.05, y + h * 0.5],
    [x + s * 0.03, y + h * 0.76],
    [x - s * 0.01, y + h],
  ]);
  ctx.stroke();
}
function balloon(ctx: Ctx, o: PropSpec, k: number, mask: 'heart' | 'star'): void {
  const { w, h, a, c, seed } = o;
  const H = h * 0.76;
  const m = Math.min(w, H);
  const body = puff(
    w,
    H,
    k,
    { finish: 'foil', round: m * 0.34, crease: 0.35 + o.amount / 110, seed },
    (q) => {
      const p = maskPath(mask, w * 0.96, H * 0.96);
      q.translate(w * 0.02, H * 0.02);
      q.fillStyle = a;
      q.fill(p);
    },
  );
  const tail = mask === 'heart' ? H * 0.965 : H * 0.8;
  string(ctx, w / 2, tail + h * 0.03, h - tail - h * 0.04, c, m);
  place(ctx, body, 0, 0, w, H);
  /* 打結的地方 */
  const s = m * 0.05;
  ctx.fillStyle = down(a, 0.25);
  poly(
    ctx,
    [
      [w / 2, tail - s * 0.6],
      [w / 2 + s, tail + s],
      [w / 2 - s, tail + s],
    ],
    down(a, 0.22),
  );
  ctx.fillStyle = rgba(WHITE, 0.92);
  spark(
    ctx,
    w * (mask === 'heart' ? 0.27 : 0.4),
    H * (mask === 'heart' ? 0.22 : 0.42),
    m * 0.075,
    0.1,
  );
}

/** 玻璃容器：外形、液體高度（0～1，從上面算）、亮邊 */
function glass(
  ctx: Ctx,
  body: Path2D,
  o: PropSpec,
  box: { x: number; y: number; w: number; h: number },
  level: number,
): void {
  const { a, c, seed } = o;
  const { x, y, w, h } = box;
  const m = Math.min(w, h);
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = rgba(up(a, 0.75), 0.3);
  ctx.fillRect(x, y, w, h);
  /* 液體：上面的波、往下變深 */
  const top = y + h * level;
  const g = ctx.createLinearGradient(0, top, 0, y + h);
  g.addColorStop(0, rgba(up(a, 0.22), 0.94));
  g.addColorStop(0.6, a);
  g.addColorStop(1, blend(a, c, 0.6));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  for (let i = 0; i <= 30; i++)
    ctx.lineTo(x + (w * i) / 30, top + Math.sin((i / 30) * TAU * 1.2 + seed) * h * 0.012);
  ctx.lineTo(x + w, y + h);
  ctx.fill();
  ctx.fillStyle = rgba(up(a, 0.6), 0.75);
  ctx.beginPath();
  ctx.ellipse(x + w / 2, top, w / 2, h * 0.026, 0, 0, TAU);
  ctx.fill();
  /* 氣泡 */
  const r = rng(seed);
  ctx.strokeStyle = rgba(WHITE, 0.75);
  ctx.lineWidth = Math.max(1, m * 0.008);
  for (let i = 0; i < 6 + o.amount / 6; i++) {
    const s = m * (0.012 + r() ** 2 * 0.04);
    ctx.beginPath();
    ctx.arc(x + w * (0.15 + r() * 0.7), top + (y + h - top) * (0.1 + r() * 0.8), s, 0, TAU);
    ctx.stroke();
  }
  /* 兩側的暗邊、一條亮光 */
  const s = ctx.createLinearGradient(x, 0, x + w, 0);
  s.addColorStop(0, rgba(down(a, 0.5), 0.42));
  s.addColorStop(0.16, rgba(WHITE, 0));
  s.addColorStop(0.84, rgba(WHITE, 0));
  s.addColorStop(1, rgba(down(a, 0.5), 0.36));
  ctx.fillStyle = s;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = rgba(up(a, 0.82), 0.95);
  ctx.lineWidth = Math.max(1.5, m * 0.016);
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ctx.strokeStyle = rgba(down(a, 0.45), 0.6);
  ctx.lineWidth = Math.max(0.8, m * 0.006);
  ctx.stroke(body);
}
/** 寫在玻璃外面的亮光（圓頭的長條） */
function shine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, width: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(WHITE, 0.8);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

const DRAW: Record<Prop, (ctx: Ctx, o: PropSpec, k: number) => void> = {
  heartballoon: (ctx, o, k) => balloon(ctx, o, k, 'heart'),
  starballoon: (ctx, o, k) => balloon(ctx, o, k, 'star'),
  chrome: (ctx, { w, h, a, seed, amount }, k) => {
    /* 鼓起來的四角星 */
    const n = amount > 66 ? 8 : 4;
    const body = puff(w, h, k, { finish: 'chrome', round: Math.min(w, h) * 0.12, seed }, (q) => {
      q.fillStyle = up(a, 0.5);
      q.beginPath();
      for (let i = 0; i < 288; i++) {
        const t = (i / 288) * TAU;
        const point = (u: number, p: number) =>
          (Math.abs(Math.cos(u)) ** p + Math.abs(Math.sin(u)) ** p) ** (-1 / p);
        const L = Math.max(point(t, 0.56), n > 4 ? point(t + Math.PI / 4, 0.56) * 0.58 : 0) * 0.98;
        const x = w / 2 + (Math.sin(t) * L * w) / 2;
        const y = h / 2 - (Math.cos(t) * L * h) / 2;
        if (i) q.lineTo(x, y);
        else q.moveTo(x, y);
      }
      q.fill();
    });
    place(ctx, body, 0, 0, w, h);
  },
  capsule: (ctx, { w, h, a, b, seed }, k) => {
    const s = Math.min(w, h);
    const L = Math.max(w, h);
    ctx.translate(w / 2, h / 2);
    if (h > w) ctx.rotate(Math.PI / 2);
    const H = Math.min(s, L * 0.5);
    const body = puff(L, H, k, { finish: 'jelly', round: H * 0.5, seed }, (q) => {
      const p = new Path2D();
      p.roundRect(1, 1, L - 2, H - 2, H / 2);
      q.clip(p);
      q.fillStyle = a;
      q.fillRect(0, 0, L, H);
      q.fillStyle = up(b, 0.35);
      q.fillRect(L * 0.5, 0, L, H);
      q.fillStyle = rgba('#000000', 0.18);
      q.fillRect(L * 0.5 - H * 0.02, 0, H * 0.05, H);
      /* 透明的那一半看得到裡面的顆粒 */
      const r = rng(seed);
      for (let i = 0; i < 46; i++) {
        q.fillStyle = i % 3 ? up(a, 0.25) : WHITE;
        q.beginPath();
        q.arc(L * (0.56 + r() * 0.38), H * (0.3 + r() ** 0.6 * 0.6), H * 0.045, 0, TAU);
        q.fill();
      }
    });
    place(ctx, body, -L / 2, -H / 2, L, H);
    shine(ctx, -L * 0.37, -H * 0.27, L * 0.2, -H * 0.27, H * 0.07);
  },
  flask: (ctx, o) => {
    /* 錐形瓶：斜的瓶身、直的瓶口 */
    const { w, h, seed } = o;
    const m = Math.min(w, h);
    const p = new Path2D();
    const n = w * 0.14;
    p.moveTo(w / 2 - n, h * 0.05);
    p.lineTo(w / 2 - n, h * 0.32);
    p.lineTo(w * 0.05, h * 0.86);
    p.quadraticCurveTo(w * 0.01, h * 0.98, w * 0.15, h * 0.98);
    p.lineTo(w * 0.85, h * 0.98);
    p.quadraticCurveTo(w * 0.99, h * 0.98, w * 0.95, h * 0.86);
    p.lineTo(w / 2 + n, h * 0.32);
    p.lineTo(w / 2 + n, h * 0.05);
    p.closePath();
    glass(ctx, p, o, { x: 0, y: 0, w, h }, 0.56 + (seed % 5) * 0.03);
    /* 瓶口的邊、刻度、亮光 */
    ctx.fillStyle = rgba(up(o.a, 0.8), 0.95);
    ctx.beginPath();
    ctx.roundRect(w / 2 - n * 1.3, h * 0.02, n * 2.6, h * 0.045, h * 0.02);
    ctx.fill();
    ctx.strokeStyle = rgba(WHITE, 0.85);
    ctx.lineWidth = Math.max(1.2, m * 0.01);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const y = h * (0.6 + i * 0.085);
      const x = w / 2 + n + (w * 0.45 - n) * ((y / h - 0.32) / 0.54);
      ctx.moveTo(x - w * 0.07, y);
      ctx.lineTo(x - w * (i % 2 ? 0.12 : 0.17), y);
    }
    ctx.stroke();
    shine(ctx, w * 0.37, h * 0.45, w * 0.17, h * 0.8, m * 0.03);
  },
  tube: (ctx, o) => {
    const { w, h } = o;
    ctx.translate(w / 2, h / 2);
    const L = Math.max(w, h);
    const W = Math.min(w, h, L * 0.3);
    if (w > h) ctx.rotate(Math.PI / 2);
    ctx.translate(-W / 2, -L / 2);
    const p = new Path2D();
    p.moveTo(W * 0.1, L * 0.03);
    p.lineTo(W * 0.1, L - W * 0.42);
    p.arc(W / 2, L - W * 0.42, W * 0.4, Math.PI, 0, true);
    p.lineTo(W * 0.9, L * 0.03);
    p.closePath();
    glass(ctx, p, o, { x: 0, y: 0, w: W, h: L }, 0.3 + (o.seed % 5) * 0.06);
    ctx.fillStyle = rgba(up(o.a, 0.8), 0.95);
    ctx.beginPath();
    ctx.roundRect(0, 0, W, L * 0.035, L * 0.016);
    ctx.fill();
    shine(ctx, W * 0.27, L * 0.12, W * 0.27, L * 0.8, W * 0.075);
  },
  liquid: (ctx, o) => {
    /* 愛心形的瓶子，裝了一半 */
    const { w, h } = o;
    const m = Math.min(w, h);
    const p = new Path2D();
    p.addPath(maskPath('heart', w * 0.96, h * 0.96), { e: w * 0.02, f: h * 0.02 });
    glass(ctx, p, o, { x: 0, y: 0, w, h }, 0.36 + (o.seed % 4) * 0.05);
    shine(ctx, w * 0.14, h * 0.24, w * 0.12, h * 0.42, m * 0.035);
    ctx.fillStyle = rgba(WHITE, 0.95);
    spark(ctx, w * 0.77, h * 0.22, m * 0.07, 0.12);
  },
  ice: (ctx, { w, h, a, seed }, k) => {
    /* 三個面看得到的方冰塊，裡面有裂紋和氣泡 */
    const body = puff(w, h, k, { finish: 'jelly', round: Math.min(w, h) * 0.07, seed }, (q) => {
      const C: Pt = [w * 0.52, h * 0.38];
      const p: Record<string, Pt> = {
        n: [w * 0.48, h * 0.02],
        e: [w * 0.97, h * 0.2],
        w: [w * 0.03, h * 0.2],
        se: [w * 0.93, h * 0.74],
        s: [w * 0.52, h * 0.98],
        sw: [w * 0.08, h * 0.72],
      };
      q.lineJoin = 'round';
      const face = (pts: Pt[], x1: string, x2: string) => {
        const g = q.createLinearGradient(pts[0]![0], pts[0]![1], pts[2]![0], pts[2]![1]);
        g.addColorStop(0, x1);
        g.addColorStop(1, x2);
        q.fillStyle = g;
        q.strokeStyle = g;
        q.lineWidth = Math.min(w, h) * 0.05;
        const z = toPath(pts);
        q.fill(z);
        q.stroke(z);
      };
      face([p.w!, p.n!, p.e!, C], up(a, 0.86), up(a, 0.6));
      face([p.w!, C, p.s!, p.sw!], up(a, 0.55), up(a, 0.2));
      face([C, p.e!, p.se!, p.s!], up(a, 0.34), a);
    });
    ctx.globalAlpha *= 0.9;
    place(ctx, body, 0, 0, w, h);
    const r = rng(seed);
    ctx.strokeStyle = rgba(WHITE, 0.6);
    ctx.lineWidth = Math.max(1, w * 0.007);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const x = w * (0.2 + r() * 0.6);
      const y = h * (0.45 + r() * 0.35);
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * w * 0.2, y + (r() - 0.5) * h * 0.2);
      ctx.lineTo(x + (r() - 0.5) * w * 0.3, y + (r() - 0.5) * h * 0.2);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(WHITE, 0.55);
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(w * (0.2 + r() * 0.6), h * (0.4 + r() * 0.4), w * (0.006 + r() * 0.014), 0, TAU);
      ctx.fill();
    }
    shine(ctx, w * 0.14, h * 0.3, w * 0.16, h * 0.6, w * 0.025);
  },
  gem: (ctx, { w, h, a, c }) => {
    /* 明亮式切割的側面 */
    const T = h * 0.3;
    const x = (v: number) => v * w;
    const top: Pt[] = [0.2, 0.4, 0.6, 0.8].map((v): Pt => [x(v), 0]);
    const mid: Pt[] = [0, 0.27, 0.5, 0.73, 1].map((v): Pt => [x(v), T]);
    const tip: Pt = [x(0.5), h];
    const tones = [
      up(a, 0.55),
      up(a, 0.2),
      up(a, 0.8),
      blend(a, c, 0.35),
      up(a, 0.4),
      down(a, 0.18),
    ];
    poly(ctx, [top[0]!, mid[0]!, mid[1]!], tones[0]!);
    poly(ctx, [top[0]!, top[1]!, mid[1]!], tones[2]!);
    poly(ctx, [top[1]!, mid[1]!, mid[2]!], tones[1]!);
    poly(ctx, [top[1]!, top[2]!, mid[2]!], tones[4]!);
    poly(ctx, [top[2]!, mid[2]!, mid[3]!], tones[3]!);
    poly(ctx, [top[2]!, top[3]!, mid[3]!], tones[0]!);
    poly(ctx, [top[3]!, mid[3]!, mid[4]!], tones[5]!);
    poly(ctx, [mid[0]!, mid[1]!, tip], tones[1]!);
    poly(ctx, [mid[1]!, [x(0.4), T * 1.7], tip], tones[2]!);
    poly(ctx, [mid[1]!, mid[2]!, [x(0.4), T * 1.7]], tones[3]!);
    poly(ctx, [mid[2]!, [x(0.4), T * 1.7], tip, [x(0.6), T * 1.7]], tones[0]!);
    poly(ctx, [mid[2]!, mid[3]!, [x(0.6), T * 1.7]], tones[5]!);
    poly(ctx, [mid[3]!, [x(0.6), T * 1.7], tip], tones[4]!);
    poly(ctx, [mid[3]!, mid[4]!, tip], down(a, 0.3));
    ctx.strokeStyle = rgba(WHITE, 0.7);
    ctx.lineWidth = Math.max(1, w * 0.008);
    ctx.lineJoin = 'round';
    ctx.stroke(toPath([top[0]!, top[3]!, mid[4]!, tip, mid[0]!]));
    ctx.beginPath();
    ctx.moveTo(0, T);
    ctx.lineTo(w, T);
    ctx.stroke();
    ctx.fillStyle = WHITE;
    spark(ctx, x(0.27), T * 0.75, w * 0.11, 0.1);
  },
  stella: (ctx, { w, h, a, c, seed }) => {
    /* 星形多面體：每個角左右兩面，一亮一暗 */
    const n = 8;
    const r = rng(seed);
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    ctx.rotate(0.2 + r() * 0.2);
    const ring = (count: number, out: number, inn: number, off: number, t: number) => {
      for (let i = 0; i < count; i++) {
        const q = ((i + off) / count) * TAU;
        const d = Math.PI / count;
        const tip: Pt = [Math.cos(q) * out, Math.sin(q) * out];
        const L: Pt = [Math.cos(q - d) * inn, Math.sin(q - d) * inn];
        const R: Pt = [Math.cos(q + d) * inn, Math.sin(q + d) * inn];
        const lit = Math.cos(q + 2.3) * 0.5 + 0.5;
        const base = blend(a, c, t);
        poly(ctx, [[0, 0], L, tip], blend(down(base, 0.5), up(base, 0.7), lit));
        poly(ctx, [[0, 0], tip, R], blend(down(base, 0.62), up(base, 0.35), lit * 0.8));
      }
    };
    ring(n, 0.99, 0.4, 0.5, 0.35);
    ring(n, 0.8, 0.34, 0, 0);
    ring(5, 0.42, 0.2, 0.2, 0.2);
  },
  disc: (ctx, { w, h, a, b, c, seed }) => {
    const r = Math.min(w, h) / 2 - 1;
    ctx.translate(w / 2, h / 2);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.arc(0, 0, r * 0.14, 0, TAU, true);
    ctx.clip();
    ctx.fillStyle = blend(up(a, 0.6), '#b8bcc6', 0.4);
    ctx.fillRect(-r, -r, r * 2, r * 2);
    /* 兩道對稱的彩虹光 */
    const g = ctx.createConicGradient(seed * 0.9, 0, 0);
    const list = [
      a,
      up(a, 0.5),
      WHITE,
      up(c, 0.35),
      up(b, 0.5),
      WHITE,
      up(a, 0.3),
      blend(a, c, 0.5),
    ];
    const all = [...list, ...list, list[0]!];
    all.forEach((q, i) => {
      g.addColorStop(i / (all.length - 1), rgba(q, i % 4 === 2 ? 0.95 : 0.72));
    });
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = rgba('#000000', 0.05);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const q = r * (0.36 + i * 0.024);
      ctx.moveTo(q, 0);
      ctx.arc(0, 0, q, 0, TAU);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(WHITE, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgba(down(a, 0.4), 0.55);
    ctx.lineWidth = Math.max(1, r * 0.012);
    for (const q of [1, 0.32, 0.22, 0.14]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * q, 0, TAU);
      ctx.stroke();
    }
  },
  candle: (ctx, { w, h, a, c, seed }, k) => {
    /* 滴了蠟的蠟燭和火光 */
    const W = Math.min(w * 0.5, h * 0.24);
    const x = (w - W) / 2;
    const top = h * 0.34;
    const r = rng(seed);
    const cx = w / 2;
    const fy = h * 0.2;
    const g = ctx.createRadialGradient(cx, fy, 0, cx, fy, Math.min(w, h * 0.4) * 0.5);
    g.addColorStop(0, rgba(up(c, 0.4), 0.75));
    g.addColorStop(0.4, rgba(c, 0.28));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.45);
    const body = puff(
      W * 1.4,
      h - top + W * 0.8,
      k,
      { finish: 'jelly', round: W * 0.46, seed },
      (q) => {
        q.translate(W * 0.2, W * 0.1);
        const H = h - top + W * 0.7;
        const p = new Path2D();
        p.moveTo(0, W * 0.12);
        p.quadraticCurveTo(W / 2, -W * 0.06, W, W * 0.12);
        p.lineTo(W, H);
        p.lineTo(0, H);
        p.closePath();
        const e = q.createLinearGradient(0, 0, 0, H);
        e.addColorStop(0, up(blend(a, c, 0.3), 0.35));
        e.addColorStop(0.25, a);
        e.addColorStop(1, down(a, 0.18));
        q.fillStyle = e;
        q.fill(p);
        /* 往下流的蠟 */
        for (let i = 0; i < 5; i++) {
          const s = W * (0.1 + r() * 0.08);
          const u = -W * 0.02 + (i / 4) * W * 1.04;
          const L = H * (0.12 + r() * 0.42);
          q.beginPath();
          q.roundRect(u - s, W * 0.05, s * 2, L, s);
          q.fill();
          q.beginPath();
          q.arc(u, W * 0.05 + L - s * 0.6, s * 1.25, 0, TAU);
          q.fill();
        }
      },
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    place(ctx, body, x - W * 0.2, top - W * 0.1, W * 1.4, h - top + W * 0.8);
    ctx.restore();
    ctx.strokeStyle = '#2b2024';
    ctx.lineWidth = W * 0.05;
    ctx.beginPath();
    ctx.moveTo(cx, top + W * 0.04);
    ctx.lineTo(cx + W * 0.02, h * 0.285);
    ctx.stroke();
    const fire = (s: number, q: string) => {
      const L = h * 0.2 * s;
      const v = W * 0.24 * s;
      const y = h * 0.305;
      ctx.fillStyle = q;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.bezierCurveTo(
        cx - v * 1.7,
        y - L * 0.2,
        cx - v * 0.5,
        y - L * 0.66,
        cx + v * 0.12,
        y - L,
      );
      ctx.bezierCurveTo(cx + v * 0.6, y - L * 0.6, cx + v * 1.6, y - L * 0.2, cx, y);
      ctx.fill();
    };
    fire(1.2, rgba(c, 0.95));
    fire(0.84, up(c, 0.55));
    fire(0.46, WHITE);
  },
  tentacle: (ctx, { w, h, a, b, seed, amount }, k) => {
    /* 從下面伸上來，頂端捲起來；內側一排吸盤 */
    const m = Math.min(w, h);
    const curl = 1 + amount / 80;
    const n = 90;
    const pts: Pt[] = [];
    let x = 0;
    let y = 0;
    let dir = -Math.PI / 2 - 0.15;
    for (let i = 0; i < n; i++) {
      pts.push([x, y]);
      const t = i / n;
      dir += t < 0.42 ? Math.sin(t * 9 + (seed % 3)) * 0.022 : (0.018 + t ** 3 * 0.13) * curl;
      x += Math.cos(dir) * (1 - t * 0.55);
      y += Math.sin(dir) * (1 - t * 0.55);
    }
    /* 縮放到剛好放進框裡 */
    const thick = m * 0.27;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    const sx = (w - thick * 1.3) / (Math.max(...xs) - x0);
    const sy = (h - thick * 0.7) / (Math.max(...ys) - y0);
    const s = Math.min(sx, sy);
    const ox = (w - (Math.max(...xs) - x0) * s) / 2;
    const oy = thick * 0.5 + (h - thick * 0.7 - (Math.max(...ys) - y0) * s) * 0.9;
    const real = pts.map((p): Pt => [ox + (p[0] - x0) * s, oy + (p[1] - y0) * s]);
    const width = (t: number) => thick * (1.12 - t * 0.98);
    const body = puff(w, h, k, { finish: 'jelly', round: thick * 0.45, seed }, (q) => {
      const g = q.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, up(a, 0.22));
      g.addColorStop(1, down(a, 0.25));
      q.fillStyle = g;
      q.fill(ribbonPath(real, width));
      const f = rng(seed);
      q.fillStyle = rgba(down(a, 0.4), 0.5);
      for (let i = 3; i < n - 12; i += 3) {
        const p = real[i]!;
        q.beginPath();
        q.arc(
          p[0] - thick * 0.18 * (1 - i / n) + f() * 4,
          p[1] + f() * 5,
          thick * 0.03 * (0.5 + f()),
          0,
          TAU,
        );
        q.fill();
      }
    });
    place(ctx, body, 0, 0, w, h);
    for (let i = 4; i < n - 4; ) {
      const t = i / n;
      const p = real[i]!;
      const q = real[i + 1]!;
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const v = width(t) * 0.36;
      const R = width(t) * 0.17;
      const u = p[0] - ((q[1] - p[1]) / d) * v;
      const z = p[1] + ((q[0] - p[0]) / d) * v;
      ctx.fillStyle = up(b, 0.35);
      ctx.beginPath();
      ctx.arc(u, z, R, 0, TAU);
      ctx.fill();
      ctx.fillStyle = blend(a, b, 0.4);
      ctx.beginPath();
      ctx.arc(u, z, R * 0.52, 0, TAU);
      ctx.fill();
      i += Math.max(1, Math.round((R * 2.5) / d));
    }
  },
  apple: (ctx, { w, h, a, b, c, seed, amount }, k) => {
    /* 多少過半＝切開的那一面 */
    const m = Math.min(w, h);
    const H = h * 0.84;
    const top = h - H;
    const shape = (s: number) => {
      const p = new Path2D();
      const X = (v: number) => w / 2 + (v - 0.5) * w * s;
      const Y = (v: number) => H * 0.52 + (v - 0.52) * H * s;
      p.moveTo(X(0.5), Y(0.13));
      p.bezierCurveTo(X(0.62), Y(-0.04), X(1.02), Y(0), X(0.98), Y(0.42));
      p.bezierCurveTo(X(0.95), Y(0.78), X(0.76), Y(1.02), X(0.6), Y(0.98));
      p.quadraticCurveTo(X(0.5), Y(0.93), X(0.4), Y(0.98));
      p.bezierCurveTo(X(0.24), Y(1.02), X(0.05), Y(0.78), X(0.02), Y(0.42));
      p.bezierCurveTo(X(-0.02), Y(0), X(0.38), Y(-0.04), X(0.5), Y(0.13));
      return p;
    };
    const body = puff(w, H, k, { finish: 'jelly', round: m * 0.4, seed }, (q) => {
      q.fillStyle = a;
      q.fill(shape(1));
      q.save();
      q.clip(shape(1));
      const r = rng(seed);
      q.strokeStyle = rgba(up(a, 0.5), 0.13);
      q.lineWidth = m * 0.008;
      q.beginPath();
      for (let i = 0; i < 40; i++) {
        const t = r() * 2 - 1;
        const e = 0.3 + r() * 0.5;
        q.moveTo(w / 2 + t * w * 0.1, H * 0.12);
        q.quadraticCurveTo(w / 2 + t * w * 0.5, H * 0.2, w / 2 + t * w * 0.5, H * e);
      }
      q.stroke();
      q.restore();
    });
    place(ctx, body, 0, top, w, H);
    if (amount > 50) {
      ctx.save();
      ctx.translate(0, top);
      const inner = up(blend(c, '#fff3cf', 0.75), 0.35);
      ctx.fillStyle = inner;
      ctx.fill(shape(0.88));
      ctx.strokeStyle = rgba(down(inner, 0.25), 0.5);
      ctx.lineWidth = m * 0.012;
      ctx.stroke(shape(0.42));
      /* 籽 */
      for (const s of [-1, 1]) {
        ctx.fillStyle = down(blend(a, b, 0.3), 0.55);
        ctx.save();
        ctx.translate(w / 2 + s * w * 0.085, H * 0.52);
        ctx.rotate(s * 0.3);
        ctx.beginPath();
        ctx.moveTo(0, -m * 0.07);
        ctx.quadraticCurveTo(m * 0.045, m * 0.02, 0, m * 0.05);
        ctx.quadraticCurveTo(-m * 0.045, m * 0.02, 0, -m * 0.07);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.strokeStyle = '#4a3428';
    ctx.lineCap = 'round';
    ctx.lineWidth = m * 0.035;
    ctx.beginPath();
    ctx.moveTo(w / 2, top + H * 0.13);
    ctx.quadraticCurveTo(w * 0.5, h * 0.1, w * 0.56, h * 0.02);
    ctx.stroke();
    const leaf = lum(c) > 0.2 ? c : up(c, 0.3);
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(w * 0.53, h * 0.12);
    ctx.quadraticCurveTo(w * 0.62, h * -0.02, w * 0.82, h * 0.04);
    ctx.quadraticCurveTo(w * 0.74, h * 0.17, w * 0.53, h * 0.12);
    ctx.fill();
    ctx.strokeStyle = down(leaf, 0.3);
    ctx.lineWidth = m * 0.008;
    ctx.beginPath();
    ctx.moveTo(w * 0.53, h * 0.12);
    ctx.quadraticCurveTo(w * 0.66, h * 0.07, w * 0.8, h * 0.045);
    ctx.stroke();
  },
};

/** 一樣的東西只算一次（拖曳時不會每一格重算光影） */
export function drawProp(ctx: Ctx, o: PropSpec, k: number): void {
  const key = `prop|${Object.values(o).join('|')}|${k.toFixed(3)}`;
  const c = memo(key, () => {
    const { canvas, ctx: q } = layer(o.w, o.h, k);
    DRAW[o.style](q, o, k);
    return canvas;
  });
  place(ctx, c, 0, 0, o.w, o.h);
}
