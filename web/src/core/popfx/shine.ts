/** 閃亮與衝擊：平塗的星芒、光環、泡泡，漫畫的爆炸框、集中線、速度線、碎裂（純計算） */
import type { Pt } from '@/core/vector/kit';
import { back, band, circle, glitter, hoop, type Loop, place, rod, spiky } from './flat';
import {
  bump,
  clamp,
  count,
  frac,
  in2,
  lerp,
  type Motion,
  out3,
  out5,
  type PopIn,
  pop,
  rnd,
  type Sheet,
  seg,
  soft,
  TAU,
  turned,
} from './sheet';
import { bits, polar, shrink } from './strokes';

const seen = (v: number) => v > 0.004;
const wave = (v: number) => Math.sin(TAU * v);
const step = (u: number, n: number) => Math.floor(u * n + 1e-9) % n;
/** 從中心到最遠的角落 */
export const reachOf = (g: Sheet): number => {
  const { x, y, width: w, height: h } = g.fx;
  return Math.hypot(Math.max(x, 1 - x) * w, Math.max(y, 1 - y) * h) / g.s;
};
/** 越擴越大、越來越細的圓環 */
function wide(
  g: Sheet,
  p: number,
  r0: number,
  r1: number,
  w: number,
  ink: number,
  flat = 1,
  y = 0,
) {
  if (p <= 0 || p >= 1) return;
  const line = w * (1 - in2(p));
  if (line > 0.0012) g.flat(hoop(0, y, lerp(r0, r1, out3(p)), line, flat), ink);
}
/** 飛出去的小方塊 */
function squares(
  g: Sheet,
  u: number,
  tag: string,
  n: number,
  near: number,
  far: number,
  big: number,
) {
  if (u <= 0 || u >= 1) return;
  const r = rnd(g.fx, tag);
  const total = count(n, g.fx.amount);
  for (let i = 0; i < total; i++) {
    const a = (TAU * (i + r.range(0.1, 0.9))) / total;
    const d = lerp(near, r.range(near, far), out5(u)) * g.fx.spread;
    const size =
      big * r.range(0.4, 1) * bits(g) * pop(seg(u, 0, 0.16)) * shrink(u, 0.35, r.range(0.7, 1));
    const turn = r.range(0, TAU) + r.signed() * 3 * u;
    if (seen(size))
      g.flat(
        [
          place(
            [
              [-0.5, -0.5],
              [0.5, -0.5],
              [0.5, 0.5],
              [-0.5, 0.5],
            ],
            ...polar(a, d),
            size,
            turn,
          ),
        ],
        1 + (i % 2),
      );
  }
}

const glint: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const turn = r.signed() * 0.35 + 0.5 * out3(u);
  /* 圓滾滾的一團 → 四角星 → 細細的十字，一層套一層 */
  for (const [ink, late, big] of [
    [1, 0, 1],
    [0, 0.05, 0.78],
    [2, 0.12, 0.42],
  ] as const) {
    const p = seg(u, late, 0.66 + late);
    if (p <= 0 || p >= 1) continue;
    const size = 0.36 * k * big * pop(seg(p, 0, 0.34)) * (1 + 0.12 * p);
    const waist = lerp(0.86, 0.03, out3(seg(p, 0.1, 0.72)));
    const w = shrink(p, 0.66, 1);
    if (seen(size * w))
      g.flat([place(glitter(size * w, waist), 0, 0, 1, turn)], ink, ink === 1 ? 'base' : 'inner');
  }
  wide(g, seg(u, 0.14, 0.8), 0.12, 0.34 * k, 0.012, 0);
  wide(g, seg(u, 0.24, 0.94), 0.16, 0.43 * k, 0.007, 2);
  const q = seg(u, 0.22, 0.8);
  if (q > 0 && q < 1)
    for (let i = 0; i < 4; i++) {
      const a = turn + Math.PI / 4 + (TAU * i) / 4;
      g.flat(
        [
          rod(
            polar(a, lerp(0.14, 0.4, in2(q)) * k),
            polar(a, lerp(0.16, 0.42, out3(q)) * k),
            0.002,
            0.007 * (1 - q),
          ),
        ],
        1,
      );
    }
  /* 旁邊跟著亮的小星 */
  const n = count(5, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const at = r.range(0.16, 0.5);
    const [x, y] = polar((TAU * (i + r.next())) / n, r.range(0.24, 0.46) * k);
    const size = r.range(0.035, 0.08) * bits(g) * bump(u, at, at + 0.42);
    if (seen(size)) g.flat([place(glitter(size, 0.14), x, y)], i % 3);
  }
};

const prism: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const turn = Math.PI / 4 + r.signed() * 0.12;
  /* 四角圓圓的方塊（超橢圓） */
  const box = Array.from({ length: 72 }, (_, i): Pt => {
    const [c, s] = [Math.cos((TAU * i) / 72), Math.sin((TAU * i) / 72)];
    return [Math.sign(c) * Math.abs(c) ** 0.42, Math.sign(s) * Math.abs(s) ** 0.42];
  });
  const lean = r.int(0, 3);
  const [ax, ay] = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ][lean]!.map((v) => v * 0.82) as [number, number];
  for (const [i, ink] of [1, 0, 2].entries()) {
    const p = seg(u, i * 0.09, i * 0.09 + 0.3);
    const size = 0.235 * k * (1 - i * 0.05) * pop(p);
    if (!seen(size)) continue;
    const eat = out3(seg(u, 0.36 + (2 - i) * 0.07, 0.8 + (2 - i) * 0.07));
    if (eat >= 0.97) continue;
    const loops: Loop[] = [place(box, 0, 0, size, turn)];
    /* 往一個角落蝕掉，剩下一彎 */
    if (eat > 0.02)
      loops.push(
        back(
          place(
            box.map(([x, y]): Pt => [ax + (x - ax) * eat, ay + (y - ay) * eat]),
            0,
            0,
            size * 0.999,
            turn,
          ),
        ),
      );
    g.flat(loops, ink, i ? 'inner' : 'base');
  }
  squares(g, seg(u, 0.2, 0.98), 'bits', 11, 0.24, 0.5, 0.05);
  wide(g, seg(u, 0.3, 0.92), 0.26 * k, 0.44 * k, 0.008, 0);
};

const compass: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const turn = r.range(0, 1) + 1.5 * out5(seg(u, 0, 0.6));
  const off = shrink(u, 0.6, 0.94);
  const on = pop(seg(u, 0, 0.22));
  const ring = 0.235 * k * pop(seg(u, 0.06, 0.3)) * (1 + 0.12 * seg(u, 0.5, 1));
  const w = 0.02 * off;
  if (seen(ring) && w > 0.0014) {
    g.flat(hoop(0, 0, ring, w), 1);
    const n = Math.max(6, count(12, g.fx.amount));
    for (let i = 0; i < n; i++) {
      const a = -turn * 0.6 + (TAU * i) / n;
      g.flat([rod(polar(a, ring * 0.74), polar(a, ring * 0.9), 0.005 * off + 0.001)], 1);
    }
  }
  if (seen(on * off)) {
    g.flat([place(glitter(0.27 * k * on * off, 0.2), 0, 0, 1, turn + Math.PI / 4)], 1);
    g.flat([place(glitter(0.44 * k * on * off, 0.13), 0, 0, 1, turn)], 0, 'over');
    g.flat([place(glitter(0.12 * k * on * off, 0.4), 0, 0, 1, turn)], 2, 'inner');
  }
  const q = seg(u, 0.3, 0.98);
  for (let i = 0; i < 4 && q > 0 && q < 1; i++) {
    const a = turn + (TAU * i) / 4;
    const size = 0.06 * bits(g) * shrink(q, 0.3, 1);
    if (seen(size))
      g.flat([place(glitter(size, 0.3), ...polar(a, lerp(0.34, 0.5, out3(q)) * k))], 2);
  }
};

const gleam: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  /* 一道光劃過去，停在尾端亮一下 */
  const from: Pt = [-0.55 * k, 0.17 * k + r.signed() * 0.04];
  const to: Pt = [0.26 * k, -0.12 * k + r.signed() * 0.04];
  const at = (s: number, off: number): Pt =>
    turned(g, lerp(from[0], to[0], s), lerp(from[1], to[1], s) + off);
  const n = Math.min(7, count(3, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const late = 0.03 * i;
    const [head, tail] = [out3(seg(u, late, late + 0.3)), soft(seg(u, late + 0.08, late + 0.42))];
    if (head - tail < 0.01) continue;
    const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.034;
    g.flat(
      [
        band(
          [at(tail, off), at(lerp(tail, head, 0.5), off), at(head, off)],
          (s) => (i ? 0.004 : 0.011) * Math.sin(Math.PI * (0.05 + 0.9 * s)) + 0.001,
        ),
      ],
      i % 3,
    );
  }
  const p = seg(u, 0.24, 0.92);
  if (p <= 0 || p >= 1) return;
  const [x, y] = at(1, 0);
  const size = 0.32 * bits(g) * pop(seg(p, 0, 0.3)) * shrink(p, 0.42, 1);
  const turn = -0.3 + 1.2 * out3(p);
  if (seen(size)) {
    g.flat([place(glitter(size * 0.56, 0.12), x, y, 1, turn + Math.PI / 4)], 1);
    g.flat([place(glitter(size, 0.09), x, y, 1, turn)], 0, 'over');
    g.flat([place(glitter(size * 0.3, 0.3), x, y, 1, turn)], 2, 'inner');
  }
  const q = seg(p, 0.12, 0.8);
  if (q > 0 && q < 1) g.flat(hoop(x, y, lerp(0.06, 0.2, out3(q)), 0.009 * (1 - q) + 0.0006), 0);
};

const comet: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const bend = r.range(0.7, 1.2) * (r.next() < 0.5 ? -1 : 1);
  const path = (s: number): Pt =>
    turned(g, lerp(-0.62, 0.62, s) * k, bend * (0.17 * Math.sin(Math.PI * 1.5 * s) - 0.06) * k);
  const go = (v: number) => soft(clamp(v / 0.66));
  const [head, tail] = [go(u), go(u - 0.2)];
  if (head - tail > 0.01)
    for (const [ink, w, lag] of [
      [1, 0.034, 0],
      [0, 0.017, 0.25],
    ] as const) {
      const pts = Array.from({ length: 22 }, (_, i) =>
        path(lerp(lerp(tail, head, lag), head, i / 21)),
      );
      g.flat([band(pts, (s) => w * bits(g) * s ** 1.1 + 0.0006)], ink, ink ? 'base' : 'inner');
    }
  /* 沿路留下的星塵：一閃就不見 */
  const n = count(26, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const s = (i + r.next()) / n;
    const [x, y] = path(s);
    /* 走到 s 的時間（go 的反函數，近似） */
    const at = 0.66 * (0.5 - Math.sin(Math.asin(1 - 2 * s) / 3));
    const p = seg(u, at, at + r.range(0.2, 0.32));
    const [dx, dy] = [r.signed() * 0.09, r.signed() * 0.09];
    const size = r.range(0.016, 0.06) * bits(g) * bump(p, 0, 1);
    const ink = i % 3;
    if (seen(size))
      g.flat(
        [
          i % 4
            ? place(glitter(size, 0.16), x + dx * (0.4 + p), y + dy * (0.4 + p) + 0.05 * p * p)
            : circle(x + dx, y + dy + 0.05 * p, size * 0.3, size * 0.3, 14),
        ],
        ink,
      );
  }
  const size = 0.13 * bits(g) * pop(seg(u, 0.02, 0.14)) * shrink(u, 0.62, 0.8);
  if (seen(size) && u < 0.8) {
    const [x, y] = path(head);
    g.flat(
      [
        place(
          spiky(5, size * 0.48, () => size, -Math.PI / 2),
          x,
          y,
          1,
          7 * head,
        ),
      ],
      0,
      'over',
    );
  }
  /* 到了：亮一下 */
  const q = seg(u, 0.64, 0.98);
  if (q > 0 && q < 1) {
    const [x, y] = path(1);
    const flash = 0.2 * bits(g) * bump(q, 0, 1);
    if (seen(flash)) g.flat([place(glitter(flash, 0.1), x, y, 1, q)], 2, 'over');
  }
};

const twinkle: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [W, H] = [g.wide, g.tall];
  const n = count(36 * Math.max(0.5, W * H * 2.2), g.fx.amount);
  for (let i = 0; i < n; i++) {
    const x = lerp(-W, W, (i + r.next()) / n) * Math.min(1, g.fx.spread);
    const y = lerp(-H, H, r.next()) * Math.min(1, g.fx.spread);
    const p = frac(u * (r.next() < 0.4 ? 2 : 1) + r.next());
    const big = lerp(0.025, 0.12, r.next() ** 2.2) * bits(g);
    const kind = r.next();
    const size = big * bump(p, 0, 0.55);
    if (!seen(size)) continue;
    const ink = i % 3;
    if (kind < 0.2) g.flat([circle(x, y, size * 0.3)], ink);
    else {
      g.flat([place(glitter(size, lerp(0.34, 0.1, bump(p, 0, 0.55))), x, y, 1, 0.5 * p)], ink);
      if (kind > 0.8 && big > 0.05) g.flat(hoop(x, y, size * 0.72, size * 0.06), (ink + 1) % 3);
    }
  }
};

const halo: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const radius = 0.36 * k;
  const a0 = r.range(0, TAU);
  const breath = 1 + 0.02 * wave(u * 2);
  g.flat(hoop(0, 0, radius * breath, 0.008), 1);
  g.flat(hoop(0, 0, radius * 0.87 * breath, 0.004), 2);
  /* 粗細不一的光沿著環跑，內外反方向 */
  for (const [i, d, w, ink] of [
    [0, 1, 0.02, 0],
    [1, 1, 0.02, 0],
    [2, 0.87, 0.013, 1],
  ] as const) {
    const a = a0 + i * Math.PI + (i === 2 ? -1 : 1) * TAU * u;
    g.flat(
      [
        band(
          Array.from({ length: 24 }, (_, j) => polar(a + (j / 23) * 1.5, radius * d * breath)),
          (s) => w * Math.sin(Math.PI * s) + 0.0008,
        ),
      ],
      ink,
      'over',
    );
  }
  const n = Math.max(2, count(8, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const a = a0 + (TAU * i) / n + (TAU * u) / n;
    const p = frac(u * 2 + i / n);
    const size = lerp(0.045, 0.1, bump(p, 0, 1)) * bits(g) * (i % 2 ? 0.7 : 1);
    g.flat([place(glitter(size, 0.17), ...polar(a, radius * breath))], i % 2 ? 2 : 0, 'over');
  }
};

const bubbles: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [W, H] = [g.wide, g.tall];
  const n = count(20 * Math.max(0.5, (W * H) / 0.44), g.fx.amount);
  for (let i = 0; i < n; i++) {
    const x0 = lerp(-W, W, (i + r.next()) / n);
    const p = frac(u * (r.next() < 0.3 ? 2 : 1) + r.next());
    const size = lerp(0.014, 0.075, r.next() ** 1.7) * bits(g);
    const from = r.range(-0.05, 1.05) * H;
    const rise = r.range(0.5, 1) * H * 1.5;
    const phase = r.next();
    const END = 0.88;
    const v = Math.min(p, END);
    const x = x0 + 0.03 * g.fx.spread * wave(v * 2 + phase);
    const y = from - rise * v;
    const w = size * pop(seg(p, 0, 0.14)) * (1 + 0.05 * wave(p * 5));
    if (p < END) {
      if (!seen(w)) continue;
      g.flat(hoop(x, y, w, Math.max(0.003, w * 0.13)), i % 2);
      g.flat(
        [
          band(
            Array.from({ length: 6 }, (_, j) => polar(3.5 + j * 0.2, w * 0.62, x, y)),
            (s) => w * 0.1 * Math.sin(Math.PI * (0.15 + 0.7 * s)),
          ),
        ],
        2,
      );
    } else {
      /* 破掉：一圈短線 */
      const q = seg(p, END, 0.995);
      for (let j = 0; j < 6; j++) {
        const a = (TAU * j) / 6 + phase;
        const line = size * 0.09 * (1 - q);
        if (line > 0.0006)
          g.flat(
            [
              rod(
                polar(a, size * lerp(1, 1.35, in2(q)), x, y),
                polar(a, size * lerp(1.05, 1.5, out3(q)), x, y),
                line,
              ),
            ],
            i % 2,
          );
      }
    }
  }
};

/* ---------- 衝擊 ---------- */

const impact: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const lean = (g.fx.angle * Math.PI) / 180;
  wide(g, seg(u, 0.1, 0.7), 0.14, 0.44 * k, 0.03, 0);
  const on = pop(seg(u, 0, 0.2));
  const off = shrink(u, 0.36, 0.74);
  /* 往一邊特別長的尖角 */
  const n = 9;
  const long = Array.from(
    { length: n },
    (_, i) => r.range(0.2, 0.32) * (1 + 0.55 * Math.abs(Math.cos((TAU * i) / n - 0.6))),
  );
  const turn = lean - 0.6 + r.signed() * 0.2;
  if (off > 0.02)
    for (const [ink, big, waist] of [
      [1, 1, 0.13],
      [0, 0.74, 0.1],
      [2, 0.4, 0.06],
    ] as const)
      g.flat(
        [
          spiky(
            n,
            waist * k * on * off,
            (i) => long[i]! * big * k * on * (1 + 0.1 * u) * off,
            turn,
          ),
        ],
        ink,
        ink === 1 ? 'base' : 'inner',
      );
  /* 往外射的線 */
  const p = seg(u, 0.06, 0.86);
  if (p > 0 && p < 1) {
    const m = count(14, g.fx.amount);
    for (let i = 0; i < m; i++) {
      const a = (TAU * (i + r.range(-0.3, 0.3))) / m;
      const far = r.range(0.4, 0.68) * k;
      const w = r.range(0.004, 0.012) * bits(g) * (1 - p);
      if (w > 0.0008)
        g.flat(
          [rod(polar(a, lerp(0.16, far, soft(p))), polar(a, lerp(0.24, far, out5(p))), w, w * 0.3)],
          i % 3,
        );
    }
  }
  squares(g, seg(u, 0.04, 0.96), 'chips', 10, 0.16, 0.6, 0.048);
};

const comic: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const n = Math.min(30, Math.max(7, count(13, g.fx.amount)));
  const long = Array.from({ length: n * 2 }, () => r.range(0.8, 1.22));
  /* 出來之後每秒 8 格換一次長短，像手繪的線 */
  const at = Math.floor(u * g.fx.seconds * 8);
  const j = rnd(g.fx, `boil-${at}`);
  const on = pop(seg(u, 0, 0.13));
  const off = shrink(u, 0.84, 0.98);
  const size = on * off;
  if (seen(size))
    for (const [i, ink, big, turn] of [
      [0, 1, 1, 0.16],
      [1, 0, 0.8, 0],
    ] as const)
      g.flat(
        [
          place(
            spiky(
              n,
              0.235 * k * big * size,
              (v) => 0.36 * k * big * size * long[v + i * n]! * (1 + 0.05 * j.signed()),
              -Math.PI / 2 + turn,
            ),
            0,
            0,
            1,
            0,
            1.28,
            0.92,
          ),
        ],
        ink,
        i ? 'over' : 'base',
      );
  const m = count(12, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const a = (TAU * (i + r.range(-0.2, 0.2))) / m;
    const p = seg(u, 0.05 + r.range(0, 0.04), 0.32);
    const out = r.range(0.5, 0.62) * k;
    const [x0, y0] = polar(a, lerp(out * 0.86, out, soft(p)));
    const [x1, y1] = polar(a, lerp(out * 0.88, out * 1.26, out3(p)));
    const w = 0.0085 * bits(g) * shrink(u, 0.76, 0.94);
    if (p > 0 && w > 0.0008 && u < 0.94)
      g.flat([rod([x0 * 1.2, y0 * 0.9], [x1 * 1.2, y1 * 0.9], w)], 2);
  }
  /* 混入圖案：放在框的中間 */
  if (g.fx.mix && size > 0.05)
    g.shape(0, 0, 0.27 * size * bits(g), { tone: 0.999, rotate: 3 * j.signed() });
};

const beams: Motion = (g, u) => {
  const r = rnd(g.fx);
  const far = reachOf(g) * 1.05;
  const n = Math.min(40, Math.max(4, count(15, g.fx.amount)));
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + r.range(-0.4, 0.4))) / n + 0.12 * u;
    const late = r.range(0, 0.22);
    const p = seg(u, late, late + r.range(0.5, 0.74));
    if (p <= 0 || p >= 1) continue;
    const open =
      (r.range(0.03, 0.2) * Math.min(1.4, 15 / n) * bits(g) * bump(p, 0, 1) ** 0.7 * g.fx.spread) /
      1.2;
    const from = lerp(0, far, in2(seg(p, 0.62, 1)));
    const to = far * out3(seg(p, 0, 0.2));
    if (to - from < 0.01) continue;
    g.flat(
      [[polar(a - open, from), polar(a - open, to), polar(a + open, to), polar(a + open, from)]],
      i % 3,
    );
  }
  const core = 0.1 * bits(g) * pop(seg(u, 0.02, 0.22)) * shrink(u, 0.5, 0.86);
  if (seen(core)) {
    g.flat([circle(0, 0, core)], 0, 'over');
    g.flat([circle(0, 0, core * 0.55)], 2, 'inner');
  }
  wide(g, seg(u, 0.16, 0.74), 0.1, 0.42 * g.fx.spread, 0.014, 1);
};

const shockwave: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const y = 0.22;
  wide(g, seg(u, 0.24, 1), 0.08, 0.5 * k, 0.018, 2, 0.3, y);
  wide(g, seg(u, 0.12, 0.92), 0.08, 0.66 * k, 0.045, 1, 0.3, y);
  wide(g, seg(u, 0, 0.8), 0.06, 0.78 * k, 0.085, 0, 0.3, y);
  /* 被震起來的碎石與直線 */
  const n = count(18, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + r.next())) / n;
    const d = r.range(0.16, 0.6) * k;
    const at = 0.55 * (d / (0.78 * k)) ** 1.6;
    const p = seg(u, at, Math.min(0.98, at + r.range(0.36, 0.5)));
    const high = r.range(0.1, 0.32) * (1 - 0.5 * (d / k));
    const size = r.range(0.016, 0.046) * bits(g) * pop(seg(p, 0, 0.12)) * shrink(p, 0.5, 1);
    if (p <= 0 || p >= 1 || !seen(size)) continue;
    const [x, dy] = [Math.cos(a) * d * (1 + 0.12 * p), Math.sin(a) * d * 0.3];
    const h = high * 4 * p * (1 - p);
    if (i % 3)
      g.flat(
        [
          place(
            spiky(3, 0.4, () => 0.62, i),
            x,
            y + dy - h,
            size,
            5 * p * r.signed(),
          ),
        ],
        1 + (i % 2),
      );
    else
      g.flat(
        [
          rod(
            [x, y + dy - high * in2(p)],
            [x, y + dy - high * out3(p) - 0.02],
            0.002,
            0.007 * (1 - p) + 0.001,
          ),
        ],
        0,
      );
  }
  const flash = seg(u, 0, 0.24);
  if (flash > 0 && flash < 1)
    g.flat([place(glitter(0.34 * k * bump(flash, 0, 1), 0.12), 0, y, 1, 0, 1, 0.72)], 0, 'over');
};

/** 玻璃裂開：先長出裂痕，停一下，再一片一片掉下去 */
const shatter: Motion = (g, u) => {
  const r = rnd(g.fx);
  const far = reachOf(g) * 1.08;
  const n = Math.min(22, Math.max(5, count(10, g.fx.amount)));
  const rings = [
    0,
    0.13 * g.fx.spread,
    0.34 * g.fx.spread,
    Math.max(0.62 * g.fx.spread, far * 0.62),
    far * 1.25,
  ];
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (TAU * (i + r.range(-0.32, 0.32))) / n;
    return rings.map(
      (d, j): Pt =>
        polar(a + (j ? r.signed() * 0.09 : 0), d * (j && j < 4 ? r.range(0.82, 1.18) : 1)),
    );
  });
  const BREAK = 0.36;
  const at = (i: number, j: number) => pts[(i + n) % n]![j]!;
  if (u < BREAK) {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const p = seg(u, 0.05 * j, 0.05 * j + 0.05);
        if (p <= 0) continue;
        const [a, b] = [at(i, j), at(i, j + 1)];
        const w = bits(g) * [0.008, 0.006, 0.0045, 0.003][j]!;
        g.flat([rod(a, [lerp(a[0], b[0], p), lerp(a[1], b[1], p)], w, w * 0.6)], 0);
        const q = seg(u, 0.05 * j + 0.05, 0.05 * j + 0.1);
        const c = at(i + 1, j + 1);
        if (q > 0 && j < 3 && (i + j) % 5 !== 0)
          g.flat([rod(b, [lerp(b[0], c[0], q), lerp(b[1], c[1], q)], w * 0.7, w * 0.5)], 0);
      }
    const f = seg(u, 0, 0.2);
    if (f > 0 && f < 1)
      g.flat([spiky(8, 0.05, (i) => (i % 2 ? 0.12 : 0.2) * bump(f, 0, 1) + 0.05, 0.3)], 2, 'over');
    return;
  }
  for (let j = 3; j >= 0; j--)
    for (let i = 0; i < n; i++) {
      const cell: Pt[] = j
        ? [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
        : [at(i, 0), at(i, 1), at(i + 1, 1)];
      const c = cell.reduce<Pt>(
        ([p, q], [x, y]) => [p + x / cell.length, q + y / cell.length],
        [0, 0],
      );
      const late = BREAK + 0.06 * j + r.range(0, 0.1);
      const p = seg(u, late, Math.min(0.985, late + r.range(0.34, 0.46)));
      const spin = r.signed() * 1.6;
      const push = r.range(0.1, 0.25);
      if (p >= 1) continue;
      const size = 0.94 * (1 - in2(p)) - 0.02;
      if (size <= 0.02) continue;
      const own = cell.map(([x, y]): Pt => [x - c[0], y - c[1]]);
      g.flat(
        [
          place(
            own,
            c[0] * (1 + push * p),
            c[1] * (1 + push * p) + 0.75 * in2(p),
            size,
            spin * in2(p),
          ),
        ],
        (i + j) % 3,
      );
    }
};

const focus: Motion = (g, u) => {
  const at = step(u, 10);
  const far = reachOf(g) * 1.1;
  const n = count(64, g.fx.amount);
  const r = rnd(g.fx, `lines-${at}`);
  const room = Math.min(1, 1.5 / g.fx.spread);
  const [kx, ky] = [
    1 + (Math.max(1, (g.wide / g.tall) ** 0.7) - 1) * room,
    1 + (Math.max(1, (g.tall / g.wide) ** 0.7) - 1) * room,
  ];
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + r.range(-0.45, 0.45))) / n;
    const root =
      Math.min(r.range(0.33, 0.5) * g.fx.spread, far * r.range(0.6, 0.72)) *
      (r.next() < 0.25 ? 1.2 : 1);
    const w = r.range(0.004, 0.022) * Math.min(1.6, 64 / n) * bits(g);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const b = Math.atan2(s * ky, c * kx);
    const tip = polar(b, Math.min(far * 0.96, root * Math.hypot(c * kx, s * ky)));
    g.flat([[tip, polar(b - w, far), polar(b + w, far)]], i % 7 === 3 ? 1 : 0);
  }
};
const speed: Motion = (g, u) => {
  const r = rnd(g.fx);
  const far = Math.hypot(g.wide, g.tall);
  const n = count(34, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const y = lerp(-far, far, (i + r.next()) / n);
    const long = r.range(0.35, 1.3) * g.fx.spread;
    const w = lerp(0.0025, 0.017, r.next() ** 2) * bits(g);
    const p = frac(u * r.int(1, 3) + r.next());
    const x = lerp(-far - long, far, p);
    /* 整條都在畫面外就不畫 */
    if (p > 0.0001)
      g.flat(
        [
          [
            turned(g, x, y),
            turned(g, x + long * 0.8, y - w),
            turned(g, x + long, y),
            turned(g, x + long * 0.8, y + w),
          ],
        ],
        i % 5 === 2 ? 1 : i % 9 === 4 ? 2 : 0,
      );
  }
};

export const SHINES: Record<PopIn<'shine' | 'hit'>, Motion> = {
  glint,
  prism,
  compass,
  gleam,
  comet,
  twinkle,
  halo,
  bubbles,
  impact,
  comic,
  beams,
  shockwave,
  shatter,
  focus,
  speed,
};
