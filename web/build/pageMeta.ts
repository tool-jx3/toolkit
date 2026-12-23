/**
 * 分享連結時（Discord、LINE、X…）與搜尋結果顯示的說明、預覽圖，以及瀏覽器分頁的圖示。
 * 預覽圖在 `assets/share/<id>.jpg`（首頁是 `home.jpg`），由 `scripts/share-images.mjs` 在建置之後拍每一頁產生。
 */
import { getTool, type ToolEntry } from '../src/registry.ts';
import { SUMMARIES } from '../src/summaries.ts';
import { faviconHref } from './toolIcons.ts';

/** 網站的網址：預覽圖與 og:url 一定要寫完整網址 */
export const SITE_URL = 'https://tool-jx3.github.io/toolkit/';
export const SITE_NAME = 'TRPG Toolkit';
export const SHARE_DIR = 'assets/share';
export const SHARE_SIZE = { width: 1200, height: 630 } as const;
export const HOME_DESCRIPTION =
  '跑團用的網頁小工具合輯：文字演出、轉場動畫、立繪處理、OBS 疊加、CCFOLIA 資料、劇本與紀錄、謎題、道具、宣傳圖、地圖。全部在瀏覽器裡執行，繁體中文介面。';

export interface MetaTag {
  tag: 'meta' | 'link';
  attrs: Record<string, string>;
  injectTo: 'head';
}

const meta = (attrs: Record<string, string>): MetaTag => ({
  tag: 'meta',
  attrs,
  injectTo: 'head',
});

const icons = (id?: string): MetaTag[] => [
  {
    tag: 'link',
    attrs: { rel: 'icon', type: 'image/svg+xml', href: faviconHref(id) },
    injectTo: 'head',
  },
];

function share(title: string, description: string, path: string, image: string): MetaTag[] {
  return [
    meta({ name: 'description', content: description }),
    meta({ property: 'og:type', content: 'website' }),
    meta({ property: 'og:site_name', content: SITE_NAME }),
    meta({ property: 'og:locale', content: 'zh_TW' }),
    meta({ property: 'og:title', content: title }),
    meta({ property: 'og:description', content: description }),
    meta({ property: 'og:url', content: `${SITE_URL}${path}` }),
    meta({ property: 'og:image', content: `${SITE_URL}${SHARE_DIR}/${image}.jpg` }),
    meta({ property: 'og:image:width', content: String(SHARE_SIZE.width) }),
    meta({ property: 'og:image:height', content: String(SHARE_SIZE.height) }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
  ];
}

/** 首頁 */
export const homeMeta = (): MetaTag[] => [
  ...icons(),
  ...share(`${SITE_NAME}｜跑團用的網頁小工具`, HOME_DESCRIPTION, '', 'home'),
];

/** 工具頁；沒有上線的（重寫中、開發用）只有圖示 */
export function toolMeta(tool: ToolEntry | undefined): MetaTag[] {
  if (tool?.status !== 'live') return icons(tool?.id);
  return [
    ...icons(tool.id),
    ...share(tool.name, SUMMARIES[tool.id] ?? '', `tools/${tool.id}/`, tool.id),
  ];
}

/** 這個路徑（Vite 的 HTML 路徑）是哪一頁 */
export function metaFor(page: string): MetaTag[] {
  if (page === '/index.html') return homeMeta();
  const id = /\/tools\/([^/]+)\/index\.html$/.exec(page)?.[1];
  return id ? toolMeta(getTool(id)) : icons();
}
