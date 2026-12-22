/**
 * 互動 HTML 的鎖（瀏覽器內建的 Web Crypto；2026-12-22 從 era-map-puzzle 的 lock.ts 搬來共用，參數與輸出不變）：
 * 答案（號碼、解開的盤面…）→ PBKDF2-SHA256（120,000 次，16 位元組的鹽）→ AES-GCM 256（12 位元組的 IV），把文字加密後放進 HTML；
 * 玩家的答案解得開才看得到文字（數值同「ふたりの異時図」）。era-map-puzzle 的號碼鎖、puzzle-sheet 的「解開後的文字」用。
 *
 * **這只是演出，不是保密**：3～6 位數最多一百萬種，一個一個試很快就試得出來；HTML 裡也寫著位數。
 * 各工具的說明都要照實寫。
 *
 * 解密的那一份寫在各工具的玩家引擎裡（放進 HTML 的自給自足函式，不能 import 這裡）；這裡的 openSealed 給單元測試與工具自己用，
 * 兩份的參數必須相同（單元測試拿 sealText 加密、用引擎的解密流程解）。
 */

export const LOCK_ITERATIONS = 120_000;
export const LOCK_SALT_BYTES = 16;
export const LOCK_IV_BYTES = 12;

/** 放進 HTML 的加密內容（base64） */
export interface SealedText {
  salt: string;
  iv: string;
  data: string;
  iterations: number;
}

/** 加密前的內容：版本與文字（JSON；解開後由引擎取 text） */
interface SealedBody {
  v: 1;
  text: string;
}

export function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromBase64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function keyFor(code: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const subtle = globalThis.crypto.subtle;
  const raw = await subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** 有沒有 Web Crypto（沒有時不能上鎖） */
export const canSeal = (): boolean => !!globalThis.crypto?.subtle;

/**
 * 用答案把文字鎖起來。`random` 給測試用（固定的鹽與 IV）；不給時用 crypto.getRandomValues。
 */
export async function sealText(
  code: string,
  text: string,
  {
    iterations = LOCK_ITERATIONS,
    random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)),
  }: { iterations?: number; random?: (n: number) => Uint8Array } = {},
): Promise<SealedText> {
  const salt = random(LOCK_SALT_BYTES);
  const iv = random(LOCK_IV_BYTES);
  const key = await keyFor(code, salt, iterations);
  const body: SealedBody = { v: 1, text };
  const data = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    new TextEncoder().encode(JSON.stringify(body)),
  );
  return {
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(data)),
    iterations,
  };
}

/** 用答案解開；答案不對（或內容被改過）時回傳 null */
export async function openSealed(code: string, sealed: SealedText): Promise<string | null> {
  try {
    const key = await keyFor(code, fromBase64(sealed.salt), sealed.iterations);
    const plain = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(sealed.iv) as BufferSource },
      key,
      fromBase64(sealed.data) as BufferSource,
    );
    const body = JSON.parse(new TextDecoder().decode(plain)) as Partial<SealedBody>;
    return typeof body.text === 'string' ? body.text : null;
  } catch {
    return null;
  }
}
