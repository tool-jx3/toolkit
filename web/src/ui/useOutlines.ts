import { useEffect, useState } from 'react';
import type { FontValue } from '@/core/fonts';
import { loadOutlines, type OutlineBook } from '@/core/fonts/outline';

/** 載入這些字的外框；換字、換字型時舊的先留著，畫面才不會閃 */
export function useOutlines(
  font: FontValue,
  chars: string,
): { book: OutlineBook | null; loading: boolean } {
  const [state, setState] = useState<{ key: string; book: OutlineBook } | null>(null);
  const key = JSON.stringify([font, [...chars].sort().join('')]);
  useEffect(() => {
    let live = true;
    const [f, text] = JSON.parse(key) as [FontValue, string];
    void loadOutlines(f, text).then((book) => {
      if (live) setState({ key, book });
    });
    return () => {
      live = false;
    };
  }, [key]);
  return { book: state?.book ?? null, loading: state?.key !== key };
}
