/** 中文電碼本（Unihan 的 kTaiwanTelegraph、kMainlandTelegraph；約 58 KB，用到時才載入） */
import { useEffect, useState } from 'react';
import type { TelegraphBook } from './ciphers';

const EMPTY = '　';

export function telegraphBook(
  table: string,
): TelegraphBook & { neighbors(code: string): string[] } {
  const chars = [...table];
  const index = new Map<string, string>();
  chars.forEach((c, i) => {
    if (c !== EMPTY) index.set(c, String(i).padStart(4, '0'));
  });
  const char = (code: string) => {
    const c = chars[Number(code)];
    return c && c !== EMPTY ? c : undefined;
  };
  return {
    code: (c) => index.get(c),
    char,
    /** 前後相鄰、有字的電碼（對照表混進別的字用） */
    neighbors(code) {
      const n = Number(code);
      return [n - 3, n - 2, n - 1, n + 1, n + 2, n + 3]
        .filter((i) => i >= 0 && i < chars.length)
        .map((i) => String(i).padStart(4, '0'))
        .filter((c) => char(c));
    },
  };
}
export type LoadedBook = ReturnType<typeof telegraphBook>;

export async function loadBook(which: 'tw' | 'cn'): Promise<LoadedBook> {
  const data = (await import('./telegraph.json')).default;
  return telegraphBook(data[which]);
}

/** 需要時載入電碼本；failed＝下載失敗 */
export function useTelegraph(on: boolean, which: 'tw' | 'cn') {
  const [state, setState] = useState<{ which: string; book: LoadedBook | null; failed: boolean }>({
    which: '',
    book: null,
    failed: false,
  });
  useEffect(() => {
    if (!on) return;
    let live = true;
    loadBook(which).then(
      (book) => live && setState({ which, book, failed: false }),
      () => live && setState({ which, book: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [on, which]);
  return on && state.which === which ? state : { book: null, failed: false };
}
