/**
 * 盤面配置（規格 F40～F49、3.7）：面板的位置是左上角的格座標（原點在盤面中央，同 CCFOLIA），大小跟著表的按鈕大小。
 * 這裡只有純計算（不依賴 React 與 DOM）：吸附、移動、對齊、等間隔、自動排列、放新面板的位置。
 */
import { roundGrid } from '@/ccfolia';
import type { Box } from '@/core/layout';
import { type Doc, type Panel, RANGES } from './model';

export interface PanelBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 取整（剛好 .5 往絕對值大的方向，同 CCFOLIA 的換算）並夾在範圍內 */
const clampPos = (v: number) => Math.min(RANGES.pos[1], Math.max(RANGES.pos[0], roundGrid(v)));

/** 面板的範圍（找不到表時 null） */
export function panelBoxes(d: Pick<Doc, 'panels' | 'tables'>): PanelBox[] {
  const size = new Map(d.tables.map((t) => [t.id, t.style]));
  const out: PanelBox[] = [];
  for (const p of d.panels) {
    const s = size.get(p.tableId);
    if (s) out.push({ id: p.id, x: p.x, y: p.y, w: s.w, h: s.h });
  }
  return out;
}

/** 吸附格線：四捨五入到 grid 的倍數（grid ≤ 1 時只取整） */
export function snapTo(v: number, grid: number): number {
  if (grid <= 1) return roundGrid(v);
  return roundGrid(v / grid) * grid;
}

/** 這些面板一起移動 (dx, dy) 格（座標夾在範圍內） */
export function movePanels(
  panels: Panel[],
  ids: ReadonlySet<string>,
  dx: number,
  dy: number,
): void {
  for (const p of panels) {
    if (!ids.has(p.id)) continue;
    p.x = clampPos(p.x + dx);
    p.y = clampPos(p.y + dy);
  }
}

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

/**
 * 對齊（兩個以上）：左／右／上／下對齊選取範圍的邊；水平置中、垂直置中對齊選取範圍的中線（取整）。
 * 回傳每個面板的新座標。
 */
export function alignBoxes(
  boxes: readonly PanelBox[],
  mode: AlignMode,
): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  if (boxes.length < 2) return out;
  const left = Math.min(...boxes.map((b) => b.x));
  const right = Math.max(...boxes.map((b) => b.x + b.w));
  const top = Math.min(...boxes.map((b) => b.y));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h));
  for (const b of boxes) {
    let { x, y } = b;
    if (mode === 'left') x = left;
    else if (mode === 'right') x = right - b.w;
    else if (mode === 'center') x = roundGrid((left + right - b.w) / 2);
    else if (mode === 'top') y = top;
    else if (mode === 'bottom') y = bottom - b.h;
    else y = roundGrid((top + bottom - b.h) / 2);
    out.set(b.id, { x: clampPos(x), y: clampPos(y) });
  }
  return out;
}

/**
 * 等間隔（三個以上）：依位置排好，頭尾不動，中間的面板讓相鄰的空隙相等（取整，誤差累積在最後一個空隙）。
 */
export function distributeBoxes(
  boxes: readonly PanelBox[],
  axis: 'x' | 'y',
): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  if (boxes.length < 3) return out;
  const len = (b: PanelBox) => (axis === 'x' ? b.w : b.h);
  const pos = (b: PanelBox) => (axis === 'x' ? b.x : b.y);
  const sorted = [...boxes].sort((a, b) => pos(a) - pos(b) || pos(a) + len(a) - (pos(b) + len(b)));
  const start = pos(sorted[0]);
  const end = Math.max(...sorted.map((b) => pos(b) + len(b)));
  const total = sorted.reduce((s, b) => s + len(b), 0);
  const gap = (end - start - total) / (sorted.length - 1);
  let cursor = start;
  sorted.forEach((b, i) => {
    const p = i === sorted.length - 1 ? end - len(b) : roundGrid(cursor);
    out.set(b.id, axis === 'x' ? { x: clampPos(p), y: b.y } : { x: b.x, y: clampPos(p) });
    cursor += len(b) + gap;
  });
  return out;
}

/**
 * 自動排列：照清單的順序排成 columns 欄，欄寬＝那一欄最寬的面板、列高＝那一列最高的面板，間隔 gap 格；
 * 整組的中心放在 (cx, cy)（預設盤面中央；左上角取整）。
 */
export function arrangeBoxes(
  boxes: readonly PanelBox[],
  columns: number,
  gap: number,
  center: { x: number; y: number } = { x: 0, y: 0 },
): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  if (!boxes.length) return out;
  const cols = Math.max(1, Math.min(columns, boxes.length));
  const rows = Math.ceil(boxes.length / cols);
  const colW = Array.from({ length: cols }, (_, c) =>
    Math.max(...boxes.filter((_, i) => i % cols === c).map((b) => b.w)),
  );
  const rowH = Array.from({ length: rows }, (_, r) =>
    Math.max(...boxes.slice(r * cols, (r + 1) * cols).map((b) => b.h)),
  );
  const width = colW.reduce((s, w) => s + w, 0) + gap * (cols - 1);
  const height = rowH.reduce((s, h) => s + h, 0) + gap * (rows - 1);
  const x0 = roundGrid(center.x - width / 2);
  const y0 = roundGrid(center.y - height / 2);
  boxes.forEach((b, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = x0 + colW.slice(0, c).reduce((s, w) => s + w + gap, 0);
    const y = y0 + rowH.slice(0, r).reduce((s, h) => s + h + gap, 0);
    out.set(b.id, { x: clampPos(x), y: clampPos(y) });
  });
  return out;
}

/** 面板的外接範圍（沒有面板時 null） */
export function boundsOf(boxes: readonly PanelBox[]): Box | null {
  if (!boxes.length) return null;
  const left = Math.min(...boxes.map((b) => b.x));
  const top = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.w));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * 新面板放哪裡：沒有面板時放在盤面中央；有的話接在現有面板的下面（左邊對齊外接範圍、間隔 gap 格），
 * 好幾個時排成一列往右接。
 */
export function placeNewBoxes(
  existing: readonly PanelBox[],
  sizes: readonly { w: number; h: number }[],
  gap: number,
  columns: number,
): { x: number; y: number }[] {
  if (!sizes.length) return [];
  const bounds = boundsOf(existing);
  if (!bounds) {
    const fake = sizes.map((s, i) => ({ id: String(i), x: 0, y: 0, w: s.w, h: s.h }));
    const placed = arrangeBoxes(fake, columns, gap);
    return fake.map((b) => placed.get(b.id) ?? { x: 0, y: 0 });
  }
  const out: { x: number; y: number }[] = [];
  let x = bounds.x;
  const y = bounds.y + bounds.height + gap;
  for (const s of sizes) {
    out.push({ x: clampPos(x), y: clampPos(y) });
    x += s.w + gap;
  }
  return out;
}

/** 盤面預覽要看到的範圍：盤面＋所有面板，四周多 2 格 */
export function viewWorld(
  board: { width: number; height: number },
  boxes: readonly PanelBox[],
): Box {
  const bx = -board.width / 2;
  const by = -board.height / 2;
  let left = bx;
  let top = by;
  let right = bx + board.width;
  let bottom = by + board.height;
  for (const b of boxes) {
    left = Math.min(left, b.x);
    top = Math.min(top, b.y);
    right = Math.max(right, b.x + b.w);
    bottom = Math.max(bottom, b.y + b.h);
  }
  const m = 2;
  return { x: left - m, y: top - m, width: right - left + m * 2, height: bottom - top + m * 2 };
}

/** 點到哪個面板（後面的在上面；沒有時 null） */
export function hitPanel(boxes: readonly PanelBox[], wx: number, wy: number): PanelBox | null {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) return b;
  }
  return null;
}
