/** 書封製作：六種書的封面、書脊、立體與整張展開。規格：docs/refactor/specs/book-cover.md */

import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { type Cover, frontPicture, spinePicture, spreadPicture, standingPicture } from './art';
import { assets, type BookText, changeKind, imageIds, KINDS, type Kind, tool } from './model';
import { FIELDS, KIND_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const PHOTO: readonly Kind[] = ['novel', 'kids', 'magazine'];
const ROWS: Partial<Record<keyof BookText, number>> = { extra: 5, blurb: 6 };

function TextTab() {
  const kind = tool.use((d) => d.kind);
  return (
    <Section title="書" persistKey="book-cover:text">
      <F.Pick<Kind>
        label="種類"
        get={(d) => d.kind}
        set={changeKind}
        options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        testId="book-kind"
      />
      {(Object.entries(FIELDS[kind]) as [keyof BookText, string | null][]).map(([k, label]) =>
        label ? (
          <F.Text
            key={k}
            label={label}
            rows={ROWS[k]}
            maxLength={k === 'blurb' ? 400 : k === 'extra' ? 300 : 60}
            {...F.on(k)}
            testId={`book-${k}`}
          />
        ) : null,
      )}
    </Section>
  );
}
function LookTab() {
  const { kind, image, emblem } = usePictureDoc(tool);
  return (
    <Section title="樣子" persistKey="book-cover:look">
      {PHOTO.includes(kind) && (
        <Field label="封面的圖" hint="不放就用內建的風景。">
          <DocImage
            library="photo"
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
      <Field label="圖案">
        <EmblemPicker
          value={emblem}
          onChange={(v) =>
            tool.edit((d) => {
              if (v) d.emblem = v;
            })
          }
        />
      </Field>
      <F.Color label="底色" {...F.on('color')} />
      <F.Color label={kind === 'tome' ? '燙金的顏色' : '配色'} {...F.on('accent')} />
      <F.Slide label="書的厚度" min={24} max={260} unit="px" {...F.on('thick')} />
      <F.Slide label="多舊" min={0} max={100} unit="%" {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種風景與磨損
      </Button>
    </Section>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const tick = usePictureFonts(
    [[HAND_FONT, 400]],
    `${d.title}${d.sub}${d.author}${d.extra}${d.blurb}`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(() => {
    const b = PHOTO.includes(d.kind) && d.image ? bitmaps.get(d.image.id) : undefined;
    const img: Cover = b ? { source: b, width: b.width, height: b.height } : null;
    return [
      { value: 'standing', label: '立體', picture: () => standingPicture(d, img) },
      { value: 'front', label: '封面', picture: () => frontPicture(d, img) },
      { value: 'spine', label: '書脊', picture: () => spinePicture(d) },
      { value: 'spread', label: '整張展開', picture: () => spreadPicture(d, img) },
    ];
  }, [d, bitmaps, tick]);
  const spread = views[3]!;
  const mm = (px: number) => px / 6;
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="book"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      output={
        <PicturePdfButton
          label="整張展開（PDF，封面 15 × 21 公分）"
          name={`${d.title.trim() || S.name}-整張展開`}
          size={{ width: mm(1800 + d.thick), height: mm(1260) }}
          build={() => [{ picture: spread.picture() }]}
        />
      }
    />
  );
}
