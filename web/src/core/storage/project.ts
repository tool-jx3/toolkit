/**
 * 專案檔（存成 JSON 檔、開啟）。ProjectMenu 使用；工具也可以直接呼叫。
 *
 * 檔案格式：
 * { "format": "trpg-toolkit-project", "tool": "<id>", "version": 1, "savedAt": "<ISO 時間>", "data": { …工具自己的資料… } }
 *
 * 要夾帶圖片時存成 ZIP：`project.json`（同上）＋ `files/<名稱>`（serializeProjectZip／parseProjectBytes）。
 *
 * 版本：`version` 是工具的專案資料版本（資料結構改了就加 1）。讀的時候給 `maxVersion`（這一版能讀的最新版本），
 * 比它新的檔案丟出 ProjectNewerError（「這是較新版本的網站存的專案檔…」），不開；ProjectMenu 預設用它的 version。
 */
import { strFromU8, strToU8, unzipSync, type Zippable, zipSync } from 'fflate';
import { type FontSwaps, normalizeSwaps } from '../fonts/swaps';

export const PROJECT_FORMAT = 'trpg-toolkit-project';

export interface ProjectFile<T = unknown> {
  format: typeof PROJECT_FORMAT;
  tool: string;
  version: number;
  savedAt: string;
  data: T;
  /** 「圖上的字型」（`ToolShell` 的 `pictureFonts`；沒有換的檔案沒有這一項） */
  pictureFonts?: FontSwaps;
}

export function createProjectFile<T>(
  tool: string,
  version: number,
  data: T,
  now = new Date(),
  pictureFonts?: FontSwaps,
): ProjectFile<T> {
  return {
    format: PROJECT_FORMAT,
    tool,
    version,
    savedAt: now.toISOString(),
    ...(pictureFonts ? { pictureFonts } : null),
    data,
  };
}

export function serializeProject<T>(
  tool: string,
  version: number,
  data: T,
  now?: Date,
  pictureFonts?: FontSwaps,
): string {
  return JSON.stringify(createProjectFile(tool, version, data, now, pictureFonts), null, 2);
}

export class ProjectFileError extends Error {
  override name = 'ProjectFileError';
}

/** 別的工具的專案檔（`tool` 是那個工具的 id） */
export class ProjectForeignError extends ProjectFileError {
  override name = 'ProjectForeignError';
  constructor(readonly tool: string) {
    super(`這是其他工具（${tool}）的專案檔，無法在這裡開啟。`);
  }
}

/** 較新版本的網站存的專案檔（這一版讀不懂新加的資料）不開時的說明（2026-12 共用層小修） */
export const PROJECT_NEWER_MESSAGE = '這是較新版本的網站存的專案檔，請重新整理頁面或用最新版開啟。';

/**
 * 專案檔的版本比這一版能讀的新：不開（ProjectFileError 的一種，訊息可直接顯示）。
 * 這是這個工具自己的檔案，ProjectMenu 不會把它交給 onForeignFile。
 */
export class ProjectNewerError extends ProjectFileError {
  override name = 'ProjectNewerError';
  constructor(
    /** 檔案的版本 */
    readonly version: number,
    /** 這一版能讀的最新版本 */
    readonly maxVersion: number,
    message: string = PROJECT_NEWER_MESSAGE,
  ) {
    super(message);
  }
}

export interface ParseProjectOptions {
  /**
   * 這一版能讀的最新版本：檔案的 version 比它大時丟出 ProjectNewerError（不開）。
   * 不給或 null 時不檢查（和以前一樣；工具自己處理，例如開啟並提醒）。
   */
  maxVersion?: number | null;
  /** 較新版本時的說明（預設 PROJECT_NEWER_MESSAGE；工具原本就有自己的說明時用） */
  newerMessage?: string;
}

/**
 * 版本比 maxVersion 新時丟出 ProjectNewerError（maxVersion 是 null／undefined 時不檢查）。
 * 工具自己讀專案檔（拖放、Ctrl＋O）、或資料裡另外帶版本時用；parseProject 給了 maxVersion 會自動呼叫。
 */
export function checkProjectVersion(
  version: number,
  maxVersion: number | null | undefined,
  newerMessage?: string,
): void {
  if (maxVersion == null || !(version > maxVersion)) return;
  throw new ProjectNewerError(version, maxVersion, newerMessage);
}

/**
 * 解析專案檔；格式不對或不是這個工具的檔案時丟出 ProjectFileError（訊息可直接顯示給使用者）。
 * 給了 `maxVersion` 時，版本比它新的檔案丟出 ProjectNewerError（在檢查資料之前）。
 */
export function parseProject<T = unknown>(
  text: string,
  tool: string,
  options: ParseProjectOptions = {},
): ProjectFile<T> {
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new ProjectFileError('這不是有效的專案檔（JSON 格式錯誤）。');
  }
  const p = obj as Partial<ProjectFile<T>>;
  if (!p || typeof p !== 'object' || p.format !== PROJECT_FORMAT || typeof p.tool !== 'string') {
    throw new ProjectFileError('這不是 TRPG Toolkit 的專案檔。');
  }
  if (p.tool !== tool) throw new ProjectForeignError(p.tool);
  const version = Number(p.version) || 1;
  checkProjectVersion(version, options.maxVersion, options.newerMessage);
  if (!('data' in p)) throw new ProjectFileError('專案檔缺少資料。');
  const pictureFonts = normalizeSwaps(p.pictureFonts);
  return {
    format: PROJECT_FORMAT,
    tool: p.tool,
    version,
    savedAt: String(p.savedAt ?? ''),
    ...(pictureFonts ? { pictureFonts } : null),
    data: p.data as T,
  };
}

/* ---------- 夾帶二進位檔的專案檔（ZIP） ---------- */

/** ZIP 專案檔裡設定 JSON 的檔名 */
export const PROJECT_JSON_NAME = 'project.json';
/** ZIP 專案檔裡附加檔案的資料夾 */
export const PROJECT_FILES_DIR = 'files/';

export interface ProjectBinary {
  /** 附加檔案的名稱（放在 files/ 底下；可含子資料夾，例如 `images/abc.png`） */
  name: string;
  data: Uint8Array | string;
}

/** 檔案開頭是不是 ZIP（PK\x03\x04；空的 ZIP 是 PK\x05\x06） */
export function isZipBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06))
  );
}

/**
 * 專案檔（ZIP）：`project.json`（內容與 JSON 專案檔相同）＋ `files/<名稱>`（圖片等二進位檔）。
 * 圖片本身已壓縮，所以附加檔案只打包不壓縮；`now` 固定時輸出逐位元組相同。
 */
export function serializeProjectZip<T>(
  tool: string,
  version: number,
  data: T,
  files: readonly ProjectBinary[] = [],
  now = new Date(),
  pictureFonts?: FontSwaps,
): Uint8Array<ArrayBuffer> {
  const tree: Zippable = {
    [PROJECT_JSON_NAME]: [
      strToU8(serializeProject(tool, version, data, now, pictureFonts)),
      { level: 6, mtime: now },
    ],
  };
  for (const f of files) {
    const name = `${PROJECT_FILES_DIR}${f.name.replace(/^\/+/, '')}`;
    if (!f.name || name in tree)
      throw new ProjectFileError(`專案檔裡有重複或空白的檔名：${f.name}`);
    tree[name] = [typeof f.data === 'string' ? strToU8(f.data) : f.data, { level: 0, mtime: now }];
  }
  return zipSync(tree) as Uint8Array<ArrayBuffer>;
}

export interface ParsedProject<T> extends ProjectFile<T> {
  /** ZIP 專案檔附帶的檔案（去掉 files/ 前綴的名稱 → 位元組）；JSON 專案檔是空的 */
  files: Map<string, Uint8Array>;
  /** 讀到的是哪一種 */
  container: 'json' | 'zip';
}

/**
 * 讀專案檔：自動分辨 JSON 或 ZIP（看檔頭，不看副檔名）。錯誤丟 ProjectFileError（訊息可直接顯示）。
 * ```ts
 * const p = parseProjectBytes<BoardData>(await readAsBytes(file), 'height-board', { maxVersion: 3 });
 * await importAssetFiles(assets, p.files);
 * ```
 * options 同 parseProject（`maxVersion`：版本比它新的檔案丟出 ProjectNewerError）。
 */
export function parseProjectBytes<T = unknown>(
  bytes: Uint8Array,
  tool: string,
  options: ParseProjectOptions = {},
): ParsedProject<T> {
  if (!isZipBytes(bytes)) {
    const text = strFromU8(bytes).replace(/^﻿/, '');
    return { ...parseProject<T>(text, tool, options), files: new Map(), container: 'json' };
  }
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    throw new ProjectFileError('這不是有效的專案檔（ZIP 已損壞）。');
  }
  const json = entries[PROJECT_JSON_NAME];
  if (!json) throw new ProjectFileError('這不是 TRPG Toolkit 的專案檔（找不到 project.json）。');
  const project = parseProject<T>(strFromU8(json).replace(/^﻿/, ''), tool, options);
  const files = new Map<string, Uint8Array>();
  for (const [name, data] of Object.entries(entries)) {
    if (name.endsWith('/') || !name.startsWith(PROJECT_FILES_DIR)) continue;
    files.set(name.slice(PROJECT_FILES_DIR.length), data);
  }
  return { ...project, files, container: 'zip' };
}
