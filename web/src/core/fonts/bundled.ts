/**
 * 本站附帶的字型（rpg-screenshot 移植時新增）：字型檔放在 `core/fonts/files/<資料夾>/`（同一個資料夾有 `LICENSE.txt` 授權全文與
 * `meta.json` 出處，建置時併入 THIRD_PARTY_NOTICES），不從 CDN 載入。
 *
 * 只在用到時下載：`loadBundledFont(id)` 第一次呼叫才建立 FontFace、下載並加進 `document.fonts`，之後回傳同一個結果。
 * 畫 canvas 前 `await loadBundledFont(id)`，再用 `bundledFontStack(id)` 當 `ctx.font` 的字型（後面接替代字型，字型沒有的字由它補）。
 *
 * 不從 `@/core/fonts` 匯出（字型檔的網址只在 import 這個檔的工具裡）；`@/core/fonts` 的 ensureFont 用到時才動態載入這個檔；用 `import { … } from '@/core/fonts/bundled'`。
 *
 * ```ts
 * await loadBundledFont('cubic-11');
 * ctx.font = `24px ${bundledFontStack('cubic-11')}`; // 24px "Cubic 11", monospace
 * ```
 */
import bulkheadUrl from './files/bulkhead/TKBulkhead.ttf?url';
import cubic11Url from './files/cubic-11/Cubic_11.woff2?url';
import dotsDiamondUrl from './files/dots-diamond/TKDotsDiamond.ttf?url';
import dotsHeartUrl from './files/dots-heart/TKDotsHeart.ttf?url';
import dotsRoundUrl from './files/dots-round/TKDotsRound.ttf?url';
import dotsRoundBoldUrl from './files/dots-round-bold/TKDotsRoundBold.ttf?url';
import dotsRoundThinUrl from './files/dots-round-thin/TKDotsRoundThin.ttf?url';
import dotsStarUrl from './files/dots-star/TKDotsStar.ttf?url';
import dotsTallUrl from './files/dots-tall/TKDotsTall.ttf?url';
import dotsTallBoldUrl from './files/dots-tall-bold/TKDotsTallBold.ttf?url';
import dotsWideUrl from './files/dots-wide/TKDotsWide.ttf?url';
import dotsWideBoldUrl from './files/dots-wide-bold/TKDotsWideBold.ttf?url';
import drybrushUrl from './files/drybrush/TKDrybrush.ttf?url';
import fusion10Url from './files/fusion-pixel-10px/fusion-pixel-10px-proportional-tc.woff2?url';
import fuxiePreviewUrl from './files/fuxie/preview.woff2?url';
import fuxieUrl from './files/fuxie/TKFuxie.woff2?url';

import igyou1PreviewUrl from './files/igyou-1/preview.woff2?url';
import igyou1Url from './files/igyou-1/TKIgyou1.woff2?url';
import igyou2PreviewUrl from './files/igyou-2/preview.woff2?url';
import igyou2Url from './files/igyou-2/TKIgyou2.woff2?url';
import igyou3PreviewUrl from './files/igyou-3/preview.woff2?url';
import igyou3Url from './files/igyou-3/TKIgyou3.woff2?url';
import notauchiPreviewUrl from './files/notauchi/preview.woff2?url';
import notauchiUrl from './files/notauchi/TKNotauchi.woff2?url';
import notauchiBoldPreviewUrl from './files/notauchi-bold/preview.woff2?url';
import notauchiBoldUrl from './files/notauchi-bold/TKNotauchiBold.woff2?url';
import notauchiDot16PreviewUrl from './files/notauchi-dot-16/preview.woff2?url';
import notauchiDot16Url from './files/notauchi-dot-16/TKNotauchiDot16.woff2?url';
import notauchiDot24PreviewUrl from './files/notauchi-dot-24/preview.woff2?url';
import notauchiDot24Url from './files/notauchi-dot-24/TKNotauchiDot24.woff2?url';
import notauchiMawariPreviewUrl from './files/notauchi-mawari/preview.woff2?url';
import notauchiMawariUrl from './files/notauchi-mawari/TKNotauchiMawari.woff2?url';

import { SITE_FONTS, type SiteFontId } from './site';

export type BundledFontId = SiteFontId;

export interface BundledFont {
  id: BundledFontId;
  /** 註冊到 document.fonts 的字型名稱 */
  family: string;
  /** 介面上的名稱 */
  label: string;
  /** 字型檔的網址（建置後的資產） */
  url: string;
  /** 只含選單樣張那幾個字的小檔（`SiteFont.sample`） */
  previewUrl?: string;
  /** 字型檔的大小（位元組） */
  bytes: number;
  /** 像素字型的格子大小（px）：字級是它的整數倍時最清楚；不是像素字型時沒有 */
  gridPx?: number;
  /** 只有一種粗細的粗字型：要粗體時不要再讓瀏覽器加粗（會糊掉） */
  heavy?: boolean;
  /** 授權（SPDX） */
  license: string;
  /** 出處 */
  source: string;
}

/** 月面商店「異形明朝」；補字與改名見 `web/scripts/site-font/igyou.py` */
const IGYOU_SOURCE = 'https://booth.pm/ja/items/4647085';

/** hakoniwa「のたうち」；補字與改名見 `web/scripts/site-font/notauchi.py` */
const NOTAUCHI_SOURCE = 'https://meola.booth.pm/items/9490608';

export const BUNDLED_FONTS: Record<BundledFontId, BundledFont> = {
  bulkhead: {
    id: 'bulkhead',
    family: SITE_FONTS.bulkhead.family,
    label: SITE_FONTS.bulkhead.label,
    url: bulkheadUrl,
    bytes: 13_548,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  drybrush: {
    id: 'drybrush',
    family: SITE_FONTS.drybrush.family,
    label: SITE_FONTS.drybrush.label,
    url: drybrushUrl,
    bytes: 93_832,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-round-thin': {
    id: 'dots-round-thin',
    family: SITE_FONTS['dots-round-thin'].family,
    label: SITE_FONTS['dots-round-thin'].label,
    url: dotsRoundThinUrl,
    bytes: 62_356,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-round': {
    id: 'dots-round',
    family: SITE_FONTS['dots-round'].family,
    label: SITE_FONTS['dots-round'].label,
    url: dotsRoundUrl,
    bytes: 62_316,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-round-bold': {
    id: 'dots-round-bold',
    family: SITE_FONTS['dots-round-bold'].family,
    label: SITE_FONTS['dots-round-bold'].label,
    url: dotsRoundBoldUrl,
    bytes: 94_940,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-tall': {
    id: 'dots-tall',
    family: SITE_FONTS['dots-tall'].family,
    label: SITE_FONTS['dots-tall'].label,
    url: dotsTallUrl,
    bytes: 67_772,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-tall-bold': {
    id: 'dots-tall-bold',
    family: SITE_FONTS['dots-tall-bold'].family,
    label: SITE_FONTS['dots-tall-bold'].label,
    url: dotsTallBoldUrl,
    bytes: 78_016,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-wide': {
    id: 'dots-wide',
    family: SITE_FONTS['dots-wide'].family,
    label: SITE_FONTS['dots-wide'].label,
    url: dotsWideUrl,
    bytes: 67_772,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-wide-bold': {
    id: 'dots-wide-bold',
    family: SITE_FONTS['dots-wide-bold'].family,
    label: SITE_FONTS['dots-wide-bold'].label,
    url: dotsWideBoldUrl,
    bytes: 88_504,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-diamond': {
    id: 'dots-diamond',
    family: SITE_FONTS['dots-diamond'].family,
    label: SITE_FONTS['dots-diamond'].label,
    url: dotsDiamondUrl,
    bytes: 23_416,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-star': {
    id: 'dots-star',
    family: SITE_FONTS['dots-star'].family,
    label: SITE_FONTS['dots-star'].label,
    url: dotsStarUrl,
    bytes: 39_820,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'dots-heart': {
    id: 'dots-heart',
    family: SITE_FONTS['dots-heart'].family,
    label: SITE_FONTS['dots-heart'].label,
    url: dotsHeartUrl,
    bytes: 45_308,
    heavy: true,
    license: 'MIT',
    source: 'https://github.com/tool-jx3/toolkit',
  },
  'cubic-11': {
    id: 'cubic-11',
    family: SITE_FONTS['cubic-11'].family,
    label: SITE_FONTS['cubic-11'].label,
    url: cubic11Url,
    bytes: 400_228,
    gridPx: 12,
    license: 'OFL-1.1',
    source: 'https://github.com/ACh-K/Cubic-11',
  },
  fuxie: {
    id: 'fuxie',
    family: SITE_FONTS.fuxie.family,
    label: SITE_FONTS.fuxie.label,
    url: fuxieUrl,
    previewUrl: fuxiePreviewUrl,
    bytes: 4_000_728,
    license: 'OFL-1.1',
    source: 'https://github.com/Chenyu-otf/chenyuluoyan_thin',
  },
  'fusion-pixel-10': {
    id: 'fusion-pixel-10',
    family: SITE_FONTS['fusion-pixel-10'].family,
    label: SITE_FONTS['fusion-pixel-10'].label,
    url: fusion10Url,
    bytes: 409_368,
    gridPx: 10,
    license: 'OFL-1.1',
    source: 'https://github.com/TakWolf/fusion-pixel-font',
  },
  'igyou-1': {
    id: 'igyou-1',
    family: SITE_FONTS['igyou-1'].family,
    label: SITE_FONTS['igyou-1'].label,
    url: igyou1Url,
    previewUrl: igyou1PreviewUrl,
    bytes: 1_409_076,
    heavy: true,
    license: 'OFL-1.1',
    source: IGYOU_SOURCE,
  },
  'igyou-2': {
    id: 'igyou-2',
    family: SITE_FONTS['igyou-2'].family,
    label: SITE_FONTS['igyou-2'].label,
    url: igyou2Url,
    previewUrl: igyou2PreviewUrl,
    bytes: 1_879_312,
    heavy: true,
    license: 'OFL-1.1',
    source: IGYOU_SOURCE,
  },
  'igyou-3': {
    id: 'igyou-3',
    family: SITE_FONTS['igyou-3'].family,
    label: SITE_FONTS['igyou-3'].label,
    url: igyou3Url,
    previewUrl: igyou3PreviewUrl,
    bytes: 1_817_424,
    license: 'OFL-1.1',
    source: IGYOU_SOURCE,
  },
  notauchi: {
    id: 'notauchi',
    family: SITE_FONTS.notauchi.family,
    label: SITE_FONTS.notauchi.label,
    url: notauchiUrl,
    previewUrl: notauchiPreviewUrl,
    bytes: 1_886_296,
    license: 'OFL-1.1',
    source: NOTAUCHI_SOURCE,
  },
  'notauchi-bold': {
    id: 'notauchi-bold',
    family: SITE_FONTS['notauchi-bold'].family,
    label: SITE_FONTS['notauchi-bold'].label,
    url: notauchiBoldUrl,
    previewUrl: notauchiBoldPreviewUrl,
    bytes: 1_881_060,
    heavy: true,
    license: 'OFL-1.1',
    source: NOTAUCHI_SOURCE,
  },
  'notauchi-mawari': {
    id: 'notauchi-mawari',
    family: SITE_FONTS['notauchi-mawari'].family,
    label: SITE_FONTS['notauchi-mawari'].label,
    url: notauchiMawariUrl,
    previewUrl: notauchiMawariPreviewUrl,
    bytes: 1_909_236,
    license: 'OFL-1.1',
    source: NOTAUCHI_SOURCE,
  },
  'notauchi-dot-16': {
    id: 'notauchi-dot-16',
    family: SITE_FONTS['notauchi-dot-16'].family,
    label: SITE_FONTS['notauchi-dot-16'].label,
    url: notauchiDot16Url,
    previewUrl: notauchiDot16PreviewUrl,
    bytes: 723_424,
    gridPx: 16,
    license: 'OFL-1.1',
    source: NOTAUCHI_SOURCE,
  },
  'notauchi-dot-24': {
    id: 'notauchi-dot-24',
    family: SITE_FONTS['notauchi-dot-24'].family,
    label: SITE_FONTS['notauchi-dot-24'].label,
    url: notauchiDot24Url,
    previewUrl: notauchiDot24PreviewUrl,
    bytes: 1_005_592,
    gridPx: 24,
    license: 'OFL-1.1',
    source: NOTAUCHI_SOURCE,
  },
};

export const BUNDLED_FONT_IDS = Object.keys(BUNDLED_FONTS) as BundledFontId[];

/** 字型堆疊：本站字型＋替代字型（預設瀏覽器的等寬字型） */
export function bundledFontStack(id: BundledFontId, fallback = 'monospace'): string {
  return `"${BUNDLED_FONTS[id].family}", ${fallback}`;
}

const loads = new Map<BundledFontId, Promise<boolean>>();
const loaded = new Set<BundledFontId>();

/** 已經載好了沒有（同步；畫之前不必再等） */
export function isBundledFontLoaded(id: BundledFontId): boolean {
  return loaded.has(id);
}

/**
 * 下載並註冊字型（只做一次）；成功 true，失敗（離線、瀏覽器不支援 FontFace）false——之後再呼叫會重試。
 */
export function loadBundledFont(id: BundledFontId): Promise<boolean> {
  const cur = loads.get(id);
  if (cur) return cur;
  const font = BUNDLED_FONTS[id];
  const p = (async () => {
    if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts)
      return false;
    const face = new FontFace(font.family, `url("${font.url}")`, {
      display: 'swap',
      ...(font.heavy ? { weight: '100 900' } : {}),
    });
    /* 先加進頁面再下載：載好時瀏覽器才會發出 loadingdone，靠它重畫的工具才知道 */
    document.fonts.add(face);
    try {
      await face.load();
      loaded.add(id);
      return true;
    } catch {
      document.fonts.delete(face);
      loads.delete(id);
      return false;
    }
  })();
  loads.set(id, p);
  return p;
}

const previews = new Map<BundledFontId, Promise<string>>();

/**
 * 選單樣張用的字型：有小檔時只下載小檔，用另一個名稱註冊（不干擾正式的字型）；沒有小檔時載入整套。
 * 回傳 CSS 的 family 名稱；下載不到時用備用字型顯示。
 */
export function loadBundledPreview(id: BundledFontId): Promise<string> {
  const { family, previewUrl } = BUNDLED_FONTS[id];
  if (!previewUrl || loaded.has(id)) return loadBundledFont(id).then(() => family);
  let p = previews.get(id);
  if (!p) {
    const alias = `TK Preview ${family}`;
    p = (async () => {
      try {
        const face = new FontFace(alias, `url("${previewUrl}")`, { weight: '100 900' });
        await face.load();
        document.fonts.add(face);
      } catch {
        previews.delete(id);
      }
      return alias;
    })();
    previews.set(id, p);
  }
  return p;
}

/** 字型檔的內容（輸出成 HTML、PDF、專案檔時用）；下載不到時丟錯 */
export async function bundledFontData(id: BundledFontId): Promise<ArrayBuffer> {
  const res = await fetch(BUNDLED_FONTS[id].url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.arrayBuffer();
}
