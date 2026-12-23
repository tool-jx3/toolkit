/** 電視新聞畫面。規格：docs/refactor/specs/news-screen.md */
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { drawPicture } from '@/core/vector';
import { Field, Section, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { clipLength, newsBase, newsFinish, newsFrame } from './art';
import { assets, imageIds, type NewsDoc, tool } from './model';
import { H, W } from './scenes';
import { S, SCENE_LABEL, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));
/** 每種樣式原本的主色：換樣式時，沒自己改過的才跟著換 */
const ACCENT: Record<NewsDoc['style'], string> = {
  modern: '#c8141e',
  nineties: '#1f4fb0',
  mono: '#777777',
};

function TextTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="新聞" persistKey="news-screen:text">
        <F.Text label="頭條" maxLength={40} testId="news-headline" {...F.on('headline')} />
        <F.Text label="副標" maxLength={60} {...F.on('sub')} />
        <F.Text
          label="標籤"
          hint="快訊、獨家、更新…，不寫就不放。"
          maxLength={8}
          {...F.on('tag')}
        />
        <F.Text
          label="跑馬燈"
          hint="一行一則，不寫就沒有跑馬燈。"
          rows={4}
          maxLength={300}
          {...F.on('ticker')}
        />
      </Section>
      <Section title="角落的字" persistKey="news-screen:corner">
        <F.Text label="電視台" hint="請用虛構的名字。" maxLength={14} {...F.on('channel')} />
        <F.Text label="地點" maxLength={20} {...F.on('place')} />
        <F.Text label="時間" maxLength={16} {...F.on('time')} />
        <F.Switch label="直播" {...F.on('live')} />
      </Section>
    </div>
  );
}
function LookTab() {
  const image = tool.use((d) => d.image);
  return (
    <Section title="畫面" persistKey="news-screen:look">
      <F.Seg
        label="年代"
        get={(d) => d.style}
        set={(d, v) => {
          if (d.accent === ACCENT[d.style]) d.accent = ACCENT[v];
          d.style = v;
        }}
        options={opts(STYLE_LABEL)}
      />
      <Field label="照片" hint="不放就用下面的背景。">
        <DocImage
          library="photo"
          assets={assets}
          value={image}
          maxSide={1600}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
      </Field>
      {image ? null : (
        <F.Seg label="背景" columns={2} {...F.on('scene')} options={opts(SCENE_LABEL)} />
      )}
      <F.Color label="主色" {...F.on('accent')} />
      <F.Slide
        label="跑馬燈跑一輪"
        hint="越短越快，動畫的檔案也越小。"
        unit="秒"
        min={4}
        max={30}
        {...F.on('loop')}
      />
      <F.Slide label="收訊不良" unit="%" min={0} max={100} {...F.on('noise')} />
    </Section>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const clip = useMemo<PictureClip>(() => {
    const canvas = document.createElement('canvas');
    canvas.width = W * 1.5;
    canvas.height = H * 1.5;
    const c = canvas.getContext('2d');
    if (c) drawPicture(c, newsBase(d, bitmaps), 1.5);
    const frame = (t: number) => newsFrame(d, bitmaps, t, c ? canvas : null);
    return {
      width: W,
      height: H,
      duration: clipLength(d),
      loop: true,
      frame,
      render(ctx, t) {
        const k = ctx.getTransform().a;
        drawPicture(ctx, frame(t), k);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        newsFinish(ctx, d, t, k);
      },
    };
  }, [d, bitmaps]);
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
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`新聞-${d.headline.trim() || S.name}`}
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
          label="新聞畫面預覽"
          testId="news-canvas"
        />
      }
    />
  );
}
