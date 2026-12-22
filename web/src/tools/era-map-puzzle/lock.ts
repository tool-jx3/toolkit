/**
 * 玩家 HTML 的號碼鎖（規格 F100、3.13）：加密的做法在共用的 `@/core/interactive/seal`（2026-12-22 從這裡搬過去，three-view、puzzle-sheet 一起用），
 * 數值同原作：PBKDF2-SHA256 120,000 次、16 位元組的鹽、AES-GCM 256、12 位元組的 IV。
 *
 * **這只是演出，不是保密**：3～6 位數最多一百萬種，一個一個試很快就試得出來；HTML 裡也寫著位數。
 * 介面與匯出的說明都照實寫（S.unlock.notSecret）。
 *
 * 解密的那一份在 playerEngine.ts（放進 HTML 的自給自足函式，不能 import 這裡）；這裡的 openSealed 給單元測試與工具自己用，
 * 兩份的參數必須相同（單元測試拿 sealText 加密、用引擎的解密流程解）。
 */
export {
  canSeal,
  fromBase64,
  LOCK_ITERATIONS,
  LOCK_IV_BYTES,
  LOCK_SALT_BYTES,
  openSealed,
  type SealedText,
  sealText,
  toBase64,
} from '@/core/interactive/seal';
