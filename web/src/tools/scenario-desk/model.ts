/**
 * 劇本的資料：頁面（一串，用 depth 表示階層）、流程圖、說話者、送出的地方，與這一團送到哪裡。
 * 內文（每頁一份 Tiptap 的 JSON）另外放，見 store.ts。
 */
import type { JSONContent } from '@tiptap/core';
import { asArray, asBool, asNumber, asOneOf, asRecord, asText } from '@/core/storage';

export const TOOL_ID = 'scenario-desk';
export const FORMAT_VERSION = 1;

export type Doc = JSONContent;
export type Docs = Readonly<Record<string, Doc>>;

export interface Page {
  id: string;
  title: string;
  /** 階層：0 是最外面；比上一頁最多深一層 */
  depth: number;
  folded: boolean;
}

export const SHAPES = ['box', 'round', 'diamond'] as const;
export type Shape = (typeof SHAPES)[number];
export const TINTS = [
  'none',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
] as const;
export type Tint = (typeof TINTS)[number];

export interface FlowNode {
  id: string;
  /** 對應的頁；null＝只是一個格子 */
  page: string | null;
  /** 空白時用頁面的標題 */
  label: string;
  /** 中心的位置 */
  x: number;
  y: number;
  shape: Shape;
  tint: Tint;
  /** 虛線：可以跳過的支線 */
  dashed: boolean;
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  dashed: boolean;
  /** 兩個方向都能走 */
  both: boolean;
}

export interface Speaker {
  id: string;
  name: string;
  tint: Tint;
  /** 立繪（圖片資產的 id）：CCFOLIA 的劇本文字會用到 */
  image: string | null;
  /** Discord 顯示的頭像網址 */
  avatar: string;
}

export interface Channel {
  id: string;
  name: string;
}

/** 可以復原的部分（內文除外） */
export interface Work {
  title: string;
  system: string;
  folder: string;
  pages: Page[];
  nodes: FlowNode[];
  edges: FlowEdge[];
  speakers: Speaker[];
  channels: Channel[];
}

/** 送出過的卡片：卡片 id → 時間 */
export type Sent = Readonly<Record<string, number>>;

/** 一份劇本存起來的樣子 */
export interface Scenario {
  id: string;
  work: Work;
  docs: Docs;
  sent: Sent;
  /** 上次開著的頁 */
  page: string;
}

export const CARD_KINDS = ['desc', 'line', 'info', 'secret', 'cmd'] as const;
export type CardKind = (typeof CARD_KINDS)[number];
export const CARD_NAMES: Record<CardKind, string> = {
  desc: '描寫',
  line: '台詞',
  info: '情報',
  secret: '祕密',
  cmd: '指令',
};

export const CALLOUT_KINDS = ['gm', 'check', 'tip', 'warn', 'fold'] as const;
export type CalloutKind = (typeof CALLOUT_KINDS)[number];
export const CALLOUT_NAMES: Record<CalloutKind, string> = {
  gm: '主持人專用',
  check: '檢定',
  tip: '提示',
  warn: '注意',
  fold: '補充',
};

export const LIMITS = {
  pages: 1000,
  nodes: 400,
  edges: 800,
  speakers: 200,
  channels: 20,
  depth: 5,
  name: 120,
} as const;

let counter = 0;
/** 不重複的 id：時間＋這次開頁的流水號＋亂數 */
export const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const EMPTY_DOC: Doc = { type: 'doc', content: [{ type: 'paragraph' }] };

export const DEFAULT_CHANNELS: readonly Channel[] = [
  { id: 'main', name: '主要' },
  { id: 'info', name: '情報' },
  { id: 'other', name: '閒聊' },
];

export const newPage = (title: string, depth = 0): Page => ({
  id: newId('p'),
  title,
  depth,
  folded: false,
});

export function newWork(title: string): Work {
  return {
    title,
    system: '',
    folder: '',
    pages: [newPage('第一頁')],
    nodes: [],
    edges: [],
    speakers: [],
    channels: DEFAULT_CHANNELS.map((c) => ({ ...c })),
  };
}

export function newScenario(title: string): Scenario {
  const work = newWork(title);
  return { id: newId('s'), work, docs: {}, sent: {}, page: work.pages[0].id };
}

/* ---------- 頁面的階層 ---------- */

/** 這一頁和它底下的頁：[開始, 結束)（以陣列的位置表示） */
export function subtree(pages: readonly Page[], index: number): [number, number] {
  let end = index + 1;
  while (end < pages.length && pages[end].depth > pages[index].depth) end++;
  return [index, end];
}

/** 深度補正：第一頁在最外層，其他的最多比上一頁深一層 */
export function fixDepths(pages: readonly Page[]): Page[] {
  let before = -1;
  return pages.map((p) => {
    const depth = Math.max(0, Math.min(p.depth, before + 1, LIMITS.depth));
    before = depth;
    return depth === p.depth ? p : { ...p, depth };
  });
}

export const hasChildren = (pages: readonly Page[], index: number): boolean =>
  (pages[index + 1]?.depth ?? 0) > pages[index].depth;

/** 收起來的頁底下的不列 */
export function visiblePages(pages: readonly Page[]): { page: Page; index: number }[] {
  const out: { page: Page; index: number }[] = [];
  for (let i = 0; i < pages.length; ) {
    out.push({ page: pages[i], index: i });
    i = pages[i].folded ? subtree(pages, i)[1] : i + 1;
  }
  return out;
}

/** 由外到內：第一章 / 書庫 / 這一頁 */
export function ancestors(pages: readonly Page[], index: number): Page[] {
  const out: Page[] = [];
  let depth = Number.POSITIVE_INFINITY;
  for (let i = index; i >= 0 && depth > 0; i--) {
    if (pages[i].depth < depth) {
      out.unshift(pages[i]);
      depth = pages[i].depth;
    }
  }
  return out;
}

export type DropWhere = 'before' | 'after' | 'inside';

/** 把一頁（連同底下的）搬到另一頁的前面、後面（跳過它底下的）或底下；搬進自己底下時不動 */
export function movePage(
  pages: readonly Page[],
  id: string,
  target: string,
  where: DropWhere,
): Page[] {
  const from = pages.findIndex((p) => p.id === id);
  const to = pages.findIndex((p) => p.id === target);
  if (from < 0 || to < 0) return [...pages];
  const [a, b] = subtree(pages, from);
  if (to >= a && to < b) return [...pages];
  const shift = pages[to].depth + (where === 'inside' ? 1 : 0) - pages[from].depth;
  const moved = pages.slice(a, b).map((p) => ({ ...p, depth: p.depth + shift }));
  const rest = pages.filter((_, i) => i < a || i >= b);
  const at = rest.findIndex((p) => p.id === target);
  const index = where === 'before' ? at : subtree(rest, at)[1];
  if (where === 'inside') rest[at] = { ...rest[at], folded: false };
  return fixDepths([...rest.slice(0, index), ...moved, ...rest.slice(index)]);
}

/** 往上、往下搬一格（和同一層的前後頁交換） */
export function nudgePage(pages: readonly Page[], id: string, dir: -1 | 1): Page[] {
  const i = pages.findIndex((p) => p.id === id);
  if (i < 0) return [...pages];
  const { depth } = pages[i];
  if (dir > 0) {
    const next = pages[subtree(pages, i)[1]];
    return next && next.depth === depth ? movePage(pages, id, next.id, 'after') : [...pages];
  }
  for (let j = i - 1; j >= 0 && pages[j].depth >= depth; j--) {
    if (pages[j].depth === depth) return movePage(pages, id, pages[j].id, 'before');
  }
  return [...pages];
}

/** 往裡、往外一層（底下的跟著） */
export function indentPage(pages: readonly Page[], id: string, dir: -1 | 1): Page[] {
  const i = pages.findIndex((p) => p.id === id);
  if (i < 0) return [...pages];
  const next = pages[i].depth + dir;
  if (next < 0 || next > LIMITS.depth || (dir > 0 && next > (pages[i - 1]?.depth ?? -1) + 1))
    return [...pages];
  const [a, b] = subtree(pages, i);
  return fixDepths(pages.map((p, k) => (k >= a && k < b ? { ...p, depth: p.depth + dir } : p)));
}

/** 流程圖格子上的字 */
export function nodeLabel(node: FlowNode, pages: readonly Page[]): string {
  return node.label || pages.find((p) => p.id === node.page)?.title || '（沒有名稱）';
}

/* ---------- 讀進來的資料補成可以用的 ---------- */

const text = (v: unknown, max: number = LIMITS.name): string => asText(v, '', max);
const idOf = (v: unknown, prefix: string): string =>
  typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : newId(prefix);

function unique<T extends { id: string }>(list: T[], prefix: string): T[] {
  const seen = new Set<string>();
  return list.map((x) => {
    const id = seen.has(x.id) ? newId(prefix) : x.id;
    seen.add(id);
    return id === x.id ? x : { ...x, id };
  });
}

export function normalizeWork(raw: unknown): Work {
  const r = asRecord(raw);
  const pages = fixDepths(
    unique(
      asArray(r.pages)
        .slice(0, LIMITS.pages)
        .map((v): Page => {
          const p = asRecord(v);
          return {
            id: idOf(p.id, 'p'),
            title: text(p.title),
            depth: Math.round(asNumber(p.depth, 0, 0, LIMITS.depth)),
            folded: asBool(p.folded, false),
          };
        }),
      'p',
    ),
  );
  if (!pages.length) pages.push(newPage('第一頁'));
  const pageIds = new Set(pages.map((p) => p.id));
  const nodes = unique(
    asArray(r.nodes)
      .slice(0, LIMITS.nodes)
      .map((v): FlowNode => {
        const n = asRecord(v);
        const page = asText(n.page, '', 80);
        return {
          id: idOf(n.id, 'n'),
          page: pageIds.has(page) ? page : null,
          label: text(n.label),
          x: asNumber(n.x, 0, -1e5, 1e5),
          y: asNumber(n.y, 0, -1e5, 1e5),
          shape: asOneOf(n.shape, SHAPES, 'box'),
          tint: asOneOf(n.tint, TINTS, 'none'),
          dashed: asBool(n.dashed, false),
        };
      }),
    'n',
  );
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = unique(
    asArray(r.edges)
      .slice(0, LIMITS.edges)
      .map((v): FlowEdge => {
        const e = asRecord(v);
        return {
          id: idOf(e.id, 'e'),
          from: asText(e.from, '', 80),
          to: asText(e.to, '', 80),
          label: text(e.label),
          dashed: asBool(e.dashed, false),
          both: asBool(e.both, false),
        };
      })
      .filter((e) => e.from !== e.to && nodeIds.has(e.from) && nodeIds.has(e.to)),
    'e',
  );
  const speakers = unique(
    asArray(r.speakers)
      .slice(0, LIMITS.speakers)
      .map((v): Speaker => {
        const s = asRecord(v);
        return {
          id: idOf(s.id, 'k'),
          name: text(s.name),
          tint: asOneOf(s.tint, TINTS, 'none'),
          image: typeof s.image === 'string' && s.image ? s.image : null,
          avatar: text(s.avatar, 2000),
        };
      }),
    'k',
  );
  const channels = unique(
    asArray(r.channels)
      .slice(0, LIMITS.channels)
      .map((v): Channel => {
        const c = asRecord(v);
        return { id: idOf(c.id, 'c'), name: text(c.name) };
      }),
    'c',
  );
  return {
    title: text(r.title) || '未命名的劇本',
    system: text(r.system),
    folder: text(r.folder),
    pages,
    nodes,
    edges,
    speakers,
    channels: channels.length ? channels : DEFAULT_CHANNELS.map((c) => ({ ...c })),
  };
}

export function normalizeScenario(raw: unknown): Scenario {
  const r = asRecord(raw);
  const work = normalizeWork(r.work);
  const docs: Record<string, Doc> = {};
  const rawDocs = asRecord(r.docs);
  for (const p of work.pages) {
    const d = asRecord(rawDocs[p.id]);
    if (d.type === 'doc' && Array.isArray(d.content)) docs[p.id] = d as Doc;
  }
  const sent: Record<string, number> = {};
  for (const [k, v] of Object.entries(asRecord(r.sent))) if (typeof v === 'number') sent[k] = v;
  const page = asText(r.page, '', 80);
  return {
    id: idOf(r.id, 's'),
    work,
    docs,
    sent,
    page: work.pages.some((p) => p.id === page) ? page : work.pages[0].id,
  };
}
