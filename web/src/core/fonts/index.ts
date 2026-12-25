/**
 * core/fonts：字型目錄、按需載入（Google Fonts）、電腦字型、上傳字型（存 IndexedDB）。
 *
 * 畫到 canvas 之前一定要先 `await ensureFont(family, weight, text)`，否則第一次會用到備用字型。
 */
import { safeFileName } from '../files';
import { idbDel, idbGet, idbKeys, idbSet, idbStore } from '../storage/idb';
import { DEFAULT_FONT_FAMILY, findGoogleFont, googleFontCssUrl, nearestWeight } from './catalog';
import { facesArrived, retryFaces, swappedFace, wantChars } from './faces';
import { extractTtcFace, readFontNames, ttcFaceOffsets } from './sfnt';
import { findSiteFont, type SiteFont } from './site';

export * from './catalog';
export {
  defineFontChoices,
  type FontChoice,
  type FontChoiceInput,
  pickFontChoice,
} from './choices';
export { missingGlyphs } from './coverage';
export {
  extractTtcFace,
  type FontNames,
  fsTypeRestriction,
  readFontNames,
  readFontNamesAt,
  readFsType,
  ttcFaceOffsets,
} from './sfnt';

export { findSiteFont, SITE_FONTS, type SiteFont, type SiteFontId } from './site';

export type FontSource = 'google' | 'local' | 'upload';

/** FontPicker 的值 */
export interface FontValue {
  source: FontSource;
  family: string;
  weight: number;
}

export const DEFAULT_FONT: FontValue = {
  source: 'google',
  family: DEFAULT_FONT_FAMILY,
  weight: 400,
};

/** 介面與畫布的備用字型堆疊（台灣常見的系統字型） */
export const FALLBACK_STACK =
  "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans CJK TC', system-ui, sans-serif";

/** CSS font-family 值：指定字型＋備用堆疊 */
export function fontFamilyCss(family: string): string {
  const name = family.replace(/["\\]/g, '');
  return `"${name}", ${FALLBACK_STACK}`;
}

/** canvas 的 ctx.font：fontCss({ family, weight }, 32) → '700 32px "Noto Sans TC", …' */
export function fontCss(
  value: Pick<FontValue, 'family' | 'weight'>,
  sizePx: number,
  style: 'normal' | 'italic' = 'normal',
): string {
  return `${style === 'italic' ? 'italic ' : ''}${value.weight} ${sizePx}px ${fontFamilyCss(value.family)}`;
}

/* ---------- Google Fonts ---------- */

const loadedSheets = new Map<string, Promise<void>>();
/** 要換掉的舊樣式表（字型檔沒有下載成功）：新的載好才拿掉，已經顯示的字不會閃 */
const staleSheets = new Map<string, HTMLLinkElement>();
/** 載入失敗後隔多久才再試（離線、被擋時不要每打一個字就要一次） */
const RETRY_MS = 5000;
/** 本站字型一個檔 0.4～4 MB，網路慢時要等很久；是使用者自己選的，所以至少等這麼久（下載失敗會馬上知道） */
const SITE_FONT_MS = 60_000;
/** 失敗、等著再試的樣式表：讓它可以重新載入 */
const failedSheets = new Map<string, () => void>();

function sheetFailed(href: string, forget: () => void): void {
  if (failedSheets.has(href)) return;
  const again = () => {
    clearTimeout(timer);
    failedSheets.delete(href);
    forget();
  };
  const timer = setTimeout(again, RETRY_MS);
  failedSheets.set(href, again);
}

function injectStylesheet(href: string): Promise<void> {
  let p = loadedSheets.get(href);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.toolkitFont = '';
      link.onload = () => {
        staleSheets.get(href)?.remove();
        staleSheets.delete(href);
        resolve();
      };
      /* 網路失敗也不要讓工具卡住：改用備用字型，過一會再要時重新載入 */
      link.onerror = () => {
        sheetFailed(href, () => {
          link.remove();
          loadedSheets.delete(href);
        });
        resolve();
      };
      document.head.appendChild(link);
    });
    loadedSheets.set(href, p);
  }
  return p;
}

/** 樣式表載好了，字型檔卻下載失敗：瀏覽器不會再試，要換一份新的樣式表 */
function fontFileFailed(href: string): void {
  sheetFailed(href, () => {
    const old = [...document.querySelectorAll<HTMLLinkElement>('link[data-toolkit-font]')].find(
      (l) => l.getAttribute('href') === href,
    );
    if (old) staleSheets.set(href, old);
    loadedSheets.delete(href);
  });
}

/** 沒載成的字型（字型＋字重＋樣式 → 要過的字）：恢復連線時自己再載一次 */
const missed = new Map<string, () => Promise<unknown>>();
const MISSED_MAX = 200;
let waitingOnline = false;

function retryWhenOnline(key: string, load: () => Promise<unknown>): void {
  if (missed.size < MISSED_MAX) missed.set(key, load);
  if (waitingOnline || typeof window === 'undefined') return;
  waitingOnline = true;
  window.addEventListener(
    'online',
    () => {
      waitingOnline = false;
      for (const again of [...failedSheets.values()]) again();
      const list = [...missed.values()];
      missed.clear();
      retryFaces();
      /* 載好時瀏覽器發出 loadingdone，畫布跟著重畫 */
      void Promise.all(list.map((f) => f()));
    },
    { once: true },
  );
}

/** 頁面上（樣式表的 @font-face 或註冊的 FontFace）有沒有這個字型家族 */
function hasFontFace(family: string): boolean {
  const want = family.replace(/["']/g, '').trim().toLowerCase();
  let found = false;
  document.fonts.forEach((f) => {
    if (!found && f.family.replace(/["']/g, '').trim().toLowerCase() === want) found = true;
  });
  return found;
}

export interface EnsureFontOptions {
  /** 最多等幾毫秒（預設 8000；本站字型至少等 60 秒）；逾時就先用備用字型，之後載好了 `facesVersion` 會加 1 */
  timeoutMs?: number;
  style?: 'normal' | 'italic';
}

/**
 * 確保字型可用（按需載入）。
 * - Google Fonts：插入 css2 樣式表（同一字型只插一次），再用 document.fonts.load 載入實際用到的字。
 *   中日韓字型被切成很多小檔（unicode-range），傳入 text 只會下載這些字需要的部分。
 * - 電腦字型、上傳字型：等 document.fonts.load。
 * - 本站附帶的字型（site.ts）：用到才下載字型檔。
 * 回傳字型是否確實可用（false 表示會用備用字型）：逾時、Google Fonts 的樣式表或字型檔載入失敗（離線、被擋）時為 false。
 */
export async function ensureFont(
  family: string,
  weight = 400,
  text?: string,
  options: EnsureFontOptions = {},
): Promise<boolean> {
  /* 使用者把這個字型換成別的（「圖上的字型」）：換上的也要載好 */
  const other = wantChars(family, weight, text);
  const own = await loadFont(family, weight, text, options);
  await other;
  return own;
}

/** 只載這一個字型，不管有沒有被換掉（換上的字型自己用這個載，不會繞圈） */
export async function loadFont(
  family: string,
  weight = 400,
  text?: string,
  { timeoutMs = 8000, style = 'normal' }: EnsureFontOptions = {},
): Promise<boolean> {
  if (typeof document === 'undefined' || !document.fonts) return false;
  const entry = findGoogleFont(family);
  const site = entry ? undefined : findSiteFont(family);
  const work = (async () => {
    if (entry) await injectStylesheet(googleFontCssUrl(entry.family));
    else if (site) {
      if (!(await (await import('./bundled')).loadBundledFont(site.id))) return false;
    } else if (!restoredOnce) await registerUploadedFonts().catch(() => []);
    const spec = `${style === 'italic' ? 'italic ' : ''}${weight} 16px "${(entry?.family ?? family).replace(/"/g, '')}"`;
    const sample = text || '永Aa';
    const faces = await document.fonts.load(spec, sample).catch((e: unknown) => {
      if (entry) fontFileFailed(googleFontCssUrl(entry.family));
      throw e;
    });
    if (faces.some((f) => f.status !== 'error')) return true;
    if (entry && faces.length) fontFileFailed(googleFontCssUrl(entry.family));
    /*
     * Google Fonts：樣式表沒有載入（離線、被擋）時頁面上沒有這個字型的任何 @font-face，
     * 而 document.fonts.check 對不存在的字型也回傳 true，所以另外確認；字型檔下載失敗（status 'error'）也算沒有載入。
     * 有這個字型、只是 text 的字都不在它的範圍內（例如英文字型配中文）時照舊（check）。
     */
    if (entry && (faces.length > 0 || !hasFontFace(entry.family))) return false;
    return document.fonts.check(spec, sample);
  })();
  let late = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<boolean>((r) => {
    timer = setTimeout(
      () => {
        late = true;
        r(false);
      },
      site ? Math.max(timeoutMs, SITE_FONT_MS) : timeoutMs,
    );
  });
  /* 逾時之後才載好：已經用備用字型畫好的圖要重畫 */
  work.then(
    (done) => {
      if (late && done) facesArrived();
    },
    () => {},
  );
  let ok = false;
  try {
    ok = await Promise.race([work, timeout]);
  } catch {
    /* 用備用字型 */
  }
  clearTimeout(timer);
  if (!ok && (entry || site))
    retryWhenOnline(`${family}\n${weight}\n${style}\n${text ?? ''}`, () =>
      loadFont(family, weight, text, { timeoutMs, style }),
    );
  return ok;
}

/** 一次確保多組字型（例如一個版面用到的所有文字） */
export function ensureFonts(
  list: readonly { family: string; weight?: number; text?: string }[],
): Promise<boolean[]> {
  return Promise.all(list.map((f) => ensureFont(f.family, f.weight ?? 400, f.text)));
}

const previewLoaded = new Map<string, Promise<string>>();

/** 字型清單的預覽用 family 名稱 */
export const previewFamily = (family: string): string => `TK Preview ${family}`;

/**
 * 載入「只含少數字」的預覽字型（Google Fonts 的 text= 子集，很小）。
 * 以另一個名稱註冊，不會干擾正式載入的完整字型。回傳可直接用在 CSS 的 family 名稱。
 */
export function loadPreviewFont(family: string, text: string): Promise<string> {
  const key = `${family}\n${text}`;
  let p = previewLoaded.get(key);
  if (!p) {
    p = (async () => {
      const alias = previewFamily(family);
      try {
        const entry = findGoogleFont(family);
        const weight = entry ? nearestWeight(entry.weights, 400) : 400;
        const css = await (await fetch(googleFontCssUrl(family, [weight], text))).text();
        const renamed = css.replace(/font-family:\s*'[^']*'/g, `font-family: '${alias}'`);
        const style = document.createElement('style');
        style.dataset.toolkitPreviewFont = family;
        style.textContent = renamed;
        document.head.appendChild(style);
        await document.fonts.load(`16px "${alias}"`, text);
      } catch {
        /* 預覽失敗就用備用字型顯示，下次再要時重新載入 */
        previewLoaded.delete(key);
      }
      return alias;
    })();
    previewLoaded.set(key, p);
  }
  return p;
}

/* ---------- 子集字型檔（PDF 補字等） ---------- */

/** css2 樣式表裡的字型檔網址（依出現順序、不重複） */
export function fontUrlsFromCss(css: string): string[] {
  const out: string[] = [];
  for (const m of String(css ?? '').matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g))
    if (!out.includes(m[2])) out.push(m[2]);
  return out;
}

export interface FontSubsetOptions {
  signal?: AbortSignal;
  /** 每批最多幾個字（網址不要太長；預設 200） */
  maxChars?: number;
}

/**
 * 下載 Google Fonts 只含指定字的子集字型檔（css2 的 `text=`；劇本排版台修正時新增）。
 * 目錄裡的字型取它有的最接近字重；目錄外的字型（例如 Noto Sans Symbols 2）用預設字重（400）。
 * 字很多時分批，回傳每批的字型檔（瀏覽器拿到的通常是 WOFF2；字型沒有的字不在檔案裡）。
 * 網路錯誤、HTTP 錯誤、樣式表裡沒有字型網址時丟 Error（原因由呼叫端說明）；signal 中止時丟 AbortError。
 */
export async function fetchGoogleFontSubset(
  family: string,
  weight: number,
  text: string,
  { signal, maxChars = 200 }: FontSubsetOptions = {},
): Promise<Uint8Array[]> {
  const entry = findGoogleFont(family);
  const ws = entry ? [nearestWeight(entry.weights, weight)] : undefined;
  const chars = [...new Set(text)];
  const out: Uint8Array[] = [];
  for (let i = 0; i < chars.length; i += Math.max(1, maxChars)) {
    const part = chars.slice(i, i + Math.max(1, maxChars)).join('');
    const res = await fetch(googleFontCssUrl(entry?.family ?? family, ws, part), { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const urls = fontUrlsFromCss(await res.text());
    if (!urls.length) throw new Error('樣式表裡沒有字型檔。');
    for (const url of urls) {
      const f = await fetch(url, { signal });
      if (!f.ok) throw new Error(`HTTP ${f.status}`);
      out.push(new Uint8Array(await f.arrayBuffer()));
    }
  }
  return out;
}

const fontBase64 = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

const unicodeRange = (chars: readonly string[]) =>
  chars.map((c) => `U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()}`).join(',');

export interface FontSubsetCssOptions {
  /** 整體最多等幾毫秒（預設 12000）；逾時回傳 null */
  timeoutMs?: number;
  /** 每批幾個字（預設 200） */
  batch?: number;
  /**
   * 子集也放半形空白（預設 false：照舊不放）。瀏覽器用「第一個含空白的字型」的度量決定行高與基線，
   * 所以沒有空白時排版會和直接載入 Google Fonts 差幾 px；要和畫面一致的輸出給 true（直播畫面包 2026-12-22）。
   */
  space?: boolean;
}

/**
 * 嵌進獨立文件（SVG 等）的字型：每種粗細下載只含用到的字的子集（Google Fonts，`fetchGoogleFontSubset`），
 * 寫成 `@font-face`（每批字一條，`font-family` 是 family、附 unicode-range、WOFF2 以 data URL 內嵌）。
 * 沒有字時回傳空字串；下載不到、逾時時回傳 null（文件改用看的人電腦上的字型，由呼叫端說明）。
 * 使用者把這個字型換掉時（「圖上的字型」）內嵌換上的那一個；不是 Google Fonts 的回傳 null。
 * 劇本時間表引入時新增（家系圖的 SVG 匯出原本自己寫的那一段的共用版；家系圖 2026-12-10 改用）。
 */
export async function googleFontSubsetCss(
  family: string,
  charsByWeight: ReadonlyMap<number, Iterable<string>>,
  { timeoutMs = 12000, batch = 200, space = false }: FontSubsetCssOptions = {},
): Promise<string | null> {
  const other = swappedFace(family);
  if (other) {
    if (!findGoogleFont(other.family)) return null;
    const merged = new Map<number, Set<string>>();
    for (const [weight, set] of charsByWeight) {
      const w = other.weight(weight);
      merged.set(w, new Set([...(merged.get(w) ?? []), ...set]));
    }
    charsByWeight = merged;
    family = other.family;
  }
  const name = family.replace(/["\\]/g, '');
  const work = (async () => {
    const rules: string[] = [];
    for (const [weight, set] of charsByWeight) {
      const list = [...new Set(set)].filter((c) => c.trim());
      if (space && list.length) list.unshift(' ');
      for (let i = 0; i < list.length; i += Math.max(1, batch)) {
        const part = list.slice(i, i + Math.max(1, batch));
        const files = await fetchGoogleFontSubset(family, weight, part.join(''), {
          maxChars: batch,
        });
        for (const f of files)
          rules.push(
            `@font-face{font-family:"${name}";font-weight:${weight};src:url(data:font/woff2;base64,${fontBase64(f)}) format("woff2");unicode-range:${unicodeRange(part)};}`,
          );
      }
    }
    return rules.join('\n');
  })();
  /* 逾時之後才失敗的不要變成未處理的錯誤 */
  work.catch(() => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((r) => {
    timer = setTimeout(() => r(null), timeoutMs);
  });
  try {
    return await Promise.race([work, timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- 電腦字型 ---------- */

interface LocalFontData {
  family: string;
  fullName: string;
  style: string;
  postscriptName: string;
}

/** 瀏覽器支援列出電腦字型（Chromium 的 Local Font Access API） */
export function canQueryLocalFonts(): boolean {
  return typeof window !== 'undefined' && 'queryLocalFonts' in window;
}

/** 列出電腦上的字型家族（會跳出權限詢問；必須在使用者點擊時呼叫） */
export async function queryLocalFamilies(): Promise<string[]> {
  if (!canQueryLocalFonts()) throw new Error('這個瀏覽器不支援列出電腦字型，請手動輸入字型名稱。');
  const list =
    (await (
      window as unknown as { queryLocalFonts: () => Promise<LocalFontData[]> }
    ).queryLocalFonts()) ?? [];
  return [...new Set(list.map((f) => f.family))].sort((a, b) => a.localeCompare(b, 'zh-Hant-TW'));
}

/** 電腦上的一個字型家族（同一家族只列一次） */
export interface LocalFontFamily {
  family: string;
  /** 這個家族各樣式的完整名稱（搜尋用） */
  fullNames: string[];
}

/**
 * 讀不到電腦字型清單的原因：
 * unsupported：瀏覽器不支援（Firefox、Safari、手機）；insecure：頁面無法讀取（例如以本機檔案開啟）；
 * denied：使用者拒絕權限；empty：回傳空清單（通常也是權限被擋）；failed：其他錯誤。
 */
export type LocalFontErrorKind = 'unsupported' | 'insecure' | 'denied' | 'empty' | 'failed';

export class LocalFontError extends Error {
  readonly kind: LocalFontErrorKind;
  constructor(kind: LocalFontErrorKind, message?: string) {
    super(message ?? kind);
    this.name = 'LocalFontError';
    this.kind = kind;
  }
}

let localFontCache: LocalFontFamily[] | null = null;

/** 已經讀過的電腦字型清單（沒讀過時 null）；讀過一次就留著，下次不再要求權限 */
export function cachedLocalFonts(): LocalFontFamily[] | null {
  return localFontCache;
}

/** 測試用：清掉快取 */
export function clearLocalFontCache(): void {
  localFontCache = null;
}

/**
 * 讀取電腦上的字型（依家族名稱排序、同一家族只列一次）。第一次呼叫時瀏覽器會詢問權限，
 * 必須在使用者點擊時呼叫。失敗時丟 LocalFontError（kind 說明原因）；成功的結果會留在快取。
 */
export async function queryLocalFontFamilies({
  force = false,
}: {
  force?: boolean;
} = {}): Promise<LocalFontFamily[]> {
  if (localFontCache && !force) return localFontCache;
  if (typeof window !== 'undefined' && window.location?.protocol === 'file:')
    throw new LocalFontError('insecure');
  if (!canQueryLocalFonts()) throw new LocalFontError('unsupported');
  let list: LocalFontData[];
  try {
    list =
      (await (
        window as unknown as { queryLocalFonts: () => Promise<LocalFontData[]> }
      ).queryLocalFonts()) ?? [];
  } catch (e) {
    const name = (e as { name?: string } | null)?.name;
    if (name === 'SecurityError' || name === 'NotAllowedError') throw new LocalFontError('denied');
    throw new LocalFontError('failed', e instanceof Error ? e.message : String(e));
  }
  if (!list.length) throw new LocalFontError('empty');
  const map = new Map<string, Set<string>>();
  for (const f of list) {
    if (!f.family) continue;
    let set = map.get(f.family);
    if (!set) {
      set = new Set();
      map.set(f.family, set);
    }
    if (f.fullName) set.add(f.fullName);
  }
  localFontCache = [...map.entries()]
    .map(([family, names]) => ({ family, fullNames: [...names] }))
    .sort((a, b) => a.family.localeCompare(b.family, 'zh-Hant-TW'));
  return localFontCache;
}

/**
 * 讀出電腦上某個字型家族的檔案（優先 Regular／Medium；會跳出權限詢問，必須在使用者點擊時呼叫）。
 * 失敗時丟 LocalFontError：找不到這個家族是 `empty`、檔案讀不出來是 `failed`。回傳的可能是字型集合（TTC）。
 */
export async function localFontFile(family: string): Promise<Uint8Array> {
  if (!canQueryLocalFonts()) throw new LocalFontError('unsupported');
  let list: (LocalFontData & { blob: () => Promise<Blob> })[];
  try {
    list = await (
      window as unknown as {
        queryLocalFonts: () => Promise<(LocalFontData & { blob: () => Promise<Blob> })[]>;
      }
    ).queryLocalFonts();
  } catch {
    throw new LocalFontError('denied');
  }
  const faces = list.filter((f) => f.family === family);
  const face = faces.find((f) => /regular|medium|^$/i.test(f.style || '')) ?? faces[0];
  if (!face) throw new LocalFontError('empty');
  try {
    return new Uint8Array(await (await face.blob()).arrayBuffer());
  } catch {
    throw new LocalFontError('failed');
  }
}

/**
 * 搜尋電腦字型：以空白分隔多個關鍵字，全部都要符合（不分大小寫，比對家族名稱與完整名稱）。
 */
export function filterLocalFonts(
  list: readonly LocalFontFamily[],
  query: string,
): LocalFontFamily[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...list];
  return list.filter((f) => {
    const hay = [f.family, ...f.fullNames].join('\n').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/**
 * 粗略判斷電腦上有沒有這個字型：用它畫一段字，寬度和三種通用字型都一樣就當作沒有。
 * （document.fonts.check 對系統字型永遠回傳 true，不能用）
 */
export function isLocalFontAvailable(family: string): boolean {
  if (typeof document === 'undefined') return false;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  if (!ctx) return false;
  const sample = 'mmmmmmmmmwwwwwwwlli 永和九年 あいう 가나다';
  const name = family.replace(/"/g, '');
  return ['monospace', 'serif', 'sans-serif'].some((base) => {
    ctx.font = `48px ${base}`;
    const w0 = ctx.measureText(sample).width;
    ctx.font = `48px "${name}", ${base}`;
    return ctx.measureText(sample).width !== w0;
  });
}

/* ---------- 上傳字型（IndexedDB） ---------- */

export interface UploadedFont {
  id: string;
  /** 註冊到 document.fonts 的名稱 */
  family: string;
  fileName: string;
  size: number;
  addedAt: number;
}

/** 本站附帶的字型寫成上傳字型的樣子（不在字型庫裡，刪不掉） */
const siteFontMeta = (site: SiteFont, fileName: string, size: number): UploadedFont => ({
  id: `site:${site.id}`,
  family: site.family,
  fileName,
  size,
  addedAt: 0,
});

export const FONT_FILE_ACCEPT =
  '.ttf,.otf,.ttc,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2';

const fontDb = () => idbStore('fonts');
const uploadedFamilies = new Map<string, FontFace>();

function registerFace(meta: UploadedFont, data: ArrayBuffer): Promise<FontFace> {
  const face = new FontFace(meta.family, data, { display: 'swap' });
  return face.load().then((f) => {
    document.fonts.add(f);
    uploadedFamilies.set(meta.id, f);
    return f;
  });
}

/**
 * 上傳字型：讀出字型名稱、註冊到頁面、存進 IndexedDB（下次開啟自動恢復）。
 * 名稱讀不出來時用檔名。TTC／OTC（字型集合；瀏覽器的 FontFace 不收）取第一個字型，重組成單獨的字型檔再註冊、存起來
 * （和 PDF 嵌字型的 firstFaceOf 相同做法）。
 */
export async function uploadFont(file: File): Promise<UploadedFont> {
  const raw = new Uint8Array(await file.arrayBuffer());
  const offs = ttcFaceOffsets(raw);
  const bytes = offs?.length ? extractTtcFace(raw, offs[0]) : raw;
  const data =
    bytes === raw
      ? (raw.buffer as ArrayBuffer)
      : (bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  const names = readFontNames(bytes);
  /* 專案檔帶著的本站字型：不用再存一份 */
  const site = names && findSiteFont(names.family);
  if (site) {
    const { BUNDLED_FONTS, loadBundledFont } = await import('./bundled');
    if (BUNDLED_FONTS[site.id].bytes === file.size && (await loadBundledFont(site.id)))
      return siteFontMeta(site, file.name, file.size);
  }
  const base = safeFileName(file.name.replace(/\.[^.]+$/, ''), { fallback: '上傳字型' });
  const existing = await listUploadedFonts();
  let family = names?.family || base;
  /* 避免和已上傳的字型同名（不同檔案） */
  if (existing.some((f) => f.family === family && f.fileName !== file.name))
    family = `${family}（${base}）`;
  const meta: UploadedFont = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    family,
    fileName: file.name,
    size: file.size,
    addedAt: Date.now(),
  };
  try {
    await registerFace(meta, data);
  } catch {
    throw new Error(`「${file.name}」不是可用的字型檔。`);
  }
  const old = existing.find((f) => f.fileName === file.name && f.family === family);
  if (old) await removeUploadedFont(old.id);
  await idbSet(`meta:${meta.id}`, meta, fontDb());
  await idbSet(`data:${meta.id}`, data, fontDb());
  return meta;
}

/** 已上傳的字型（依上傳時間排序） */
export async function listUploadedFonts(): Promise<UploadedFont[]> {
  try {
    const keys = (await idbKeys(fontDb())).filter(
      (k): k is string => typeof k === 'string' && k.startsWith('meta:'),
    );
    const metas = await Promise.all(keys.map((k) => idbGet<UploadedFont>(k, fontDb())));
    return metas.filter((m): m is UploadedFont => !!m).sort((a, b) => a.addedAt - b.addedAt);
  } catch {
    return [];
  }
}

async function siteFontFile(
  family: string,
): Promise<{ meta: UploadedFont; data: ArrayBuffer } | null> {
  const site = findSiteFont(family);
  if (!site) return null;
  try {
    const { BUNDLED_FONTS, bundledFontData } = await import('./bundled');
    const data = await bundledFontData(site.id);
    const ext = /\.(ttf|woff2)(?:[?#]|$)/.exec(BUNDLED_FONTS[site.id].url)?.[1] ?? 'ttf';
    return { meta: siteFontMeta(site, `${site.id}.${ext}`, data.byteLength), data };
  } catch {
    return null;
  }
}

/**
 * 某個上傳字型的原始檔（依註冊名稱找；同名有多個時取最後上傳的；本站附帶的字型回傳附帶的檔案）。找不到時 null。
 * 專案檔要一起帶走字型時用（loading-maker 移植時新增）。
 */
export async function uploadedFontFile(
  family: string,
): Promise<{ meta: UploadedFont; data: ArrayBuffer } | null> {
  const meta = (await listUploadedFonts()).filter((m) => m.family === family).pop();
  if (!meta) return siteFontFile(family);
  try {
    const data = await idbGet<ArrayBuffer>(`data:${meta.id}`, fontDb());
    return data ? { meta, data } : null;
  } catch {
    return null;
  }
}

export async function removeUploadedFont(id: string): Promise<void> {
  const face = uploadedFamilies.get(id);
  if (face) {
    document.fonts.delete(face);
    uploadedFamilies.delete(id);
  }
  await idbDel(`meta:${id}`, fontDb());
  await idbDel(`data:${id}`, fontDb());
}

let restoring: Promise<UploadedFont[]> | null = null;
let restoredOnce = false;

/** 把 IndexedDB 裡的上傳字型全部註冊到頁面（頁面開啟時呼叫一次即可；重複呼叫無妨） */
export function registerUploadedFonts(): Promise<UploadedFont[]> {
  if (!restoring) {
    restoring = (async () => {
      const metas = await listUploadedFonts();
      await Promise.all(
        metas
          .filter((m) => !uploadedFamilies.has(m.id))
          .map(async (m) => {
            const data = await idbGet<ArrayBuffer>(`data:${m.id}`, fontDb());
            if (data) await registerFace(m, data).catch(() => undefined);
          }),
      );
      return metas;
    })().finally(() => {
      restoring = null;
      restoredOnce = true;
    });
  }
  return restoring;
}
