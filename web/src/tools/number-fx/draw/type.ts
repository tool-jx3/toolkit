/** 只有字的變化：沒有牌子，直接疊在畫面上 */
import { makeCanvas } from '@/core/image';
import { mix } from '@/core/vector/kit';
import { between, digitOf, formatLike, parseValue } from '../values';
import {
  type Ctx,
  clamp01,
  inOut,
  Kit,
  lerp,
  out3,
  overshoot,
  reelSteps,
  type Style,
  span,
  stagger,
  TAU,
} from './kit';

const line = (k: Kit): readonly [number, number] => [k.widest(), 118];
/** 上下會露出一點隔壁的數字 */
const tallLine = (k: Kit): readonly [number, number] => [k.widest(), 150];
/** 中間的數字，照前後的樣子寫；看不懂的一半時換過去 */
export function running(k: Kit, m: Parameters<Style['paint']>[1]): string {
  const [a, b] = [parseValue(m.from), parseValue(m.to)];
  if (m.p <= 0) return m.from;
  if (m.p >= 1) return m.to;
  if (!a || !b) return m.p < 0.5 ? m.from : m.to;
  const like = between(a, b);
  const e = clamp01(k.setup.ease(m.p));
  const unit = 10 ** -like.decimals;
  /* 往終點的方向取整，才不會一開始就跳 */
  const v = lerp(a.value, b.value, e);
  const v2 = b.value > a.value ? Math.floor(v / unit + 1e-6) : Math.ceil(v / unit - 1e-6);
  return formatLike(v2 * unit, like);
}

const count: Style = {
  open: true,
  size: line,
  paint(k, m) {
    k.text(running(k, m), 0, 0, 100);
  },
};
const roll: Style = {
  open: true,
  size: tallLine,
  paint(k, m) {
    const cells = k.cells(m);
    const dir = k.dir(m);
    const spots = k.layout(cells, inOut(m.p));
    cells.forEach((c, i) => {
      const { x } = spots[i]!;
      const e = k.setup.ease(stagger(m.p, cells.length - 1 - i, cells.length, 0.12));
      const [a, b] = [digitOf(c.a), digitOf(c.b)];
      if (c.a === c.b) k.char(c.a, x, 0, 100);
      else if ((a ?? b) !== null && (a !== null || !c.a) && (b !== null || !c.b)) {
        const d = reelSteps(a ?? 0, b ?? 0, dir) || 10;
        k.fade(c.a && c.b ? 1 : c.b ? m.p * 2 : 2 - m.p * 2, () =>
          k.reel(a ?? 0, e * d, dir, x, 0, 100, 118),
        );
      } else {
        k.fade(1 - m.p * 2, () => k.char(c.a, x, 0, 100));
        k.fade(m.p * 2 - 1, () => k.char(c.b, x, 0, 100));
      }
    });
  },
};
/** 換掉的那幾格各自進出：each(舊的, 新的, 自己的進度) */
function swapping(
  k: Kit,
  m: Parameters<Style['paint']>[1],
  each: (c: { a: string; b: string; x: number }, p: number) => void,
  overlap = 0.35,
) {
  const cells = k.cells(m);
  const spots = k.layout(cells, inOut(m.p));
  cells.forEach((c, i) => {
    const { x } = spots[i]!;
    if (c.a === c.b) k.char(c.a, x, 0, 100);
    else each({ ...c, x }, stagger(m.p, i, cells.length, overlap));
  });
}
const drop: Style = {
  open: true,
  size: (k) => [k.widest(), 150],
  paint(k, m) {
    swapping(k, m, ({ a, b, x }, p) => {
      const o = span(p, 0, 0.45);
      k.fade(1 - o, () =>
        k.at(x, o * o * 70, 1, 1, o * 0.35, () => {
          k.char(a, 0, 0, 100);
        }),
      );
      const n = span(p, 0.25, 1);
      k.fade(n * 4, () => k.char(b, x, (k.setup.ease(n) - 1) * 80, 100));
    });
  },
};
const push: Style = {
  open: true,
  size: tallLine,
  paint(k, m) {
    const dir = k.dir(m);
    swapping(
      k,
      m,
      ({ a, b, x }, p) => {
        const e = k.setup.ease(p);
        k.fade(1 - e * 1.3, () => k.char(a, x, -e * 90 * dir, 100 - 25 * clamp01(e)));
        k.fade(e * 1.3 - 0.3, () => k.char(b, x, (1 - e) * 90 * dir, 75 + 25 * clamp01(e)));
      },
      0.15,
    );
  },
};
const blur: Style = {
  open: true,
  size: (k) => [k.widest(), 150],
  paint(k, m) {
    const dir = k.dir(m);
    const show = (s: string, y: number, speed: number) => {
      const n = 9;
      if (speed < 0.02) {
        k.text(s, 0, y, 100);
        return;
      }
      /* 外框只給最清楚的那一個，不然會糊成一塊 */
      if (k.pass !== 'line')
        for (let i = n; i > 0; i--)
          k.fade(0.13, () => k.text(s, 0, y + (i / n) * 85 * speed * dir, 100));
      k.fade(1 - speed * 0.75, () => k.text(s, 0, y, 100));
    };
    if (m.p < 0.5) {
      const u = m.p * 2;
      k.fade(1 - u ** 4, () => show(m.from, -(u ** 3) * 60 * dir, u * u));
    } else {
      const u = 1 - (m.p - 0.5) * 2;
      k.fade(1 - u ** 4, () => show(m.to, u ** 3 * 60 * dir, u * u));
    }
  },
};
const pop: Style = {
  open: true,
  size: (k) => [k.widest() + 50, 170],
  paint(k, m) {
    const r = Math.max(k.widest() / 2, 50) + 12;
    const wave = span(m.p, 0.3, 1);
    if (wave > 0 && wave < 1)
      k.under(() =>
        k.fade((1 - wave) * 1.5, () => {
          k.arc(0, 0, lerp(r * 0.4, r, out3(wave)), 0, TAU, 7 * (1 - wave) + 1, k.look.accent);
          for (let i = 0; i < 10; i++) {
            const a = (TAU * i) / 10 + 0.3;
            const [c, s] = [Math.cos(a), Math.sin(a)];
            const [r0, r1] = [lerp(30, r + 10, out3(wave)), lerp(40, r + 24, out3(wave))];
            k.line(
              [
                [c * r0, s * r0],
                [c * r1, s * r1],
              ],
              5 * (1 - wave) + 0.5,
              k.look.accent,
            );
          }
        }),
      );
    if (m.p < 0.3) {
      const u = 1 - inOut(m.p / 0.3);
      k.fade(u * 3, () => k.at(0, 0, u, u, 0, () => k.text(m.from, 0, 0, 100)));
    } else {
      const s = overshoot(span(m.p, 0.3, 0.75));
      if (s > 0.01) k.at(0, 0, s, s, 0, () => k.text(m.to, 0, 0, 100));
    }
  },
};
const scramble: Style = {
  open: true,
  size: line,
  paint(k, m) {
    const cells = k.cells(m);
    const spots = k.layout(cells, inOut(m.p));
    const slot = Math.floor(m.t * 18);
    cells.forEach((c, i) => {
      const { x } = spots[i]!;
      const settle = 0.3 + (0.7 * (i + 1)) / cells.length;
      const digit = digitOf(c.b || c.a) !== null;
      if (m.p <= 0) k.char(c.a, x, 0, 100);
      else if (m.p >= settle || !digit) k.char(m.p < 0.3 && !digit ? c.a : c.b, x, 0, 100);
      else
        k.char(String(Math.floor(k.random(i, slot, m.index) * 10)), x, 0, 100, {
          color: k.look.accent,
        });
    });
  },
};
const retype: Style = {
  open: true,
  size: (k) => [k.widest() + 16, 118],
  paint(k, m) {
    const [a, b] = [[...m.from], [...m.to]];
    let same = 0;
    while (same < a.length && same < b.length && a[same] === b[same]) same++;
    if (same === a.length && same === b.length) same = 0;
    const [erase, write] = [a.length - same, b.length - same];
    const at = m.p * (erase + write);
    const s =
      m.p <= 0
        ? m.from
        : m.p >= 1
          ? m.to
          : at < erase
            ? a.slice(0, a.length - Math.floor(at + 1e-9)).join('')
            : b.slice(0, same + Math.floor(at - erase + 1e-9)).join('');
    const typing = m.p > 0 && m.p < 1;
    const left = -k.widest() / 2;
    k.text(s, left, 0, 100, { align: 'left' });
    if (typing || Math.floor(m.t * 2) % 2 === 0)
      k.once(() => k.box(left + k.width(s) + 5, -46, 7, 92, 2, k.look.accent));
  },
};
const strike: Style = {
  open: true,
  size: (k) => [k.widest() * 1.62 + 14, 130],
  paint(k, m) {
    const w = k.widest();
    const right = w * 0.31 + 7;
    /* 舊的縮小讓到左邊、劃掉；最後淡出，新的回到中間 */
    const cut = span(m.p, 0, 0.25);
    const move = inOut(span(m.p, 0.2, 0.45));
    const back = inOut(span(m.p, 0.82, 1));
    const s = lerp(1, 0.6, move);
    k.fade(1 - back, () =>
      k.at(-move * (w * 0.5 + 7), move * 8, s, s, 0, () => {
        k.text(m.from, 0, 0, 100, { color: mix(k.ink, '#808080', move * 0.7) });
        const half = k.width(m.from) / 2 + 8;
        if (cut > 0)
          k.once(() =>
            k.line(
              [
                [-half, 6],
                [-half + half * 2 * cut, 6 - 12 * cut],
              ],
              9,
              k.look.accent,
            ),
          );
      }),
    );
    const n = span(m.p, 0.4, 0.75);
    if (n > 0) {
      const q = m.p >= 1 ? 1 : overshoot(n);
      k.at(lerp(right, 0, back), 0, q, q, 0, () =>
        k.text(m.to, 0, 0, 100, { color: mix(k.look.accent, k.ink, back) }),
      );
    }
  },
};
const slash: Style = {
  open: true,
  size: (k) => [k.widest() + 60, 170],
  paint(k, m) {
    const w = k.widest() + 160;
    const tilt = -0.42;
    const cut = span(m.p, 0.12, 0.62);
    const half = (up: boolean) =>
      k.save(() => {
        const { ctx } = k;
        const s = up ? -1 : 1;
        ctx.translate(-s * cut * -26, s * out3(cut) * 14 + cut * cut * 34);
        ctx.rotate(tilt);
        ctx.beginPath();
        ctx.rect(-w, up ? -300 : 0, w * 2, 300);
        ctx.clip();
        ctx.rotate(-tilt + s * cut * 0.12);
        k.text(m.from, 0, 0, 100);
      });
    if (m.p < 0.12) k.text(m.from, 0, 0, 100);
    else
      k.fade(1.4 - cut * 1.4, () => {
        half(true);
        half(false);
      });
    const n = span(m.p, 0.5, 0.95);
    k.fade(n * 2, () => {
      const s = m.p >= 1 ? 1 : lerp(1.5, 1, out3(n));
      k.at(0, 0, s, s, 0, () => k.text(m.to, 0, 0, 100));
    });
    const f = span(m.p, 0.04, 0.34);
    if (f > 0 && f < 1)
      k.once(() =>
        k.at(0, 0, 1, 1, tilt, () => {
          const [a, b] = [span(f, 0.35, 1), span(f, 0, 0.45)];
          const L = w / 2;
          const { ctx } = k;
          for (const [t, c] of [
            [9, k.look.accent],
            [4, '#ffffff'],
          ] as const) {
            const [x0, x1] = [lerp(-L, L, a), lerp(-L, L, b)];
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.moveTo(x0, 0);
            ctx.lineTo((x0 + x1) / 2, -t);
            ctx.lineTo(x1, 0);
            ctx.lineTo((x0 + x1) / 2, t);
            ctx.fill();
          }
        }),
      );
  },
};
const glitch: Style = {
  open: true,
  size: (k) => [k.widest() + 40, 118],
  paint(k, m) {
    const env = m.p <= 0 || m.p >= 1 ? 0 : Math.sin(Math.PI * m.p);
    if (!env) {
      k.text(m.p >= 1 ? m.to : m.from, 0, 0, 100);
      return;
    }
    const slot = Math.floor(m.t * 20);
    const w = k.widest() + 200;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const s = k.random(i, slot, 1) < m.p ? m.to : m.from;
      const dx = (k.random(i, slot, 2) - 0.5) * 60 * env * (k.random(i, slot, 3) < 0.6 ? 1 : 0);
      const h = 130 / n;
      k.clip(-w / 2, -65 + i * h, w, h + 0.4, () => {
        k.once(() =>
          k.fade(0.85, () => {
            k.text(s, dx - 7 * env, 0, 100, { color: k.look.accent });
            k.text(s, dx + 7 * env, 0, 100, { color: '#35d6ff' });
          }),
        );
        k.text(s, dx, 0, 100);
      });
    }
  },
};
/** 把字變成一顆一顆的位置（同一個字串只算一次） */
function points(k: Kit, s: string): Float32Array {
  const key = `points:${s}`;
  const hit = k.memo.get(key) as Float32Array | undefined;
  if (hit) return hit;
  const W = Math.ceil(k.width(s) + 20);
  const H = 140;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d', { willReadFrequently: true }) as Ctx;
  const inner = new Kit(ctx, k.setup, k.memo);
  ctx.translate(W / 2, H / 2);
  inner.text(s, 0, 0, 100, { color: '#000000' });
  const px = ctx.getImageData(0, 0, W, H).data;
  const list: [number, number][] = [];
  const step = 4;
  for (let y = 2; y < H; y += step)
    for (let x = 2; x < W; x += step)
      if (px[(y * W + x) * 4 + 3]! > 120) list.push([x - W / 2, y - H / 2]);
  /* 打亂順序，飛的時候才不會整片平移 */
  list
    .map((p, i) => ({ p, r: k.random(i, 7) }))
    .sort((a, b) => a.r - b.r)
    .forEach(({ p }, i) => {
      list[i] = p;
    });
  const out = new Float32Array(list.flat());
  k.memo.set(key, out);
  return out;
}
const particle: Style = {
  open: true,
  size: (k) => [k.widest() + 90, 190],
  paint(k, m) {
    if (m.p <= 0 || m.p >= 1) {
      k.text(m.p >= 1 ? m.to : m.from, 0, 0, 100);
      return;
    }
    k.once(() => {
      const [a, b] = [points(k, m.from), points(k, m.to)];
      const n = Math.max(a.length, b.length) / 2;
      const env = Math.sin(Math.PI * m.p);
      const { ctx } = k;
      if (!a.length || !b.length) return;
      for (let i = 0; i < n; i++) {
        const [p, q] = [(i * 2) % a.length, (i * 2) % b.length];
        const e = inOut(span(m.p, k.random(i, 1) * 0.3, 0.7 + k.random(i, 2) * 0.3));
        const turn = k.random(i, 3) * TAU;
        const far = env * (12 + 46 * k.random(i, 4));
        ctx.fillStyle = k.random(i, 5) < 0.22 ? k.look.accent : k.ink;
        const r = lerp(4.6, 2.6, env);
        ctx.fillRect(
          lerp(a[p]!, b[q]!, e) + Math.cos(turn + m.p * 3) * far - r / 2,
          lerp(a[p + 1]!, b[q + 1]!, e) + Math.sin(turn + m.p * 3) * far - r / 2,
          r,
          r,
        );
      }
    });
  },
};
export const TYPE = {
  count,
  roll,
  drop,
  push,
  blur,
  pop,
  scramble,
  retype,
  strike,
  slash,
  glitch,
  particle,
} satisfies Record<string, Style>;
