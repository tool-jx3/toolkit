/** 遊戲標題畫面：標題選單、讀取進度、結局、遊戲結束。規格：docs/refactor/specs/title-screen.md */

import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { drawPicture } from '@/core/vector';
import type { Bitmap } from '@/core/vector/kit';
import { SCENE_OPTIONS, TIME_OPTIONS } from '@/core/vector/scenery';
import { Button, Field, Section, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { basePicture, makeThumbs, titleFrame } from './art';
import { applyPreset, assets, H, imageIds, LOOK_ACCENT, type TitleDoc, tool, W } from './model';
import { AIR_LABEL, KIND_LABEL, LIST_LABEL, LOOK_LABEL, linesOf, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));

function TextTab() {
  const { kind, list } = usePictureDoc(tool);
  const count = linesOf(list, 8).length;
  return (
    <Section title="畫面上的字" persistKey="title-screen:text">
      <F.Seg
        label="哪一種畫面"
        hint="換一種會換上整份範例。"
        columns={2}
        get={(d) => d.kind}
        set={applyPreset}
        options={opts(KIND_LABEL)}
      />
      <F.Text label="大字" maxLength={30} testId="title-head" {...F.on('head')} />
      {kind !== 'load' && (
        <F.Text
          label={kind === 'ending' ? '大字上面的字' : '大字下面的字'}
          maxLength={60}
          {...F.on('sub')}
        />
      )}
      <F.Text
        label={LIST_LABEL[kind]}
        hint={kind === 'load' ? '一行一格：「章節｜地點｜時間」，最多 6 格。' : '一行一個。'}
        rows={6}
        maxLength={500}
        testId="title-list"
        {...F.on('list')}
      />
      {kind !== 'ending' && (
        <F.Slide
          label="選到第幾個"
          hint="0 是都沒選。"
          min={0}
          max={Math.max(1, Math.min(8, count))}
          {...F.on('pick')}
        />
      )}
      <F.Text label="最下面的小字" maxLength={60} {...F.on('foot')} />
    </Section>
  );
}
function LookTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="樣子" persistKey="title-screen:look">
        <F.Pick
          label="風格"
          get={(d) => d.look}
          set={(d, v) => {
            if (d.accent === LOOK_ACCENT[d.look]) d.accent = LOOK_ACCENT[v];
            d.look = v;
          }}
          options={opts(LOOK_LABEL)}
          testId="title-look"
        />
        <F.Color label="主色" {...F.on('accent')} />
        <F.Pick label="飄著什麼" {...F.on('air')} options={opts(AIR_LABEL)} />
        <F.Switch label="從黑畫面淡入" {...F.on('fade')} />
        <F.Slide label="一輪幾秒" min={2} max={12} unit="秒" {...F.on('loop')} />
      </Section>
      <Section title="背景" persistKey="title-screen:back">
        <Field label="自己的圖" hint="不放就用下面的剪影。">
          <DocImage
            library="photo"
            assets={assets}
            value={image}
            maxSide={1920}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
        {!image && (
          <>
            <F.Pick label="地方" {...F.on('scene')} options={SCENE_OPTIONS} />
            <F.Pick label="時間" {...F.on('time')} options={TIME_OPTIONS} />
            <Button
              onClick={() =>
                tool.edit((d) => {
                  d.seed = (d.seed % 99999) + 1;
                })
              }
            >
              換一張背景
            </Button>
          </>
        )}
        <F.Slide label="背景壓暗" min={0} max={100} unit="%" {...F.on('dim')} />
      </Section>
    </div>
  );
}
/** 復古點陣：先縮到三分之一，再不平滑地放大 */
const PIXEL = 3;

export function App() {
  const d: TitleDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const b = d.image ? bitmaps.get(d.image.id) : undefined;
  const raw = useMemo<PictureClip>(() => {
    const img: Bitmap | null = b ? { source: b, width: b.width, height: b.height } : null;
    const canvas = document.createElement('canvas');
    canvas.width = W * 1.5;
    canvas.height = H * 1.5;
    const c = canvas.getContext('2d');
    if (c) drawPicture(c, basePicture(d, img), 1.5);
    const thumbs = makeThumbs(d);
    const frame = (t: number) => titleFrame(d, t, c ? canvas : null, thumbs);
    const small = document.createElement('canvas');
    small.width = Math.round(W / PIXEL);
    small.height = Math.round(H / PIXEL);
    const s = small.getContext('2d');
    return {
      width: W,
      height: H,
      duration: d.loop,
      loop: true,
      frame,
      render:
        d.look === 'retro' && s
          ? (ctx, t) => {
              drawPicture(s, frame(t), 1 / PIXEL);
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(small, 0, 0, W, H);
            }
          : undefined,
    };
  }, [d, b]);
  const clip = usePolishedClip(
    raw,
    tool.use((v) => v.polish),
  );
  const sample = useMemo(() => clipSample(raw), [raw]);
  const playback = useClipPlayback(clip);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="text"
          items={[
            { value: 'text', label: '文字', content: <TextTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${KIND_LABEL[d.kind]}-${d.head.trim() || S.name}`}
                  playback={playback}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label="遊戲畫面預覽"
          testId="title-canvas"
        />
      }
    />
  );
}
