/**
 * 雙層的房間 ZIP 與 Shift_JIS 檔名（psd-studio 2026-12-12）。
 *
 * - `readRoomZipDecoded`：`readRoomZip`，但沒有 UTF-8 旗標的檔名照 `zipNameFixes` 重新解讀（日本的 Windows 內建壓縮做的 ZIP 是 Shift_JIS）。
 *   有旗標或全部 ASCII 的檔名和 `readRoomZip` 完全相同。
 * - `findNestedRoomZips`：外層 ZIP 本身看不出是房間（isRoom 是 false）時，找出裡面（只看一層）副檔名是 `.zip`、
 *   讀得懂而且看得出是房間的檔案（BOOTH 等配布的 ZIP 裡面又包著 CCFOLIA 的房間 ZIP），讓使用者選一個。
 *   macOS 的 `__MACOSX/`、`._` 開頭的檔不算。
 */
import { zipNameFixes } from '@/core/files';
import { type RoomZipContents, readRoomZip, resolveRoomData } from './roomZip';

export interface NestedRoomZip {
  /** 外層 ZIP 裡的路徑（重新解讀過的名字） */
  path: string;
  /** 檔名（不含資料夾） */
  name: string;
  /** 這個房間 ZIP 的位元組 */
  bytes: Uint8Array;
  /** 讀好的內容 */
  contents: RoomZipContents;
  /** 件數（選擇時給使用者看）：螢幕面板、圖片檔、場景、角色、存檔與快照 */
  counts: { items: number; images: number; scenes: number; characters: number; saves: number };
}

/**
 * 讀房間 ZIP（同 `readRoomZip`），檔名照 `zipNameFixes` 重新解讀：entries、images 的路徑與 dataPath 都換成解讀後的名字。
 * 沒有要改的名字時回傳的就是 `readRoomZip` 的結果。解讀後和別的項目撞名時（原本的名字、或前面已經解讀成同一個名字的），
 * 後面那筆保留原本的名字（ZIP 內的順序）。
 */
export function readRoomZipDecoded(bytes: Uint8Array): RoomZipContents {
  const read = readRoomZip(bytes);
  const fixes = zipNameFixes(bytes);
  if (!fixes.size) return read;
  const taken = new Set(read.entries.map((e) => e.name));
  /** 原本的名字 → 最後的名字（依 ZIP 內的順序決定，解讀後的名字也算已用） */
  const final = new Map<string, string>();
  for (const e of read.entries) {
    const to = fixes.get(e.name);
    if (to && !taken.has(to)) {
      taken.add(to);
      final.set(e.name, to);
    }
  }
  const fix = (name: string): string => final.get(name) ?? name;
  return {
    ...read,
    entries: read.entries.map((e) => ({ name: fix(e.name), data: e.data })),
    images: read.images.map((img) => ({ path: fix(img.path), data: img.data })),
    dataPath: read.dataPath === null ? null : fix(read.dataPath),
  };
}

const isJunk = (path: string): boolean =>
  path.startsWith('__MACOSX/') || /(^|\/)\._/.test(path) || /(^|\/)\.DS_Store$/.test(path);

const sizeOf = (v: unknown): number =>
  v && typeof v === 'object' ? Object.keys(v as object).length : 0;

/**
 * 外層 ZIP 解開後的項目（`readRoomZipDecoded(bytes).entries`，或 `readRoomZip` 的）→ 裡面的房間 ZIP（依外層 ZIP 內的順序；
 * 裡面的房間 ZIP 用 `readRoomZipDecoded` 讀）。outerBytes：給 `readRoomZip` 的項目時給外層 ZIP 的位元組，路徑照它重新解讀。
 * 讀不了的、看不出是房間的 `.zip` 不列出來；一個都沒有時回傳空陣列。
 */
export function findNestedRoomZips(
  entries: readonly { name: string; data: Uint8Array }[],
  outerBytes?: Uint8Array,
): NestedRoomZip[] {
  const fixes = outerBytes ? zipNameFixes(outerBytes) : new Map<string, string>();
  const out: NestedRoomZip[] = [];
  for (const e of entries) {
    const path = fixes.get(e.name) ?? e.name;
    if (path.endsWith('/') || isJunk(path) || !/\.zip$/i.test(path)) continue;
    let contents: RoomZipContents;
    try {
      contents = readRoomZipDecoded(e.data);
    } catch {
      continue;
    }
    if (!contents.isRoom) continue;
    const { entities } = resolveRoomData(contents.json);
    out.push({
      path,
      name: path.split('/').pop() ?? path,
      bytes: e.data,
      contents,
      counts: {
        items: sizeOf(entities?.items),
        images: contents.images.length,
        scenes: sizeOf(entities?.scenes),
        characters: sizeOf(entities?.characters),
        saves: sizeOf(entities?.snapshots) + sizeOf(entities?.savedatas),
      },
    });
  }
  return out;
}
