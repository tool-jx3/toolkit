/** 小說本排版的資料：原稿、版面、頁面上的配件、圖片 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  createPreviewStore,
} from '@/core/storage';
import type { NumberStyle } from './numbers';

export const TOOL_ID = 'novel-book';
export const assets = createAssetStore(TOOL_ID);

export interface Chapter {
  id: string;
  title: string;
  body: string;
}

export const PAPERS = {
  a6: { label: 'A6 文庫本（105 × 148）', w: 105, h: 148 },
  shinsho: { label: '新書（105 × 173）', w: 105, h: 173 },
  b6: { label: 'B6（128 × 182）', w: 128, h: 182 },
  shiroku: { label: '四六判（128 × 188）', w: 128, h: 188 },
  a5: { label: 'A5、25 開（148 × 210）', w: 148, h: 210 },
  k16: { label: '菊 16 開（170 × 230）', w: 170, h: 230 },
  b5: { label: 'B5（182 × 257）', w: 182, h: 257 },
  a4: { label: 'A4（210 × 297）', w: 210, h: 297 },
} as const;
export type PaperId = keyof typeof PAPERS | 'custom';
export const PAPER_IDS = [...(Object.keys(PAPERS) as (keyof typeof PAPERS)[]), 'custom'] as const;

/** 圖片放在哪裡 */
export const IMAGE_PLACES = ['cover', 'before', 'inline', 'after', 'back'] as const;
export type ImagePlace = (typeof IMAGE_PLACES)[number];
/** 滿版（裁掉多的）、整頁（完整看得到）、版心裡（留白） */
export const IMAGE_FITS = ['bleed', 'page', 'frame'] as const;
export type ImageFit = (typeof IMAGE_FITS)[number];

export interface BookImage {
  /** 內文的 [插圖:編號] 用的號碼 */
  no: number;
  image: AssetImageRef;
  place: ImagePlace;
  fit: ImageFit;
  folio: boolean;
}

export interface QrItem {
  text: string;
  label: string;
  /** mm */
  size: number;
}

export interface Margins {
  /** 天、地、訂口、切口（mm） */
  top: number;
  bottom: number;
  gutter: number;
  outer: number;
}
export const MARGIN_PRESETS = {
  narrow: { top: 10, bottom: 13, gutter: 11, outer: 8 },
  normal: { top: 14, bottom: 17, gutter: 15, outer: 12 },
  wide: { top: 18, bottom: 22, gutter: 19, outer: 16 },
} as const satisfies Record<string, Margins>;
export type MarginId = keyof typeof MARGIN_PRESETS | 'custom';

export interface BookDoc {
  title: string;
  author: string;
  chapters: Chapter[];
  page: {
    paper: PaperId;
    customW: number;
    customH: number;
    landscape: boolean;
    dir: 'v' | 'h';
    columns: 1 | 2;
    /** 兩欄中間（mm） */
    columnGap: number;
    binding: 'auto' | 'right' | 'left';
    margin: MarginId;
    margins: Margins;
  };
  text: {
    font: FontValue;
    /** pt */
    size: number;
    leading: number;
    /** 段落開頭空幾個字 */
    indent: number;
    /** 段落之間隔的那一個空行不印（網路上貼來的稿子常見；隔兩行以上的留著，少一行） */
    tight: boolean;
    /** 「開頭的段落也空 */
    indentTalk: boolean;
    /** 標點：台灣（置中）、日文（靠右上） */
    punct: 'tw' | 'jp';
    /** 句讀可以掛在行尾外面 */
    hang: boolean;
    /** 直書時幾位以內的數字橫著擠在一格（0＝不用） */
    tcy: number;
    /** 漢字《讀音》不寫｜也當注音（日文原稿） */
    bareRuby: boolean;
    voiced: { size: number; right: number; top: number };
  };
  chapter: {
    start: 'page' | 'odd' | 'flow';
    showTitle: boolean;
    scale: number;
    bold: boolean;
    align: 'start' | 'indent' | 'center';
    /** 題名後面空幾行 */
    gap: number;
  };
  titlePage: { on: boolean; offset: number; scale: number };
  toc: { on: boolean; columns: number; number: 'side' | 'tcy' | 'upright' | 'kanji' | 'digits' };
  folio: {
    on: boolean;
    position: 'center' | 'outside' | 'inside';
    /** 離紙邊（mm） */
    inset: number;
    number: NumberStyle;
    deco: 'dash' | 'plain' | 'paren';
    start: number;
    hideFirst: boolean;
  };
  head: {
    on: boolean;
    content: 'book' | 'chapter' | 'both';
    position: 'center' | 'outside' | 'inside';
    /** pt */
    size: number;
    hide: 'none' | 'first' | 'chapter';
  };
  ending: { on: boolean; text: string };
  colophon: {
    on: boolean;
    dir: 'v' | 'h';
    /** 0＝最左／最上，100＝最右／最下 */
    x: number;
    y: number;
    size: number;
    date: string;
    circle: string;
    printer: string;
    contact: string;
    note: string;
    qr: QrItem[];
    qrX: number;
    qrY: number;
  };
  images: BookImage[];
  output: {
    /** 出血（mm） */
    bleed: number;
    covers: boolean;
    gray: boolean;
    /** 把紙色、字色也印出來 */
    colors: boolean;
    paper: string;
    ink: string;
  };
}

let seq = 0;
export const newId = (): string => `${Date.now().toString(36)}${(seq++).toString(36)}`;
export const newChapter = (title = '', body = ''): Chapter => ({ id: newId(), title, body });

export const CHAPTERS_MAX = 300;
export const BODY_MAX = 1_000_000;
export const QR_MAX = 2;

export const initial = (): BookDoc => ({
  title: '',
  author: '',
  chapters: [{ id: 'first', title: '', body: '' }],
  page: {
    paper: 'a5',
    customW: 148,
    customH: 210,
    landscape: false,
    dir: 'v',
    columns: 1,
    columnGap: 7,
    binding: 'auto',
    margin: 'normal',
    margins: { ...MARGIN_PRESETS.normal },
  },
  text: {
    font: { source: 'google', family: 'Noto Serif TC', weight: 400 },
    size: 10.5,
    leading: 1.8,
    indent: 2,
    tight: true,
    indentTalk: true,
    punct: 'tw',
    hang: false,
    tcy: 2,
    bareRuby: false,
    voiced: { size: 1, right: 0.6, top: 0.1 },
  },
  chapter: { start: 'page', showTitle: true, scale: 1.3, bold: true, align: 'indent', gap: 2 },
  titlePage: { on: false, offset: -10, scale: 2 },
  toc: { on: false, columns: 1, number: 'tcy' },
  folio: {
    on: true,
    position: 'center',
    inset: 12,
    number: 'arabic',
    deco: 'plain',
    start: 1,
    hideFirst: false,
  },
  head: { on: false, content: 'book', position: 'outside', size: 7.5, hide: 'chapter' },
  ending: { on: false, text: '（完）' },
  colophon: {
    on: false,
    dir: 'h',
    x: 0,
    y: 100,
    size: 9,
    date: '',
    circle: '',
    printer: '',
    contact: '',
    note: '',
    qr: [],
    qrX: 0,
    qrY: 0,
  },
  images: [],
  output: {
    bleed: 0,
    covers: true,
    gray: false,
    colors: false,
    paper: '#ffffff',
    ink: '#111111',
  },
});

const asFont = (v: unknown, d: FontValue): FontValue => {
  const r = asRecord(v);
  const family = asText(r.family, '', 200).trim();
  return family
    ? {
        source: asOneOf(r.source, ['google', 'local', 'upload'] as const, 'google'),
        family,
        weight: asInt(r.weight, 400, 100, 900),
      }
    : d;
};

const asImage = (v: unknown): AssetImageRef | null => {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? {
        ...(r as unknown as AssetImageRef),
        id: r.id.slice(0, 80),
        name: asText(r.name, '圖片', 200),
        width: asInt(r.width, 1, 1, 20000),
        height: asInt(r.height, 1, 1, 20000),
      }
    : null;
};

export function normalize(raw: unknown): BookDoc {
  const d = initial();
  const r = asRecord(raw);
  const page = asRecord(r.page);
  const margins = asRecord(page.margins);
  const text = asRecord(r.text);
  const voiced = asRecord(text.voiced);
  const chapter = asRecord(r.chapter);
  const titlePage = asRecord(r.titlePage);
  const toc = asRecord(r.toc);
  const folio = asRecord(r.folio);
  const head = asRecord(r.head);
  const ending = asRecord(r.ending);
  const col = asRecord(r.colophon);
  const out = asRecord(r.output);
  const ids = new Set<string>();
  const chapters = asArray(r.chapters)
    .slice(0, CHAPTERS_MAX)
    .map((c) => {
      const o = asRecord(c);
      let id = asText(o.id, '', 40);
      if (!id || ids.has(id)) id = newId();
      ids.add(id);
      return { id, title: asText(o.title, '', 200), body: asText(o.body, '', BODY_MAX) };
    });
  const nos = new Set<number>();
  const images = asArray(r.images).flatMap((v): BookImage[] => {
    const o = asRecord(v);
    const image = asImage(o.image);
    if (!image) return [];
    let no = asInt(o.no, 1, 1, 9999);
    while (nos.has(no)) no++;
    nos.add(no);
    return [
      {
        no,
        image,
        place: asOneOf(o.place, IMAGE_PLACES, 'inline'),
        fit: asOneOf(o.fit, IMAGE_FITS, 'page'),
        folio: asBool(o.folio, false),
      },
    ];
  });
  const mm = (v: unknown, fb: number) => asNumber(v, fb, 0, 80);
  return {
    title: asText(r.title, d.title, 300),
    author: asText(r.author, d.author, 200),
    chapters: chapters.length ? chapters : d.chapters,
    page: {
      paper: asOneOf(page.paper, PAPER_IDS, d.page.paper),
      customW: asNumber(page.customW, d.page.customW, 60, 330),
      customH: asNumber(page.customH, d.page.customH, 60, 480),
      landscape: asBool(page.landscape, false),
      dir: asOneOf(page.dir, ['v', 'h'] as const, 'v'),
      columns: asOneOf(page.columns, [1, 2] as const, 1),
      columnGap: asNumber(page.columnGap, d.page.columnGap, 3, 20),
      binding: asOneOf(page.binding, ['auto', 'right', 'left'] as const, 'auto'),
      margin: asOneOf(page.margin, ['narrow', 'normal', 'wide', 'custom'] as const, 'normal'),
      margins: {
        top: mm(margins.top, d.page.margins.top),
        bottom: mm(margins.bottom, d.page.margins.bottom),
        gutter: mm(margins.gutter, d.page.margins.gutter),
        outer: mm(margins.outer, d.page.margins.outer),
      },
    },
    text: {
      font: asFont(text.font, d.text.font),
      size: asNumber(text.size, d.text.size, 6, 20),
      leading: asNumber(text.leading, d.text.leading, 1.2, 3),
      indent: asInt(text.indent, d.text.indent, 0, 4),
      tight: asBool(text.tight, true),
      indentTalk: asBool(text.indentTalk, true),
      punct: asOneOf(text.punct, ['tw', 'jp'] as const, 'tw'),
      hang: asBool(text.hang, false),
      tcy: asInt(text.tcy, 2, 0, 4),
      bareRuby: asBool(text.bareRuby, false),
      voiced: {
        size: asNumber(voiced.size, 1, 0.4, 1.3),
        right: asNumber(voiced.right, 0.6, -0.5, 1),
        top: asNumber(voiced.top, 0.1, -0.7, 0.7),
      },
    },
    chapter: {
      start: asOneOf(chapter.start, ['page', 'odd', 'flow'] as const, 'page'),
      showTitle: asBool(chapter.showTitle, true),
      scale: asNumber(chapter.scale, d.chapter.scale, 1, 2.5),
      bold: asBool(chapter.bold, true),
      align: asOneOf(chapter.align, ['start', 'indent', 'center'] as const, 'indent'),
      gap: asInt(chapter.gap, d.chapter.gap, 0, 10),
    },
    titlePage: {
      on: asBool(titlePage.on, false),
      offset: asNumber(titlePage.offset, d.titlePage.offset, -60, 60),
      scale: asNumber(titlePage.scale, d.titlePage.scale, 1, 4),
    },
    toc: {
      on: asBool(toc.on, false),
      columns: asInt(toc.columns, 1, 1, 3),
      number: asOneOf(
        toc.number,
        ['side', 'tcy', 'upright', 'kanji', 'digits'] as const,
        d.toc.number,
      ),
    },
    folio: {
      on: asBool(folio.on, true),
      position: asOneOf(folio.position, ['center', 'outside', 'inside'] as const, 'center'),
      inset: asNumber(folio.inset, d.folio.inset, 3, 40),
      number: asOneOf(folio.number, ['arabic', 'kanji', 'digits'] as const, 'arabic'),
      deco: asOneOf(folio.deco, ['dash', 'plain', 'paren'] as const, 'plain'),
      start: asInt(folio.start, 1, 1, 99999),
      hideFirst: asBool(folio.hideFirst, false),
    },
    head: {
      on: asBool(head.on, false),
      content: asOneOf(head.content, ['book', 'chapter', 'both'] as const, 'book'),
      position: asOneOf(head.position, ['center', 'outside', 'inside'] as const, 'outside'),
      size: asNumber(head.size, d.head.size, 5, 14),
      hide: asOneOf(head.hide, ['none', 'first', 'chapter'] as const, 'chapter'),
    },
    ending: { on: asBool(ending.on, false), text: asText(ending.text, d.ending.text, 30) },
    colophon: {
      on: asBool(col.on, false),
      dir: asOneOf(col.dir, ['v', 'h'] as const, 'h'),
      x: asNumber(col.x, 0, 0, 100),
      y: asNumber(col.y, 100, 0, 100),
      size: asNumber(col.size, d.colophon.size, 6, 16),
      date: asText(col.date, '', 100),
      circle: asText(col.circle, '', 200),
      printer: asText(col.printer, '', 200),
      contact: asText(col.contact, '', 500),
      note: asText(col.note, '', 2000),
      qr: asArray(col.qr)
        .slice(0, QR_MAX)
        .map((v) => {
          const o = asRecord(v);
          return {
            text: asText(o.text, '', 1000),
            label: asText(o.label, '', 60),
            size: asNumber(o.size, 22, 10, 50),
          };
        }),
      qrX: asNumber(col.qrX, 0, -60, 60),
      qrY: asNumber(col.qrY, 0, -60, 60),
    },
    images,
    output: {
      bleed: asOneOf(out.bleed, [0, 3, 5] as const, 0),
      covers: asBool(out.covers, true),
      gray: asBool(out.gray, false),
      colors: asBool(out.colors, false),
      paper: asHex(out.paper, d.output.paper),
      ink: asHex(out.ink, d.output.ink),
    },
  };
}

export const imageIds = (d: BookDoc): string[] => d.images.map((i) => i.image.id);

/** 下一個插圖編號 */
export const nextNo = (list: readonly BookImage[]): number =>
  list.reduce((a, i) => Math.max(a, i.no), 0) + 1;

export const paperOf = (p: BookDoc['page']): { w: number; h: number } => {
  const s = p.paper === 'custom' ? { w: p.customW, h: p.customH } : PAPERS[p.paper];
  return p.landscape ? { w: s.h, h: s.w } : { w: s.w, h: s.h };
};
export const marginsOf = (p: BookDoc['page']): Margins =>
  p.margin === 'custom' ? p.margins : MARGIN_PRESETS[p.margin];
export const bindingOf = (p: BookDoc['page']): 'right' | 'left' =>
  p.binding === 'auto' ? (p.dir === 'v' ? 'right' : 'left') : p.binding;

/* ---------- 版面範本 ---------- */

export interface StylePreset {
  id: string;
  name: string;
  description: string;
  apply: (d: BookDoc) => void;
}

const preset = (
  id: string,
  name: string,
  description: string,
  page: Partial<BookDoc['page']>,
  text: Partial<BookDoc['text']>,
): StylePreset => ({
  id,
  name,
  description,
  apply: (d) => {
    Object.assign(d.page, { landscape: false, binding: 'auto', columns: 1, ...page });
    Object.assign(d.text, text);
  },
});

export const STYLE_PRESETS: readonly StylePreset[] = [
  preset(
    'a5',
    '25 開小說',
    'A5 直書一欄，台灣小說常見的大小',
    { paper: 'a5', dir: 'v', margin: 'normal' },
    { size: 10.5, leading: 1.8 },
  ),
  preset(
    'a5-two',
    'A5 上下兩欄',
    '字多、頁數少，同人本常用',
    { paper: 'a5', dir: 'v', columns: 2, margin: 'narrow', columnGap: 7 },
    { size: 8.5, leading: 1.7 },
  ),
  preset(
    'a6',
    '文庫本',
    'A6 直書一欄，口袋大小',
    { paper: 'a6', dir: 'v', margin: 'narrow' },
    { size: 8.5, leading: 1.75 },
  ),
  preset(
    'shiroku',
    '四六判',
    '日本單行本的大小，直書',
    { paper: 'shiroku', dir: 'v', margin: 'normal' },
    { size: 9.5, leading: 1.8 },
  ),
  preset(
    'a5-h',
    '橫書',
    'A5 橫書一欄，左翻',
    { paper: 'a5', dir: 'h', margin: 'normal' },
    { size: 10, leading: 1.8 },
  ),
  preset(
    'screen',
    '手機上看',
    '直的小頁、大字，存成 PDF 用手機看',
    { paper: 'custom', customW: 90, customH: 160, dir: 'h', margin: 'narrow' },
    { size: 11, leading: 1.8 },
  ),
];

export const tool = createDocTool<BookDoc>({ id: TOOL_ID, initial, normalize });

/* ---------- 只影響畫面的設定 ---------- */

export type ViewMode = 'spread' | 'page' | 'scroll' | 'overview';
export interface BookView {
  mode: ViewMode;
  /** 0＝配合畫面 */
  zoom: number;
  shadow: boolean;
  marks: boolean;
}
/** 手機上兩頁並排太小，第一次開是單頁 */
const phone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 639px)').matches;
export const useBookView = createPreviewStore<BookView>(TOOL_ID, {
  mode: phone() ? 'page' : 'spread',
  zoom: 0,
  shadow: true,
  marks: false,
});
