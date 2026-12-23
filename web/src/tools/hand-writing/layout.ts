/** 字排在哪裡、什麼時候寫。量字寬由外面給，所以在 Node 也能測 */
import type { HandDoc } from './model';

export interface Slot {
  char: string;
  /** 字框的中心與大小 */
  x: number;
  y: number;
  w: number;
  /** 直書時要轉 90 度的標點 */
  turn: boolean;
  /** 直書時移到右上角的標點 */
  nudge: boolean;
  /** 這個字之前停多久（秒） */
  wait: number;
  /** 沒有墨（空白） */
  blank: boolean;
  /** 歪斜（弧度）、縮放 */
  tilt: number;
  scale: number;
}
export interface Sheet {
  width: number;
  height: number;
  /** 全部的行加起來多高 */
  tall: number;
  slots: Slot[];
}
const STOP = /[。！？!?.…；;]/;
const COMMA = /[，、,：:—]/;
const TURN = /[「」『』（）()《》〈〉【】［］[\]〔〕…—－\-–~～ー〜：；:;]/;
const NUDGE = /[，、。．]/;
/** 不可以在行首的標點 */
const NO_HEAD = /[，、。．！？!?」』）)》〉】：；…ー]/;

const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function layout(d: HandDoc, measure: (char: string) => number): Sheet {
  const { size } = d;
  const vertical = d.writing === 'v';
  const gap = (size * d.letterGap) / 100;
  const pitch = size * (1 + d.lineGap / 100);
  const limit = d.fit ? Number.POSITIVE_INFINITY : (vertical ? d.height : d.width) - d.margin * 2;
  const long = (c: string) => (vertical ? (/\s/.test(c) ? size * 0.5 : size) : measure(c));
  const rows: { char: string; w: number }[][] = [];
  for (const raw of d.text.split('\n')) {
    let row: { char: string; w: number }[] = [];
    let used = 0;
    for (const char of Array.from(raw)) {
      const w = long(char);
      if (row.length && used + w > limit && !NO_HEAD.test(char)) {
        rows.push(row);
        [row, used] = [[], 0];
      }
      row.push({ char, w });
      used += w + gap;
    }
    rows.push(row);
  }
  const lengths = rows.map((r) => r.reduce((a, c) => a + c.w + gap, 0) - (r.length ? gap : 0));
  const main = Math.max(size, ...lengths);
  const cross = size + pitch * (rows.length - 1);
  const width = d.fit
    ? Math.min(1920, Math.round((vertical ? cross : main) + d.margin * 2))
    : d.width;
  const height = d.fit
    ? Math.min(1920, Math.round((vertical ? main : cross) + d.margin * 2))
    : d.height;
  const [wide, tall] = vertical ? [cross, main] : [main, cross];
  const [left, top] = [(width - wide) / 2, (height - tall) / 2];
  const slots: Slot[] = [];
  let wait = 0;
  rows.forEach((row, r) => {
    let at = (main - lengths[r]!) * (d.align === 'start' ? 0 : d.align === 'center' ? 0.5 : 1);
    for (const { char, w } of row) {
      const k = d.wobble / 100;
      const n = d.seed * 13 + slots.length;
      const c = r * pitch + size / 2;
      const shift = (hash(n) - 0.5) * size * 0.16 * k;
      slots.push({
        char,
        x: vertical ? left + wide - c + shift : left + at + w / 2,
        y: vertical ? top + at + w / 2 : top + c + shift,
        w,
        turn: vertical && TURN.test(char),
        nudge: vertical && NUDGE.test(char),
        wait,
        blank: /\s/.test(char),
        tilt: (hash(n + 0.37) - 0.5) * 0.3 * k,
        scale: 1 + (hash(n + 0.71) - 0.5) * 0.3 * k,
      });
      at += w + gap;
      wait = STOP.test(char) ? d.pause : COMMA.test(char) ? d.pause * 0.6 : 0;
    }
    if (row.length) wait = Math.max(wait, d.pause * 0.6);
  });
  return { width, height, tall, slots };
}
/** 每個字開始與結束的時間；length 是筆畫總長（字框的倍數） */
export function schedule(
  d: Pick<HandDoc, 'pace' | 'lead'>,
  slots: readonly { wait: number; blank: boolean; length: number }[],
): { times: { from: number; to: number }[]; end: number } {
  let t = d.lead;
  const inked = slots.filter((s) => !s.blank);
  /* 筆畫多的字寫得久；全部平均起來是 pace */
  const weight = (s: { length: number }) => 0.35 + Math.min(6, s.length) / 4;
  const mean = inked.reduce((a, s) => a + weight(s), 0) / Math.max(1, inked.length) || 1;
  const times = slots.map((s) => {
    t += s.wait;
    const from = t;
    t += s.blank ? d.pace * 0.3 : (d.pace * weight(s)) / mean;
    const to = t;
    t += s.blank ? 0 : d.pace * 0.12;
    return { from, to };
  });
  return { times, end: t };
}
