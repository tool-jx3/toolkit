import { PICTURE_FONT, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  fitSize,
  line,
  linear,
  text as middleText,
  mix,
  radial,
  rect,
} from '@/core/vector/kit';
import type { Body, PagerDoc } from './model';
import { clipSeconds, GLYPHS, scramble, shownAt, TICKS, WAIT } from './rules';

/** y 是字的底線（`text` 的 y 是字的中線） */
const text: typeof middleText = (t, x, y, size, p) => middleText(t, x, y - size * 0.36, size, p);

export const W = 1200;
export const H = 760;
/** 亮面、機身、暗面、刻字 */
export const BODY: Record<Body, [string, string, string, string]> = {
  black: ['#4a4d55', '#24262b', '#0c0d10', '#9ba0aa'],
  ivory: ['#fbf4df', '#d9cfae', '#978c68', '#5d553c'],
  wine: ['#8d3440', '#541a24', '#24090e', '#d9a3a3'],
  brass: ['#f0d28a', '#b1863a', '#5f431a', '#3d2a0e'],
};
const FACE = { x: 60, y: 90, w: 1080, h: 610 };
const LCD = { x: 130, y: 160, w: 800, h: 400 };

/** 字放進螢幕：從大到小找到放得下的大小 */
export function fitScreen(t: string, w = LCD.w - 70, h = LCD.h - 90) {
  for (let size = 62; size > 24; size -= 2) {
    const rows = wrapEstimated(t, size, w);
    if (rows.length * size * 1.45 <= h) return { size, rows };
  }
  return { size: 24, rows: wrapEstimated(t, 24, w).slice(0, Math.floor(h / 35)) };
}
/** 換行之後每一行各自變成亂碼（位置跟著整段字算，字數不變） */
function rowsAt(rows: readonly string[], shown: number, tick: number, d: PagerDoc): string[] {
  let used = 0;
  return rows.map((r) => {
    const n = Array.from(r).length;
    const out = scramble(r, shown - used, tick + used * 31, GLYPHS[d.glyphs]);
    used += n;
    return out;
  });
}

export interface Shot {
  /** 定下來幾個字；null 是還沒打開 */
  shown: number | null;
  tick: number;
  /** 燈亮著 */
  lit: boolean;
}
export function pagerPicture(d: PagerDoc, order: string, shot: Shot): Picture {
  const [hi, mid, low, ink] = BODY[d.body];
  const { shown, tick, lit } = shot;
  const on = shown !== null;
  const { size, rows } = fitScreen(order.trim() || ' ');
  const glow = d.color;
  const back = mix('#05070a', glow, on ? 0.13 : 0.04);
  const items: Shape[] = [
    /* 鍊子 */
    ...Array.from({ length: 9 }, (_, i) =>
      circle(980 + i * 26, 74 - Math.sin(i / 2.2) * 26 - i * 3, 13, {
        stroke: i % 2 ? '#8d929b' : '#c8ccd3',
        width: 6,
      }),
    ),
    rect(FACE.x + 8, FACE.y + 16, FACE.w, FACE.h, { fill: '#00000066', radius: 74 }),
    rect(FACE.x, FACE.y, FACE.w, FACE.h, {
      fill: linear(0, FACE.y, 0, FACE.y + FACE.h, [0, hi], [0.12, mid], [0.8, mid], [1, low]),
      stroke: low,
      width: 4,
      radius: 70,
    }),
    rect(FACE.x + 16, FACE.y + 14, FACE.w - 32, FACE.h - 28, {
      stroke: alpha(hi, 0.55),
      width: 3,
      radius: 58,
    }),
    /* 螢幕 */
    rect(LCD.x - 26, LCD.y - 26, LCD.w + 52, LCD.h + 52, { fill: low, radius: 30 }),
    rect(LCD.x, LCD.y, LCD.w, LCD.h, { fill: back, radius: 12 }),
  ];
  if (on) {
    items.push(
      rect(LCD.x, LCD.y, LCD.w, LCD.h, {
        fill: radial(
          LCD.x + LCD.w / 2,
          LCD.y + LCD.h / 2,
          LCD.w * 0.62,
          [0, alpha(glow, 0.2)],
          [1, alpha(glow, 0)],
        ),
        radius: 12,
      }),
    );
    const top = LCD.y + LCD.h / 2 - ((rows.length - 1) * size * 1.45) / 2 + size * 0.36;
    rowsAt(rows, shown, tick, d).forEach((r, i) => {
      const y = top + i * size * 1.45;
      const at = { anchor: 'middle' as const, weight: 700, family: PICTURE_FONT };
      const x = LCD.x + LCD.w / 2;
      items.push(
        text(r, x + 3, y + 2, size, { ...at, fill: alpha(glow, 0.28) }),
        text(r, x, y, size, { ...at, fill: mix(glow, '#ffffff', 0.25) }),
      );
    });
  } else if (lit)
    items.push(
      emblem(d.emblem, LCD.x + LCD.w / 2, LCD.y + LCD.h / 2, 150, { fill: alpha(glow, 0.8) }),
    );
  for (let y = LCD.y + 4; y < LCD.y + LCD.h; y += 8)
    items.push(line(LCD.x, y, LCD.x + LCD.w, y, { stroke: '#0000003a', width: 3 }));
  items.push(
    rect(LCD.x, LCD.y, LCD.w, LCD.h, {
      fill: linear(LCD.x, LCD.y, LCD.x + 420, LCD.y + LCD.h, [0, '#ffffff1c'], [0.5, '#ffffff00']),
      radius: 12,
    }),
    /* 燈、紋樣、兩顆鈕 */
    circle(1044, 176, 24, { fill: low }),
    circle(1044, 176, 16, { fill: lit ? glow : mix(low, glow, 0.25) }),
  );
  if (lit)
    items.push(
      circle(1044, 176, 70, {
        fill: radial(1044, 176, 70, [0, alpha(glow, 0.65)], [1, alpha(glow, 0)]),
      }),
    );
  items.push(emblem(d.emblem, 1044, 290, 96, { fill: ink }));
  for (const y of [412, 516])
    items.push(
      rect(992, y - 36, 104, 76, { fill: low, radius: 24 }),
      rect(996, y - 40, 96, 68, {
        fill: linear(0, y - 40, 0, y + 28, [0, hi], [1, mid]),
        stroke: low,
        width: 3,
        radius: 22,
      }),
    );
  items.push(
    circle(1044, 405, 12, { stroke: ink, width: 6 }),
    line(1034, 499, 1054, 519, { stroke: ink, width: 6, cap: 'round' }),
    line(1054, 499, 1034, 519, { stroke: ink, width: 6, cap: 'round' }),
  );
  /* 喇叭孔與刻的字 */
  for (let i = 0; i < 9; i++) items.push(rect(910 + i * 20, 614, 9, 40, { fill: low, radius: 4 }));
  const mark = d.mark.trim();
  if (mark)
    items.push(
      text(mark, 134, 652, fitSize(mark, 40, 720), {
        weight: 700,
        fill: ink,
        family: PICTURE_FONT,
      }),
    );
  return { width: W, height: H, items };
}
/** 動畫：燈閃兩下 → 亂碼 → 一個字一個字定下來 → 停著 */
export const pagerClip = (d: PagerDoc, order: string) => {
  const length = Array.from(fitScreen(order.trim() || ' ').rows.join('')).length;
  return {
    width: W,
    height: H,
    duration: clipSeconds(d.reveal),
    loop: false,
    frame: (t: number) => {
      const shown = shownAt(t, d.reveal, length);
      return pagerPicture(d, order, {
        shown,
        tick: Math.floor(t * TICKS + 1e-6),
        lit: t < WAIT ? (t % 0.7) + 1e-6 < 0.35 : true,
      });
    },
  };
};
/** 主持人看的清單 */
export function listPicture(d: PagerDoc): Picture {
  const size = 26;
  const rows = d.orders
    .filter((o) => o.text.trim())
    .map((o) => ({ o, lines: wrapEstimated(o.text.trim(), size, 800) }));
  const [w, pad] = [1100, 60];
  let y = 150;
  const items: Shape[] = [
    text(d.title.trim() || '指令', pad, 86, fitSize(d.title.trim() || '指令', 44, w - pad * 2), {
      weight: 700,
      fill: '#1d2026',
    }),
    line(pad, 112, w - pad, 112, { stroke: '#1d2026', width: 3 }),
  ];
  rows.forEach(({ o, lines }, i) => {
    items.push(
      text(`${i + 1}`, pad + 30, y + 26, 28, { anchor: 'middle', weight: 700, fill: '#8b5a2b' }),
    );
    lines.forEach((l, k) => {
      items.push(text(l, pad + 76, y + 26 + k * 40, size, { fill: '#1d2026' }));
    });
    if (o.limit)
      items.push(text(`${o.limit} 秒內`, w - pad, y + 26, 22, { anchor: 'end', fill: '#a13a2e' }));
    y += lines.length * 40 + 24;
    items.push(line(pad, y - 8, w - pad, y - 8, { stroke: '#d5cfc0', width: 2 }));
    y += 8;
  });
  return { width: w, height: Math.max(300, y + 40), background: '#f8f4ea', items };
}
