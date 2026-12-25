/** 動畫標題卡：把跑團做成電視動畫。規格：docs/refactor/specs/anime-title.md */

import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { charmOptions } from '@/core/vector/charms';
import { DRESS_OPTIONS, HAIR_LABEL, HAIRS, WEAPON_LABEL, WEAPONS } from '@/core/vector/heroine';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { CARDS, cardPicture, FONTS } from './art';
import { advance, assets, imageIds, NUMBERINGS, STYLE_COLORS, STYLES, tool } from './model';
import { CARD_LABEL, NUMBERING_LABEL, S, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function TextTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="作品" persistKey="anime-title:work">
        <F.Text label="作品名" maxLength={20} testId="anime-title-name" {...F.on('title')} />
        <F.Text label="英文副題" maxLength={40} {...F.on('english')} />
      </Section>
      <Section title="這一話" persistKey="anime-title:now">
        <F.Num label="第幾話" min={1} max={999} {...F.on('episode')} />
        <F.Pick
          label="話數的寫法"
          {...F.on('numbering')}
          options={NUMBERINGS.map((v) => ({ value: v, label: NUMBERING_LABEL[v] }))}
        />
        <F.Text label="副標題" maxLength={30} testId="anime-subtitle" {...F.on('subtitle')} />
        <F.Text label="中場的話" maxLength={24} {...F.on('eyecatch')} />
      </Section>
      <Section title="下一話" persistKey="anime-title:next">
        <F.Text label="標題" maxLength={30} testId="anime-next" {...F.on('nextTitle')} />
        <F.Text label="預告" rows={5} maxLength={160} {...F.on('nextText')} />
        <Button data-testid="anime-advance" onClick={() => tool.edit(advance)}>
          這一話演完了
        </Button>
      </Section>
      <Section title="待續" persistKey="anime-title:end">
        <F.Text label="大字" maxLength={12} {...F.on('ending')} />
        <F.Text label="小字" maxLength={40} {...F.on('endText')} />
      </Section>
    </div>
  );
}
const COLOR_LABEL = ['主色', '配色', '點綴'] as const;
function LookTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="風格" persistKey="anime-title:style">
        <F.Seg
          label="風格"
          get={(d) => d.style}
          set={(d, v) => {
            d.style = v;
            d.colors = [...STYLE_COLORS[v]];
          }}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        {COLOR_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.colors[i]!}
            set={(d, v) => {
              d.colors[i] = v;
            }}
          />
        ))}
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種散落的位置
        </Button>
      </Section>
      <Section title="主角" persistKey="anime-title:cast">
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
        <F.Slide label="大小" min={40} max={220} unit="%" {...F.on('scale')} />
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
  const fonts = usePictureFonts(
    [FONTS[d.style]],
    `第零一二三四五六七八九十百話#Episode 0123456789下回預告？${d.title}${d.english}${d.subtitle}${d.eyecatch}${d.nextTitle}${d.nextText}${d.ending}${d.endText}`,
  );
  const bitmap = (d.image && bitmaps.get(d.image.id)) || null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(() => {
    const image = bitmap && { source: bitmap, width: bitmap.width, height: bitmap.height };
    return CARDS.map((id) => ({
      value: id,
      label: CARD_LABEL[id],
      picture: () => cardPicture(d, id, image),
    }));
  }, [d, bitmap, fonts]);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="anime"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'text', label: '文字', content: <TextTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
    />
  );
}
