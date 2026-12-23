/**
 * 動畫風特效的動作（純計算）：給設定與時間，回傳這一格要畫的東西（由後往前）。
 * 平塗、沒有漸層也沒有半透明：消失是從中間挖空、剩下一圈細線、斷成兩道弧再不見。
 * 循環的動作（LOOPS）頭尾相接；其他的從空的開始、在結束前全部消失，重播也不會跳。
 */
import type { Pt } from '@/core/vector/kit';
import { EERIES } from './eerie';
import { EMOTES } from './emotes';
import { outline } from './shapes';
import {
  across,
  bump,
  clamp,
  count,
  frac,
  hollow,
  in2,
  LOOPS,
  lerp,
  type Mark,
  type Motion,
  out3,
  out5,
  type PopFx,
  type PopKind,
  pop,
  popGroup,
  popLoops,
  rnd,
  Sheet,
  scatter,
  seg,
  soft,
  TAU,
  turned,
  WIDE,
} from './sheet';
import { SHINES } from './shine';
import { SPLASHES } from './splash';
import { STATUSES } from './status';

/** 繞著中心的弧線，越來越短 */
function arcs(g: Sheet, p: number, r0: number, r1: number, n: number, tag: string): void {
  if (p <= 0 || p >= 1) return;
  const r = rnd(g.fx, tag);
  for (let i = 0; i < n; i++) {
    const a0 = (TAU * (i + r.range(0, 0.6))) / n;
    const long = r.range(0.7, 1.15) * (1 - p) ** 0.7;
    const radius = lerp(r0, r1, out3(p)) * r.range(0.92, 1.12);
    const turn = 0.9 * out3(p);
    g.streak(
      Array.from({ length: 13 }, (_, k) => {
        const a = a0 + turn + long * (k / 12 - 0.5);
        return [Math.cos(a) * radius, Math.sin(a) * radius] as Pt;
      }),
      0.024 * (1 - p) ** 0.6,
      true,
    );
  }
}

const burst: Motion = (g, u) => {
  g.ring(seg(u, 0.05, 0.3), 0.36, 0.74);
  g.ring(seg(u, 0.12, 0.42), 0.36, 0.94 * g.fx.spread);
  arcs(g, seg(u, 0.1, 0.46), 0.3, 0.46 * g.fx.spread, 3, 'arc');
  scatter(g, seg(u, 0.07, 0.97), 'bits', { n: 30, near: 0.24, far: 0.68, big: 0.13 });
  const p = seg(u, 0, 0.14);
  if (p > 0)
    g.shape(0, 0, 0.32 * pop(p) * (1 + 0.05 * seg(u, 0.14, 0.6)), {
      hole: hollow(u, 0.42, 0.68),
    });
};

const fountain: Motion = (g, u) => {
  const r = rnd(g.fx);
  const [bx, by] = turned(g, 0, 0.36);
  const up = ((g.fx.angle - 90) * Math.PI) / 180;
  for (let i = -2; i <= 2; i++)
    g.needle(
      up + i * 0.3,
      0.03,
      0.42 - Math.abs(i) * 0.07,
      seg(u, 0.01 * Math.abs(i), 0.24),
      0.03,
      bx,
      by,
    );
  const n = count(30, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const at = 0.02 + 0.3 * (i / n) + r.range(0, 0.03);
    const side = r.signed() * 0.62 * g.fx.spread;
    const top = r.range(0.42, 0.86);
    const size = lerp(0.045, 0.13, r.next() ** 1.6) * g.fx.size;
    const end = r.range(0.56, 0.72);
    const tilt = r.signed();
    const tone = r.next();
    const p = seg(u, at, at + 0.66);
    if (p <= 0 || p >= 1) continue;
    /* 上得快、下得慢一點，沒落到底就消失 */
    const q = p ** 0.72;
    const x = side * q;
    const y = -top * 4 * q * (1 - q) * 0.98 + 0.1 * q * q;
    const [ox, oy] = turned(g, x, y);
    g.shape(bx + ox, by + oy, size * pop(seg(p, 0, 0.14)), {
      rotate: tilt * 60 * p,
      hole: hollow(p, end, end + 0.26),
      tone,
    });
  }
};

const swirl: Motion = (g, u) => {
  const r = rnd(g.fx);
  const heads = Math.min(8, count(3, g.fx.amount));
  const where = (a0: number, reach: number, turns: number, v: number): Pt => {
    const p = out3(clamp(v));
    const a = a0 + TAU * turns * p;
    const d = reach * (0.06 + 0.94 * p);
    return [Math.cos(a) * d, Math.sin(a) * d * 0.8];
  };
  const reach = 0.44 * g.fx.spread;
  const fade = seg(u, 0.6, 0.9);
  for (let i = 0; i < heads; i++) {
    const a0 = (TAU * i) / heads;
    if (u > 0.04)
      for (const [k, w] of [
        [1, 0.022],
        [0.93, 0.01],
      ] as const)
        g.streak(
          Array.from({ length: 25 }, (_, j) => {
            const [x, y] = where(a0, reach, 1.25, u - 0.2 * (1 - fade) * (1 - j / 24));
            return [x * k, y * k] as Pt;
          }),
          w * (1 - fade) * seg(u, 0.04, 0.12),
        );
  }
  const bits = count(14, g.fx.amount);
  for (let i = 0; i < bits; i++) {
    const a0 = (TAU * i) / bits + r.signed() * 0.3;
    const at = r.range(0, 0.14);
    const far = r.range(0.25, 0.85);
    const size = r.range(0.026, 0.06) * g.fx.size;
    const end = r.range(0.58, 0.72);
    const tone = r.next();
    const [x, y] = where(a0, reach * far, 1.05, u - at);
    g.shape(x, y, size * pop(seg(u, at, at + 0.12)), {
      rotate: 40 * (u - 0.5),
      hole: hollow(u, end, end + 0.24),
      tone,
    });
  }
  for (let i = 0; i < heads; i++) {
    const [x, y] = where((TAU * i) / heads, reach, 1.25, u);
    g.shape(x, y, 0.13 * g.fx.size * pop(seg(u, 0, 0.12)), {
      rotate: 24 * Math.sin(TAU * (u + i / heads)),
      hole: hollow(u, 0.68, 0.95),
      tone: heads > 1 ? i / heads : 0,
    });
  }
};

const beat: Motion = (g, u) => {
  const beats = Math.max(1, Math.round(g.fx.seconds / 1.2));
  const b = frac(u * beats);
  g.ring(seg(b, 0.04, 0.42), 0.5, 0.86);
  g.ring(seg(b, 0.2, 0.6), 0.5, 1.04 * g.fx.spread);
  arcs(g, seg(b, 0.05, 0.6), 0.36, 0.52 * g.fx.spread, 3, 'arc');
  const at = Math.floor(u * beats + 1e-9) % beats;
  scatter(g, seg(b, 0.04, 0.99), `bits-${at}`, { n: 20, near: 0.42, far: 0.74, big: 0.1 });
  const k = 1 + 0.17 * bump(b, 0, 0.2) - 0.05 * bump(b, 0.18, 0.3) + 0.09 * bump(b, 0.26, 0.46);
  g.shape(0, 0, 0.42 * k);
};

const shoot: Motion = (g, u) => {
  const r = rnd(g.fx);
  const fly = (v: number): Pt => {
    const p = clamp(v);
    return turned(g, lerp(-0.78, 0.34, p) * g.fx.spread, 0.16 - 0.34 * p - 0.13 * bump(p, 0, 1));
  };
  const LAND = 0.42;
  const now = (v: number) => soft(clamp(v / LAND)) * 0.6 + clamp(v / LAND) * 0.4;
  const head = now(u);
  const n = count(24, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const s = (i + r.next()) / n;
    const side = r.signed() * 0.07;
    const size = r.range(0.022, 0.07) * g.fx.size;
    const last = r.range(0.2, 0.34);
    const tilt = r.signed() * 30;
    const tone = r.next();
    if (head <= s) continue;
    /* 飛過去的那一刻才留下來 */
    let born = 0;
    for (let v = 0; v <= LAND; v += LAND / 60)
      if (now(v) <= s) born = v;
      else break;
    const age = u - born;
    const [x, y] = fly(s);
    g.shape(
      x + side * out3(clamp(age * 5)),
      y + side + 0.12 * in2(clamp(age * 2)),
      size * pop(seg(age, 0, 0.06)),
      {
        rotate: tilt,
        hole: hollow(age, last * 0.5, last),
        tone,
      },
    );
  }
  const [x, y] = fly(head);
  const gone = seg(u, LAND - 0.04, LAND + 0.1);
  if (u > 0)
    g.streak(
      Array.from({ length: 21 }, (_, j) => fly(head - 0.5 * (1 - gone) * (1 - j / 20))),
      0.05 * (1 - gone) * seg(u, 0, 0.06),
    );
  g.ring(seg(u, LAND, LAND + 0.22), 0.24, 0.56, x, y);
  scatter(g, seg(u, LAND, 0.97), 'end', { n: 16, near: 0.14, far: 0.34, big: 0.08, x, y, flat: 1 });
  const [px, py] = fly(head - 0.04);
  const lean = Math.max(-26, Math.min(26, (Math.atan2(y - py, Math.abs(x - px)) * 180) / Math.PI));
  g.shape(x, y, (0.15 + 0.1 * pop(seg(u, LAND, LAND + 0.12))) * pop(seg(u, 0, 0.08)), {
    rotate: head < 1 ? 16 + lean * 0.5 : 16 * (1 - seg(u, LAND, LAND + 0.1)),
    hole: hollow(u, 0.62, 0.86),
  });
};

/** 裂縫：從上到下的鋸齒（圖案的座標） */
export const CRACK: readonly Pt[] = [
  [2, -64],
  [-3, -22],
  [9, -10],
  [-9, 6],
  [7, 19],
  [-4, 32],
  [1, 64],
];
const crack: Motion = (g, u) => {
  const SPLIT = 0.34;
  const SIZE = 0.5;
  if (u < SPLIT) {
    const shake = seg(u, 0.16, SPLIT);
    const x = shake > 0 ? 0.008 * Math.sin(u * 150) * shake : 0;
    const size = SIZE * pop(seg(u, 0, 0.12));
    g.shape(x, 0, size);
    const p = seg(u, 0.15, SPLIT - 0.04);
    if (p > 0) {
      const [px, py] = g.at(x, 0);
      const long = p * (CRACK.length - 1);
      const points = CRACK.slice(0, Math.floor(long) + 1);
      const [a, b] = [CRACK[Math.floor(long)]!, CRACK[Math.floor(long) + 1]];
      if (b) points.push([lerp(a[0], b[0], long % 1), lerp(a[1], b[1], long % 1)]);
      g.marks.push({
        type: 'cut',
        x: px,
        y: py,
        size: size * g.s,
        rotate: 0,
        points,
        width: 2 + 3 * p,
      });
    }
    return;
  }
  const p = seg(u, SPLIT, 0.96);
  for (const a of [-1.62, -1.2, 1.5, 1.95])
    g.needle(a, 0.12, 0.46, seg(u, SPLIT - 0.01, SPLIT + 0.16), 0.026);
  const r = rnd(g.fx);
  const n = count(20, g.fx.amount);
  for (let i = 0; i < n; i++) {
    const a = r.range(0, TAU);
    const y0 = r.range(-0.2, 0.2);
    const far = r.range(0.16, 0.56) * g.fx.spread;
    const size = r.range(0.012, 0.034) * g.fx.size;
    const spin = r.signed() * 9;
    const end = r.range(0.55, 1);
    const tone = r.next();
    const corners = Array.from({ length: 3 }, () => r.range(0.6, 1.2));
    const k = 1 - seg(p, end * 0.4, end);
    if (k <= 0) continue;
    const d = far * out3(p);
    const [x, y] = [Math.cos(a) * d, y0 + Math.sin(a) * d * 0.7 + 0.32 * p * p];
    g.chip(
      corners.map((c, j): Pt => {
        const t = spin * p + (TAU * j) / 3;
        return [x + Math.cos(t) * size * c * k, y + Math.sin(t) * size * c * k];
      }),
      tone,
    );
  }
  /* 兩半各切成四片：先一起分開，再一片一片錯開、變薄 */
  const apart = out3(seg(u, SPLIT, 0.62));
  const fall = seg(u, 0.52, 0.94);
  const EDGE = [-70, -20, 2, 22, 70];
  for (const side of [-1, 1] as const) {
    const half: Pt[] = [...CRACK, [side * 90, 64], [side * 90, -64]];
    for (let k = 0; k < 4; k++) {
      const thin = clamp(fall * 1.25 - 0.08 * k);
      if (thin >= 1) continue;
      const tilt = side * 9;
      const y0 = lerp(EDGE[k]!, Math.max(EDGE[k]!, -50), thin > 0 ? 1 : 0);
      const y1 = lerp(EDGE[k + 1]!, Math.min(EDGE[k + 1]!, 50), thin > 0 ? 1 : 0);
      const cut = ((y1 - y0) * thin) / 2;
      const band: Pt[] = [
        [-90, y0 + cut + tilt],
        [90, y0 + cut - tilt],
        [90, y1 - cut - tilt],
        [-90, y1 - cut + tilt],
      ];
      g.shape(
        side * (0.1 * apart + 0.05 * out3(fall) + 0.012 * k * fall) * Math.max(0.6, g.fx.spread),
        0.02 * apart + (0.03 + 0.045 * k) * in2(fall),
        SIZE,
        {
          rotate: side * (12 * apart + 8 * fall),
          clips: thin > 0 ? [half, band] : [half],
          solid: false,
        },
      );
      /* 還沒切開時一整片就夠 */
      if (thin <= 0 && fall <= 0) break;
    }
  }
};

const gather: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.max(8, count(26, g.fx.amount));
  const grow = 1 + 0.16 * out3(seg(u, 0.6, 0.76));
  const reach = 0.0078 * g.fx.spread;
  outline(g.fx.shape, n).forEach(([ox, oy], i) => {
    const at = 0.02 + r.next() * 0.26;
    const land = at + 0.24;
    const a = Math.atan2(oy, ox) + r.signed() * 0.8;
    const far = r.range(0.75, 1.05);
    const size = r.range(0.05, 0.078) * g.fx.size;
    const tone = r.next();
    const end = 0.72 + 0.12 * (i / n);
    if (u < at) return;
    const go = (v: number): Pt => {
      const p = soft(seg(v, at, land));
      return [
        lerp(Math.cos(a) * far, ox * reach * grow, p),
        lerp(Math.sin(a) * far, oy * reach * grow, p),
      ];
    };
    const [x, y] = go(u);
    if (u < land + 0.05)
      g.streak(
        [go(u - 0.07), go(u - 0.035), [x, y]],
        0.02 * (1 - seg(u, land, land + 0.05)),
        false,
        tone,
      );
    g.shape(x, y, size * pop(seg(u, at, at + 0.08)) * (1 + 0.35 * bump(u, 0.56, 0.7)), {
      hole: hollow(u, end, end + 0.13),
      tone,
    });
  });
  for (let i = 0; i < 8; i++)
    g.needle(
      (TAU * (i + 0.5)) / 8,
      0.42 * g.fx.spread,
      0.62 * g.fx.spread,
      seg(u, 0.57, 0.74),
      0.022,
    );
  g.ring(seg(u, 0.57, 0.78), 0.3, 0.7);
  g.shape(0, 0, 0.1 * pop(seg(u, 0.4, 0.5)) + 0.2 * pop(seg(u, 0.54, 0.64)), {
    hole: hollow(u, 0.74, 0.96),
  });
};

const puff: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(24, count(4, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => ({
    p: frac(u + i / n),
    side: r.signed(),
    phase: r.next(),
    size: r.range(0.13, 0.2) * g.fx.size,
    tone: i / n,
  }));
  /* 新冒出來的在前面 */
  for (const v of list.sort((a, b) => b.p - a.p)) {
    const wag = Math.sin(TAU * (v.phase + 1.2 * v.p));
    const [x, y] = turned(
      g,
      (v.side * 0.13 * out3(v.p) + wag * 0.035) * g.fx.spread,
      0.3 - 0.62 * v.p ** 0.85,
    );
    g.shape(x, y, v.size * pop(seg(v.p, 0, 0.13)) * lerp(0.75, 1.1, v.p), {
      rotate: wag * 13,
      hole: hollow(v.p, 0.66, 0.94),
      tone: v.tone,
    });
  }
};

const orbit: Motion = (g, u) => {
  const r = rnd(g.fx);
  const n = Math.min(40, count(9, g.fx.amount));
  const list = Array.from({ length: n }, (_, i) => {
    const a = TAU * (u + i / n);
    return { a, near: (Math.sin(a) + 1) / 2, i, bob: r.next(), k: r.range(0.8, 1.15) };
  });
  for (const v of list.sort((a, b) => a.near - b.near))
    g.shape(
      Math.cos(v.a) * 0.46 * g.fx.spread,
      Math.sin(v.a) * 0.15 * g.fx.spread + 0.02 * Math.sin(TAU * (u * 2 + v.bob)),
      0.13 * v.k * g.fx.size * lerp(0.5, 1.1, v.near),
      { rotate: 14 * Math.sin(TAU * (u + v.bob)), tone: v.i / n },
    );
};

const firework: Motion = (g, u) => {
  const r = rnd(g.fx);
  const shells = Math.min(9, count(3, g.fx.amount));
  for (let k = 0; k < shells; k++) {
    const at = 0.4 * (k / Math.max(1, shells));
    const x =
      lerp(-0.5, 0.5, shells > 1 ? ((k * 2 + 1) % shells) / (shells - 1) : 0.5) * g.fx.spread;
    const y = r.range(-0.26, -0.02);
    const reach = r.range(0.24, 0.34) * Math.min(1.5, Math.max(0.6, g.fx.spread));
    const size = r.range(0.05, 0.07) * g.fx.size;
    const bend = r.signed() * 0.05;
    const tone = k / shells;
    const v = seg(u, at, at + 0.58);
    if (v <= 0 || v >= 1) continue;
    const UP = 0.24;
    if (v < UP + 0.06) {
      const line = (s: number): Pt => {
        const p = out3(clamp(s / UP));
        return [x + bend * (1 - p), lerp(0.56, y, p)];
      };
      g.streak(
        Array.from({ length: 9 }, (_, j) =>
          line(v - 0.12 * (1 - seg(v, UP, UP + 0.06)) * (1 - j / 8)),
        ),
        0.018 * (1 - seg(v, UP, UP + 0.06)),
        false,
        tone,
      );
      if (v < UP) g.shape(...line(v), size * 0.8, { tone });
    }
    const w = seg(v, UP, 1);
    if (w <= 0) continue;
    g.ring(seg(w, 0, 0.36), 0.1, reach * 2.2, x, y, tone);
    for (const [n, far, big, turn] of [
      [12, 1, 1, 0],
      [7, 0.5, 0.8, 0.3],
    ] as const)
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n - Math.PI / 2 + turn;
        const go = (s: number): Pt => {
          const d = reach * far * out5(clamp(s * 1.3));
          return [x + Math.cos(a) * d, y + Math.sin(a) * d + 0.1 * s * s];
        };
        g.streak([go(w - 0.16), go(w - 0.08), go(w)], 0.014 * (1 - seg(w, 0.1, 0.5)), false, tone);
        g.shape(...go(w), size * big * pop(seg(w, 0, 0.16)), {
          hole: hollow(w, 0.52 + 0.1 * (i % 2), 0.92),
          tone,
        });
      }
    g.shape(x, y, 0.12 * g.fx.size * pop(seg(w, 0, 0.14)), { hole: hollow(w, 0.24, 0.5), tone });
  }
};

const MOTIONS: Record<PopKind, Motion> = {
  burst,
  rise: (g, u) => across(g, u, true),
  fountain,
  swirl,
  beat,
  shoot,
  crack,
  gather,
  puff,
  orbit,
  fall: (g, u) => across(g, u, false),
  firework,
  ...SPLASHES,
  ...EMOTES,
  ...SHINES,
  ...STATUSES,
  ...EERIES,
};
/** 第 t 秒要畫的東西（由後往前）；循環的動作超過一輪會繞回來 */
export function popMarks(fx: PopFx, t: number): Mark[] {
  const wide = WIDE.has(fx.kind);
  const loop = LOOPS.has(fx.kind);
  const u = t / fx.seconds;
  /* 不循環的在開始前與結束後什麼都沒有 */
  if (!popLoops(fx) && (u <= 0 || u >= 1)) return [];
  let own = wide ? { ...fx, x: 0.5, y: 0.5 } : fx;
  if (loop && fx.once && !wide) {
    /* 只播一次：彈出來、演完、縮回去 */
    const [inn, out] = [0.3 / fx.seconds, 0.22 / fx.seconds];
    const k = pop(seg(u, 0, Math.min(0.3, inn))) * (1 - in2(seg(u, 1 - Math.min(0.25, out), 1)));
    if (k < 0.02) return [];
    own = { ...own, scale: own.scale * k };
  }
  const g = new Sheet(own);
  const at = loop ? frac(u) : clamp(u);
  MOTIONS[fx.kind](g, at);
  if (fx.mix && popGroup(fx.kind) !== 'shape' && fx.kind !== 'comic') {
    if (loop) across(g, at, fx.kind !== 'drip', 0.4);
    else scatter(g, seg(at, 0.06, 0.98), 'mix', { n: 16, near: 0.2, far: 0.62, big: 0.13 });
  }
  return g.marks;
}
