/**
 * 用密碼（號碼、答案）鎖起來的一段文字：瀏覽器內建的 Web Crypto。
 * 密碼 → PBKDF2-SHA256（預設 120,000 次，16 位元組的鹽）→ AES-GCM 256（12 位元組的 IV），把文字加密後放進互動 HTML；
 * 玩家輸入的密碼解得開才看得到。era-map-puzzle 的號碼鎖做出來，three-view、puzzle-sheet 一起用（2026-12-22 搬到共用層，參數與輸出不變）。
 *
 * **這只是演出，不是保密**：短的號碼、猜得到的詞一個一個試很快就試得出來。介面與說明要照實寫。
 *
 * `openSealed` 是自給自足的函式（不用到函式外面的任何東西），可以用 `toString()` 原樣放進互動 HTML：
 *
 * ```ts
 * const sealed = await sealText(code, ending);
 * const script = `(${mount.toString()})(root, ${scriptJson({ sealed })}, ${openSealed.toString()});`;
 * ```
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

/** 加密前的內容：版本與文字（JSON；解開後取 text） */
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

/** 有沒有 Web Crypto（沒有時不能上鎖） */
export const canSeal = (): boolean => !!globalThis.crypto?.subtle;

/**
 * 用密碼把文字鎖起來。`random` 給測試用（固定的鹽與 IV）；不給時用 crypto.getRandomValues。
 */
export async function sealText(
  code: string,
  text: string,
  {
    iterations = LOCK_ITERATIONS,
    random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)),
  }: { iterations?: number; random?: (n: number) => Uint8Array } = {},
): Promise<SealedText> {
  const subtle = globalThis.crypto.subtle;
  const salt = random(LOCK_SALT_BYTES);
  const iv = random(LOCK_IV_BYTES);
  const raw = await subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const body: SealedBody = { v: 1, text };
  const data = await subtle.encrypt(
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

/**
 * 用密碼解開；密碼不對（或內容被改過、沒有 Web Crypto）時回傳 null。
 * 自給自足：會用 `toString()` 放進互動 HTML，不可以用到函式外面的東西。
 */
export async function openSealed(code: string, sealed: SealedText): Promise<string | null> {
  const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  try {
    const subtle = globalThis.crypto.subtle;
    const raw = await subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, [
      'deriveKey',
    ]);
    const key = await subtle.deriveKey(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: bytes(sealed.salt),
        iterations: sealed.iterations,
      },
      raw,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt'],
    );
    const plain = await subtle.decrypt(
      { name: 'AES-GCM', iv: bytes(sealed.iv) },
      key,
      bytes(sealed.data),
    );
    const body = JSON.parse(new TextDecoder().decode(plain)) as Partial<SealedBody>;
    return typeof body.text === 'string' ? body.text : null;
  } catch {
    return null;
  }
}
