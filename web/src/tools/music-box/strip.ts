/** 打洞紙帶：當道具的圖、照實際大小印的 PDF。 */

import type { Picture, Shape } from '@/core/vector';
import { alpha, circle, line, mix, paperGrain, path, rect } from '@/core/vector/kit';
import type { MusicBoxDoc } from './model';
import { COMBS, isSharp, type Note, noteName, TICKS } from './music';

const text = (
  x: number,
  y: number,
  t: string,
  { size, ...p }: Omit<Extract<Shape, { type: 'text' }>, 'type' | 'x' | 'y' | 'text'>,
): Shape => ({ type: 'text', x, y, text: t, size, anchor: 'middle', ...p });
const SERIF = '"Noto Serif TC", serif';
/** 音梳的齒，高音在上面 */
export const rowsOf = (d: Pick<MusicBoxDoc, 'comb'>): number[] => [...COMBS[d.comb]].reverse();

/** 一條紙帶的外框：左上角剪一個斜角，右邊的邊緣有一點不平 */
function edge(w: number, h: number, cut: number): string {
  return `M${cut} 0H${w}V${h}H0V${cut}Z`;
}

/** 整首曲子的紙帶；太長就一條一條排下去 */
export function stripPicture(d: MusicBoxDoc): Picture {
  const rows = rowsOf(d);
  const at = new Map(rows.map((p, i) => [p, i]));
  const step = d.comb === 'full' ? 12 : d.comb === 'n30' ? 15 : 22;
  const beatW = 56;
  const label = d.strip.names ? 54 : 26;
  const bars = Math.ceil(d.beats / d.bar);
  const per = Math.min(d.strip.bars, bars);
  const lines = Math.ceil(bars / per);
  const pad = 26;
  const W = label + per * d.bar * beatW + 34;
  const H = pad * 2 + (rows.length - 1) * step;
  const top = d.strip.heading && d.title.trim() ? 64 : 0;
  const gap = 30;
  const m = 24;
  const paper = d.strip.paper;
  const ink = mix(paper, '#3b2a16', 0.86);
  const faint = mix(paper, '#5a4020', 0.36);
  const dark = mix(paper, '#120c06', 0.93);
  const items: Shape[] = [];
  if (top)
    items.push(
      rect(m, m, Math.min(W, 60 + [...d.title].length * 34), 46, {
        fill: paper,
        stroke: alpha(ink, 0.35),
        width: 1.5,
        radius: 4,
      }),
      text(m + 30, m + 24, d.title.trim(), {
        size: 26,
        family: SERIF,
        weight: 600,
        anchor: 'start',
        fill: ink,
      }),
    );
  for (let k = 0; k < lines; k++) {
    const own: Shape[] = [];
    const from = k * per * d.bar;
    const beats = Math.min(per * d.bar, d.beats - from);
    const w = label + beats * beatW + 34;
    const x = (beat: number) => label + 12 + beat * beatW;
    const y = (i: number) => pad + i * step;
    const shape = edge(w, H, 20);
    /* 影子、紙、質感 */
    own.push(path(edge(w, H, 20), { fill: '#000000', opacity: 0.16 }));
    const body: Shape[] = [
      path(shape, {
        fill: {
          kind: 'linear',
          x1: 0,
          y1: 0,
          x2: 0,
          y2: H,
          stops: [
            [0, mix(paper, '#ffffff', 0.18)],
            [0.5, paper],
            [1, mix(paper, '#5a4020', 0.14)],
          ],
        },
      }),
      { type: 'group', items: paperGrain(w, H, `strip-${k}`, { amount: 0.8 }), clip: shape },
    ];
    if (d.strip.grid) {
      rows.forEach((_, i) => {
        body.push(line(label, y(i), x(beats), y(i), { stroke: faint, width: 1 }));
      });
      for (let b = 0; b <= beats; b++) {
        const strong = (from + b) % d.bar === 0;
        body.push(
          line(x(b), pad - 6, x(b), H - pad + 6, {
            stroke: strong ? mix(paper, '#5a4020', 0.62) : faint,
            width: strong ? 2 : 1,
          }),
        );
        if (strong && b < beats)
          body.push(
            text(x(b) + 5, 11, String((from + b) / d.bar + 1), {
              size: 12,
              family: SERIF,
              anchor: 'start',
              fill: ink,
              opacity: 0.8,
            }),
          );
      }
    }
    if (d.strip.names)
      rows.forEach((p, i) => {
        if (d.comb === 'full' && isSharp(p)) return;
        body.push(
          text(label - 8, y(i), noteName(p), {
            size: Math.min(14, step * 0.92),
            family: SERIF,
            anchor: 'end',
            fill: ink,
          }),
        );
      });
    /* 從哪一頭放進去 */
    const mid = H / 2;
    body.push(path(`M10 ${mid}l12 -9v18z`, { fill: ink, opacity: 0.7 }));
    const r = Math.min(step * 0.44, 7);
    for (const n of d.notes) {
      const beat = n.t / TICKS;
      const i = at.get(n.p);
      if (i === undefined || beat < from || beat >= from + beats) continue;
      const cx = x(beat - from);
      body.push(
        circle(cx + 0.8, y(i) + 1, r + 0.7, { fill: mix(paper, '#ffffff', 0.6) }),
        circle(cx, y(i), r, { fill: dark }),
      );
    }
    body.push(path(shape, { stroke: alpha(ink, 0.4), width: 1.5 }));
    items.push({
      type: 'group',
      x: m + 3,
      y: m + top + k * (H + gap) + 5,
      items: own,
    });
    items.push({ type: 'group', x: m, y: m + top + k * (H + gap), items: body });
  }
  return { width: W + m * 2, height: m * 2 + top + lines * (H + gap) - gap, items };
}

/* ---------- 照實際大小印 ---------- */

const MM = 10;
export const PAGE = { width: 297, height: 210 };
const MARGIN = 10;
/** 黏接的重疊 */
const GLUE = 10;
export interface PrintPlan {
  /** 紙帶多寬、多長（公釐） */
  wide: number;
  long: number;
  pieces: number;
  pages: number;
  /** 同一個音連得太近，實際的機芯來不及彈 */
  tight: number;
  missing: number;
}
const printable = (d: MusicBoxDoc) => {
  const teeth = COMBS[d.comb];
  const { gap, edge: side, beat } = d.print;
  const wide = side * 2 + (teeth.length - 1) * gap;
  const lead = 25;
  const long = lead + d.beats * beat + 15;
  const run = PAGE.width - MARGIN * 2 - GLUE;
  const pieces = Math.max(1, Math.ceil(long / run));
  const rows = Math.max(1, Math.floor((PAGE.height - MARGIN * 2 - 8 + 6) / (wide + 6)));
  return { teeth, wide, long, run, pieces, rows, lead };
};
export function printPlan(d: MusicBoxDoc): PrintPlan {
  const o = printable(d);
  const last = new Map<number, number>();
  let tight = 0;
  let missing = 0;
  for (const n of d.notes) {
    if (!o.teeth.includes(n.p)) {
      missing++;
      continue;
    }
    const was = last.get(n.p);
    if (was !== undefined && ((n.t - was) / TICKS) * d.print.beat < 7) tight++;
    last.set(n.p, n.t);
  }
  return {
    wide: Math.round(o.wide * 10) / 10,
    long: Math.round(o.long),
    pieces: o.pieces,
    pages: Math.ceil(o.pieces / o.rows),
    tight,
    missing,
  };
}
export function printPages(d: MusicBoxDoc): Picture[] {
  const o = printable(d);
  const { gap, edge: side, beat, hole, flip } = d.print;
  const ink = '#222222';
  const soft = '#b9b9b9';
  /* 高音在上面；flip：整條上下相反 */
  const y = (i: number) => side + (flip ? i : o.teeth.length - 1 - i) * gap;
  const pages: Picture[] = [];
  const total = Math.ceil(o.pieces / o.rows);
  const inside = (n: Note, a: number, b: number) => {
    const x = o.lead + (n.t / TICKS) * beat;
    return x >= a - hole && x <= b + hole;
  };
  for (let page = 0; page < total; page++) {
    const items: Shape[] = [];
    for (let row = 0; row < o.rows; row++) {
      const k = page * o.rows + row;
      if (k >= o.pieces) break;
      const from = k * o.run;
      const to = Math.min(o.long, from + o.run);
      const wide = to - from;
      const more = k < o.pieces - 1;
      const own: Shape[] = [
        rect(0, 0, wide + (more ? GLUE : 0), o.wide, { stroke: ink, width: 0.2 }),
      ];
      if (more)
        own.push(
          rect(wide, 0, GLUE, o.wide, { fill: '#ededed' }),
          text(wide + GLUE / 2, o.wide / 2, '黏貼處', {
            size: 3,
            rotate: 90,
            fill: '#777777',
          }),
        );
      const clip = (x: number) => x >= from - 0.01 && x <= to + 0.01;
      o.teeth.forEach((p, i) => {
        own.push(line(0, y(i), wide, y(i), { stroke: soft, width: 0.12 }));
        if (k === 0 && (i % 2 === 0 || gap >= 2.6))
          own.push(
            text(i % 4 ? 7 : 12, y(i), noteName(p), {
              size: Math.min(2.4, gap * 1.1),
              fill: ink,
            }),
          );
      });
      for (let b = 0; b <= d.beats; b++) {
        const x = o.lead + b * beat;
        if (!clip(x)) continue;
        const strong = b % d.bar === 0;
        own.push(
          line(x - from, side - 1, x - from, o.wide - side + 1, {
            stroke: strong ? '#777777' : soft,
            width: strong ? 0.25 : 0.12,
          }),
        );
        if (strong && b < d.beats)
          own.push(
            text(x - from + 0.6, Math.min(2.2, side / 2), String(b / d.bar + 1), {
              size: 2.4,
              anchor: 'start',
              fill: '#555555',
            }),
          );
      }
      if (k === 0) own.push(path(`M2 ${o.wide / 2}l2.6 -2v4z`, { fill: ink }));
      for (const n of d.notes) {
        const i = o.teeth.indexOf(n.p);
        if (i < 0 || !inside(n, from, to)) continue;
        const x = o.lead + (n.t / TICKS) * beat - from;
        own.push(
          circle(x, y(i), hole / 2, { fill: '#d9d9d9', stroke: ink, width: 0.25 }),
          line(x - 0.45, y(i), x + 0.45, y(i), { stroke: ink, width: 0.15 }),
          line(x, y(i) - 0.45, x, y(i) + 0.45, { stroke: ink, width: 0.15 }),
        );
      }
      items.push(
        {
          type: 'group',
          x: MARGIN,
          y: MARGIN + 8 + row * (o.wide + 6),
          items: own,
          clip: `M-1 -1H${wide + GLUE + 1}V${o.wide + 1}H-1Z`,
        },
        text(
          MARGIN + (more ? wide + GLUE : wide) + 1.6,
          MARGIN + 10 + row * (o.wide + 6),
          `${k + 1}`,
          {
            size: 3.4,
            anchor: 'start',
            fill: ink,
          },
        ),
      );
    }
    /* 尺：印出來量一下是不是 50 公釐 */
    const rx = PAGE.width - MARGIN - 52;
    items.push(
      text(MARGIN, MARGIN, `${d.title.trim() || '音樂盒'}　第 ${page + 1} 頁，共 ${total} 頁`, {
        size: 3.6,
        anchor: 'start',
        fill: ink,
      }),
      line(rx, MARGIN + 1, rx + 50, MARGIN + 1, { stroke: ink, width: 0.3 }),
      line(rx, MARGIN - 1, rx, MARGIN + 3, { stroke: ink, width: 0.3 }),
      line(rx + 50, MARGIN - 1, rx + 50, MARGIN + 3, { stroke: ink, width: 0.3 }),
      text(rx + 25, MARGIN - 1.6, '這條線要剛好 50 公釐', { size: 2.8, fill: ink }),
    );
    pages.push({
      width: PAGE.width * MM,
      height: PAGE.height * MM,
      background: '#ffffff',
      items: [{ type: 'group', scale: MM, items }],
    });
  }
  return pages;
}
