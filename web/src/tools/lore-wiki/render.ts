/** 維基 → 閱讀畫面要的 HTML 與設定（engine.ts 掛上）。所有字都在這裡跳脫 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { asInt, asOneOf, asText } from '@/core/storage';
import { TINTS } from '@/core/tiptap/tints';
import {
  abilitiesHtml,
  PANEL_KINDS,
  readAbilities,
  readPageList,
  readTimeline,
  timelineHtml,
} from './blocks';
import { chartSvg, inkOn, pageFace } from './chart';
import type { WikiConfig } from './engine';
import { type InlineContext, inlineHtml, linesHtml, linksIn, pageHref } from './inline';
import {
  type Chart,
  type Doc,
  type Info,
  KIND_NAMES,
  KINDS,
  type Page,
  titleKey,
  type WikiDoc,
  walk,
} from './model';

export interface RenderOptions {
  /** 站內閱讀：還沒有的頁可以按、還沒寫的段落也列出來 */
  editing: boolean;
  /** 放哪些頁（匯出時不放不公開的） */
  pages: (p: Page) => boolean;
  charts: (c: Chart) => boolean;
}
export const everything: RenderOptions = { editing: true, pages: () => true, charts: () => true };
export const published: RenderOptions = {
  editing: false,
  pages: (p) => !p.secret,
  charts: (c) => !c.secret,
};

interface Context extends InlineContext {
  doc: WikiDoc;
  pages: Page[];
  charts: Chart[];
  editing: boolean;
  image: (id: string) => string;
  /** 目前這一頁的註腳 */
  notes: string[];
}

const kids = (n: Doc): Doc[] => n.content ?? [];
const TAGS: Record<string, string> = { bold: 'strong', italic: 'em', underline: 'u', strike: 's' };
export const TEXT_SIZES = ['sm', 'lg', 'xl'] as const;

function runsHtml(node: Doc, c: Context): string {
  let out = '';
  for (const n of kids(node)) {
    if (n.type === 'hardBreak') out += '<br>';
    if (n.type === 'note') {
      c.notes.push(inlineHtml(asText(n.attrs?.text, '', 2000), c));
      out += `<sup><a href="#" data-note="${c.notes.length}" aria-label="註 ${c.notes.length}">${c.notes.length}</a></sup>`;
    }
    if (n.type !== 'text' || !n.text) continue;
    let s = inlineHtml(n.text, c);
    for (const m of n.marks ?? []) {
      const a = m.attrs ?? {};
      const tag = TAGS[m.type];
      if (tag) s = `<${tag}>${s}</${tag}>`;
      else if (m.type === 'tint' || m.type === 'marker')
        s = `<span data-${m.type}="${asOneOf(a.color, TINTS, 'red')}">${s}</span>`;
      else if (m.type === 'textSize')
        s = `<span class="t-${asOneOf(a.size, TEXT_SIZES, 'lg')}">${s}</span>`;
      else if (m.type === 'mask')
        s = `<span class="mask" role="button" tabindex="0" aria-expanded="false" title="遮住的字，按一下看">${s}</span>`;
      else if (m.type === 'ruby' && a.rt)
        s = `<ruby>${s}<rp>（</rp><rt>${escapeHtml(asText(a.rt, '', 100))}</rt><rp>）</rp></ruby>`;
      else if (m.type === 'link' && /^(https?:|mailto:)/i.test(asText(a.href, '', 2000)))
        s = `<a class="ext" href="${escapeHtmlAttr(asText(a.href, '', 2000))}" target="_blank" rel="noopener noreferrer">${s}</a>`;
    }
    out += s;
  }
  return out;
}

const alignOf = (n: Doc): string => {
  const a = n.attrs?.textAlign;
  return a === 'center' || a === 'right' ? ` style="text-align:${a}"` : '';
};

function blockHtml(n: Doc, c: Context): string {
  const inside = () => blocksHtml(kids(n), c);
  switch (n.type) {
    case 'paragraph':
      return `<p${alignOf(n)}>${runsHtml(n, c) || '<br>'}</p>`;
    case 'heading':
      return `<h${asInt(n.attrs?.level, 1, 1, 3) + 1}${alignOf(n)}>${runsHtml(n, c)}</h${asInt(n.attrs?.level, 1, 1, 3) + 1}>`;
    case 'bulletList':
      return `<ul>${inside()}</ul>`;
    case 'orderedList':
      return `<ol start="${asInt(n.attrs?.start, 1, 0, 9999)}">${inside()}</ol>`;
    case 'listItem':
      return `<li>${inside()}</li>`;
    case 'blockquote':
      return `<blockquote>${inside()}</blockquote>`;
    case 'horizontalRule':
      return '<hr>';
    case 'table':
      return `<div class="table"><table>${inside()}</table></div>`;
    case 'tableRow':
      return `<tr>${inside()}</tr>`;
    case 'tableHeader':
    case 'tableCell': {
      const tag = n.type === 'tableHeader' ? 'th' : 'td';
      const span = (k: 'colspan' | 'rowspan') => {
        const v = asInt(n.attrs?.[k], 1, 1, 100);
        return v > 1 ? ` ${k}="${v}"` : '';
      };
      return `<${tag}${span('colspan')}${span('rowspan')}>${inside()}</${tag}>`;
    }
    case 'panel': {
      const kind = asOneOf(n.attrs?.kind, PANEL_KINDS, 'box');
      if (kind === 'secret')
        return c.editing
          ? `<aside class="panel secret"><header><b>${escapeHtml(asText(n.attrs?.title, '', 200) || '作者筆記')}</b><small>匯出時不會放</small></header><div>${inside()}</div></aside>`
          : '';
      const title = escapeHtml(asText(n.attrs?.title, '', 200));
      const sub = asText(n.attrs?.sub, '', 200);
      const head = `<b>${title}</b>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}`;
      const tint = ` data-tint="${asOneOf(n.attrs?.tint, TINTS, 'none')}"`;
      return kind === 'fold'
        ? `<details class="panel"${tint}${n.attrs?.open ? ' open' : ''}><summary>${title || sub ? head : '<b>打開看</b>'}</summary><div>${inside()}</div></details>`
        : `<aside class="panel"${tint}>${title || sub ? `<header>${head}</header>` : ''}<div>${inside()}</div></aside>`;
    }
    case 'picture': {
      const id = asText(n.attrs?.asset, '', 80);
      if (!id) return '';
      const alt = asText(n.attrs?.alt, '', 300);
      const [w, h] = [asInt(n.attrs?.w, 0, 0, 20000), asInt(n.attrs?.h, 0, 0, 20000)];
      const align = asOneOf(n.attrs?.align, ['left', 'center', 'right'] as const, 'center');
      return `<figure class="pic ${align}" style="width:${asInt(n.attrs?.width, 60, 10, 100)}%"><img ${c.image(id)} data-zoom alt="${escapeHtmlAttr(alt)}"${w && h ? ` width="${w}" height="${h}"` : ''}>${alt ? `<figcaption>${inlineHtml(alt, c)}</figcaption>` : ''}</figure>`;
    }
    case 'abilities':
      return abilitiesHtml(readAbilities(n.attrs));
    case 'timeline':
      return timelineHtml(readTimeline(n.attrs), c);
    case 'pageList': {
      const { kind, tag } = readPageList(n.attrs);
      const list = c.pages.filter(
        (x) => (kind === 'all' || x.kind === kind) && (!tag || x.tags.includes(tag)),
      );
      if (list.length)
        return `<div class="cards">${list.map((x) => cardHtml(x, c)).join('')}</div>`;
      return c.editing ? '<p class="todo">還沒有符合的頁。</p>' : '';
    }
    case 'chartView': {
      const chart = c.charts.find((x) => x.id === n.attrs?.chart);
      if (chart) return chartHtml(chart, c);
      return c.editing ? '<p class="todo">這裡還沒有選關係圖。</p>' : '';
    }
    default:
      return inside();
  }
}
const blocksHtml = (list: readonly Doc[], c: Context): string =>
  list.map((n) => blockHtml(n, c)).join('');

const EMPTY = new Set(['paragraph', 'text', 'hardBreak', undefined]);
/** 只有空白的段落 */
const isBlank = (list: readonly Doc[], editing: boolean): boolean =>
  list.every(
    (n) =>
      (!editing && n.type === 'panel' && n.attrs?.kind === 'secret') ||
      (EMPTY.has(n.type) && !n.text?.trim() && kids(n).every((k) => isBlank([k], editing))),
  );

/* ---------- 章節與目錄 ---------- */
interface Section {
  level: number;
  heading: Doc;
  no: string;
  id: number;
  blocks: Doc[];
  inside: Section[];
}
function sectionsOf(body: Doc): { lead: Doc[]; sections: Section[] } {
  const lead: Doc[] = [];
  const sections: Section[] = [];
  const open: Section[] = [];
  let id = 0;
  for (const n of kids(body)) {
    if (n.type !== 'heading') {
      (open.at(-1)?.blocks ?? lead).push(n);
      continue;
    }
    const level = asInt(n.attrs?.level, 1, 1, 3);
    while (open.length && (open.at(-1)?.level ?? 0) >= level) open.pop();
    const parent = open.at(-1);
    const list = parent?.inside ?? sections;
    const s: Section = {
      level,
      heading: n,
      no: `${parent ? `${parent.no}.` : ''}${list.length + 1}`,
      id: ++id,
      blocks: [],
      inside: [],
    };
    list.push(s);
    open.push(s);
  }
  return { lead, sections };
}
const blankSection = (s: Section, editing: boolean): boolean =>
  isBlank(s.blocks, editing) && s.inside.every((x) => blankSection(x, editing));
/** 還沒寫的章節：匯出時拿掉，編號重排 */
function keepWritten(list: readonly Section[], parent = ''): Section[] {
  return list
    .filter((s) => !blankSection(s, false))
    .map((s, i) => {
      const no = `${parent}${i + 1}`;
      return { ...s, no, inside: keepWritten(s.inside, `${no}.`) };
    });
}
export const plainOf = (n: Doc): string => {
  let out = '';
  walk(n, (x) => {
    if (x.type === 'text') out += x.text ?? '';
  });
  return out;
};
/** 拿掉連結與遮字的記號；遮住的字換成方塊 */
export const bareText = (t: string): string =>
  t
    .replace(/\|\|([^\n]+?)\|\|/g, '■■■')
    .replace(/\[\[([^[\]|\n]+)(?:\|([^[\]|\n]+))?\]\]/g, (_, a: string, b?: string) => b ?? a);

function sectionHtml(s: Section, c: Context): string {
  const tag = `h${s.level + 1}`;
  const title = runsHtml(s.heading, c);
  const blank = blankSection(s, c.editing);
  return `<section class="sec l${s.level}" data-s="${s.id}"><${tag} class="hd"><button type="button" data-fold aria-expanded="true" aria-label="收合「${escapeHtmlAttr(bareText(plainOf(s.heading)))}」"></button>${c.doc.numbers ? `<span class="no">${s.no}</span>` : ''}<span>${title}</span></${tag}><div class="in">${blank ? '<p class="todo">還沒寫。</p>' : blocksHtml(s.blocks, c)}${s.inside.map((x) => sectionHtml(x, c)).join('')}</div></section>`;
}
function tocHtml(list: readonly Section[], c: Context): string {
  const items = (ss: readonly Section[]): string =>
    `<ol>${ss
      .map(
        (s) =>
          `<li><a href="#" data-sec="${s.id}">${c.doc.numbers ? `<span class="no">${s.no}</span>` : ''}${escapeHtml(bareText(plainOf(s.heading)))}</a>${s.inside.length ? items(s.inside) : ''}</li>`,
      )
      .join('')}</ol>`;
  return `<nav class="toc" aria-label="目錄"><details open><summary>目錄</summary>${items(list)}</details></nav>`;
}

/* ---------- 卡片、資料表、封面 ---------- */
export function excerpt(pg: Page, max = 60): string {
  const text = bareText(
    pg.info.sub ||
      pg.cover.sub ||
      kids(pg.body)
        .filter((n) => n.type === 'paragraph')
        .map(plainOf)
        .find((t) => t.trim()) ||
      '',
  ).trim();
  return [...text].length > max ? `${[...text].slice(0, max).join('')}…` : text;
}
function thumbHtml(pg: Page, c: Context): string {
  const f = pageFace(pg);
  if (!f)
    return `<span class="th no" aria-hidden="true">${escapeHtml([...pg.title][0] ?? '？')}</span>`;
  const at = `${Math.round(f.x * 100)}% ${Math.round(f.y * 100)}%`;
  return `<span class="th"><img ${c.image(f.image.id)} alt="" style="object-position:${at};transform:scale(${f.zoom});transform-origin:${at}"></span>`;
}
function cardHtml(pg: Page, c: Context): string {
  const sub = excerpt(pg, 44);
  return `<a class="card" href="${pageHref(pg.id)}" data-go="p:${escapeHtmlAttr(pg.id)}">${thumbHtml(pg, c)}<span class="ci"><b>${escapeHtml(pg.title)}</b>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</span></a>`;
}
export function chartHtml(chart: Chart, c: Context): string {
  return `<figure class="chart" data-chart="${escapeHtmlAttr(chart.id)}"><div class="pan" tabindex="0" role="group" aria-label="${escapeHtmlAttr(chart.title)}">${chartSvg(chart, c.pages, c.image, (p) => c.pages.includes(p))}</div><figcaption><b>${escapeHtml(chart.title)}</b><small>點一個人，只看他的關係</small></figcaption><div class="who" aria-live="polite"></div></figure>`;
}
const RATIO_CSS = (i: Info) =>
  i.ratio === 'auto'
    ? ''
    : `aspect-ratio:${i.ratio};object-fit:cover;object-position:50% ${i.faceY}%;`;

function infoHtml(pg: Page, c: Context): string {
  const i = pg.info;
  if (!i.on) return '';
  /* 小標題底下都是空的就不列 */
  const filled = i.rows.filter((r) => r.kind === 'head' || r.value.trim());
  const rows = filled.filter(
    (r, k) => r.kind !== 'head' || (filled[k + 1] && filled[k + 1]?.kind !== 'head'),
  );
  if (!rows.length && !i.image && !i.title) return '';
  const head = i.head ? ` style="--head:${i.head};--head-ink:${inkOn(i.head)}"` : '';
  const body = rows
    .map((r) => {
      if (r.kind === 'head')
        return `<tr><th colspan="2" class="sub">${inlineHtml(r.label, c)}</th></tr>`;
      if (r.kind === 'wide')
        return `<tr><td colspan="2">${r.label ? `<b>${inlineHtml(r.label, c)}</b>` : ''}${linesHtml(r.value, c)}</td></tr>`;
      return `<tr><th scope="row" style="width:${i.labelWidth}%">${inlineHtml(r.label, c)}</th><td>${linesHtml(r.value, c)}</td></tr>`;
    })
    .join('');
  return `<aside class="info ${i.side}"${head} aria-label="資料"><header><b>${escapeHtml(i.title || pg.title)}</b>${i.sub ? `<small>${escapeHtml(i.sub)}</small>` : ''}</header>${
    i.image
      ? `<figure><img ${c.image(i.image.id)} data-zoom alt="${escapeHtmlAttr(i.caption || i.title || pg.title)}" width="${i.image.width}" height="${i.image.height}" style="${RATIO_CSS(i)}">${i.caption ? `<figcaption>${inlineHtml(i.caption, c)}</figcaption>` : ''}</figure>`
      : ''
  }${body ? `<table>${body}</table>` : ''}</aside>`;
}
function coverHtml(pg: Page, c: Context): string {
  const v = pg.cover;
  if (!v.on) return '';
  return `<div class="cover${v.image ? '' : ' plain'}" style="--h:${v.height}px;--dim:${v.dim / 100}">${v.image ? `<img ${c.image(v.image.id)} alt="" style="object-position:50% ${v.focus}%">` : ''}<div class="ct">${v.small ? `<small>${escapeHtml(v.small)}</small>` : ''}<strong>${escapeHtml(v.title || pg.title)}</strong>${v.sub ? `<span>${escapeHtml(v.sub)}</span>` : ''}</div></div>`;
}
export const dateText = (t: number): string => {
  if (!t) return '';
  const d = new Date(t);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
};

function pageHtml(pg: Page, c: Context, back: readonly Page[]): string {
  c.notes = [];
  const parts = sectionsOf(pg.body);
  const sections = c.editing ? parts.sections : keepWritten(parts.sections);
  const lead = isBlank(parts.lead, c.editing) ? '' : blocksHtml(parts.lead, c);
  const body = sections.map((s) => sectionHtml(s, c)).join('');
  const notes = c.notes.length
    ? `<section class="notes"><h2>註</h2><ol>${c.notes.map((n, i) => `<li data-n="${i + 1}">${n}</li>`).join('')}</ol></section>`
    : '';
  const charts = c.charts.filter((x) => x.nodes.some((n) => n.page === pg.id));
  const rel = [
    charts.length
      ? `<div><h2>關係圖</h2><p>${charts.map((x) => `<a href="#c=${encodeURIComponent(x.id)}" data-go="c:${escapeHtmlAttr(x.id)}">${escapeHtml(x.title)}</a>`).join('、')}</p></div>`
      : '',
    back.length
      ? `<div><h2>提到這一頁的</h2><p>${back.map((x) => `<a href="${pageHref(x.id)}" data-go="p:${escapeHtmlAttr(x.id)}">${escapeHtml(x.title)}</a>`).join('、')}</p></div>`
      : '',
  ].join('');
  const meta = [
    `<a class="chip" href="#k=${pg.kind}" data-go="k:${pg.kind}">${KIND_NAMES[pg.kind]}</a>`,
    ...(pg.secret ? ['<span class="chip lock">不公開</span>'] : []),
    ...pg.tags.map(
      (t) =>
        `<a class="tag" href="#t=${encodeURIComponent(t)}" data-go="t:${escapeHtmlAttr(t)}">#${escapeHtml(t)}</a>`,
    ),
    pg.updated ? `<span class="date">最後更新 ${dateText(pg.updated)}</span>` : '',
  ].join('');
  return `<article class="page">${coverHtml(pg, c)}<header class="top"><h1>${escapeHtml(pg.title)}</h1><p class="meta">${meta}</p></header>${infoHtml(pg, c)}<div class="body">${lead}${pg.toc && sections.length > 1 ? tocHtml(sections, c) : ''}${body}${notes}</div>${rel ? `<footer class="rel">${rel}</footer>` : ''}</article>`;
}

/** 哪些頁提到哪一頁（標題的 key → 頁面） */
export function backlinks(pages: readonly Page[]): Map<string, Page[]> {
  const out = new Map<string, Page[]>();
  for (const pg of pages) {
    const seen = new Set<string>();
    const add = (t: string) => {
      for (const l of linksIn(t)) seen.add(titleKey(l));
    };
    for (const r of pg.info.rows) add(r.value);
    walk(pg.body, (n) => {
      if (n.type === 'text') add(n.text ?? '');
      if (n.type === 'note') add(asText(n.attrs?.text, '', 2000));
      if (n.type === 'timeline') for (const r of readTimeline(n.attrs)) add(r.what);
    });
    seen.delete(titleKey(pg.title));
    for (const k of seen) out.set(k, [...(out.get(k) ?? []), pg]);
  }
  return out;
}
/** 還沒有的頁：被連到幾次 */
export function missingPages(d: WikiDoc): { title: string; from: Page[] }[] {
  const have = new Set(d.pages.map((x) => titleKey(x.title)));
  const names = new Map<string, string>();
  const note = (t: string) => {
    for (const l of linksIn(t)) if (!names.has(titleKey(l))) names.set(titleKey(l), l);
  };
  for (const pg of d.pages) {
    for (const r of pg.info.rows) note(r.value);
    walk(pg.body, (n) => {
      if (n.type === 'text') note(n.text ?? '');
      if (n.type === 'note') note(asText(n.attrs?.text, '', 2000));
      if (n.type === 'timeline') for (const r of readTimeline(n.attrs)) note(r.what);
    });
  }
  return [...backlinks(d.pages)]
    .filter(([k]) => !have.has(k))
    .map(([k, from]) => ({ title: names.get(k) ?? k, from }))
    .sort((a, b) => b.from.length - a.from.length);
}

const HOME_CARDS = 12;
function homeHtml(d: WikiDoc, c: Context): string {
  const groups = KINDS.flatMap((k) => {
    const list = c.pages.filter((x) => x.kind === k);
    if (!list.length) return [];
    const more =
      list.length > HOME_CARDS
        ? `<a class="more" href="#k=${k}" data-go="k:${k}">看全部 ${list.length} 頁</a>`
        : '';
    return [
      `<section${list.length <= 2 ? ' class="half"' : ''}><h2 class="hd">${KIND_NAMES[k]}</h2><div class="cards">${list
        .slice(0, HOME_CARDS)
        .map((x) => cardHtml(x, c))
        .join('')}</div>${more}</section>`,
    ];
  }).join('');
  const recent = [...c.pages]
    .filter((x) => x.updated)
    .sort((a, b) => b.updated - a.updated)
    .slice(0, 6);
  const about = d.about
    .split(/\n{2,}/)
    .filter((x) => x.trim())
    .map((x) => `<p>${linesHtml(x, c)}</p>`)
    .join('');
  const charts = c.charts.length
    ? `<section><h2 class="hd">關係圖</h2><div class="maps">${c.charts
        .map(
          (x) =>
            `<a href="#c=${encodeURIComponent(x.id)}" data-go="c:${escapeHtmlAttr(x.id)}"><span data-map="${escapeHtmlAttr(x.id)}" aria-hidden="true"></span><b>${escapeHtml(x.title)}</b><small>${x.nodes.length} 個人、${x.edges.length} 條關係</small></a>`,
        )
        .join('')}</div></section>`
    : '';
  return `<article class="page home"><header class="hero"><h1>${escapeHtml(d.title)}</h1>${d.lead ? `<p>${escapeHtml(d.lead)}</p>` : ''}</header>${about ? `<div class="about">${about}</div>` : ''}${groups ? `<div class="groups">${groups}</div>` : ''}${charts}${recent.length > 1 ? `<section><h2 class="hd">最近更新</h2><ul class="recent">${recent.map((x) => `<li><a href="${pageHref(x.id)}" data-go="p:${escapeHtmlAttr(x.id)}">${escapeHtml(x.title)}</a><small>${dateText(x.updated)}</small></li>`).join('')}</ul></section>` : ''}${c.pages.length ? '' : '<p class="todo">還沒有頁面。</p>'}</article>`;
}

/** 整份維基；`images` 是用到的圖（順序＝HTML 裡 data-i 的編號） */
export function renderWiki(
  d: WikiDoc,
  o: RenderOptions,
): { config: Omit<WikiConfig, 'images'>; images: string[] } {
  const images: string[] = [];
  const pages = d.pages.filter(o.pages);
  const byTitle = new Map<string, Page>();
  for (const x of pages) if (!byTitle.has(titleKey(x.title))) byTitle.set(titleKey(x.title), x);
  const c: Context = {
    doc: d,
    pages,
    charts: d.charts.filter(o.charts),
    editing: o.editing,
    missing: o.editing,
    link: (t) => byTitle.get(titleKey(t)) ?? null,
    image: (id) => {
      let i = images.indexOf(id);
      if (i < 0) i = images.push(id) - 1;
      return `data-i="${i}"`;
    },
    notes: [],
  };
  const back = backlinks(pages);
  return {
    config: {
      title: d.title,
      home: homeHtml(d, c),
      pages: pages.map((x) => ({
        id: x.id,
        title: x.title,
        kind: x.kind,
        tags: x.tags,
        card: cardHtml(x, c),
        html: pageHtml(x, c, back.get(titleKey(x.title)) ?? []),
      })),
      charts: c.charts.map((x) => ({ id: x.id, title: x.title, html: chartHtml(x, c) })),
      kinds: KINDS.filter((k) => pages.some((x) => x.kind === k)).map((k) => ({
        id: k,
        label: KIND_NAMES[k],
      })),
    },
    images,
  };
}
