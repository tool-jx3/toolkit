/** 匯出那一頁：這個角度的畫面、俯視地圖、3D 檔。 */
import { useMemo, useState } from 'react';
import { ExportPanel, type ExportSettings, Section, Segmented, useWebpSupport } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { SpinPageButton } from '@/ui/SpinPageButton';
import {
  exportMap,
  exportModel,
  exportView,
  isMoving,
  MAX_SIDE,
  mapSize,
  spinAround,
  viewSize,
} from './exporting';
import { ASPECTS, MOVES, tool } from './model';
import { getStage, type OutputKind, patchView, useView } from './session';
import type { TerrainStage } from './stage';
import { ASPECT_LABEL, MOVE_LABEL, S } from './strings';

const F = createDocFields(tool);
const start = (format: string): ExportSettings => ({
  format,
  fps: 15,
  plays: 0,
  scale: 1,
  quantize: false,
});
const needStage = (): TerrainStage => {
  const s = getStage();
  if (!s) throw new Error(S.noWebgl);
  return s;
};

const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';

function ViewOutput() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('png'));
  const moving = isMoving(set.format);
  const size = viewSize(d, set.format);
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '最清楚；關掉底色時背景是透明的。' },
      { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、顏色完整；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : NO_WEBP,
      },
      {
        id: 'gif',
        label: 'GIF',
        description: '會動，哪裡都能貼；最多 256 色。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '會動，最清楚，檔案最大。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'mp4', label: 'MP4', description: '影片，不能透明。', animated: true },
    ],
    [webp],
  );
  return (
    <>
      <Section title="畫面" persistKey="terrain-block:frame">
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        <F.Switch
          label="有底色"
          hint="顏色在「光線」那一頁改；關掉就是透明的。"
          {...F.on('backdrop')}
        />
        {moving && (
          <>
            <F.Seg
              label="鏡頭"
              {...F.on('move')}
              options={MOVES.map((value) => ({ value, label: MOVE_LABEL[value] }))}
            />
            <F.Slide
              label="一輪多久"
              hint="水、雲和雨也照這個時間循環。"
              min={2}
              max={12}
              step={0.5}
              unit="秒"
              {...F.on('seconds')}
            />
          </>
        )}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={size}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2, 2.5]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportView(needStage(), tool.now(), s, ctx)}
      />
      <SpinPageButton
        from="terrain-block"
        title={d.title}
        around={(make) => spinAround(needStage(), tool.now(), make)}
      />
    </>
  );
}

function MapOutput() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('png'));
  const size = mapSize(d);
  return (
    <>
      <Section
        title="俯視地圖"
        description="從正上方看的正方形，可以當戰鬥地圖或區域地圖。"
        persistKey="terrain-block:map"
      >
        <F.Num
          label="每邊幾格"
          hint={size > MAX_SIDE ? `現在是 ${size} px，超過上限 ${MAX_SIDE} px。` : undefined}
          min={5}
          max={80}
          {...F.on('mapCells')}
        />
        <F.Num label="每格多大" min={20} max={200} unit="px" {...F.on('mapCell')} />
        <F.Switch label="畫格線" hint="VTT 自己會畫格線時關掉。" {...F.on('mapGrid')} />
        {d.mapGrid && <F.Color label="格線的顏色" {...F.on('mapGridColor')} />}
        <F.Switch label="有地名" {...F.on('mapLabels')} />
      </Section>
      <ExportPanel
        formats={[
          { id: 'png', label: 'PNG', description: '不是方塊的外形，四周是透明的。' },
          { id: 'jpeg', label: 'JPEG', description: '檔案小；四周填底色。' },
          {
            id: 'webp',
            label: 'WebP',
            description: '檔案最小，可以透明。',
            disabled: !webp,
            disabledReason: webp ? undefined : NO_WEBP,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={{ width: size, height: size }}
        scaleOptions={[1]}
        resetKey={d}
        headerShortcut
        onExport={(s) => exportMap(needStage(), tool.now(), s.format)}
      />
    </>
  );
}

function ModelOutput() {
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('glb'));
  return (
    <>
      <Section title="3D 檔" persistKey="terrain-block:model">
        <F.Num label="邊長" min={30} max={400} unit="mm" {...F.on('modelMm')} />
      </Section>
      <ExportPanel
        formats={[
          {
            id: 'glb',
            label: 'GLB',
            description: '有顏色，樹、房子、地標和水都在；給 Blender 等 3D 軟體用。',
            sized: false,
          },
          {
            id: 'stl',
            label: 'STL',
            description: '給 3D 列印：只有地形和底座，水面填平，沒有顏色。',
            sized: false,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        sizeWarningBytes={60_000_000}
        sizeWarningHint="把「地形」的層數調少，檔案會變小。"
        onExport={(s) => exportModel(needStage(), tool.now(), s.format)}
      />
    </>
  );
}

const KINDS: readonly { value: OutputKind; label: string }[] = [
  { value: 'view', label: '這個角度' },
  { value: 'map', label: '俯視地圖' },
  { value: 'model', label: '3D 檔' },
];
export function ExportArea() {
  const kind = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        fullWidth
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={KINDS}
      />
      {kind === 'view' ? <ViewOutput /> : kind === 'map' ? <MapOutput /> : <ModelOutput />}
    </div>
  );
}
