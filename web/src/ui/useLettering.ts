/** 圖上用到復古招牌字（平頭粗線）時：載好字型再給畫圖的函式；text 空白或還沒載好時是 null。 */
import { useEffect, useState } from 'react';
import { type Lettering, loadLettering } from '@/core/lettering';

export function useLettering(text: string): Lettering | null {
  const [ready, setReady] = useState<Lettering | null>(null);
  const key = [...new Set(text)].sort().join('').trim();
  useEffect(() => {
    let live = true;
    if (!key) {
      setReady(null);
      return;
    }
    /* 換字時先留著舊的：舊的沒有新的字，那一行會先用一般的字型畫 */
    loadLettering(key).then(
      (l) => {
        if (live) setReady(l);
      },
      () => {
        if (live) setReady(null);
      },
    );
    return () => {
      live = false;
    };
  }, [key]);
  return ready;
}
