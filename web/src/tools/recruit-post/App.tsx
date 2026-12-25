/** 招團貼產生器。規格：docs/refactor/specs/recruit-post.md */

import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { polishFinish } from '@/core/polish';
import { X_POST_LIMIT, xPostLength } from '@/core/social';
import { Field, Section, Tabs, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { pictureSample, polishTab, usePictureDoc } from '@/ui/Polish';
import { SessionPickButton } from '@/ui/SessionPickButton';
import { recruitPicture } from './art';
import {
  assets,
  discordText,
  FIELDS,
  fillFrom,
  imageIds,
  type RecruitDoc,
  tool,
  xText,
} from './model';
import { S, SIZE_LABEL, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));

function InfoTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這個團" persistKey="recruit-post:info">
        <SessionPickButton
          fills="劇本名稱、主持人、系統、時間、時數"
          onPick={(s) => tool.edit((d) => fillFrom(d, s))}
        />
        <F.Text label="標籤" maxLength={16} {...F.on('head')} />
        <F.Text label="劇本名稱" maxLength={40} testId="recruit-title" {...F.on('title')} />
        <F.Text label="主持人" maxLength={30} {...F.on('gm')} />
        <F.Text label="簡介" rows={4} maxLength={200} {...F.on('intro')} />
      </Section>
      <Section title="資訊" persistKey="recruit-post:fields">
        {FIELDS.map(([id, label]) => (
          <F.Text
            key={id}
            label={label}
            maxLength={50}
            get={(d) => d.values[id]}
            set={(d, v) => {
              d.values[id] = v;
            }}
          />
        ))}
        <F.Text
          label="注意事項"
          hint="一行一項，最多 8 項。"
          rows={4}
          maxLength={200}
          {...F.on('notes')}
        />
        <F.Text label="主題標籤" maxLength={80} {...F.on('tags')} />
      </Section>
    </div>
  );
}
function LookTab() {
  const image = tool.use((d) => d.image);
  return (
    <Section title="畫面" persistKey="recruit-post:look">
      <F.Seg label="風格" columns={2} {...F.on('style')} options={opts(STYLE_LABEL)} />
      <F.Pick label="大小" {...F.on('size')} options={opts(SIZE_LABEL)} />
      <Field label="主視覺圖">
        <DocImage
          library="photo"
          assets={assets}
          value={image}
          maxSide={1800}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
      </Field>
      {image ? (
        <F.Slide label="圖片露出哪裡" unit="%" min={0} max={100} {...F.on('focus')} />
      ) : null}
    </Section>
  );
}

export function App() {
  const live = usePictureDoc(tool);
  const d: RecruitDoc = useDeferredValue(live);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const picture = useMemo(() => recruitPicture(d, bitmaps), [d, bitmaps]);
  const look = tool.use((v) => v.polish);
  const finish = useMemo(() => polishFinish(look), [look]);
  const sample = useMemo(() => pictureSample(picture), [picture]);
  const name = `招團-${d.title.trim() || S.name}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="info"
          items={[
            { value: 'info', label: '資訊', content: <InfoTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport
                    current={{ name, picture, finish }}
                    bundle={{
                      label: '三種大小各一張（ZIP）',
                      name,
                      build: () => ({
                        pictures: (['portrait', 'square', 'wide'] as const).map((size) => ({
                          name: `${name}-${SIZE_LABEL[size].slice(0, SIZE_LABEL[size].indexOf('（'))}`,
                          picture: recruitPicture({ ...d, size }, bitmaps),
                          finish,
                        })),
                      }),
                    }}
                  />
                  <TextOutputPanel title="Discord 的文字" text={discordText(d)} />
                  <TextOutputPanel
                    title="X 的文字"
                    text={xText(d)}
                    count={(t) => `${xPostLength(t)} / ${X_POST_LIMIT}`}
                    hint={
                      xPostLength(xText(d)) > X_POST_LIMIT
                        ? '超過一則的長度，要刪一些。'
                        : undefined
                    }
                  />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <PictureStage
          picture={picture}
          finish={finish}
          label="招團圖預覽"
          testId="recruit-canvas"
        />
      }
    />
  );
}
