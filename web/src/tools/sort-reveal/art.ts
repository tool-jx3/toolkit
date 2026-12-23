import { PICTURE_FONT, PICTURE_MONO, type Picture, type Shape } from '@/core/vector';
import {
  alpha,
  type Bitmap,
  createRandom,
  fitSize,
  num,
  path,
  rect,
  text,
} from '@/core/vector/kit';
import { scenery } from '@/core/vector/scenery';
import { type SortDoc, sizeOf } from './model';
import { createReplay, type Op, type Replay, shuffleOps, sortOps, stateAt } from './sorts';
import { SORT_LABEL } from './strings';

/** 沒有放圖時的樣子：黃昏的城市 */
export function samplePicture(w: number, h: number): Picture {
  return {
    width: w,
    height: h,
    items: scenery(w, h, {
      scene: 'city',
      time: 'dusk',
      seed: 21,
      mist: 25,
      layers: 5,
      light: { x: 0.3, y: 0.4 },
      clouds: 40,
      front: true,
      details: true,
    }),
  };
}
interface Piece {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 第 i 個位置在哪裡 */
export function slots(d: Pick<SortDoc, 'cut' | 'pieces' | 'image'>): Piece[] {
  const { w, h } = sizeOf(d);
  const n = d.pieces;
  const cut = (total: number, i: number, k: number) => Math.round((total * i) / k);
  if (d.cut === 'tile') {
    const cols = Math.max(2, Math.min(n, Math.round(Math.sqrt((n * w) / h))));
    const rows = Math.max(1, Math.round(n / cols));
    return Array.from({ length: cols * rows }, (_, i) => {
      const [c, r] = [i % cols, Math.floor(i / cols)];
      const [x, y] = [cut(w, c, cols), cut(h, r, rows)];
      return { x, y, w: cut(w, c + 1, cols) - x, h: cut(h, r + 1, rows) - y };
    });
  }
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = [cut(d.cut === 'col' ? w : h, i, n), cut(d.cut === 'col' ? w : h, i + 1, n)];
    return d.cut === 'col' ? { x: a, y: 0, w: b - a, h } : { x: 0, y: a, w, h: b - a };
  });
}
export interface Show {
  spots: Piece[];
  /** 打散（有「先看到完整的圖」時才播） */
  break: Replay;
  sort: Replay;
  /** 每一段的長度（秒） */
  parts: { intro: number; shuffle: number; sort: number; hold: number };
  duration: number;
}
export function planShow(d: SortDoc): Show {
  const spots = slots(d);
  const r = createRandom(`sort-${d.seed}`);
  const tidy = spots.map((_, i) => i);
  const mess = createReplay(tidy, shuffleOps(spots.length, d.shuffle, r));
  const from = stateAt(mess, mess.ops.length);
  const sort = createReplay(from, sortOps(from, d.sort, r));
  const parts = {
    intro: d.intro,
    shuffle: d.whole ? Math.min(1.6, 0.4 + d.time * 0.2) : 0,
    sort: d.time,
    hold: d.hold,
  };
  return {
    spots,
    break: mess,
    sort,
    parts,
    duration: Math.max(0.5, parts.intro + parts.shuffle + parts.sort + parts.hold),
  };
}
/** t 秒時走到哪裡 */
export function momentAt(s: Show, t: number) {
  const { intro, shuffle, sort } = s.parts;
  if (shuffle && t < intro + shuffle) {
    const k = Math.max(0, (t - intro) / shuffle);
    const step = Math.floor(k * s.break.ops.length);
    return {
      replay: s.break,
      step,
      phase: k > 0 ? ('break' as const) : ('intro' as const),
      after: 0,
    };
  }
  const k = Math.min(1, Math.max(0, (t - intro - shuffle) / sort));
  return {
    replay: s.sort,
    step: Math.floor(k * s.sort.ops.length),
    phase: k >= 1 ? ('done' as const) : k > 0 ? ('sort' as const) : ('intro' as const),
    after: Math.max(0, t - intro - shuffle - sort),
  };
}

export function sortPicture(d: SortDoc, s: Show, src: Bitmap | null, t: number): Picture {
  const { w, h } = sizeOf(d);
  const m = momentAt(s, t);
  const n = s.spots.length;
  const list = stateAt(m.replay, m.step);
  const op = m.phase === 'sort' || m.phase === 'break' ? m.replay.ops[m.step] : undefined;
  const touched = new Set(op && op[0] !== 'a' ? [op[1], ...(op[0] === 'w' ? [] : [op[2]])] : []);
  const items: Shape[] = [];
  const over: Shape[] = [];
  const kx = src ? src.width / w : 1;
  const ky = src ? src.height / h : 1;
  list.forEach((v, i) => {
    const to = s.spots[i]!;
    const from = s.spots[v]!;
    const off = v - i;
    const far = Math.min(1, Math.abs(off) / Math.max(4, n * 0.4));
    /* 離位置越遠，往旁邊錯開越多 */
    const push = (Math.sign(off) * far * d.slip * Math.min(w, h)) / 500;
    const [dx, dy] =
      d.cut === 'row' ? [push, 0] : d.cut === 'col' ? [0, push] : [push * 0.4, push * 0.4];
    const [x, y] = [to.x + dx, to.y + dy];
    items.push(
      src
        ? {
            type: 'image',
            source: src.source,
            x,
            y,
            w: to.w,
            h: to.h,
            crop: { x: from.x * kx, y: from.y * ky, w: from.w * kx, h: from.h * ky },
          }
        : rect(x, y, to.w, to.h, { fill: `hsl(${Math.round((v / n) * 300)} 60% 55%)` }),
    );
    if (off && d.tint)
      over.push(
        rect(x, y, to.w, to.h, { fill: d.color, opacity: (d.tint / 100) * (0.25 + far * 0.75) }),
      );
    if (d.marker && touched.has(i))
      over.push(
        rect(x, y, Math.max(2, to.w), Math.max(2, to.h), { fill: '#ffffff', opacity: 0.75 }),
      );
  });
  if (d.bars) {
    /* 每一條的「正確位置」畫成長條圖 */
    let p = '';
    if (d.cut === 'tile') {
      const bw = w / n;
      list.forEach((v, i) => {
        const q = ((v + 1) / n) * h * 0.3;
        p += `M${num(i * bw)} ${h}v${num(-q)}h${num(bw * 0.8)}V${h}Z`;
      });
    } else
      list.forEach((v, i) => {
        const a = s.spots[i]!;
        const q = (v + 1) / n;
        p +=
          d.cut === 'col'
            ? `M${a.x} ${h}v${num(-q * h * 0.3)}h${num(a.w * 0.8)}V${h}Z`
            : `M0 ${a.y}h${num(q * w * 0.3)}v${num(a.h * 0.8)}H0Z`;
      });
    if (m.phase !== 'done') over.push(path(p, { fill: d.color, opacity: 0.7 }));
  }
  items.push(...over);
  if (m.phase === 'done' && d.flash && m.after < 0.5)
    items.push(rect(0, 0, w, h, { fill: '#ffffff', opacity: 0.8 * (1 - m.after / 0.5) ** 2 }));
  if (m.phase !== 'done' || m.after < 0.7) items.push(...panel(d, s, m, w, h));
  return { width: w, height: h, items };
}
function panel(d: SortDoc, s: Show, m: ReturnType<typeof momentAt>, w: number, h: number): Shape[] {
  if (d.panel === 'none') return [];
  const total = Math.max(1, m.replay.ops.length);
  const done = m.phase === 'break' ? 1 - m.step / total : m.replay === s.break ? 1 : m.step / total;
  const u = Math.min(w, h) / 720;
  const label = d.text.trim();
  const pct = `${Math.round(done * 100)}%`;
  if (d.panel === 'bar') {
    const [x, y, bw, bh] = [w * 0.08, h - 74 * u, w * 0.84, 14 * u];
    return [
      rect(x - 18 * u, y - 48 * u, bw + 36 * u, 84 * u, {
        fill: '#05070b',
        opacity: 0.72,
        radius: 8 * u,
      }),
      text(label, x, y - 22 * u, fitSize(label, 25 * u, bw * 0.8), {
        fill: '#ffffff',
        weight: 700,
        family: PICTURE_FONT,
      }),
      text(pct, x + bw, y - 22 * u, 25 * u, {
        anchor: 'end',
        fill: d.color,
        weight: 700,
        family: PICTURE_MONO,
      }),
      rect(x, y, bw, bh, { fill: '#ffffff', opacity: 0.2, radius: bh / 2 }),
      ...(done > 0.005
        ? [rect(x, y, Math.max(bh, bw * done), bh, { fill: d.color, radius: bh / 2 })]
        : []),
    ];
  }
  const { compared, moved } = m.replay.tally(Math.min(m.step, m.replay.ops.length));
  const op: Op | undefined = m.replay.ops[Math.min(m.step, m.replay.ops.length - 1)];
  const hex = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');
  const now = !op || op[0] === 'a' ? '----' : `${hex(op[1])}:${hex(op[2])}`;
  const rows = [
    label,
    `演算法　${SORT_LABEL[d.sort].replace(/（.*）/, '')}`,
    `片段數　${s.spots.length}`,
    `比較　　${compared}`,
    `搬移　　${moved}`,
    `位址　　${now}`,
    `完成　　${pct}`,
  ];
  const [pw, line] = [Math.min(w * 0.6, 330 * u), 32 * u];
  const ph = rows.length * line + 26 * u;
  const [x, y] = [24 * u, 24 * u];
  return [
    rect(x, y, pw, ph, { fill: '#05070b', opacity: 0.76, stroke: alpha(d.color, 0.8), width: 2 }),
    ...rows.map((t, i) =>
      text(t, x + 18 * u, y + 29 * u + i * line, fitSize(t, (i ? 21 : 23) * u, pw - 36 * u), {
        fill: i ? '#dff5ef' : d.color,
        weight: i ? 500 : 700,
        family: i ? PICTURE_MONO : PICTURE_FONT,
      }),
    ),
  ];
}
export function sortClip(d: SortDoc, s: Show, src: Bitmap | null) {
  const { w, h } = sizeOf(d);
  return {
    width: w,
    height: h,
    duration: s.duration,
    loop: d.whole,
    frame: (t: number) => sortPicture(d, s, src, t),
  };
}
