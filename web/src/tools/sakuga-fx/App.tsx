/** 作畫特效：爆炸、火焰、斬擊、魔法陣……像手繪動畫的透明特效與場面轉換。規格：docs/refactor/specs/sakuga-fx.md */
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  celPainter,
  effectName,
  FPS,
  isWipe,
  loops,
  sakugaRenderer,
  totalFrames,
} from '@/core/sakugafx';
import { Field, Notice, Select, Tabs, Toggle } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { LayoutCanvas } from '@/ui/LayoutCanvas';
import { type PictureClip, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { paintScenes } from './draw';
import { EffectTab } from './EffectTab';
import { FrameTab } from './FrameTab';
import { LayerTab } from './LayerTab';
import { LookTab } from './LookTab';
import {
  BOX,
  boxOf,
  celsOf,
  layerOf,
  MAX_SCALE,
  MIN_SCALE,
  placeLayer,
  posterFrame,
  titleOf,
  tool,
} from './model';
import { CoverNote, OutputTab } from './OutputTab';
import type { Focus } from './shared';
import { S } from './strings';

const NO_FRAME = { width: 1, height: 1, items: [] };
export function App() {
  const now = tool.use((v) => v);
  const d = useDeferredValue(now);
  const [picked, setPicked] = useState(0);
  const [scenes, setScenes] = useState(true);
  /* 預覽上的框：只有一層時點了才出現，不擋著看 */
  const [framed, setFramed] = useState<boolean | null>(null);
  const focus: Focus = {
    id: layerOf(now, picked).id,
    set: (id) => {
      setPicked(id);
      setFramed(null);
    },
  };
  const cels = useMemo(() => celsOf(d), [d]);
  const clipOf = useCallback(
    (only?: number): PictureClip => {
      const paint = celPainter(cels, d.width, d.height, only);
      const loop = loops(cels);
      /* 只播一次的最後多一格空的：播完停在最後一格時，畫面上不會留著殘渣 */
      const total = totalFrames(cels) + (loop ? 0 : 1);
      return {
        width: d.width,
        height: d.height,
        duration: total / FPS,
        loop,
        frame: () => NO_FRAME,
        render: (ctx, t) => paint(ctx, Math.min(total - 1, Math.floor(t * FPS + 1e-4))),
      };
    },
    [cels, d.width, d.height],
  );
  const clip = useMemo(() => clipOf(), [clipOf]);
  /* 每一層分開存：一樣大、一樣長，疊回去就是原本的樣子 */
  const parts = useMemo(
    () =>
      cels.map((c, i) => ({
        name: `${S.name}-${i + 1}-${effectName(c.recipe.effect)}`,
        clip: clipOf(i),
      })),
    [cels, clipOf],
  );
  const wiping = cels.some((c) => isWipe(c.recipe.effect));
  /* 場景只墊在預覽裡，匯出的還是透明的 */
  const shown = useMemo(
    (): PictureClip =>
      wiping && scenes
        ? {
            ...clip,
            render: (ctx, t) => {
              paintScenes(ctx, cels, Math.floor(t * FPS + 1e-4), clip.width, clip.height);
              clip.render!(ctx, t);
            },
          }
        : clip,
    [clip, cels, wiping, scenes],
  );
  const playback = useClipPlayback(clip, clip.loop ? 0 : 0.5);
  /* 停住的時候換成比較短的特效：不要停在播完以後的空白 */
  const { clock, onTimeChange } = playback;
  const playing = useRef(playback.playing);
  playing.current = playback.playing;
  useEffect(() => {
    /* 只在特效換了的時候看；自己把時間軸拖到最後不算 */
    if (!clip.loop && !playing.current && clock.time > clip.duration - 1.5 / FPS)
      onTimeChange(posterFrame(cels) / FPS);
  }, [cels, clip, clock, onTimeChange]);
  const title = titleOf(cels);
  const moved = useRef(false);
  const front = [...now.layers].reverse();
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <>
          {now.layers.length > 1 && (
            <Field label="正在調整">
              <Select<string>
                value={String(focus.id)}
                onValueChange={(v) => focus.set(Number(v))}
                options={front.map((l, i) => ({
                  value: String(l.id),
                  label: `${now.layers.length - i}. ${effectName(l.recipe.effect)}`,
                }))}
              />
            </Field>
          )}
          <Tabs
            aria-label="設定分類"
            defaultValue="effect"
            items={[
              { value: 'effect', label: '特效', content: <EffectTab focus={focus} /> },
              { value: 'look', label: '樣子', content: <LookTab focus={focus} /> },
              { value: 'layers', label: '疊加', content: <LayerTab focus={focus} /> },
              { value: 'frame', label: '畫面', content: <FrameTab focus={focus} /> },
              {
                value: 'output',
                label: '匯出',
                content: (
                  <OutputTab
                    cels={cels}
                    clip={clip}
                    parts={parts}
                    name={`${S.name}-${title}`}
                    playback={playback}
                  />
                ),
              },
            ]}
          />
        </>
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {sakugaRenderer() ? null : (
            <Notice tone="danger">
              這個瀏覽器不能用 WebGL2，畫不出特效。請更新瀏覽器，或打開「硬體加速」再試一次。
            </Notice>
          )}
          <PictureMotionStage
            clip={shown}
            playback={playback}
            label={`${S.name}：${title}`}
            testId="fx-canvas"
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
          >
            <LayoutCanvas
              width={d.width}
              height={d.height}
              aria-label="特效的位置"
              stickers={now.layers
                .filter((l) => !isWipe(l.recipe.effect) && l.recipe.effect !== 'lines')
                .map((l) => ({
                  id: String(l.id),
                  label: effectName(l.recipe.effect),
                  placement: boxOf(l, d.width, d.height),
                }))}
              selectedSticker={(framed ?? now.layers.length > 1) ? String(focus.id) : null}
              onSelectSticker={(v) => {
                if (v) setPicked(Number(v));
                setFramed(v !== null);
              }}
              stickerGestures
              stickerRange={{ min: d.height * BOX * MIN_SCALE, max: d.height * BOX * MAX_SCALE }}
              onStickerChange={(id, p, phase) => {
                const place = () =>
                  tool.edit((v) => placeLayer(layerOf(v, Number(id)), p, v.width, v.height));
                if (phase === 'start') {
                  moved.current = false;
                  tool.gesture.begin();
                } else if (phase === 'end') {
                  /* 只是點一下的不動它 */
                  if (moved.current) place();
                  tool.gesture.commit();
                } else {
                  moved.current = true;
                  place();
                }
              }}
            />
          </PictureMotionStage>
          {wiping && (
            <>
              <CoverNote cels={cels} />
              <Field label="預覽墊上兩個場景" hint="只在這裡看，不會存進匯出的圖。" layout="inline">
                <Toggle checked={scenes} onCheckedChange={setScenes} />
              </Field>
            </>
          )}
        </div>
      }
    />
  );
}
