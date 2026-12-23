/**
 * 本站附帶的字型的名單（只有名稱，不含字型檔的網址；字型檔在 `bundled.ts`，用到才載入）。
 *
 * FontPicker 的「本站字型」分頁列的就是這些。選了之後的值和上傳的字型一樣是 `{ source: 'upload', family }`：
 * `ensureFont`、`uploadedFontFile` 認得這些名稱，所以支援上傳字型的工具不用改就能畫、能存進專案檔、能輸出。
 */
export type SiteFontId = 'bulkhead' | 'cubic-11' | 'fusion-pixel-10';

export interface SiteFont {
  id: SiteFontId;
  /** 註冊到 document.fonts 的字型名稱 */
  family: string;
  /** 介面上的名稱 */
  label: string;
  /** 一句話說明（選單裡用） */
  note: string;
  /** 只有英文、數字與符號（中文要接備用字型） */
  latinOnly?: boolean;
}

export const SITE_FONTS: Record<SiteFontId, SiteFont> = {
  bulkhead: {
    id: 'bulkhead',
    family: 'TK Bulkhead',
    label: '艙壁體',
    note: '科幻、機甲風的粗厚英文與數字；中文會用備用字型',
    latinOnly: true,
  },
  'cubic-11': {
    id: 'cubic-11',
    family: 'Cubic 11',
    label: '俐方體 11 號',
    note: '像素字型，含繁體中文',
  },
  'fusion-pixel-10': {
    id: 'fusion-pixel-10',
    family: 'Fusion Pixel 10px TC',
    label: '縫合像素體 10px',
    note: '像素字型，含繁體中文',
  },
};

/** 依字型名稱找本站附帶的字型（不分大小寫） */
export function findSiteFont(family: string): SiteFont | undefined {
  const k = family.replace(/["']/g, '').trim().toLowerCase();
  return Object.values(SITE_FONTS).find((f) => f.family.toLowerCase() === k);
}
