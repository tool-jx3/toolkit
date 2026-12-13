/**
 * 雙層的房間 ZIP（BOOTH 等配布的 ZIP 裡面又包著 CCFOLIA 的房間 ZIP；psd-studio 2026-12-12）。
 *
 * 外層 ZIP 本身看不出是房間（`readRoomZip` 的 isRoom 是 false）時，找出裡面（只看一層）副檔名是 `.zip`、
 * 讀得懂而且看得出是房間的檔案，讓使用者選一個。macOS 的 `__MACOSX/`、`._` 開頭的檔不算。
 * 檔名用重新解讀過的（Shift_JIS 也讀得出來，`@/core/files` 的 `zipNameFixes`）。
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

const isJunk = (path: string): boolean =>
  path.startsWith('__MACOSX/') || /(^|\/)\._/.test(path) || /(^|\/)\.DS_Store$/.test(path);

const sizeOf = (v: unknown): number =>
  v && typeof v === 'object' ? Object.keys(v as object).length : 0;

/**
 * 外層 ZIP 解開後的項目（`readRoomZip(bytes).entries`）→ 裡面的房間 ZIP（依外層 ZIP 內的順序）。
 * outerBytes：外層 ZIP 的位元組（重新解讀檔名用；不給時用 fflate 讀到的名字）。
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
      contents = readRoomZip(e.data);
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
