/** 翻開的魔法書：書打開、光點飛起、咒文出現在頁面上。規格：docs/refactor/specs/spell-book.md */

import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { flatPicture } from './art';
import {
  assets,
  type BookDoc,
  COVERS,
  type Cover,
  ENDS,
  type End,
  imageIds,
  SHOWS,
  type Show,
  SPARKS,
  type Spark,
  tool,
} from './model';
import { bookClip, makeParts, momentPicture, planOf } from './scene';
import { COVER_LABEL, END_LABEL, S, SHOW_LABEL, SPARK_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function SpellTab() {
  const { show, image, mark } = usePictureDoc(tool);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="咒文" persistKey="spell-book:spell">
        <F.Text label="名稱" maxLength={20} {...F.on('name')} />
        <F.Text label="原文或讀音" maxLength={40} {...F.on('sub')} />
        <F.Text
          label="規則"
          hint="一行一項，最多四行。"
          rows={3}
          maxLength={160}
          {...F.on('facts')}
        />
        <F.Text label="說明" rows={4} maxLength={240} {...F.on('text')} />
      </Section>
      <Section title="出現的圖" persistKey="spell-book:mark">
        <F.Seg<Show>
          label="左頁"
          columns={2}
          {...F.on('show')}
          options={options(SHOWS, SHOW_LABEL)}
        />
        {show === 'image' ? (
          <DocImage
            cutout
            library="item"
            assets={assets}
            value={image}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        ) : null}
        {show === 'circle' ? (
          <F.Slide label="魔法陣的角" unit="個" min={3} max={12} {...F.on('points')} />
        ) : null}
        <Field label="圖案" hint="封面和魔法陣的中間也用這個。">
          <EmblemPicker
            value={mark}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.mark = v;
              })
            }
          />
        </Field>
        <F.Switch label="浮在書的上方" {...F.on('float')} disabled={show === 'none'} />
      </Section>
    </div>
  );
}
function BookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="書" persistKey="spell-book:cover">
        <F.Seg<Cover>
          label="書皮"
          columns={3}
          {...F.on('cover')}
          options={options(COVERS, COVER_LABEL)}
        />
        <F.Text label="封面的書名" maxLength={16} {...F.on('book')} />
        <F.Color label="書皮的顏色" {...F.on('leather')} />
        <F.Color label="金屬的顏色" {...F.on('metal')} />
        <F.Color label="紙的顏色" {...F.on('paper')} />
        <F.Color label="墨水的顏色" {...F.on('ink')} />
      </Section>
    </div>
  );
}
function MotionTab() {
  const clear = tool.use((d) => d.clear);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="光" persistKey="spell-book:light">
        <F.Color label="光的顏色" {...F.on('light')} />
        <F.Seg<Spark> label="光點" {...F.on('spark')} options={options(SPARKS, SPARK_LABEL)} />
        <F.Slide label="光點的數量" unit="個" min={0} max={150} {...F.on('amount')} />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="動畫" persistKey="spell-book:motion">
        <F.Slide label="翻幾頁" unit="頁" min={1} max={12} {...F.on('pages')} />
        <F.Slide label="速度" unit="%" min={50} max={200} step={5} {...F.on('speed')} />
        <F.Slide label="咒文停多久" unit="秒" min={0.5} max={10} step={0.5} {...F.on('hold')} />
        <F.Seg<End> label="結尾" {...F.on('end')} options={options(ENDS, END_LABEL)} />
        <F.Switch label="透明背景" {...F.on('clear')} />
        {clear ? null : <F.Color label="背景的顏色" {...F.on('bg')} />}
      </Section>
    </div>
  );
}

export function App() {
  const d: BookDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const raw = d.image ? bitmaps.get(d.image.id) : undefined;
  const image = useMemo(
    () => (raw ? { source: raw, width: raw.width, height: raw.height } : null),
    [raw],
  );
  const parts = useMemo(() => makeParts(d, image), [d, image]);
  const clip = useMemo(() => bookClip(d, parts), [d, parts]);
  const plan = planOf(d);
  const views = useMemo(
    () => [
      { value: 'open', label: '打開後', picture: () => momentPicture(d, parts, planOf(d).done) },
      { value: 'shut', label: '闔上的書', picture: () => momentPicture(d, parts, 0) },
      { value: 'flat', label: '攤平的兩頁', picture: () => flatPicture(d, image) },
    ],
    [d, parts, image],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="book"
      name={S.name}
      title={d.name}
      usage={S.usage}
      start="motion"
      tabs={[
        { value: 'spell', label: '咒文', content: <SpellTab /> },
        { value: 'book', label: '書', content: <BookTab /> },
        { value: 'motion', label: '光與動畫', content: <MotionTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 20 }}
      views={views}
      files={files}
      below={`一次 ${plan.total.toFixed(1)} 秒，咒文在第 ${plan.show.toFixed(1)} 秒出現。`}
    />
  );
}
