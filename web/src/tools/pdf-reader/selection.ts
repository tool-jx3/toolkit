/**
 * 頁面上的選取：透明的文字疊在頁面的圖上，用瀏覽器本來的選取，但滑鼠的位置自己換成文字的位置——
 * 瀏覽器碰到空白處會跳到不相干的文字，這裡一律選同一欄裡最近的那一行。複製時從段落的文字切出來。
 */
import type { Block } from '@/core/pdf/reading/columns';
import { type Paragraph, textBetween } from '@/core/pdf/reading/paragraphs';

/** 一頁上疊的文字：每一行在哪裡、有哪些元素 */
export interface SheetText {
  width: number;
  height: number;
  blocks: readonly Block[];
  lines: { block: number; baseline: number; size: number; spans: HTMLElement[] }[];
}

const sheets = new WeakMap<Element, SheetText>();
export const registerSheet = (el: Element, text: SheetText) => sheets.set(el, text);

/** 文字元素對應段落的哪一段（寫在 data-* 上） */
export const spanData = (para: number, start: number, end: number) => ({
  'data-span': `${para} ${start} ${end}`,
});

interface Caret {
  node: Text;
  offset: number;
}

const outside = (v: number, from: number, to: number) => Math.max(from - v, 0, v - to);

function nearest<T>(list: Iterable<T>, distance: (item: T) => number): T | null {
  let best: T | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const item of list) {
    const d = distance(item);
    if (d < least) {
      least = d;
      best = item;
    }
  }
  return best;
}

/** 第一個「中央在指標右邊」的字 */
function offsetAt(node: Text, x: number): number {
  const range = document.createRange();
  let low = 0;
  let high = node.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    range.setStart(node, mid);
    range.setEnd(node, mid + 1);
    const box = range.getBoundingClientRect();
    if ((box.left + box.right) / 2 < x) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** 離畫面上這一點最近的文字位置：先找頁、再找塊、再找行、最後找字 */
export function caretAt(root: Element, clientX: number, clientY: number): Caret | null {
  const pages = [...root.querySelectorAll('[data-sheet]')].flatMap((el) => {
    const text = sheets.get(el);
    return text?.lines.length ? [{ text, box: el.getBoundingClientRect() }] : [];
  });
  const page = nearest(pages, (p) => outside(clientY, p.box.top, p.box.bottom));
  if (!page) return null;
  const { text, box } = page;
  const x = ((clientX - box.left) / box.width) * text.width;
  const y = ((clientY - box.top) / box.height) * text.height;

  const block = nearest(new Set(text.lines.map((l) => l.block)), (i) => {
    const b = text.blocks[i];
    return Math.hypot(outside(x, b.x0, b.x1), outside(y, b.y0, b.y1));
  });
  const lines = text.lines.filter((l) => l.block === block);
  const line = nearest(lines, (l) => Math.abs(l.baseline - l.size * 0.4 - y));
  if (!line) return null;
  const nodeOf = (span: HTMLElement | undefined) => span?.firstChild as Text | null | undefined;
  const at = (node: Text | null | undefined, offset?: number): Caret | null =>
    node ? { node, offset: offset ?? node.length } : null;

  /* 在第一行上面、最後一行下面：選到那一塊的開頭、結尾 */
  if (line === lines[0] && y < line.baseline - line.size * 1.5) return at(nodeOf(line.spans[0]), 0);
  if (line === lines.at(-1) && y > line.baseline + line.size * 0.8) {
    return at(nodeOf(line.spans.at(-1)));
  }
  const span = nearest(line.spans, (s) => {
    const r = s.getBoundingClientRect();
    return outside(clientX, r.left, r.right);
  });
  const node = nodeOf(span ?? undefined);
  return node ? at(node, offsetAt(node, clientX)) : null;
}

/** 選取範圍在閱讀區裡時才回傳 */
export function rangeIn(root: Element): Range | null {
  const sel = getSelection();
  if (!sel?.rangeCount || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  return root.contains(range.commonAncestorContainer) ? range : null;
}

/** 選到的文字，照段落的順序與換行的設定；side：選的是頁面上的字，還是旁邊的文字 */
export function selectedText(
  root: Element,
  range: Range,
  side: 'page' | 'text',
  paras: readonly Paragraph[],
): string {
  let from: { para: number; at: number } | null = null;
  let to: { para: number; at: number } | null = null;
  for (const el of root.querySelectorAll<HTMLElement>(`[data-side="${side}"] [data-span]`)) {
    const node = el.firstChild as Text | null;
    if (!node || !range.intersectsNode(node)) continue;
    const [para, start, end] = (el.dataset.span ?? '').split(' ').map(Number);
    const a = range.startContainer === node ? range.startOffset : 0;
    const b = range.endContainer === node ? range.endOffset : node.length;
    const first = Math.min(end, start + a);
    const last = Math.min(end, start + b);
    if (first >= last) continue;
    from ??= { para, at: first };
    to = { para, at: last };
  }
  return from && to ? textBetween(paras, from, to) : '';
}
