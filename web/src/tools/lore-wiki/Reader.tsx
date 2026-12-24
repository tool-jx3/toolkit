/** 站內閱讀：和匯出的網頁用同一份程式（engine.ts），外框與導覽由站內的清單負責 */
import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { mountWiki, type WikiHandle } from './engine';
import { useImageUrls } from './images';
import type { WikiDoc } from './model';
import { everything, renderWiki } from './render';
import { wikiCss } from './themes';

export function Reader({
  id = 'lore-wiki-view',
  doc: live,
  route,
  onGo,
  onMissing,
}: {
  /** 同一頁有兩個時（別人傳來的頁）要不一樣 */
  id?: string;
  doc: WikiDoc;
  route: string;
  onGo: (route: string) => void;
  onMissing: (title: string) => void;
}) {
  const doc = useDeferredValue(live);
  const root = useRef<HTMLDivElement>(null);
  const handle = useRef<WikiHandle | null>(null);
  const { config, images } = useMemo(() => renderWiki(doc, everything), [doc]);
  const urls = useImageUrls(images);
  const css = useMemo(() => wikiCss(`#${id}`, doc), [id, doc]);
  /* 換頁、按缺頁都用最新的函式，不必重新掛上 */
  const now = useRef({ route, onGo, onMissing });
  now.current = { route, onGo, onMissing };
  useEffect(() => {
    const el = root.current;
    if (!el || !urls) return;
    const h = mountWiki(
      el,
      { ...config, images: urls, bare: true, start: now.current.route },
      {
        onGo: (r) => now.current.onGo(r),
        onMissing: (t) => now.current.onMissing(t),
      },
    );
    handle.current = h;
    return () => {
      handle.current = null;
      h.destroy();
    };
  }, [config, urls]);
  useEffect(() => handle.current?.go(route), [route]);
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border">
      <style>{css}</style>
      <div id={id} ref={root} data-testid="wiki" className="min-h-96" />
    </div>
  );
}
