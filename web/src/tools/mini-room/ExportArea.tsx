/** 匯出那一頁：這個角度的畫面、俯視地圖、3D 檔。 */
import { useMemo, useState } from 'react';
import { ExportPanel, type ExportSettings, Section, Segmented, useWebpSupport } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { SendMapButton } from '@/ui/SendMap';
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
import { mapGrid } from './layout';
import { ASPECTS, MOVES, tool } from './model';
import { getStage, type OutputKind, patchView, useView } from './session';
import type { RoomStage } from './stage';
import { ASPECT_LABEL, MOVE_LABEL, S } from './strings';

const F = createDocFields(tool);
const start = (format: string): ExportSettings => ({
  format,
  fps: 15,
  plays: 0,
  scale: 1,
  quantize: false,
});
const needStage = (): RoomStage => {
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
      <Section title="畫面" persistKey="mini-room:frame">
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
              hint="火光也照這個時間循環。"
              min={2}
              max={16}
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
        from="mini-room"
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
  const { cols, rows } = mapGrid(d);
  const over = Math.max(size.width, size.height) > MAX_SIDE;
  return (
    <>
      <Section
        title="俯視地圖"
        description="從正上方看，格線對齊地板；吊燈不會畫進去。"
        persistKey="mini-room:map"
      >
        <F.Num
          label="一格是幾公尺"
          hint={`地板是 ${cols} × ${rows} 格，從左上角開始算；除不盡時右邊和下面會多出一點空白。`}
          min={0.25}
          max={5}
          step={0.25}
          unit="m"
          {...F.on('mapUnit')}
        />
        <F.Num
          label="每格多大"
          hint={over ? `現在單邊超過上限 ${MAX_SIDE} px。` : undefined}
          min={20}
          max={300}
          unit="px"
          {...F.on('mapCell')}
        />
        <F.Switch label="有牆" hint="四邊各多一格，畫出牆的厚度。" {...F.on('mapWalls')} />
        <F.Switch label="畫格線" hint="VTT 自己會畫格線時關掉。" {...F.on('mapGrid')} />
        {d.mapGrid && <F.Color label="格線的顏色" {...F.on('mapGridColor')} />}
      </Section>
      <ExportPanel
        formats={[
          { id: 'png', label: 'PNG', description: '最清楚；牆的外面是透明的。' },
          { id: 'jpeg', label: 'JPEG', description: '檔案小；牆的外面填底色。' },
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
        baseSize={size}
        scaleOptions={[1]}
        resetKey={d}
        headerShortcut
        onExport={(s) => exportMap(needStage(), tool.now(), s.format)}
      />
      <SendMapButton
        from="mini-room"
        name={d.title}
        disabled={over}
        make={async () => ({
          blob: (await exportMap(needStage(), tool.now(), 'png')).blob,
          gridPx: tool.now().mapCell,
        })}
      />
    </>
  );
}

function ModelOutput() {
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('glb'));
  return (
    <ExportPanel
      formats={[
        {
          id: 'glb',
          label: 'GLB',
          description: '給 Blender 等 3D 軟體用；單位是公尺。有地板、家具，和這個角度看得到的牆。',
          sized: false,
        },
      ]}
      settings={set}
      onSettingsChange={setSet}
      resetKey={d}
      headerShortcut
      onExport={() => exportModel(needStage(), tool.now())}
    />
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
