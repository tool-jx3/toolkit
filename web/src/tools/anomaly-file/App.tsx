/** 收容檔案：分階段解開的怪物檔案。規格：docs/refactor/specs/anomaly-file.md */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Field, Section, Select } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { filePicture } from './art';
import { type FileConfig, mountFile } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import {
  assets,
  codeProblem,
  type FileDoc,
  imageIds,
  LOOKS,
  MAX_SECTIONS,
  MAX_STAGES,
  newPart,
  newStage,
  type Part,
  type Stage,
  stageOf,
  TIERS,
  tool,
} from './model';
import { LOOK_LABEL, S, stageName, TIER_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = (root: HTMLElement, config: FileConfig) => mountFile(root, config, libs);

/** 第幾階看得到 */
function StagePick({
  label = '第幾階看得到',
  get,
  set,
}: {
  label?: string;
  get: (d: FileDoc) => number;
  set: (d: FileDoc, v: number) => void;
}) {
  const value = tool.use((d) => stageOf(d, get(d)));
  const n = tool.use((d) => d.stages.length);
  return (
    <Field label={label}>
      <Select
        value={String(value)}
        options={Array.from({ length: n + 1 }, (_, i) => ({
          value: String(i),
          label: stageName(i),
        }))}
        onValueChange={(v) => tool.edit((d) => set(d, Number(v)))}
      />
    </Field>
  );
}
const stage = (k: 'nameStage' | 'imageStage' | 'factsStage') => ({
  get: (d: FileDoc) => d[k],
  set: (d: FileDoc, v: number) => {
    d[k] = v;
  },
});
function BasicTab() {
  const image = tool.use((d) => d.image);
  const emblem = tool.use((d) => d.emblem);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="編號與等級" persistKey="anomaly-file:id">
        <F.Text label="機構" maxLength={40} {...F.on('org')} />
        <F.Text label="編號" maxLength={20} {...F.on('code')} />
        <F.Text label="名稱" maxLength={24} {...F.on('name')} />
        <StagePick label="名稱：第幾階看得到" {...stage('nameStage')} />
        <F.Seg
          label="危險等級"
          {...F.on('tier')}
          options={TIERS.map((v) => ({ value: v, label: TIER_LABEL[v] }))}
        />
        <F.Text
          label="等級的說法"
          hint="空著就用上面的；例如「第三級」。"
          maxLength={10}
          {...F.on('tierText')}
        />
      </Section>
      <Section title="影像" persistKey="anomaly-file:image">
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
        <Field label="沒有圖時的紋樣">
          <EmblemPicker
            value={emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  d.emblem = v;
                });
            }}
          />
        </Field>
        <StagePick label="影像：第幾階看得到" {...stage('imageStage')} />
      </Section>
      <Section title="基本資料" persistKey="anomaly-file:facts">
        <F.Text
          label="一行一項"
          hint="寫成「標籤：內容」，最多 12 行。"
          rows={6}
          maxLength={800}
          {...F.on('facts')}
        />
        <StagePick label="基本資料：第幾階看得到" {...stage('factsStage')} />
      </Section>
    </div>
  );
}
function PartsTab() {
  const parts = tool.use((d) => d.parts);
  const count = tool.use((d) => d.stages.length);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(parts, id);
  const on = <K extends keyof Part>(k: K) => ({
    get: (d: FileDoc) => (d.parts[i] ?? newPart())[k],
    set: (d: FileDoc, v: Part[K]) => {
      const x = d.parts[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="段落" persistKey="anomaly-file:parts">
        <PickList
          aria-label="段落"
          items={parts}
          selectedId={parts[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.parts))}
          create={newPart}
          name={(x, k) => x.title.trim() || `第 ${k + 1} 段`}
          meta={(x) => stageName(Math.min(x.stage, count))}
          max={MAX_SECTIONS}
          addLabel="加一段"
          removeLabel="拿掉這段"
          empty="還沒有段落。"
        />
        {i >= 0 ? (
          <>
            <F.Text label="標題" maxLength={24} {...on('title')} />
            <F.Text
              label="內容"
              hint="「||這樣||」的字永遠塗黑。"
              rows={5}
              maxLength={800}
              testId="file-text"
              {...on('text')}
            />
            <StagePick label="段落：第幾階看得到" {...on('stage')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}
function CodesTab() {
  const stages = tool.use((d) => d.stages);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(stages, id);
  const problem = tool.use((d) => (i < 0 ? null : codeProblem(d, i)));
  const on = <K extends keyof Stage>(k: K) => ({
    get: (d: FileDoc) => (d.stages[i] ?? newStage())[k],
    set: (d: FileDoc, v: Stage[K]) => {
      const x = d.stages[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="階段" persistKey="anomaly-file:stages">
        <PickList
          aria-label="階段"
          items={stages}
          selectedId={stages[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.stages))}
          create={newStage}
          name={(_, k) => stageName(k + 1)}
          meta={(x) => x.code.trim()}
          max={MAX_STAGES}
          addLabel="加一階"
          removeLabel="拿掉這階"
          empty="沒有階段：全部一開始就看得到。"
        />
        {i >= 0 ? (
          <>
            <F.Text
              label="授權碼"
              hint="不分大小寫、全形半形，空白和連字號不算。"
              error={problem ?? undefined}
              maxLength={24}
              testId="file-code"
              {...on('code')}
            />
            <F.Text
              label="玩家怎麼拿到"
              hint="只寫在主持人的圖上。"
              maxLength={80}
              {...on('note')}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}
function LookTab() {
  return (
    <Section title="樣子" persistKey="anomaly-file:look">
      <F.Seg
        label="版面"
        {...F.on('look')}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
      />
      <F.Text label="蓋的章" maxLength={6} {...F.on('stamp')} />
      <F.Switch label="沒解開的段落看得到標題" hint="關掉的話，標題也塗黑。" {...F.on('titles')} />
      <F.Text label="打開之前的話" rows={2} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
    </Section>
  );
}

export function App() {
  const d: FileDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const config = useMemo(() => playConfig(d, bitmaps), [d, bitmaps]);
  const { look, tier } = d;
  const css = useMemo(() => playCss({ look, tier }), [look, tier]);
  const views = useMemo(
    () => [
      ...Array.from({ length: d.stages.length + 1 }, (_, i) => ({
        value: `s${i}`,
        label: i ? `${i} 階` : '一開始',
        picture: () => filePicture(d, i, bitmaps),
      })),
      { value: 'host', label: '主持人', picture: () => filePicture(d, 'all', bitmaps) },
    ],
    [d, bitmaps],
  );
  const build = useCallback(() => buildHtml(tool.now(), bitmaps), [bitmaps]);
  return (
    <PictureToolShell
      tool={tool}
      id="file"
      name={S.name}
      title={d.code}
      usage={S.usage}
      tabs={[
        { value: 'basic', label: '基本', content: <BasicTab /> },
        { value: 'parts', label: '段落', content: <PartsTab /> },
        { value: 'codes', label: '授權碼', content: <CodesTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開，輸入授權碼解開下一階。',
      }}
      views={views}
      files={files}
    />
  );
}
