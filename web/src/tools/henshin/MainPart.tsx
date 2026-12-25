/** 變身演出：剪影、緞帶、現身、亮出名字。規格：docs/refactor/specs/henshin.md */

import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { wearMagic } from '@/core/magic';
import { charmOptions } from '@/core/vector/charms';
import { DRESS_OPTIONS, HAIR_LABEL, HAIRS, WEAPON_LABEL, WEAPONS } from '@/core/vector/heroine';
import { Button, Field, Section, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MagicPickButton } from '@/ui/MagicPickButton';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { henshinClip, TITLE_FONT } from './draw';
import { assets, BACKDROPS, imageIds, SIZES, tool } from './model';
import { BACKDROP_LABEL, S, SIZE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function CastTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="立繪" persistKey="henshin:image">
        <MagicPickButton
          tool="henshin"
          fills="髮型、服裝、武器、顏色、象徵、名字與台詞"
          onPick={(m) =>
            tool.edit((d) => {
              wearMagic(d, m, { name: 16, title: 24 });
              if (m.phrase) d.shout = m.phrase.slice(0, 40);
            })
          }
        />
        <Field label="去背的立繪" hint="不放就用內建的小人。">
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
        {image ? null : (
          <>
            <F.Pick
              label="髮型"
              {...F.on('hair')}
              options={HAIRS.map((v) => ({ value: v, label: HAIR_LABEL[v] }))}
            />
            <F.Color label="髮色" {...F.on('hairColor')} />
            <F.Pick label="服裝" {...F.on('dress')} options={DRESS_OPTIONS} />
            <F.Pick
              label="武器"
              {...F.on('weapon')}
              options={WEAPONS.map((v) => ({ value: v, label: WEAPON_LABEL[v] }))}
            />
          </>
        )}
        <F.Slide label="人物大小" min={40} max={220} unit="%" {...F.on('scale')} />
        <F.Slide label="上下位置" min={-60} max={60} unit="%" {...F.on('offset')} />
      </Section>
      <Section title="文字" persistKey="henshin:text">
        <F.Text label="開頭的台詞" maxLength={40} {...F.on('shout')} />
        <F.Text label="稱號" maxLength={24} {...F.on('title')} />
        <F.Text label="名字" maxLength={16} {...F.on('name')} />
      </Section>
    </div>
  );
}
function ShowTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="顏色與象徵" persistKey="henshin:look">
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <F.Color label="主色" {...F.on('main')} />
        <F.Color label="配色" {...F.on('sub')} />
        <F.Seg
          label="背景"
          hint="透明的可以疊在自己的場景上。"
          {...F.on('backdrop')}
          options={BACKDROPS.map((v) => ({ value: v, label: BACKDROP_LABEL[v] }))}
        />
      </Section>
      <Section title="動作" persistKey="henshin:motion">
        <F.Slide label="全長" min={4} max={12} unit="秒" {...F.on('seconds')} />
        <F.Slide label="緞帶" min={0} max={5} unit="條" {...F.on('ribbons')} />
        <F.Slide label="亮晶晶" min={0} max={200} unit="%" {...F.on('sparkle')} />
        <F.Switch label="剪影轉圈" {...F.on('spin')} />
        <F.Switch label="閃白" hint="怕閃光的人在場時關掉。" {...F.on('flash')} />
        <F.Pick
          label="尺寸"
          {...F.on('size')}
          options={SIZES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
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
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const fonts = usePictureFonts([[TITLE_FONT, 400]], `${d.shout}${d.title}${d.name}`);
  const image = (d.image && bitmaps.get(d.image.id)) || null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 變了要重畫
  const raw = useMemo(() => henshinClip(d, image), [d, image, fonts]);
  const clip = usePolishedClip(
    raw,
    tool.use((v) => v.polish),
  );
  const sample = useMemo(() => clipSample(raw), [raw]);
  const playback = useClipPlayback(clip, 1.5);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="cast"
          items={[
            { value: 'cast', label: '角色', content: <CastTab /> },
            { value: 'show', label: '演出', content: <ShowTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${d.name.trim() || d.title.trim() || '魔法少女'}`}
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
        /* 整個畫面的動畫，不是一張紙 */
        <PictureMotionStage
          clip={clip}
          playback={playback}
          label={`${S.name}預覽`}
          testId="henshin-canvas"
          surface="plain"
          defaultBackground={{ kind: 'dark' }}
        />
      }
    />
  );
}
