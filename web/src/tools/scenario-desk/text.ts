/**
 * 內文 → 文字：複製、送到 Discord、字數、匯出文字檔都從這裡。只看資料，不碰畫面。
 */
import { asOneOf, asText } from '@/core/storage';
import {
  CALLOUT_KINDS,
  CALLOUT_NAMES,
  CARD_KINDS,
  CARD_NAMES,
  type Doc,
  type Docs,
  type Page,
  type Sent,
  type Speaker,
} from './model';
import type { CalloutAttrs, CardAttrs } from './schema';

/** 不是文字就當成空的 */
export const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export const kids = (n: Doc): Doc[] => n.content ?? [];

export const cardAttrs = (n: Doc): CardAttrs => ({
  id: asText(n.attrs?.id, '', 80),
  kind: asOneOf(n.attrs?.kind, CARD_KINDS, 'desc'),
  title: asText(n.attrs?.title, '', 200),
  speaker: asText(n.attrs?.speaker, '', 80),
  channel: asText(n.attrs?.channel, '', 80),
});

export const calloutAttrs = (n: Doc): CalloutAttrs => ({
  kind: asOneOf(n.attrs?.kind, CALLOUT_KINDS, 'gm'),
  title: asText(n.attrs?.title, '', 200),
  folded: n.attrs?.folded === true,
});

/** 走過每一個節點；fn 傳回 false 就不往裡面走 */
export function walk(node: Doc, fn: (n: Doc) => unknown): void {
  if (fn(node) === false) return;
  for (const c of kids(node)) walk(c, fn);
}

export type TextStyle = 'plain' | 'discord' | 'markdown';

export interface TextOptions {
  style: TextStyle;
  /** 有注音的字：附在括號裡，或不要 */
  ruby: 'paren' | 'drop';
}

const PLAIN: TextOptions = { style: 'plain', ruby: 'paren' };

const escapeMd = (s: string) => s.replace(/[\\*_~`|]/g, '\\$&');

function inlineText(node: Doc, o: TextOptions): string {
  let out = '';
  for (const n of kids(node)) {
    if (n.type === 'hardBreak') {
      out += o.style === 'markdown' ? '  \n' : '\n';
      continue;
    }
    if (n.type !== 'text' || !n.text) continue;
    const marks = new Map((n.marks ?? []).map((m) => [m.type, m]));
    const rt = o.ruby === 'paren' ? asText(marks.get('ruby')?.attrs?.rt, '', 100) : '';
    const raw = rt ? `${n.text}（${rt}）` : n.text;
    if (o.style === 'plain') {
      out += raw;
      continue;
    }
    let s = escapeMd(raw);
    /* 記號要貼著字：前後的空白放在外面 */
    const wrap = (mark: string) => {
      s = s.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, a, b, c) =>
        b ? `${a}${mark}${b}${mark}${c}` : a + c,
      );
    };
    if (marks.has('italic')) wrap('*');
    if (marks.has('bold')) wrap('**');
    if (marks.has('underline') && o.style === 'discord') wrap('__');
    if (marks.has('strike')) wrap('~~');
    out += s;
  }
  return out;
}

const indentLines = (s: string, by: string) => s.replace(/\n/g, `\n${by}`);

function listText(node: Doc, o: TextOptions): string {
  let n = asNumberish(node.attrs?.start, 1);
  return kids(node)
    .map((item) => {
      const mark = node.type === 'orderedList' ? `${n++}. ` : o.style === 'plain' ? '・' : '- ';
      return mark + indentLines(blocksText(kids(item), o, '\n'), o.style === 'plain' ? '　' : '  ');
    })
    .join('\n');
}

const asNumberish = (v: unknown, d: number) => (typeof v === 'number' ? v : d);

function tableText(node: Doc, o: TextOptions): string {
  const rows = kids(node).map((r) =>
    kids(r).map((c) => blocksText(kids(c), o, ' ').replace(/\s*\n\s*/g, ' ')),
  );
  if (o.style !== 'markdown') return rows.map((r) => r.join('｜')).join('\n');
  const width = Math.max(...rows.map((r) => r.length), 1);
  const line = (r: string[]) =>
    `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`;
  const [head = [], ...body] = rows;
  return [line(head), `|${' --- |'.repeat(width)}`, ...body.map(line)].join('\n');
}

/** 名稱【描寫】：匯出的文字檔裡，卡片與框的開頭 */
function heading(label: string, title: string, o: TextOptions): string {
  const t = title ? `【${label}】${title}` : `【${label}】`;
  return o.style === 'markdown' ? `**${escapeMd(t)}**` : t;
}

function blockText(n: Doc, o: TextOptions): string {
  switch (n.type) {
    case 'paragraph':
      return inlineText(n, o);
    case 'heading': {
      const t = inlineText(n, o);
      if (o.style === 'plain') return `■ ${t}`;
      return `${'#'.repeat(asNumberish(n.attrs?.level, 1) + (o.style === 'markdown' ? 1 : 0))} ${t}`;
    }
    case 'bulletList':
    case 'orderedList':
      return listText(n, o);
    case 'blockquote':
      return blocksText(kids(n), o)
        .split('\n')
        .map((l) => (o.style === 'plain' ? `｜${l}` : `> ${l}`))
        .join('\n');
    case 'horizontalRule':
      return o.style === 'markdown' ? '---' : '――――――――';
    case 'table':
      return tableText(n, o);
    case 'picture':
      return n.attrs?.alt ? `［圖：${n.attrs.alt}］` : '［圖］';
    case 'sendCard': {
      const a = cardAttrs(n);
      const body = blocksText(kids(n), o);
      const quoted = o.style === 'markdown' ? body.replace(/^/gm, '> ') : body;
      return `${heading(CARD_NAMES[a.kind], a.title, o)}\n${quoted}`;
    }
    case 'callout': {
      const a = calloutAttrs(n);
      const body = blocksText(kids(n), o);
      const quoted = o.style === 'markdown' ? body.replace(/^/gm, '> ') : body;
      return `${heading(CALLOUT_NAMES[a.kind], a.title, o)}\n${quoted}`;
    }
    default:
      return blocksText(kids(n), o);
  }
}

/** 段落之間空一行；gap 給 '\n' 時只換行 */
export function blocksText(list: readonly Doc[], o: TextOptions = PLAIN, gap = '\n\n'): string {
  return list.map((n) => blockText(n, o)).join(gap);
}

export const docText = (doc: Doc | undefined, o: TextOptions = PLAIN): string =>
  doc ? blocksText(kids(doc), o).trim() : '';

/** 卡片的內文：段落之間只換行，和畫面上看到的一樣 */
export function cardText(node: Doc, o: TextOptions = PLAIN): string {
  /* 指令要照原樣：不加跳脫、不加注音 */
  const own: TextOptions = cardAttrs(node).kind === 'cmd' ? { style: 'plain', ruby: 'drop' } : o;
  return blocksText(kids(node), own, '\n').trim();
}

/* ---------- 一頁裡的卡片、字數 ---------- */

export interface CardRef extends CardAttrs {
  node: Doc;
}

interface Digest {
  cards: CardRef[];
  chars: number;
  /** 清單上顯示的一行 */
  lead: string;
  /** 內文裡連到的頁 */
  links: string[];
}

const digests = new WeakMap<Doc, Digest>();
const NOTHING: Digest = { cards: [], chars: 0, lead: '', links: [] };

/** 內文沒變就不重算（同一份資料只算一次） */
export function digest(doc: Doc | undefined): Digest {
  if (!doc) return NOTHING;
  const hit = digests.get(doc);
  if (hit) return hit;
  const cards: CardRef[] = [];
  const links = new Set<string>();
  let chars = 0;
  let lead = '';
  walk(doc, (n) => {
    if (n.type === 'sendCard') cards.push({ ...cardAttrs(n), node: n });
    if (n.type !== 'text' || !n.text) return;
    chars += n.text.replace(/\s/g, '').length;
    if (lead.length < 40) lead += n.text;
    const page = n.marks?.find((m) => m.type === 'pageLink')?.attrs?.page;
    if (typeof page === 'string') links.add(page);
  });
  const out = { cards, chars, lead: lead.slice(0, 40), links: [...links] };
  digests.set(doc, out);
  return out;
}

export function progressOf(doc: Doc | undefined, sent: Sent): { done: number; total: number } {
  const { cards } = digest(doc);
  return { done: cards.filter((c) => sent[c.id]).length, total: cards.length };
}

export const totalChars = (pages: readonly Page[], docs: Docs): number =>
  pages.reduce((n, p) => n + digest(docs[p.id]).chars, 0);

export const speakerOf = (speakers: readonly Speaker[], id: string): Speaker | undefined =>
  id ? speakers.find((s) => s.id === id) : undefined;

/* ---------- Discord 一則最多 2000 字 ---------- */

export const DISCORD_MAX = 2000;

/** 太長時切成好幾則：先找換行，再找句號，都沒有就硬切（不切開一個字） */
export function splitMessage(text: string, max = DISCORD_MAX): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const part = rest.slice(0, max);
    let at = part.lastIndexOf('\n');
    if (at < max / 2)
      at = Math.max(...['。', '！', '？', '」', '. '].map((c) => part.lastIndexOf(c))) + 1;
    if (at < max / 2) {
      at = max;
      const code = rest.charCodeAt(at - 1);
      if (code >= 0xd800 && code <= 0xdbff) at--;
    }
    out.push(rest.slice(0, at).trimEnd());
    rest = rest.slice(at).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}
