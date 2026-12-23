/** 儀表：倒數圓環、進度條、圓環、指針、碼表、刻度尺、旋鈕、長條、折線 */
import { mix } from '@/core/vector/kit';
import type { Moment } from '../timeline';
import { parseValue } from '../values';
import { clamp01, inOut, type Kit, lerp, out3, overshoot, type Style, span, TAU } from './kit';
import { running } from './type';

const TOP = -Math.PI / 2;
/** 變少時，扣掉的那一段先留著、慢半拍才縮 */
const trail = (k: Kit, m: Moment) => {
  const now = k.frac(k.value(m));
  const from = k.frac(k.num(m.index));
  const to = k.frac(k.num(m.index + 1));
  return { now, ghost: from > to ? Math.max(now, lerp(from, to, inOut(span(m.p, 0.45, 1)))) : now };
};
const pale = (k: Kit) => mix(k.look.accent, '#ffffff', 0.62);

const countdown: Style = {
  size: () => [220, 220],
  paint(k, m) {
    k.dot(0, 0, 96, k.look.plate);
    k.arc(0, 0, 96, 0, TAU, 14, k.shade(0.16));
    k.arc(0, 0, 96, TOP, TOP + TAU * m.stay, 14, k.look.accent);
    const show = (s: string, size: number, o: number) =>
      k.fade(o, () => k.fitText(s, 0, 0, size, 150));
    if (m.p >= 1) show(m.to, 100, 1);
    else {
      const o = span(m.p, 0, 0.4);
      show(m.from, 100 * (1 - o * 0.4), 1 - o);
      const n = span(m.p, 0.3, 1);
      show(m.to, 100 * lerp(1.7, 1, overshoot(n)), n * 2);
    }
  },
};
const progress: Style = {
  size: () => [420, 128],
  paint(k, m) {
    const w = 400;
    const { now, ghost } = trail(k, m);
    const s = running(k, m);
    /* 數字跟著進度走，兩端不超出 */
    const half = Math.min(w / 2, k.width(s, 66) / 2);
    const x = Math.min(w / 2 - half, Math.max(-w / 2 + half, -w / 2 + w * now));
    k.fitText(s, x, -26, 66, w, { outline: true });
    const [y, h] = [18, 30];
    if (k.look.line) k.box(-w / 2 - 4, y - 4, w + 8, h + 8, h, k.look.line);
    k.box(-w / 2, y, w, h, h / 2, k.look.plate);
    k.save(() => {
      const { ctx } = k;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 4, y + 4, w - 8, h - 8, h / 2);
      ctx.clip();
      ctx.fillStyle = pale(k);
      ctx.fillRect(-w / 2, y, w * ghost, h);
      ctx.fillStyle = k.look.accent;
      ctx.fillRect(-w / 2, y, w * now, h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-w / 2, y + 7, w * now, 5);
    });
  },
};
const ring: Style = {
  size: () => [230, 230],
  paint(k, m) {
    const { now, ghost } = trail(k, m);
    k.dot(0, 0, 112, k.look.plate);
    k.arc(0, 0, 92, 0, TAU, 18, k.shade(0.16));
    if (ghost > now) k.arc(0, 0, 92, TOP, TOP + TAU * ghost, 18, pale(k));
    if (now > 0) k.arc(0, 0, 92, TOP, TOP + TAU * now, 18, k.look.accent);
    k.fitText(running(k, m), 0, 0, 78, 146);
  },
};
const gauge: Style = {
  size: () => [252, 252],
  paint(k, m) {
    k.at(0, 0, 1, 1, 0, () => {
      const [a0, a1] = [Math.PI * 0.8, Math.PI * 2.2];
      const v = clamp01(k.value(m) / Math.max(1e-9, k.setup.max));
      k.dot(0, 0, 122, k.look.plate);
      k.arc(0, 0, 98, a0, a1, 10, k.shade(0.16));
      /* 最後兩成是危險區 */
      k.arc(0, 0, 98, lerp(a0, a1, 0.8), a1, 10, k.look.accent);
      for (let i = 0; i <= 20; i++) {
        const a = lerp(a0, a1, i / 20);
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const r = i % 5 ? 80 : 72;
        k.line(
          [
            [c * r, s * r],
            [c * 86, s * 86],
          ],
          i % 5 ? 2 : 4,
          k.faint(i % 5 ? 0.45 : 0.9),
        );
      }
      /* 剛停下來時晃一下 */
      const shake =
        m.since >= 0
          ? Math.sin(m.since * 30) * Math.exp(-m.since * 7) * 0.03 * clamp01(2 - m.since * 2.5)
          : 0;
      const a = lerp(a0, a1, clamp01(v)) + shake * (m.from === m.to ? 0 : 1);
      const { ctx } = k;
      k.at(0, 0, 1, 1, a, () => {
        ctx.fillStyle = k.look.accent;
        ctx.beginPath();
        ctx.moveTo(-18, -6);
        ctx.lineTo(82, -1.6);
        ctx.lineTo(82, 1.6);
        ctx.lineTo(-18, 6);
        ctx.fill();
      });
      k.dot(0, 0, 12, k.look.ink);
      k.fitText(running(k, m), 0, 70, 52, 110);
    });
  },
};
const watch: Style = {
  size: () => [226, 262],
  paint(k, m) {
    k.at(0, 18, 1, 1, 0, () => {
      const body = k.shade(0.24);
      k.box(-13, -140, 26, 34, 6, body);
      k.at(0, 0, 1, 1, 0.72, () => k.box(-8, -124, 16, 24, 5, body));
      k.dot(0, 0, 110, body);
      k.dot(0, 0, 97, k.look.plate);
      for (let i = 0; i < 60; i++) {
        const a = (TAU * i) / 60;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const r = i % 5 ? 88 : 80;
        k.line(
          [
            [c * r, s * r],
            [c * 92, s * 92],
          ],
          i % 5 ? 1.5 : 4,
          k.faint(i % 5 ? 0.4 : 0.9),
        );
      }
      const v = k.value(m);
      /* 時間一圈 60 秒；一般的數字一圈是滿格 */
      const turn = parseValue(m.to)?.colons ? v / 60 : v / Math.max(1e-9, k.setup.max);
      const a = TOP + TAU * turn;
      if (Math.abs(turn) > 1e-6)
        k.fade(0.25, () => {
          const { ctx } = k;
          ctx.fillStyle = k.look.accent;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 76, TOP, turn >= 1 ? TOP + TAU : a);
          ctx.fill();
        });
      k.fitText(running(k, m), 0, 46, 42, 120);
      k.line(
        [
          [-Math.cos(a) * 16, -Math.sin(a) * 16],
          [Math.cos(a) * 78, Math.sin(a) * 78],
        ],
        6,
        k.look.accent,
      );
      k.dot(0, 0, 9, k.look.accent);
    });
  },
};
/** 好讀的刻度：1、2、5 × 10 的次方 */
export const niceStep = (range: number, parts: number): number => {
  const raw = Math.max(1e-6, range / parts);
  const p = 10 ** Math.floor(Math.log10(raw) + 1e-9);
  return [1, 2, 5, 10].find((q) => q * p >= raw - 1e-9)! * p;
};
const ruler: Style = {
  size: () => [420, 176],
  paint(k, m) {
    const w = 410;
    const v = k.value(m);
    const known = k.nums.filter((n) => n !== null);
    const range = Math.max(...known, 0) - Math.min(...known, Number.POSITIVE_INFINITY);
    const step = niceStep(Number.isFinite(range) && range > 0 ? range : 10, 30);
    const px = 13 / step;
    k.fitText(running(k, m), 0, -48, 74, w, { outline: true });
    k.box(-w / 2, 0, w, 84, 12, k.look.plate);
    k.clip(-w / 2 + 6, 0, w - 12, 84, () => {
      const i0 = Math.floor((v - w / 2 / px) / step);
      const i1 = Math.ceil((v + w / 2 / px) / step);
      for (let i = i0; i <= i1; i++) {
        const x = (i * step - v) * px;
        const o = 1 - (Math.abs(x) / (w / 2)) ** 2;
        const big = i % 10 === 0;
        k.fade(o, () => {
          k.line(
            [
              [x, 6],
              [x, big ? 40 : i % 5 ? 20 : 30],
            ],
            big ? 4 : 2.5,
            k.faint(big ? 1 : 0.6),
          );
          if (big) k.text(String(Number((i * step).toFixed(6))), x, 60, 25);
        });
      }
    });
    const { ctx } = k;
    ctx.fillStyle = k.look.accent;
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.lineTo(2.5, 6);
    ctx.lineTo(2.5, 46);
    ctx.lineTo(-2.5, 46);
    ctx.lineTo(-2.5, 6);
    ctx.fill();
  },
};
const dial: Style = {
  size: () => [250, 250],
  paint(k, m) {
    const [a0, a1] = [Math.PI * 0.75, Math.PI * 2.25];
    const v = k.frac(k.value(m));
    const a = lerp(a0, a1, v);
    k.dot(0, 0, 122, k.shade(-0.35));
    for (let i = 0; i <= 24; i++) {
      const t = lerp(a0, a1, i / 24);
      const on = i / 24 <= v + 1e-6 && v > 0;
      k.dot(
        Math.cos(t) * 106,
        Math.sin(t) * 106,
        i % 6 ? 3.5 : 5.5,
        on ? k.look.accent : k.faint(0.35),
      );
    }
    /* 有齒的旋鈕，轉的時候看得出來 */
    k.at(0, 0, 1, 1, a, () => {
      const { ctx } = k;
      ctx.fillStyle = k.shade(0.14);
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const t = (TAU * i) / 72;
        const r = 86 + Math.cos(t * 18) * 3.5;
        ctx.lineTo(Math.cos(t) * r, Math.sin(t) * r);
      }
      ctx.fill();
      k.dot(0, 0, 74, k.look.plate);
      k.box(56, -4.5, 26, 9, 4.5, k.look.accent);
    });
    k.fitText(running(k, m), 0, 0, 58, 98);
  },
};

/** 走勢：到目前為止的每一個數字 */
const chartRange = (k: Kit) => {
  const list = k.nums.map((n) => n ?? 0);
  return { top: Math.max(1e-9, ...list), low: Math.min(0, ...list) };
};
const bars: Style = {
  size: (k) => [Math.max(170, k.values.length * 78), 220],
  paint(k, m) {
    const n = k.values.length;
    const W = Math.max(170, n * 78);
    const each = Math.min(78, W / n);
    const { top, low } = chartRange(k);
    const h = (v: number) => ((v - Math.min(0, low)) / (top - Math.min(0, low))) * 150;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + (W - each * n) / 2 + each * (i + 0.5);
      const e = i <= m.index ? 1 : i === m.index + 1 ? (m.p >= 1 ? 1 : k.setup.ease(m.p)) : 0;
      const now = i === m.index + (m.p > 0 ? 1 : 0);
      k.box(x - each * 0.34, 102, each * 0.68, 5, 2, k.look.plate);
      if (e <= 0) continue;
      const bh = Math.max(3, h(k.num(i)) * e);
      if (k.look.line)
        k.box(x - each * 0.34 - 3, 99 - bh, each * 0.68 + 6, bh + 5, 10, k.look.line);
      k.box(x - each * 0.34, 102 - bh, each * 0.68, bh, 8, now ? k.look.accent : k.look.ink);
      const s = i === m.index + 1 && m.p < 1 ? running(k, m) : k.values[i]!;
      k.fade(e * 1.5, () => k.fitText(s, x, 102 - bh - 24, 34, each * 0.96, { outline: true }));
    }
  },
};
const spark: Style = {
  size: () => [430, 220],
  paint(k, m) {
    const n = k.values.length;
    const { top } = chartRange(k);
    const low = Math.min(...k.nums.map((v) => v ?? 0));
    const flat = top - low < 1e-9;
    const at = (i: number): readonly [number, number] => [
      -190 + (300 * i) / Math.max(1, n - 1),
      flat ? 20 : 90 - ((k.num(i) - low) / (top - low)) * 140,
    ];
    const pts: (readonly [number, number])[] = [];
    for (let i = 0; i <= m.index; i++) pts.push(at(i));
    const [a, b] = [at(m.index), at(m.index + 1)];
    const e = m.p >= 1 ? 1 : inOut(m.p);
    const head = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)] as const;
    if (m.p > 0) pts.push(head);
    const { ctx } = k;
    k.fade(0.28, () => {
      ctx.fillStyle = k.look.accent;
      ctx.beginPath();
      ctx.moveTo(pts[0]![0], 104);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(head[0], 104);
      ctx.fill();
    });
    if (k.look.line) k.line(pts, 14, k.look.line);
    k.line(pts, 8, k.look.accent);
    pts.slice(0, -1).forEach(([x, y]) => {
      k.dot(x, y, 6, k.look.ink);
    });
    const pulse = m.since >= 0 ? 1 - clamp01(m.since / 0.6) : 0;
    if (pulse > 0) k.fade(pulse, () => k.dot(head[0], head[1], 12 + 18 * out3(1 - pulse), pale(k)));
    k.dot(head[0], head[1], 12, k.look.ink);
    k.dot(head[0], head[1], 7, k.look.accent);
    const s = running(k, m);
    const w = Math.min(96, k.width(s, 54));
    k.fitText(s, Math.min(212 - w / 2, head[0] + 22 + w / 2), Math.max(-78, head[1] - 34), 54, 96, {
      outline: true,
    });
  },
};
export const METERS = {
  countdown,
  progress,
  ring,
  gauge,
  watch,
  ruler,
  dial,
  bars,
  spark,
} satisfies Record<string, Style>;
