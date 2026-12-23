/** 狀態：能力升降、恢復、升級、防護罩、鬥氣、旋風、結冰、中毒、落雷、鎖鏈（純計算） */
import type { Pt } from '@/core/vector/kit';
import {
  ARROW,
  band,
  boltOf,
  CHEVRON,
  circle,
  emblem,
  glitter,
  hoop,
  jag,
  ngon,
  PLUS,
  place,
  rod,
  spiky,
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
import { ball, bits, polar, shrink } from './strokes';

const seen = (v: number) => v > 0.004;
const wave = (v: number) => Math.sin(TAU * v);

/** 箭頭往上（way＝-1）或往下（1）：中間一個大的，旁邊跟著小的「^」 */
const arrows =
  (way: 1 | -1): Motion =>
  (g, u) => {
    const r = rnd(g.fx);
    const half = way < 0 ? 0 : Math.PI;
    const tilt = (g.fx.angle * Math.PI) / 180;
    const n = count(8, g.fx.amount);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * r.range(0.2, 0.4) * g.fx.spread;
      const p = frac(u * (i % 3 ? 1 : 2) + (i * 0.37 + r.next() * 0.3));
      const y = -way * lerp(0.34, -0.36, p) * g.fx.spread;
      const size = r.range(0.07, 0.12) * bits(g) * pop(seg(p, 0, 0.18)) * shrink(p, 0.6, 0.98);
      if (!seen(size)) continue;
      const [px, py] = turned(g, x, -y);
      if (i % 4 === 3)
        g.flat([place(way < 0 ? glitter(size * 0.6, 0.2) : ngon(4, size * 0.26), px, py)], 2);
      else g.flat([place(CHEVRON, px, py, size, half + tilt)], 1 + (i % 2));
    }
    /* 大箭頭：前一個走掉，下一個接著上來 */
    for (const p of [frac(u), frac(u + 0.5)].sort((a, b) => b - a)) {
      const size = 0.42 * bits(g) * pop(seg(p, 0, 0.2)) * shrink(p, 0.4, 0.7);
      if (!seen(size)) continue;
      const y = way * lerp(-0.17, 0.27, p) * g.fx.spread;
      const [px, py] = turned(g, 0, y);
      g.flat([place(ARROW, px, py, size, half + tilt)], 0, 'over');
      g.flat([place(ARROW, px, py, size * 0.55, half + tilt)], 1, 'inner');
    }
  };

const heal: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  /* 地上的光圈 */
  for (let i = 0; i < 2; i++) {
    const p = frac(u * 2 + i / 2);
    const w = 0.02 * (1 - in2(p));
    if (p > 0.02 && w > 0.0012)
      g.flat(hoop(0, 0.32, lerp(0.05, 0.4, out3(p)) * k, w, 0.3), i ? 1 : 0);
  }
  const n = Math.max(3, count(9, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => ({
    x: lerp(-0.33, 0.33, (((i * 4) % n) + r.next()) / n) * k,
    p: frac(u + i / n),
    size: r.range(0.09, 0.2) * bits(g),
    phase: r.next(),
    i,
  }));
  for (const v of list.sort((a, b) => b.p - a.p)) {
    const size = v.size * pop(seg(v.p, 0, 0.14)) * shrink(v.p, 0.66, 0.98);
    if (!seen(size)) continue;
    const x = v.x + 0.02 * wave(v.p + v.phase);
    const y = lerp(0.3, -0.38, v.p ** 0.85);
    if (v.i % 3 === 2) g.flat([place(glitter(size * 0.55, 0.18), x, y, 1, v.p)], 2);
    else {
      g.flat([place(PLUS, x, y, size, 0.14 * wave(v.p + v.phase))], 0, 'over');
      g.flat([place(PLUS, x, y, size * 0.5, 0.14 * wave(v.p + v.phase))], 1, 'inner');
    }
  }
};

const levelup: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const y = 0.36;
  const ring = seg(u, 0, 0.9);
  const rad = 0.36 * k * out5(seg(u, 0, 0.3));
  const w = 0.026 * shrink(ring, 0.6, 1);
  if (w > 0.0012 && rad > 0.02) {
    g.flat(hoop(0, y, rad, w, 0.28), 1);
    if (rad > 0.1) g.flat(hoop(0, y, rad * 0.78, w * 0.4, 0.28), 2);
  }
  /* 光柱：圍一圈往上長，再從下面收掉 */
  const n = Math.max(4, count(13, g.fx.amount));
  const bars = Array.from({ length: n }, (_, i) => ({
    a: (TAU * (i + r.range(-0.2, 0.2))) / n,
    late: r.range(0, 0.2),
    tall: r.range(0.3, 0.74),
    w: r.range(0.009, 0.026),
    i,
  }));
  for (const b of bars.sort((p, q) => Math.sin(p.a) - Math.sin(q.a))) {
    const p = seg(u, 0.06 + b.late, 0.72 + b.late);
    if (p <= 0 || p >= 1) continue;
    const [x, by] = [Math.cos(b.a) * rad * 0.94, y + Math.sin(b.a) * rad * 0.26];
    const [top, foot] = [by - b.tall * out3(seg(p, 0, 0.5)), by - b.tall * in2(seg(p, 0.42, 1))];
    const width = b.w * bits(g) * shrink(p, 0.6, 1);
    if (foot - top > 0.012 && width > 0.0012)
      g.flat(
        [
          [
            [x - width, foot],
            [x - width, top + width],
            [x, top],
            [x + width, top + width],
            [x + width, foot],
          ],
        ],
        b.i % 2 ? 1 : 0,
      );
  }
  /* 中間三個往上疊的箭頭 */
  for (let i = 0; i < 3; i++) {
    const p = seg(u, 0.16 + i * 0.08, 0.86 + i * 0.05);
    const size = 0.27 * bits(g) * (1 - i * 0.17) * pop(seg(p, 0, 0.2)) * shrink(p, 0.72, 1);
    if (p > 0 && p < 1 && seen(size))
      g.flat([place(CHEVRON, 0, lerp(0.24, 0.02, out3(p)) - i * 0.13 * bits(g), size)], 2, 'over');
  }
  const m = count(14, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const at = r.range(0.24, 0.55);
    const p = seg(u, at, at + r.range(0.3, 0.42));
    const [x, dy] = [r.signed() * 0.44 * k, r.range(-0.36, 0.2)];
    const size = r.range(0.025, 0.08) * bits(g) * bump(p, 0, 1);
    if (seen(size)) g.flat([place(glitter(size, 0.16), x, dy - 0.1 * p, 1, p)], 2, 'over');
  }
};

const guard: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const c = 0.125 * k;
  /* 蜂窩：一圈一圈往外長出來，最後往外碎開 */
  const rows = g.fx.amount > 1.6 ? 3 : g.fx.amount < 0.6 ? 1 : 2;
  const cells: { x: number; y: number; d: number }[] = [];
  for (let q = -rows; q <= rows; q++)
    for (let s = Math.max(-rows, -q - rows); s <= Math.min(rows, -q + rows); s++)
      cells.push({
        x: c * Math.sqrt(3) * (q + s / 2),
        y: c * 1.5 * s,
        d: Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s)),
      });
  const fit = 2 / (rows + 0.35);
  /* 反光從哪一邊掃過去 */
  const [sx, sy] = polar(r.range(0, TAU), 1.4 / c / 4);
  for (const [i, v] of cells.entries()) {
    const at = 0.05 + 0.06 * v.d;
    const out = seg(u, 0.68 + 0.05 * (rows - v.d) + r.range(0, 0.05), 0.985);
    const swept = 0.1 * (v.x * sx + v.y * sy + 0.5);
    const flash = bump(u, 0.34 + swept, 0.5 + swept);
    const size = c * fit * 0.93 * pop(seg(u, at, at + 0.16)) * (1 - in2(out));
    const spin = r.signed() * 1.4 * in2(out);
    if (!seen(size)) continue;
    const [x, y] = [
      v.x * fit * (1 + 0.5 * out3(out)),
      v.y * fit * (1 + 0.5 * out3(out)) + 0.16 * in2(out),
    ];
    const thick = lerp(0.74, 0.5, flash);
    /* 只有框，中間透明：看得到裡面的人 */
    g.flat(
      [
        place(ngon(6), x, y, size, spin),
        place([...ngon(6)].reverse(), x, y, size * (out > 0 ? thick : thick + 0.12), spin),
      ],
      (i + v.d) % 2,
    );
    if (flash > 0.15) g.flat([place(glitter(size * 0.5 * flash, 0.2), x, y)], 2);
  }
  const p = seg(u, 0.02, 0.36);
  if (p > 0 && p < 1) g.flat(hoop(0, 0, lerp(0.1, 0.5 * k, out3(p)), 0.02 * (1 - p) + 0.001), 2);
};

const aura: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const n = Math.max(8, count(20, g.fx.amount));
  const add: Stroke[] = [];
  /* 火舌：根部固定在身體的外框上，一伸一縮、左右擺 */
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + r.signed() * 0.25)) / n + Math.PI / 2;
    const up = Math.sin(a);
    const root: Pt = [Math.cos(a) * 0.21 * k, 0.13 - up * 0.25];
    const phase = r.next();
    const beat = 0.72 + 0.28 * wave(u * 2 + phase);
    const long = r.range(0.2, 0.3) * (1 + 0.35 * up) * (i % 2 ? 0.74 : 1.12) * beat;
    const lean = Math.cos(a) * 0.75;
    const at = Array.from({ length: 6 }, (_, j): Pt => {
      const s = j / 5;
      return [
        root[0] + lean * long * (s - 0.8 * s * s) + 0.05 * s * wave(s * 0.7 - u * 2 + phase),
        root[1] - long * s,
      ];
    });
    const w = r.range(0.055, 0.075) * bits(g);
    add.push({ at, r: at.map((_, j) => w * (1 - j / 5) ** 0.8 + 0.001) });
    /* 尖端斷掉、往上飄走的一小塊 */
    const p = frac(u * 2 + phase + 0.2);
    const tip = at[5]!;
    const size = 0.026 * bits(g) * soft(seg(p, 0, 0.2)) * (1 - p) ** 0.7;
    if (size > 0.002 && i % 2 === 0)
      add.push({
        at: [
          [tip[0], root[1] - long * 0.85 - 0.2 * p],
          [tip[0] + 0.01 * wave(p), root[1] - long * 0.85 - 0.2 * p - size * 1.8],
        ],
        r: [size, size * 0.15],
      });
  }
  /* 中間挖空，人站在裡面 */
  const cut: Stroke[] = [
    {
      at: [
        [0, 0.02],
        [0, 0.2],
      ],
      r: [0.13 * k, 0.17 * k],
    },
  ];
  g.goo({ add, cut, stick: 0.03 }, [
    { ink: 1 },
    { ink: 0, inset: 0.012 },
    { ink: 2, inset: 0.032 },
  ]);
  const m = count(9, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const p = frac(u * 2 + r.next());
    const x = r.signed() * 0.34 * k;
    const size = r.range(0.012, 0.026) * bits(g) * bump(p, 0, 0.9);
    const from = r.range(0.1, 0.3);
    if (seen(size)) g.flat([place(ngon(4), x, from - 0.6 * p, size, 0, 0.6, 1.2)], i % 2 ? 1 : 2);
  }
};

const gust: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const n = Math.min(16, Math.max(3, count(7, g.fx.amount)));
  const list: { near: boolean; draw: () => void }[] = [];
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0.5;
    const y = lerp(0.36, -0.36, s);
    const radius = lerp(0.09, 0.36, s ** 0.8) * k;
    const x = 0.03 * wave(u + s * 0.7);
    const a0 = r.range(0, TAU) + TAU * u * (i % 2 ? 2 : 1);
    const w = lerp(0.012, 0.026, s) * bits(g);
    for (const half of [0, 1]) {
      const from = a0 + half * Math.PI;
      const long = half ? 1.3 : 2.2;
      /* 前半圈與後半圈分開畫，後面的先畫 */
      list.push({
        near: Math.sin(from + long / 2) > 0,
        draw: () =>
          g.flat(
            [
              band(
                Array.from({ length: 20 }, (_, j) => {
                  const a = from + (long * j) / 19;
                  return [x + Math.cos(a) * radius, y + Math.sin(a) * radius * 0.24] as Pt;
                }),
                (v) =>
                  w * (half ? 0.6 : 1) * Math.sin(Math.PI * v) ** 0.7 * (0.35 + 0.65 * v) + 0.0006,
              ),
            ],
            half ? 1 : 0,
          ),
      });
    }
  }
  const m = count(7, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const p = frac(u + i / m);
    const a = TAU * (p * 2 + r.next());
    const radius = lerp(0.12, 0.42, p) * k;
    const size = r.range(0.05, 0.085) * bits(g) * pop(seg(p, 0, 0.14)) * shrink(p, 0.75, 0.98);
    if (!seen(size)) continue;
    list.push({
      near: Math.sin(a) > 0,
      draw: () =>
        g.flat(
          emblem('leaf').map((l) =>
            place(
              l,
              Math.cos(a) * radius,
              lerp(0.36, -0.4, p) + Math.sin(a) * radius * 0.24,
              size,
              a * 1.5,
            ),
          ),
          2,
        ),
    });
  }
  for (const v of list.sort((a, b) => Number(a.near) - Number(b.near))) v.draw();
};

const freeze: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const n = Math.min(19, Math.max(3, count(9, g.fx.amount)));
  const y = 0.36;
  const BREAK = 0.7;
  const list = Array.from({ length: n }, (_, i) => {
    const s = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
    return {
      s,
      tall: lerp(0.72, 0.26, Math.abs(s)) * r.range(0.82, 1.12),
      w: r.range(0.05, 0.085) * bits(g),
      lean: s * 0.62 + r.signed() * 0.08,
      late: 0.02 + 0.14 * Math.abs(s) + r.range(0, 0.05),
      i,
    };
  });
  /* 外側的在後面、中間的在前面 */
  for (const v of list.sort((a, b) => Math.abs(b.s) - Math.abs(a.s))) {
    const grow = pop(seg(u, v.late, v.late + 0.2));
    const p = seg(u, BREAK + 0.06 * r.next(), 0.985);
    if (grow <= 0.02 || p >= 1) continue;
    const [tall, w] = [v.tall * k * grow, v.w * Math.min(1, grow)];
    const put = (l: readonly Pt[]) => place(l, v.s * 0.2 * k, y, 1, v.lean);
    const body: Pt[] = [
      [-w * 0.7, 0],
      [-w, -tall * 0.72],
      [0, -tall],
      [w, -tall * 0.72],
      [w * 0.7, 0],
    ];
    if (p <= 0) {
      g.flat([put(body)], v.i % 2 ? 1 : 0, 'over');
      g.flat(
        [
          put([
            [w * 0.16, 0],
            [w * 0.22, -tall * 0.7],
            [0, -tall],
            [w, -tall * 0.72],
            [w * 0.7, 0],
          ]),
        ],
        v.i % 2 ? 0 : 1,
        'lit',
      );
      g.flat(
        [put(rod([-w * 0.56, -tall * 0.6], [-w * 0.5, -tall * 0.36], 0.0055 * bits(g)))],
        2,
        'lit',
      );
      continue;
    }
    /* 斷成三截飛散 */
    for (let j = 0; j < 3; j++) {
      const mid = -tall * (0.2 + 0.3 * j);
      const [cx, cy] = put([[0, mid]])[0]!;
      const a = v.lean - Math.PI / 2 + r.signed() * 0.9;
      const [dx, dy] = polar(a, r.range(0.08, 0.26) * out3(p));
      const size = w * 1.3 * r.range(0.7, 1.1) * (1 - in2(p));
      const spin = r.signed() * 3 * p;
      if (seen(size))
        g.flat(
          [
            place(
              spiky(3, 0.62, (q) => (q ? 0.9 : 1.25), j),
              cx + dx,
              cy + dy + 0.3 * in2(p),
              size,
              spin,
            ),
          ],
          (v.i + j) % 3,
        );
    }
  }
  const m = count(9, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const at = r.range(0.2, 0.55);
    const [x, dy] = [r.signed() * 0.42 * k, r.range(-0.34, 0.24)];
    const size = r.range(0.03, 0.075) * bits(g) * bump(u, at, at + 0.26);
    if (seen(size)) g.flat([place(glitter(size, 0.13), x, dy)], 2, 'over');
  }
};

const poison: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const add: Stroke[] = [];
  /* 地上一灘，邊緣慢慢動 */
  for (let i = 0; i <= 10; i++) {
    const s = i / 5 - 1;
    const h = 0.05 * Math.sqrt(Math.max(0, 1 - s * s)) + 0.02;
    add.push(
      ball(
        [s * 0.34 * k, 0.34 + 0.012 * wave(u * (i % 2 ? 1 : 2) + i * 0.3)],
        h * (1 + 0.16 * wave(u + i * 0.21)),
      ),
    );
  }
  const n = Math.max(3, count(10, g.fx.amount));
  const free: { x: number; y: number; size: number; p: number; i: number }[] = [];
  for (let i = 0; i < n; i++) {
    const p = frac(u * (i % 3 ? 1 : 2) + i / n + r.next() * 0.1);
    const size = r.range(0.022, 0.062) * bits(g) * soft(seg(p, 0, 0.22));
    const x =
      (lerp(-0.3, 0.3, (((i * 3) % n) + r.next()) / n) + 0.02 * wave(p * 1.6 + i * 0.2)) * k;
    const y = 0.32 - 0.62 * seg(p, 0.12, 1) ** 1.1;
    if (p < 0.3 && size > 0.002) add.push(ball([x, y], size));
    else if (p >= 0.3) free.push({ x, y, size, p, i });
  }
  g.goo({ add, stick: 0.05 }, [{ ink: 1 }, { ink: 0, lit: [-0.008, -0.014] }]);
  for (const v of free) {
    const q = seg(v.p, 0.84, 0.98);
    if (q >= 1) continue;
    if (v.i % 4 === 1) {
      /* 其中幾顆是骷髏 */
      const size = v.size * 3.1 * (1 - in2(q));
      if (seen(size))
        g.flat(
          emblem('skull').map((l) => place(l, v.x, v.y, size, 0.2 * wave(v.p * 2))),
          2,
        );
    } else if (q > 0)
      g.flat(hoop(v.x, v.y, v.size * (1 + 0.4 * out3(q)), v.size * 0.2 * (1 - q) + 0.0006), 1);
    else {
      g.flat([circle(v.x, v.y, v.size)], 0);
      g.flat([circle(v.x - v.size * 0.35, v.y - v.size * 0.38, v.size * 0.2)], 1, 'lit');
    }
  }
};

const strike: Motion = (g, u) => {
  const r = rnd(g.fx);
  const foot: Pt = [0, 0.32];
  const top: Pt = [r.signed() * 0.16, -0.62];
  const n = Math.min(6, count(1, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const late = i * 0.1;
    const p = seg(u, late, late + 0.46);
    if (p <= 0 || p >= 1) continue;
    /* 兩格換一條，最後變細不見 */
    const pts = jag(
      g,
      `bolt-${i}-${Math.min(2, Math.floor(p * 5))}`,
      [top[0] + (i ? r.signed() * 0.34 * g.fx.spread : 0), top[1]],
      foot,
      7,
      0.15,
    );
    const down = Math.max(2, Math.ceil(8 * out3(seg(p, 0, 0.16))));
    const w = 0.056 * bits(g) * (i ? 0.6 : 1) * shrink(p, 0.4, 1);
    const cut = pts.slice(0, down);
    if (w > 0.002) {
      g.flat([boltOf(cut, w)], i ? 1 : 0, 'over');
      g.flat([boltOf(cut, w * 0.4)], 2, 'inner');
    }
    /* 分岔 */
    if (down > 5 && p < 0.7) {
      const a = pts[3]!;
      const b: Pt = [a[0] + (r.next() < 0.5 ? -1 : 1) * 0.2 * g.fx.spread, a[1] + 0.24];
      g.flat([boltOf(jag(g, `fork-${i}-${Math.floor(p * 5)}`, a, b, 4, 0.18), w * 0.45)], 1);
    }
  }
  const p = seg(u, 0.08, 0.8);
  if (p > 0 && p < 1) {
    const size = pop(seg(p, 0, 0.18)) * shrink(p, 0.36, 1) * g.fx.spread;
    if (seen(size)) {
      const long = Array.from({ length: 11 }, () => r.range(0.17, 0.34));
      for (const [ink, big] of [
        [1, 1],
        [0, 0.62],
      ] as const)
        g.flat(
          [
            place(
              spiky(11, 0.1 * big * size, (i) => long[i]! * big * size),
              foot[0],
              foot[1],
              1,
              0,
              1,
              0.46,
            ),
          ],
          ink,
          ink ? 'base' : 'inner',
        );
    }
    const m = count(12, g.fx.amount);
    for (let i = 0; i < m; i++) {
      const a = -Math.PI * r.range(0.04, 0.96);
      const d = r.range(0.2, 0.5) * g.fx.spread;
      const [x, y] = polar(a, d * out5(p), foot[0], foot[1]);
      const s = r.range(0.018, 0.04) * bits(g) * shrink(p, 0.3, 1);
      if (seen(s))
        g.flat(
          [
            place(
              spiky(3, 0.4, () => 0.8, i),
              x,
              y + 0.24 * in2(p),
              s,
              6 * p,
            ),
          ],
          i % 3,
        );
    }
    const w = 0.022 * (1 - p);
    if (w > 0.001) g.flat(hoop(0, foot[1], lerp(0.1, 0.46, out3(p)) * g.fx.spread, w, 0.3), 2);
  }
};

/** 一節一節的鎖鏈：正面的環與側面的桿輪流 */
function chain(g: Sheet, from: Pt, to: Pt, size: number, u: number, seed: string): void {
  const r = rnd(g.fx, seed);
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const n = Math.max(4, Math.round(long / (size * 1.24)));
  const slide = out5(seg(u, 0, 0.24));
  const tight = bump(u, 0.24, 0.32) - 0.6 * bump(u, 0.32, 0.38) + 0.5 * bump(u, 0.5, 0.56);
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const p = seg(u, 0.7 + 0.08 * r.next(), 0.985);
    const [spin, kick] = [r.signed() * 3, r.signed() * 0.12];
    if (p >= 1) continue;
    const go = s - (1 - slide) * 1.15;
    if (go < -0.05) continue;
    const sag =
      0.05 * Math.sin(Math.PI * s) * (1 - slide * 0.8) - 0.012 * tight * Math.sin(Math.PI * s * 6);
    const x = lerp(from[0], to[0], go) - Math.sin(a) * sag + kick * p;
    const y = lerp(from[1], to[1], go) + Math.cos(a) * sag + 0.6 * in2(p);
    const k = size * (1 - in2(p));
    if (!seen(k)) continue;
    const turn = a + spin * p;
    if (i % 2) g.flat([place(rod([-0.62, 0], [0.62, 0], 0.17), x, y, k, turn)], 1, 'over');
    else {
      const link = circle(0, 0, 1, 1, 30).map(
        ([c, d]): Pt => [Math.sign(c) * Math.abs(c) ** 0.7 * 0.86, d * 0.52],
      );
      g.flat(
        [
          place(link, x, y, k, turn),
          place(link.map(([c, d]): Pt => [c * 0.62, d * 0.42]).reverse(), x, y, k, turn),
        ],
        0,
        'over',
      );
    }
  }
}
const bind: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(8, Math.max(1, count(3, g.fx.amount)));
  const far = 0.62 * g.fx.spread;
  for (let i = 0; i < n; i++) {
    const a = (i % 2 ? Math.PI - 0.42 : 0.42) + r.signed() * 0.2 - (i % 3 === 2 ? 0.38 : 0);
    const off = (n > 1 ? lerp(-0.2, 0.2, i / (n - 1)) : 0) * g.fx.spread;
    chain(
      g,
      polar(a + Math.PI, far, 0, off),
      polar(a, far, 0, off),
      0.074 * bits(g),
      u - 0.03 * i * (1 - u),
      `chain-${i}`,
    );
  }
  /* 勒緊那一下的火花 */
  const p = seg(u, 0.24, 0.52);
  if (p > 0 && p < 1)
    for (let i = 0; i < count(8, g.fx.amount); i++) {
      const a = r.range(0, TAU);
      const [from, to] = [lerp(0.1, 0.36, in2(p)), lerp(0.14, 0.4, out3(p))];
      g.flat([rod(polar(a, from), polar(a, to), 0.002, 0.009 * (1 - p) + 0.0005)], 2);
    }
};

export const STATUSES: Record<PopIn<'status'>, Motion> = {
  up: arrows(-1),
  down: arrows(1),
  heal,
  levelup,
  guard,
  aura,
  gust,
  freeze,
  poison,
  strike,
  bind,
};
