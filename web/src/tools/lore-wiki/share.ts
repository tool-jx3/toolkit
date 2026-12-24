/** 給別人：整份的單一網頁檔、一頁的連結；以及從 CCFOLIA 的角色建立頁面 */
import type { CcfoliaCharacterData } from '@/ccfolia';
import { type InteractiveHtml, mountedHtml } from '@/core/interactive';
import { readShareHash, shareTooLong, shareUrl } from '@/core/share';
import { newAbilities } from './blocks';
import { mountWiki } from './engine';
import { imageUrl } from './images';
import {
  type Doc,
  doc,
  h,
  type Img,
  isBuiltIn,
  newPage,
  type Page,
  p,
  readPage,
  row,
  uid,
  type WikiDoc,
} from './model';
import { published, renderWiki } from './render';
import { pageCss, wikiCss } from './themes';

/* ---------- 單一網頁檔 ---------- */
export async function wikiHtml(d: WikiDoc): Promise<InteractiveHtml> {
  const { config, images } = renderWiki(d, published);
  if (!config.pages.length && !config.charts.length)
    throw new Error('沒有可以公開的頁面。先加一頁，或把「不公開」關掉。');
  return mountedHtml({
    name: '角色與世界觀維基',
    prefix: 'lw',
    title: d.title,
    page: pageCss(d),
    css: (sel) => wikiCss(sel, d),
    mount: mountWiki,
    config: { ...config, images: await Promise.all(images.map((id) => imageUrl(id, true))) },
  });
}

/* ---------- 一頁的連結 ---------- */
export const SHARE_MAX = 8000;
const OPTIONS = { version: 1, key: 'page', maxLength: SHARE_MAX, maxBytes: 400_000 } as const;

const keep = (i: Img): Img => (i && isBuiltIn(i.id) ? i : null);
/** 拿掉帶不走的：自己的圖、作者筆記、關係圖 */
function strip(n: Doc): Doc[] {
  if (n.type === 'panel' && n.attrs?.kind === 'secret') return [];
  if (n.type === 'chartView') return [];
  if (n.type === 'picture' && !isBuiltIn(String(n.attrs?.asset ?? ''))) return [];
  return [n.content ? { ...n, content: n.content.flatMap(strip) } : n];
}
export function sharedPage(page: Page): Omit<Page, 'id' | 'secret' | 'updated'> {
  const { id: _, secret: _s, updated: _u, ...rest } = page;
  return {
    ...rest,
    cover: { ...page.cover, image: keep(page.cover.image) },
    info: {
      ...page.info,
      image: keep(page.info.image),
      /* 空的列不用傳 */
      rows: page.info.rows.filter((r) => r.kind === 'head' || r.value.trim()),
    },
    body: strip(page.body)[0] ?? doc(),
  };
}
export function pageLink(page: Page, href?: string): { url: string; tooLong: boolean } {
  const url = shareUrl(sharedPage(page), OPTIONS, href);
  return { url, tooLong: shareTooLong(url.slice(url.indexOf('#')), SHARE_MAX) };
}
export function readLink(hash: string): 'none' | 'broken' | Page {
  if (!/^#page=/.test(hash)) return 'none';
  const raw = readShareHash(hash, OPTIONS);
  return raw ? { ...readPage(raw), id: uid('p'), updated: Date.now() } : 'broken';
}

/* ---------- CCFOLIA 的角色 ---------- */
const nice = (v: number): number => {
  for (const m of [5, 10, 18, 20, 50, 100, 200, 500, 1000]) if (v <= m) return m;
  return Math.ceil(v / 1000) * 1000;
};
export function pageFromCcfolia(c: CcfoliaCharacterData): Page {
  const page = newPage(c.name || '沒有名字的角色', 'chara', true);
  const rows = [
    ...(c.status ?? []).map((s) => row(s.label, `${s.value}${s.max ? ` / ${s.max}` : ''}`)),
    ...(c.initiative ? [row('行動順序', String(c.initiative))] : []),
  ];
  const params = c.params ?? [];
  const values = params.map((x) => Number(String(x.value).trim()));
  const chart =
    params.length >= 3 &&
    params.length <= 12 &&
    values.every((v) => Number.isFinite(v) && v >= 0 && v <= 9999);
  if (!chart) rows.push(...params.map((x) => row(x.label, String(x.value))));
  page.info.rows = rows;
  page.info.on = rows.length > 0;
  const memo = (c.memo ?? '').replace(/\r\n?/g, '\n').trim();
  page.body = doc(
    h(1, '概要'),
    ...(memo ? memo.split('\n').map((l) => p(l)) : [p('')]),
    ...(chart
      ? [
          h(1, '能力'),
          {
            type: 'abilities',
            attrs: {
              ...newAbilities(),
              style: params.length > 8 ? 'bars' : 'radar',
              max: nice(Math.max(1, ...values)),
              labels: params.map((x) => x.label.slice(0, 20)),
              sets: [{ name: '', color: '#2f6f9f', values }],
            },
          },
        ]
      : []),
  );
  return page;
}
