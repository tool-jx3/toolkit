/** 板子上的字放在哪裡、指針什麼時候在哪裡（純計算） */
import { createRandom, type Pt } from '@/core/vector/kit';
import type { SpiritDoc } from './model';

export const W = 960;
export const H = 660;
export interface Mark {
  /** 字；整個詞的是 `[是]` */
  key: string;
  text: string;
  x: number;
  y: number;
  size: number;
  rotate: number;
}
const ZHUYIN = [
  'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑ',
  'ㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛ',
  'ㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦˊˇˋ˙',
];

export function rowsOf(d: Pick<SpiritDoc, 'letters' | 'custom'>): string[] {
  if (d.letters === 'latin') return ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ'];
  if (d.letters === 'zhuyin') return ZHUYIN;
  const seen = new Set<string>();
  return d.custom
    .normalize('NFC')
    .toUpperCase()
    .split('\n')
    .map((r) =>
      [...r]
        .filter((c) => c.trim() && c !== '[' && c !== ']' && !seen.has(c) && seen.add(c))
        .slice(0, 15)
        .join(''),
    )
    .filter(Boolean)
    .slice(0, 4);
}

export function layout(d: SpiritDoc): Mark[] {
  const rows = rowsOf(d);
  const out: Mark[] = [];
  const two = rows.length <= 2;
  const size = two ? 58 : rows.length === 3 ? 46 : 40;
  const gap = two ? 104 : rows.length === 3 ? 84 : 70;
  const top = two ? 226 : 196;
  /* 每一列排在同心的弧上，中間高、兩邊低 */
  rows.forEach((row, i) => {
    const chars = [...row];
    const r = 900;
    const cy = top + i * gap + r;
    const pitch = Math.min(two ? 62 : 56, 790 / Math.max(1, chars.length));
    chars.forEach((c, k) => {
      const a = ((k - (chars.length - 1) / 2) * pitch) / r;
      out.push({
        key: c,
        text: c,
        x: W / 2 + Math.sin(a) * r,
        y: cy - Math.cos(a) * r,
        size: Math.min(size, pitch * 0.94),
        rotate: (a * 180) / Math.PI,
      });
    });
  });
  if (d.digits)
    [...'1234567890'].forEach((c, k) => {
      out.push({ key: c, text: c, x: W / 2 + (k - 4.5) * 54, y: 506, size: 40, rotate: 0 });
    });
  const word = (t: string, x: number, y: number, s: number) => {
    const v = t.trim().toUpperCase();
    if (v) out.push({ key: `[${v}]`, text: v, x, y, size: s, rotate: 0 });
  };
  word(d.yes, 196, 98, 44);
  word(d.no, W - 196, 98, 44);
  word(d.bye, W / 2, 588, 40);
  return out;
}

export interface Step {
  /** 開始停在字上、離開的時間（秒） */
  from: number;
  to: number;
  key: string;
  text: string;
}
interface Leg {
  t0: number;
  t1: number;
  a: Pt;
  b: Pt;
  /** 彎的程度 */
  bend: number;
}
export interface Plan {
  legs: Leg[];
  steps: Step[];
  duration: number;
  /** 板子上沒有的字 */
  missing: string[];
}

/** 訊息拆成一個一個要指的東西；null 是停一下 */
export function parse(message: string): (string | null)[] {
  const out: (string | null)[] = [];
  const src = message.normalize('NFKC').toUpperCase();
  for (const m of src.matchAll(/\[[^\]\n]*\]|\s+|./gsu)) {
    const t = m[0];
    if (!t.trim()) out.push(null);
    else out.push(/^\[.*\]$/.test(t) ? `[${t.slice(1, -1).trim()}]` : t);
  }
  return out;
}

export function makePlan(d: SpiritDoc, marks = layout(d)): Plan {
  const r = createRandom(`spirit-${d.seed}-${d.message}`);
  const at = new Map(marks.map((m) => [m.key.normalize('NFKC'), m]));
  const legs: Leg[] = [];
  const steps: Step[] = [];
  const missing: string[] = [];
  const speed = 420 * (d.speed / 100);
  const hold = d.hold / 1000;
  const home: Pt = [W / 2, 430];
  let p: Pt = home;
  let t = 0.6;
  const go = (b: Pt, k = 1) => {
    const len = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const dur = Math.max(0.28, (len / speed) * k);
    legs.push({ t0: t, t1: t + dur, a: p, b, bend: r.signed() * Math.min(60, len * 0.18) });
    t += dur;
    p = b;
  };
  for (const key of parse(d.message)) {
    if (key === null) {
      t += hold * 0.8;
      continue;
    }
    const m = at.get(key);
    if (!m) {
      if (!missing.includes(key)) missing.push(key);
      continue;
    }
    const q: Pt = [m.x, m.y];
    /* 同一個字連兩次：先滑開再回來 */
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 4) go([p[0] + r.signed() * 50, p[1] + 58]);
    else if (r.next() * 100 < d.doubt) {
      const w = r.pick(marks);
      const k = r.range(0.35, 0.7);
      const part: Pt = [p[0] + (w.x - p[0]) * k, p[1] + (w.y - p[1]) * k];
      go(part, 1.25);
      t += r.range(0.15, 0.5);
    }
    go(q);
    steps.push({ from: t, to: t + hold, key: m.key, text: m.text });
    t += hold;
  }
  t += 0.5;
  go(home, 1.3);
  return { legs, steps, duration: Math.min(90, t + 0.6), missing };
}

/** 某個時間的位置（x、y、轉的角度） */
export function pointerAt(
  plan: Plan,
  d: Pick<SpiritDoc, 'shake' | 'seed'>,
  t: number,
): [number, number, number] {
  let x = W / 2;
  let y = 430;
  let turn = 0;
  for (const g of plan.legs) {
    if (t < g.t0) break;
    const k = Math.min(1, (t - g.t0) / (g.t1 - g.t0));
    const e = k * k * (3 - 2 * k);
    const [dx, dy] = [g.b[0] - g.a[0], g.b[1] - g.a[1]];
    const len = Math.hypot(dx, dy) || 1;
    const side = Math.sin(e * Math.PI) * g.bend;
    x = g.a[0] + dx * e - (dy / len) * side;
    y = g.a[1] + dy * e + (dx / len) * side;
    turn = Math.sin(e * Math.PI) * Math.max(-12, Math.min(12, dx * 0.03));
  }
  const s = d.shake / 100;
  const n = (a: number, b: number) => Math.sin(t * a + d.seed) * Math.sin(t * b + d.seed * 2.1);
  /* 首尾不抖，循環才接得起來 */
  const edge = Math.min(1, t / 0.4, Math.max(0, plan.duration - t) / 0.4);
  return [
    x + n(47, 31) * 7 * s * edge,
    y + n(53, 37) * 7 * s * edge,
    turn + n(29, 41) * 5 * s * edge,
  ];
}
/** 到這個時間拼出來的字 */
export const spelledAt = (plan: Plan, t: number): string =>
  plan.steps
    .filter((s) => t >= s.from + 0.1)
    .map((s) => s.text)
    .join(' ');
