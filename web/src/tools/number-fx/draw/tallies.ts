/** 數東西：骰子、算盤、劃記、一排圖示、蠟燭、愛心加一、通知 */
import { mix } from '@/core/vector/kit';
import type { IconId } from '../model';
import type { Moment } from '../timeline';
import {
  type Ctx,
  clamp01,
  inOut,
  type Kit,
  lerp,
  out3,
  overshoot,
  type Style,
  span,
  TAU,
} from './kit';
import { running } from './type';

/* ---------- 圖示（中心在原點，大小約 100 × 100） ---------- */
export const ICONS: Record<IconId, string> = {
  heart:
    'M0 42C-20 26-46 8-46-16C-46-34-33-44-20-44C-10-44-3-38 0-30C3-38 10-44 20-44C33-44 46-34 46-16C46 8 20 26 0 42Z',
  star: 'M0-48L14-17L48-13L23 10L30 44L0 27L-30 44L-23 10L-48-13L-14-17Z',
  diamond: 'M0-48L36 0L0 48L-36 0Z',
  drop: 'M0-48C8-26 34-4 34 16C34 34 19 46 0 46C-19 46-34 34-34 16C-34-4-8-26 0-48Z',
  bolt: 'M12-48L-30 8L-4 8L-14 48L30-12L4-12Z',
  shield: 'M0-46C12-36 26-32 40-32C42 6 28 32 0 46C-28 32-42 6-40-32C-26-32-12-36 0-46Z',
  skull:
    'M0-44C-26-44-42-28-42-4C-42 10-36 18-26 24L-26 40L26 40L26 24C36 18 42 10 42-4C42-28 26-44 0-44ZM-17-12A11 11 0 1 0-17 10A11 11 0 1 0-17-12ZM17-12A11 11 0 1 0 17 10A11 11 0 1 0 17-12ZM0 12L-6 24L6 24Z',
  person: 'M0-46A18 18 0 1 0 0-10A18 18 0 1 0 0-46ZM-32 44C-32 12-20-4 0-4C20-4 32 12 32 44Z',
};
const paths = new Map<string, Path2D>();
const icon = (id: IconId): Path2D => {
  let p = paths.get(id);
  if (!p) {
    p = new Path2D(ICONS[id]);
    paths.set(id, p);
  }
  return p;
};
const stamp = (k: Kit, id: IconId, size: number, fill: string, outline = true) => {
  const { ctx } = k;
  k.at(0, 0, size / 100, size / 100, 0, () => {
    if (outline && k.look.line) {
      ctx.strokeStyle = k.look.line;
      ctx.lineWidth = 12;
      ctx.lineJoin = 'round';
      ctx.stroke(icon(id));
    }
    ctx.fillStyle = fill;
    ctx.fill(icon(id), 'evenodd');
  });
};

/* ---------- 一排圖示 ---------- */
export const MAX_ICONS = 20;
const pipCount = (max: number) => Math.max(1, Math.min(MAX_ICONS, Math.ceil(max)));
/** 幾個一行：10 個以內一行，再多就兩行 */
const rowOf = (n: number) => (n <= 10 ? n : Math.ceil(n / 2));
const pips: Style = {
  size(k) {
    const n = pipCount(k.setup.max);
    return [rowOf(n) * 104 + 10, Math.ceil(n / rowOf(n)) * 104 + 20];
  },
  paint(k, m) {
    const n = pipCount(k.setup.max);
    const row = rowOf(n);
    const rows = Math.ceil(n / row);
    const per = k.setup.max / n;
    const [from, to] = [k.num(m.index) / per, k.num(m.index + 1) / per];
    const { icon: id } = k.setup;
    const lost = to < from;
    /* 有變的那幾個輪流變 */
    const [lo, hi] = [Math.floor(Math.min(from, to)), Math.ceil(Math.max(from, to))];
    for (let i = 0; i < n; i++) {
      const x = ((i % row) - (row - 1) / 2) * 104;
      const y = (Math.floor(i / row) - (rows - 1) / 2) * 104;
      const order = lost ? hi - 1 - i : i - lo;
      const total = Math.max(1, hi - lo);
      const a = clamp01(from - i);
      const b = clamp01(to - i);
      /* 整顆都沒了才會裂開 */
      const broken = lost && a === 1 && b === 0;
      const u =
        a === b || m.p >= 1 ? 1 : span(m.p, (order / total) * 0.6, (order / total) * 0.6 + 0.4);
      const fill = m.p >= 1 ? b : a === b ? a : broken && u > 0 ? b : lerp(a, b, inOut(u));
      const active = a !== b && u > 0 && u < 1;
      const s = active ? 1 + Math.sin(Math.PI * u) * 0.28 : 1;
      k.at(x, y, s, s, active && lost ? Math.sin(u * 26) * (1 - u) * 0.16 : 0, () => {
        stamp(k, id, 88, k.shade(0.12));
        if (fill > 0.004)
          k.clip(-50, -50, 100 * lerp(0.05, 0.95, fill), 100, () =>
            stamp(k, id, 88, k.look.accent, false),
          );
      });
      /* 掉的那一顆裂成兩半往下掉 */
      if (active && broken)
        for (const side of [-1, 1])
          k.fade(1 - u, () =>
            k.at(x + side * u * 34, y + u * u * 70, 1, 1, side * u * 0.7, () =>
              k.clip(side < 0 ? -50 : 0, -50, 50, 100, () =>
                stamp(k, id, 88, mix(k.look.accent, '#ffffff', 0.3)),
              ),
            ),
          );
    }
  },
};

/* ---------- 骰子 ---------- */
const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};
const hexagon = (ctx: Ctx, r: number) => {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) ctx.lineTo(Math.sin((TAU * i) / 6) * r, -Math.cos((TAU * i) / 6) * r);
  ctx.closePath();
};
const dice: Style = {
  size: () => [230, 268],
  paint(k, m) {
    const cube = k.nums.every((n) => n !== null && Number.isInteger(n) && n >= 1 && n <= 6);
    const u = m.p >= 1 ? 1 : m.p;
    const rolling = u > 0 && u < 0.86;
    const slot = Math.floor(m.t * 14);
    /* 彈兩下，一次比一次低 */
    const hop =
      u < 0.55
        ? Math.sin((Math.PI * u) / 0.55) * 44
        : u < 0.86
          ? Math.sin((Math.PI * (u - 0.55)) / 0.31) * 14
          : 0;
    const turn = out3(u) * TAU * 2 * k.dir(m);
    k.fade(0.3 - hop / 300, () =>
      k.at(0, 106, 1, 0.16, 0, () => k.dot(0, 0, 84 - hop * 0.4, '#000000')),
    );
    k.at(0, 20 - hop, 1, 1, turn, () => {
      const { ctx } = k;
      const faces = Math.max(6, k.setup.max);
      const face = rolling
        ? String(1 + Math.floor(k.random(slot, 3, m.index) * (cube ? 6 : faces)))
        : u < 0.5
          ? m.from
          : m.to;
      if (cube) {
        if (k.look.line) k.box(-84, -84, 168, 168, 34, k.look.line);
        k.box(-78, -78, 156, 156, 30, k.look.plate);
        const n = Number(face);
        for (const [x, y] of PIPS[n] ?? [])
          k.dot(x * 42, y * 42, n === 1 ? 24 : 15, n === 1 ? k.look.accent : k.ink);
        return;
      }
      /* 二十面骰的正面 */
      ctx.lineJoin = 'round';
      hexagon(ctx, 100);
      if (k.look.line) {
        ctx.strokeStyle = k.look.line;
        ctx.lineWidth = 14;
        ctx.stroke();
      }
      ctx.fillStyle = k.look.plate;
      ctx.fill();
      const tri = [0, 1, 2].map(
        (i) => [Math.sin((TAU * i) / 3) * 68, -Math.cos((TAU * i) / 3) * 68] as const,
      );
      ctx.fillStyle = k.shade(0.14);
      ctx.beginPath();
      for (const [x, y] of tri) ctx.lineTo(x, y);
      ctx.fill();
      /* 三角形的每個角連到最近的三個外角 */
      tri.forEach((q, j) => {
        for (const d of [-1, 0, 1]) {
          const a = (TAU * (j * 2 + d)) / 6;
          k.line([[Math.sin(a) * 97, -Math.cos(a) * 97], q], 3, k.faint(0.35));
        }
      });
      k.line([...tri, tri[0]!], 3, k.faint(0.35));
      k.fitText(face, 0, 6, 54, 72);
    });
  },
};

/* ---------- 算盤 ---------- */
const abacus: Style = {
  size(k) {
    const n = Math.max(3, ...k.nums.map((v) => String(Math.floor(Math.abs(v ?? 0))).length));
    return [n * 58 + 40, 268];
  },
  paint(k, m) {
    const n = Math.max(3, ...k.nums.map((v) => String(Math.floor(Math.abs(v ?? 0))).length));
    const W = n * 58 + 36;
    const { ctx } = k;
    k.at(0, -26, 1, 1, 0, () => {
      k.box(-W / 2, -106, W, 212, 12, k.look.plate);
      k.box(-W / 2 + 10, -96, W - 20, 192, 6, k.shade(-0.4));
      const digits = (v: number, i: number) =>
        Math.floor(Math.floor(Math.abs(v) + 1e-6) / 10 ** i) % 10;
      for (let i = 0; i < n; i++) {
        const x = W / 2 - 18 - 58 * (i + 0.5);
        k.line(
          [
            [x, -94],
            [x, 94],
          ],
          4,
          k.shade(0.35),
        );
        const [a, b] = [digits(k.num(m.index), i), digits(k.num(m.index + 1), i)];
        const u = m.p >= 1 ? 1 : inOut(span(m.p, (i / n) * 0.4, (i / n) * 0.4 + 0.6));
        const bead = (y: number, on: number) => {
          ctx.fillStyle = mix(k.look.ink, k.look.accent, on);
          ctx.beginPath();
          ctx.moveTo(x - 25, y);
          ctx.lineTo(x - 12, y - 12);
          ctx.lineTo(x + 12, y - 12);
          ctx.lineTo(x + 25, y);
          ctx.lineTo(x + 12, y + 12);
          ctx.lineTo(x - 12, y + 12);
          ctx.fill();
        };
        const five = lerp(a >= 5 ? 1 : 0, b >= 5 ? 1 : 0, u);
        bead(lerp(-80, -56, five), five);
        for (let j = 0; j < 4; j++) {
          const on = lerp(a % 5 > j ? 1 : 0, b % 5 > j ? 1 : 0, u);
          bead(lerp(6, -18, on) + j * 25, on);
        }
      }
      k.box(-W / 2 + 6, -40, W - 12, 8, 2, k.look.plate);
    });
    k.fitText(running(k, m), 0, 108, 44, W, { outline: true });
  },
};

/* ---------- 劃記：正字、五條一束 ---------- */
export const MAX_TALLY = 50;
/** 「正」的五筆（一格 80 × 80，中心在 0），照筆順 */
const ZHENG = [
  [-34, -32, 34, -32],
  [0, -32, 0, 34],
  [0, 2, 28, 2],
  [-22, -6, -22, 34],
  [-38, 34, 38, 34],
] as const;
const BARS = [
  [-28, -34, -28, 34],
  [-10, -34, -10, 34],
  [8, -34, 8, 34],
  [26, -34, 26, 34],
  [-42, 24, 40, -24],
] as const;
const tally: Style = {
  size(k) {
    const n = Math.max(
      1,
      Math.ceil(Math.min(MAX_TALLY, Math.max(...k.nums.map((v) => v ?? 0))) / 5),
    );
    return [Math.min(5, n) * 98 + 10, Math.ceil(n / 5) * 98 + 62];
  },
  paint(k, m) {
    const most = Math.min(MAX_TALLY, Math.max(...k.nums.map((v) => v ?? 0)));
    const n = Math.max(1, Math.ceil(most / 5));
    const row = Math.min(5, n);
    const rows = Math.ceil(n / 5);
    const v = k.value(m, m.p);
    const strokes = k.setup.tally === 'zheng' ? ZHENG : BARS;
    const draw = (w: number, color: (last: boolean) => string) => {
      for (let i = 0; i < Math.min(MAX_TALLY, Math.ceil(v - 1e-6)); i++) {
        const g = Math.floor(i / 5);
        const x = ((g % 5) - (row - 1) / 2) * 98;
        const y = (Math.floor(g / 5) - (rows - 1) / 2) * 98 - 26;
        const [ax, ay, bx, by] = strokes[i % 5]!;
        const u = clamp01(v - i);
        k.line(
          [
            [x + ax, y + ay],
            [x + lerp(ax, bx, u), y + lerp(ay, by, u)],
          ],
          w,
          color(k.setup.tally === 'bars' && i % 5 === 4),
        );
      }
    };
    if (k.look.line) draw(10 + k.look.lineWidth * 2, () => k.look.line!);
    draw(10, (cross) => (cross ? k.look.accent : k.ink));
    k.fitText(running(k, m), 0, rows * 49 + 6, 44, row * 98, {
      color: k.look.accent,
      outline: true,
    });
  },
};

/* ---------- 蠟燭 ---------- */
export const MAX_CANDLES = 12;
const candle: Style = {
  size: (k) => [Math.max(1, Math.min(MAX_CANDLES, Math.ceil(k.setup.max))) * 44 + 20, 250],
  paint(k, m) {
    const n = Math.max(1, Math.min(MAX_CANDLES, Math.ceil(k.setup.max)));
    const per = k.setup.max / n;
    const [from, to] = [k.num(m.index) / per, k.num(m.index + 1) / per];
    const { ctx } = k;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 62;
      const tall = 86 + k.random(i, 11) * 54;
      const top = 116 - tall;
      const [a, b] = [from > i ? 1 : 0, to > i ? 1 : 0];
      const [lo, hi] = [Math.min(from, to), Math.max(from, to)];
      const order = (to < from ? hi - 1 - i : i - lo) / Math.max(1, hi - lo);
      const u = a === b || m.p >= 1 ? 1 : span(m.p, order * 0.5, order * 0.5 + 0.5);
      const lit = a === b ? a : lerp(a, b, inOut(u));
      /* 燭身：滴下來的蠟 */
      const wax = mix(k.look.ink, '#e6d3ac', 0.4);
      const drip = mix(wax, '#ffffff', 0.45);
      k.box(x - 19, top, 38, tall, 5, wax);
      k.box(x - 19, top, 38, 12, 6, drip);
      k.box(x - 15, top + 4, 8, 22 + k.random(i, 12) * 26, 4, drip);
      k.box(x + 6, top + 4, 7, 14 + k.random(i, 13) * 20, 3.5, drip);
      k.box(x - 1.8, top - 11, 3.6, 13, 1, '#2a2420');
      if (lit > 0.01) {
        const sway = Math.sin(m.t * 7 + i * 2.1) * 2.6 + Math.sin(m.t * 12.7 + i) * 1.4;
        const h = (54 + Math.sin(m.t * 9 + i * 1.7) * 5) * lit;
        const y = top - 6;
        const g = ctx.createRadialGradient(x, y - 18, 0, x, y - 18, 62);
        g.addColorStop(0, `rgba(255,190,90,${(0.42 * lit).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,170,70,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 62, y - 80, 124, 124);
        for (const [s, c] of [
          [1, k.look.accent],
          [0.58, '#fff3c4'],
        ] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(
            x - 17 * s,
            y - h * 0.2 * s,
            x - 9 * s,
            y - h * 0.6 * s,
            x + sway * s,
            y - h * s,
          );
          ctx.bezierCurveTo(x + 9 * s, y - h * 0.6 * s, x + 17 * s, y - h * 0.2 * s, x, y);
          ctx.fill();
        }
      }
      /* 熄掉的那一根冒煙 */
      if (a > b && u > 0.35 && u < 1) {
        const f = span(u, 0.35, 1);
        for (let j = 0; j < 5; j++) {
          const q = clamp01(f * 1.4 - j * 0.09);
          if (q > 0)
            k.fade((1 - q) * 0.4, () =>
              k.dot(x + Math.sin(q * 6 + j) * 9 * q, top - 14 - q * 78, 4 + q * 11, '#cfccd6'),
            );
        }
      }
    }
  },
};

/* ---------- 愛心加一、通知 ---------- */
/** 右邊的數字往上換 */
function counter(k: Kit, m: Moment, x: number, size: number) {
  const e = inOut(span(m.p, 0.2, 0.8));
  const dir = k.dir(m);
  if (m.from === m.to || e <= 0 || e >= 1) {
    k.text(e >= 1 ? m.to : m.from, x, 0, size, { align: 'left', outline: true });
    return;
  }
  k.fade(1 - e, () => k.text(m.from, x, -e * 60 * dir, size, { align: 'left', outline: true }));
  k.fade(e, () => k.text(m.to, x, (1 - e) * 60 * dir, size, { align: 'left', outline: true }));
}
const like: Style = {
  size: (k) => [k.widest(92) + 140, 190],
  paint(k, m) {
    const w = k.widest(92) + 118;
    const x = -w / 2 + 48;
    const active = m.p > 0 && m.p < 1;
    const s = active
      ? m.p < 0.2
        ? 1 - inOut(m.p / 0.2) * 0.3
        : lerp(0.7, 1, overshoot(span(m.p, 0.2, 0.7)))
      : 1;
    const up = k.num(m.index + 1) >= k.num(m.index);
    k.at(x, 0, s, s, 0, () => stamp(k, k.setup.icon, 100, k.look.accent));
    const u = span(m.p, 0.2, 1);
    if (u > 0 && u < 1)
      for (let i = 0; i < 7; i++) {
        /* 增加往上飄，減少往下掉 */
        const a = TAU * k.random(i, 21, m.index);
        const far = out3(u) * (48 + 34 * k.random(i, 22, m.index));
        k.fade((1 - u) * 1.4, () =>
          k.at(
            x + Math.cos(a) * far,
            Math.sin(a) * far + (up ? -1 : 1) * u * u * 40,
            1,
            1,
            (k.random(i, 23) - 0.5) * 0.9,
            () => {
              const { ctx } = k;
              const q = 0.12 + 0.12 * k.random(i, 24);
              ctx.scale(q, q);
              ctx.fillStyle = i % 2 ? k.look.accent : mix(k.look.accent, '#ffffff', 0.5);
              ctx.fill(icon(k.setup.icon), 'evenodd');
            },
          ),
        );
      }
    counter(k, m, x + 66, 92);
  },
};
const badge: Style = {
  size: () => [210, 200],
  paint(k, m) {
    const { ctx } = k;
    const ring = m.p > 0 && m.p < 1 ? Math.sin(m.p * 30) * (1 - m.p) * 0.34 : 0;
    k.at(-10, -62, 1, 1, ring, () => {
      ctx.translate(0, 62);
      const bell = () => {
        ctx.beginPath();
        ctx.moveTo(-66, 44);
        ctx.bezierCurveTo(-46, 28, -50, 4, -48, -14);
        ctx.bezierCurveTo(-46, -46, -24, -60, 0, -60);
        ctx.bezierCurveTo(24, -60, 46, -46, 48, -14);
        ctx.bezierCurveTo(50, 4, 46, 28, 66, 44);
        ctx.closePath();
      };
      if (k.look.line) {
        ctx.strokeStyle = k.look.line;
        ctx.lineWidth = 10;
        ctx.lineJoin = 'round';
        bell();
        ctx.stroke();
      }
      k.dot(ring * 40, 54, 17, k.shade(0.3));
      k.dot(0, -64, 9, k.look.plate);
      ctx.fillStyle = k.look.plate;
      bell();
      ctx.fill();
      k.box(-66, 40, 132, 10, 5, k.shade(0.3));
    });
    const s = m.p > 0 && m.p < 1 ? lerp(0.55, 1, overshoot(span(m.p, 0.15, 0.7))) : 1;
    const v = m.p < 0.15 && m.p < 1 ? m.from : m.to;
    /* 0 的時候沒有紅點 */
    if ((k.nums[m.index + (v === m.to ? 1 : 0)] ?? 1) === 0) return;
    k.at(40, -46, s, s, 0, () => {
      const w = Math.min(120, Math.max(66, k.width(v, 50) + 30));
      if (k.look.line) k.box(-w / 2 - 5, -38, w + 10, 76, 38, k.look.line);
      k.box(-w / 2, -33, w, 66, 33, k.look.accent);
      k.fitText(v, 0, 0, 50, w - 20, { color: '#ffffff' });
    });
  },
};
export const TALLIES = {
  dice,
  abacus,
  tally,
  pips,
  candle,
  like,
  badge,
} satisfies Record<string, Style>;
