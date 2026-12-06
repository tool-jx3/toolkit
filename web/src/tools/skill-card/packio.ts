/**
 * 讀素材包與「我的圖示」的檔案（規格 F60～F68、F70～F73）：ZIP（只解開需要的圖）或資料夾（選資料夾時的相對路徑）。
 * 不碰 DOM 與資產庫（那些在 store.ts），Node 也能測。
 */
import { unzipSync } from 'fflate';
import { detectImageType } from '@/core/image';
import { IMAGE_EXT, normPath, type PackScan, packDirsOf, scanPack, stemOf } from './pack';

export const IO_LIMITS = {
  /** 素材包最多幾張圖（limbus-id-creator 約 600 張） */
  packFiles: 3000,
  /** 一張圖最大 */
  fileBytes: 10_000_000,
  /** 解開後的總量 */
  totalBytes: 300_000_000,
} as const;

export type ReadError = 'bad-zip' | 'not-pack' | 'no-images' | 'too-many' | 'too-large';

export class PackReadError extends Error {
  constructor(public readonly kind: ReadError) {
    super(kind);
  }
}

/** 一個可以讀的檔案（ZIP 裡的項目或資料夾裡的檔案） */
export interface SourceFile {
  path: string;
  size: number;
}

/* ---------- ZIP ---------- */

/** ZIP 裡的檔案清單（不解壓縮） */
export function listZip(bytes: Uint8Array): SourceFile[] {
  const out: SourceFile[] = [];
  try {
    unzipSync(bytes, {
      filter: (f) => {
        if (!f.name.endsWith('/')) out.push({ path: f.name, size: f.originalSize });
        return false;
      },
    });
  } catch {
    throw new PackReadError('bad-zip');
  }
  return out;
}

/** 只解開這些檔案 */
export function extractZip(bytes: Uint8Array, names: ReadonlySet<string>): Map<string, Uint8Array> {
  try {
    const out = unzipSync(bytes, { filter: (f) => names.has(f.name) });
    return new Map(Object.entries(out));
  } catch {
    throw new PackReadError('bad-zip');
  }
}

/* ---------- 資料夾 ---------- */

/** 選資料夾拿到的檔案（webkitRelativePath；拖放的檔案沒有時用檔名） */
export const filePath = (f: File): string =>
  normPath((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name);

/* ---------- 素材包 ---------- */

export interface PackRead {
  scan: PackScan;
  /** 路徑 → 內容（只有認得的、確定是圖片的） */
  images: Map<string, Uint8Array>;
  /** 跳過的檔（太大、不是圖片） */
  skipped: number;
}

function checkScan(list: readonly SourceFile[]): PackScan {
  const scan = scanPack(list.map((f) => f.path));
  if (!scan?.entries.length) throw new PackReadError('not-pack');
  if (scan.entries.length > IO_LIMITS.packFiles) throw new PackReadError('too-many');
  const sizes = new Map(list.map((f) => [normPath(f.path), f.size]));
  let total = 0;
  for (const e of scan.entries) total += sizes.get(normPath(e.path)) ?? 0;
  if (total > IO_LIMITS.totalBytes) throw new PackReadError('too-large');
  return scan;
}

function keepImages(scan: PackScan, data: Map<string, Uint8Array>): PackRead {
  const images = new Map<string, Uint8Array>();
  let skipped = 0;
  const entries = scan.entries.filter((e) => {
    const bytes = data.get(e.path);
    if (!bytes || bytes.length > IO_LIMITS.fileBytes || !detectImageType(bytes)) {
      skipped++;
      return false;
    }
    images.set(e.path, bytes);
    return true;
  });
  if (!entries.length) throw new PackReadError('not-pack');
  /* 認得的資料夾只算真的有圖讀進來的 */
  return {
    scan: { ...scan, entries, dirs: packDirsOf(entries.map((e) => e.dir)) },
    images,
    skipped,
  };
}

export function readPackZip(bytes: Uint8Array): PackRead {
  const scan = checkScan(listZip(bytes));
  return keepImages(scan, extractZip(bytes, new Set(scan.entries.map((e) => e.path))));
}

export async function readPackFiles(files: readonly File[]): Promise<PackRead> {
  const byPath = new Map(files.map((f) => [filePath(f), f]));
  const scan = checkScan([...byPath].map(([path, f]) => ({ path, size: f.size })));
  const data = new Map<string, Uint8Array>();
  for (const e of scan.entries) {
    const f = byPath.get(e.path);
    if (f && f.size <= IO_LIMITS.fileBytes) data.set(e.path, new Uint8Array(await f.arrayBuffer()));
  }
  return keepImages(scan, data);
}

/* ---------- 我的圖示：任何資料夾或 ZIP 裡的圖 ---------- */

export interface LooseImage {
  /** 名字（檔名，不含副檔名） */
  name: string;
  data: Uint8Array;
}

export interface LooseRead {
  images: LooseImage[];
  /** 超過上限沒有讀的張數 */
  overflow: number;
  skipped: number;
}

/** 依路徑排序後取前 max 張（同一個資料夾的照名字排） */
function pickLoose(
  list: readonly SourceFile[],
  max: number,
): { take: SourceFile[]; overflow: number } {
  const imgs = list
    .filter((f) => IMAGE_EXT.test(f.path) && !/(^|\/)(__MACOSX|\.)/.test(normPath(f.path)))
    .sort((a, b) => a.path.localeCompare(b.path, 'en', { numeric: true }));
  if (!imgs.length) throw new PackReadError('no-images');
  return { take: imgs.slice(0, max), overflow: Math.max(0, imgs.length - max) };
}

function toLoose(take: readonly SourceFile[], data: Map<string, Uint8Array>): LooseRead['images'] {
  return take.flatMap((f) => {
    const bytes = data.get(f.path);
    if (!bytes || bytes.length > IO_LIMITS.fileBytes || !detectImageType(bytes)) return [];
    return [{ name: stemOf(normPath(f.path)), data: bytes }];
  });
}

export function readLooseZip(bytes: Uint8Array, max: number): LooseRead {
  const { take, overflow } = pickLoose(listZip(bytes), max);
  const images = toLoose(take, extractZip(bytes, new Set(take.map((f) => f.path))));
  if (!images.length) throw new PackReadError('no-images');
  return { images, overflow, skipped: take.length - images.length };
}

export async function readLooseFiles(files: readonly File[], max: number): Promise<LooseRead> {
  const byPath = new Map(files.map((f) => [filePath(f), f]));
  const { take, overflow } = pickLoose(
    [...byPath].map(([path, f]) => ({ path, size: f.size })),
    max,
  );
  const data = new Map<string, Uint8Array>();
  for (const s of take) {
    const f = byPath.get(s.path);
    if (f && f.size <= IO_LIMITS.fileBytes) data.set(s.path, new Uint8Array(await f.arrayBuffer()));
  }
  const images = toLoose(take, data);
  if (!images.length) throw new PackReadError('no-images');
  return { images, overflow, skipped: take.length - images.length };
}

/** ZIP 的檔頭 */
export const isZip = (bytes: Uint8Array): boolean =>
  bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;
