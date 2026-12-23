/** 牌子與面板：翻牌、里程表、拉霸、七段顯示器、點陣燈、比分板、電梯、日曆、加減鈕 */
import { alpha } from '@/core/vector/kit';
import { digitOf, halfWidth, parseValue } from '../values';
import { clamp01, inOut, type Kit, lerp, mod, reelSteps, type Style, span, stagger } from './kit';

/* ---------- 翻牌 ---------- */
/** 一張翻牌：中間那條線以上往下翻。a → b，u＝0～1 */
function leaf(k: Kit, a: string, b: string, u: number, w: number, h: number, size: number): void {
  const card = (s: string) => {
    k.box(-w / 2, -h / 2, w, h, w * 0.1, k.look.plate);
    k.fitText(s, 0, 0, size, w * 0.92);
  };
  const half = (s: string, top: boolean) =>
    k.clip(-w / 2 - 1, top ? -h / 2 - 1 : 0, w + 2, h / 2 + 1, () => card(s));
  if (u <= 0 || u >= 1 || a === b) card(u >= 1 ? b : a);
  else {
    half(b, true);
    half(a, false);
    const shadow = (top: boolean, o: number) =>
      k.clip(-w / 2, top ? -h / 2 : 0, w, h / 2, () =>
        k.box(-w / 2, -h / 2, w, h, w * 0.1, `rgba(0,0,0,${o.toFixed(3)})`),
      );
    const c = Math.cos(Math.PI * u);
    if (u < 0.5) {
      shadow(true, 0.35 * c);
      k.at(0, 0, 1, Math.max(0.001, c), 0, () => {
        half(a, true);
        shadow(true, 0.45 * (1 - c));
      });
    } else {
      shadow(false, 0.35 * (1 + c));
      k.at(0, 0, 1, Math.max(0.001, -c), 0, () => {
        half(b, false);
        shadow(false, 0.25 * (1 + c));
      });
    }
  }
  /* 中間的縫與兩邊的軸 */
  k.box(-w / 2, -h * 0.012, w, h * 0.024, 0, 'rgba(0,0,0,0.5)');
  for (const s of [-1, 1])
    k.box(
      s * (w / 2 - w * 0.03) - w * 0.03,
      -h * 0.05,
      w * 0.06,
      h * 0.1,
      w * 0.02,
      k.shade(-0.45),
    );
}
const CARD = { w: 84, h: 128, gap: 8 };
const cardWidth = (k: Kit, c: string) =>
  !c ? 0 : /[:.,]/.test(c) ? 34 : k.charWidth(c) > 90 ? 120 : CARD.w + CARD.gap;
const flipWidth = (k: Kit, s: string) => [...halfWidth(s)].reduce((w, c) => w + cardWidth(k, c), 0);
const flip: Style = {
  size: (k) => [k.span((c) => cardWidth(k, c)), CARD.h + 4],
  paint(k, m) {
    const cells = k.cells(m);
    const w = cells.map((c) => cardWidth(k, c.b || c.a));
    /* 位數不一樣時，多的牌子淡進淡出，整排慢慢移到中間 */
    const wide = lerp(flipWidth(k, m.from), flipWidth(k, m.to), inOut(m.p));
    let x = wide / 2 - w.reduce((s, v) => s + v, 0);
    cells.forEach((c, i) => {
      const mid = x + w[i]! / 2;
      x += w[i]!;
      const seen = lerp(c.a ? 1 : 0, c.b ? 1 : 0, clamp01(m.p * 2));
      if (/[:.,]/.test(c.a || c.b)) {
        k.fade(seen, () => k.char(c.b || c.a, mid, 0, 92, { outline: true }));
        return;
      }
      const card = () => {
        const [a, b] = [digitOf(c.a), digitOf(c.b)];
        const cw = w[i]! - CARD.gap;
        const p = stagger(m.p, cells.length - 1 - i, cells.length, 0.1);
        if (a !== null && b !== null && a !== b) {
          /* 一張一張翻過去；太多張就直接翻到 */
          const dir = k.dir(m);
          const all = reelSteps(a, b, dir);
          const n = all <= 5 ? all : 1;
          const at = clamp01(n > 1 ? inOut(p) : p) * n;
          const j = Math.min(n - 1, Math.floor(at));
          const name = (q: number) => String(n === 1 ? (q ? b : a) : mod(a + dir * q, 10));
          leaf(k, name(j), name(j + 1), at - j, cw, CARD.h, 100);
        } else leaf(k, c.a, c.b, p, cw, CARD.h, 100);
      };
      k.fade(seen, () => k.at(mid, 0, 1, 1, 0, card));
    });
  },
};

/* ---------- 里程表、拉霸 ---------- */
const drum = (k: Kit, x: number, w: number, h: number, fill: string, paint: () => void) => {
  k.box(x - w / 2, -h / 2, w, h, 6, fill);
  k.clip(x - w / 2, -h / 2, w, h, paint);
  /* 上下暗一點，看起來是圓的 */
  const { ctx } = k;
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.5)');
  g.addColorStop(0.3, 'rgba(0,0,0,0)');
  g.addColorStop(0.7, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(x - w / 2, -h / 2, w, h);
};
const odometerShape = (k: Kit) => {
  const parsed = k.values.map(parseValue);
  const known = parsed.filter((p) => p !== null);
  const decimals = Math.max(0, ...known.map((p) => p.decimals));
  const int = Math.max(
    2,
    ...known.map((p) => String(Math.floor(Math.abs(p.value))).length),
    ...known.map((p) => (p.colons ? 0 : p.pad)),
  );
  const last = known.at(-1);
  const minus = known.some((p) => p.value < 0);
  return { decimals, int, minus, prefix: last?.prefix ?? '', suffix: last?.suffix ?? '' };
};
const odometer: Style = {
  size(k) {
    const s = odometerShape(k);
    return [
      (s.int + s.decimals) * 78 +
        20 +
        k.width(`${s.prefix}${s.minus ? '-' : ''}${s.suffix}`, 70) +
        16,
      142,
    ];
  },
  paint(k, m) {
    const s = odometerShape(k);
    const n = s.int + s.decimals;
    const w = n * 78 + 20;
    const now = k.value(m);
    const v = Math.abs(now) * 10 ** s.decimals;
    const before = `${s.prefix}${s.minus ? '-' : ''}`;
    const pre = k.width(before, 70) + (before ? 8 : 0);
    const post = k.width(s.suffix, 70) + (s.suffix ? 8 : 0);
    const shift = (pre - post) / 2;
    if (before)
      k.text(now < 0 ? before : s.prefix, shift - w / 2 - 8, 0, 70, {
        outline: true,
        align: 'right',
      });
    if (s.suffix) k.text(s.suffix, shift + w / 2 + post / 2, 0, 70, { outline: true });
    k.at(shift, 0, 1, 1, 0, () => {
      k.box(-w / 2, -71, w, 142, 14, k.shade(-0.4));
      for (let i = 0; i < n; i++) {
        const place = 10 ** i;
        const whole = Math.floor(v / place + 1e-9);
        /* 右邊那格從 9 轉到 0 的時候，這一格才跟著轉 */
        const turn = i === 0 ? v - Math.floor(v + 1e-9) : Math.max(0, mod(v, place) - (place - 1));
        const x = w / 2 - 10 - 78 * (i + 0.5);
        const tail = s.decimals ? i < s.decimals : i === 0;
        drum(k, x, 72, 122, tail ? k.look.accent : k.look.plate, () =>
          k.reel(mod(whole, 10), Math.max(0, turn), 1, x, 0, 92, 122, { step: 112, soft: false }),
        );
      }
    });
  },
};
const slot: Style = {
  size: (k) => [k.span(() => 1) * 88 + 40, 168],
  paint(k, m) {
    const cells = k.cells(m);
    const n = k.span(() => 1);
    const W = n * 88 + 36;
    const win = m.done && m.since < 0.9 && Math.floor(m.since * 8) % 2 === 0;
    k.box(-W / 2, -82, W, 164, 26, win ? k.look.accent : k.shade(0.2));
    k.box(-W / 2 + 9, -73, W - 18, 146, 18, k.shade(-0.35));
    const off = n - cells.length;
    for (let i = 0; i < n; i++) {
      const c = cells[i - off] ?? { a: '', b: '' };
      const x = -W / 2 + 18 + 88 * (i + 0.5);
      const [a, b] = [digitOf(c.a), digitOf(c.b)];
      drum(k, x, 80, 128, k.look.plate, () => {
        if (a === null && b === null) {
          k.char(m.p < 0.5 ? c.a : c.b, x, 0, 92);
          return;
        }
        /* 左邊的先停 */
        const stop = lerp(0.55, 1, n < 2 ? 1 : i / (n - 1));
        const u = clamp01(m.p / stop);
        const total = 10 * (2 + i) + reelSteps(a ?? 0, b ?? 0, -1);
        const e = u >= 1 ? 1 : 1 - (1 - u) ** 2.4;
        const pos = e * total;
        const fast = u > 0 && u < 1 ? clamp01((1 - u) * 1.6) : 0;
        if (m.p <= 0 && a === null) return;
        if (m.p >= 1 && b === null) return;
        if (fast > 0.25)
          for (const d of [-0.3, 0.3])
            k.fade(0.3, () => k.reel(a ?? 0, pos + d, -1, x, 0, 92, 128, { step: 112 }));
        k.fade(1 - fast * 0.4, () => k.reel(a ?? 0, pos, -1, x, 0, 92, 128, { step: 112 }));
      });
    }
    /* 中線的三角 */
    for (const s of [-1, 1]) {
      const { ctx } = k;
      ctx.fillStyle = k.look.accent;
      ctx.beginPath();
      ctx.moveTo((s * W) / 2 - s * 20, 0);
      ctx.lineTo((s * W) / 2, -10);
      ctx.lineTo((s * W) / 2, 10);
      ctx.fill();
    }
  },
};

/* ---------- 七段顯示器 ---------- */
/** 上、右上、右下、下、左下、左上、中 */
const SEGMENTS: Record<string, string> = {
  '0': '1111110',
  '1': '0110000',
  '2': '1101101',
  '3': '1111001',
  '4': '0110011',
  '5': '1011011',
  '6': '1011111',
  '7': '1110010',
  '8': '1111111',
  '9': '1111011',
  '-': '0000001',
  '': '0000000',
  A: '1110111',
  B: '0011111',
  C: '1001110',
  D: '0111101',
  E: '1001111',
  F: '1000111',
  H: '0110111',
  L: '0001110',
  P: '1100111',
  U: '0111110',
};
const segmentsOf = (c: string): string | null => SEGMENTS[c.toUpperCase()] ?? null;
function segmentPath(k: Kit, i: number): void {
  const [w, h, t] = [50, 92, 11];
  const [x0, x1, y0, y1] = [-w / 2, w / 2, -h / 2, h / 2];
  const ends: readonly (readonly [number, number, number, number])[] = [
    [x0, y0, x1, y0],
    [x1, y0, x1, 0],
    [x1, 0, x1, y1],
    [x0, y1, x1, y1],
    [x0, 0, x0, y1],
    [x0, y0, x0, 0],
    [x0, 0, x1, 0],
  ];
  const [ax, ay, bx, by] = ends[i]!;
  const flat = ay === by;
  const g = 2.2;
  const { ctx } = k;
  ctx.beginPath();
  if (flat) {
    ctx.moveTo(ax + g, ay);
    ctx.lineTo(ax + g + t / 2, ay - t / 2);
    ctx.lineTo(bx - g - t / 2, ay - t / 2);
    ctx.lineTo(bx - g, ay);
    ctx.lineTo(bx - g - t / 2, ay + t / 2);
    ctx.lineTo(ax + g + t / 2, ay + t / 2);
  } else {
    ctx.moveTo(ax, ay + g);
    ctx.lineTo(ax + t / 2, ay + g + t / 2);
    ctx.lineTo(ax + t / 2, by - g - t / 2);
    ctx.lineTo(ax, by - g);
    ctx.lineTo(ax - t / 2, by - g - t / 2);
    ctx.lineTo(ax - t / 2, ay + g + t / 2);
  }
  ctx.closePath();
}
const lampWidth = (k: Kit, c: string) =>
  /[:.,]/.test(c) ? 26 : segmentsOf(c) !== null ? 76 : k.charWidth(c) * 0.8 + 10;
const segment: Style = {
  size: (k) => [k.span((c) => lampWidth(k, c)) + 44, 148],
  paint(k, m) {
    const cells = k.cells(m);
    const W = k.span((c) => lampWidth(k, c)) + 44;
    k.box(-W / 2, -74, W, 148, 16, k.look.plate);
    const w = cells.map((c) => lampWidth(k, c.b || c.a));
    let x = W / 2 - 22 - w.reduce((s, v) => s + v, 0);
    const { ctx } = k;
    const lamp = (mid: number, a: string, b: string) => {
      ctx.save();
      ctx.translate(mid, 0);
      ctx.transform(1, 0, -0.09, 1, 0, 0);
      for (let j = 0; j < 7; j++) {
        const u = span(m.p, j * 0.07, j * 0.07 + 0.5);
        let on = lerp(Number(a[j]), Number(b[j]), u);
        /* 換的那幾段閃一下 */
        if (a[j] !== b[j] && u > 0 && u < 1) on *= 0.55 + 0.45 * Math.cos(u * 26);
        ctx.fillStyle = k.faint(0.09);
        segmentPath(k, j);
        ctx.fill();
        k.fade(clamp01(on), () => {
          ctx.strokeStyle = alpha(k.ink, 0.22);
          ctx.lineWidth = 9;
          ctx.lineJoin = 'round';
          segmentPath(k, j);
          ctx.stroke();
          ctx.fillStyle = k.ink;
          ctx.fill();
        });
      }
      ctx.restore();
    };
    /* 左邊空著的位置也看得到沒亮的燈 */
    for (let gap = x - 38; gap - 38 >= -W / 2 + 21; gap -= 76)
      lamp(gap, SEGMENTS['']!, SEGMENTS['']!);
    cells.forEach((c, i) => {
      const mid = x + w[i]! / 2;
      x += w[i]!;
      const sign = c.b || c.a;
      if (/[:.,]/.test(sign)) {
        const o = c.a === c.b ? 1 : c.b ? m.p : 1 - m.p;
        k.fade(o, () => {
          for (const y of sign === ':' ? [-22, 22] : [46]) k.dot(mid, y, 7, k.ink);
        });
        return;
      }
      const [a, b] = [segmentsOf(c.a), segmentsOf(c.b)];
      if (a === null || b === null) {
        k.char(m.p < 0.5 ? c.a : c.b, mid, 0, 80);
        return;
      }
      lamp(mid, a, b);
    });
  },
};

/* ---------- 點陣燈 ---------- */
/** 5 × 7，一列一個數（最左邊是 16） */
const DOTS: Record<string, readonly number[]> = {
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [31, 2, 4, 2, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  '-': [0, 0, 0, 31, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '%': [24, 25, 2, 4, 8, 19, 3],
  '/': [0, 1, 2, 4, 8, 16, 0],
  $: [4, 15, 20, 14, 5, 30, 4],
  ':': [0, 4, 4, 0, 4, 4, 0],
  '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8],
  '': [0, 0, 0, 0, 0, 0, 0],
};
const PITCH = 15;
const dotWidth = (k: Kit, c: string) =>
  DOTS[c] ? PITCH * 6 : Math.ceil((k.charWidth(c) * 0.9) / PITCH + 1) * PITCH;
const dots: Style = {
  size: (k) => [k.span((c) => dotWidth(k, c)) + PITCH * 2, PITCH * 9],
  paint(k, m) {
    const cells = k.cells(m);
    const cols = Math.round(k.span((c) => dotWidth(k, c)) / PITCH) + 1;
    const W = (cols + 1) * PITCH;
    k.box(-W / 2, -PITCH * 4.5, W, PITCH * 9, 14, k.look.plate);
    const x0 = -((cols - 1) / 2) * PITCH;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < 7; r++) k.dot(x0 + c * PITCH, (r - 3) * PITCH, 5.4, k.faint(0.08));
    const w = cells.map((c) => Math.round(dotWidth(k, c.b || c.a) / PITCH));
    let col = cols - w.reduce((s, v) => s + v, 0);
    cells.forEach((c, i) => {
      const [a, b] = [DOTS[c.a], DOTS[c.b]];
      if (!a || !b) {
        const x = x0 + (col + w[i]! / 2 - 0.5) * PITCH;
        k.char(m.p < 0.5 ? c.a : c.b, x, 0, 90);
      } else
        for (let q = 0; q < 5; q++) {
          /* 一欄一欄從左掃過去 */
          const sweep = (i * 6 + q) / Math.max(1, cells.length * 6 - 2);
          const u = inOut(span(m.p, sweep * 0.65, sweep * 0.65 + 0.35));
          for (let r = 0; r < 7; r++) {
            const bit = (n: readonly number[]) => (n[r]! >> (4 - q)) & 1;
            const o = lerp(bit(a), bit(b), u);
            const edge = u > 0 && u < 1 ? 1 : 0;
            if (o > 0.02 || edge)
              k.dot(
                x0 + (col + q) * PITCH,
                (r - 3) * PITCH,
                6.2 * Math.max(o, edge * 0.55),
                edge ? k.look.accent : k.ink,
              );
          }
        }
      col += w[i]!;
    });
  },
};

/* ---------- 比分板 ---------- */
export const scoreParts = (s: string): [string, string | null] => {
  const m = /^\s*(.+?)\s*[:：|／/]\s*(.+?)\s*$/.exec(s);
  return m ? [m[1]!, m[2]!] : [s, null];
};
const score: Style = {
  ownCaption: true,
  size: () => [316, 188],
  paint(k, m) {
    const [a, b] = [scoreParts(m.from), scoreParts(m.to)];
    const two = a[1] !== null || b[1] !== null;
    const names = scoreParts(k.setup.caption);
    const W = two ? 316 : 170;
    k.box(-W / 2, -94, W, 188, 18, k.shade(-0.4));
    for (let i = 0; i < (two ? 2 : 1); i++) {
      const x = two ? (i ? 82 : -82) : 0;
      const [p, q] = [a[i] ?? '0', b[i] ?? '0'];
      const name = two ? names[i] : k.setup.caption;
      if (name) k.fitText(name, x, -72, 25, 130);
      k.at(x, 18, 1, 1, 0, () => leaf(k, p, q, p === q ? 0 : inOut(m.p), 126, 128, 104));
      /* 得分的那一邊下面亮一條 */
      if (p !== q) {
        const o = m.p < 1 ? inOut(m.p) : 1 - clamp01((m.since - 0.6) / 0.4);
        k.fade(o, () => k.box(x - 63 * o, 85, 126 * o, 5, 2, k.look.accent));
      }
    }
    if (two) for (const y of [-6, 42]) k.box(-6, y - 6, 12, 12, 3, k.look.accent);
  },
};

/* ---------- 電梯樓層 ---------- */
/** B2 是 -2；沒有 0 樓 */
export function floorOf(s: string): number | null {
  const m = /^\s*(b|-)?\s*(\d+)\s*(?:f|樓)?\s*$/i.exec(halfWidth(s));
  if (!m) return null;
  const n = Number(m[2]);
  return n ? (m[1] ? -n : n) : null;
}
export const floorName = (n: number): string => (n < 0 ? `B${-n}` : String(n));
/** 經過的樓層（最多 60 層，太遠就跳著走） */
export function floorsBetween(from: string, to: string): string[] {
  const [a, b] = [floorOf(from), floorOf(to)];
  if (a === null || b === null) return from === to ? [to] : [from, to];
  /* 拿掉 0 樓，變成連續的數 */
  const flat = (n: number) => (n > 0 ? n - 1 : n);
  const [x, y] = [flat(a), flat(b)];
  const total = Math.abs(y - x);
  const step = Math.max(1, Math.ceil(total / 60));
  const out: string[] = [];
  for (let i = 0; i < total; i += step) {
    const n = x + Math.sign(y - x) * i;
    out.push(floorName(n >= 0 ? n + 1 : n));
  }
  out.push(floorName(b));
  return out;
}
const elevator: Style = {
  size: () => [220, 190],
  paint(k, m) {
    k.box(-110, -95, 220, 190, 16, k.shade(0.22));
    k.box(-98, -83, 196, 166, 8, k.shade(-0.35));
    const floors = floorsBetween(m.from, m.to);
    const n = floors.length - 1;
    const moving = m.p > 0 && m.p < 1 && n > 0;
    const at = inOut(m.p) * n;
    const i = Math.min(Math.max(0, n - 1), Math.floor(at));
    const f = n ? span(at - i, 0.55, 1) : 0;
    const [x, y] = [floorOf(m.from), floorOf(m.to)];
    const up = (y ?? k.num(m.index + 1)) >= (x ?? k.num(m.index));
    k.clip(-98, -83, 196, 166, () => {
      const dir = up ? 1 : -1;
      const show = (s: string | undefined, dy: number) =>
        s !== undefined &&
        Math.abs(dy) < 150 &&
        k.fitText(s, 32, dy, 118, 118, { color: k.look.accent });
      show(floors[i], -inOut(f) * 150 * dir);
      if (f > 0) show(floors[i + 1], (1 - inOut(f)) * 150 * dir);
      /* 停著的時候上下兩個箭頭都暗著；動的時候一個接一個往上（下）跑 */
      const on = moving ? Math.min(1, m.p * 8, (1 - m.p) * 8) : 0;
      const arrow = (y: number, o: number, s: number) =>
        k.fade(o, () => {
          const { ctx } = k;
          ctx.fillStyle = k.look.accent;
          ctx.beginPath();
          ctx.moveTo(-64, y - 13 * s);
          ctx.lineTo(-46, y + 11 * s);
          ctx.lineTo(-82, y + 11 * s);
          ctx.fill();
        });
      for (const s of [1, -1]) arrow(-22 * s, 0.2 * (1 - on), s);
      for (let j = 0; j < 3 && moving; j++) {
        const run = mod(inOut(m.p) * Math.max(2, n) + (j + 0.5) / 3, 1);
        arrow((0.5 - run) * 120 * dir, Math.sin(Math.PI * run) * on, dir);
      }
    });
  },
};

/* ---------- 日曆 ---------- */
const calendar: Style = {
  ownCaption: true,
  size: () => [190, 236],
  paint(k, m) {
    const [w, h] = [170, 186];
    const page = (s: string) => {
      k.box(-w / 2, 0, w, h, 12, k.look.plate);
      k.save(() => {
        const { ctx } = k;
        ctx.beginPath();
        ctx.roundRect(-w / 2, 0, w, h, 12);
        ctx.clip();
        k.box(-w / 2, 0, w, 44, 0, k.look.accent);
        k.fitText(k.setup.caption, 0, 23, 25, w - 24, { color: '#ffffff' });
      });
      k.fitText(s, 0, 116, 104, w - 22);
    };
    k.at(0, -88, 1, 1, 0, () => {
      /* 底下還有幾張 */
      k.box(-w / 2 + 5, 6, w - 10, h + 6, 12, k.shade(-0.35));
      k.box(-w / 2 + 2, 3, w - 4, h + 2, 12, k.shade(-0.18));
      page(m.p > 0 ? m.to : m.from);
      if (m.p > 0 && m.p < 1) {
        /* 從右下角撕起來，往左下飄走 */
        const u = inOut(m.p);
        k.fade(1.6 - u * 1.8, () =>
          k.at(-w / 2 - u * 26, u * u * 90, 1 - u * 0.12, 1, 0, () => {
            const { ctx } = k;
            ctx.transform(1, 0.02 * u, -0.1 * u, 1, 0, 0);
            ctx.rotate(u * u * 0.9);
            ctx.translate(w / 2, 0);
            k.fade(0.3, () => k.box(-w / 2 + 6, 6, w, h, 12, '#000000'));
            page(m.from);
          }),
        );
      }
      for (const x of [-42, 42]) {
        k.dot(x, 14, 6, k.shade(-0.5));
        k.box(x - 4, -16, 8, 32, 4, '#c9c6cf');
      }
    });
  },
};

/* ---------- 加減鈕 ---------- */
const stepper: Style = {
  size: (k) => [k.widest() + 210, 122],
  paint(k, m) {
    const W = k.widest() + 206;
    const up = k.num(m.index + 1) >= k.num(m.index);
    k.box(-W / 2, -58, W, 116, 58, k.look.plate);
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 58);
      const hot = m.p > 0 && m.p < 1 && up === s > 0 ? Math.sin(Math.PI * clamp01(m.p * 1.4)) : 0;
      const q = 1 - hot * 0.12;
      k.dot(x, 0, 44 * q, k.faint(0.1));
      k.fade(hot, () => k.dot(x, 0, 44 * q, k.look.accent));
      k.line(
        [
          [x - 16 * q, 0],
          [x + 16 * q, 0],
        ],
        8,
        k.look.ink,
      );
      if (s > 0)
        k.line(
          [
            [x, -16 * q],
            [x, 16 * q],
          ],
          8,
          k.look.ink,
        );
    }
    const e = k.setup.ease(m.p);
    const dir = up ? 1 : -1;
    k.clip(-W / 2 + 104, -58, W - 208, 116, () => {
      if (m.from === m.to) k.text(m.to, 0, 0, 92);
      else {
        k.fade(1 - e, () => k.text(m.from, 0, -e * 100 * dir, 92));
        k.fade(e, () => k.text(m.to, 0, (1 - e) * 100 * dir, 92));
      }
    });
  },
};
export const BOARDS = {
  flip,
  odometer,
  slot,
  segment,
  dots,
  score,
  elevator,
  calendar,
  stepper,
} satisfies Record<string, Style>;
