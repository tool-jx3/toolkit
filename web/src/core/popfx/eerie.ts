/** 怪異與轉場：眼睛、觸手、裂縫、催眠、星座、侵蝕、手印；蓋滿整個畫面的五種（純計算） */
import type { Pt } from '@/core/vector/kit';
import { back, band, circle, emblem, eyeball, glitter, type Loop, ngon, place, rod } from './flat';
import type { Stroke } from './goo';
import { outline } from './shapes';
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
import { reachOf } from './shine';
import { ball, bits, polar, shrink } from './strokes';

const seen = (v: number) => v > 0.004;
const wave = (v: number) => Math.sin(TAU * v);

const eye: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const open =
    soft(seg(u, 0.1, 0.2)) * (1 - bump(u, 0.52, 0.6) ** 0.6) * (1 - soft(seg(u, 0.84, 0.91)));
  const w = 0.36 * k * out5(seg(u, 0, 0.12)) * (1 - in2(seg(u, 0.91, 0.985)));
  if (seen(w)) {
    /* 先看一邊，眨眼之後瞪著正前方 */
    const look = lerp(r.next() < 0.5 ? -0.85 : 0.85, 0, soft(seg(u, 0.3, 0.38)));
    const small = 1 - 0.35 * bump(u, 0.6, 0.72);
    eyeball(g, 0, 0, w, open, { look: [look, 0], slit: true, iris: 0.48 * small });
  }
  /* 上下的睫毛一樣的線 */
  const n = Math.max(4, count(11, g.fx.amount));
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0.5;
    const a = -Math.PI * lerp(0.12, 0.88, s);
    const long =
      r.range(0.08, 0.17) *
      out3(seg(u, 0.14 + 0.02 * r.next(), 0.26)) *
      shrink(u, 0.78, 0.9) *
      (0.85 + 0.15 * wave(u * 4 + i * 0.3));
    if (long < 0.008) continue;
    const from: Pt = [Math.cos(a) * 0.42 * k, Math.sin(a) * 0.31 * k];
    g.flat([rod(from, polar(a, long, ...from), 0.0085 * bits(g), 0.002)], i % 2 ? 2 : 1);
  }
};

const eyes: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [W, H] = [g.wide, g.tall];
  const want = count(15 * Math.max(0.5, (W * H) / 0.44), g.fx.amount);
  /* 一直換位置試，不要疊在一起 */
  const spots: { x: number; y: number; w: number }[] = [];
  for (let i = 0; i < want * 14 && spots.length < want; i++) {
    const w = lerp(0.045, 0.14, r.next() ** 1.6) * bits(g);
    const [x, y] = [r.signed() * W * 0.94, r.signed() * H * 0.92];
    if (spots.every((s) => Math.hypot(s.x - x, (s.y - y) * 1.3) > s.w + w)) spots.push({ x, y, w });
  }
  for (const [i, s] of spots.entries()) {
    const p = frac(u + r.next());
    const stay = r.range(0.62, 0.8);
    const blink = r.range(0.3, 0.5);
    const open =
      soft(seg(p, 0.03, 0.09)) *
      (1 - soft(seg(p, stay, stay + 0.05))) *
      (1 - bump(p, blink, blink + 0.06));
    const size = s.w * out3(seg(p, 0, 0.05)) * (1 - in2(seg(p, stay + 0.05, stay + 0.12)));
    const look = Math.round(r.signed() * 1.4) * 0.8 * (p > blink + 0.03 ? -1 : 1);
    eyeball(g, s.x, s.y, size, open, {
      look: [look, 0],
      turn: r.signed() * 0.5,
      slit: i % 3 === 0,
      iris: 0.52,
    });
  }
};

const tentacle: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(14, Math.max(2, count(5, g.fx.amount)));
  const list = Array.from({ length: n }, (_, i) => ({
    i,
    tall: r.range(0.62, 0.98),
    late: r.range(0, 0.12),
    phase: r.next(),
    curl: r.range(1.6, 3) * (r.next() < 0.5 ? -1 : 1),
    w: r.range(0.05, 0.075),
  }));
  for (const v of list.sort((a, b) => b.tall - a.tall)) {
    const s = n > 1 ? (v.i / (n - 1)) * 2 - 1 : 0;
    const long =
      v.tall *
      g.fx.spread *
      out3(seg(u, v.late, v.late + 0.34)) *
      (1 - soft(seg(u, 0.7 + v.late * 0.6, 0.93 + v.late * 0.4)));
    if (long < 0.03) continue;
    const at: Pt[] = [];
    let [x, y] = [s * 0.42 * g.fx.spread, 0.54];
    const m = 26;
    for (let j = 0; j <= m; j++) {
      at.push(turned(g, x, y));
      const q = j / m;
      const a =
        -Math.PI / 2 -
        s * 0.28 * q +
        v.curl * q ** 3.2 * (0.8 + 0.2 * wave(u * 3 + v.phase)) +
        0.5 * q * wave(q * 0.9 - u * 3 + v.phase);
      x += Math.cos(a) * (long / m);
      y += Math.sin(a) * (long / m);
    }
    const w = (q: number) => v.w * bits(g) * Math.min(1, long * 3) * ((1 - q) ** 0.75 + 0.09);
    g.goo(
      { add: [{ at, r: at.map((_, j) => w(j / m)) }], stick: 0 },
      [{ ink: 1 }, { ink: 0, lit: [-0.012, 0] }],
      true,
    );
    /* 吸盤：沿著捲進去的那一側 */
    for (let j = 3; j < m - 2; j += 2) {
      const [p, q] = [at[j - 1]!, at[j + 1]!];
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + (v.curl > 0 ? 1 : -1) * (Math.PI / 2);
      const size = w(j / m) * 0.3;
      if (size > 0.0035)
        g.flat([circle(...polar(a, size * 1.5, ...at[j]!), size, size, 14)], 2, 'inner');
    }
  }
};

const rift: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const open = out5(seg(u, 0.12, 0.3)) * (1 + 0.05 * wave(u * 5)) * (1 - soft(seg(u, 0.74, 0.93)));
  const long = 0.46 * k * out3(seg(u, 0, 0.12)) * (1 - in2(seg(u, 0.88, 0.98)));
  const n = 13;
  const spine = Array.from({ length: n }, (_, i): [Pt, number, number] => {
    const s = i / (n - 1);
    return [
      [(i % 2 ? 1 : -1) * 0.008 + r.signed() * 0.032, lerp(-1, 1, s)],
      r.range(0.7, 1.25),
      r.range(0.7, 1.25),
    ];
  });
  const crack = (grow: number, stretch: number): Pt[] => {
    const side = (way: number) =>
      spine.map(([[x, y], a, b], i): Pt => {
        const fat = Math.sin((Math.PI * i) / (n - 1)) ** 0.8;
        return turned(
          g,
          x * k +
            way * fat * ((way > 0 ? a : b) * 0.13 * k * open * bits(g) + 0.006) +
            way * fat * grow,
          y * long * stretch,
        );
      });
    return [...side(1), ...back(side(-1))];
  };
  if (long > 0.01) {
    g.flat([crack(0.026, 1.07)], 1);
    g.flat([crack(0, 1)], 0, 'inner');
    /* 裡面有東西在看 */
    if (open > 0.5) {
      const [x, y] = turned(g, 0.012, 0);
      const w = 0.085 * bits(g) * Math.min(1, k);
      const lid = soft(seg(u, 0.4, 0.46)) * (1 - soft(seg(u, 0.66, 0.71)));
      if (lid > 0.02)
        g.flat(
          [
            place(glitter(w * 1.05, 0.62, 2), x, y, 1, (g.fx.angle * Math.PI) / 180, 1, 1).map(
              ([a, b]): Pt => [x + (a - x) * lid * 1.9, b],
            ),
          ],
          2,
          'inner',
        );
      if (lid > 0.6) g.flat([circle(x, y, w * 0.13, w * 0.5, 16)], 0, 'inner');
    }
  }
  /* 往外裂的細縫 */
  const p = out3(seg(u, 0.1, 0.26)) * (1 - soft(seg(u, 0.72, 0.88)));
  const m = count(8, g.fx.amount);
  for (let i = 0; i < m; i++) {
    const way = i % 2 ? 1 : -1;
    const y0 = lerp(-0.34, 0.34, (i + 0.5) / m) * k;
    const reach = r.range(0.12, 0.26) * k * p;
    const bend = r.signed() * 0.07;
    if (reach < 0.012) continue;
    const from = way * 0.09 * k * open * bits(g) * 0.8;
    const pts = [
      [from, y0],
      [from + way * reach * 0.4, y0 + bend],
      [from + way * reach * 0.65, y0 + bend * 0.2],
      [from + way * reach, y0 + bend * 1.6],
    ].map(([a, b]) => turned(g, a!, b!));
    g.flat([band(pts, (s) => 0.009 * bits(g) * (1 - s) + 0.0012)], 1);
  }
  /* 浮著的碎片 */
  for (let i = 0; i < count(10, g.fx.amount); i++) {
    const a = r.range(0, TAU);
    const d = r.range(0.2, 0.46) * k;
    const q = seg(u, 0.12, 0.3);
    const pull = 1 - soft(seg(u, 0.7, 0.93));
    const size = r.range(0.018, 0.05) * bits(g) * q * pull;
    const [x, y] = turned(g, ...polar(a, d * out3(q) * (0.3 + 0.7 * pull)));
    if (seen(size))
      g.flat(
        [
          place(
            ngon(3 + (i % 2)),
            x,
            y + 0.012 * wave(u * 2 + i * 0.3),
            size,
            a + u * 2 * r.signed(),
            1,
            0.7,
          ),
        ],
        (i % 2) + 1,
      );
  }
};

const hypno: Motion = (g, u) => {
  const r = rnd(g.fx);
  const k = g.fx.spread;
  const arms = Math.min(6, Math.max(1, count(2, g.fx.amount)));
  const size = 0.44 * k * (1 + 0.035 * wave(u * 2));
  const turn = r.range(0, TAU) - TAU * u * 2;
  g.flat([circle(0, 0, size, size, 72)], 0);
  /* 由裡往外越來越寬的旋臂 */
  const turns = 2.6 / Math.sqrt(arms);
  for (let i = 0; i < arms; i++) {
    const edge = (off: number, s: number) =>
      polar(turn + (TAU * (i + off)) / arms + TAU * turns * s, size * s ** 1.25 * 0.985);
    const m = 84;
    const a = Array.from({ length: m + 1 }, (_, j) => edge(0, j / m));
    const b = Array.from({ length: m + 1 }, (_, j) => edge(0.5, j / m));
    const rim = Array.from({ length: 9 }, (_, j) =>
      polar(turn + (TAU * (i + (0.5 * j) / 8)) / arms + TAU * turns, size * 0.985),
    );
    g.flat([[...a, ...rim, ...back(b)]], 1, 'inner');
  }
  for (const v of [frac(u * 2), frac(u * 2 + 0.5)]) {
    const w = 0.012 * bits(g) * bump(v, 0, 1);
    if (w > 0.001)
      g.flat(
        [
          circle(0, 0, size * lerp(1.02, 1.22, v), undefined, 64),
          back(circle(0, 0, size * lerp(1.02, 1.22, v) - w, undefined, 64)),
        ],
        2,
      );
  }
};

const omen: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(24, Math.max(4, count(9, g.fx.amount)));
  const k = g.fx.spread;
  /* 繞著中心排，連起來才像一個圖形 */
  const stars = Array.from({ length: n }, (_, i) => {
    const a = (TAU * (i + r.range(-0.3, 0.3))) / n - Math.PI / 2;
    return { at: polar(a, r.range(0.2, 0.43) * k), size: r.range(0.05, 0.11) * bits(g) };
  });
  const T = 0.52;
  const off = 1 - soft(seg(u, 0.8, 0.96));
  const flash = bump(u, 0.62, 0.8);
  const link = (a: Pt, b: Pt, p: number, ink: number) => {
    if (p > 0.01 && off > 0.02)
      g.flat(
        [
          rod(
            a,
            [lerp(a[0], b[0], p), lerp(a[1], b[1], p)],
            (0.0045 + 0.005 * flash) * off + 0.0004,
          ),
        ],
        ink,
      );
  };
  const skip = Math.max(2, Math.floor(n / 2) - 1);
  for (let i = 0; i < n; i++) {
    link(
      stars[i]!.at,
      stars[(i + 1) % n]!.at,
      seg(u, 0.06 + (T * i) / n, 0.06 + (T * (i + 1)) / n),
      1,
    );
    if (i % 2 === 0)
      link(stars[i]!.at, stars[(i + skip) % n]!.at, seg(u, 0.46 + 0.02 * i, 0.6 + 0.02 * i), 2);
  }
  for (const [i, s] of stars.entries()) {
    const at = 0.02 + (T * i) / n;
    const size =
      s.size * pop(seg(u, at, at + 0.1)) * (1 + 0.6 * flash + 0.12 * wave(u * 4 + i * 0.3)) * off;
    if (seen(size)) g.flat([place(glitter(size, 0.2), ...s.at)], 0, 'over');
  }
  const q = seg(u, 0.64, 0.94);
  if (q > 0 && q < 1)
    g.flat(
      [
        circle(0, 0, lerp(0.3, 0.56, out3(q)) * k, undefined, 64),
        back(circle(0, 0, lerp(0.3, 0.56, out3(q)) * k - 0.016 * (1 - q) - 0.0008, undefined, 64)),
      ],
      0,
    );
};

const creep: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [W, H] = [g.wide, g.tall];
  const deep = 0.1 * g.fx.spread;
  const add: Stroke[] = [];
  const n = Math.max(12, count(22 * (W + H), g.fx.amount ** 0.5));
  const around = 4 * (W + H);
  /* 沿著邊走一圈；inward 是往裡面的方向 */
  const spot = (d: number): { at: Pt; way: Pt } => {
    let v = d;
    if (v < 2 * W) return { at: [-W + v, -H], way: [0, 1] };
    v -= 2 * W;
    if (v < 2 * H) return { at: [W, -H + v], way: [-1, 0] };
    v -= 2 * H;
    if (v < 2 * W) return { at: [W - v, H], way: [0, -1] };
    return { at: [-W, H - (v - 2 * W)], way: [1, 0] };
  };
  for (let i = 0; i < n; i++) {
    const { at } = spot((around * (i + r.next() * 0.7)) / n);
    const size = deep * r.range(0.65, 1.35) * (1 + 0.22 * wave(u * r.int(1, 2) + r.next()));
    add.push(ball(at, size));
  }
  /* 伸出來的細鬚 */
  const m = count(9 * (W + H), g.fx.amount);
  for (let i = 0; i < m; i++) {
    const { at, way } = spot((around * (i + r.next())) / m);
    const phase = r.next();
    const long = deep * r.range(1.4, 3.6) * (0.72 + 0.28 * wave(u + phase));
    const w = r.range(0.012, 0.03) * bits(g);
    const pts = Array.from({ length: 9 }, (_, j): Pt => {
      const s = j / 8;
      const sway = 0.05 * s * wave(s * 0.8 - u + phase);
      return [at[0] + way[0] * long * s + way[1] * sway, at[1] + way[1] * long * s + way[0] * sway];
    });
    add.push({ at: pts, r: pts.map((_, j) => w * (1.6 - 1.45 * (j / 8) ** 0.7)) });
  }
  g.goo({ add, stick: 0.055 }, [{ ink: 1 }, { ink: 0, inset: 0.009 }], false, 1.4);
  for (let i = 0; i < count(12, g.fx.amount); i++) {
    const p = frac(u + r.next());
    const { at, way } = spot(around * r.next());
    const size = r.range(0.008, 0.022) * bits(g) * bump(p, 0, 0.95);
    const d = deep + 0.26 * p * g.fx.spread;
    if (seen(size))
      g.flat(
        [circle(at[0] + way[0] * d + 0.02 * wave(p + i), at[1] + way[1] * d, size, size, 14)],
        i % 3 ? 0 : 2,
      );
  }
};

const hands: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [W, H] = [g.wide, g.tall];
  const n = Math.min(30, count(9 * Math.max(0.6, W * H * 2.2), g.fx.amount));
  const spots: Pt[] = [];
  for (let i = 0; i < n; i++) {
    /* 十個位置裡挑離別人最遠的 */
    let [best, far] = [[0, 0] as Pt, -1];
    for (let j = 0; j < 10; j++) {
      const p: Pt = [r.signed() * W * 0.86, r.signed() * H * 0.8];
      const d = Math.min(9, ...spots.map((s) => Math.hypot(s[0] - p[0], s[1] - p[1])));
      if (d > far) [best, far] = [p, d];
    }
    spots.push(best);
  }
  for (const [i, [x, y]] of spots.entries()) {
    const at = 0.02 + (0.52 * i) / n;
    const size = r.range(0.2, 0.29) * bits(g);
    const turn = r.signed() * 0.7;
    const flip = i % 2 ? -1 : 1;
    const hit = seg(u, at, at + 0.05);
    const end = r.range(0.82, 0.9);
    const p = seg(u, end, end + 0.085);
    const spread = r.range(0.85, 1.15);
    const drip = r.range(0.1, 0.5) * seg(u, at + 0.1, at + 0.5);
    if (hit <= 0 || p >= 1) continue;
    const k = size * lerp(1.25, 1, out3(hit)) * (1 - in2(p));
    if (k < 0.02) continue;
    const put = (l: Loop) => place(l, x, y, k, turn, flip);
    const wet = 1 - in2(p) * 0.4;
    const add: Stroke[] = [
      {
        at: put([
          [-0.12, 0.2],
          [0.12, 0.16],
        ]),
        r: [0.17 * k * wet, 0.18 * k * wet],
      },
      ball(put([[0.02, 0.34]])[0]!, 0.15 * k * wet),
    ];
    for (const [j, [bx, by, a, long, w]] of (
      [
        [-0.2, 0.02, -0.34, 0.34, 0.058],
        [-0.07, -0.04, -0.1, 0.44, 0.064],
        [0.07, -0.04, 0.1, 0.42, 0.064],
        [0.2, 0.03, 0.32, 0.33, 0.055],
        [0.24, 0.24, 1.02, 0.3, 0.066],
      ] as const
    ).entries()) {
      const b = -Math.PI / 2 + a * spread;
      const tip = polar(b, long, bx, by);
      const mid = polar(b, long * 0.5, bx, by);
      add.push({ at: put([[bx, by], mid]), r: [w * 0.92 * k, w * 0.8 * k] });
      /* 指尖離開掌面，中間留一小段沒印到 */
      add.push({ at: put([polar(b, long * 0.68, bx, by), tip]), r: [w * 0.86 * k, w * k] });
      if (j === i % 5 && drip > 0.02) {
        const [dx, dy] = put([[bx, by + 0.3]])[0]!;
        add.push({
          at: [
            [dx, dy],
            [dx, dy + drip * 0.4],
          ],
          r: [0.022 * bits(g), 0.013 * bits(g)],
        });
      }
    }
    g.goo({ add, stick: 0.012 }, [{ ink: i % 2 }], true);
  }
};

/* ---------- 轉場：中間那一刻整個畫面都蓋住 ---------- */

const ORDER = [1, 2, 0] as const;
const full = (g: Sheet, ink: number, part: 'base' | 'over', hole: readonly Loop[] = []) => {
  const [cx, cy] = [(g.fx.x * g.fx.width) / g.s, (g.fx.y * g.fx.height) / g.s];
  const [x0, y0] = [-cx - 0.02, -cy - 0.02];
  const [x1, y1] = [x0 + g.fx.width / g.s + 0.04, y0 + g.fx.height / g.s + 0.04];
  g.flat(
    [
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      ...hole,
    ],
    ink,
    part,
    'holes',
  );
};

const bands: Motion = (g, u) => {
  const r = rnd(g.fx);
  const far = Math.hypot(g.wide, g.tall) + 0.05;
  const n = Math.min(24, Math.max(2, count(7, g.fx.amount)));
  const late = Array.from({ length: n }, () => r.range(0, 0.05));
  const a = -0.32;
  const put = (x: number, y: number): Pt =>
    turned(g, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a));
  const lean = 0.16;
  for (const [i, ink] of ORDER.entries())
    for (let j = 0; j < n; j++) {
      const [y0, y1] = [lerp(-far, far, j / n) - 0.003, lerp(-far, far, (j + 1) / n) + 0.003];
      const at = i * 0.05 + late[j]!;
      const head = lerp(-far - lean, far + lean, soft(seg(u, at, at + 0.3)));
      const tail = lerp(
        -far - lean,
        far + lean,
        soft(seg(u, 0.54 + (2 - i) * 0.05 + late[j]!, 0.83 + (2 - i) * 0.05 + late[j]!)),
      );
      if (head - tail < 0.004) continue;
      g.flat(
        [[put(tail, y0), put(head, y0), put(head - lean, y1), put(tail - lean, y1)]],
        ink,
        i ? 'over' : 'base',
      );
    }
};

/** 一格一格的：從一邊開始長大蓋滿，再從同一邊縮小 */
const grid =
  (
    cell: number,
    form: (p: number, x: number, y: number) => Pt[],
    most: number,
    half: boolean,
  ): Motion =>
  (g, u) => {
    const r = rnd(g.fx);
    const [W, H] = [g.wide, g.tall];
    const c =
      (cell * Math.min(1.8, Math.max(0.6, g.fx.size))) /
      Math.min(1.5, Math.max(0.55, g.fx.amount ** 0.5));
    const row = half ? c / 2 : (c * Math.sqrt(3)) / 2;
    const [ox, oy] = [r.next() * c, r.next() * row];
    const a = -0.5 + (g.fx.angle * Math.PI) / 180;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const far = Math.abs(dx) * W + Math.abs(dy) * H + c;
    for (const [i, ink] of [1, 0].entries()) {
      const loops: Pt[][] = [];
      for (let j = -1; j * row - H + oy < H + c + row; j++)
        for (let k = -1; k * c - W < W + c * 2; k++) {
          const [x, y] = [-W - c + ox + (k + (j % 2 ? 0.5 : 0)) * c, -H - row + oy + j * row];
          if (Math.abs(x) > W + c * 0.7 || Math.abs(y) > H + c * 0.7) continue;
          const q = ((x * dx + y * dy) / far + 1) / 2;
          const on = soft(seg(u, 0.24 * q + i * 0.06, 0.24 * q + i * 0.06 + 0.15));
          const off = soft(
            seg(u, 0.54 + 0.24 * q + (1 - i) * 0.05, 0.54 + 0.24 * q + (1 - i) * 0.05 + 0.14),
          );
          const p = on * (1 - off);
          if (p > 0.02) loops.push(form(p * c * most, x, y));
        }
      if (loops.length) g.flat(loops, ink, i ? 'over' : 'base');
    }
  };

const rounds: Motion = (g, u) => {
  const r = rnd(g.fx);
  const far = reachOf(g) * 1.12;
  const n = Math.min(6, Math.max(2, count(3, g.fx.amount)));
  const [a, b] = [r.next(), r.next()];
  /* 手畫的圓：有一點不圓 */
  const blob = (d: number) =>
    Array.from({ length: 96 }, (_, i) =>
      polar(
        (TAU * i) / 96,
        d * (1 + 0.022 * wave((i * 3) / 96 + a) + 0.016 * wave((i * 5) / 96 + b)),
      ),
    );
  for (let i = 0; i < n; i++) {
    const top = i === n - 1;
    const on = seg(u, (0.16 * i) / (n - 1), 0.3 + (0.16 * i) / (n - 1));
    const off = seg(
      u,
      0.54 + (0.14 * (n - 1 - i)) / (n - 1),
      0.84 + (0.14 * (n - 1 - i)) / (n - 1),
    );
    const [out, hole] = [far * lerp(on, soft(on), 0.7), far * lerp(off, soft(off), 0.7)];
    if (out < 0.004 || hole >= far * 0.999) continue;
    const loops = [blob(out)];
    if (hole > 0.004) loops.push(back(blob(hole)));
    g.flat(loops, top ? 0 : ORDER[i % 3]!, i ? 'over' : 'base');
  }
};

const stamp: Motion = (g, u) => {
  const r = rnd(g.fx);
  const far = reachOf(g);
  const tilt = r.signed() * 0.22;
  /* 圖案最靠近中心的邊離中心多遠：放大到這麼多倍一定蓋得住；選字就用圓形 */
  const near = Math.max(
    0.1,
    Math.min(...outline(g.fx.shape, 40).map(([x, y]) => Math.hypot(x, y) / 100)),
  );
  const most = (far / near) * 1.05;
  const form = (k: number, turn: number): Pt[][] =>
    (g.fx.shape ? emblem(g.fx.shape) : [circle(0, 0, 0.44, 0.44, 64)]).map((l) =>
      place(l, 0, 0, k, turn),
    );
  /* 先彈出來停一下，再衝到整個畫面 */
  const grow = (v: number) => 0.34 * pop(seg(v, 0, 0.3)) + most * seg(v, 0.42, 1) ** 2.6;
  for (const [i, ink] of ORDER.entries()) {
    const p = seg(u, i * 0.045, 0.36 + i * 0.045);
    const q = seg(u, 0.55 + (2 - i) * 0.04, 0.89 + (2 - i) * 0.04);
    if (p <= 0 || q >= 1) continue;
    const part = i ? 'over' : 'base';
    if (p < 1) g.flat(form(grow(p), tilt * (1 - p)), ink, part);
    else if (q <= 0) full(g, ink, part);
    else
      full(
        g,
        ink,
        part,
        form(0.34 * soft(seg(q, 0, 0.3)) + most * seg(q, 0.3, 1) ** 2.2, tilt * q),
      );
  }
  if (!g.fx.shape)
    g.shape(0, 0, 0.32 * bits(g) * pop(seg(u, 0.38, 0.46)) * shrink(u, 0.52, 0.58), {
      tone: 0.999,
    });
};

export const EERIES: Record<PopIn<'eerie' | 'cover'>, Motion> = {
  eye,
  eyes,
  tentacle,
  rift,
  hypno,
  omen,
  creep,
  hands,
  bands,
  halftone: grid(0.09, (p, x, y) => circle(x, y, p, p, 14), 0.61, false),
  tiles: grid(0.24, (p, x, y) => place(ngon(4), x, y, p), 0.515, true),
  rounds,
  stamp,
};
