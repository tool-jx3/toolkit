/** 角色與世界觀維基的資料：頁面、資料表、關係圖，以及讀回時的整理。規格：docs/refactor/specs/lore-wiki.md */
import type { AssetImageRef } from '@/core/assets';
import { asArray, asBool, asHex, asInt, asNumber, asOneOf, asRecord, asText } from '@/core/storage';

export const TOOL_ID = 'lore-wiki';

export const KINDS = ['chara', 'world', 'race', 'place', 'org', 'event', 'item', 'other'] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_NAMES: Record<Kind, string> = {
  chara: '角色',
  world: '世界觀',
  race: '種族',
  place: '地點',
  org: '組織',
  event: '事件',
  item: '物品',
  other: '其他',
};

export const THEMES = [
  'plain',
  'night',
  'parchment',
  'chart',
  'dossier',
  'terminal',
  'sakura',
  'stars',
  'gothic',
  'news',
] as const;
export type Theme = (typeof THEMES)[number];
export const FONTS = ['theme', 'sans', 'serif', 'mono'] as const;
export type FontId = (typeof FONTS)[number];

export const RATIOS = ['auto', '1', '3/4', '4/3', '16/9'] as const;
export type Ratio = (typeof RATIOS)[number];

/** 內文（Tiptap 的 JSON） */
export interface Doc {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: Doc[];
}

export type Img = AssetImageRef | null;

export interface Cover {
  on: boolean;
  image: Img;
  small: string;
  title: string;
  sub: string;
  /** 圖上蓋多暗（%） */
  dim: number;
  /** 高（px） */
  height: number;
  /** 圖片上下看哪裡（%） */
  focus: number;
}

export const ROW_KINDS = ['row', 'wide', 'head'] as const;
export interface InfoRow {
  id: string;
  /** 一般（名稱＋內容）、整列、小標題 */
  kind: (typeof ROW_KINDS)[number];
  label: string;
  value: string;
}
export interface Info {
  on: boolean;
  title: string;
  sub: string;
  image: Img;
  ratio: Ratio;
  /** 大頭照（清單、卡片、關係圖）看圖的哪裡：左右、上下（%）與放大 */
  faceX: number;
  faceY: number;
  faceZoom: number;
  caption: string;
  rows: InfoRow[];
  /** 標題列的顏色；空白＝跟著主題 */
  head: string;
  /** 欄位名稱佔多寬（%） */
  labelWidth: number;
  side: 'right' | 'left' | 'top';
}

export interface Page {
  id: string;
  title: string;
  kind: Kind;
  tags: string[];
  /** 不公開：匯出時不放 */
  secret: boolean;
  updated: number;
  /** 自動目錄 */
  toc: boolean;
  cover: Cover;
  info: Info;
  body: Doc;
}

export const NODE_SHAPES = ['circle', 'rounded', 'diamond', 'hexagon'] as const;
export type NodeShape = (typeof NODE_SHAPES)[number];
export interface ChartNode {
  id: string;
  /** 連到哪一頁；空白＝沒有頁面的人 */
  page: string;
  /** 顯示的名字；空白＝用頁面的標題 */
  name: string;
  sub: string;
  /** 自己的圖；沒有＝用頁面的圖 */
  image: Img;
  x: number;
  y: number;
  size: number;
  shape: NodeShape;
  color: string;
}
export const LINE_STYLES = ['solid', 'dashed', 'dotted', 'wavy', 'zigzag'] as const;
export type LineStyle = (typeof LINE_STYLES)[number];
export const LINE_DIRS = ['one', 'both', 'none'] as const;
export type LineDir = (typeof LINE_DIRS)[number];
export interface ChartEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  style: LineStyle;
  dir: LineDir;
  color: string;
  /** 往旁邊彎多少（px） */
  bend: number;
  width: number;
}
export const CHART_SIZES = {
  wide: [1200, 800],
  square: [1000, 1000],
  tall: [900, 1200],
  long: [1600, 900],
} as const;
export type ChartSize = keyof typeof CHART_SIZES;
export const CHART_BACKS = ['plain', 'dots', 'grid', 'rings'] as const;
export interface Chart {
  id: string;
  title: string;
  secret: boolean;
  size: ChartSize;
  back: string;
  pattern: (typeof CHART_BACKS)[number];
  nodes: ChartNode[];
  edges: ChartEdge[];
}

export interface WikiDoc {
  title: string;
  lead: string;
  /** 首頁的介紹（可以用 [[頁面]] 與 ||遮字||） */
  about: string;
  theme: Theme;
  /** 主色；空白＝跟著主題 */
  accent: string;
  font: FontId;
  /** 標題前面加編號 */
  numbers: boolean;
  /** 還是內建的範例 */
  sample: boolean;
  pages: Page[];
  charts: Chart[];
}

export const MAX = {
  title: 60,
  pages: 500,
  charts: 40,
  rows: 60,
  tags: 12,
  nodes: 60,
  edges: 150,
  text: 4000,
} as const;

export const uid = (p: string): string => p + Math.random().toString(36).slice(2, 10);

/** 標題裡不能有 [ ] |，不然連不到 */
export const cleanTitle = (t: string): string => t.replace(/[[\]|\n\r]/g, '').slice(0, MAX.title);
export const titleKey = (t: string): string => t.normalize('NFKC').trim().toLowerCase();

export const p = (text: string): Doc =>
  text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' };
export const h = (level: 1 | 2 | 3, text: string): Doc => ({
  type: 'heading',
  attrs: { level },
  content: [{ type: 'text', text }],
});
export const doc = (...content: Doc[]): Doc => ({
  type: 'doc',
  content: content.length ? content : [p('')],
});
export const row = (label: string, value = ''): InfoRow => ({
  id: uid('r'),
  kind: 'row',
  label,
  value,
});
export const headRow = (label: string): InfoRow => ({
  id: uid('r'),
  kind: 'head',
  label,
  value: '',
});

export const newCover = (): Cover => ({
  on: false,
  image: null,
  small: '',
  title: '',
  sub: '',
  dim: 35,
  height: 240,
  focus: 30,
});
export const newInfo = (rows: InfoRow[] = []): Info => ({
  on: rows.length > 0,
  title: '',
  sub: '',
  image: null,
  ratio: '3/4',
  faceX: 50,
  faceY: 0,
  faceZoom: 1,
  caption: '',
  rows,
  head: '',
  labelWidth: 34,
  side: 'right',
});

/** 每一類的範本：資料表的欄位與內文的標題 */
const TEMPLATES: Record<Kind, { rows: string[]; heads: string[] }> = {
  chara: {
    rows: ['讀音', '年齡', '身高', '生日', '職業', '所屬', '喜歡', '討厭', '第一人稱'],
    heads: ['概要', '外貌', '個性', '經歷', '人際關係', '台詞'],
  },
  world: { rows: [], heads: ['概要', '歷史', '社會與文化', '規則', '相關的頁面'] },
  race: {
    rows: ['平均壽命', '平均身高', '棲息地', '語言'],
    heads: ['概要', '身體特徵', '能力與弱點', '文化', '有名的人物'],
  },
  place: {
    rows: ['位置', '人口', '氣候', '統治者', '特產'],
    heads: ['概要', '地形', '主要的場所', '歷史'],
  },
  org: {
    rows: ['成立', '首領', '成員人數', '據點', '目的'],
    heads: ['概要', '組織', '成員', '活動', '敵對與同盟'],
  },
  event: {
    rows: ['時間', '地點', '相關人物', '結果'],
    heads: ['概要', '起因', '經過', '之後的影響'],
  },
  item: {
    rows: ['種類', '持有者', '製作者', '效果'],
    heads: ['概要', '外觀', '能力與代價', '來歷'],
  },
  other: { rows: [], heads: [] },
};

export function newPage(title: string, kind: Kind = 'chara', bare = false): Page {
  const t = TEMPLATES[kind];
  return {
    id: uid('p'),
    title: cleanTitle(title).trim() || '新的頁面',
    kind,
    tags: [],
    secret: false,
    updated: Date.now(),
    toc: true,
    cover: newCover(),
    info: newInfo(bare ? [] : t.rows.map((r) => row(r))),
    body: doc(...(bare ? [] : t.heads.flatMap((x) => [h(1, x), p('')]))),
  };
}

export const newChart = (title = '新的關係圖'): Chart => ({
  id: uid('c'),
  title,
  secret: false,
  size: 'wide',
  back: '#f7f5f0',
  pattern: 'plain',
  nodes: [],
  edges: [],
});
export const NODE_COLORS = [
  '#b5483f',
  '#2f6f9f',
  '#3f7d58',
  '#a8742a',
  '#7a5aa0',
  '#2f8580',
  '#b0557c',
  '#5b6472',
] as const;
export const newNode = (i: number, x: number, y: number, page = '', name = ''): ChartNode => ({
  id: uid('n'),
  page,
  name,
  sub: '',
  image: null,
  x,
  y,
  size: 130,
  shape: 'circle',
  color: NODE_COLORS[i % NODE_COLORS.length] ?? NODE_COLORS[0],
});
export const newEdge = (from: string, to: string): ChartEdge => ({
  id: uid('e'),
  from,
  to,
  label: '',
  style: 'solid',
  dir: 'one',
  color: '#4a4f58',
  bend: 0,
  width: 4,
});

export const newWiki = (title = '我的維基'): WikiDoc => ({
  title,
  lead: '',
  about: '',
  theme: 'plain',
  accent: '',
  font: 'theme',
  numbers: false,
  sample: false,
  pages: [],
  charts: [],
});

/* ---------- 內建的圖（範例用）：不在資產庫。人物要用時現畫，`art:` 是素材庫的圖 ---------- */
export const PERSON = 'person:';
export const ART = 'art:';
export const isBuiltIn = (id: string): boolean => id.startsWith(PERSON) || id.startsWith(ART);
export const artImg = (id: string, name: string, width: number, height: number): AssetImageRef => ({
  id: ART + id,
  name,
  width,
  height,
});
export const PERSON_W = 750;
export const PERSON_H = 1000;
export const personImg = (name: string): AssetImageRef => ({
  id: PERSON + name,
  name,
  width: PERSON_W,
  height: PERSON_H,
});

/* ---------- 走一遍 ---------- */
export function walk(d: Doc, on: (n: Doc) => void): void {
  on(d);
  for (const c of d.content ?? []) walk(c, on);
}
/** 用到的每一張圖（含內建的） */
export function usedImages(d: WikiDoc): string[] {
  const out = new Set<string>();
  const add = (i: Img) => i && out.add(i.id);
  for (const pg of d.pages) {
    add(pg.cover.image);
    add(pg.info.image);
    walk(pg.body, (n) => {
      const id = n.type === 'picture' ? n.attrs?.asset : null;
      if (typeof id === 'string' && id) out.add(id);
    });
  }
  for (const c of d.charts) for (const n of c.nodes) add(n.image);
  return [...out];
}
/** 資產庫裡的圖（不含內建的） */
export const imageIds = (d: WikiDoc): string[] => usedImages(d).filter((id) => !isBuiltIn(id));

export const findTitle = (pages: readonly Page[], title: string): Page | undefined => {
  const k = titleKey(title);
  return pages.find((x) => titleKey(x.title) === k);
};

/* ---------- 讀回 ---------- */
const str = (v: unknown, max: number = MAX.text) => asText(v, '', max);
function readImage(v: unknown): Img {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? {
        id: r.id.slice(0, 80),
        name: str(r.name, 200),
        width: asInt(r.width, 1, 1, 20000),
        height: asInt(r.height, 1, 1, 20000),
      }
    : null;
}
const color = (v: unknown): string => (v === '' ? '' : asHex(v, ''));

const NODE_TYPES = new Set([
  'paragraph',
  'text',
  'heading',
  'bulletList',
  'orderedList',
  'listItem',
  'blockquote',
  'horizontalRule',
  'hardBreak',
  'table',
  'tableRow',
  'tableHeader',
  'tableCell',
  'panel',
  'note',
  'picture',
  'abilities',
  'timeline',
  'pageList',
  'chartView',
]);
/** 內文只留看得懂的節點；太深的不要 */
export function readBody(v: unknown, depth = 0): Doc | null {
  const r = asRecord(v);
  const type = str(r.type, 40);
  if (depth > 24 || (depth > 0 && !NODE_TYPES.has(type))) return null;
  if (depth === 0 && type !== 'doc') return doc();
  const out: Doc = { type };
  if (type === 'text') {
    out.text = str(r.text, 100_000);
    if (!out.text) return null;
  }
  if (r.attrs && typeof r.attrs === 'object') out.attrs = { ...asRecord(r.attrs) };
  const marks = asArray(r.marks).flatMap((m) => {
    const x = asRecord(m);
    return typeof x.type === 'string'
      ? [{ type: x.type, ...(x.attrs ? { attrs: { ...asRecord(x.attrs) } } : {}) }]
      : [];
  });
  if (marks.length) out.marks = marks;
  const content = asArray(r.content).flatMap((c) => readBody(c, depth + 1) ?? []);
  if (content.length) out.content = content;
  return depth === 0 && !content.length ? doc() : out;
}

export function readPage(v: unknown): Page {
  const r = asRecord(v);
  const c = asRecord(r.cover);
  const i = asRecord(r.info);
  const cover = newCover();
  const info = newInfo();
  return {
    id: str(r.id, 40) || uid('p'),
    title: cleanTitle(str(r.title)) || '（沒有標題）',
    kind: asOneOf(r.kind, KINDS, 'other'),
    tags: asArray(r.tags)
      .map((t) => cleanTitle(str(t, 30)).trim())
      .filter(Boolean)
      .slice(0, MAX.tags),
    secret: asBool(r.secret, false),
    updated: asNumber(r.updated, 0, 0, 8.64e15),
    toc: asBool(r.toc, true),
    cover: {
      on: asBool(c.on, false),
      image: readImage(c.image),
      small: str(c.small, 100),
      title: str(c.title, 100),
      sub: str(c.sub, 200),
      dim: asInt(c.dim, cover.dim, 0, 90),
      height: asInt(c.height, cover.height, 120, 480),
      focus: asInt(c.focus, cover.focus, 0, 100),
    },
    info: {
      on: asBool(i.on, false),
      title: str(i.title, 100),
      sub: str(i.sub, 100),
      image: readImage(i.image),
      ratio: asOneOf(i.ratio, RATIOS, '3/4'),
      faceX: asInt(i.faceX, 50, 0, 100),
      faceY: asInt(i.faceY, 0, 0, 100),
      faceZoom: asNumber(i.faceZoom, 1, 1, 5),
      caption: str(i.caption, 200),
      rows: asArray(i.rows)
        .slice(0, MAX.rows)
        .map((x) => {
          const q = asRecord(x);
          return {
            id: str(q.id, 40) || uid('r'),
            kind: asOneOf(q.kind, ROW_KINDS, 'row'),
            label: str(q.label, 100),
            value: str(q.value),
          };
        }),
      head: color(i.head),
      labelWidth: asInt(i.labelWidth, info.labelWidth, 20, 60),
      side: asOneOf(i.side, ['right', 'left', 'top'] as const, 'right'),
    },
    body: readBody(r.body) ?? doc(),
  };
}

function readChart(v: unknown): Chart {
  const r = asRecord(v);
  const size = asOneOf(r.size, Object.keys(CHART_SIZES) as ChartSize[], 'wide');
  const [w, hh] = CHART_SIZES[size];
  const nodes = asArray(r.nodes)
    .slice(0, MAX.nodes)
    .map((x, i): ChartNode => {
      const q = asRecord(x);
      return {
        id: str(q.id, 40) || uid('n'),
        page: str(q.page, 40),
        name: str(q.name, 60),
        sub: str(q.sub, 60),
        image: readImage(q.image),
        x: asNumber(q.x, w / 2, 0, w),
        y: asNumber(q.y, hh / 2, 0, hh),
        size: asInt(q.size, 130, 60, 260),
        shape: asOneOf(q.shape, NODE_SHAPES, 'circle'),
        color: asHex(q.color, NODE_COLORS[i % NODE_COLORS.length] ?? NODE_COLORS[0]),
      };
    });
  const ids = new Set(nodes.map((n) => n.id));
  return {
    id: str(r.id, 40) || uid('c'),
    title: str(r.title, MAX.title) || '關係圖',
    secret: asBool(r.secret, false),
    size,
    back: asHex(r.back, '#f7f5f0'),
    pattern: asOneOf(r.pattern, CHART_BACKS, 'plain'),
    nodes,
    edges: asArray(r.edges)
      .slice(0, MAX.edges)
      .map((x): ChartEdge => {
        const q = asRecord(x);
        return {
          id: str(q.id, 40) || uid('e'),
          from: str(q.from, 40),
          to: str(q.to, 40),
          label: str(q.label, 60),
          style: asOneOf(q.style, LINE_STYLES, 'solid'),
          dir: asOneOf(q.dir, LINE_DIRS, 'one'),
          color: asHex(q.color, '#4a4f58'),
          bend: asInt(q.bend, 0, -400, 400),
          width: asNumber(q.width, 4, 1, 12),
        };
      })
      .filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to),
  };
}

export function readWiki(raw: unknown): WikiDoc {
  const r = asRecord(raw);
  const seen = new Set<string>();
  const once = <T extends { id: string }>(x: T, prefix: string): T => {
    const out = seen.has(x.id) ? { ...x, id: uid(prefix) } : x;
    seen.add(out.id);
    return out;
  };
  return {
    title: str(r.title, MAX.title) || '我的維基',
    lead: str(r.lead, 200),
    about: str(r.about),
    theme: asOneOf(r.theme, THEMES, 'plain'),
    accent: color(r.accent),
    font: asOneOf(r.font, FONTS, 'theme'),
    numbers: asBool(r.numbers, false),
    sample: asBool(r.sample, false),
    pages: asArray(r.pages)
      .slice(0, MAX.pages)
      .map((x) => once(readPage(x), 'p')),
    charts: asArray(r.charts)
      .slice(0, MAX.charts)
      .map((x) => once(readChart(x), 'c')),
  };
}
