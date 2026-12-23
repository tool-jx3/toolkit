/**
 * Word（.docx）→ 內文：標題、粗體等樣式、顏色與螢光筆（換成這裡的七色）、注音、清單、表格、圖片、文字方塊。
 * docx 是 ZIP 裡的 XML，先轉成 HTML 再照 schema 讀。
 */
import { unzipSync } from 'fflate';
import { parseColor, rgbToHsv } from '@/core/color';
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import type { Tint } from '../model';
import { blocksOf, type PictureSource, parseHtml, type Read, takePictures } from './html';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const child = (el: Element | null | undefined, name: string): Element | undefined =>
  [...(el?.children ?? [])].find((c) => c.localName === name);
const val = (el: Element | undefined): string => el?.getAttributeNS(W, 'val') ?? '';
/** <w:b/>＝開，<w:b w:val="0"/>＝關 */
const on = (el: Element | undefined): boolean =>
  !!el && !['0', 'false', 'none', 'off'].includes(val(el));

const HIGHLIGHTS: Record<string, Tint> = {
  yellow: 'yellow',
  green: 'green',
  cyan: 'blue',
  magenta: 'pink',
  blue: 'blue',
  red: 'red',
  darkBlue: 'blue',
  darkCyan: 'blue',
  darkGreen: 'green',
  darkMagenta: 'purple',
  darkRed: 'red',
  darkYellow: 'yellow',
};

/** 色碼 → 最接近的一色；黑、灰、白不算顏色 */
export function tintOf(hex: string): Tint {
  const rgb = /^[0-9a-f]{6}$/i.test(hex) ? parseColor(`#${hex}`) : null;
  if (!rgb || Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b) < 40) return 'none';
  const { h } = rgbToHsv(rgb);
  if (h < 15 || h >= 345) return 'red';
  if (h < 42) return 'orange';
  if (h < 68) return 'yellow';
  if (h < 170) return 'green';
  if (h < 250) return 'blue';
  if (h < 290) return 'purple';
  return 'pink';
}

interface Book {
  /** 樣式 id → 標題的層級 */
  heads: Map<string, number>;
  /** numId → 每一層是不是編號 */
  numbers: Map<string, boolean[]>;
  rels: Map<string, string>;
  files: Record<string, Uint8Array>;
  pictures: Map<string, PictureSource>;
  lost: number;
}

function xml(files: Record<string, Uint8Array>, path: string): Document | null {
  const bytes = files[path];
  if (!bytes) return null;
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'application/xml');
  return doc.getElementsByTagName('parsererror').length ? null : doc;
}

const all = (root: Document | Element | null, name: string): Element[] =>
  root ? [...root.getElementsByTagNameNS(W, name)] : [];

function headings(styles: Document | null): Map<string, number> {
  const out = new Map<string, number>();
  const base = new Map<string, string>();
  for (const s of all(styles, 'style')) {
    const id = s.getAttributeNS(W, 'styleId') ?? '';
    const name = val(child(s, 'name')).toLowerCase();
    const outline = child(child(s, 'pPr'), 'outlineLvl');
    const m = /^(?:heading|標題|見出し)\s*(\d)$/.exec(name);
    if (m) out.set(id, Number(m[1]));
    else if (name === 'title') out.set(id, 1);
    else if (outline && Number(val(outline)) < 9) out.set(id, Number(val(outline)) + 1);
    const from = val(child(s, 'basedOn'));
    if (from) base.set(id, from);
  }
  for (const id of base.keys()) {
    let at: string | undefined = id;
    for (let i = 0; i < 10 && at && !out.has(id); i++) {
      at = base.get(at);
      const level = at ? out.get(at) : undefined;
      if (level) out.set(id, level);
    }
  }
  return out;
}

function numbering(doc: Document | null): Map<string, boolean[]> {
  const kinds = new Map<string, boolean[]>();
  for (const a of all(doc, 'abstractNum')) {
    const levels: boolean[] = [];
    for (const l of all(a, 'lvl'))
      levels[Number(l.getAttributeNS(W, 'ilvl'))] = val(child(l, 'numFmt')) !== 'bullet';
    kinds.set(a.getAttributeNS(W, 'abstractNumId') ?? '', levels);
  }
  const out = new Map<string, boolean[]>();
  for (const n of all(doc, 'num')) {
    const k = kinds.get(val(child(n, 'abstractNumId')));
    if (k) out.set(n.getAttributeNS(W, 'numId') ?? '', k);
  }
  return out;
}

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
};

function picture(rel: string | null, alt: string, book: Book): string {
  const target = rel ? book.rels.get(rel) : undefined;
  const path = target?.startsWith('/') ? target.slice(1) : `word/${target?.replace(/^\.\//, '')}`;
  const bytes = book.files[path];
  const type = IMAGE_TYPES[path.split('.').pop()?.toLowerCase() ?? ''];
  if (!bytes || !type) {
    book.lost++;
    return '';
  }
  book.pictures.set(path, { bytes, type, name: alt });
  return `<img data-picture="${escapeHtmlAttr(path)}" alt="${escapeHtmlAttr(alt)}">`;
}

/** 段落裡面：文字與圖。圖和文字方塊是區塊，放到段落後面 */
interface Inline {
  html: string;
  after: string;
}

function runText(run: Element, book: Book, out: Inline): string {
  let html = '';
  for (const c of run.children) {
    switch (c.localName) {
      case 't':
        html += escapeHtml(c.textContent ?? '');
        break;
      case 'tab':
        html += '　';
        break;
      case 'br':
      case 'cr':
        if (c.getAttributeNS(W, 'type') !== 'page') html += '<br>';
        break;
      case 'noBreakHyphen':
        html += '-';
        break;
      case 'ruby': {
        const of = (name: string) => all(child(c, name) ?? null, 't').map((t) => t.textContent);
        const [rt, base] = [of('rt').join(''), of('rubyBase').join('')];
        html += `<span data-rt="${escapeHtmlAttr(rt)}">${escapeHtml(base)}</span>`;
        break;
      }
      case 'drawing':
      case 'pict':
      case 'AlternateContent':
        out.after += drawing(c, book);
        break;
    }
  }
  return html;
}

function drawing(el: Element, book: Book): string {
  /* 同一個東西有新舊兩種寫法時只讀新的 */
  const root =
    el.localName === 'AlternateContent' ? (child(el, 'Choice') ?? child(el, 'Fallback')) : el;
  if (!root) return '';
  const boxes = all(root, 'txbxContent');
  if (boxes.length)
    return boxes.map((b) => `<blockquote>${blocks([...b.children], book)}</blockquote>`).join('');
  let html = '';
  for (const n of root.getElementsByTagName('*')) {
    if (n.localName !== 'blip' && n.localName !== 'imagedata') continue;
    const props = [...root.getElementsByTagName('*')].find((x) => x.localName === 'docPr');
    const alt = props?.getAttribute('descr') ?? '';
    html += picture(n.getAttributeNS(R, 'embed') || n.getAttributeNS(R, 'id'), alt, book);
  }
  return html;
}

function runs(parent: Element, book: Book, out: Inline): void {
  for (const c of parent.children) {
    if (c.localName === 'r') {
      let html = runText(c, book, out);
      if (!html) continue;
      const p = child(c, 'rPr');
      if (on(child(p, 'vanish'))) continue;
      const wrap = (tag: string, attr = '') => {
        html = `<${tag}${attr}>${html}</${tag}>`;
      };
      if (on(child(p, 'b'))) wrap('strong');
      if (on(child(p, 'i'))) wrap('em');
      if (on(child(p, 'u'))) wrap('u');
      if (on(child(p, 'strike'))) wrap('s');
      const tint = tintOf(val(child(p, 'color')));
      if (tint !== 'none') wrap('span', ` data-tint="${tint}"`);
      const shade = child(p, 'shd')?.getAttributeNS(W, 'fill') ?? '';
      const marker = HIGHLIGHTS[val(child(p, 'highlight'))] ?? tintOf(shade);
      if (marker !== 'none') wrap('span', ` data-marker="${marker}"`);
      out.html += html;
    } else if (c.localName === 'hyperlink') {
      const inner: Inline = { html: '', after: '' };
      runs(c, book, inner);
      const to = book.rels.get(c.getAttributeNS(R, 'id') ?? '') ?? '';
      out.html += /^https?:/.test(to)
        ? `<a href="${escapeHtmlAttr(to)}">${inner.html}</a>`
        : inner.html;
      out.after += inner.after;
    } else if (
      ['ins', 'smartTag', 'sdt', 'sdtContent', 'fldSimple', 'moveTo'].includes(c.localName)
    )
      runs(c, book, out);
  }
}

const ALIGN: Record<string, string> = { center: 'center', right: 'right', end: 'right' };

/** 段落排成 HTML；清單是連續的段落，要自己開關標籤 */
function blocks(list: readonly Element[], book: Book): string {
  let html = '';
  const open: string[] = [];
  const closeTo = (depth: number) => {
    while (open.length > depth) html += `</li></${open.pop()}>`;
  };
  for (const el of list) {
    if (el.localName === 'sdt') {
      closeTo(0);
      html += blocks([...(child(el, 'sdtContent')?.children ?? [])], book);
      continue;
    }
    if (el.localName === 'tbl') {
      closeTo(0);
      html += table(el, book);
      continue;
    }
    if (el.localName !== 'p') continue;
    const p = child(el, 'pPr');
    const style = val(child(p, 'pStyle'));
    const outline = child(p, 'outlineLvl');
    const head = book.heads.get(style) ?? (outline ? Number(val(outline)) + 1 : 0);
    const line: Inline = { html: '', after: '' };
    runs(el, book, line);
    const num = child(p, 'numPr');
    const id = val(child(num, 'numId'));
    if (num && id !== '0' && !(head >= 1 && head <= 6)) {
      const depth = Number(val(child(num, 'ilvl')) || 0) + 1;
      const tag = book.numbers.get(id)?.[depth - 1] ? 'ol' : 'ul';
      closeTo(depth);
      if (open.length === depth && open[depth - 1] !== tag) closeTo(depth - 1);
      if (open.length === depth) html += '</li><li>';
      while (open.length < depth) {
        open.push(tag);
        html += `<${tag}><li>`;
      }
      html += `<p>${line.html}</p>${line.after}`;
      continue;
    }
    closeTo(0);
    if (!line.html && line.after) {
      html += line.after;
      continue;
    }
    const align = ALIGN[val(child(p, 'jc'))];
    const tag = head >= 1 && head <= 6 && line.html ? `h${Math.min(3, head)}` : 'p';
    html += `<${tag}${align ? ` style="text-align:${align}"` : ''}>${line.html}</${tag}>${line.after}`;
  }
  closeTo(0);
  return html;
}

function table(el: Element, book: Book): string {
  const kids = (e: Element, name: string) => [...e.children].filter((c) => c.localName === name);
  const rows = kids(el, 'tr').map((tr, i) => {
    const cells = kids(tr, 'tc').map((tc) => {
      const p = child(tc, 'tcPr');
      const span = Number(val(child(p, 'gridSpan'))) || 1;
      const tag = i === 0 ? 'th' : 'td';
      return `<${tag}${span > 1 ? ` colspan="${span}"` : ''}>${blocks([...tc.children], book)}</${tag}>`;
    });
    return `<tr>${cells.join('')}</tr>`;
  });
  return rows.length ? `<table>${rows.join('')}</table>` : '';
}

export class BadDocx extends Error {}

export function readDocx(bytes: Uint8Array): Read {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new BadDocx();
  }
  const body = child(xml(files, 'word/document.xml')?.documentElement, 'body');
  if (!body) throw new BadDocx();
  const rels = new Map<string, string>();
  for (const r of xml(files, 'word/_rels/document.xml.rels')?.documentElement.children ?? [])
    rels.set(r.getAttribute('Id') ?? '', r.getAttribute('Target') ?? '');
  const book: Book = {
    heads: headings(xml(files, 'word/styles.xml')),
    numbers: numbering(xml(files, 'word/numbering.xml')),
    rels,
    files,
    pictures: new Map(),
    lost: 0,
  };
  const root = parseHtml(blocks([...body.children], book)).body;
  takePictures(root, book.pictures);
  const core = xml(files, 'docProps/core.xml');
  const title = [...(core?.getElementsByTagName('*') ?? [])].find((e) => e.localName === 'title');
  return {
    title: title?.textContent?.trim() ?? '',
    blocks: blocksOf(root),
    pictures: book.pictures,
    notes: book.lost ? [`${book.lost} 張圖的格式讀不了（例如 EMF），沒有帶進來。`] : [],
  };
}
