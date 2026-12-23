/**
 * 把長短不一的句子排滿一塊長方形（純計算）。每一列的字都撐到一樣寬：一句佔一列、兩句並排，
 * 一句大的旁邊疊幾句小的，或好幾格並排。隨機排很多次，挑高度最接近、大小最合適的一次。
 */
import type { Random } from '@/core/vector/kit';

export interface Block {
  /** 第幾句 */
  id: number;
  /** 可以折成幾行：每一種的「寬 ÷ 高」 */
  ratios: readonly number[];
  /** 希望字多大（相對值） */
  want: number;
}
export interface Placed {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 用第幾種折法 */
  wrap: number;
}
interface Leaf {
  block: Block;
  wrap: number;
}
type Cell = Leaf[];
const ratioOf = (l: Leaf) => l.block.ratios[l.wrap]!;

/** 一格的「寬 ÷ 高」；疊起來的每一句都一樣寬 */
function stackHeight(cell: Cell, w: number, gap: number): number {
  return cell.reduce((s, l) => s + w / ratioOf(l), gap * (cell.length - 1));
}
/** 並排的格子一樣高、加起來剛好滿：二分找高度 */
export function rowWidths(cells: Cell[], width: number, gap: number): { h: number; w: number[] } {
  const room = width - gap * (cells.length - 1);
  if (cells.length === 1) return { h: stackHeight(cells[0]!, room, gap), w: [room] };
  /* 高 h 時：每格寬＝(h − 間隔) ÷ Σ(1 ÷ 比例) */
  const inv = cells.map((c) => c.reduce((s, l) => s + 1 / ratioOf(l), 0));
  const pads = cells.map((c) => gap * (c.length - 1));
  const a = inv.reduce((s, v) => s + 1 / v, 0);
  const b = inv.reduce((s, v, i) => s + pads[i]! / v, 0);
  const h = (room + b) / a;
  return { h, w: inv.map((v, i) => (h - pads[i]!) / v) };
}

function compose(blocks: readonly Block[], r: Random): Cell[][] {
  const rows: Cell[][] = [];
  const leaf = (block: Block): Leaf => ({
    block,
    wrap: r.next() < 0.6 ? 0 : r.int(0, block.ratios.length - 1),
  });
  let i = 0;
  const take = (n: number) => {
    i += n;
    return blocks.slice(i - n, i);
  };
  const lone = r.range(0.1, 0.7);
  /* 句子多或圖很寬時，一列要放好幾格才塞得下 */
  const wide = r.int(2, 6);
  while (i < blocks.length) {
    const left = blocks.length - i;
    const p = r.next();
    if (left === 1 || (p < lone && wide < 5)) {
      rows.push(take(1).map((b) => [leaf(b)]));
    } else if (wide > 2 && p < 0.8) {
      const cells: Cell[] = [];
      for (let n = r.int(2, wide); n > 0 && i < blocks.length; n--)
        cells.push(take(r.int(1, wide > 3 ? 3 : 2)).map(leaf));
      rows.push(cells);
    } else if (left === 2 || p < lone + (1 - lone) * 0.45) {
      rows.push(take(2).map((b) => [leaf(b)]));
    } else {
      /* 最大聲的自己一格，其他疊起來 */
      const pile = take(Math.min(left, r.int(3, 4)));
      const big = pile.reduce((m, b) => (b.want > m.want ? b : m));
      const cells: Cell[] = [[leaf(big)], pile.filter((b) => b !== big).map(leaf)];
      rows.push(r.next() < 0.5 ? cells : cells.reverse());
    }
  }
  return rows;
}
function place(rows: Cell[][], width: number, gap: number): { items: Placed[]; height: number } {
  const items: Placed[] = [];
  let y = 0;
  for (const cells of rows) {
    const { h, w } = rowWidths(cells, width, gap);
    let x = 0;
    cells.forEach((cell, k) => {
      let top = y;
      for (const l of cell) {
        const high = w[k]! / ratioOf(l);
        items.push({ id: l.block.id, x, y: top, w: w[k]!, h: high, wrap: l.wrap });
        top += high + gap;
      }
      x += w[k]! + gap;
    });
    y += h + gap;
  }
  return { items, height: Math.max(0, y - gap) };
}

/**
 * height 是 null 時高度自由（盡量讓字的大小合適）。回傳的寬不超過 width、高不超過 height。
 * lines(id, wrap)：那一種折法有幾行，用來算字的大小。
 */
export function pack(
  blocks: readonly Block[],
  width: number,
  height: number | null,
  gap: number,
  r: Random,
  lines: (id: number, wrap: number) => number,
  tries = 500,
): { items: Placed[]; width: number; height: number } {
  if (!blocks.length) return { items: [], width, height: height ?? 0 };
  const want = new Map(blocks.map((b) => [b.id, b.want]));
  let best: { items: Placed[]; height: number } | null = null;
  let low = Number.POSITIVE_INFINITY;
  for (let i = 0; i < tries; i++) {
    const p = place(compose(blocks, r), width, gap);
    if (p.items.some((v) => !(v.w > 0 && v.h > 0))) continue;
    const logs = p.items.map((v) => Math.log(v.h / lines(v.id, v.wrap) / want.get(v.id)!));
    const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
    const spread = logs.reduce((a, b) => a + (b - mean) ** 2, 0) / logs.length;
    const off = height === null ? 0 : Math.abs(Math.log(p.height / height));
    /* 太高要整個縮小，比太矮難看 */
    const over = height !== null && p.height > height ? 1.5 : 1;
    /* 小到看不清楚的句子 */
    const tiny =
      p.items.reduce((a, v) => a + Math.max(0, width / 64 / (v.h / lines(v.id, v.wrap)) - 1), 0) /
      p.items.length;
    const score = spread + off * 5 * over + tiny * 2;
    if (score < low) {
      low = score;
      best = p;
    }
  }
  best ??= place(
    blocks.map((block) => [[{ block, wrap: 0 }]]),
    width,
    gap,
  );
  if (height === null) return { ...best, width };
  if (best.height > height) {
    const k = height / best.height;
    return {
      width: width * k,
      height,
      items: best.items.map((v) => ({ ...v, x: v.x * k, y: v.y * k, w: v.w * k, h: v.h * k })),
    };
  }
  /* 差一點點的高度分給每一列的間隔 */
  const tops = [...new Set(best.items.filter((v) => v.x < 0.01).map((v) => v.y))];
  const rowTop = (y: number) => tops.filter((t) => t <= y + 0.01).length - 1;
  const extra = tops.length > 1 ? (height - best.height) / (tops.length - 1) : 0;
  /* 疊起來的那格也跟著往下推，所以每一句最多多推自己上面那幾列 */
  return {
    width,
    height,
    items:
      extra > gap * 3 + 40
        ? best.items
        : best.items.map((v) => ({ ...v, y: v.y + rowTop(v.y) * extra })),
  };
}
