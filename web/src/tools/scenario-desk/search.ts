/** 全文搜尋、取代，與「同一個詞有沒有寫成兩種」。 */
import type { Node as PmNode } from '@tiptap/pm/model';
import { EditorState } from '@tiptap/pm/state';
import type { Doc, Docs, Page } from './model';
import { schema } from './schema';

export interface Hit {
  page: string;
  /** 內文裡的位置；null＝在標題（頁面或卡片）裡 */
  from: number | null;
  /** 前後文：[前面, 找到的, 後面] */
  around: [string, string, string];
}

const nodes = new WeakMap<Doc, PmNode>();
export function toNode(doc: Doc): PmNode {
  let n = nodes.get(doc);
  if (!n) {
    n = schema.nodeFromJSON(doc);
    nodes.set(doc, n);
  }
  return n;
}

/** 一段文字裡每一個找到的位置（不分大小寫；長度不會因為轉小寫而變的才轉） */
export function indexesOf(text: string, query: string): number[] {
  if (!query) return [];
  const low = text.toLowerCase();
  const same = low.length === text.length;
  const [t, q] = same ? [low, query.toLowerCase()] : [text, query];
  const out: number[] = [];
  for (let i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + q.length)) out.push(i);
  return out;
}

/** 在一段文字裡找到的位置；沒有另外給時照 indexesOf */
type Finder = (text: string, query: string) => number[];

/** 內文裡找到的範圍：一段一段找，粗體、顏色切開的字也找得到 */
export function rangesIn(
  doc: PmNode,
  query: string,
  find: Finder = indexesOf,
): { from: number; to: number; text: string; at: number }[] {
  const out: { from: number; to: number; text: string; at: number }[] = [];
  if (!query) return out;
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    /* 換行等佔一格的節點用一個不會被找到的字補位，位置才對得上 */
    const text = node.textBetween(0, node.content.size, undefined, '\ufffc');
    for (const at of find(text, query)) {
      const from = pos + 1 + at;
      out.push({ from, to: from + query.length, text, at });
    }
    return false;
  });
  return out;
}

const AROUND = 14;
const cut = (text: string, at: number, length: number): [string, string, string] => [
  (at > AROUND ? '…' : '') + text.slice(Math.max(0, at - AROUND), at).replaceAll('\ufffc', ' '),
  text.slice(at, at + length),
  text.slice(at + length, at + length + AROUND * 2).replaceAll('\ufffc', ' '),
];

/** 有標題欄的節點（卡片、框） */
function titles(doc: PmNode): { pos: number; title: string }[] {
  const out: { pos: number; title: string }[] = [];
  doc.descendants((n, pos) => {
    if ((n.type.name === 'sendCard' || n.type.name === 'callout') && n.attrs.title)
      out.push({ pos, title: n.attrs.title });
    return !n.isTextblock;
  });
  return out;
}

export function findAll(
  pages: readonly Page[],
  docs: Docs,
  query: string,
  limit = 500,
): { hits: Hit[]; more: boolean } {
  const hits: Hit[] = [];
  for (const p of pages) {
    for (const at of indexesOf(p.title, query))
      hits.push({ page: p.id, from: null, around: cut(p.title, at, query.length) });
    const doc = docs[p.id];
    if (doc) {
      const node = toNode(doc);
      const found: { pos: number; hit: Hit }[] = [
        ...titles(node).flatMap((t) =>
          indexesOf(t.title, query).map((at) => ({
            pos: t.pos,
            hit: { page: p.id, from: t.pos, around: cut(t.title, at, query.length) },
          })),
        ),
        ...rangesIn(node, query).map((r) => ({
          pos: r.from,
          hit: { page: p.id, from: r.from, around: cut(r.text, r.at, query.length) },
        })),
      ];
      found.sort((a, b) => a.pos - b.pos);
      hits.push(...found.map((f) => f.hit));
    }
    if (hits.length > limit) return { hits: hits.slice(0, limit), more: true };
  }
  return { hits, more: false };
}

/** 一段文字裡全部換掉（預設不分大小寫） */
export function replaceText(
  text: string,
  query: string,
  to: string,
  find: Finder = indexesOf,
): { text: string; count: number } {
  const at = find(text, query);
  let out = '';
  let from = 0;
  for (const i of at) {
    out += text.slice(from, i) + to;
    from = i + query.length;
  }
  return { text: out + text.slice(from), count: at.length };
}

/** 內文與卡片標題裡全部換掉；粗體、顏色照舊。沒有找到時傳回 null */
export function replaceInDoc(
  doc: Doc,
  query: string,
  to: string,
  find: Finder = indexesOf,
): { doc: Doc; count: number } | null {
  const node = toNode(doc);
  const tr = EditorState.create({ doc: node, schema }).tr;
  let count = 0;
  for (const t of titles(node)) {
    const r = replaceText(t.title, query, to, find);
    if (r.count) tr.setNodeAttribute(t.pos, 'title', r.text);
    count += r.count;
  }
  for (const r of rangesIn(node, query, find).reverse()) {
    tr.insertText(to, r.from, r.to);
    count++;
  }
  return count ? { doc: tr.doc.toJSON() as Doc, count } : null;
}

/* ---------- 同一個詞的不同寫法 ---------- */

/** 繁體中文常見的兩種寫法；意思會因為字而不同的（布置／布料）只收整個詞 */
const COMMON = `台灣 臺灣
舞台 舞臺
月台 月臺
陽台 陽臺
裡 裏
身分 身份
部分 部份
計畫 計劃
佔據 占據
佔領 占領
佈置 布置
公布 公佈
布告 佈告
散布 散佈
週末 周末
聯絡 連絡
瞭解 了解
啟動 啓動
床 牀
線索 綫索
香菸 香煙
嚐試 嘗試
秘密 祕密
神秘 神祕
鑰匙 鎖匙
主持人 GM`;

export interface Variant {
  /** 寫法 → 出現幾次（多的在前面） */
  forms: { text: string; count: number }[];
}

const parseGroups = (s: string): string[][] =>
  s
    .split('\n')
    .map((l) => [...new Set(l.split(/[\s,，、/／]+/).filter(Boolean))])
    .filter((g) => g.length > 1);

/** 片假名的長音：エレベーター／エレベータ；全形與半形的英文數字 */
function autoGroups(text: string): string[][] {
  const groups = new Map<string, Set<string>>();
  const add = (key: string, form: string) => {
    const g = groups.get(key) ?? new Set();
    g.add(form);
    groups.set(key, g);
  };
  for (const w of text.match(/[ァ-ヺー]{3,}/g) ?? []) add(w.replace(/ー+$/, ''), w);
  for (const w of text.match(/[A-Za-zＡ-Ｚａ-ｚ][A-Za-z0-9Ａ-Ｚａ-ｚ０-９]+/g) ?? [])
    add(w.normalize('NFKC').toLowerCase(), w);
  return [...groups.values()].filter((g) => g.size > 1).map((g) => [...g]);
}

/**
 * 一種寫法出現在哪裡（大小寫要一樣）。英文字要整個字才算（Bob 不算在 Bobby 裡）；
 * 包在同一組比較長的寫法裡的不算（エレベーター 裡的 エレベータ）。算幾個與統一寫法都用這一份。
 */
export const formFinder =
  (group: readonly string[]): Finder =>
  (text, word) => {
    if (!word) return [];
    if (/^[A-Za-zＡ-Ｚａ-ｚ0-9０-９]+$/.test(word))
      return [...text.matchAll(/[A-Za-z0-9Ａ-Ｚａ-ｚ０-９]+/g)]
        .filter((m) => m[0] === word)
        .map((m) => m.index);
    const all = (w: string) => {
      const out: number[] = [];
      for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + w.length)) out.push(i);
      return out;
    };
    const longer = group
      .filter((o) => o !== word && o.includes(word))
      .flatMap((o) => all(o).map((at) => [at, at + o.length] as const));
    return all(word).filter((at) => !longer.some(([a, b]) => at >= a && at + word.length <= b));
  };

export function findVariants(text: string, custom = ''): Variant[] {
  const out: Variant[] = [];
  const seen = new Set<string>();
  for (const g of [...parseGroups(custom), ...parseGroups(COMMON), ...autoGroups(text)]) {
    const key = [...g].sort().join('\n');
    if (seen.has(key)) continue;
    seen.add(key);
    const find = formFinder(g);
    const forms = g
      .map((w) => ({ text: w, count: find(text, w).length }))
      .filter((f) => f.count > 0)
      .sort((a, b) => b.count - a.count);
    if (forms.length > 1) out.push({ forms });
  }
  return out;
}
