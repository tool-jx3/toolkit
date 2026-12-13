/**
 * 房間 ZIP 的壓小（2026-12-12；規格 F120～F130、3.11）：只為了讓房間 ZIP 變小，不調色也能用。
 * Worker 裡執行（不支援 Worker 時主執行緒也能直接呼叫）；WebP 的編碼可以換掉（單元測試在 Node 用假的）。
 *
 * 每個圖片檔依序判斷（先成立者為準）：
 * 1. 房間資料在「圖片欄位」以外的地方提到它（未知的類別、備註等文字、物件的鍵、`entities` 以外）→ 不動（檔名、內容都不變）。
 * 2. 沒被引用（刪掉存檔時，只有存檔用到的也算）而且要刪 → 刪掉（`resources` 的那一筆一起刪）。
 * 3. 在面板上隱藏（F35）→ 不動。
 * 4. 動態圖（APNG、GIF 動畫、動態 WebP）→ 不動；只有 APNG 有調色（或改過畫布）時照「下載成品」的規則重新編碼。
 * 5. 認不得、讀不了 → 不動。
 * 6. 靜態圖：有調色（或改過畫布）時先照「下載成品」編成 PNG；大小到達門檻時轉成 WebP（超過長邊上限先縮小），
 *    比原本（或調色後的 PNG）小才用，否則保留。
 * 換掉內容的圖以新內容的 SHA-256 改名（副檔名照新的格式），房間資料裡的引用與 `resources` 跟著改（psd-studio 3.4 的做法）；
 * `.token` 與其他檔案原封不動，房間資料寫成不縮排的 JSON。
 */
import {
  ROOM_IMAGE_MIME,
  renameInRoomJson,
  resolveRoomData,
  roomImageExt,
  sniffImageMime,
} from '@/ccfolia';
import { canvasWebpEncoder, supportsWebpEncoding } from '@/core/encode';
import { sha256Hex } from '@/core/files';
import { type AssetAdjust, compileAdjust, type GlobalAdjust } from './adjust';
import {
  type DecodedImage,
  decodeAdjusted,
  encodeAdjusted,
  type OutputOptions,
  type ProcessProgress,
  processImage,
  resizeRgba,
} from './process';

/* ---------- 選項 ---------- */

/** 靜態圖轉 WebP 的門檻 */
export type WebpThreshold = 'all' | '300k' | '1m' | 'off';
/** 長邊上限（px；0＝不限） */
export type MaxEdge = 0 | 2400 | 1920;

export interface SlimOptions {
  /** 刪掉沒被引用的圖 */
  dropUnused: boolean;
  /** 靜態圖轉 WebP 的門檻 */
  webp: WebpThreshold;
  /** 長邊上限（只在轉 WebP 時縮小） */
  maxEdge: MaxEdge;
  /** 刪掉存檔（savedatas）與快照（snapshots） */
  dropSaves: boolean;
}

export const DEFAULT_SLIM_OPTIONS: SlimOptions = {
  dropUnused: true,
  webp: '300k',
  maxEdge: 2400,
  dropSaves: false,
};

export const WEBP_THRESHOLD_CHOICES: readonly WebpThreshold[] = ['all', '300k', '1m', 'off'];
export const MAX_EDGE_CHOICES: readonly MaxEdge[] = [0, 2400, 1920];

/** 門檻（位元組，1 KB＝1,000；null＝不轉）：大小到達這個值才轉 */
export const WEBP_THRESHOLD_BYTES: Readonly<Record<WebpThreshold, number | null>> = {
  all: 0,
  '300k': 300_000,
  '1m': 1_000_000,
  off: null,
};

/** WebP 的品質：有透明的圖、完全不透明的圖（原作的數值） */
export const WEBP_QUALITY = { alpha: 0.88, opaque: 0.85 } as const;

export function sanitizeSlimOptions(v: Partial<SlimOptions> | undefined | null): SlimOptions {
  const o = { ...DEFAULT_SLIM_OPTIONS, ...(v ?? {}) };
  return {
    dropUnused: o.dropUnused !== false,
    webp: WEBP_THRESHOLD_CHOICES.includes(o.webp) ? o.webp : DEFAULT_SLIM_OPTIONS.webp,
    maxEdge: MAX_EDGE_CHOICES.includes(Number(o.maxEdge) as MaxEdge)
      ? (Number(o.maxEdge) as MaxEdge)
      : DEFAULT_SLIM_OPTIONS.maxEdge,
    dropSaves: !!o.dropSaves,
  };
}

/** 長邊縮到 maxEdge 以內的尺寸（不放大；四捨五入、至少 1） */
export function fitLongEdge(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  const long = Math.max(width, height);
  if (!maxEdge || long <= maxEdge) return { width, height };
  const k = maxEdge / long;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/* ---------- 圖片的種類（看檔頭，不解碼） ---------- */

export type ImageKind =
  | 'png'
  | 'apng'
  | 'jpeg'
  | 'gif'
  | 'gif-anim'
  | 'webp'
  | 'webp-anim'
  | 'unknown';

export interface KindInfo {
  kind: ImageKind;
  /** 動態圖的格數（APNG 照 acTL；GIF、動態 WebP 數影格） */
  frames: number;
}

const ANIMATED: ReadonlySet<ImageKind> = new Set(['apng', 'gif-anim', 'webp-anim']);
export const isAnimatedKind = (k: ImageKind): boolean => ANIMATED.has(k);

const be32 = (b: Uint8Array, i: number) =>
  ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const le32 = (b: Uint8Array, i: number) =>
  (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const fourcc = (b: Uint8Array, i: number) =>
  String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);

/** PNG：影像資料（IDAT）之前有動畫控制區塊（acTL）而且宣告 2 格以上才是 APNG（F08：1 格的當靜態圖） */
function pngFrames(b: Uint8Array): number {
  let at = 8;
  while (at + 12 <= b.length) {
    const len = be32(b, at);
    const type = fourcc(b, at + 4);
    if (type === 'IDAT' || type === 'IEND') return 1;
    if (type === 'acTL' && len >= 8) return Math.max(1, be32(b, at + 8));
    at += 12 + len;
  }
  return 1;
}

/** GIF：數影像描述區塊（0x2C）的個數 */
function gifFrames(b: Uint8Array): number {
  const skipBlocks = (at: number) => {
    let p = at;
    while (p < b.length && b[p] !== 0) p += b[p] + 1;
    return p + 1;
  };
  let at = 13;
  if (b[10] & 0x80) at += 3 << ((b[10] & 7) + 1);
  let frames = 0;
  while (at < b.length) {
    const tag = b[at];
    if (tag === 0x3b) break;
    if (tag === 0x21) {
      at = skipBlocks(at + 2);
    } else if (tag === 0x2c) {
      frames++;
      const flags = b[at + 9];
      at += 10;
      if (flags & 0x80) at += 3 << ((flags & 7) + 1);
      at = skipBlocks(at + 1);
    } else break;
  }
  return Math.max(1, frames);
}

/** WebP：VP8X 的動畫旗標，或有 ANIM；格數＝ANMF 的個數 */
function webpFrames(b: Uint8Array): { animated: boolean; frames: number } {
  let animated = false;
  let frames = 0;
  const end = Math.min(b.length, 8 + le32(b, 4));
  let at = 12;
  while (at + 8 <= end) {
    const type = fourcc(b, at);
    const len = le32(b, at + 4);
    if (type === 'VP8X' && b[at + 8] & 0x02) animated = true;
    if (type === 'ANIM') animated = true;
    if (type === 'ANMF') frames++;
    at += 8 + len + (len & 1);
  }
  return { animated, frames: Math.max(1, frames) };
}

export function imageKindOf(bytes: Uint8Array): KindInfo {
  const mime = sniffImageMime(bytes);
  try {
    if (mime === 'image/png') {
      const frames = pngFrames(bytes);
      return { kind: frames >= 2 ? 'apng' : 'png', frames };
    }
    if (mime === 'image/gif') {
      const frames = gifFrames(bytes);
      return { kind: frames >= 2 ? 'gif-anim' : 'gif', frames };
    }
    if (mime === 'image/webp') {
      const w = webpFrames(bytes);
      return { kind: w.animated ? 'webp-anim' : 'webp', frames: w.frames };
    }
    if (mime === 'image/jpeg') return { kind: 'jpeg', frames: 1 };
  } catch {
    /* 檔頭壞掉：當成認不得 */
  }
  return { kind: 'unknown', frames: 0 };
}

/* ---------- 房間資料裡的引用 ---------- */

/**
 * 一張圖在房間資料裡怎麼被用到：
 * - none：沒有任何地方提到；
 * - known：只出現在已知類別（`entities` 底下的 room、items、characters、scenes、effects、notes、decks、savedatas、snapshots）裡
 *   名稱以 Url 結尾的欄位，而且值就是這張圖（檔名、路徑，或以「/檔名」結尾），改名時換得掉；
 * - other：其他地方也提到（未知的類別、備註等文字、物件的鍵、`entities` 以外、同一個值提到好幾張圖、大小寫不同）→ 不動。
 * `resources` 不算引用。
 */
export type ImageUsage = 'none' | 'known' | 'other';

export const KNOWN_ENTITY_KINDS: ReadonlySet<string> = new Set([
  'room',
  'items',
  'characters',
  'scenes',
  'effects',
  'notes',
  'decks',
  'savedatas',
  'snapshots',
]);
const SAVE_KINDS: ReadonlySet<string> = new Set(['savedatas', 'snapshots']);
const HASH_RE = /[0-9a-fA-F]{64}/g;
const HASH_STEM_RE = /^[0-9a-fA-F]{64}$/;
const baseOf = (p: string): string => p.split('/').pop() ?? p;
const stemOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** 每張圖（ZIP 內路徑）在房間資料裡的用法；skipSaves：不看存檔與快照（要刪掉它們時） */
export function roomImageUsage(
  json: unknown,
  paths: readonly string[],
  { skipSaves = false } = {},
): Map<string, ImageUsage> {
  const result = new Map<string, ImageUsage>(paths.map((p) => [p, 'none']));
  const byStem = new Map<string, string[]>();
  const plain: string[] = [];
  for (const p of paths) {
    const stem = stemOf(baseOf(p));
    if (HASH_STEM_RE.test(stem)) {
      const k = stem.toLowerCase();
      byStem.set(k, [...(byStem.get(k) ?? []), p]);
    } else plain.push(p);
  }
  const { entities, resources } = resolveRoomData(json);
  const mark = (p: string, u: ImageUsage) => {
    if (result.get(p) !== 'other') result.set(p, u);
  };
  const scan = (s: string, urlField: boolean) => {
    const hits = new Set<string>();
    for (const m of s.matchAll(HASH_RE)) {
      for (const p of byStem.get(m[0].toLowerCase()) ?? []) hits.add(p);
    }
    for (const p of plain) if (s.includes(baseOf(p))) hits.add(p);
    for (const p of hits) {
      const base = baseOf(p);
      const exact =
        urlField && hits.size === 1 && (s === p || s === base || s.endsWith(`/${base}`));
      mark(p, exact ? 'known' : 'other');
    }
  };
  const walk = (v: unknown, key: string, known: boolean) => {
    if (typeof v === 'string') {
      scan(v, known && /Url$/.test(key));
      return;
    }
    if (!v || typeof v !== 'object' || v === resources) return;
    if (Array.isArray(v)) {
      for (const x of v) walk(x, key, known);
      return;
    }
    if (v === entities) {
      for (const [kind, x] of Object.entries(v as Obj)) {
        if (skipSaves && SAVE_KINDS.has(kind)) continue;
        walk(x, kind, KNOWN_ENTITY_KINDS.has(kind));
      }
      return;
    }
    for (const [k, x] of Object.entries(v as Obj)) {
      scan(k, false);
      walk(x, k, known);
    }
  };
  walk(json, '', false);
  return result;
}

/* ---------- 存檔 ---------- */

export interface DroppedSaves {
  snapshots: number;
  savedatas: number;
  /** 房間的 `initialSavedata` 指到被刪的那筆，改成 null */
  initialCleared: boolean;
}

/**
 * 刪掉存檔與快照（直接改 json）：`entities.savedatas`、`entities.snapshots` 換成空物件（原本沒有這個欄位的不加）；
 * 房間的 `initialSavedata` 是被刪的某一筆的 ID 時改成 null（其他值不動）。
 */
export function dropRoomSaves(json: unknown): DroppedSaves {
  const { entities } = resolveRoomData(json);
  const out: DroppedSaves = { snapshots: 0, savedatas: 0, initialCleared: false };
  if (!entities) return out;
  const ids = new Set<string>();
  for (const kind of ['snapshots', 'savedatas'] as const) {
    const v = entities[kind];
    if (!isObj(v)) continue;
    for (const id of Object.keys(v)) ids.add(id);
    out[kind] = Object.keys(v).length;
    entities[kind] = {};
  }
  const room = entities.room;
  if (isObj(room) && typeof room.initialSavedata === 'string' && ids.has(room.initialSavedata)) {
    room.initialSavedata = null;
    out.initialCleared = true;
  }
  return out;
}

/* ---------- 壓小 ---------- */

export interface SlimAsset {
  /** ZIP 內的路徑（`unzipFiles` 讀到的名字） */
  zipPath: string;
  /** 目前的原檔（改過畫布尺寸時是新的 PNG／APNG） */
  bytes: Uint8Array;
  adjust: AssetAdjust | null;
  /** 看得見（F35） */
  visible: boolean;
  /** 改過畫布尺寸（內容和 ZIP 裡的不同） */
  modified: boolean;
  /** 輸出的播放次數（APNG；0＝無限） */
  plays: number;
}

export interface SlimJob {
  zip: {
    entries: { name: string; data: Uint8Array }[];
    dataPath: string | null;
    json: unknown;
  };
  /** `unzipFiles` 的名字 → 重新解讀後的名字（Shift_JIS 等；`zipNameFixes`） */
  nameFixes: [string, string][];
  global: GlobalAdjust;
  output: Omit<OutputOptions, 'plays'>;
  assets: SlimAsset[];
  options: SlimOptions;
}

/** 判定（表格的「判定」欄） */
export type SlimVerdict =
  /** 沒被引用，刪掉 */
  | 'unused'
  /** 轉成 WebP（可能縮小） */
  | 'webp'
  /** 轉了沒有變小，保留 */
  | 'larger'
  /** 未滿門檻，保留 */
  | 'small'
  /** 選了不轉，保留 */
  | 'no-convert'
  /** 這個瀏覽器不能編 WebP，保留 */
  | 'no-webp'
  /** 動態圖，不動 */
  | 'animated'
  /** 隱藏，不動 */
  | 'hidden'
  /** 圖片欄位以外的地方提到，不動 */
  | 'protected'
  /** 有調色（或改過畫布），照「下載成品」重新編碼 */
  | 'recolor'
  /** 讀不了、認不得，不動 */
  | 'unreadable'
  /** 房間資料 */
  | 'data'
  /** 其他檔案（`.token` 等），原封不動 */
  | 'other';

export interface SlimRow {
  /** ZIP 內的路徑（重新解讀過的名字） */
  name: string;
  /** 壓小後的路徑（刪掉的是 null） */
  outName: string | null;
  verdict: SlimVerdict;
  /** 原本的大小（位元組） */
  before: number;
  /** 壓小後的大小（刪掉的是 0） */
  after: number;
  kind?: ImageKind;
  frames?: number;
  /** 尺寸（靜態圖讀得出來時） */
  size?: { width: number; height: number };
  /** 轉 WebP 後的尺寸（縮小時和 size 不同） */
  outSize?: { width: number; height: number };
  /** 轉 WebP 時有透明 */
  alpha?: boolean;
  /** 套了調色 */
  recolored?: boolean;
  /** 刪掉的圖：本來只有存檔、快照用到（存檔已刪） */
  savesOnly?: boolean;
  /** 沒被引用，但這次不刪（「刪掉沒被引用的圖」關著） */
  unused?: boolean;
  /** 調色的圖（verdict 'recolor'）轉 WebP 的結果：沒轉的原因（small、no-convert、larger、no-webp） */
  convert?: SlimVerdict;
  /** 房間資料：改了幾張圖的檔名 */
  renamed?: number;
  /** 房間資料：刪掉的存檔 */
  saves?: DroppedSaves | null;
}

export type SlimOutEntry =
  | { name: string; from: number }
  | { name: string; data: Uint8Array<ArrayBuffer>; level?: 6 };

export interface SlimResult {
  /** 依 ZIP 內的順序（資料夾項目不列） */
  rows: SlimRow[];
  /** 輸出的項目（依 ZIP 內的順序）：from＝原 ZIP 的第幾個項目（原封不動）、data＝新的內容 */
  out: SlimOutEntry[];
  /** 這個環境能編 WebP */
  webp: boolean;
  /** 有調色的 APNG 壓到最低設定仍超過目標容量的 */
  over: string[];
}

export type SlimProgress =
  | { type: 'file'; index: number; total: number; name: string }
  | { type: 'detail'; detail: ProcessProgress }
  | { type: 'pack' };

export interface SlimDeps {
  /** RGBA → WebP（預設用瀏覽器的 canvas） */
  encodeWebp: (
    rgba: Uint8ClampedArray<ArrayBuffer>,
    width: number,
    height: number,
    quality: number,
  ) => Promise<Uint8Array>;
  /** 能不能編 WebP */
  webpSupported: () => Promise<boolean>;
}

const defaultDeps: SlimDeps = {
  encodeWebp: canvasWebpEncoder,
  webpSupported: supportsWebpEncoding,
};

/** ZIP 裡算「圖片」的檔（同 `readRoomZip`） */
const IMAGE_FILE_RE = /\.(png|apng|jpg|jpeg|webp|gif)$/i;

const anyTranslucent = (rgba: ArrayLike<number>): boolean => {
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) return true;
  return false;
};

type Decision =
  | { action: 'keep' }
  | { action: 'drop' }
  | { action: 'replace'; data: Uint8Array<ArrayBuffer>; mime: string };

/**
 * 壓小（見檔頭的規則）。decodedOf：查同一個原檔已經解碼好的結果（Worker 的快取；沒有時回傳 null）。
 */
export async function slimRoomZip(
  job: SlimJob,
  onProgress?: (p: SlimProgress) => void,
  decodedOf?: (bytes: Uint8Array) => DecodedImage | null,
  deps: SlimDeps = defaultDeps,
): Promise<SlimResult> {
  const fixes = new Map(job.nameFixes);
  const nameOf = (raw: string) => fixes.get(raw) ?? raw;
  const { entries } = job.zip;
  const opts = job.options;
  const original = job.zip.json;
  const json = structuredClone(original);
  const saves = opts.dropSaves ? dropRoomSaves(json) : null;

  const images = entries
    .map((_, i) => i)
    .filter((i) => !entries[i].name.endsWith('/') && IMAGE_FILE_RE.test(entries[i].name));
  const paths = images.map((i) => nameOf(entries[i].name));
  const usage = roomImageUsage(json, paths);
  const usageWithSaves = saves ? roomImageUsage(original, paths) : usage;
  const assetBy = new Map(job.assets.map((a) => [a.zipPath, a]));
  const threshold = WEBP_THRESHOLD_BYTES[opts.webp];
  const webp = threshold === null ? false : await deps.webpSupported().catch(() => false);
  const over: string[] = [];

  const decisions = new Map<number, Decision>();
  const rowsByIndex = new Map<number, SlimRow>();
  for (let n = 0; n < images.length; n++) {
    const i = images[n];
    const raw = entries[i].name;
    const path = paths[n];
    const entry = entries[i].data;
    onProgress?.({ type: 'file', index: n + 1, total: images.length, name: path });
    const row: SlimRow = {
      name: path,
      outName: path,
      verdict: 'protected',
      before: entry.length,
      after: entry.length,
    };
    rowsByIndex.set(i, row);
    const keep = (verdict: SlimVerdict, extra: Partial<SlimRow> = {}) => {
      Object.assign(row, { verdict, ...extra });
      decisions.set(i, { action: 'keep' });
    };
    const use = usage.get(path) ?? 'none';
    if (use === 'other') {
      keep('protected');
      continue;
    }
    if (use === 'none' && opts.dropUnused) {
      Object.assign(row, {
        verdict: 'unused',
        outName: null,
        after: 0,
        savesOnly: (usageWithSaves.get(path) ?? 'none') !== 'none',
      });
      decisions.set(i, { action: 'drop' });
      continue;
    }
    if (use === 'none') row.unused = true;
    const asset = assetBy.get(raw);
    if (asset && !asset.visible) {
      keep('hidden');
      continue;
    }
    const src = asset?.bytes ?? entry;
    const modified = !!asset?.modified;
    const recolor = !!asset && !compileAdjust(job.global, asset.adjust).identity;
    const changed = recolor || modified;
    const info = imageKindOf(src);
    row.kind = info.kind;
    row.frames = info.frames;
    row.recolored = recolor;
    const adjust = asset ? { global: job.global, asset: asset.adjust } : null;
    if (isAnimatedKind(info.kind)) {
      if (info.kind === 'apng' && changed && adjust) {
        const r = await processImage(
          src,
          adjust,
          { ...job.output, plays: asset!.plays },
          (detail) => onProgress?.({ type: 'detail', detail }),
          decodedOf?.(src),
        );
        if (r.info.over) over.push(path);
        row.verdict = 'recolor';
        decisions.set(i, { action: 'replace', data: r.data, mime: 'image/png' });
      } else keep('animated');
      continue;
    }
    if (info.kind === 'unknown') {
      keep('unreadable');
      continue;
    }
    /* 只在要用到像素時才解碼（有調色、或要轉 WebP） */
    let d: DecodedImage | null = null;
    const decode = async (): Promise<DecodedImage | null> => {
      if (d) return d;
      try {
        d = await decodeAdjusted(src, changed ? adjust : null, undefined, decodedOf?.(src));
        row.size = { width: d.width, height: d.height };
      } catch {
        d = null;
      }
      return d;
    };
    let base: { data: Uint8Array; mime: string; changed: boolean } = {
      data: entry,
      mime: sniffImageMime(entry) ?? '',
      changed: false,
    };
    if (changed) {
      const px = await decode();
      if (!px) {
        keep('unreadable');
        continue;
      }
      const r = await encodeAdjusted(px, src.length, { ...job.output, plays: 0 });
      if (r.info.over) over.push(path);
      base = { data: r.data, mime: 'image/png', changed: true };
    }
    let verdict: SlimVerdict;
    let decision: Decision = base.changed
      ? { action: 'replace', data: base.data as Uint8Array<ArrayBuffer>, mime: base.mime }
      : { action: 'keep' };
    if (threshold === null) verdict = 'no-convert';
    else if (base.data.length < threshold) verdict = 'small';
    else if (!webp) verdict = 'no-webp';
    else {
      const px = await decode();
      if (!px) {
        keep('unreadable');
        continue;
      }
      const t = fitLongEdge(px.width, px.height, opts.maxEdge);
      const rgba =
        t.width === px.width && t.height === px.height
          ? px.frames[0]
          : resizeRgba(px.frames[0], px.width, px.height, t.width, t.height);
      const alpha = anyTranslucent(rgba);
      let encoded: Uint8Array | null = null;
      try {
        encoded = await deps.encodeWebp(
          rgba,
          t.width,
          t.height,
          alpha ? WEBP_QUALITY.alpha : WEBP_QUALITY.opaque,
        );
      } catch {
        encoded = null;
      }
      if (!encoded) verdict = 'no-webp';
      else if (encoded.length < base.data.length) {
        verdict = 'webp';
        row.outSize = t;
        row.alpha = alpha;
        decision = {
          action: 'replace',
          data: new Uint8Array(encoded) as Uint8Array<ArrayBuffer>,
          mime: 'image/webp',
        };
      } else verdict = 'larger';
    }
    if (base.changed && verdict !== 'webp') {
      row.verdict = 'recolor';
      row.convert = verdict;
    } else row.verdict = verdict;
    decisions.set(i, decision);
  }

  /* ---------- 改名、房間資料 ---------- */
  onProgress?.({ type: 'pack' });
  const pairs: [string, string][] = [];
  const retype = new Map<string, string>();
  const dropped: string[] = [];
  const newPathOf = new Map<number, string>();
  for (const i of images) {
    const dec = decisions.get(i)!;
    const path = nameOf(entries[i].name);
    if (dec.action === 'drop') dropped.push(path);
    if (dec.action !== 'replace') continue;
    const base = baseOf(path);
    const dir = path.slice(0, path.length - base.length);
    const ext = roomImageExt(dec.mime) ?? 'png';
    const newBase = `${await sha256Hex(dec.data)}.${ext}`;
    pairs.push([base, newBase]);
    if (dir) pairs.push([path, dir + newBase]);
    retype.set(newBase, ROOM_IMAGE_MIME[ext]);
    newPathOf.set(i, dir + newBase);
  }
  const renamed = pairs.length ? renameInRoomJson(json, pairs) : json;
  const { resources } = resolveRoomData(renamed);
  if (resources) {
    for (const p of dropped) {
      delete resources[baseOf(p)];
      delete resources[p];
    }
    for (const [name, mime] of retype) {
      const r = resources[name];
      if (isObj(r)) r.type = mime;
    }
  }
  const encodedJson = new TextEncoder().encode(JSON.stringify(renamed)) as Uint8Array<ArrayBuffer>;

  /* ---------- 輸出的項目與表格 ---------- */
  const dataIndex = job.zip.dataPath ? entries.findIndex((e) => e.name === job.zip.dataPath) : -1;
  const out: SlimOutEntry[] = [];
  const rows: SlimRow[] = [];
  const used = new Set<string>();
  const push = (e: SlimOutEntry) => {
    if (used.has(e.name)) return false;
    used.add(e.name);
    out.push(e);
    return true;
  };
  const dataRow = (name: string, before: number): SlimRow => ({
    name,
    outName: name,
    verdict: 'data',
    before,
    after: encodedJson.length,
    renamed: newPathOf.size,
    saves,
  });
  entries.forEach((e, i) => {
    const name = nameOf(e.name);
    if (i === dataIndex) {
      push({ name, data: encodedJson, level: 6 });
      rows.push(dataRow(name, e.data.length));
      return;
    }
    const row = rowsByIndex.get(i);
    const dec = decisions.get(i);
    if (!row || !dec) {
      push({ name, from: i });
      if (!name.endsWith('/'))
        rows.push({
          name,
          outName: name,
          verdict: 'other',
          before: e.data.length,
          after: e.data.length,
        });
      return;
    }
    if (dec.action === 'drop') {
      rows.push(row);
      return;
    }
    if (dec.action === 'replace') {
      const to = newPathOf.get(i)!;
      push({ name: to, data: dec.data });
      Object.assign(row, { outName: to, after: dec.data.length });
    } else {
      push({ name, from: i });
    }
    rows.push(row);
  });
  if (dataIndex < 0 && original !== null && original !== undefined) {
    const name = job.zip.dataPath ?? '__data.json';
    push({ name, data: encodedJson, level: 6 });
    rows.push(dataRow(name, 0));
  }
  return { rows, out, webp, over };
}
