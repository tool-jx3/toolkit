/** 預覽：礦石的立體畫面（培育中的、圖鑑裡的、調整中的），或道具卡。 */
import { Minus, Orbit, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Picture } from '@/core/vector';
import { Button, IconButton, Notice, useToast } from '@/ui';
import { PictureStage } from '@/ui/DocToolShell';
import { Viewport3D } from '@/ui/Viewport3D';
import { cardPicture } from './card';
import { type GemEngine, gemEngine } from './engine';
import { shootCard } from './exporting';
import type { GemLook } from './look';
import { aspectOf, type GardenDoc, kindsOf, sceneOf, tool } from './model';
import { sceneryKit } from './scenery';
import {
  burstAt,
  getEngine,
  grow,
  growthOf,
  HOME,
  lease,
  patchView,
  setEngine,
  useView,
  viewNow,
} from './session';
import { crystalKit } from './solids';
import { SPECIES, speciesLook } from './species';
import { S } from './strings';

/** 自動轉一圈幾秒 */
const TURN_SECONDS = 24;
export const cardShown = (v: { tab: string; output: string }): boolean =>
  v.tab === 'card' || (v.tab === 'output' && v.output === 'card');

/** 現在要畫哪一顆、長到多少 */
export function useShown(): { look: GemLook | null; growth: number } {
  const { tab, plant, peek } = useView((s) => s.data);
  const gem = tool.use((d) => d.gem.look);
  const own = tool.use((d) => d.own);
  const planted = useMemo(() => {
    if (!plant) return null;
    const k = grow.grown(kindsOf(own), plant.seed, plant.feeds);
    return k ? { ...k.gem.look, seed: plant.roll } : null;
  }, [plant, own]);
  const peeked = useMemo(() => {
    const s = SPECIES.find((x) => x.id === peek);
    return s ? speciesLook(s) : null;
  }, [peek]);
  if (tab === 'grow') return { look: planted, growth: plant ? growthOf(plant) : 0 };
  if (tab === 'book' && peeked) return { look: peeked, growth: 1 };
  return { look: gem, growth: 1 };
}

/** 道具卡的圖：設定或角度變了，停一下再重拍 */
export function useCard(active: boolean): Picture {
  const d = tool.use((v) => v);
  const { gem, card, cardColor, maker } = d;
  const [shot, setShot] = useState<{ image: HTMLCanvasElement; card: GardenDoc['card'] } | null>(
    null,
  );
  const angle = useView((s) => s.data.look);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 光線、鏡頭與外觀變了都要重拍
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => {
      const e = getEngine();
      if (e) setShot({ image: shootCard(e, tool.now()), card: tool.now().card });
    }, 90);
    return () => window.clearTimeout(t);
  }, [active, d, angle]);
  return useMemo(
    () =>
      cardPicture({
        gem,
        style: card,
        color: cardColor,
        maker,
        image: shot?.card === card ? shot.image : null,
      }),
    [gem, card, cardColor, maker, shot],
  );
}

export function Preview({ card }: { card: Picture }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const toast = useToast();
  const [webgl, setWebgl] = useState(true);
  /* 顯示卡把畫布收走又還回來時，整個重做一次 */
  const [round, setRound] = useState(0);
  const { look, growth } = useShown();
  const scene = useMemo(() => sceneOf(d), [d]);
  const isCard = cardShown(view);
  const dirty = useRef(true);
  const grown = useRef(growth);
  const target = useRef(growth);
  target.current = growth;
  const hidden = useRef(isCard);
  hidden.current = isCard;
  const seconds = useRef(d.seconds);
  seconds.current = d.seconds;

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let engine: GemEngine;
    try {
      const kit = crystalKit();
      engine = gemEngine(el, kit, sceneryKit(kit));
    } catch {
      setWebgl(false);
      return;
    }
    setEngine(engine);
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', back);
    engine.setView(viewNow().look);
    engine.setScene(sceneOf(tool.now()));
    let size = { w: 2, h: 2 };
    let sharp = 1;
    /* 畫不動的裝置：動的時候畫粗一點，停下來再畫清楚 */
    let coarse = false;
    let resized = true;
    let touched = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k =
        Math.min(Math.min(2, window.devicePixelRatio || 1), 1400 / Math.max(r.width, r.height)) *
        sharp;
      size = { w: Math.max(2, Math.round(r.width * k)), h: Math.max(2, Math.round(r.height * k)) };
      resized = true;
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    let save = 0;
    const off = engine.orbit(() => {
      dirty.current = true;
      window.clearTimeout(save);
      save = window.setTimeout(() => patchView({ look: engine.getView() }), 250);
    });
    let raf = 0;
    let last = 0;
    let clock = 0;
    let spun = 0;
    let count = 0;
    let slow = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
      last = now;
      if (hidden.current || lease.busy) return;
      const v = viewNow();
      const burst = burstAt(now);
      if (v.animate) clock = (clock + dt / seconds.current) % 1;
      if (v.spin) spun = (spun + (dt * 360) / TURN_SECONDS) % 360;
      /* 長大與縮小慢慢來 */
      const gap = target.current - grown.current;
      if (Math.abs(gap) > 0.002) {
        grown.current =
          target.current < grown.current
            ? target.current
            : grown.current + gap * Math.min(1, dt * 3.2);
        dirty.current = true;
      } else grown.current = target.current;
      const busy = v.animate || v.spin || burst > 0;
      if (dirty.current) touched = now;
      const wish = coarse && (busy || now - touched < 300) ? 0.5 : 1;
      if (wish !== sharp) {
        sharp = wish;
        measure();
      }
      if (!(busy || dirty.current || resized)) return;
      dirty.current = false;
      resized = false;
      engine.resize(size.w, size.h);
      engine.setGrowth(grown.current);
      engine.setBurst(burst);
      engine.render(clock, spun);
      /* 畫不動的裝置：先降低細緻度，還是太慢就停住動畫 */
      if (dt > 0 && count >= 0 && ++count > 4) {
        slow += dt;
        if (count === 16) {
          const each = slow / 12;
          slow = 0;
          count = 0;
          if (each > 0.07 && !coarse) coarse = true;
          else if (each > 0.12) {
            count = -1;
            patchView({ animate: false, spin: false });
            toast({ title: S.slow });
          } else if (each < 0.05) count = -1;
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(save);
      off();
      watch.disconnect();
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', back);
      setEngine(null);
      engine.dispose();
    };
  }, [toast, round]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次外觀
  useEffect(() => {
    getEngine()?.setLook(look);
    /* 換一顆新的種子從頭長 */
    if (!look) grown.current = 0;
    dirty.current = true;
  }, [look, round]);
  useEffect(() => {
    getEngine()?.setScene(scene);
    dirty.current = true;
  }, [scene]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 這幾個變了要重畫一次
  useEffect(() => {
    dirty.current = true;
  }, [growth, isCard, view.look]);

  const change = useCallback((yaw: number, pitch: number, zoom: number) => {
    const e = getEngine();
    if (!e) return;
    const v = e.getView();
    const next = {
      yaw: v.yaw + yaw,
      pitch: Math.max(-8, Math.min(88, v.pitch + pitch)),
      zoom: Math.max(0.6, Math.min(5, v.zoom * zoom)),
    };
    e.setView(next);
    patchView({ look: next });
  }, []);
  const reset = () => {
    getEngine()?.setView(HOME);
    patchView({ look: HOME });
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ArrowLeft: () => change(-6, 0, 1),
      ArrowRight: () => change(6, 0, 1),
      ArrowUp: () => change(0, 5, 1),
      ArrowDown: () => change(0, -5, 1),
      '+': () => change(0, 0, 1.15),
      '=': () => change(0, 0, 1.15),
      '-': () => change(0, 0, 1 / 1.15),
      Home: reset,
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <>
      {isCard && (
        <PictureStage
          picture={card}
          label={`道具卡：${d.gem.name}`}
          testId="garden-card"
          maxViewportHeight="min(74dvh, 760px)"
        />
      )}
      {/* 道具卡的圖也是這個引擎拍的，所以只藏起來、不拿掉 */}
      <div className={isCard ? 'hidden' : undefined}>
        <Viewport3D
          canvasRef={canvas}
          aspect={aspectOf(d.aspect)}
          background={d.backdrop ? d.back2 : null}
          maxViewportHeight="min(74dvh, 760px)"
          canvasLabel={S.canvas}
          canvasProps={{
            tabIndex: 0,
            'data-testid': 'garden-canvas',
            onKeyDown: keys,
          }}
          toolbar={
            <>
              <Button
                size="sm"
                icon={view.animate ? <Pause /> : <Play />}
                onClick={() => patchView({ animate: !view.animate })}
              >
                {view.animate ? '停住動畫' : '播放動畫'}
              </Button>
              <Button
                size="sm"
                icon={<Orbit />}
                pressed={view.spin}
                onClick={() => patchView({ spin: !view.spin })}
              >
                自動轉
              </Button>
              <span className="flex-1" />
              <IconButton
                size="sm"
                label="拉遠"
                icon={<Minus />}
                onClick={() => change(0, 0, 0.8)}
              />
              <IconButton
                size="sm"
                label="拉近"
                icon={<Plus />}
                onClick={() => change(0, 0, 1.25)}
              />
              <IconButton size="sm" label="回到原本的角度" icon={<RotateCcw />} onClick={reset} />
            </>
          }
          footer={
            <p className="m-0 text-xs text-muted">
              拖曳轉動、滾輪或兩指縮放；鍵盤用方向鍵、＋、−。
            </p>
          }
        />
      </div>
    </>
  );
}
