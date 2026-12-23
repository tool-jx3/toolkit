/**
 * 所有工具共用的「我的東西」（2026-12-24）：用過的圖、存下來的顏色、最近用的顏色與字型。只存在這個瀏覽器裡。
 *
 * 這個檔很小，每一頁都可以載入：只有「有沒有圖」「要不要收」和顏色、字型的清單（localStorage）。
 * 圖本身在 `./pics`（IndexedDB），用到才載入。鍵名與資料庫都掛在 `_shared` 底下，「存檔與備份」頁把它當成一個工具備份、清掉。
 */
import { useSyncExternalStore } from 'react';

/** 在「存檔與備份」頁當成一個工具的 id */
export const SHARED_ID = '_shared';
const PREFIX = `trpg-toolkit:${SHARED_ID}:`;

/* ---------- 一份存在 localStorage 的小資料，改了會通知（別的分頁改的也會） ---------- */

function createShelf<T>(name: string, read: (raw: unknown) => T) {
  const key = PREFIX + name;
  let text: string | null | undefined;
  let value = read(undefined);
  const listeners = new Set<() => void>();
  const get = (): T => {
    let now: string | null = null;
    try {
      now = localStorage.getItem(key);
    } catch {
      /* 不能讀就當成沒有 */
    }
    if (now !== text) {
      text = now;
      let raw: unknown;
      try {
        raw = now === null ? undefined : JSON.parse(now);
      } catch {
        raw = undefined;
      }
      value = read(raw);
    }
    return value;
  };
  const set = (next: T): void => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      return; /* 放不下就不記 */
    }
    for (const f of listeners) f();
  };
  const subscribe = (f: () => void) => {
    const other = (e: StorageEvent) => {
      if (e.key === key || e.key === null) f();
    };
    listeners.add(f);
    window.addEventListener('storage', other);
    return () => {
      listeners.delete(f);
      window.removeEventListener('storage', other);
    };
  };
  return { get, set, use: (): T => useSyncExternalStore(subscribe, get, get) };
}

const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const unique = <T>(items: readonly T[], id: (v: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((v) => {
    const k = id(v);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/* ---------- 顏色 ---------- */

export const MY_COLORS_MAX = 24;
export const RECENT_COLORS_MAX = 12;
export interface MyColors {
  /** 自己存下來的（先存的在前面） */
  saved: string[];
  /** 最近用過的（新的在前面） */
  recent: string[];
}
const isHex = (v: unknown): v is string =>
  typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(v);
const asColors = (v: unknown, max: number): string[] =>
  unique(list(v).filter(isHex), String).slice(0, max);
const colors = createShelf<MyColors>('colors', (raw) => {
  const r = record(raw);
  return {
    saved: asColors(r.saved, MY_COLORS_MAX),
    recent: asColors(r.recent, RECENT_COLORS_MAX),
  };
});
export const useMyColors = colors.use;
export const setMyColors = (saved: readonly string[]): void =>
  colors.set({ ...colors.get(), saved: asColors(saved, MY_COLORS_MAX) });
/** 加進「我的顏色」：回傳加了幾個（已經有的、放不下的不算） */
export function addMyColors(add: readonly string[]): number {
  const { saved } = colors.get();
  const next = asColors([...saved, ...add.map((c) => c.toLowerCase())], MY_COLORS_MAX);
  setMyColors(next);
  return next.length - saved.length;
}
export function rememberColor(color: string): void {
  const hex = color.toLowerCase();
  if (!isHex(hex)) return;
  const now = colors.get();
  if (now.recent[0] === hex) return;
  colors.set({ ...now, recent: asColors([hex, ...now.recent], RECENT_COLORS_MAX) });
}

/* ---------- 字型 ---------- */

export const RECENT_FONTS_MAX = 8;
/** 同 `@/core/fonts` 的 FontValue，不記字重 */
export interface RecentFont {
  source: 'google' | 'local' | 'upload';
  family: string;
}
const isFont = (v: unknown): v is RecentFont => {
  const r = record(v);
  return (
    (r.source === 'google' || r.source === 'local' || r.source === 'upload') &&
    typeof r.family === 'string' &&
    !!r.family.trim() &&
    r.family.length <= 200
  );
};
const asFonts = (v: unknown): RecentFont[] =>
  unique(
    list(v)
      .filter(isFont)
      .map(({ source, family }) => ({ source, family })),
    (f) => `${f.source}:${f.family}`,
  ).slice(0, RECENT_FONTS_MAX);
const fonts = createShelf<RecentFont[]>('fonts', asFonts);
export const useRecentFonts = fonts.use;
export const rememberFont = (font: RecentFont): void => fonts.set(asFonts([font, ...fonts.get()]));

/* ---------- 圖（清單與內容在 ./pics） ---------- */

export interface PicsState {
  /** 收了幾張 */
  n: number;
  /** 使用者關掉了自動收 */
  off: boolean;
}
const pics = createShelf<PicsState>('pics', (raw) => {
  const r = record(raw);
  return { n: typeof r.n === 'number' && r.n > 0 ? Math.floor(r.n) : 0, off: r.off === true };
});
export const usePicsState = pics.use;
export const picsState = pics.get;
export const setPicsState = (next: Partial<PicsState>): void =>
  pics.set({ ...pics.get(), ...next });

/** 一次放很多張（整包素材、逐格的圖）時不收，免得把想找的擠掉 */
export const PICS_AT_ONCE = 12;
/** 一張最大多少 */
export const PIC_MAX_BYTES = 20 * 1024 * 1024;
const PIC_TYPE = /^image\/(png|apng|jpeg|webp|gif|avif)$/;

export interface PicInput {
  blob: Blob;
  name: string;
}
/** 這張圖會不會被收 */
export const canKeep = (blob: Blob): boolean =>
  PIC_TYPE.test(blob.type) && blob.size > 0 && blob.size <= PIC_MAX_BYTES && !picsState().off;

/**
 * 把圖收進「我的圖」（在背景做，失敗就算了，不影響原本的動作）。
 * @param made 這個工具做出來的成品；false＝使用者放進來的
 */
export function keepPics(items: readonly PicInput[], made: boolean): void {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return;
  const ok = items.filter((x) => canKeep(x.blob));
  if (!ok.length || ok.length > PICS_AT_ONCE) return;
  const run = () => void import('./pics').then((m) => m.addPics(ok, made)).catch(() => {});
  /* 等畫面忙完：算小圖要解碼，不和工具自己的處理搶 */
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 2000 });
  else setTimeout(run, 300);
}
