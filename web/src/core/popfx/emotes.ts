/** 情緒：漫畫裡畫在頭上、臉旁邊的符號，會動、可以一直循環（純計算） */
import type { Pt } from '@/core/vector/kit';
import {
  back,
  band,
  boltOf,
  circle,
  emblem,
  glitter,
  jag,
  type Loop,
  place,
  rod,
  tear,
} from './flat';
import type { Stroke } from './goo';
import {
  bump,
  count,
  frac,
  in2,
  lerp,
  type Motion,
  out3,
  type PopIn,
  pop,
  rnd,
  type Sheet,
  seg,
  soft,
  TAU,
  turned,
} from './sheet';
import { ball, bits, polar, shrink } from './strokes';

/** 一輪裡的第幾步：抖動用，每一步換一種樣子 */
const step = (u: number, n: number) => Math.floor(u * n + 1e-9) % n;
const wave = (v: number) => Math.sin(TAU * v);
/** 小到看不見就不畫 */
const seen = (v: number) => v > 0.004;

const vein: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(6, count(2, g.fx.amount));
  const side = r.next() < 0.5 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const b = frac(u * 2 + i * 0.37);
    const beat = bump(b, 0, 0.3) - 0.35 * bump(b, 0.28, 0.5);
    const far = i ? lerp(0.27, 0.42, r.next()) * g.fx.spread : 0;
    const a = i ? (side > 0 ? -0.6 : Math.PI + 0.6) + (i - 1) * 1.25 : 0;
    const [x, y] = polar(a, far);
    const size = (i ? r.range(0.17, 0.24) : 0.42) * bits(g) * (1 + 0.13 * beat);
    const tilt = r.signed() * 0.25;
    /* 四片一起往外撐 */
    g.flat(
      emblem('anger').map((l) => {
        const [cx, cy] = l.reduce(([p, q], [v, w]) => [p + v / l.length, q + w / l.length], [0, 0]);
        return place(
          l.map(([v, w]): Pt => [v + cx * 0.32 * beat, w + cy * 0.32 * beat]),
          x,
          y,
          size,
          tilt,
        );
      }),
      i % 3 === 1 ? 1 : 0,
    );
  }
};

/** 一小朵雲：一個大球，外面圍一圈小球 */
const cloudlet = (x: number, y: number, r: number, turn: number): Stroke[] => [
  ball([x, y], r * 0.8),
  ...[0.7, 0.42, 0.6, 0.5, 0.36].map((k, i) =>
    ball(polar(turn + (TAU * i) / 5, r * 0.8, x, y), r * k),
  ),
];
const huff: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(5, count(2, g.fx.amount));
  for (const side of [-1, 1])
    for (let i = 0; i < n; i++) {
      const p = frac(u * 2 + i / n + (side > 0 ? 0 : 0.08));
      const turn = r.range(0, TAU);
      const lift = r.range(0.1, 0.2);
      const x = side * lerp(0.17, 0.43, out3(p)) * g.fx.spread;
      const y = 0.06 - lift * out3(p) - 0.1 * p;
      const w =
        lerp(0.045, 0.085, out3(p)) * bits(g) * pop(seg(p, 0, 0.18)) * shrink(p, 0.45, 0.98);
      if (seen(w))
        g.goo({ add: cloudlet(x, y, w, turn + side * p), stick: 0.012 }, [
          { ink: 1 },
          { ink: 0, lit: [-0.008, -0.016] },
        ]);
      /* 噴出來的那一下：兩道短線 */
      const q = seg(p, 0, 0.4);
      if (q > 0 && q < 1 && i === 0)
        for (const k of [-1, 1]) {
          const a = (side > 0 ? 0 : Math.PI) + side * k * 0.42 - side * 0.35;
          const [from, to] = [lerp(0.12, 0.3, in2(q)), lerp(0.14, 0.32, out3(q))];
          g.flat([rod(polar(a, from, 0, 0.08), polar(a, to, 0, 0.08), 0.004, 0.009 * (1 - q))], 2);
        }
    }
};

/** 水滴與左上角的反光 */
function water(g: Sheet, x: number, y: number, size: number, turn = 0): void {
  if (!seen(size)) return;
  g.flat([tear(x, y, size, turn)], 0);
  const at = place([[-0.13, 0.2]], x, y, size, turn)[0]!;
  g.flat([circle(at[0], at[1], size * 0.055, size * 0.1, 12)], 1, 'lit');
}
const sweat: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(8, count(2, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const p = frac(u + i / n);
    const x = (n > 1 ? lerp(-0.13, 0.13, i / (n - 1)) : 0) * g.fx.spread + r.signed() * 0.03;
    const size = r.range(0.22, 0.34) * bits(g);
    const y = lerp(-0.2, 0.24, soft(seg(p, 0.16, 0.95)) ** 1.3) * g.fx.spread;
    water(g, x + 0.012 * wave(p * 1.5), y, size * pop(seg(p, 0, 0.16)) * shrink(p, 0.72, 0.98));
  }
};
const spray: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(2, count(6, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0.5;
    const a = -Math.PI / 2 + lerp(-1.25, 1.25, s) + r.signed() * 0.08;
    const p = frac(u * 2 + (i % 2) * 0.5);
    const far = r.range(0.38, 0.5) * g.fx.spread;
    const size = r.range(0.11, 0.18) * bits(g);
    const [x, y] = polar(a, lerp(0.16, far, out3(p)), 0, 0.12);
    const [tx, ty] = turned(g, x, y + 0.05 * in2(p));
    const lean = a + Math.PI / 2 + (g.fx.angle * Math.PI) / 180;
    /* 尖的那頭朝裡面 */
    water(g, tx, ty, size * pop(seg(p, 0, 0.2)) * shrink(p, 0.5, 0.98), lean + Math.PI);
  }
};
const notice: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(2, count(3, g.fx.amount));
  const p = frac(u * 2);
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) - 0.5 : 0;
    const a = -Math.PI / 4 + s * Math.min(4.6, 0.5 * n) + r.signed() * 0.05;
    const long = r.range(0.2, 0.27) * (1 - 0.3 * Math.abs(s)) * g.fx.spread;
    const root = 0.13 + long * in2(seg(p, 0.5, 0.94));
    const tip = 0.13 + long * pop(seg(p, 0.02 * i, 0.24 + 0.02 * i));
    if (tip - root < 0.006) continue;
    const w = 0.026 * bits(g) * (1 - 0.6 * seg(p, 0.5, 0.94));
    const at = (d: number): Pt => turned(g, ...polar(a, d, -0.14, 0.14));
    g.flat([rod(at(root), at(tip), w * 0.45, w)], i % 2);
  }
};

const bulb: Motion = (g, u) => {
  const r = rnd(g.fx);
  const b = frac(u * 2);
  const k = bits(g) * (1 + 0.06 * bump(b, 0, 0.35) - 0.03 * bump(b, 0.3, 0.5));
  const y = -0.03 - 0.02 * bump(b, 0, 0.5);
  const turn = 0.07 * wave(u);
  const put = (l: Loop) => place(l, 0, y, k, turn);
  /* 光線一長一短輪流 */
  const n = Math.max(5, count(9, g.fx.amount));
  const lean = r.signed() * 0.1;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + lerp(-2.05, 2.05, i / (n - 1)) + lean;
    const on = 0.5 + 0.5 * wave(u * 2 + (i % 2) * 0.5);
    const from = 0.235 * k + 0.02;
    const to = from + lerp(0.035, 0.1, on) * g.fx.spread;
    g.flat([rod(polar(a, from, 0, y), polar(a, to, 0, y), 0.008, 0.013)], 0);
  }
  const glass: Pt[] = [];
  for (let i = 0; i <= 28; i++)
    glass.push(polar(Math.PI * 0.72 + (Math.PI * 1.56 * i) / 28, 0.19, 0, -0.03));
  g.flat([put([...glass, [0.075, 0.19], [-0.075, 0.19]])], 0);
  g.flat(
    [
      put(
        band(
          [
            [-0.045, 0.17],
            [-0.06, 0.02],
            [-0.02, 0.06],
            [0.02, 0.0],
            [0.06, 0.02],
            [0.045, 0.17],
          ],
          () => 0.008,
        ),
      ),
    ],
    2,
    'inner',
  );
  g.flat(
    [
      put(
        band(
          [polar(3.5, 0.14, 0, -0.03), polar(3.95, 0.14, 0, -0.03), polar(4.4, 0.14, 0, -0.03)],
          () => 0.014,
        ),
      ),
    ],
    1,
    'lit',
  );
  for (const [i, w] of [0.078, 0.072, 0.045].entries())
    g.flat(
      [put(rod([-w + 0.012, 0.215 + i * 0.034], [w - 0.012, 0.215 + i * 0.034], 0.014))],
      2,
      'over',
    );
};

const Z: Loop = [
  [-0.42, -0.5],
  [0.44, -0.5],
  [0.44, -0.27],
  [-0.08, 0.26],
  [0.44, 0.26],
  [0.44, 0.5],
  [-0.46, 0.5],
  [-0.46, 0.27],
  [0.06, -0.26],
  [-0.42, -0.26],
];
const zzz: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(8, count(3, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => ({ p: frac(u + i / n), i, tilt: r.signed() }));
  for (const { p, i, tilt } of list.sort((a, b) => b.p - a.p)) {
    const sway = 0.035 * wave(p * 1.5 + tilt * 0.1);
    const size = lerp(0.1, 0.27, p) * bits(g) * pop(seg(p, 0, 0.12)) * shrink(p, 0.78, 0.99);
    if (!seen(size)) continue;
    g.flat(
      [
        place(
          Z,
          lerp(-0.24, 0.24, p) * g.fx.spread + sway,
          lerp(0.3, -0.3, p ** 0.9) * g.fx.spread,
          size,
          0.12 * tilt + 0.16 * wave(p * 1.5 + 0.25),
        ),
      ],
      i % 3,
    );
  }
};
const snot: Motion = (g, u) => {
  const r = rnd(g.fx);
  const side = r.next() < 0.5 ? -1 : 1;
  const TOP = 0.8;
  const p = seg(u, 0, TOP);
  const q = seg(u, TOP, 0.97);
  /* 吸一口、吐一口，越來越大，最後破掉 */
  const size =
    0.2 *
    bits(g) *
    (0.16 + 0.84 * soft(p)) *
    (1 + 0.12 * wave(p * 3)) *
    (u < 0.04 ? out3(u / 0.04) : 1);
  const [x, y] = [side * size * 0.9, 0.02 + size * 0.45];
  if (q <= 0) {
    if (!seen(size)) return;
    g.flat(
      [
        [
          [0, -0.03],
          polar(side > 0 ? 0.62 : 2.5, 0.05 + size * 0.5, 0, -0.03),
          polar(side > 0 ? 1.25 : 1.9, 0.04 + size * 0.4, 0, -0.03),
        ],
      ],
      0,
    );
    g.flat([circle(x, y, size, size * 0.96, 40)], 0);
    g.flat(
      [
        band(
          Array.from({ length: 7 }, (_, i) => polar(3.6 + i * 0.16, size * 0.72, x, y)),
          (s) => size * 0.09 * Math.sin(Math.PI * (0.15 + 0.7 * s)),
        ),
      ],
      1,
      'lit',
    );
    g.flat([circle(...polar(0.7, size * 0.66, x, y), size * 0.07, size * 0.07, 12)], 1, 'lit');
    return;
  }
  if (q >= 1) return;
  const n = Math.max(5, count(9, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + 0.3 * r.signed())) / n;
    const [from, to] = [lerp(size, size * 1.5, in2(q)), lerp(size, size * 1.7, out3(q))];
    g.flat([rod(polar(a, from, x, y), polar(a, to, x, y), 0.006, 0.014 * (1 - q))], i % 2 ? 0 : 2);
  }
};

const gloom: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(3, count(11, g.fx.amount));
  const wide = 0.42 * g.fx.spread;
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0.5;
    const x = lerp(-wide, wide, s) + (r.signed() * wide * 0.4) / n;
    const long = r.range(0.26, 0.66) * (0.75 + 0.25 * Math.abs(2 * s - 1));
    const slow = r.next() < 0.5 ? 1 : 2;
    const tip = -0.38 + long * (1 + 0.16 * wave(u * slow + r.next()));
    const w = r.range(0.007, 0.0145) * bits(g);
    g.flat(
      [
        [
          [x - w, -0.38],
          [x + w, -0.38],
          [x + w * 0.5, tip - 0.03],
          [x, tip],
          [x - w * 0.5, tip - 0.03],
        ],
      ],
      i % 4 === 2 ? 1 : 0,
    );
  }
};
const blush: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(2, count(3, g.fx.amount));
  const k = bits(g);
  const lean = 0.05 * r.range(0.8, 1.2);
  for (const side of [-1, 1]) {
    const cx = side * 0.25 * g.fx.spread;
    const breath = 1 + 0.05 * wave(u);
    g.flat([circle(cx, 0, 0.145 * k * breath, 0.075 * k * breath, 36)], 1);
    for (let i = 0; i < n; i++) {
      const x = cx + (n > 1 ? lerp(-0.07, 0.07, i / (n - 1)) : 0) * k;
      const grow = 0.72 + 0.28 * wave(u * 2 - i * 0.16 - (side > 0 ? 0.08 : 0));
      const h = 0.048 * k * grow;
      g.flat([rod([x + lean * k * grow, -h], [x - lean * k * grow, h], 0.0095 * k)], 0, 'inner');
    }
  }
};
const silence: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(9, Math.max(2, count(3, g.fx.amount)));
  const off = shrink(u, 0.84, 0.98);
  for (let i = 0; i < n; i++) {
    const at = 0.04 + (0.5 * i) / n;
    const x = lerp(-1, 1, i / (n - 1)) * Math.min(0.42, 0.09 * n) * g.fx.spread * 0.72;
    const size = r.range(0.054, 0.062) * bits(g) * pop(seg(u, at, at + 0.13)) * off;
    if (seen(size)) g.flat([circle(x, -0.05 * bump(u, at, at + 0.2), size)]);
  }
};

const dizzy: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = bits(g);
  const turn = r.range(0, TAU) - TAU * u * 2;
  const at = (s: number) => polar(turn + s * TAU * 2.4, 0.235 * k * s);
  g.flat(
    [
      band(
        Array.from({ length: 72 }, (_, i) => at((i + 1) / 72)),
        (s) => k * lerp(0.008, 0.021, Math.sin(Math.PI * (0.08 + 0.86 * s))),
      ),
    ],
    0,
  );
  const n = Math.min(12, count(4, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => TAU * (u + i / n));
  for (const [i, a] of list.entries()) {
    const near = (Math.sin(a) + 1) / 2;
    const size = lerp(0.05, 0.085, near) * k;
    g.flat(
      [
        place(
          emblem('star')[0]!,
          Math.cos(a) * 0.37 * g.fx.spread,
          Math.sin(a) * 0.12 * g.fx.spread - 0.02,
          size * 1.6,
          0.4 * wave(u * 2 + i / n),
        ),
      ],
      1 + (i % 2),
      'over',
    );
  }
};
const tangle: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = bits(g);
  const waves = Array.from({ length: 4 }, (_, i) => ({
    a: r.range(0.05, 0.12) * (i ? 1 : 1.3),
    f: [2, 3, 5, 7][i]! + r.int(0, 1),
    p: r.next(),
    q: r.next(),
  }));
  const pts = Array.from({ length: 170 }, (_, i): Pt => {
    const s = i / 170;
    let [x, y] = [0, 0];
    for (const [j, v] of waves.entries()) {
      x += v.a * Math.cos(TAU * (v.f * s + v.p + (j % 2 ? u : -u)));
      y += v.a * 0.8 * Math.sin(TAU * ((v.f + (j % 2 ? 1 : 0)) * s + v.q + (j % 2 ? -u : u)));
    }
    return [x * k, y * k];
  });
  g.flat([band(pts, () => 0.0085 * k)], 0);
  /* 旁邊冒出來的小亂線 */
  const n = count(3, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const p = frac(u * 2 + i / n);
    const a = -Math.PI / 2 + (n > 1 ? lerp(-1.1, 1.1, i / (n - 1)) : 0);
    const [x, y] = polar(a, lerp(0.3, 0.42, p) * g.fx.spread);
    const size = 0.035 * k * pop(seg(p, 0, 0.2)) * shrink(p, 0.6, 0.98);
    if (seen(size))
      g.flat(
        [
          band(
            Array.from({ length: 22 }, (_, j) => polar(j * 0.55 + a, (size * (j + 3)) / 22, x, y)),
            () => size * 0.14,
          ),
        ],
        1,
      );
  }
};

const tears: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = bits(g);
  for (const side of [-1, 1]) {
    const x = side * 0.17 * g.fx.spread;
    const phase = r.next();
    const edge = (way: number, y: number) =>
      x +
      way *
        k *
        (0.05 + 0.012 * wave(y * 3.2 - u * 2 + phase + (way > 0 ? 0.3 : 0))) *
        (0.55 + 0.45 * soft(seg(y, -0.3, -0.12)));
    const ys = Array.from({ length: 25 }, (_, i) => lerp(-0.3, 0.3, i / 24));
    g.flat(
      [[...ys.map((y): Pt => [edge(1, y), y]), ...back(ys.map((y): Pt => [edge(-1, y), y]))]],
      0,
    );
    /* 裡面流動的亮線 */
    for (let i = 0; i < 3; i++) {
      const p = frac(u * 2 + i / 3 + phase);
      const y = lerp(-0.26, 0.24, p);
      const w = 0.007 * k * bump(p, 0, 1);
      if (w > 0.001)
        g.flat(
          [rod([x + (i - 1) * 0.024 * k, y - 0.04], [x + (i - 1) * 0.024 * k, y + 0.04], w)],
          1,
          'lit',
        );
    }
    /* 底下的一灘與濺起來的 */
    g.flat([circle(x, 0.31, 0.12 * k * (1 + 0.06 * wave(u * 2 + phase)), 0.036 * k, 30)], 0);
    const n = count(4, g.fx.amount);
    for (let i = 0; i < n; i++) {
      const p = frac(u * 2 + i / n + phase);
      const a = -Math.PI / 2 + r.signed() * 1.1;
      const far = r.range(0.1, 0.2) * g.fx.spread;
      const [dx, dy] = polar(a, far * out3(p), x, 0.3);
      const size = r.range(0.012, 0.022) * k * pop(seg(p, 0, 0.2)) * shrink(p, 0.4, 0.98);
      if (seen(size)) g.flat([circle(dx, dy + 0.12 * in2(p), size, size, 14)], i % 2 ? 1 : 0);
    }
  }
};

const shock: Motion = (g, u) => {
  const at = step(u, 8);
  const j = rnd(g.fx, `jolt-${at}`);
  const n = Math.min(7, count(3, g.fx.amount));
  const r = rnd(g.fx);
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) - 0.5 : 0;
    const x = s * 0.7 * g.fx.spread;
    const tall = (i === n >> 1 ? 0.78 : r.range(0.44, 0.6)) * lerp(1, bits(g), 0.6);
    const w = (i === n >> 1 ? 0.056 : 0.036) * bits(g);
    const [ox, oy] = [j.signed() * 0.012, j.signed() * 0.012];
    const top: Pt = [x + 0.07 + ox, -0.42 + 0.1 * Math.abs(s) + oy];
    const pts = jag(g, `bolt-${i}-${at >> 2}`, top, [x - 0.05 + ox, top[1] + tall], 5, 0.14);
    g.flat([boltOf(pts, w)], 0);
    g.flat(
      [
        boltOf(
          pts.map(([p, q]): Pt => [p, q * 0.96]),
          w * 0.42,
        ),
      ],
      1,
      'inner',
    );
  }
};
const glare: Motion = (g, u) => {
  const at = step(u, 12);
  const long = 0.46 * g.fx.spread;
  const n = Math.min(5, count(2, g.fx.amount));
  for (let i = 0; i < n; i++)
    for (const side of [-1, 1]) {
      const pts = jag(g, `spark-${at}-${i}-${side}`, [side * long, 0], [0, 0], 6, 0.16);
      g.flat([band(pts, (s) => lerp(0.004, 0.014, s) * bits(g))], i % 2);
    }
  const r = rnd(g.fx, `star-${at}`);
  const big = bits(g) * r.range(0.13, 0.18);
  g.flat([place(glitter(big, 0.22, 4), 0, 0, 1, r.range(0, 1.5))], 0);
  g.flat([place(glitter(big * 0.5, 0.3, 4), 0, 0, 1, r.range(0, 1.5))], 1, 'over');
  for (let i = 0; i < count(5, g.fx.amount); i++) {
    const a = r.range(0, TAU);
    const [x, y] = polar(a, r.range(0.12, 0.26) * g.fx.spread);
    g.flat([rod([x, y], polar(a, 0.03, x, y), 0.003, 0.006 * bits(g))], 2);
  }
};

const soul: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = bits(g);
  const lean = r.signed() < 0 ? -1 : 1;
  const phase = r.next();
  const bob = 0.022 * wave(u);
  const spine = (s: number): Pt => [
    lean * (0.05 + 0.11 * s) * g.fx.spread * s + 0.035 * s * wave(s * 0.9 - u * 2 + phase),
    lerp(0.38, -0.14, s) * lerp(1, g.fx.spread, 0.5) + bob * s,
  ];
  const add: Stroke[] = [];
  const at = Array.from({ length: 15 }, (_, i) => spine(i / 14));
  add.push({ at, r: at.map((_, i) => k * lerp(0.006, 0.105, (i / 14) ** 1.7)) });
  const [hx, hy] = spine(1);
  add.push(ball([hx, hy - 0.03 * k], 0.135 * k));
  /* 兩隻小手 */
  for (const side of [-1, 1])
    add.push({
      at: [
        [hx + side * 0.08 * k, hy + 0.08 * k],
        [hx + side * 0.17 * k, hy + (0.05 - 0.02 * wave(u * 2)) * k],
      ],
      r: [0.035 * k, 0.026 * k],
    });
  g.goo({ add, stick: 0.03 }, [{ ink: 1 }, { ink: 0, lit: [-0.014, -0.02] }]);
  const y = hy - 0.045 * k;
  for (const side of [-1, 1])
    g.flat(
      [
        band(
          [
            [hx + (side * 0.055 - 0.022) * k, y],
            [hx + side * 0.055 * k, y + 0.014 * k],
            [hx + (side * 0.055 + 0.022) * k, y],
          ],
          () => 0.006 * k,
        ),
      ],
      2,
      'inner',
    );
  g.flat([circle(hx, y + 0.055 * k, 0.014 * k, 0.02 * k, 14)], 2, 'inner');
};

const bloom: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(3, count(9, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => {
    const a = (TAU * (i + r.range(-0.25, 0.25))) / n - Math.PI / 2;
    return {
      p: frac(u + ((i * 5) % n) / n),
      at: polar(a, r.range(0.26, 0.44) * g.fx.spread),
      size: r.range(0.15, 0.3) * bits(g),
      turn: r.range(0, TAU),
      i,
    };
  });
  for (const v of list.sort((a, b) => b.p - a.p)) {
    const size = v.size * pop(seg(v.p, 0, 0.2)) * shrink(v.p, 0.72, 0.98);
    if (!seen(size)) continue;
    const [x, y] = v.at;
    const turn = v.turn + 0.7 * v.p;
    /* 五片花瓣與花心：不挖洞，花心疊上去 */
    const petals: Pt[][] = [];
    for (let j = 0; j < 5; j++) {
      const a = turn + (TAU * j) / 5;
      petals.push(place(circle(0, 0, 0.21, 0.165, 18), ...polar(a, size * 0.27, x, y), size, a));
    }
    g.flat([...petals, circle(x, y, size * 0.2, size * 0.2, 14)], v.i % 2);
    g.flat([circle(x, y, size * 0.115, size * 0.115, 16)], 2, 'inner');
  }
  const m = count(6, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const p = frac(u * 2 + r.next());
    const [x, y] = polar(r.range(0, TAU), r.range(0.2, 0.5) * g.fx.spread);
    const size = 0.035 * bits(g) * bump(p, 0, 0.7);
    if (seen(size)) g.flat([place(glitter(size, 0.2), x, y)], 2);
  }
};

export const EMOTES: Record<PopIn<'emote'>, Motion> = {
  vein,
  huff,
  sweat,
  spray,
  notice,
  bulb,
  zzz,
  snot,
  gloom,
  blush,
  silence,
  dizzy,
  tangle,
  tears,
  shock,
  glare,
  soul,
  bloom,
};
