/**
 * 匯出的 PNG 嵌入角色卡（2026-12-05，規格 F84、F85、3.13；參考 65256619ko-sudo/TRPG_Char_Maker 的做法改寫）：
 * PNG 的 iTXt（共用的 setPngText，關鍵字 `trpg-toolkit`、壓縮，和 token-maker 同一個關鍵字、不同的 format），內容是 JSON：
 * `{ format: 'trpg-toolkit-coc-sheet', version, sheet, portrait: { type, data } | null }`。
 * - sheet：角色卡（`portrait` 一律 null：頭像的資產 id 只在這個瀏覽器有意義）。
 * - portrait：裁好的頭像（寬最多 320 px 的 WebP；瀏覽器不能存 WebP 時是 PNG），base64url。
 * 讀回時：sheet 照存檔的規則整理（sanitizeSheet），換新的 id；頭像放進資產庫、裁切範圍是整張。
 */
import { readPngText, setPngText } from '@/core/encode';
import { fromBase64Url, toBase64Url } from '@/core/share';
import { DATA_VERSION, type Sheet, sanitizeSheet } from './model';

export const EMBED_KEYWORD = 'trpg-toolkit';
export const EMBED_FORMAT = 'trpg-toolkit-coc-sheet';
/** 讀回時頭像的上限（位元組） */
export const EMBED_PORTRAIT_MAX = 4 * 1024 * 1024;
const PORTRAIT_TYPES: readonly string[] = ['image/webp', 'image/png', 'image/jpeg'];

export interface EmbeddedPortrait {
  type: string;
  bytes: Uint8Array;
}

export interface EmbeddedSheet {
  sheet: Sheet;
  portrait: EmbeddedPortrait | null;
}

/** 嵌入的 JSON 文字 */
export function embedJson(sheet: Sheet, portrait: EmbeddedPortrait | null): string {
  return JSON.stringify({
    format: EMBED_FORMAT,
    version: DATA_VERSION,
    sheet: { ...sheet, portrait: null },
    portrait: portrait ? { type: portrait.type, data: toBase64Url(portrait.bytes) } : null,
  });
}

/** 把角色卡嵌進 PNG（位元組；影像資料不變） */
export function embedSheetInPng(
  png: Uint8Array,
  sheet: Sheet,
  portrait: EmbeddedPortrait | null,
): Uint8Array {
  return setPngText(png, EMBED_KEYWORD, embedJson(sheet, portrait), { compress: true });
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 讀 PNG 裡嵌的角色卡；不是本站的角色卡（沒有、別的工具、壞掉）時 null */
export function readEmbeddedSheet(bytes: Uint8Array): EmbeddedSheet | null {
  const text = readPngText(bytes, EMBED_KEYWORD);
  if (!text) return null;
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObj(d) || d.format !== EMBED_FORMAT || !isObj(d.sheet)) return null;
  const sheet = sanitizeSheet({ ...d.sheet, portrait: null });
  let portrait: EmbeddedPortrait | null = null;
  const p = d.portrait;
  if (isObj(p) && typeof p.data === 'string' && typeof p.type === 'string') {
    try {
      const b = fromBase64Url(p.data);
      if (b.length > 0 && b.length <= EMBED_PORTRAIT_MAX && PORTRAIT_TYPES.includes(p.type))
        portrait = { type: p.type, bytes: b };
    } catch {
      portrait = null;
    }
  }
  return { sheet, portrait };
}

/** 檔頭是 PNG 嗎 */
export const isPngBytes = (u8: Uint8Array): boolean =>
  u8.length >= 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47;
