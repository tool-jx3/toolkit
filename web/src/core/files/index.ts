/**
 * 檔案：下載、讀檔、選檔、ZIP（fflate；不壓縮、內容不複製的大檔 ZIP 見 zipBlobs.ts）、檔名規則、大小格式、內容雜湊（SHA-256，見 hash.ts）。
 */
import { strToU8, unzipSync, type Zippable, zipSync } from 'fflate';
import { keepThings } from '@/core/mine/shelf';
import { fileKinds, pageImageSaves } from '@/core/storage/pending';

export { bytesToHex, type HashInput, sha256, sha256Hex, sha256Sync, subtleSha256 } from './hash';
export { type DecodedText, type DecodeTextOptions, decodeText } from './text';
export {
  ZIP_READ_CHUNK_BYTES,
  type ZipBlobEntry,
  type ZipBlobsOptions,
  zipBlobs,
} from './zipBlobs';
export { decodeZipFileName, readZipNames, type ZipNameInfo, zipNameFixes } from './zipNames';

/* ---------- 下載 ---------- */

/**
 * 讓瀏覽器下載一個 Blob。物件網址一分鐘後才釋放，避免部分瀏覽器還沒開始下載就失效。
 * 圖片、聲音、動作、3D 模型順便收進「我的圖」「我的聲音」…（`@/core/mine`）：別的工具可以直接拿來用。
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  keepThings([{ blob, name: fileName }], true);
  saveBlob(blob, fileName);
}
function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, fileName);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** 下載 data: 或 blob: 網址 */
export function downloadUrl(url: string, fileName: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** 下載 dataURL（例如 canvas.toDataURL() 的結果） */
export const downloadDataUrl = downloadUrl;

/** 下載位元組 */
export function downloadBytes(
  bytes: Uint8Array,
  fileName: string,
  mime = 'application/octet-stream',
): void {
  downloadBlob(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime }), fileName);
}

/** 下載文字（JSON、CSS…），預設 UTF-8 */
export function downloadText(
  text: string,
  fileName: string,
  mime = 'text/plain;charset=utf-8',
): void {
  downloadBlob(new Blob([text], { type: mime }), fileName);
}

export interface SequentialDownloadItem {
  /** 下載的檔名 */
  name: string;
  /** 檔案內容；可以是函式（輪到這個檔案時才產生，例如下載時才編碼） */
  blob: Blob | (() => Promise<Blob>);
}

export interface SequentialDownloadOptions {
  /** 兩個下載之間至少間隔幾毫秒（預設 500，避免瀏覽器擋下連續下載） */
  intervalMs?: number;
  signal?: AbortSignal;
  /** 輪到某個檔案時呼叫（準備內容之前；index 從 0 開始） */
  onProgress?: (index: number, total: number, item: SequentialDownloadItem) => void;
  /** 實際的下載動作（預設 downloadBlob；測試可替換） */
  download?: (blob: Blob, name: string) => void;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * 一個接一個下載多個檔案（不打包），兩個下載之間至少間隔 intervalMs。
 * 下一個檔案的內容在等待間隔時就先準備，所以間隔不會因為產生檔案而拉長（除非產生得比間隔還久）。
 * 取消時丟出 signal.reason（AbortError）。回傳實際下載的檔案（產生內容後的 Blob 與檔名）。
 */
export async function downloadSequentially(
  items: readonly SequentialDownloadItem[],
  { intervalMs = 500, signal, onProgress, download = saveBlob }: SequentialDownloadOptions = {},
): Promise<{ name: string; blob: Blob }[]> {
  const done: { name: string; blob: Blob }[] = [];
  let last = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < items.length; i++) {
    signal?.throwIfAborted();
    const item = items[i];
    onProgress?.(i, items.length, item);
    const blob = typeof item.blob === 'function' ? await item.blob() : item.blob;
    signal?.throwIfAborted();
    const wait = last + intervalMs - performance.now();
    if (wait > 0) await sleep(wait, signal);
    download(blob, item.name);
    last = performance.now();
    done.push({ name: item.name, blob });
  }
  keepThings(done, true);
  return done;
}

/* ---------- 讀檔與選檔 ---------- */

export const readAsText = (file: Blob): Promise<string> => file.text();
export const readAsArrayBuffer = (file: Blob): Promise<ArrayBuffer> => file.arrayBuffer();
export async function readAsBytes(file: Blob): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await file.arrayBuffer());
}
export function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('讀檔失敗'));
    reader.readAsDataURL(file);
  });
}

export interface PickFilesOptions {
  /** 例如 'image/*'、'.json,application/json' */
  accept?: string;
  multiple?: boolean;
  /**
   * 選好的檔案先讀進記憶體再交出（預設 true，見 filesInMemory：Android 的相片挑選器給的檔案之後會讀不到）。
   * false：交出原本的 File（很大、要邊讀邊處理的檔案）。
   */
  readNow?: boolean;
}

/**
 * 開啟選檔視窗。使用者取消時回傳空陣列。必須在使用者操作（點擊）的事件裡呼叫。
 * 預設交出的是讀進記憶體的複本（readNow），之後什麼時候讀都可以。
 *
 * 選好之後讀進記憶體的那段登記在這一頁的 `pageImageSaves()`（`@/core/storage`，2026-12-10 第三批；種類照 `fileKinds`）：
 * 讀的期間按匯出、存專案檔會等它（同共用拖放區登記讀檔）。只登記讀檔：選檔視窗開著的時間、交出之後工具的處理都不算，
 * 工具照舊在拿到檔案之後自己登記「存圖、寫進內容」那段（`pageImageSaves().track(…)`）。讀完才交出，所以拿到檔案的時候讀檔那段已經結束。
 */
export function pickFiles({
  accept,
  multiple = false,
  readNow = true,
}: PickFilesOptions = {}): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    if (accept) input.accept = accept;
    input.multiple = multiple;
    input.style.display = 'none';
    const done = (files: File[]) => {
      input.remove();
      resolve(files);
    };
    input.addEventListener(
      'change',
      () => {
        const picked = Array.from(input.files ?? []);
        if (!readNow || !picked.length) {
          done(picked);
          return;
        }
        /* 讀檔登記在 pageImageSaves（filesInMemory 不會失敗：讀不到的照原樣交出） */
        const read = filesInMemory(picked);
        void pageImageSaves().track(read, fileKinds(picked, accept));
        void read.then((files) => {
          /* 圖片收進「我的圖」、聲音收進「我的聲音」（`@/core/mine`） */
          keepThings(
            files.map((blob) => ({ blob, name: blob.name })),
            false,
          );
          done(files);
        });
      },
      { once: true },
    );
    input.addEventListener('cancel', () => done([]), { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

/** 檔案是否符合 accept 字串（同 <input accept> 的規則：副檔名、MIME、萬用字元） */
export function matchesAccept(file: Pick<File, 'name' | 'type'>, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

export interface ReadFilesNowResult {
  /** 讀進記憶體的檔案（內容、檔名、類型、修改時間都和原本相同；順序照原本） */
  files: File[];
  /** 讀不到的檔案與瀏覽器回報的錯誤 */
  failed: { file: File; error: unknown }[];
}

/**
 * 選檔、拖放、貼上拿到的檔案**立刻**讀進記憶體，回傳內容相同的新 File。
 * Android 的相片挑選器給的檔案，瀏覽器的讀取權限之後會失效：晚一點再讀（例如等 Worker 開好、前一張處理完）
 * 會丟 NotReadableError（bg-remover 手機回報後新增）。之後要交給 Worker 或晚一點才讀的檔案，先經過這裡。
 * 檔案全部放在記憶體裡，影片等很大的檔案不要用。
 */
export async function readFilesNow(files: readonly File[]): Promise<ReadFilesNowResult> {
  const settled = await Promise.allSettled(files.map((f) => f.arrayBuffer()));
  const out: ReadFilesNowResult = { files: [], failed: [] };
  settled.forEach((r, i) => {
    const f = files[i];
    if (r.status === 'fulfilled') out.files.push(memoryCopy(f, r.value));
    else out.failed.push({ file: f, error: r.reason });
  });
  return out;
}

/** 內容相同、放在記憶體裡的 File（檔名、類型、修改時間、資料夾裡的相對路徑都照原本） */
function memoryCopy(f: File, bytes: ArrayBuffer): File {
  const copy = new File([bytes], f.name, { type: f.type, lastModified: f.lastModified });
  if (f.webkitRelativePath)
    Object.defineProperty(copy, 'webkitRelativePath', { value: f.webkitRelativePath });
  return copy;
}

/** filesInMemory 預設的大小上限：再大的檔案照原樣交出（一次全讀進記憶體，手機會吃不消） */
export const READ_NOW_MAX_BYTES = 256 * 1024 * 1024;

/**
 * 選檔、拖放、貼上拿到的檔案立刻讀進記憶體，回傳內容相同的新 File（順序不變）。
 * 讀不到的、超過 maxBytes 的照原樣回傳，工具自己讀的時候照常報錯。FileDrop、WindowDrop、pickFiles 預設都經過這裡
 * （Android 的相片挑選器給的檔案，讀取權限之後會失效：晚一點才讀會丟 NotReadableError）。
 */
export async function filesInMemory(
  files: readonly File[],
  { maxBytes = READ_NOW_MAX_BYTES }: { maxBytes?: number } = {},
): Promise<File[]> {
  const settled = await Promise.allSettled(
    files.map((f) =>
      f.size <= maxBytes ? f.arrayBuffer() : Promise.reject(new Error('too-large')),
    ),
  );
  return files.map((f, i) => {
    const r = settled[i];
    return r.status === 'fulfilled' ? memoryCopy(f, r.value) : f;
  });
}

/* ---------- 剪貼簿 ---------- */

/**
 * 把文字放進剪貼簿（原封不動，含行尾空白與全形空白）。成功回傳 true。
 * 優先用 Clipboard API；不能用時（http、舊瀏覽器）改用隱藏的 textarea＋execCommand。
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 改用備用方法 */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

export type CopyImageFailure = 'unsupported' | 'denied' | 'encode' | 'failed';

export type CopyImageResult =
  | { ok: true }
  | { ok: false; reason: CopyImageFailure; error?: unknown };

/** 不是 PNG 的圖片先轉成 PNG（剪貼簿只保證支援 image/png） */
async function toPngBlob(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob;
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext('2d')?.drawImage(bmp, 0, 0);
  bmp.close?.();
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('無法轉成 PNG'))), 'image/png'),
  );
}

/**
 * 把圖片以 PNG 放進剪貼簿。內容可以是 Blob，或回傳 Blob 的 Promise（Safari 要在點擊當下就呼叫
 * clipboard.write，所以耗時的產生工作請傳 Promise 進來，不要先 await）。
 * 失敗時不丟錯，回傳原因：unsupported（瀏覽器不支援寫入圖片）、denied（沒有權限／不在使用者操作中）、
 * encode（轉 PNG 失敗）、failed（其他）。失敗時建議提示使用者改用下載。
 * ```ts
 * const r = await copyImage(canvasToBlob(canvas));
 * toast(r.ok ? { title: '已複製圖片' } : { title: '無法複製圖片，請改用「下載 PNG」', tone: 'warning' });
 * ```
 */
export async function copyImage(source: Blob | Promise<Blob>): Promise<CopyImageResult> {
  const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  const Item = (globalThis as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
  if (!clip?.write || !Item) return { ok: false, reason: 'unsupported' };
  let encodeError: unknown = null;
  const png = Promise.resolve(source)
    .then(toPngBlob)
    .catch((e) => {
      encodeError = e;
      throw e;
    });
  try {
    await clip.write([new Item({ 'image/png': png })]);
    void png.then((blob) => keepThings([{ blob, name: '複製的圖.png' }], true));
    return { ok: true };
  } catch (error) {
    if (encodeError) return { ok: false, reason: 'encode', error: encodeError };
    const name = (error as { name?: string } | null)?.name;
    return {
      ok: false,
      reason: name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'failed',
      error,
    };
  }
}

/* ---------- 分享 ---------- */

/** 這台裝置能不能把檔案交給別的 App（手機、平板與部分電腦的「分享」） */
export function canShareFile(file: File): boolean {
  try {
    return typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

/** 打開系統的分享選單。使用者關掉不算失敗；失敗時回傳 false */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (e) {
    return (e as { name?: string } | null)?.name === 'AbortError';
  }
}

/* ---------- ZIP ---------- */

export interface ZipEntry {
  /** ZIP 內的路徑（可含「/」子資料夾；以「/」結尾、內容是空的就是資料夾項目） */
  name: string;
  data: Uint8Array | string;
  /**
   * 這個檔自己的壓縮等級（沒給時用 ZipOptions 的 level）。0＝不壓縮（stored），例如 EPUB 的 mimetype
   * 必須不壓縮、JPEG／PNG 本身已壓過。fflate 以檔頭記錄大小，不用資料描述、不加額外欄位。
   */
  level?: ZipOptions['level'];
}

export interface ZipOptions {
  /** 壓縮等級 0～9。PNG／GIF／WebP 本身已壓過，用 0（只打包）最快。預設 6。 */
  level?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  /** 檔案時間（預設現在）。固定這個值可以讓輸出逐位元組相同。 */
  mtime?: Date;
}

/** 打包成 ZIP（檔名以 UTF-8 存放） */
export function zipFiles(
  entries: readonly ZipEntry[],
  { level = 6, mtime = new Date() }: ZipOptions = {},
): Uint8Array<ArrayBuffer> {
  const tree: Zippable = {};
  for (const e of entries) {
    const data = typeof e.data === 'string' ? strToU8(e.data) : e.data;
    const name = e.name.replace(/^\/+/, '');
    if (!name) throw new Error('ZIP 內的檔名不可為空');
    if (Object.hasOwn(tree, name)) throw new Error(`ZIP 內有重複的檔名：${name}`);
    tree[name] = [data, { level: e.level ?? level, mtime }];
  }
  return zipSync(tree) as Uint8Array<ArrayBuffer>;
}

export interface UnzipOptions {
  /**
   * 連資料夾項目（名稱以「/」結尾、內容是空的）也列出來。預設 false（略過）。
   * 要原樣改寫別人的 ZIP（保留資料夾項目）、或檢查「ZIP 裡有沒有資料夾」時用（G5 加的）。
   */
  directories?: boolean;
}

/**
 * ZIP 解開後的總大小（位元組）：只讀目錄記的各檔「解開後大小」，**不解壓縮**（解壓炸彈：檔案很小、解開來好幾 GB，
 * 解開之前先擋）。ZIP 損壞、目錄讀不了時丟錯。
 */
export function zipUncompressedSize(bytes: Uint8Array): number {
  let total = 0;
  unzipSync(bytes, {
    filter: (file) => {
      total += file.originalSize;
      return false;
    },
  });
  return total;
}

/** 解開 ZIP，回傳檔案清單（依 ZIP 內的順序；預設略過資料夾項目） */
export function unzipFiles(
  bytes: Uint8Array,
  { directories = false }: UnzipOptions = {},
): { name: string; data: Uint8Array }[] {
  const out = unzipSync(bytes);
  return Object.entries(out)
    .filter(([name]) => directories || !name.endsWith('/'))
    .map(([name, data]) => ({ name, data }));
}

/* ---------- 檔名 ---------- */

const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;

export interface SafeFileNameOptions {
  /** 清理後是空字串時用這個 */
  fallback?: string;
  /** 最多幾個字元（不含副檔名；以字元計，不切斷中文字） */
  maxLength?: number;
  /**
   * 底線模式（差分名、主名稱這類「接在檔名裡」的片段）：去掉頭尾空白 → 連續空白（含全形空白、換行）換成一個「_」
   * → 刪掉 \ / : * ? " < > |（不是換成 _）→ 連續的「_」合併成一個 → 去掉頭尾的「_」。
   * 例：「怒り/怒?」→「怒り怒」、「a  b__c_」→「a_b_c」、只有空白 → fallback。
   */
  underscore?: boolean;
  /**
   * 避開 Windows 保留名稱（CON、NUL、COM1…，前面加「_」；預設 true）。
   * 清理的是「接在檔名中間的片段」或要原樣顯示的名稱（例如差分名同時用在聊天面板的「@差分名」）時給 false。
   */
  reservedNames?: boolean;
}

/**
 * 把使用者輸入（角色名、標題…）變成各作業系統都能用的檔名主體（不含副檔名）。
 * - 拿掉 \ / : * ? " < > | 與控制字元，換成「_」；
 * - 連續空白合併，去掉頭尾的空白與「.」；
 * - 避開 Windows 保留名稱（CON、NUL、COM1…）；
 * - 中文、日文、韓文與 emoji 都保留。
 * `underscore: true` 時改用底線模式（見 SafeFileNameOptions）。
 */
export function safeFileName(
  name: string,
  {
    fallback = 'untitled',
    maxLength = 80,
    underscore = false,
    reservedNames = true,
  }: SafeFileNameOptions = {},
): string {
  let s = underscore
    ? String(name ?? '')
        .normalize('NFC')
        .trim()
        .replace(/\s+/g, '_')
        // biome-ignore lint/suspicious/noControlCharactersInRegex: 檔名裡的控制字元必須移除
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '')
    : String(name ?? '')
        .normalize('NFC')
        .replace(/[\t\n\r\v\f]/g, ' ')
        // biome-ignore lint/suspicious/noControlCharactersInRegex: 檔名裡的控制字元必須移除
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_')
        .replace(/\s+/g, ' ')
        .replace(/^[\s.]+|[\s.]+$/g, '');
  const chars = Array.from(s);
  if (chars.length > maxLength)
    s = chars
      .slice(0, maxLength)
      .join('')
      .replace(/[\s.]+$/g, '');
  if (!s || /^_+$/.test(s)) s = fallback;
  if (reservedNames && RESERVED.test(s.split('.')[0])) s = `_${s}`;
  return s;
}

/** 拆出副檔名（不含點，小寫） */
export function splitExtension(fileName: string): { base: string; ext: string } {
  const i = fileName.lastIndexOf('.');
  if (i <= 0 || i === fileName.length - 1) return { base: fileName, ext: '' };
  return { base: fileName.slice(0, i), ext: fileName.slice(i + 1).toLowerCase() };
}

export interface UniqueFileNameOptions {
  /** 序號前的分隔字元（預設「_」） */
  separator?: string;
  /** 第一個序號（預設 2：a.png、a_2.png、a_3.png…） */
  start?: number;
  /** 不分大小寫比對（Windows、macOS 的檔案系統不分大小寫；預設 true） */
  ignoreCase?: boolean;
}

/**
 * 不重複的檔名：name 沒被用過就原樣回傳；用過就在副檔名前加「_2」「_3」…，**加了之後再檢查**，直到不撞名。
 * 回傳的名稱會加進 used（同一個 Set 連續呼叫即可）。
 * ```ts
 * const used = new Set<string>();
 * ['a.png', 'a.png', 'a_2.png'].map((n) => uniqueFileName(n, used)); // a.png、a_2.png、a_2_2.png
 * ```
 */
export function uniqueFileName(
  name: string,
  used: Set<string>,
  { separator = '_', start = 2, ignoreCase = true }: UniqueFileNameOptions = {},
): string {
  const key = (s: string) => (ignoreCase ? s.toLowerCase() : s);
  const taken = (s: string) => {
    if (!ignoreCase) return used.has(s);
    const k = key(s);
    for (const u of used) if (key(u) === k) return true;
    return false;
  };
  let out = name;
  if (taken(out)) {
    const i = name.lastIndexOf('.');
    const base = i > 0 ? name.slice(0, i) : name;
    const ext = i > 0 ? name.slice(i) : '';
    for (let n = start; ; n++) {
      out = `${base}${separator}${n}${ext}`;
      if (!taken(out)) break;
    }
  }
  used.add(out);
  return out;
}

/** 安全檔名＋副檔名 */
export function fileNameWithExt(base: string, ext: string, options?: SafeFileNameOptions): string {
  const clean = safeFileName(base, options);
  const e = ext.replace(/^\./, '');
  return e ? `${clean}.${e}` : clean;
}

/** 連番檔名：frame_0001.png */
export function sequenceName(base: string, index: number, total: number, ext: string): string {
  const digits = Math.max(4, String(total).length);
  return `${base}_${String(index + 1).padStart(digits, '0')}.${ext}`;
}

/* ---------- 大小 ---------- */

/** CCFOLIA 等平台常見的上傳上限，超過時在結果卡提醒（保守取 5,000,000 位元組） */
export const SIZE_WARNING_BYTES = 5_000_000;

/**
 * 檔案大小的單位：1 KB＝1,000、1 MB＝10⁶、1 GB＝10⁹ 位元組（2026-12 統一；和 5 MB 的提醒〔SIZE_WARNING_BYTES〕、
 * 模型下載的大小〔core/models〕同一種算法，同一行不會出現「4.8 MB」與「超過 5 MB」這種兩套單位）。
 */
const KB = 1000;

/**
 * 1500 → "1.5 KB"、4,800,000 → "4.8 MB"（1 MB＝10⁶ 位元組；100 以上取整數）。
 * 取整後到 1000 時進位到下一個單位（999,999 → "1.0 MB"，不是 "1000 KB"）。
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < KB) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let v = bytes / KB;
  let u = 0;
  while (Math.round(v) >= KB && u < units.length - 1) {
    v /= KB;
    u++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[u]}`;
}

/**
 * 容量上限的顯示（匯出用途的「大小／上限」）：未滿 1,000 位元組「n B」；未滿 10⁶「x.x KB」（一位小數）；
 * 其餘「x.xx MB」（兩位小數），1 MB＝10⁶ 位元組（2026-12 統一）。例：1,000,000 → 1.00 MB；512,000 → 512.0 KB；
 * 8,000,000 → 8.00 MB。
 */
export function formatLimitBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < KB) return `${Math.round(bytes)} B`;
  if (Number((bytes / KB).toFixed(1)) < KB) return `${(bytes / KB).toFixed(1)} KB`;
  return `${(bytes / KB ** 2).toFixed(2)} MB`;
}

/** 實際大小佔上限的百分比（四捨五入成整數） */
export const usagePercent = (bytes: number, maxBytes: number): number =>
  maxBytes > 0 ? Math.round((bytes / maxBytes) * 100) : 0;

/* ---------- G2：檔名自然排序、未壓縮資料量 ---------- */

/** 把檔名切成「數字」與「其他」交錯的片段 */
const naturalChunks = (s: string): (string | number)[] => {
  const out: (string | number)[] = [];
  const re = /(\d+)|(\D+)/g;
  for (let m = re.exec(s); m; m = re.exec(s)) out.push(m[1] !== undefined ? m[1] : m[2]);
  return out;
};

/**
 * 檔名的自然排序比較：數字段依數值比（1、2、10，不是 1、10、2；數值相同時位數少的在前，01 在 1 之後），
 * 其他字元不分大小寫、依 Unicode 碼位比；完全相同時再分大小寫。結果與語系無關（每台電腦一樣）。
 */
export function naturalCompare(a: string, b: string): number {
  const A = naturalChunks(a.normalize('NFC'));
  const B = naturalChunks(b.normalize('NFC'));
  const n = Math.min(A.length, B.length);
  for (let i = 0; i < n; i++) {
    const x = A[i] as string;
    const y = B[i] as string;
    const dx = /^\d/.test(x);
    const dy = /^\d/.test(y);
    if (dx && dy) {
      const vx = x.replace(/^0+(?=\d)/, '');
      const vy = y.replace(/^0+(?=\d)/, '');
      if (vx.length !== vy.length) return vx.length - vy.length;
      if (vx !== vy) return vx < vy ? -1 : 1;
      if (x.length !== y.length) return x.length - y.length;
      continue;
    }
    if (dx !== dy) return dx ? -1 : 1;
    const lx = x.toLowerCase();
    const ly = y.toLowerCase();
    if (lx !== ly) return lx < ly ? -1 : 1;
  }
  if (A.length !== B.length) return A.length - B.length;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 依名稱自然排序（不改原陣列；名稱相同時保持原順序） */
export function naturalSort<T>(list: readonly T[], key: (item: T) => string = String): T[] {
  return list
    .map((item, i) => ({ item, i, k: key(item) }))
    .sort((p, q) => naturalCompare(p.k, q.k) || p.i - q.i)
    .map((x) => x.item);
}

/**
 * 資料量的顯示（未壓縮的影格資料等）：未滿 1 KB「n B」、未滿 1 MB「x.x KB」、未滿 1 GB「x.x MB」、其餘「x.xx GB」（1 KB＝1,000 位元組，2026-12 統一成 10 的次方）。
 */
export function formatDataSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < KB) return `${Math.round(bytes)} B`;
  if (Number((bytes / KB).toFixed(1)) < KB) return `${(bytes / KB).toFixed(1)} KB`;
  if (Number((bytes / KB ** 2).toFixed(1)) < KB) return `${(bytes / KB ** 2).toFixed(1)} MB`;
  return `${(bytes / KB ** 3).toFixed(2)} GB`;
}
