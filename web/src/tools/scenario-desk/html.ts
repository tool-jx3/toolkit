/** 內文 → HTML（匯出的網頁與列印用）。只看資料，不碰畫面；圖片的網址由呼叫的人給。 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { flowSvg } from './flow';
import {
  CALLOUT_NAMES,
  CARD_NAMES,
  type Doc,
  type Page,
  type Scenario,
  type Speaker,
} from './model';
import { CALLOUT_TINTS, CARD_TINTS, TINT_COLORS } from './palette';
import { calloutAttrs, cardAttrs, cardText, digest, kids, speakerOf, str } from './text';

export interface HtmlOptions {
  /** 給玩家看的：不放主持人專用的框、祕密卡片與指令 */
  forPlayers: boolean;
  /** 卡片加上複製鈕（列印時不要） */
  copy: boolean;
  images: ReadonlyMap<string, string>;
}

interface Context extends HtmlOptions {
  pages: readonly Page[];
  speakers: readonly Speaker[];
}

const anchor = (id: string) => `p-${id}`;

const TAGS: Record<string, string> = { bold: 'strong', italic: 'em', underline: 'u', strike: 's' };

function inlineHtml(node: Doc, c: Context): string {
  let out = '';
  for (const n of kids(node)) {
    if (n.type === 'hardBreak') out += '<br>';
    if (n.type !== 'text' || !n.text) continue;
    let s = escapeHtml(n.text);
    for (const m of n.marks ?? []) {
      const a = m.attrs ?? {};
      const tag = TAGS[m.type];
      if (tag) s = `<${tag}>${s}</${tag}>`;
      else if (m.type === 'tint')
        s = `<span data-tint="${escapeHtmlAttr(str(a.color))}">${s}</span>`;
      else if (m.type === 'marker')
        s = `<span data-marker="${escapeHtmlAttr(str(a.color))}">${s}</span>`;
      else if (m.type === 'ruby' && a.rt)
        s = `<ruby>${s}<rp>（</rp><rt>${escapeHtml(str(a.rt))}</rt><rp>）</rp></ruby>`;
      else if (m.type === 'link' && /^(https?:|mailto:)/i.test(str(a.href)))
        s = `<a href="${escapeHtmlAttr(str(a.href))}" target="_blank" rel="noopener noreferrer">${s}</a>`;
      else if (m.type === 'pageLink' && c.pages.some((p) => p.id === a.page))
        s = `<a href="#${anchor(str(a.page))}">${s}</a>`;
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
      return `<p${alignOf(n)}>${inlineHtml(n, c) || '<br>'}</p>`;
    case 'heading': {
      /* 頁面的標題是 h2，內文的往下接 */
      const tag = `h${Math.min(5, Number(n.attrs?.level ?? 1) + 2)}`;
      return `<${tag}${alignOf(n)}>${inlineHtml(n, c)}</${tag}>`;
    }
    case 'bulletList':
      return `<ul>${inside()}</ul>`;
    case 'orderedList':
      return `<ol start="${Number(n.attrs?.start ?? 1) || 1}">${inside()}</ol>`;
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
        const v = Number(n.attrs?.[k] ?? 1);
        return v > 1 ? ` ${k}="${v}"` : '';
      };
      return `<${tag}${span('colspan')}${span('rowspan')}>${inside()}</${tag}>`;
    }
    case 'picture': {
      const src = c.images.get(str(n.attrs?.asset));
      const alt = escapeHtmlAttr(str(n.attrs?.alt));
      const width = Math.min(100, Math.max(10, Number(n.attrs?.width) || 60));
      return src ? `<p><img src="${src}" alt="${alt}" style="width:${width}%"></p>` : '';
    }
    case 'sendCard': {
      const a = cardAttrs(n);
      if (c.forPlayers && (a.kind === 'secret' || a.kind === 'cmd')) return '';
      const who = speakerOf(c.speakers, a.speaker);
      const name = [CARD_NAMES[a.kind], who?.name].filter(Boolean).join(' · ');
      const copy = c.copy
        ? `<button type="button" data-copy="${escapeHtmlAttr(cardText(n))}">複製</button>`
        : '';
      return `<section class="box" data-tint="${CARD_TINTS[a.kind]}"><header><b>${escapeHtml(a.title || CARD_NAMES[a.kind])}</b><small>${escapeHtml(a.title || who ? name : '')}</small>${copy}</header>${inside()}</section>`;
    }
    case 'callout': {
      const a = calloutAttrs(n);
      if (c.forPlayers && a.kind === 'gm') return '';
      const title = escapeHtml(a.title || CALLOUT_NAMES[a.kind]);
      const attrs = `class="box" data-tint="${CALLOUT_TINTS[a.kind]}"`;
      if (a.kind === 'fold' && c.copy)
        return `<details ${attrs}${a.folded ? '' : ' open'}><summary>${title}</summary>${inside()}</details>`;
      return `<aside ${attrs}><header><b>${title}</b>${a.title ? `<small>${CALLOUT_NAMES[a.kind]}</small>` : ''}</header>${inside()}</aside>`;
    }
    default:
      return inside();
  }
}

const blocksHtml = (list: readonly Doc[], c: Context): string =>
  list.map((n) => blockHtml(n, c)).join('');

const tintRules = (i: 0 | 1) =>
  Object.entries(TINT_COLORS)
    .map(([t, v]) => `[data-tint=${t}],[data-marker=${t}]{--k:${v[i]}}`)
    .join('');

const LIGHT = '--bg:#fff;--fg:#20242c;--mute:#5c6472;--line:#c9ced8;--soft:#f3f5f8;--link:#1f5fae';
const DARK =
  '--bg:#15181e;--fg:#e4e7ec;--mute:#9aa3b2;--line:#3b4250;--soft:#1f242d;--link:#8bb8f5';

export const documentCss = (print: boolean): string => `
:root{${LIGHT}}${tintRules(1)}
${print ? '' : `@media(prefers-color-scheme:dark){:root{${DARK}}${tintRules(0)}}`}
[data-tint=none]{--k:var(--mute)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:${print ? '10.5pt/1.75' : '16px/1.85'} "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;overflow-wrap:anywhere}
a{color:var(--link)}
h1,h2,h3,h4,h5{line-height:1.5;margin:1.4em 0 .5em;break-after:avoid}
h1{font-size:1.8em;margin-top:0}h2{font-size:1.4em;padding-bottom:.25em;border-bottom:1px solid var(--line)}h3{font-size:1.2em}h4{font-size:1.08em}h5{font-size:1em}
p,ul,ol,table,blockquote{margin:.6em 0}
ul,ol{padding-left:1.6em}
blockquote{padding-left:1em;border-left:3px solid var(--line);color:var(--mute)}
hr{margin:1.6em 0;border:0;border-top:1px solid var(--line)}
img{max-width:100%;height:auto}
.table{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{padding:.3em .7em;border:1px solid var(--line);text-align:left;vertical-align:top}th{background:var(--soft)}
span[data-tint]{color:var(--k)}span[data-marker]{background:color-mix(in srgb,var(--k) 28%,transparent)}
.box{margin:.9em 0;padding:.5em .9em;border:1px solid color-mix(in srgb,var(--k) 45%,transparent);border-radius:8px;background:color-mix(in srgb,var(--k) 8%,transparent)${print ? ';break-inside:avoid-page' : ''}}
.box>header,.box>summary{display:flex;align-items:center;gap:.6em;color:var(--k);font-weight:700}
.box>summary{display:list-item;cursor:pointer}
.box small{color:var(--mute);font-weight:400}
.box button{margin-left:auto;padding:.2em .9em;border:1px solid var(--k);border-radius:6px;background:none;color:var(--k);font:inherit;font-size:.85em;cursor:pointer}
svg{display:block;width:100%;height:auto;margin:1em auto}
svg .edge{fill:none;stroke:var(--mute);stroke-width:1.6}svg .tip{fill:var(--mute)}
svg .node{fill:color-mix(in srgb,var(--k) 14%,var(--bg));stroke:var(--k);stroke-width:1.4}
svg text{fill:var(--fg);font-size:13px;text-anchor:middle}svg .edge-label{fill:var(--mute);stroke:var(--bg);stroke-width:4px;paint-order:stroke;font-size:12px}
.toc{list-style:none;padding:0}.toc a{text-decoration:none}
`;

const WEB_CSS = `
main{max-width:46rem;margin:0 auto;padding:2.5rem 1.25rem 6rem}
nav.toc-box{margin:1.5em 0 2.5em;padding:.6em 1em;border:1px solid var(--line);border-radius:8px}
:target{scroll-margin-top:1rem}
@media(min-width:75rem){body{padding-left:17rem}nav.toc-box{position:fixed;inset:0 auto 0 0;width:17rem;margin:0;overflow-y:auto;border-width:0 1px 0 0;border-radius:0}}
@media print{nav.toc-box,.box button{display:none}body{padding:0}}
`;

const COPY_JS = `document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;let ok=true;try{await navigator.clipboard.writeText(b.dataset.copy)}catch{const t=document.createElement('textarea');t.value=b.dataset.copy;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}b.textContent=ok?'已複製':'複製不了';setTimeout(()=>{b.textContent='複製'},1500)})`;

const contextOf = (s: Scenario, o: HtmlOptions): Context => ({
  ...o,
  pages: s.work.pages,
  speakers: s.work.speakers,
});

const titleOf = (p: Page) => escapeHtml(p.title || '（沒有標題）');

/** 全部的頁：標題與內文 */
export function pagesHtml(s: Scenario, o: HtmlOptions): string {
  const c = contextOf(s, o);
  return s.work.pages
    .map(
      (p) =>
        `<h2 id="${anchor(p.id)}">${titleOf(p)}</h2>${blocksHtml(kids(s.docs[p.id] ?? {}), c)}`,
    )
    .join('\n');
}

export function headHtml(s: Scenario, o: HtmlOptions): string {
  const { title, system, nodes, edges, pages } = s.work;
  /* 流程圖等於劇透，給玩家的不放 */
  const flow = o.forPlayers ? '' : flowSvg(nodes, edges, pages, (id) => `#${anchor(id)}`);
  return `<h1>${escapeHtml(title)}</h1>${system ? `<p>${escapeHtml(system)}</p>` : ''}${flow}`;
}

/** 一個檔案就能看的網頁 */
export function documentHtml(s: Scenario, o: HtmlOptions): string {
  const toc = s.work.pages
    .map(
      (p) =>
        `<li style="padding-left:${p.depth}em"><a href="#${anchor(p.id)}">${titleOf(p)}</a></li>`,
    )
    .join('');
  const hasCards = s.work.pages.some((p) => digest(s.docs[p.id]).cards.length);
  return `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(s.work.title)}</title><style>${documentCss(false)}${WEB_CSS}</style></head>
<body><main>${headHtml(s, o)}<nav class="toc-box" aria-label="目錄"><ul class="toc">${toc}</ul></nav>
${pagesHtml(s, o)}</main>${o.copy && hasCards ? `<script>${COPY_JS}</script>` : ''}</body></html>
`;
}
