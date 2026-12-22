import { PICTURE_FONT, type Picture, type Shape } from '@/core/vector';
import { alpha, circle, fitSize, mix, path, rect, text } from '@/core/vector/kit';
import type { Clock, ClockDoc } from './model';

export const CELL = { w: 400, h: 470 };
const LOOK = {
  paper: { back: '#efe7d3', ink: '#2c2620', soft: '#6e6353', empty: '#fbf7ea' },
  dark: { back: '#1c1e24', ink: '#f1efe9', soft: '#a9abb3', empty: '#2c2f38' },
  none: { back: '', ink: '#23201c', soft: '#5d574c', empty: '#fbf8ef' },
} as const;

const R = 156;
/** 圓點怎麼排：一排幾個、幾排、間距 */
function dotGrid(size: number) {
  const per = size <= 5 ? size : size <= 10 ? Math.ceil(size / 2) : size <= 18 ? 6 : 8;
  const rows = Math.ceil(size / per);
  return { per, rows, pitch: Math.min(76, 348 / per, 290 / rows) };
}
const BAR_GAP = 12;
/** 長條超過 12 格分兩排 */
const barRows = (size: number) => (size > 12 ? { rows: 2, h: 84 } : { rows: 1, h: 118 });
/** 比圓的鐘矮多少（上下各少這麼多）：格子跟著變矮，名稱才不會離圖太遠 */
function liftOf(c: Clock): number {
  if (c.kind === 'circle') return 0;
  if (c.kind === 'bar') {
    const { rows, h } = barRows(c.size);
    return R - (rows * h + (rows - 1) * BAR_GAP) / 2;
  }
  const { rows, pitch } = dotGrid(c.size);
  return R - ((rows - 1) / 2 + 0.38) * pitch;
}

/** 一個鐘：畫在 CELL 寬、CELL.h − lift × 2 高的格子裡 */
export function clockShapes(
  c: Clock,
  theme: ClockDoc['theme'],
  value = c.value,
  lift = liftOf(c),
): Shape[] {
  const l = LOOK[theme];
  const cx = CELL.w / 2;
  const cy = 200 - lift;
  const out: Shape[] = [];
  const full = value >= c.size;
  const line = { stroke: l.ink, width: 6 };
  if (c.kind === 'circle') {
    out.push(circle(cx, cy, R, { fill: l.empty }));
    let on = '';
    let cuts = '';
    for (let i = 0; i < c.size; i++) {
      const a0 = (i / c.size) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / c.size) * Math.PI * 2 - Math.PI / 2;
      const p = (a: number) =>
        `${(cx + Math.cos(a) * R).toFixed(2)} ${(cy + Math.sin(a) * R).toFixed(2)}`;
      if (i < value) on += `M${cx} ${cy}L${p(a0)}A${R} ${R} 0 ${c.size === 1 ? 1 : 0} 1 ${p(a1)}Z`;
      cuts += `M${cx} ${cy}L${p(a0)}`;
    }
    if (on) out.push(path(on, { fill: c.color }));
    out.push(
      path(cuts, { ...line, width: c.size > 12 ? 3.5 : 5 }),
      circle(cx, cy, R, { ...line, width: 9 }),
      circle(cx, cy, 11, { fill: l.ink }),
    );
  } else if (c.kind === 'bar') {
    const { rows, h } = barRows(c.size);
    const per = Math.ceil(c.size / rows);
    const gap = 5;
    const w = (344 - gap * (per - 1)) / per;
    for (let i = 0; i < c.size; i++) {
      const row = Math.floor(i / per);
      const x = 28 + (i % per) * (w + gap);
      const y = cy - (rows * h + (rows - 1) * BAR_GAP) / 2 + row * (h + BAR_GAP);
      out.push(
        rect(x, y, w, h, {
          fill: i < value ? c.color : l.empty,
          stroke: l.ink,
          width: 4,
          radius: Math.min(8, w / 4),
        }),
      );
      if (i < value)
        out.push(
          rect(x + 5, y + 5, w - 10, h * 0.28, { fill: '#ffffff', opacity: 0.22, radius: 4 }),
        );
    }
  } else {
    const { per, rows, pitch } = dotGrid(c.size);
    const r = pitch * 0.38;
    for (let i = 0; i < c.size; i++) {
      const row = Math.floor(i / per);
      const n = Math.min(per, c.size - row * per);
      const x = cx + ((i % per) - (n - 1) / 2) * pitch;
      const y = cy + (row - (rows - 1) / 2) * pitch;
      out.push(
        circle(x, y, r, {
          fill: i < value ? c.color : l.empty,
          stroke: l.ink,
          width: Math.max(3, r * 0.17),
        }),
      );
      if (i < value)
        out.push(circle(x - r * 0.28, y - r * 0.3, r * 0.22, { fill: '#ffffff', opacity: 0.4 }));
    }
  }
  const name = c.name.trim();
  if (name)
    out.push(
      text(name, cx, 392 - lift * 2, fitSize(name, 38, 372), {
        anchor: 'middle',
        fill: full ? mix(c.color, l.ink, 0.15) : l.ink,
        weight: 900,
        family: PICTURE_FONT,
      }),
    );
  out.push(
    text(`${value} / ${c.size}`, cx, 434 - lift * 2, 27, {
      anchor: 'middle',
      fill: l.soft,
      weight: 700,
    }),
  );
  return out;
}
export function clockPicture(c: Clock, theme: ClockDoc['theme'], value = c.value): Picture {
  const l = LOOK[theme];
  const height = CELL.h - liftOf(c) * 2;
  return {
    width: CELL.w,
    height,
    items: [
      ...(l.back ? [rect(0, 0, CELL.w, height, { fill: l.back, radius: 22 })] : []),
      ...clockShapes(c, theme, value),
    ],
  };
}

export const M = 40;
/** 同一排的鐘用同一個高度，名稱才會對齊 */
const rowLift = (d: ClockDoc, row: number) => {
  const cols = columnsOf(d);
  return Math.min(R, ...d.clocks.slice(row * cols, (row + 1) * cols).map(liftOf));
};
const rowTop = (d: ClockDoc, row: number) => {
  let y = M + (d.title.trim() ? 90 : 0);
  for (let i = 0; i < row; i++) y += CELL.h - rowLift(d, i) * 2;
  return y;
};
/** 整張：第 i 個鐘的格子在哪裡、多高 */
export function cellAt(d: ClockDoc, i: number) {
  const cols = columnsOf(d);
  const row = Math.floor(i / cols);
  const n = Math.min(cols, d.clocks.length - row * cols);
  const lift = rowLift(d, row);
  return {
    x: M + (i % cols) * CELL.w + ((cols - n) * CELL.w) / 2,
    y: rowTop(d, row),
    h: CELL.h - lift * 2,
    lift,
  };
}
const columnsOf = (d: ClockDoc) => Math.max(1, Math.min(d.columns, d.clocks.length));
export function boardPicture(d: ClockDoc, gm: boolean): Picture {
  const l = LOOK[d.theme];
  const cols = columnsOf(d);
  const rows = Math.max(1, Math.ceil(d.clocks.length / cols));
  const title = d.title.trim();
  const width = M * 2 + cols * CELL.w;
  const height = d.clocks.length ? rowTop(d, rows) + M : M * 2 + (title ? 90 : 0) + CELL.h;
  const items: Shape[] = l.back ? [rect(0, 0, width, height, { fill: l.back })] : [];
  if (title)
    items.push(
      text(title, width / 2, 74, fitSize(title, 52, width - 80), {
        anchor: 'middle',
        fill: l.ink,
        weight: 900,
      }),
    );
  d.clocks.forEach((c, i) => {
    const { x, y, lift } = cellAt(d, i);
    items.push({ type: 'group', x, y, items: clockShapes(c, d.theme, c.value, lift) });
    if (gm && c.gmOnly)
      items.push(
        rect(x + 10, y, 132, 34, { fill: alpha('#7a1d18', 0.9), radius: 17 }),
        text('主持人專用', x + 76, y + 18, 20, { anchor: 'middle', fill: '#ffffff', weight: 700 }),
      );
  });
  return { width, height, items };
}
