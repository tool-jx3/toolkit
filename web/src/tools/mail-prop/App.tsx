/** 明信片與電報：明信片、信封、電報，郵票與郵戳。規格：docs/refactor/specs/mail-prop.md */
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import type { Bitmap } from '@/core/vector/kit';
import { HAND_FONT } from '@/core/vector/paper';
import { SCENES, TIMES } from '@/core/vector/scenery';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import {
  cardBackPicture,
  cardPicture,
  chineseBackPicture,
  chinesePicture,
  envelopeBackPicture,
  envelopePicture,
  telegramPicture,
} from './art';
import { assets, imageIds, KINDS, type MailDoc, PRESET, tool } from './model';
import { KIND_LABEL, S, SCENE_LABEL, TIME_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function TextTab() {
  const kind = tool.use((d) => d.kind);
  return (
    <Section title="內容" persistKey="mail-prop:text">
      <F.Pick
        label="種類"
        hint="換一種會換上整份範例。"
        get={(d) => d.kind}
        set={(d, v) => {
          Object.assign(d, PRESET[v], { kind: v });
        }}
        options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        testId="mail-kind"
      />
      <F.Text
        label={kind === 'telegram' ? '致' : '收件人'}
        rows={kind === 'chinese' ? 2 : 4}
        maxLength={200}
        testId="mail-to"
        {...F.on('to')}
      />
      {kind !== 'postcard' && <F.Text label="寄件人" rows={3} maxLength={200} {...F.on('from')} />}
      <F.Text
        label={kind === 'postcard' || kind === 'telegram' ? '寫什麼' : '背面寫的字'}
        rows={6}
        maxLength={500}
        testId="mail-message"
        {...F.on('message')}
      />
      {kind !== 'envelope' && (
        <F.Text
          label={
            kind === 'postcard' ? '風景上印的字' : kind === 'chinese' ? '郵遞區號' : '哪一間電報局'
          }
          maxLength={50}
          {...F.on('caption')}
        />
      )}
    </Section>
  );
}
function PostTab() {
  const { kind, stampEmblem, wax, stamps } = tool.use((d) => d);
  return (
    <Section title="郵票與郵戳" persistKey="mail-prop:post">
      {kind !== 'telegram' && (
        <>
          <F.Seg
            label="貼幾張郵票"
            get={(d) => String(d.stamps)}
            set={(d, v) => {
              d.stamps = Number(v);
            }}
            options={['0', '1', '2', '3'].map((v) => ({ value: v, label: v }))}
          />
          {stamps > 0 && (
            <>
              <Field label="郵票的圖">
                <EmblemPicker
                  value={stampEmblem}
                  onChange={(v) =>
                    tool.edit((d) => {
                      if (v) d.stampEmblem = v;
                    })
                  }
                />
              </Field>
              <F.Text label="郵票上的國名" maxLength={20} {...F.on('stampLand')} />
              <F.Text label="面額" maxLength={8} {...F.on('stampPrice')} />
            </>
          )}
        </>
      )}
      <F.Text label="郵戳的地點" maxLength={20} testId="mail-place" {...F.on('markPlace')} />
      <F.Text
        label={kind === 'telegram' ? '收到的時間' : '郵戳的日期'}
        maxLength={20}
        {...F.on('markDate')}
      />
      <F.Text
        label="另外蓋的章"
        hint={
          kind === 'envelope' ? '寫「航空」或 AIR MAIL 會加上斜紋的邊。' : '限時、查無此人、急電…'
        }
        maxLength={24}
        {...F.on('rubber')}
      />
      {(kind === 'envelope' || kind === 'chinese') && (
        <Field label="封口的火漆">
          <EmblemPicker
            value={wax}
            none="沒有"
            onChange={(v) =>
              tool.edit((d) => {
                d.wax = v;
              })
            }
          />
        </Field>
      )}
    </Section>
  );
}
function LookTab() {
  const { kind, image } = tool.use((d) => d);
  return (
    <Section title="樣子" persistKey="mail-prop:look">
      {kind === 'postcard' && (
        <>
          <Field label="自己的照片" hint="不放就用下面的風景。">
            <DocImage
              assets={assets}
              value={image}
              onChange={(v) =>
                tool.edit((d) => {
                  d.image = v;
                })
              }
            />
          </Field>
          {!image && (
            <>
              <F.Pick
                label="風景"
                {...F.on('scene')}
                options={SCENES.map((v) => ({ value: v, label: SCENE_LABEL[v] }))}
              />
              <F.Pick
                label="時間"
                {...F.on('time')}
                options={TIMES.map((v) => ({ value: v, label: TIME_LABEL[v] }))}
              />
            </>
          )}
        </>
      )}
      <F.Color label="紙" {...F.on('paper')} />
      <F.Color label="字" {...F.on('ink')} />
      <F.Color label="郵票、印章與框線" {...F.on('accent')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種風景與破損
      </Button>
    </Section>
  );
}
function viewsOf(d: MailDoc, img: Bitmap | null): PictureView[] {
  switch (d.kind) {
    case 'postcard':
      return [
        { value: 'front', label: '風景', picture: () => cardPicture(d, img) },
        { value: 'back', label: '寫字的那面', picture: () => cardBackPicture(d) },
      ];
    case 'envelope':
      return [
        { value: 'front', label: '正面', picture: () => envelopePicture(d) },
        { value: 'back', label: '背面', picture: () => envelopeBackPicture(d) },
      ];
    case 'chinese':
      return [
        { value: 'front', label: '正面', picture: () => chinesePicture(d) },
        { value: 'back', label: '背面', picture: () => chineseBackPicture(d) },
      ];
    case 'telegram':
      return [{ value: 'front', label: '電報', picture: () => telegramPicture(d) }];
  }
}
export function App() {
  const d: MailDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const tick = usePictureFonts(
    [[HAND_FONT, 400]],
    d.to + d.from + d.message + d.caption + d.markDate,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(() => {
    const b = d.image ? bitmaps.get(d.image.id) : undefined;
    return viewsOf(d, b ? { source: b, width: b.width, height: b.height } : null);
  }, [d, bitmaps, tick]);
  return (
    <PictureToolShell
      tool={tool}
      id="mail"
      name={S.name}
      title={`${KIND_LABEL[d.kind]}${d.markPlace.trim() ? `-${d.markPlace.trim()}` : ''}`}
      usage={S.usage}
      files={files}
      start="front"
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'post', label: '郵票', content: <PostTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
    />
  );
}
