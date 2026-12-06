/**
 * 說明文字裡的關鍵字標記（規格 F40～F44）：
 * - `[名字]` 插入關鍵字：先找「硬幣1」～「硬幣9」（硬幣的圖示），再找自己的關鍵字，再找素材包的狀態效果（依檔名）；
 *   都找不到時照原樣顯示方括號與文字。
 * - 名字比對不分大小寫、全形半形，底線與空白視為相同（素材包的檔名用底線代替空白）。
 * 純函式，不碰 DOM。
 */
import type { Keyword } from './model';

/** 標記的名字最長幾個字 */
export const MARK_MAX = 40;

export type MarkToken =
  | { kind: 'text'; text: string }
  | { kind: 'newline' }
  | { kind: 'mark'; name: string; raw: string };

/** 把說明切成文字、換行、標記 */
export function parseMarks(text: string): MarkToken[] {
  const out: MarkToken[] = [];
  let buf = '';
  const flush = () => {
    if (buf) out.push({ kind: 'text', text: buf });
    buf = '';
  };
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') {
      flush();
      out.push({ kind: 'newline' });
      i++;
      continue;
    }
    if (ch === '[') {
      const end = text.indexOf(']', i + 1);
      const inner = end > i ? text.slice(i + 1, end) : '';
      if (end > i && inner.length >= 1 && inner.length <= MARK_MAX && !/[[\n]/.test(inner)) {
        flush();
        out.push({ kind: 'mark', name: inner, raw: text.slice(i, end + 1) });
        i = end + 1;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

/** 比對用的鍵：全形轉半形、小寫、空白與底線統一成底線、去頭尾 */
export function markKey(name: string): string {
  return name
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '_');
}

/** 素材包的狀態效果（鍵 → 顯示的名字） */
export interface PackStatus {
  key: string;
  name: string;
}

export type ResolvedMark =
  | { kind: 'coin'; n: number }
  | { kind: 'keyword'; keyword: Keyword }
  | { kind: 'pack'; status: PackStatus }
  | null;

const COIN = /^硬幣\s*([1-9])$/;

export interface MarkContext {
  keywords: readonly Keyword[];
  /** 素材包的狀態效果：markKey(名字) → 狀態效果（沒有載入素材包時是空的） */
  packStatus: ReadonlyMap<string, PackStatus>;
}

/** 建立名字 → 關鍵字的對照（同名時第一個為準） */
export function keywordIndex(keywords: readonly Keyword[]): Map<string, Keyword> {
  const m = new Map<string, Keyword>();
  for (const k of keywords) {
    const key = markKey(k.name);
    if (key && !m.has(key)) m.set(key, k);
  }
  return m;
}

export function resolveMark(
  name: string,
  ctx: MarkContext,
  index: Map<string, Keyword> = keywordIndex(ctx.keywords),
): ResolvedMark {
  const n = name.normalize('NFKC').trim();
  const coin = COIN.exec(n);
  if (coin) return { kind: 'coin', n: Number(coin[1]) };
  const key = markKey(n);
  const kw = index.get(key);
  if (kw) return { kind: 'keyword', keyword: kw };
  const st = ctx.packStatus.get(key);
  if (st) return { kind: 'pack', status: st };
  return null;
}

/** 在選取範圍（或游標）放進 `[名字]`，回傳新的文字與游標位置 */
export function insertMark(
  text: string,
  start: number,
  end: number,
  name: string,
): { text: string; caret: number } {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const mark = `[${name}]`;
  return { text: text.slice(0, s) + mark + text.slice(e), caret: s + mark.length };
}

/** 說明裡用到、但找不到的標記（給提醒用；不重複） */
export function unknownMarks(text: string, ctx: MarkContext): string[] {
  const index = keywordIndex(ctx.keywords);
  const out = new Set<string>();
  for (const t of parseMarks(text))
    if (t.kind === 'mark' && !resolveMark(t.name, ctx, index)) out.add(t.name);
  return [...out];
}

/** 純文字（標記換成名字；搜尋、無障礙用） */
export function plainText(text: string, ctx: MarkContext): string {
  const index = keywordIndex(ctx.keywords);
  return parseMarks(text)
    .map((t) => {
      if (t.kind === 'text') return t.text;
      if (t.kind === 'newline') return '\n';
      const r = resolveMark(t.name, ctx, index);
      if (!r) return t.raw;
      if (r.kind === 'coin') return `硬幣${r.n}`;
      if (r.kind === 'keyword') return r.keyword.name;
      return r.status.name;
    })
    .join('');
}
