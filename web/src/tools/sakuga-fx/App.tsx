/** 作畫特效：爆炸、火焰、斬擊、魔法陣……像手繪動畫的透明特效與場面轉換。規格：docs/refactor/specs/sakuga-fx.md */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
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
import { PictureHandles } from '@/ui/PictureHandles';
import { type PictureClip, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { paintScenes } from './draw';
import { EffectTab } from './EffectTab';
import { FrameTab } from './FrameTab';
import { LayerTab } from './LayerTab';
import { LookTab } from './LookTab';
import { celsOf, layerOf, posterFrame, titleOf, tool } from './model';
import { CoverNote, OutputTab } from './OutputTab';
import type { Focus } from './shared';
import { S } from './strings';

const NO_FRAME = { width: 1, height: 1, items: [] };
export function App() {
  const now = tool.use((v) => v);
  const d = useDeferredValue(now);
  const [picked, setPicked] = useState(0);
  const [scenes, setScenes] = useState(true);
  const focus: Focus = { id: layerOf(now, picked).id, set: setPicked };
  const cels = useMemo(() => celsOf(d), [d]);
  const clip = useMemo((): PictureClip => {
    const paint = celPainter(cels, d.width, d.height);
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
  }, [cels, d.width, d.height]);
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
  const half = d.height / 2;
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
                onValueChange={(v) => setPicked(Number(v))}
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
            <PictureHandles
              label="特效的位置"
              width={d.width}
              height={d.height}
              items={now.layers
                .filter((l) => !isWipe(l.recipe.effect) && l.recipe.effect !== 'lines')
                .map((l) => ({
                  id: String(l.id),
                  label: `移動：${effectName(l.recipe.effect)}`,
                  x: d.width / 2 + l.x * half,
                  y: half - l.y * half,
                  w: half * 0.7 * l.scale,
                  h: half * 0.7 * l.scale,
                }))}
              selectedId={now.layers.length > 1 ? String(focus.id) : null}
              onSelect={(v) => setPicked(Number(v))}
              onMove={(id, x, y) =>
                tool.edit((v) => {
                  const l = layerOf(v, Number(id));
                  l.x = Math.round(((x - v.width / 2) / (v.height / 2)) * 100) / 100;
                  l.y = Math.round((1 - y / (v.height / 2)) * 100) / 100;
                })
              }
              gesture={tool.gesture}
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
