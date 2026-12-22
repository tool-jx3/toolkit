/** 玩家視窗：只顯示主持人分頁送來的鐘（BroadcastChannel，不經過網路） */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createMirrorView } from '@/core/mirror';
import { drawPicture } from '@/core/vector';
import { Button, UiProvider } from '@/ui';
import { boardPicture } from './art';
import { type ClockDoc, normalize, TOOL_ID } from './model';
import { S } from './strings';

export function PlayerApp() {
  const [doc, setDoc] = useState<ClockDoc | null>(null);
  const [closed, setClosed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    document.title = `${S.player.title}｜TRPG Toolkit`;
    const view = createMirrorView<ClockDoc>(TOOL_ID, {
      state: (d) => {
        setDoc(normalize(d));
        setClosed(false);
      },
      closed: () => setClosed(true),
    });
    const onVis = () => {
      if (document.visibilityState === 'visible') view.ping();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      view.close();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  const picture = useMemo(() => (doc?.clocks.length ? boardPicture(doc, false) : null), [doc]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx && picture) drawPicture(ctx, picture, 1.5);
  }, [picture]);
  const label = doc?.clocks.map((c) => `${c.name || '鐘'} ${c.value} / ${c.size}`).join('、');
  return (
    <UiProvider>
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg p-4 text-fg font-ui">
        <h1 className="sr-only">{S.player.title}</h1>
        {picture ? (
          <canvas
            ref={canvas}
            width={Math.round(picture.width * 1.5)}
            height={Math.round(picture.height * 1.5)}
            role="img"
            aria-label={label}
            data-testid="clock-player"
            className="max-h-[calc(100dvh-5rem)] max-w-full object-contain"
          />
        ) : (
          <p className="text-muted">{doc ? S.player.empty : S.player.waiting}</p>
        )}
        <div className="flex items-center gap-3 text-sm text-muted">
          {closed ? <span role="status">{S.player.closed}</span> : null}
          <Button
            size="sm"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void document.documentElement.requestFullscreen?.().catch(() => {});
            }}
          >
            {S.player.full}
          </Button>
        </div>
      </main>
    </UiProvider>
  );
}
