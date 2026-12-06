/**
 * 分享連結（2026-12-05，規格 F87、3.15；原作 TRPG_Char_Maker 把角色壓縮放進網址，本站用共用的 `@/core/share`）：
 * 目前的角色卡放進網址的 `#c=…`（deflate 壓縮的 JSON `{ v: 1, d: { version: 資料版本, sheet: 角色卡 } }`，不經過伺服器）。
 * - 放進去的角色卡：頭像拿掉（放不進網址）；技能、武器、成長紀錄的 id 換成短的（s0、w0…），連結比較短。
 * - 讀回：網址是任何人都能編的輸入：要有角色卡的結構（isSheetShaped），照存檔的規則整理（sanitizeSheet）後夾在表單的範圍內
 *   （limitSheet），id 全部換新；太長（8,000 字以上）、解開超過 256 KB、連結格式的版本不符、壞掉時當成讀不出來。
 *   資料版本比本站新時照讀並提醒（newer）。
 */
import { encodeShareHash, readShareHash } from '@/core/share';
import {
  DATA_VERSION,
  isSheetShaped,
  limitSheet,
  nid,
  reidSheet,
  type Sheet,
  sanitizeSheet,
} from './model';

export const SHARE_KEY = 'c';
export const SHARE_VERSION = 1;
export const SHARE_MAX_LENGTH = 8000;
export const SHARE_MAX_BYTES = 256 * 1024;

/** 放進連結的角色卡（頭像拿掉、id 換短） */
export function toSharePayload(sheet: Sheet): Sheet {
  return { ...reidSheet(sheet, (p, i) => `${p}${i}`), id: 'c0', portrait: null };
}

/** 角色卡 → `#c=…`（含 #） */
export const encodeShare = (sheet: Sheet): string =>
  encodeShareHash(
    { version: DATA_VERSION, sheet: toSharePayload(sheet) },
    { version: SHARE_VERSION, key: SHARE_KEY },
  );

/** 完整的分享網址（base 的 # 換掉） */
export function shareUrlFor(sheet: Sheet, base: string): string {
  const u = new URL(base);
  u.hash = encodeShare(sheet).slice(1);
  return u.toString();
}

export type ShareRead = 'none' | 'broken' | { sheet: Sheet; newer: boolean };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 網址的 # → 連結裡的角色卡（沒有：'none'；讀不出來：'broken'）；id 全部換新 */
export function readShare(hash: string): ShareRead {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!new URLSearchParams(h).has(SHARE_KEY)) return 'none';
  const raw = readShareHash(hash, {
    version: SHARE_VERSION,
    key: SHARE_KEY,
    maxLength: SHARE_MAX_LENGTH,
    maxBytes: SHARE_MAX_BYTES,
  });
  if (!isObj(raw) || !isSheetShaped(raw.sheet)) return 'broken';
  const sheet = limitSheet(sanitizeSheet({ ...(raw.sheet as object), portrait: null }));
  const newer = typeof raw.version === 'number' && raw.version > DATA_VERSION;
  return { sheet: { ...reidSheet(sheet), id: nid('c') }, newer };
}
