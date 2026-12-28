/**
 * 本站附帶的字型的名單（只有名稱，不含字型檔的網址；字型檔在 `bundled.ts`，用到才載入）。
 *
 * FontPicker 的「本站字型」分頁列的就是這些。選了之後的值和上傳的字型一樣是 `{ source: 'upload', family }`：
 * `ensureFont`、`uploadedFontFile` 認得這些名稱，所以支援上傳字型的工具不用改就能畫、能存進專案檔、能輸出。
 */
export type SiteFontId =
  | 'bulkhead'
  | 'cubic-11'
  | 'drybrush'
  | 'dots-round-thin'
  | 'dots-round'
  | 'dots-round-bold'
  | 'dots-tall'
  | 'dots-tall-bold'
  | 'dots-wide'
  | 'dots-wide-bold'
  | 'dots-diamond'
  | 'dots-star'
  | 'dots-heart'
  | 'fuxie'
  | 'fusion-pixel-10'
  | 'igyou-1'
  | 'igyou-2'
  | 'igyou-3'
  | 'notauchi'
  | 'notauchi-bold'
  | 'notauchi-mawari'
  | 'notauchi-dot-16'
  | 'notauchi-dot-24';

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
  /**
   * 選單固定用這句當樣張，只下載含這幾個字的小檔（字型檔很大時用；小檔在 `bundled.ts` 的 `previewUrl`）。
   * 名稱與樣張用到的字要和 `web/scripts/site-font/` 裡 igyou.py、fuxie.py、notauchi.py 的 `PREVIEW` 一致。
   */
  sample?: string;
  /** 樣張放大顯示（點排成的字，太小看不出點的形狀） */
  bigSample?: boolean;
  /** 字認不得：介面上的名稱不用這套字型顯示 */
  unreadable?: boolean;
}

const LARGE_SAMPLE = '門後面的人說了什麼？123';

export const SITE_FONTS: Record<SiteFontId, SiteFont> = {
  bulkhead: {
    id: 'bulkhead',
    family: 'TK Bulkhead',
    label: '艙壁體',
    note: '科幻、機甲風的粗厚英文與數字；中文會用備用字型',
    latinOnly: true,
  },
  drybrush: {
    id: 'drybrush',
    family: 'TK Drybrush',
    label: '刷痕體',
    note: '粗筆刷、墨快乾掉的英文與數字；大小寫是兩種寫法，中文會用備用字型',
    latinOnly: true,
  },
  'dots-round-thin': {
    id: 'dots-round-thin',
    family: 'TK Dots Round Thin',
    label: '點陣體（圓點・細）',
    note: '小圓點排成的字，點與點分開；字要大一點才清楚；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-round': {
    id: 'dots-round',
    family: 'TK Dots Round',
    label: '點陣體（圓點）',
    note: '像車站跑馬燈、LED 看板的圓點英數；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-round-bold': {
    id: 'dots-round-bold',
    family: 'TK Dots Round Bold',
    label: '點陣體（圓點・粗）',
    note: '圓點大到黏在一起，邊緣一顆一顆鼓起來的粗字；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-tall': {
    id: 'dots-tall',
    family: 'TK Dots Tall',
    label: '點陣體（直條・細）',
    note: '每個點是直的短線，像細雨；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-tall-bold': {
    id: 'dots-tall-bold',
    family: 'TK Dots Tall Bold',
    label: '點陣體（直條・粗）',
    note: '直的線連成一條，橫的線變成一排柵欄；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-wide': {
    id: 'dots-wide',
    family: 'TK Dots Wide',
    label: '點陣體（橫條・細）',
    note: '每個點是橫的短線，像收訊不好的畫面；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-wide-bold': {
    id: 'dots-wide-bold',
    family: 'TK Dots Wide Bold',
    label: '點陣體（橫條・粗）',
    note: '橫的線連成一條，像舊螢幕的掃描線；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-diamond': {
    id: 'dots-diamond',
    family: 'TK Dots Diamond',
    label: '點陣體（菱形）',
    note: '菱形排成的字，像十字繡、拼磚；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-star': {
    id: 'dots-star',
    family: 'TK Dots Star',
    label: '點陣體（星星）',
    note: '四角星星排成的字；字要大才看得出星星；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'dots-heart': {
    id: 'dots-heart',
    family: 'TK Dots Heart',
    label: '點陣體（愛心）',
    note: '愛心排成的字；字要大才看得出愛心；中文會用備用字型',
    latinOnly: true,
    bigSample: true,
  },
  'cubic-11': {
    id: 'cubic-11',
    family: 'Cubic 11',
    label: '俐方體 11 號',
    note: '像素字型，含繁體中文',
  },
  fuxie: {
    id: 'fuxie',
    family: 'TK Fuxie',
    label: '複寫手寫體（細）',
    note: '像用細筆寫在紙條上的字，含繁體中文；檔案約 4 MB，第一次選要等一下',
    sample: '這封信，是昨天晚上寫的。123',
  },
  'fusion-pixel-10': {
    id: 'fusion-pixel-10',
    family: 'Fusion Pixel 10px TC',
    label: '縫合像素體 10px',
    note: '像素字型，含繁體中文',
  },
  'igyou-1': {
    id: 'igyou-1',
    family: 'TK Igyou 1',
    label: '異形明朝（認不得）',
    note: '看起來像漢字，但沒有一個字認得出來；標點與英數正常',
    sample: LARGE_SAMPLE,
    unreadable: true,
  },
  'igyou-2': {
    id: 'igyou-2',
    family: 'TK Igyou 2',
    label: '異形明朝（差一點）',
    note: '乍看是粗明體，細看有些字多一筆、少一筆；讀得懂',
    sample: LARGE_SAMPLE,
  },
  'igyou-3': {
    id: 'igyou-3',
    family: 'TK Igyou 3',
    label: '異形明朝（細體）',
    note: '筆畫斷開、錯位的細明體；讀得懂',
    sample: LARGE_SAMPLE,
  },
  notauchi: {
    id: 'notauchi',
    family: 'TK Notauchi',
    label: '歪扭手寫體',
    note: '手抖著慢慢描出來的細線；含繁體中文、注音',
    sample: LARGE_SAMPLE,
  },
  'notauchi-bold': {
    id: 'notauchi-bold',
    family: 'TK Notauchi Bold',
    label: '歪扭手寫體（粗）',
    note: '同一套的粗線版，適合標題；含繁體中文、注音',
    sample: LARGE_SAMPLE,
  },
  'notauchi-mawari': {
    id: 'notauchi-mawari',
    family: 'TK Notauchi Mawari',
    label: '歪扭手寫體（更歪）',
    note: '字形歪得更厲害；含繁體中文、注音',
    sample: LARGE_SAMPLE,
  },
  'notauchi-dot-16': {
    id: 'notauchi-dot-16',
    family: 'TK Notauchi Dot 16',
    label: '歪扭點陣體 16px',
    note: '像素字型，字級用 16 的倍數最清楚；含繁體中文、注音',
    sample: LARGE_SAMPLE,
  },
  'notauchi-dot-24': {
    id: 'notauchi-dot-24',
    family: 'TK Notauchi Dot 24',
    label: '歪扭點陣體 24px',
    note: '像素字型，字級用 24 的倍數最清楚；含繁體中文、注音',
    sample: LARGE_SAMPLE,
  },
};

/** 依字型名稱找本站附帶的字型（不分大小寫） */
export function findSiteFont(family: string): SiteFont | undefined {
  const k = family.replace(/["']/g, '').trim().toLowerCase();
  return Object.values(SITE_FONTS).find((f) => f.family.toLowerCase() === k);
}
