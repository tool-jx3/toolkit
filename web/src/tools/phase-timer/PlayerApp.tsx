/** 玩家視窗：只顯示主持人分頁送來的階段（BroadcastChannel，不經過網路） */
import { useEffect, useState } from 'react';
import { createMirrorView } from '@/core/mirror';
import { Button, UiProvider } from '@/ui';
import { Face } from './Face';
import { type PlayerState, TOOL_ID } from './model';
import { S } from './strings';

export function PlayerApp() {
  const [state, setState] = useState<PlayerState | null>(null);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    document.title = `${S.player.title}｜TRPG Toolkit`;
    const view = createMirrorView<PlayerState>(TOOL_ID, {
      state: (d) => {
        setState(d);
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
  return (
    <UiProvider>
      <main className="flex min-h-dvh flex-col bg-[#14161a] font-ui text-[#f3f1ea]">
        <h1 className="sr-only">{S.player.title}</h1>
        <div className="@container flex min-h-0 flex-1 flex-col [container-type:inline-size]">
          {state ? (
            <Face state={state} big />
          ) : (
            <p className="m-auto opacity-70">{S.player.waiting}</p>
          )}
        </div>
        <div className="flex items-center justify-center gap-3 p-3 text-sm">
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
