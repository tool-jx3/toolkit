/** 必殺技演出：魔法陣、集氣、發射、亮出招式名。規格：docs/refactor/specs/finisher.md */

import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { charmOptions } from '@/core/vector/charms';
import { DRESS_OPTIONS, HAIR_LABEL, HAIRS, WEAPON_LABEL, WEAPONS } from '@/core/vector/heroine';
import { Button, Field, Section, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { finisherClip, TITLE_FONT } from './draw';
import { AIMS, assets, BACKDROPS, CASTERS, imageIds, KINDS, SIZES, tool } from './model';
import { AIM_LABEL, BACKDROP_LABEL, CASTER_LABEL, KIND_LABEL, S, SIZE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function MoveTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="招式" persistKey="finisher:move">
        <F.Seg label="種類" columns={3} {...F.on('kind')} options={opts(KINDS, KIND_LABEL)} />
        <F.Seg label="方向" {...F.on('aim')} options={opts(AIMS, AIM_LABEL)} />
        <F.Text label="招式名" maxLength={16} testId="finisher-name" {...F.on('name')} />
        <F.Text label="英文" maxLength={32} {...F.on('english')} />
        <F.Text label="集氣時喊的話" maxLength={40} {...F.on('shout')} />
      </Section>
      <Section title="顏色與象徵" persistKey="finisher:look">
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <F.Color label="主色" {...F.on('main')} />
        <F.Color label="配色" {...F.on('sub')} />
        <F.Seg
          label="背景"
          hint="透明的可以疊在自己的場景上。"
          {...F.on('backdrop')}
          options={opts(BACKDROPS, BACKDROP_LABEL)}
        />
      </Section>
    </div>
  );
}
function CastTab() {
  const caster = tool.use((d) => d.caster);
  const image = tool.use((d) => d.image);
  return (
    <Section title="角色" persistKey="finisher:cast">
      <F.Seg label="誰放的" {...F.on('caster')} options={opts(CASTERS, CASTER_LABEL)} />
      {caster === 'image' && (
        <Field label="去背的立繪">
          <DocImage
            cutout
            assets={assets}
            value={image}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
      )}
      {caster === 'builtin' && (
        <>
          <F.Pick label="髮型" {...F.on('hair')} options={opts(HAIRS, HAIR_LABEL)} />
          <F.Color label="髮色" {...F.on('hairColor')} />
          <F.Pick label="服裝" {...F.on('dress')} options={DRESS_OPTIONS} />
          <F.Pick label="武器" {...F.on('weapon')} options={opts(WEAPONS, WEAPON_LABEL)} />
        </>
      )}
      {caster !== 'none' && (
        <F.Slide label="人物大小" min={40} max={220} unit="%" {...F.on('scale')} />
      )}
    </Section>
  );
}
function MotionTab() {
  return (
    <Section title="動作" persistKey="finisher:motion">
      <F.Slide label="全長" min={3} max={10} unit="秒" {...F.on('seconds')} />
      <F.Slide label="威力" min={40} max={200} unit="%" {...F.on('power')} />
      <F.Slide label="魔法陣" min={1} max={4} unit="個" {...F.on('circles')} />
      <F.Switch label="畫面震動" {...F.on('shake')} />
      <F.Switch label="閃白" hint="怕閃光的人在場時關掉。" {...F.on('flash')} />
      <F.Pick label="尺寸" {...F.on('size')} options={opts(SIZES, SIZE_LABEL)} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種排法
      </Button>
    </Section>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const fonts = usePictureFonts([[TITLE_FONT, 400]], `${d.shout}${d.name}${d.english}`);
  const image = (d.image && bitmaps.get(d.image.id)) || null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 變了要重畫
  const raw = useMemo(() => finisherClip(d, image), [d, image, fonts]);
  const clip = usePolishedClip(
    raw,
    tool.use((v) => v.polish),
  );
  const sample = useMemo(() => clipSample(raw), [raw]);
  const playback = useClipPlayback(clip, 1.2);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="move"
          items={[
            { value: 'move', label: '招式', content: <MoveTab /> },
            { value: 'cast', label: '角色', content: <CastTab /> },
            { value: 'motion', label: '動作', content: <MotionTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${d.name.trim() || KIND_LABEL[d.kind]}`}
                  playback={playback}
                  format="webp"
                  plays={1}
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
          label={`${S.name}預覽`}
          testId="finisher-canvas"
          surface="plain"
          defaultBackground={{ kind: 'dark' }}
        />
      }
    />
  );
}
