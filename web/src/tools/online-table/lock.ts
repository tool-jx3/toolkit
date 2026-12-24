import { sha256Hex } from '@/core/files';

/** 房間密碼只存雜湊：備份檔、房間檔裡看不到密碼 */
export const hashLock = (base: string, pass: string): Promise<string> =>
  sha256Hex(new TextEncoder().encode(`online-table:${base}:${pass}`));
