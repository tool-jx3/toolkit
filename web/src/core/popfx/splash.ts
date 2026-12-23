/**
 * 普普、軟煙、液體：會黏在一起的平塗色塊（純計算）。
 * 共同的節奏：一下子脹開、停一拍、從裡面往外蝕空、剩下的碎塊縮成點不見。
 * 顏色照順序用：0 主色、1 第二層或陰影、2 點綴。
 */
import type { Pt } from '@/core/vector/kit';
import type { GooShape, Stroke } from './goo';
import {
  bump,
  clamp,
  count,
  frac,
  type GooInk,
  in2,
  lerp,
  type Motion,
  out3,
  out5,
  type POP_GROUPS,
  type PopKind,
  pop,
  rnd,
  type Sheet,
  seg,
  soft,
  TAU,
  turned,
} from './sheet';

type Splash = Exclude<PopKind, (typeof POP_GROUPS)[0]['kinds'][number]>;
const polar = (a: number, d: number, x = 0, y = 0): Pt => [
  x + Math.cos(a) * d,
  y + Math.sin(a) * d,
];
const ball = (at: Pt, r: number): Stroke => ({ at: [at], r: [r] });
const line = (a: Pt, b: Pt, ra: number, rb = ra): Stroke => ({ at: [a, b], r: [ra, rb] });
/** 弧線；兩頭的粗細是 ends 倍 */
const arc = (
  r: number,
  a0: number,
  a1: number,
  width: number,
  ends = 0.4,
  x = 0,
  y = 0,
): Stroke => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.16));
  const at: Pt[] = [];
  const w: number[] = [];
  for (let i = 0; i <= n; i++) {
    at.push(polar(lerp(a0, a1, i / n), r, x, y));
    w.push(width * lerp(ends, 1, Math.sin((Math.PI * i) / n) ** 0.6));
  }
  return { at, r: w };
};
const shrink = (u: number, a: number, b: number) => 1 - in2(seg(u, a, b));
/** 小點的大小跟著「小圖案的大小」 */
const bits = (g: Sheet) => g.fx.size;

/** 往外飛的水珠：先拉長，再縮成點不見 */
function drops(
  g: Sheet,
  u: number,
  tag: string,
  o: {
    n: number;
    near: number;
    far: number;
    big: number;
    x?: number;
    y?: number;
    fall?: number;
    /** 從離中心多遠的地方冒出來（預設是 near 的一半） */
    from?: number;
    /** 只往這個角度的左右 wide 弧度飛 */
    aim?: number;
    wide?: number;
  },
): Stroke[] {
  if (u <= 0 || u >= 1) return [];
  const r = rnd(g.fx, tag);
  const n = count(o.n, g.fx.amount);
  const start = (o.from ?? o.near * 0.5) * g.fx.spread;
  const list: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const part = (i + r.range(0.15, 0.85)) / n;
    const a = o.aim === undefined ? TAU * part : o.aim + (part * 2 - 1) * (o.wide ?? 0.5);
    const far = lerp(o.near, o.far, r.next()) * g.fx.spread;
    const size = o.big * lerp(0.25, 1, r.next() ** 1.8) * bits(g);
    const late = r.range(0, 0.12);
    const end = r.range(0.62, 1);
    const p = seg(u, late, end);
    if (p <= 0 || p >= 1) continue;
    const at = (v: number): Pt => {
      const [x, y] = polar(a, lerp(start, far, out5(clamp(v))), o.x, o.y);
      return [x, y + (o.fall ?? 0.03) * in2(clamp(v))];
    };
    const w = size * shrink(p, 0.3, 1) * pop(seg(p, 0, 0.12));
    const [tail, head] = [at(p - 0.06), at(p)];
    const stretch = Math.min(
      1,
      (4 * w) / Math.max(1e-6, Math.hypot(head[0] - tail[0], head[1] - tail[1])),
    );
    list.push(
      line([lerp(head[0], tail[0], stretch), lerp(head[1], tail[1], stretch)], head, w * 0.6, w),
    );
  }
  return list;
}

interface Bang {
  tag: string;
  x?: number;
  y?: number;
  /** 脹到最大的半徑 */
  r: number;
  lobes: number;
  spikes?: number;
  drops?: number;
  /** 剩下的碎塊往外推多遠（倍率） */
  push?: number;
  stick?: number;
  /** 碎塊往上飄 */
  lift?: number;
  /** 上下壓扁 */
  flat?: number;
}
/** 一朵雲爆開：脹大、冒刺、從中間蝕空，剩一圈月牙，縮成點 */
function bang(g: Sheet, u: number, o: Bang): GooShape | null {
  if (u <= 0 || u >= 1) return null;
  const r = rnd(g.fx, o.tag);
  const [x, y] = [o.x ?? 0, o.y ?? 0];
  const flat = o.flat ?? 1;
  const grow = out5(seg(u, 0, 0.3));
  const open = seg(u, 0.24, 0.86);
  const away = 1 + (o.push ?? 0.3) * out3(seg(u, 0.2, 1));
  const add: Stroke[] = [];
  const cut: Stroke[] = [];
  const size = o.r * grow;
  const middle = 0.72 * size * (1 - seg(u, 0.4, 0.5));
  if (middle > 0) add.push(ball([x, y], middle));
  const turn = r.range(0, TAU);
  for (let i = 0; i < o.lobes; i++) {
    const a = turn + (TAU * (i + r.range(-0.22, 0.22))) / o.lobes;
    const big = r.range(0.3, 0.6);
    const d = (1 - big * 0.82) * size * away;
    const end = r.range(0.78, 1);
    const w = big * size * shrink(u, 0.4, end);
    const [px, py] = polar(a, d, 0, 0);
    const at: Pt = [x + px, y + py * flat - (o.lift ?? 0) * in2(seg(u, 0.3, 1))];
    add.push(ball(at, w));
    /* 每一瓣從靠中心的那一側蝕掉，剩下外面的月牙 */
    const lean = r.signed() * 0.5;
    const bite = big * size * 1.02 * out3(open);
    const gap = lerp(1, 0.55, open) * big * size;
    cut.push(
      ball([at[0] - Math.cos(a + lean) * gap, at[1] - Math.sin(a + lean) * gap * flat], bite),
    );
  }
  const hole = 0.78 * size * away * out3(open);
  cut.push({ at: [[x, y]], r: [hole] });
  for (let i = 0; i < (o.spikes ?? 0); i++) {
    const a = turn + (TAU * (i + r.range(-0.3, 0.3))) / o.spikes!;
    const long = o.r * r.range(1.15, 1.5) * pop(seg(u, 0.03, 0.2)) * shrink(u, 0.22, 0.42);
    if (u < 0.42 && long > 0)
      add.push(line([x, y], polar(a, long, x, y), 0.17 * size, 0.004 * grow));
  }
  const n = o.drops ?? 0;
  if (n > 0)
    add.push(
      ...drops(g, seg(u, 0.1, 1), `${o.tag}-drops`, {
        n,
        near: o.r * 1.05,
        far: o.r * 1.75,
        big: o.r * 0.13,
        x,
        y,
      }),
    );
  return { add, cut, stick: o.stick ?? 0.035 };
}
const put = (
  g: Sheet,
  shape: GooShape | null,
  inks: readonly GooInk[],
  over = false,
  rough = 1,
) => {
  if (shape) g.goo(shape, inks, over, rough);
};
/** 小叉叉：飛出去、轉一點、縮小 */
function crosses(g: Sheet, u: number, tag: string, n: number, far: number, big: number): Stroke[] {
  if (u <= 0 || u >= 1) return [];
  const r = rnd(g.fx, tag);
  const list: Stroke[] = [];
  const total = count(n, g.fx.amount);
  for (let i = 0; i < total; i++) {
    const a = (TAU * (i + r.range(0.1, 0.9))) / total;
    const reach = far * r.range(0.55, 1) * g.fx.spread;
    const size = big * r.range(0.6, 1) * bits(g);
    const tilt = r.range(0, TAU) + r.signed() * u;
    const p = seg(u, r.range(0, 0.14), r.range(0.7, 1));
    if (p <= 0 || p >= 1) continue;
    const [x, y] = polar(a, reach * out5(p));
    const long = size * pop(seg(p, 0, 0.2)) * shrink(p, 0.4, 1);
    for (const t of [tilt, tilt + Math.PI / 2])
      list.push(line(polar(t, -long, x, y), polar(t, long, x, y), long * 0.24));
  }
  return list;
}

const blast: Motion = (g, u) => {
  const k = g.fx.spread;
  put(
    g,
    bang(g, seg(u, 0, 0.9), {
      tag: 'back',
      r: 0.33 * k,
      lobes: 8,
      spikes: 4,
      drops: 20,
      push: 0.4,
    }),
    [{ ink: 0 }],
  );
  put(
    g,
    bang(g, seg(u, 0.1, 0.86), {
      tag: 'front',
      r: 0.19 * k,
      lobes: 6,
      spikes: 2,
      drops: 7,
      push: 0.5,
    }),
    [{ ink: 1 }],
    true,
  );
  const p = seg(u, 0.12, 0.6);
  const accent = crosses(g, seg(u, 0.05, 0.92), 'x', 6, 0.5, 0.034);
  if (p > 0 && p < 1) {
    const r = rnd(g.fx, 'arc');
    for (let i = 0; i < 3; i++) {
      const a = (TAU * (i + r.range(0, 0.5))) / 3 + 0.7 * out3(p);
      const long = r.range(0.7, 1.3) * Math.sin(Math.PI * p ** 0.6);
      accent.push(
        arc(lerp(0.2, 0.33, out3(p)) * k * r.range(0.95, 1.08), a, a + long, 0.009 * (1 - p), 0.2),
      );
    }
  }
  if (accent.length) g.goo({ add: accent, stick: 0 }, [{ ink: 2 }], true);
};

const cross: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(3, count(4, g.fx.amount));
  const turn = r.range(0.2, 1.2) + 0.35 * out3(u);
  const k = g.fx.spread;
  const out = out5(seg(u, 0.1, 0.42));
  const off = seg(u, 0.36, 0.86);
  const base = 0.062 * pop(seg(u, 0, 0.14));
  const outer: Stroke[] = [];
  const inner: Stroke[] = [];
  const side = seg(u, 0.12, 0.8);
  const marks: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const a = turn + (TAU * i) / n;
    const long = r.range(0.3, 0.42) * k;
    const end = r.range(0.72, 0.98);
    const tip = 0.02 + long * (out + 0.12 * out3(off));
    const root = tip * lerp(0, 0.94, soft(off));
    const w = base * lerp(1, 0.62, out) * shrink(u, 0.4, end);
    if (u < end) {
      outer.push(line(polar(a, root), polar(a, tip), w * lerp(1, 1.15, off), w));
      const mid = tip * lerp(0.66, 0.3, seg(u, 0.3, 0.5));
      if (mid > root) inner.push(line(polar(a, root), polar(a, mid), w * 1.02));
    }
    /* 夾在中間的小水珠 */
    if (side > 0 && side < 1) {
      const b = a + Math.PI / n;
      const d = long * lerp(0.2, 0.62, out5(side));
      const s = 0.02 * bits(g) * shrink(side, 0.2, r.range(0.6, 1));
      marks.push(line(polar(b, d - 0.03 * (1 - side)), polar(b, d), s * 0.7, s));
    }
  }
  const dot = 0.036 * pop(seg(u, 0.36, 0.5)) * shrink(u, 0.6, 0.95);
  if (outer.length) g.goo({ add: outer, stick: 0.02 }, [{ ink: 1 }]);
  if (inner.length) g.goo({ add: inner, stick: 0.02 }, [{ ink: 0 }], true);
  if (marks.length) g.goo({ add: marks, stick: 0 }, [{ ink: 0 }]);
  if (dot > 0.001) g.goo({ add: [ball([0, 0], dot)], stick: 0 }, [{ ink: 2 }], true);
};

const ripple: Motion = (g, u) => {
  for (const [i, o] of [
    { from: 0, to: 0.78, r: 0.4, w: 0.055 },
    { from: 0.16, to: 0.94, r: 0.25, w: 0.034 },
  ].entries()) {
    const p = seg(u, o.from, o.to);
    if (p <= 0 || p >= 1) continue;
    const r = rnd(g.fx, `ring-${i}`);
    const radius = o.r * g.fx.spread * out5(seg(p, 0, 0.7)) * (1 + 0.1 * p);
    const w = o.w * pop(seg(p, 0, 0.16)) * shrink(p, 0.3, 1);
    const cut: Stroke[] = [];
    const gaps = count(9, g.fx.amount);
    for (let j = 0; j < gaps; j++) {
      const a = (TAU * (j + r.range(-0.3, 0.3))) / gaps;
      const open = seg(p, r.range(0.26, 0.46), 1);
      if (open > 0)
        cut.push(
          ball(polar(a, radius), lerp(w * 0.9, (Math.PI / gaps) * radius * 0.95, soft(open))),
        );
    }
    const turns = Array.from({ length: 49 }, (_, j) => polar((TAU * j) / 48, radius));
    g.goo(
      { add: [{ at: turns, r: turns.map(() => w) }], cut, stick: 0.016 },
      [{ ink: i }, { ink: i + 1, inset: 0.013 }, { ink: i + 2, inset: 0.028 }],
      i > 0,
    );
  }
  const dots = drops(g, seg(u, 0.08, 0.98), 'dots', {
    n: 14,
    near: 0.3,
    far: 0.58,
    big: 0.026,
    from: 0.24,
  });
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 2 }], true);
};

const spin: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(6, count(2, g.fx.amount));
  const a0 = r.range(0, TAU);
  const go = (v: number) => a0 + TAU * 1.35 * soft(clamp(v));
  const dots: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const radius = lerp(0.42, 0.26, n > 1 ? i / (n - 1) : 0) * g.fx.spread;
    const late = Math.min(0.09, 0.12 / Math.max(1, n - 1)) * i;
    const [tail, head] = [go((u - late - 0.24) / 0.62), go((u - late) / 0.62)];
    if (head - tail > 0.02)
      g.goo(
        {
          add: [
            arc(
              radius,
              tail,
              head,
              0.036 * lerp(1, 0.75, i / n) * Math.min(1, (head - tail) * 1.4),
              0.62,
            ),
          ],
          stick: 0,
        },
        [{ ink: i % 2 ? 2 : 1 }, { ink: 0, inset: 0.012 }],
      );
    for (let j = 0; j < 6; j++) {
      const s = (j + r.next()) / 6;
      const born = late + 0.62 * lerp(0.2, 0.85, s);
      const p = seg(u, born, born + 0.24);
      const d = radius + r.signed() * 0.07;
      const size = r.range(0.006, 0.017) * bits(g);
      if (p > 0 && p < 1)
        dots.push(
          ball(polar(go(lerp(0.2, 0.85, s)) + 0.3 * p, d * (1 + 0.1 * p)), size * (1 - in2(p))),
        );
    }
  }
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 1 }], true);
};

const beads: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = count(15, g.fx.amount);
  const add: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const a = (TAU * (i + r.range(0.1, 0.9))) / n;
    const far = r.range(0.14, 0.46) * g.fx.spread;
    const size = r.range(0.018, 0.075) * bits(g);
    const end = r.range(0.7, 0.98);
    const p = seg(u, 0, end);
    if (p <= 0 || p >= 1) continue;
    const at = (v: number) => polar(a, far * out5(clamp(v)));
    const w = size * pop(seg(p, 0, 0.18)) * shrink(p, 0.45, 1);
    add.push(line(at(p - 0.08), at(p), w * 0.85, w));
  }
  /* 顏色分兩半，分界慢慢轉 */
  const t = 0.9 + 1.6 * u;
  if (add.length)
    g.goo({ add, stick: 0.05 * (1 - seg(u, 0.3, 0.7)) + 0.004 }, [
      { ink: 1 },
      { ink: 0, lit: [Math.cos(t) * -0.03, Math.sin(t) * -0.03] },
    ]);
  const dots = drops(g, seg(u, 0.1, 0.96), 'dots', { n: 10, near: 0.3, far: 0.6, big: 0.022 });
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 2 }], true);
};

const chain: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(14, count(6, g.fx.amount));
  /* 越少顆，每一顆演越久 */
  const last = lerp(0.9, 0.46, clamp((n - 1) / 4));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r.range(0, 0.8);
    const d = i ? lerp(0.2, 0.42, r.next()) * g.fx.spread : 0;
    const size = (i ? r.range(0.1, 0.17) : 0.19) * lerp(1, bits(g), 0.5);
    const at = n > 1 ? ((0.98 - last) * i) / (n - 1) : 0;
    const [x, y] = polar(a, d);
    put(
      g,
      bang(g, seg(u, at, at + last), {
        tag: `bang-${i}`,
        x: x * 1.25,
        y: y * 0.85,
        r: size,
        lobes: 6,
        spikes: 3,
        drops: 7,
        push: 0.45,
        stick: 0.02,
      }),
      [{ ink: i % 3 }],
      i > 0,
    );
  }
};

const stripe: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(16, count(5, g.fx.amount));
  const dots: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const y = (n > 1 ? lerp(-0.3, 0.3, i / (n - 1)) : 0) * g.fx.spread + r.signed() * 0.02;
    const at = 0.3 * (((i * 3 + 1) % n) / n);
    const w = r.range(0.024, 0.046) * bits(g);
    const [from, to] = [-0.72 * g.fx.spread + r.signed() * 0.08, r.range(0.45, 0.72) * g.fx.spread];
    const head = lerp(from, to, out3(seg(u, at, at + 0.4)));
    const tail = lerp(from, to, soft(seg(u, at + 0.1, at + 0.56)));
    const p = seg(u, at, at + 0.58);
    if (p <= 0 || p >= 1) continue;
    const width = w * pop(seg(p, 0, 0.14)) * shrink(p, 0.6, 1);
    g.goo({ add: [line(turned(g, tail, y), turned(g, head, y), width * 0.8, width)], stick: 0 }, [
      { ink: i % 2 ? 2 : 0 },
      { ink: 1, inset: 0.011 },
    ]);
    /* 停下來的時候往前噴幾滴 */
    const [x, py] = turned(g, to, y);
    dots.push(
      ...drops(g, seg(u, at + 0.26, at + 0.66), `end-${i}`, {
        n: 4,
        near: 0.04,
        far: 0.14,
        big: 0.016,
        x,
        y: py,
        aim: (g.fx.angle * Math.PI) / 180,
        wide: 0.7,
      }),
    );
  }
  if (dots.length) g.goo({ add: dots, stick: 0.01 }, [{ ink: 1 }]);
};

/** 從中間往外蓋滿、再從中間打開 */
const flood: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [wide, tall] = [g.fx.width / g.s / 2, g.fx.height / g.s / 2];
  const step =
    Math.max(0.42, Math.sqrt((4 * wide * tall) / 36)) /
    Math.min(1.6, Math.max(0.7, g.fx.amount ** 0.5));
  const [nx, ny] = [Math.ceil((2 * wide) / step) + 1, Math.ceil((2 * tall) / step) + 1];
  const far = Math.hypot(wide, tall);
  const layers: [Stroke[], Stroke[]] = [[], []];
  const cut: Stroke[] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = lerp(-wide, wide, nx > 1 ? i / (nx - 1) : 0.5) + r.signed() * step * 0.22;
      const y = lerp(-tall, tall, ny > 1 ? j / (ny - 1) : 0.5) + r.signed() * step * 0.22;
      const near = Math.hypot(x, y) / far;
      const late = 0.16 * near + r.range(0, 0.05);
      const size = step * r.range(1, 1.15);
      layers[0].push(ball([x, y], size * out3(seg(u, late, late + 0.2))));
      layers[1].push(ball([x, y], size * out3(seg(u, late + 0.09, late + 0.29))));
      const open = seg(u, 0.52 + 0.24 * near + r.range(0, 0.06), 0.97);
      cut.push(ball([x, y], size * 1.35 * out3(open)));
    }
  if (u >= 0.985) return;
  g.goo({ add: layers[0], cut, stick: 0.05 }, [{ ink: 1 }], false, 1.7);
  /* 上面那一層先打開，露出底下的一圈 */
  const more = cut.map((c) => ({ at: c.at, r: c.r.map((v) => (v > 0 ? v + 0.035 : 0)) }));
  g.goo({ add: layers[1], cut: more, stick: 0.05 }, [{ ink: 0 }], true, 1.7);
  const dots = [
    ...drops(g, seg(u, 0.02, 0.4), 'in', { n: 18, near: 0.3, far: 0.9, big: 0.05 }),
    ...drops(g, seg(u, 0.56, 0.97), 'out', { n: 22, near: 0.3, far: 1, big: 0.04 }),
  ];
  if (dots.length) g.goo({ add: dots, stick: 0.01 }, [{ ink: 2 }], true);
};

/** 煙的上色：下面是陰影，上面是亮面 */
const smoky = (r: number): GooInk[] => [{ ink: 1 }, { ink: 0, lit: [-0.05 * r, -0.17 * r] }];

const cloud: Motion = (g, u) => {
  const k = g.fx.spread;
  const n = Math.min(12, count(4, g.fx.amount));
  const r = rnd(g.fx);
  for (let i = 0; i < n; i++) {
    const a = -0.6 + (TAU * (i + r.range(0, 0.5))) / n;
    const late = 0.04 * i * (4 / n);
    const [x, y] = polar(a, 0.15 * k * out5(seg(u, 0, 0.4)));
    const size = 0.23 * k * r.range(0.8, 1.1);
    put(
      g,
      bang(g, seg(u, late, 0.84 + late), {
        tag: `puff-${i}`,
        x: x * 1.15,
        y: y * 0.85,
        r: size,
        lobes: 7,
        drops: 5,
        push: 0.25,
        lift: 0.06,
        stick: 0.03,
      }),
      smoky(0.3),
      i > 0,
      n > 5 ? 1.5 : 1,
    );
  }
};

/** 一團一團的煙：各自脹大、蝕空；p 是每一團自己的時間 */
function puffs(list: readonly { x: number; y: number; r: number; p: number; lean: number }[]) {
  const add: Stroke[] = [];
  const cut: Stroke[] = [];
  for (const { x, y, r, p, lean } of list) {
    if (p <= 0 || p >= 1) continue;
    const w = r * pop(seg(p, 0, 0.24)) * shrink(p, 0.55, 1);
    if (w <= 0) continue;
    add.push(ball([x, y], w), ball(polar(lean, r * 0.7, x, y), w * 0.62));
    const open = seg(p, 0.34, 0.94);
    if (open > 0)
      cut.push(
        ball([x - Math.cos(lean) * r * 0.5, y + r * lerp(0.9, 0.3, open)], r * 1.05 * out3(open)),
      );
  }
  return { add, cut, stick: 0.03 };
}

const dust: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = count(9, g.fx.amount);
  for (const layer of [0, 1]) {
    const list = [];
    for (const side of [-1, 1])
      for (let i = 0; i < n; i++) {
        const s = (i + r.next()) / n;
        const late = 0.2 * s + 0.08 * layer;
        const p = seg(u, late, late + r.range(0.5, 0.7));
        const far = lerp(0.06, 0.6, s) * g.fx.spread;
        const size = lerp(0.1, 0.035, s) * r.range(0.8, 1.25) * bits(g) * (layer ? 0.7 : 1);
        list.push({
          x: side * far * out3(p) * (1 + 0.1 * p),
          y: 0.2 - size * 0.8 - r.range(0, layer ? 0.02 : 0.09) * out3(p) - 0.06 * in2(p),
          r: size,
          p,
          lean: -Math.PI / 2 + side * r.range(0.2, 1),
        });
      }
    g.goo(puffs(list), smoky(0.2), layer > 0);
  }
  const dots = [-1, 1].flatMap((side) =>
    drops(g, seg(u, 0, 0.7), `chip-${side}`, {
      n: 6,
      near: 0.25,
      far: 0.55,
      big: 0.016,
      y: 0.18,
      fall: 0.16,
      aim: side < 0 ? Math.PI + 0.5 : -0.5,
      wide: 0.4,
    }),
  );
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 2 }], true);
};

const dash: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = count(16, g.fx.amount);
  const list = [];
  for (let i = 0; i < n; i++) {
    const s = (i + r.next() * 0.6) / n;
    const late = 0.42 * s;
    const p = seg(u, late, late + r.range(0.42, 0.56));
    const size = lerp(0.04, 0.115, s) * r.range(0.75, 1.15) * bits(g);
    const [x, y] = turned(
      g,
      lerp(-0.6, 0.5, s) * g.fx.spread - 0.07 * out3(p),
      r.signed() * 0.05 * g.fx.spread * (0.4 + s) - 0.05 * in2(p),
    );
    list.push({ x, y, r: size, p, lean: r.range(0, TAU) });
  }
  g.goo(puffs(list), smoky(0.24));
  /* 旁邊的速度線 */
  const lines: Stroke[] = [];
  for (let i = 0; i < 5; i++) {
    const y = lerp(-0.17, 0.17, i / 4) + r.signed() * 0.02;
    const late = r.range(0.02, 0.3);
    const p = seg(u, late, late + 0.34);
    const from = r.range(-0.6, -0.2) * g.fx.spread;
    const to = from + r.range(0.4, 0.7) * g.fx.spread;
    if (p > 0 && p < 1)
      lines.push(
        line(
          turned(g, lerp(from, to, in2(p)), y),
          turned(g, lerp(from, to, out3(p)), y),
          0.002,
          0.008 * (1 - p),
        ),
      );
  }
  if (lines.length) g.goo({ add: lines, stick: 0 }, [{ ink: 2 }]);
};

const steam: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(18, count(9, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => ({
    i,
    p: frac(u + i / n),
    phase: r.next(),
    side: r.signed(),
    size: r.range(0.1, 0.15) * lerp(1, bits(g), 0.7),
  }));
  /* 一團一團各自蝕空，不會挖到隔壁；新冒出來的在前面 */
  for (const v of list.sort((a, b) => b.p - a.p)) {
    const wag = 0.05 * v.p * Math.sin(TAU * (v.phase + 1.1 * v.p));
    const [x, y] = turned(
      g,
      (v.side * lerp(0.02, 0.15, v.p) + wag) * g.fx.spread,
      lerp(0.38, -0.42, v.p ** 0.85),
    );
    put(
      g,
      bang(g, v.p ** 1.5, {
        tag: `steam-${v.i}`,
        x,
        y,
        r: v.size * lerp(0.7, 1.15, v.p),
        lobes: 6,
        push: 0.2,
        stick: 0.02,
      }),
      smoky(0.22),
      true,
    );
  }
};

/** 往外射的水柱：頭是一顆水珠，後面拖著脖子，脖子斷掉之後縮成水珠 */
function jets(
  g: Sheet,
  u: number,
  tag: string,
  o: {
    n: number;
    near: number;
    far: number;
    big: number;
    where: (i: number, n: number, s: number) => number;
    fall: number;
    y?: number;
  },
): Stroke[] {
  if (u <= 0 || u >= 1) return [];
  const r = rnd(g.fx, tag);
  const n = Math.max(3, count(o.n, g.fx.amount));
  const list: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const a = o.where(i, n, r.signed());
    const far = lerp(o.near, o.far, r.next()) * g.fx.spread;
    const size = o.big * r.range(0.45, 1) * lerp(1, bits(g), 0.7);
    const end = r.range(0.76, 1);
    const p = seg(u, r.range(0, 0.08), end);
    if (p <= 0 || p >= 1) continue;
    const at = (v: number): Pt => {
      const [x, y] = polar(a, far * out3(clamp(v)), 0, o.y);
      return [x, y + o.fall * in2(clamp(v)) * 1.4];
    };
    const w = size * pop(seg(p, 0, 0.2)) * shrink(p, 0.45, 1);
    const from = seg(p, 0.24, 0.72) * 0.94;
    const neck = size * lerp(0.7, 0.12, seg(p, 0.05, 0.6)) * shrink(p, 0.5, 0.95);
    const pts = Array.from({ length: 7 }, (_, j) => at(p * lerp(from, 0.96, j / 6)));
    list.push(
      { at: pts, r: pts.map((_, j) => lerp(neck * (from > 0 ? 0.5 : 1.5), neck, j / 6)) },
      ball(at(p), w),
    );
  }
  return list;
}
/** 液體的上色：深色的邊、左上亮 */
const WET: readonly GooInk[] = [{ ink: 1 }, { ink: 0, lit: [-0.009, -0.014] }];

const splash: Motion = (g, u) => {
  const base = (g.fx.angle * Math.PI) / 180;
  const p = seg(u, 0, 0.92);
  const add = jets(g, p, 'jet', {
    n: 11,
    near: 0.26,
    far: 0.62,
    big: 0.036,
    where: (i, n, s) => base - Math.PI / 2 + lerp(-1.15, 1.15, (i + 0.5 + s * 0.3) / n),
    fall: 0.24,
    y: 0,
  }).map(({ at, r }) => ({ at: at.map(([x, y]): Pt => [x, y + 0.24]), r }));
  /* 底下的一灘 */
  const pool = 0.055 * pop(seg(p, 0, 0.14)) * shrink(p, 0.3, 0.8);
  if (pool > 0 && p < 0.8) {
    const w = 0.2 * g.fx.spread * out3(seg(p, 0, 0.5));
    const side = Array.from({ length: 9 }, (_, i) => i / 4 - 1);
    add.push({
      at: side.map((v): Pt => [Math.cos(base) * w * v, 0.24 + Math.sin(base) * w * v]),
      r: side.map((v) => pool * lerp(0.3, 1, Math.sqrt(1 - v * v))),
    });
  }
  if (add.length) g.goo({ add, stick: 0.045 }, WET);
  const dots = drops(g, seg(u, 0.05, 0.96), 'dots', {
    n: 18,
    near: 0.3,
    far: 0.75,
    big: 0.02,
    y: 0.24,
    fall: 0.22,
    aim: base - Math.PI / 2,
    wide: 1.2,
  });
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 2 }], true);
};

const splat: Motion = (g, u) => {
  const p = seg(u, 0, 0.94);
  const add = jets(g, p, 'jet', {
    n: 13,
    near: 0.22,
    far: 0.5,
    big: 0.042,
    where: (i, n, s) => (TAU * (i + s * 0.35)) / n,
    fall: 0.04,
  });
  const middle = 0.135 * Math.sqrt(g.fx.spread) * pop(seg(p, 0, 0.16)) * shrink(p, 0.24, 0.8);
  const cut: Stroke[] = [];
  if (middle > 0 && p < 0.8) {
    add.push(ball([0, 0], middle));
    const open = seg(p, 0.26, 0.6);
    if (open > 0) cut.push(ball([0.012, 0.016], middle * 1.1 * out3(open)));
  }
  if (add.length) g.goo({ add, cut, stick: 0.06 }, WET);
  const dots = drops(g, seg(u, 0.06, 0.98), 'dots', { n: 20, near: 0.32, far: 0.66, big: 0.022 });
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 2 }], true);
};

const drip: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [wide, tall] = [g.fx.width / g.s / 2, g.fx.height / g.s / 2];
  const n = Math.max(2, count(wide * 11, g.fx.amount));
  const top = -tall - 0.02;
  const at: Pt[] = [];
  const w: number[] = [];
  const add: Stroke[] = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(-wide - 0.05, wide + 0.05, i / n);
    at.push([x, top]);
    w.push(0.07 + 0.018 * Math.sin(TAU * (u + i * 0.37)));
    if (i === n) break;
    const cx = x + ((wide * 2) / n) * r.range(0.25, 0.75);
    const size = r.range(0.017, 0.036) * bits(g);
    const long = r.range(0.12, 0.5) * g.fx.spread;
    const v = frac(u * (r.next() < 0.4 ? 2 : 1) + r.next());
    /* 慢慢流長、頭變大、斷掉，水珠掉下去，剩下的縮回去 */
    const CUT = 0.56;
    const flow = v < CUT ? long * soft(v / CUT) : long * lerp(1, 0, out3(seg(v, CUT, 1)));
    const tip = top + 0.05 + flow;
    const head =
      v < CUT ? size * lerp(0.75, 1.35, v / CUT) : size * lerp(0.7, 0.75, seg(v, CUT, 1));
    add.push(line([cx, top], [cx, tip], size * 1.1, size * lerp(0.75, 0.5, bump(v, 0.1, CUT * 2))));
    add.push(ball([cx, tip], head));
    if (v >= CUT) {
      const p = seg(v, CUT, 1);
      const y = top + 0.05 + long + (2 * tall + 0.2) * p * p;
      add.push(line([cx, y - 0.02 - 0.09 * p], [cx, y], size * 0.35, size * 1.05));
    }
  }
  add.push({ at, r: w });
  g.goo({ add, stick: 0.05 }, WET);
};

const boil: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [wide, tall] = [g.fx.width / g.s / 2, g.fx.height / g.s / 2];
  const level = tall - 0.14 * g.fx.spread;
  const wave = (x: number) =>
    0.02 * Math.sin(TAU * (u + x * 1.1)) + 0.012 * Math.sin(TAU * (2 * u - x * 2.1 + 0.3));
  const add: Stroke[] = [];
  const cut: Stroke[] = [];
  const at: Pt[] = [];
  const steps = Math.ceil(wide * 40);
  for (let i = 0; i <= steps; i++) {
    const x = lerp(-wide - 0.1, wide + 0.1, i / steps);
    at.push([x, level + 0.16 + wave(x)]);
  }
  add.push(
    { at, r: at.map(() => 0.16) },
    line([-wide - 0.1, tall + 0.1], [wide + 0.1, tall + 0.1], 0.14),
  );
  const n = count(wide * 13, g.fx.amount);
  const free: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const x = lerp(-wide, wide, (i + r.next()) / n);
    const size = lerp(0.022, 0.075, r.next() ** 1.5) * bits(g);
    const v = frac(u * (r.next() < 0.5 ? 2 : 1) + r.next());
    const up = r.range(0.05, 0.26) * g.fx.spread;
    /* 鼓起來、離開水面、破掉剩一圈 */
    const p = seg(v, 0.05, 0.72);
    const q = seg(v, 0.72, 0.94);
    const y = level + size * 1.1 - (size * 1.6 + up) * soft(p) - 0.02 * q;
    const cx = x + 0.014 * Math.sin(TAU * (v * 2 + i * 0.3));
    if (p <= 0 || q >= 1) continue;
    const w = size * soft(seg(p, 0, 0.45)) * (1 + 0.22 * out3(q));
    if (q > 0) {
      /* 破掉：一圈斷成幾段，越來越短 */
      free.push(ball([cx, y], w));
      for (let j = 0; j < 5; j++)
        cut.push(ball(polar(j * 1.2566 + i, w, cx, y), w * 0.66 * soft(q)));
      cut.push(ball([cx, y], w * lerp(0.62, 0.9, out3(q))));
    } else {
      add.push(ball([cx, y], w));
    }
  }
  g.goo({ add, stick: 0.055 }, WET);
  if (free.length) g.goo({ add: free, cut, stick: 0 }, [{ ink: 0 }]);
};

const slosh: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(9, Math.max(2, count(4, g.fx.amount)));
  const where = (a0: number, v: number): Pt => {
    const p = out3(clamp(v));
    return polar(a0 + TAU * 0.95 * p, 0.44 * g.fx.spread * p ** 1.15);
  };
  const add: Stroke[] = [];
  const fade = seg(u, 0.52, 0.94);
  for (let i = 0; i < n; i++) {
    const a0 = (TAU * (i + r.range(0, 0.3))) / n;
    const v = u / 0.72;
    const size = r.range(0.034, 0.052) * lerp(1, bits(g), 0.6);
    const from = lerp(0, 0.98, in2(seg(u, 0.24, 0.9)));
    const pts = Array.from({ length: 19 }, (_, j) => where(a0, v * lerp(from, 1, j / 18)));
    const w = size * pop(seg(u, 0, 0.14)) * (1 - in2(fade));
    if (w <= 0) continue;
    add.push({ at: pts, r: pts.map((_, j) => w * lerp(0.22, 1, (j / 18) ** 1.6)) });
  }
  const middle = 0.085 * pop(seg(u, 0, 0.12)) * shrink(u, 0.3, 0.7);
  if (middle > 0 && u < 0.7) add.push(ball([0, 0], middle));
  if (add.length) g.goo({ add, stick: 0.05 }, WET);
  const dots = drops(g, seg(u, 0.12, 0.98), 'dots', { n: 16, near: 0.28, far: 0.62, big: 0.02 });
  if (dots.length) g.goo({ add: dots, stick: 0 }, [{ ink: 2 }], true);
};

export const SPLASHES: Record<Splash, Motion> = {
  blast,
  cross,
  ripple,
  spin,
  beads,
  chain,
  stripe,
  flood,
  cloud,
  dust,
  dash,
  steam,
  splash,
  splat,
  drip,
  boil,
  slosh,
};
