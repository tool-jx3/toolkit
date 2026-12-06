/**
 * 匯出的 PNG 嵌入角色卡（2026-12-05，規格 F84、F85、3.13；參考 65256619ko-sudo/TRPG_Char_Maker 的做法改寫）：
 * PNG 的 iTXt（共用的 setPngText，關鍵字 `trpg-toolkit`、壓縮，和 token-maker 同一個關鍵字、不同的 format），內容是 JSON：
 * `{ format: 'trpg-toolkit-coc-sheet', version, sheet, portrait: { type, data } | null }`。
 * - sheet：角色卡（`portrait` 一律 null：頭像的資產 id 只在這個瀏覽器有意義）。
 * - portrait：裁好的頭像（寬最多 320 px 的 WebP；瀏覽器不能存 WebP 時是 PNG），base64url。
 * 讀回時：sheet 要有角色卡的結構（isSheetShaped），照存檔的規則整理（sanitizeSheet）後夾在表單的範圍內（limitSheet），換新的 id；
 * 頭像放進資產庫、裁切範圍是整張。version 比本站新時照讀並提醒（newer）。
 * 讀不到時分成：沒有資料、資料壞掉（有本站的關鍵字但讀不出來、結構不對）、別的工具的格式（原作的 `TRPGChar`）。
 */
import { readPngText, setPngText } from '@/core/encode';
import { fromBase64Url, toBase64Url } from '@/core/share';
import { DATA_VERSION, isSheetShaped, limitSheet, type Sheet, sanitizeSheet } from './model';

export const EMBED_KEYWORD = 'trpg-toolkit';
export const EMBED_FORMAT = 'trpg-toolkit-coc-sheet';
/** 原作（TRPG_Char_Maker）嵌在 PNG 的 tEXt 關鍵字（格式是原作自己的，本站讀不了；D35） */
export const UPSTREAM_EMBED_KEYWORD = 'TRPGChar';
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

export type EmbedRead =
  | ({ kind: 'ok'; newer: boolean } & EmbeddedSheet)
  /** 沒有角色卡的資料 */
  | { kind: 'none' }
  /** 有本站的資料但讀不出來（壞掉、結構不對） */
  | { kind: 'broken' }
  /** 原作（TRPG_Char_Maker）的格式 */
  | { kind: 'foreign' };

/** PNG 裡文字 chunk（tEXt／zTXt／iTXt）的關鍵字（不解碼內容；壞掉的 chunk 也看得到關鍵字） */
export function pngTextKeywords(png: Uint8Array): string[] {
  const out: string[] = [];
  if (!isPngBytes(png)) return out;
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  for (let at = 8; at + 12 <= png.length; ) {
    const len = dv.getUint32(at);
    const type = String.fromCharCode(png[at + 4], png[at + 5], png[at + 6], png[at + 7]);
    if (type === 'IEND' || at + 12 + len > png.length) break;
    if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      const data = png.subarray(at + 8, at + 8 + len);
      const z = data.indexOf(0);
      if (z > 0) out.push(String.fromCharCode(...data.subarray(0, Math.min(z, 79))));
    }
    at += 12 + len;
  }
  return out;
}

/** 讀 PNG 裡嵌的角色卡（規格 3.13） */
export function inspectEmbeddedSheet(bytes: Uint8Array): EmbedRead {
  const keywords = pngTextKeywords(bytes);
  const text = readPngText(bytes, EMBED_KEYWORD);
  if (text === null) {
    if (keywords.includes(EMBED_KEYWORD)) return { kind: 'broken' };
    return keywords.includes(UPSTREAM_EMBED_KEYWORD) ? { kind: 'foreign' } : { kind: 'none' };
  }
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return { kind: 'broken' };
  }
  /* 同一個關鍵字的別的工具（例：token-maker 的棋子）：沒有角色卡的資料 */
  if (!isObj(d) || d.format !== EMBED_FORMAT) return { kind: 'none' };
  if (!isSheetShaped(d.sheet)) return { kind: 'broken' };
  const sheet = limitSheet(sanitizeSheet({ ...(d.sheet as object), portrait: null }));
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
  const newer = typeof d.version === 'number' && d.version > DATA_VERSION;
  return { kind: 'ok', sheet, portrait, newer };
}

/** 讀 PNG 裡嵌的角色卡；讀不到（沒有、壞掉、別的工具）時 null */
export function readEmbeddedSheet(bytes: Uint8Array): EmbeddedSheet | null {
  const r = inspectEmbeddedSheet(bytes);
  return r.kind === 'ok' ? { sheet: r.sheet, portrait: r.portrait } : null;
}

/** 檔頭是 PNG 嗎 */
export const isPngBytes = (u8: Uint8Array): boolean =>
  u8.length >= 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47;
