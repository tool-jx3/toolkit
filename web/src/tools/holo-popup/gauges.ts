/** 面板裡現成的圖：雷達、指紋、等高線…全部用線畫，顏色跟著面板 */
import { createRandom, hashSigned, hashUnit } from '@/core/timeline/random';
import { alpha, smooth as curve, mix } from '@/core/vector/kit';
import { type Ctx, scaleOf } from './frames';
import type { Colors, SlotId } from './model';

export interface Gauge {
  w: number;
  h: number;
  u: number;
  c: Colors;
  seed: number;
  glow: number;
}
const TAU = Math.PI * 2;
type Pen = {
  line: (p: Path2D, width: number, a?: number, color?: string) => void;
  fill: (p: Path2D, a?: number, color?: string) => void;
};
const ring = (x: number, y: number, r: number, a = 0, b = TAU): Path2D => {
  const p = new Path2D();
  p.arc(x, y, Math.max(0, r), a, b);
  return p;
};

type Draw = (ctx: Ctx, g: Gauge, pen: Pen) => void;
const DRAW: Record<Exclude<SlotId, 'none' | 'image'>, Draw> = {
  finger(ctx, { w, h, u, seed, c }, { line, fill }) {
    const r = Math.min(w * 0.36, h * 0.44);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.6) / n;
      const [rx, ry] = [r * 0.76 * k, r * k];
      const cy = r * 0.2 * (1 - k);
      /* 每一圈斷在不同的地方，下面張開，像真的紋路 */
      let a = Math.PI * (0.62 + 0.25 * hashUnit(seed, i, 1));
      const end = Math.PI * (2.4 - 0.25 * hashUnit(seed, i, 2));
      while (a < end) {
        const long = 0.7 + hashUnit(seed, i, Math.round(a * 10)) * 1.9;
        const p = new Path2D();
        const to = Math.min(end, a + long);
        for (let t = a; t <= to; t += 0.06) {
          const wob = 1 + 0.025 * Math.sin(t * 5 + i);
          const [x, y] = [rx * Math.cos(t) * wob, cy + ry * Math.sin(t) * wob];
          t === a ? p.moveTo(x, y) : p.lineTo(x, y);
        }
        ctx.lineCap = 'round';
        line(p, (r / n / u) * 0.42, 0.9);
        a = to + 0.16;
      }
    }
    ctx.restore();
    const y = h * 0.56;
    const band = ctx.createLinearGradient(0, y - 34 * u, 0, y);
    band.addColorStop(0, alpha(c.main, 0));
    band.addColorStop(1, alpha(c.main, 0.34));
    ctx.fillStyle = band;
    ctx.fillRect(w * 0.08, y - 34 * u, w * 0.84, 34 * u);
    const bar = new Path2D();
    bar.rect(w * 0.08, y - u, w * 0.84, 2.6 * u);
    fill(bar, 1, mix(c.main, '#ffffff', 0.5));
  },
  radar(ctx, { w, h, u, c, seed }, { line, fill }) {
    const r = Math.min(w, h) * 0.44;
    const [x, y] = [w / 2, h / 2];
    const turn = -0.7;
    const sweep = ctx.createConicGradient(turn - 1.25, x, y);
    sweep.addColorStop(0, alpha(c.main, 0));
    sweep.addColorStop(1.25 / TAU, alpha(c.main, 0.5));
    sweep.addColorStop(1.25 / TAU + 0.001, alpha(c.main, 0));
    ctx.fillStyle = sweep;
    ctx.fill(ring(x, y, r));
    for (const k of [0.33, 0.66]) line(ring(x, y, r * k), 1.2, 0.45);
    line(ring(x, y, r), 2.4);
    const p = new Path2D();
    p.moveTo(x - r, y);
    p.lineTo(x + r, y);
    p.moveTo(x, y - r);
    p.lineTo(x, y + r);
    line(p, 1.1, 0.4);
    const t = new Path2D();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const k = i % 6 ? 0.95 : 0.9;
      t.moveTo(x + r * k * Math.cos(a), y + r * k * Math.sin(a));
      t.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
    }
    line(t, 1.2, 0.6);
    const arm = new Path2D();
    arm.moveTo(x, y);
    arm.lineTo(x + r * Math.cos(turn), y + r * Math.sin(turn));
    line(arm, 2.4);
    for (let i = 0; i < 5; i++) {
      const a = hashUnit(seed, i, 3) * TAU;
      const d = r * (0.25 + 0.6 * hashUnit(seed, i, 4));
      const color = i ? c.main : c.alert;
      const [px, py] = [x + d * Math.cos(a), y + d * Math.sin(a)];
      fill(ring(px, py, (i ? 4 : 6) * u), 1, color);
      line(ring(px, py, (i ? 9 : 14) * u), 1.2, 0.5, color);
    }
  },
  contour(_, { w, h, u, c, seed }, { line, fill }) {
    /* 幾座山疊成一片高度，再找等高線 */
    const r = createRandom(`contour:${seed}`);
    const hills = Array.from({ length: 6 }, () => ({
      x: r.range(0.05, 0.95),
      y: r.range(0.05, 0.95),
      s: r.range(0.13, 0.3),
      v: r.range(0.5, 1),
    }));
    const ratio = h / w;
    const at = (x: number, y: number) =>
      hills.reduce(
        (n, m) => n + m.v * Math.exp(-((x - m.x) ** 2 + ((y - m.y) * ratio) ** 2) / (2 * m.s ** 2)),
        0,
      );
    const [nx, ny] = [56, Math.max(8, Math.round(56 * ratio))];
    const grid = Array.from({ length: ny + 1 }, (_q, j) =>
      Array.from({ length: nx + 1 }, (_p, i) => at(i / nx, j / ny)),
    );
    const top = Math.max(...grid.flat());
    for (let l = 1; l < 10; l++) {
      const level = (l / 10) * top;
      const p = new Path2D();
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const v = [grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!];
          const c4 = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ] as const;
          const hits: [number, number][] = [];
          for (let k = 0; k < 4; k++) {
            const [a, b] = [v[k]!, v[(k + 1) % 4]!];
            if (a < level === b < level) continue;
            const t = (level - a) / (b - a);
            const [p0, p1] = [c4[k]!, c4[(k + 1) % 4]!];
            hits.push([
              ((p0[0] + (p1[0] - p0[0]) * t) / nx) * w,
              ((p0[1] + (p1[1] - p0[1]) * t) / ny) * h,
            ]);
          }
          for (let k = 0; k + 1 < hits.length; k += 2) {
            p.moveTo(...hits[k]!);
            p.lineTo(...hits[k + 1]!);
          }
        }
      line(p, l % 3 ? 1.1 : 2, l % 3 ? 0.5 : 0.95);
    }
    const [x, y] = [w * 0.6, h * 0.42];
    const m = Math.min(w, h) * 0.13;
    line(ring(x, y, m), 2.4, 1, c.alert);
    line(ring(x, y, m * 1.5), 1.2, 0.6, c.alert);
    fill(ring(x, y, 5 * u), 1, c.alert);
    const p = new Path2D();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      p.moveTo(x + a * m * 0.8, y + b * m * 0.8);
      p.lineTo(x + a * m * 2, y + b * m * 2);
    }
    line(p, 1.8, 1, c.alert);
  },
  wave(_, { w, h, u, c, seed }, { line, fill }) {
    const n = Math.max(18, Math.round(w / (11 * u)));
    const p = new Path2D();
    const hot = new Path2D();
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1);
      const env = Math.sin(Math.PI * x) ** 0.7 * (0.35 + 0.65 * Math.abs(Math.sin(x * 9 + seed)));
      const v = Math.max(0.03, env * (0.35 + 0.65 * hashUnit(seed, i, 5))) * h * 0.4;
      (i > n * 0.58 && i < n * 0.68 ? hot : p).rect(
        w * 0.06 + x * w * 0.88 - 2 * u,
        h / 2 - v,
        4 * u,
        v * 2,
      );
    }
    fill(p);
    fill(hot, 1, c.alert);
    const mid = new Path2D();
    mid.moveTo(w * 0.03, h / 2);
    mid.lineTo(w * 0.97, h / 2);
    line(mid, 1.2, 0.5);
  },
  pulse(_, { w, h, u, c, seed }, { line, fill }) {
    const grid = new Path2D();
    for (let x = w / 12; x < w; x += w / 12) {
      grid.moveTo(x, h * 0.06);
      grid.lineTo(x, h * 0.94);
    }
    for (let y = h / 6; y < h; y += h / 6) {
      grid.moveTo(w * 0.03, y);
      grid.lineTo(w * 0.97, y);
    }
    line(grid, 0.9, 0.22);
    const p = new Path2D();
    const beat = (x: number) => {
      const b = (d: number, s: number, v: number) => v * Math.exp(-((x - d) ** 2) / (2 * s * s));
      return (
        b(0.2, 0.03, 0.14) -
        b(0.36, 0.012, 0.16) +
        b(0.4, 0.014, 1) -
        b(0.45, 0.014, 0.34) +
        b(0.66, 0.05, 0.22)
      );
    };
    const count = w > h * 1.4 ? 4 : 3;
    let last = [0, 0];
    for (let i = 0; i <= 400; i++) {
      const x = i / 400;
      const v = beat((x * count) % 1) + 0.012 * hashSigned(seed, i, 6);
      last = [w * (0.03 + 0.94 * x), h * (0.62 - 0.44 * v)];
      i ? p.lineTo(last[0]!, last[1]!) : p.moveTo(last[0]!, last[1]!);
    }
    line(p, 3);
    fill(ring(last[0]!, last[1]!, 6 * u), 1, c.alert);
  },
  body(_, { w, h, u, c, seed }, { line, fill }) {
    const k = Math.min(h * 0.9, w * 1.9) / 200;
    const [cx, y0] = [w / 2, h / 2 - 100 * k];
    const at = (x: number, y: number): [number, number] => [cx + x * k, y0 + y * k];
    line(ring(...at(0, 17), 13 * k), 2.2);
    /* 右半邊的輪廓，左邊鏡射 */
    const half: [number, number][] = [
      [5, 31],
      [8, 37],
      [24, 42],
      [31, 50],
      [35, 72],
      [38, 98],
      [36, 104],
      [31, 99],
      [26, 76],
      [22, 60],
      [20, 78],
      [21, 96],
      [23, 124],
      [20, 152],
      [18, 184],
      [22, 192],
      [10, 193],
      [9, 156],
      [3, 108],
    ];
    const both = [
      ...half,
      [0, 105] as [number, number],
      ...half.map(([x, y]) => [-x, y] as [number, number]).reverse(),
    ];
    const shape = new Path2D(
      curve(
        both.map(([x, y]) => at(x, y)),
        true,
      ),
    );
    fill(shape, 0.16);
    line(shape, 2.2);
    const scan = new Path2D();
    for (let y = 40; y < 190; y += 10) {
      scan.moveTo(...at(-44, y));
      scan.lineTo(...at(-40, y));
      scan.moveTo(...at(40, y));
      scan.lineTo(...at(44, y));
    }
    line(scan, 1.2, 0.6);
    const spots: [number, number][] = [
      [0, 56],
      [-13, 80],
      [15, 130],
      [-32, 80],
      [8, 48],
    ];
    const [sx, sy] = spots[seed % spots.length]!;
    fill(ring(...at(sx, sy), 5 * k), 1, c.alert);
    line(ring(...at(sx, sy), 10 * k), 1.6, 0.8, c.alert);
    const p = new Path2D();
    const side = sx < 0 ? -1 : 1;
    p.moveTo(...at(sx + 10 * side, sy));
    p.lineTo(...at(46 * side, sy - 14));
    p.lineTo(...at(58 * side, sy - 14));
    line(p, 1.6, 1, c.alert);
    fill(ring(...at(58 * side, sy - 14), 2.6 * u), 1, c.alert);
  },
  dna(_, { w, h, u, c }, { line, fill }) {
    const wideWay = w > h;
    const long = (wideWay ? w : h) * 0.9;
    const amp = Math.min(wideWay ? h * 0.32 : w * 0.3, long * 0.2);
    const turns = Math.max(1.2, long / (amp * 5));
    const n = Math.round(turns * 14);
    const place = (s: number, off: number): [number, number] =>
      wideWay ? [w * 0.05 + s * long, h / 2 + off] : [w / 2 + off, h * 0.05 + s * long];
    const [a, b] = [new Path2D(), new Path2D()];
    for (let i = 0; i <= 160; i++) {
      const s = i / 160;
      const v = Math.sin(s * turns * TAU) * amp;
      const [p, q] = [place(s, v), place(s, -v)];
      if (i) {
        a.lineTo(...p);
        b.lineTo(...q);
      } else {
        a.moveTo(...p);
        b.moveTo(...q);
      }
    }
    for (let i = 1; i < n; i++) {
      const s = i / n;
      const v = Math.sin(s * turns * TAU) * amp;
      const hot = i === Math.round(n * 0.62);
      const p = new Path2D();
      p.moveTo(...place(s, v));
      p.lineTo(...place(s, -v));
      line(p, hot ? 4 : 2, hot ? 1 : 0.55, hot ? c.alert : undefined);
      for (const o of [v, -v])
        fill(ring(...place(s, o), (hot ? 5 : 3.4) * u), 1, hot ? c.alert : c.main);
    }
    line(a, 3);
    line(b, 3, 0.75);
  },
  globe(ctx, { w, h, u, c }, { line, fill }) {
    const r = Math.min(w, h) * 0.36;
    const [x, y] = [w / 2, h / 2];
    ctx.fillStyle = alpha(c.main, 0.1);
    ctx.fill(ring(x, y, r));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.3);
    for (const k of [0.32, 0.7]) {
      const p = new Path2D();
      p.ellipse(0, 0, r * k, r, 0, 0, TAU);
      line(p, 1.3, 0.6);
    }
    for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
      const half = r * Math.sqrt(1 - k * k);
      const p = new Path2D();
      p.ellipse(0, r * k, half, half * 0.18, 0, 0, Math.PI);
      line(p, 1.3, 0.6);
    }
    ctx.restore();
    line(ring(x, y, r), 2.6);
    const orbit = new Path2D();
    orbit.ellipse(x, y, r * 1.36, r * 0.42, -0.42, -0.2, Math.PI * 1.18);
    line(orbit, 2, 0.9);
    const a = -0.2;
    const [ox, oy] = [r * 1.36 * Math.cos(a), r * 0.42 * Math.sin(a)];
    const spot = ring(
      x + ox * Math.cos(-0.42) - oy * Math.sin(-0.42),
      y + ox * Math.sin(-0.42) + oy * Math.cos(-0.42),
      7 * u,
    );
    fill(spot, 1, c.alert);
  },
  target(_, { w, h, u, c }, { line, fill }) {
    const r = Math.min(w, h) * 0.4;
    const [x, y] = [w / 2, h / 2];
    for (let i = 0; i < 4; i++) {
      line(ring(x, y, r, i * (TAU / 4) + 0.16, (i + 1) * (TAU / 4) - 0.16), 5);
      line(ring(x, y, r * 0.8, i * (TAU / 4) + 0.5, (i + 1) * (TAU / 4) + 0.1), 1.6, 0.6);
    }
    line(ring(x, y, r * 0.42), 2, 0.9);
    const p = new Path2D();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      p.moveTo(x + a * r * 0.24, y + b * r * 0.24);
      p.lineTo(x + a * r * 1.12, y + b * r * 1.12);
    }
    line(p, 2);
    fill(ring(x, y, 5.5 * u), 1, c.alert);
    const s = r * 0.62;
    const box = new Path2D();
    for (const [a, b] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ] as const) {
      box.moveTo(x + a * s, y + b * s * 0.7);
      box.lineTo(x + a * s, y + b * s);
      box.lineTo(x + a * s * 0.7, y + b * s);
    }
    line(box, 2.4, 1, c.alert);
  },
  matrix(_, { w, h, seed, c }, { fill }) {
    /* 只是好看的方塊，掃不出東西 */
    const n = 21;
    const s = (Math.min(w, h) * 0.86) / n;
    const [x0, y0] = [w / 2 - (n * s) / 2, h / 2 - (n * s) / 2];
    const p = new Path2D();
    const hot = new Path2D();
    const eye = (i: number, j: number) =>
      [
        [0, 0],
        [n - 7, 0],
        [0, n - 7],
      ].some(([a, b]) => i >= a! && i < a! + 7 && j >= b! && j < b! + 7);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        if (eye(i, j) || hashUnit(seed, i + j * n, 7) < 0.52) continue;
        (hashUnit(seed, i + j * n, 8) > 0.94 ? hot : p).rect(
          x0 + i * s,
          y0 + j * s,
          s * 0.9,
          s * 0.9,
        );
      }
    for (const [a, b] of [
      [0, 0],
      [n - 6, 0],
      [0, n - 6],
    ] as const) {
      const [x, y] = [x0 + a * s, y0 + b * s];
      p.rect(x, y, 6 * s, s);
      p.rect(x, y + 5 * s, 6 * s, s);
      p.rect(x, y + s, s, 4 * s);
      p.rect(x + 5 * s, y + s, s, 4 * s);
      p.rect(x + 2 * s, y + 2 * s, 2 * s, 2 * s);
    }
    fill(p);
    fill(hot, 1, c.alert);
  },
  lock(_, { w, h, c }, { line, fill }) {
    const k = Math.min(w, h) / 100;
    const [x, y] = [w / 2, h / 2 + 6 * k];
    const arch = new Path2D();
    arch.moveTo(x - 15 * k, y - 10 * k);
    arch.lineTo(x - 15 * k, y - 22 * k);
    arch.arc(x, y - 22 * k, 15 * k, Math.PI, 0);
    arch.lineTo(x + 15 * k, y - 10 * k);
    line(arch, 5);
    const body = new Path2D();
    body.roundRect(x - 23 * k, y - 10 * k, 46 * k, 36 * k, 4 * k);
    fill(body, 0.22);
    line(body, 3);
    const hole = ring(x, y + 5 * k, 4.6 * k);
    hole.rect(x - 1.8 * k, y + 6 * k, 3.6 * k, 11 * k);
    fill(hole, 1, c.alert);
    for (let i = 0; i < 3; i++) {
      line(ring(x, y - 1 * k, 43 * k, i * 2.1 + 0.3, i * 2.1 + 1.7), 2.4, 0.85);
      line(ring(x, y - 1 * k, 37.5 * k, i * 2.1 + 1, i * 2.1 + 1.5), 1.6, 0.5);
    }
  },
  city(_, { w, h, u, seed, c }, { line, fill }) {
    const floor = h * 0.8;
    const r = createRandom(`city:${seed}`);
    /* 遠的先畫，近的蓋上去 */
    for (const [dark, tall, a] of [
      [0.1, 0.62, 0.45],
      [0.3, 0.46, 1],
    ] as const) {
      let x = -r.range(0, 20) * u;
      while (x < w) {
        const bw = r.range(0.07, 0.15) * w;
        const bh = r.range(0.35, 1) * tall * h;
        const b = new Path2D();
        const slope = r.next() > 0.6 ? 14 * u : 0;
        b.moveTo(x, floor);
        b.lineTo(x, floor - bh);
        b.lineTo(x + bw, floor - bh + slope);
        b.lineTo(x + bw, floor);
        fill(b, 1, mix(c.base, c.sub, dark));
        line(b, 1.7, a);
        if (r.next() > 0.55) {
          const m = new Path2D();
          m.moveTo(x + bw * 0.3, floor - bh);
          m.lineTo(x + bw * 0.3, floor - bh - 22 * u);
          line(m, 1.7, a);
        }
        const win = new Path2D();
        for (let wy = floor - bh + 24 * u; wy < floor - 10 * u; wy += 13 * u)
          for (let wx = x + 8 * u; wx < x + bw - 8 * u; wx += 11 * u)
            if (r.next() > 0.62) win.rect(wx, wy, 5 * u, 4 * u);
        fill(win, a * 0.8);
        x += bw + r.range(2, 12) * u;
      }
    }
    const g = new Path2D();
    g.moveTo(0, floor);
    g.lineTo(w, floor);
    for (let i = 1; i < 5; i++) {
      const y = floor + (h - floor) * (i / 5) ** 1.6;
      g.moveTo(0, y);
      g.lineTo(w, y);
    }
    for (let i = -8; i <= 8; i++) {
      g.moveTo(w / 2 + (i * w) / 12, floor);
      g.lineTo(w / 2 + (i * w) / 4, h);
    }
    line(g, 1.2, 0.6);
  },
};

/** 畫在 0,0～w,h 的格子裡 */
export function drawGauge(ctx: Ctx, id: SlotId, g: Gauge): void {
  if (id === 'none' || id === 'image') return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, g.w, g.h);
  ctx.clip();
  ctx.lineJoin = 'round';
  const blur = 7 * g.u * g.glow * scaleOf(ctx);
  DRAW[id](ctx, g, {
    line(p, width, a = 1, color = g.c.main) {
      ctx.strokeStyle = alpha(color, a);
      ctx.lineWidth = width * g.u;
      ctx.shadowColor = alpha(color, a * 0.7);
      ctx.shadowBlur = width > 1.7 ? blur : 0;
      ctx.stroke(p);
      ctx.shadowBlur = 0;
    },
    fill(p, a = 1, color = g.c.main) {
      ctx.fillStyle = alpha(color, a);
      ctx.fill(p);
    },
  });
  ctx.restore();
}
