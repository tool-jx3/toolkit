/** 紙型、縫製步驟畫成向量圖（螢幕、PNG）；線的樣子在這裡定，PDF 與 SVG 也用同一份。 */

import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { circle, line, path, rect, text } from '@/core/vector/kit';
import type { Draft } from './draft';
import type { Allow } from './finish';
import { boundsOf, type Line, type P2 } from './geom';
import { type Lay, nest } from './nest';
import { type Ink, type InkKind, type Sheet, type Word, wordWidth } from './sheet';
import { type Step, stepsOf } from './steps';

/** 線的顏色、粗細（印出來的公釐）、虛線（公釐） */
export const INKS: Record<InkKind, { color: string; mm: number; dash?: readonly number[] }> = {
  cut: { color: '#1c1c22', mm: 0.45 },
  net: { color: '#8a8a94', mm: 0.22, dash: [3, 1.6] },
  fold: { color: '#c0392b', mm: 0.3, dash: [6, 1.5, 1, 1.5] },
  gather: { color: '#2f7fd6', mm: 1.1 },
  dart: { color: '#9b30b0', mm: 0.35 },
  guide: { color: '#77777f', mm: 0.2, dash: [1.6, 1.2] },
  slit: { color: '#d62828', mm: 0.6 },
  grain: { color: '#4a4a52', mm: 0.25 },
  notch: { color: '#1c1c22', mm: 0.45 },
  dot: { color: '#1c1c22', mm: 0.3 },
};
export const WORD_COLORS: Record<NonNullable<Word['tone']>, string> = {
  main: '#1c1c22',
  gather: '#1f5fa8',
  fold: '#c0392b',
  soft: '#5c5c66',
};
export const PAPER_INK = {
  paper: '#fffdf8',
  changed: '#d6e8fb',
  select: '#ffe9b8',
  cloth: '#ece7dc',
};

const f = (v: number) => (Math.round(v * 1000) / 1000).toString();
export const pathOf = (l: Line, closed: boolean | undefined, at: (p: P2) => P2): string =>
  `${l
    .map((p, i) => {
      const [x, y] = at(p);
      return `${i ? 'L' : 'M'}${f(x)} ${f(y)}`;
    })
    .join('')}${closed ? 'Z' : ''}`;

export interface Board {
  sheets: Sheet[];
  lays: Lay[];
  /** 公分 */
  width: number;
  height: number;
}
/** 全部的紙型排在一張上（一種一片，不展開）。wide：大概要多扁 */
export function boardOf(sheets: Sheet[], scale: number, aspect = 1.25): Board {
  const area = sheets.reduce((s, q) => {
    const b = boundsOf([q.outline]);
    return s + (b.x1 - b.x0) * (b.y1 - b.y0);
  }, 0);
  const most = Math.max(
    ...sheets.map((q) => {
      const b = boundsOf([q.outline]);
      return b.x1 - b.x0;
    }),
  );
  const gap = 1.6 * Math.max(0.4, scale);
  let best: Board | null = null;
  for (const k of [0.95, 1.1, 1.3, 1.5]) {
    const width = Math.max(most, Math.sqrt(area * aspect) * k);
    const { lays, length } = nest(
      sheets.map((q) => ({ id: q.id, line: q.outline })),
      width,
      { cell: Math.max(0.25, width / 130), gap, turn: false },
    );
    const used = Math.max(...lays.map((l) => l.x + l.w));
    const b: Board = { sheets, lays, width: used, height: length };
    const waste = (v: Board) => {
      const r = v.width / v.height;
      const [w, h] = r > aspect ? [v.width, v.width / aspect] : [v.height * aspect, v.height];
      return w * h;
    };
    if (!best || waste(b) < waste(best)) best = b;
  }
  return best!;
}
/** 紙型上的點 → 板子上的點（y 往下） */
export const placer = (s: Sheet, l: Lay, height: number): ((p: P2) => P2) => {
  const b = boundsOf([s.outline]);
  return ([x, y]) => [x - b.x0 + l.x, height - (y - b.y0 + l.y)];
};

const inkShape = (i: Ink, at: (p: P2) => P2, mm: number): Shape => {
  const v = INKS[i.kind];
  return path(pathOf(i.pts, i.closed, at), {
    stroke: v.color,
    width: Math.max(0.7, v.mm * mm),
    dash: v.dash?.map((d) => Math.max(1.2, d * mm)),
    fill: i.fill ? v.color : undefined,
    cap: i.kind === 'gather' ? 'round' : undefined,
    opacity: i.kind === 'gather' ? 0.75 : undefined,
  });
};
/** 畫面上的紙型總圖；changed 的片塗淡藍，selected 塗淡黃；big：縮小看的時候，片名與抽皺的字至少這麼大，其他小字不畫 */
export function boardPicture(
  b: Board,
  long: number,
  o: {
    changed?: ReadonlySet<string>;
    selected?: string | null;
    background?: string;
    big?: number;
  } = {},
): Picture {
  const pad = Math.max(b.width, b.height) * 0.025;
  const k = long / Math.max(b.width + pad * 2, b.height + pad * 2);
  const items: Shape[] = [];
  /* 線的粗細：螢幕上看得清楚就好，不照公釐 */
  const mm = Math.max(2.4, long / 420);
  for (const l of b.lays) {
    const s = b.sheets.find((q) => q.id === l.id)!;
    const to = placer(s, l, b.height);
    const at = (p: P2): P2 => {
      const [x, y] = to(p);
      return [(x + pad) * k, (y + pad) * k];
    };
    items.push(
      path(pathOf(s.outline, true, at), {
        fill:
          o.selected === s.id
            ? PAPER_INK.select
            : o.changed?.has(s.id)
              ? PAPER_INK.changed
              : PAPER_INK.paper,
      }),
    );
    for (const i of s.inks) items.push(inkShape(i, at, mm));
    /* 片名先放，抽皺的字讓開它 */
    let name: { x0: number; x1: number; y0: number; y1: number } | null = null;
    for (const w of [...s.words].sort((p, q) => Number(!!q.bold) - Number(!!p.bold))) {
      if (o.big && !w.bold && w.tone !== 'gather') continue;
      /* 放大的字不可以比那一片還寬 */
      const room = ((w.span ?? (w.deg ? l.h : l.w) * 0.86) * k) / wordWidth(w.text);
      const size = Math.max(w.size * k, Math.min(o.big ?? 0, room));
      if (size < 4.5) continue;
      const more = w.away ? (size / k - w.size) * 0.9 : 0;
      const spot = at(w.away ? [w.at[0] + w.away[0] * more, w.at[1] + w.away[1] * more] : w.at);
      /* 放大了就推回那一片的範圍裡 */
      const half = (wordWidth(w.text) * size) / 2;
      const [left, right] = [(l.x + pad) * k + half, (l.x + l.w + pad) * k - half];
      const y = spot[1];
      let x = w.deg || right < left ? spot[0] : Math.min(right, Math.max(left, spot[0]));
      if (w.bold) name = { x0: x - half, x1: x + half, y0: y - size / 2, y1: y + size / 2 };
      else if (
        name &&
        w.away &&
        Math.abs(w.deg ?? 0) < 20 &&
        x + half > name.x0 &&
        x - half < name.x1 &&
        y + size / 2 > name.y0 &&
        y - size / 2 < name.y1
      ) {
        x = name.x1 + size * 0.5 + half;
        if (x > right) continue;
      }
      const t = text(w.text, w.deg ? 0 : x, (w.deg ? 0 : y) + size * 0.35, size, {
        fill: WORD_COLORS[w.tone ?? 'main'],
        anchor: 'middle',
        weight: w.bold ? 700 : 400,
      });
      items.push(w.deg ? { type: 'group', items: [t], x, y, rotate: -w.deg } : t);
    }
  }
  return {
    width: Math.round((b.width + pad * 2) * k),
    height: Math.round((b.height + pad * 2) * k),
    background: o.background,
    items,
  };
}
/** 點到哪一片 */
export function pieceAt(b: Board, long: number, px: number, py: number): string | null {
  const pad = Math.max(b.width, b.height) * 0.025;
  const k = long / Math.max(b.width + pad * 2, b.height + pad * 2);
  const [x, y] = [px / k - pad, b.height - (py / k - pad)];
  for (const l of b.lays) {
    const [u, v] = [x - l.x, y - l.y];
    let odd = false;
    for (let i = 0, j = l.line.length - 1; i < l.line.length; j = i++) {
      const [p, q] = [l.line[i]!, l.line[j]!];
      if (p[1] > v !== q[1] > v && u < ((q[0] - p[0]) * (v - p[1])) / (q[1] - p[1]) + p[0])
        odd = !odd;
    }
    if (odd) return l.id;
  }
  return null;
}

/* ---------- 布的排布 ---------- */

export interface Cutting {
  lays: Lay[];
  /** 需要多長的布（公分） */
  length: number;
  width: number;
  over: string[];
}
/** 全部要剪的片（左右、兩層都算）攤開排在布上 */
export function cuttingOf(v: Draft, sheets: readonly Sheet[], bolt: number): Cutting {
  const items: { id: string; line: P2[] }[] = [];
  for (const s of sheets)
    for (let i = 0; i < s.piece.count; i++)
      items.push({
        id: `${s.id}#${i}`,
        line: s.piece.pair && i % 2 ? [...s.whole].reverse().map(([x, y]): P2 => [-x, y]) : s.whole,
      });
  /* 娃娃的布不會買一整幅：先算在 40 公分寬裡要多長 */
  const width = v.toy ? Math.min(bolt, 40) : bolt;
  const { lays, length } = nest(items, width, {
    cell: width / 110,
    gap: v.toy ? 0.3 : 1,
    turn: true,
  });
  return {
    lays,
    length,
    width,
    over: [...new Set(lays.filter((l) => l.over).map((l) => l.id.split('#')[0]!))],
  };
}
export function cuttingPicture(c: Cutting, sheets: readonly Sheet[], long = 900): Picture {
  const [W, H] = [c.length, c.width];
  /* 布橫著畫：長的方向在左右 */
  const k = Math.min(long / Math.max(W, 1), 620 / H);
  const pad = 26;
  const items: Shape[] = [
    rect(pad, 8, W * k, H * k, { fill: PAPER_INK.cloth, stroke: '#a89f8c', width: 1 }),
  ];
  for (const l of c.lays) {
    const at = ([x, y]: P2): P2 => [pad + (y + l.y) * k, 8 + (x + l.x) * k];
    items.push(
      path(pathOf(l.line, true, at), { fill: PAPER_INK.paper, stroke: '#1c1c22', width: 1 }),
    );
    const name = sheets.find((s) => s.id === l.id.split('#')[0])!.name;
    const size = Math.min(13, (Math.max(l.h, l.w * 0.9) * k * 0.8) / wordWidth(name));
    const [x, y] = [pad + (l.y + l.h / 2) * k, 8 + (l.x + l.w / 2) * k];
    if (size >= 5)
      items.push(text(name, x, y + size * 0.35, size, { fill: '#33333a', anchor: 'middle' }));
  }
  const y = 8 + H * k + 16;
  items.push(line(pad, y - 6, pad + W * k, y - 6, { stroke: '#77777f', width: 1 }));
  items.push(
    text(`長 ${Math.ceil(W)} 公分`, pad + (W * k) / 2, y + 8, 12, {
      fill: '#33333a',
      anchor: 'middle',
    }),
  );
  items.push({
    type: 'group',
    x: 15,
    y: 8 + (H * k) / 2,
    rotate: -90,
    items: [text(`寬 ${H} 公分`, 0, 4, 12, { fill: '#33333a', anchor: 'middle' })],
  });
  return { width: Math.round(pad + W * k + 8), height: Math.round(y + 16), items };
}

/* ---------- 縫製步驟 ---------- */

/** 一步的小圖：要縫的邊畫粗的橘線 */
export function stepPicture(v: Draft, s: Step, width = 300, height = 150): Picture | null {
  if (!s.show.length) return null;
  const list = s.show.slice(0, 5).map(({ piece, edges }) => {
    const p = v.pieces.find((q) => q.id === piece)!;
    return { p, edges, b: boundsOf(p.edges.map((e) => e.pts)) };
  });
  const gap = Math.max(...list.map((q) => q.b.x1 - q.b.x0)) * 0.12;
  const w = list.reduce((a, q) => a + q.b.x1 - q.b.x0, 0) + gap * (list.length - 1);
  const h = Math.max(...list.map((q) => q.b.y1 - q.b.y0));
  const k = Math.min((width - 20) / w, (height - 32) / h);
  let x = (width - w * k) / 2;
  const items: Shape[] = [];
  for (const { p, edges, b } of list) {
    const y0 = 8 + ((h - (b.y1 - b.y0)) * k) / 2;
    const at = ([u, y]: P2): P2 => [x + (u - b.x0) * k, y0 + (b.y1 - y) * k];
    items.push(
      path(
        pathOf(
          p.edges.flatMap((e) => e.pts),
          true,
          at,
        ),
        { fill: PAPER_INK.paper, stroke: '#77777f', width: 1 },
      ),
    );
    for (const e of p.edges) {
      if (e.kind === 'fold')
        items.push(path(pathOf(e.pts, false, at), { stroke: '#c0392b', width: 1, dash: [5, 3] }));
      if (edges.includes(e.name))
        items.push(path(pathOf(e.pts, false, at), { stroke: '#e07b2a', width: 3.2, cap: 'round' }));
    }
    for (const m of p.marks)
      items.push(path(pathOf(m.pts, false, at), { stroke: '#9b30b0', width: 0.8, dash: [3, 2] }));
    for (const d of p.dots) items.push(circle(...at(d.at), 1.8, { fill: '#55555e' }));
    const wide = (b.x1 - b.x0) * k;
    items.push(
      text(
        p.name,
        x + wide / 2,
        height - 6,
        Math.min(11, Math.max(6, (wide + gap * k) / wordWidth(p.name))),
        { fill: '#33333a', anchor: 'middle' },
      ),
    );
    x += wide + gap * k;
  }
  return { width, height, items };
}
/** 縫製順序排成一頁一頁（PDF 附在後面）；寬高是公釐 × 4 */
export function guidePages(
  v: Draft,
  a: Allow,
  title: string,
  size: { w: number; h: number },
): Picture[] {
  const [W, H] = [size.w * 4, size.h * 4];
  const M = 56;
  const pages: Picture[] = [];
  let items: Shape[] = [];
  let y = 0;
  const open = () => {
    items = [text(`${title}　縫製順序`, M, M + 18, 24, { fill: '#1c1c22', weight: 700 })];
    y = M + 48;
  };
  const shut = () => pages.push({ width: W, height: H, background: '#ffffff', items });
  open();
  stepsOf(v, a).forEach((s, i) => {
    const pic = stepPicture(v, s, 250, 130);
    const wide = W - M * 2 - (pic ? 266 : 0);
    const lines = s.lines.flatMap((l) => wrapEstimated(l, 14.5, wide));
    const tall = Math.max(30 + lines.length * 22, pic ? 134 : 0) + 18;
    if (y + tall > H - M) {
      shut();
      open();
    }
    items.push(text(`${i + 1}. ${s.title}`, M, y + 16, 17, { fill: '#1c1c22', weight: 700 }));
    items.push(...lines.map((l, k) => text(l, M, y + 42 + k * 22, 14.5, { fill: '#33333a' })));
    if (pic) items.push({ type: 'group', x: W - M - 250, y, items: pic.items });
    y += tall;
    items.push(line(M, y - 9, W - M, y - 9, { stroke: '#dcd8cf', width: 1 }));
  });
  shut();
  return pages;
}
