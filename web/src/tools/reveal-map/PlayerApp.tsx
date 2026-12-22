/**
 * 玩家視窗（同一頁加 `#player` 打開）：整個視窗只有揭開的地圖，給投影、第二個螢幕、OBS 的視窗擷取。
 * 按鈕平常藏起來，滑鼠動一下或點一下才出現。只收 GM 的分頁送來的內容（scene.ts），這個視窗不讀作業與圖片庫。
 */
import { Expand, Maximize, Minimize } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createMirrorView, mirrorSupported } from '@/core/mirror';
import { cn, createPointerGesture, IconButton, UiProvider } from '@/ui';
import { TOOL_ID } from './model';
import { createPlayerScreen, type PlayerScreen } from './playerScreen';
import { PLAYER_TEXT as T } from './playerStrings';
import type { PlayerMessage } from './scene';

/** GM 的分頁重新整理時很快就接回來：過這麼久還沒有才提示 */
const CLOSED_NOTICE_MS = 5000;
const CONTROLS_MS = 2500;
/** 方向鍵一次移動多少（畫面 px） */
const KEY_PAN = 80;

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen?.();
  else void document.documentElement.requestFullscreen?.().catch(() => {});
}

export function PlayerApp() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<PlayerScreen | null>(null);
  const [status, setStatus] = useState<'waiting' | 'map' | 'black'>('waiting');
  const [free, setFree] = useState(false);
  const [closed, setClosed] = useState(false);
  const [full, setFull] = useState(false);
  const [controls, setControls] = useState(true);

  useEffect(() => {
    document.title = `${T.title}｜TRPG Toolkit`;
    const el = canvas.current;
    if (!el) return;
    const s = createPlayerScreen(el, {
      live: (showing, movable) => {
        setStatus(showing);
        setFree(movable);
      },
    });
    screen.current = s;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const view = createMirrorView<PlayerMessage>(
      TOOL_ID,
      {
        state: (d) => {
          clearTimeout(timer);
          setClosed(false);
          s.receive(d);
        },
        closed: () => {
          clearTimeout(timer);
          timer = setTimeout(() => setClosed(true), CLOSED_NOTICE_MS);
        },
      },
      { every: true },
    );
    const ro = new ResizeObserver(() => s.resize());
    ro.observe(el);
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
      document.removeEventListener('fullscreenchange', onFs);
      view.close();
      s.dispose();
      screen.current = null;
    };
  }, []);

  /* 自己移動：拖曳、兩指、滾輪、鍵盤 */
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const g = createPointerGesture();
    let step = { dx: 0, dy: 0, scale: 1 };
    const restart = () => {
      step = { dx: 0, dy: 0, scale: 1 };
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (g.down(e.pointerId, e.clientX, e.clientY)) restart();
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const m = g.move(e.pointerId, e.clientX, e.clientY);
      if (!m) return;
      screen.current?.panBy(m.dx - step.dx, m.dy - step.dy);
      if (m.kind === 'pinch') screen.current?.zoomAt(m.scale / step.scale, m.x, m.y);
      step = { dx: m.dx, dy: m.dy, scale: m.kind === 'pinch' ? m.scale : 1 };
    };
    const up = (e: PointerEvent) => {
      if (g.up(e.pointerId)) restart();
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || !screen.current?.canMove()) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 40 : 1;
      screen.current.zoomAt(1.16 ** (-(e.deltaY * unit) / 100), e.clientX, e.clientY);
    };
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = screen.current;
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [KEY_PAN, 0],
        ArrowRight: [-KEY_PAN, 0],
        ArrowUp: [0, KEY_PAN],
        ArrowDown: [0, -KEY_PAN],
      };
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      else if (e.key === '0') s?.fit();
      else if (e.key === '+' || e.key === '=') s?.zoomAt(1.25, innerWidth / 2, innerHeight / 2);
      else if (e.key === '-') s?.zoomAt(0.8, innerWidth / 2, innerHeight / 2);
      else if (arrows[e.key]) s?.panBy(...arrows[e.key]);
      else return;
      e.preventDefault();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
    };
  }, []);

  /* 按鈕：滑鼠動、點一下時出現，過一會兒藏起來（用鍵盤移到按鈕上時一直露著，見下面的 has-[:focus-visible]） */
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      setControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => setControls(false), CONTROLS_MS);
    };
    show();
    window.addEventListener('pointermove', show);
    window.addEventListener('pointerdown', show);
    window.addEventListener('focusin', show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', show);
      window.removeEventListener('pointerdown', show);
      window.removeEventListener('focusin', show);
    };
  }, []);

  const supported = mirrorSupported();
  return (
    <UiProvider>
      <main
        className={cn('fixed inset-0 overflow-hidden bg-black font-ui', !controls && 'cursor-none')}
        data-testid="player-view"
        data-status={status}
      >
        <canvas
          ref={canvas}
          className="block size-full touch-none"
          role="img"
          aria-label={T.title}
          data-testid="player-canvas"
        />
        {status === 'waiting' || !supported ? (
          <p
            className="absolute inset-0 m-0 flex items-center justify-center p-6 text-center text-lg text-white"
            role="status"
            data-testid="player-waiting"
          >
            {supported ? T.waiting : T.unsupported}
          </p>
        ) : null}
        {closed ? (
          <p
            className="absolute bottom-3 left-3 m-0 max-w-[min(28rem,calc(100vw-24px))] rounded-md bg-black/70 px-3 py-1.5 text-sm text-white"
            role="status"
            data-testid="player-closed"
          >
            {T.closed}
          </p>
        ) : null}
        <div
          className={cn(
            'absolute top-3 right-3 flex gap-2 transition-opacity duration-300 has-[:focus-visible]:opacity-100',
            controls ? 'opacity-100' : 'opacity-0',
          )}
        >
          {free ? (
            <IconButton label={T.fit} icon={<Expand />} onClick={() => screen.current?.fit()} />
          ) : null}
          <IconButton
            label={full ? T.exitFullscreen : T.fullscreen}
            icon={full ? <Minimize /> : <Maximize />}
            onClick={(e) => {
              toggleFullscreen();
              /* 用滑鼠按的：不要留著焦點，之後按 F 才不會讓按鈕一直露出來 */
              if (e.detail) e.currentTarget.blur();
            }}
          />
        </div>
      </main>
    </UiProvider>
  );
}
