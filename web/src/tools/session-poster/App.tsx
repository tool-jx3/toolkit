/** 跑團海報：27 種整套的海報風格。規格：docs/refactor/specs/session-poster.md */
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import type { Bitmap } from '@/core/vector/kit';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { SessionPickButton } from '@/ui/SessionPickButton';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { charsOf, posterPicture, SIZES, styleOf } from './art';
import type { Colors } from './kit';
import { assets, fillFrom, imageIds, type PosterDoc, tool } from './model';
import { StyleChoice } from './StyleChoice';
import { COLOR_LABEL, PALETTE_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function TextTab() {
  const image = tool.use((d) => d.image);
  const emblem = tool.use((d) => d.emblem);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="文字" persistKey="session-poster:text">
        <SessionPickButton
          fills="劇本名、資訊、主持人"
          onPick={(s) => tool.edit((d) => fillFrom(d, s))}
        />
        <F.Text
          label="劇本名"
          hint="太長時會分成兩行；打空白可以自己決定在哪裡分。"
          maxLength={30}
          testId="poster-title"
          {...F.on('title')}
        />
        <F.Text label="英文名" maxLength={50} {...F.on('english')} />
        <F.Text label="一句話" maxLength={40} {...F.on('tagline')} />
        <F.Text
          label="時間、規則、人數…"
          hint="一行一件，最多 5 行。"
          rows={5}
          maxLength={200}
          testId="poster-info"
          {...F.on('info')}
        />
        <F.Text label="主持人" maxLength={30} {...F.on('credit')} />
      </Section>
      <Section title="主圖" persistKey="session-poster:image">
        <Field label="圖片" hint="會自動處理成那種風格的樣子。">
          <DocImage
            assets={assets}
            library="photo"
            value={image}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
        {image ? (
          <>
            <F.Slide label="放大" min={100} max={300} unit="%" {...F.on('zoom')} />
            <F.Slide label="左右位置" min={0} max={100} unit="%" {...F.on('focusX')} />
            <F.Slide label="上下位置" min={0} max={100} unit="%" {...F.on('focusY')} />
          </>
        ) : (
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
        )}
      </Section>
    </div>
  );
}
function StyleTab({ doc, image }: { doc: PosterDoc; image: Bitmap | null }) {
  const style = styleOf(tool.use((d) => d.style));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="風格" persistKey="session-poster:style">
        <StyleChoice doc={doc} image={image} />
        <p className="m-0 text-sm text-muted" data-testid="poster-note">
          {style.name}：{style.note}。
        </p>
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
      <Section title="顏色" persistKey="session-poster:color">
        <Field label="配色">
          <div className="flex flex-wrap gap-2">
            {style.palettes.map((list, i) => (
              <Button
                key={PALETTE_LABEL[i]}
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    d.colors = list;
                  })
                }
              >
                <span
                  className="flex overflow-hidden rounded-sm border border-border"
                  aria-hidden="true"
                >
                  {list.map((c, k) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: 顏色可以重複，位置就是它的身分
                    <span key={k} className="block h-3 w-2" style={{ background: c }} />
                  ))}
                </span>
                {PALETTE_LABEL[i]}
              </Button>
            ))}
          </div>
        </Field>
        {COLOR_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.colors[i]!}
            set={(d, v) => {
              d.colors = d.colors.map((c, k) => (k === i ? v : c)) as unknown as Colors;
            }}
          />
        ))}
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
  const fonts = usePictureFonts(styleOf(d.style).fonts, charsOf(d));
  const bitmap = (d.image && bitmaps.get(d.image.id)) || null;
  const image = useMemo(
    () => bitmap && { source: bitmap, width: bitmap.width, height: bitmap.height },
    [bitmap],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () =>
      SIZES.map((s) => ({
        value: s.value,
        label: s.label,
        picture: () => posterPicture(d, s.h, image),
      })),
    [d, image, fonts],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="poster"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'style', label: '風格', content: <StyleTab doc={d} image={image} /> },
      ]}
      views={views}
      output={
        <PicturePdfButton
          label="海報印成 A4（PDF）"
          name={`${d.title.trim() || S.name}-A4`}
          size={{ width: 210, height: 297 }}
          build={() => [
            { picture: posterPicture(d, SIZES[0].h, image), finish: POLISH.finish(d.polish) },
          ]}
          testId="poster-pdf"
        />
      }
    />
  );
}
