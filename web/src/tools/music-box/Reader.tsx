/** 打開分享連結的畫面：整個視窗就是一個音樂盒 */
import { Loader2, Music } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ensureFont } from '@/core/fonts';
import { Button } from '@/ui';
import { bakePlayer, LID_FONT, mountInPage, playerCss } from './exporting';
import type { MusicBoxDoc } from './model';
import { S } from './strings';

const CSS = playerCss('#music-box-player');

export function Reader({ doc, onMake }: { doc: MusicBoxDoc; onMake: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(0);
  const [ready, setReady] = useState(false);
  const [wrong, setWrong] = useState('');
  const title = doc.title.trim() || S.name;
  useEffect(() => {
    const before = document.title;
    document.title = title;
    return () => {
      document.title = before;
    };
  }, [title]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const stop = new AbortController();
    let handle: { destroy(): void } | null = null;
    void (async () => {
      if (doc.lidText)
        await Promise.race([
          ensureFont(LID_FONT, 400, doc.lidText).catch(() => false),
          new Promise((r) => setTimeout(r, 4000)),
        ]);
      const config = await bakePlayer(
        doc,
        { lidImage: null, figureImage: null, font: LID_FONT, fonts: 0 },
        setRatio,
        stop.signal,
      );
      if (stop.signal.aborted) return;
      handle = mountInPage(el, config);
      setReady(true);
    })().catch((e: unknown) => {
      if (!stop.signal.aborted)
        setWrong(e instanceof Error ? e.message : '這個瀏覽器打不開音樂盒。');
    });
    return () => {
      stop.abort();
      handle?.destroy();
    };
  }, [doc]);
  return (
    <main className="fixed inset-0 bg-[#0c0d14] text-white" data-testid="box-reader">
      <h1 className="sr-only">{title}</h1>
      <style>{CSS}</style>
      <div id="music-box-player" ref={root} />
      {!ready && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
          role="status"
        >
          {wrong ? (
            <p className="m-0">{wrong}</p>
          ) : (
            <>
              <Loader2 className="size-8 animate-spin" aria-hidden />
              <p className="m-0">正在準備音樂盒… {Math.round(ratio * 100)}%</p>
            </>
          )}
        </div>
      )}
      <div className="absolute top-3 right-3 z-10">
        <Button size="sm" icon={<Music />} onClick={onMake} data-testid="make-own">
          做自己的音樂盒
        </Button>
      </div>
    </main>
  );
}
