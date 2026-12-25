/** 匯出那一頁：圖片與動畫、圖卡、展示架、3D 檔。 */

import { useMemo, useState } from 'react';
import type { Picture } from '@/core/vector';
import { ExportPanel, type ExportSettings, Section, Segmented, useWebpSupport } from '@/ui';
import { PictureExport } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { SpinPageButton } from '@/ui/SpinPageButton';
import { baseName, exportModel, exportView, isMoving, spinAround, viewSize } from './exporting';
import { ASPECTS, MOVES, tool } from './model';
import { getStage, type OutputKind, patchView, useView } from './session';
import type { ParfaitStage } from './stage';
import { ASPECT_LABEL, MOVE_LABEL, S } from './strings';

const F = createDocFields(tool);
const start = (format: string): ExportSettings => ({
  format,
  fps: 20,
  plays: 0,
  scale: 1,
  quantize: false,
});
const needStage = (): ParfaitStage => {
  const s = getStage();
  if (!s) throw new Error(S.noWebgl);
  return s;
};
const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';

function ViewOutput({ ready }: { ready: number }) {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('png'));
  const moving = isMoving(set.format);
  const clear = d.back === 'clear';
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '最清楚；背景選「透明」就是去背的。' },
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
      <Section title="畫面" persistKey="parfait-maker:frame">
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        <F.Switch
          label="透明背景"
          hint="背景、桌面和影子都拿掉，只留下杯子。"
          get={() => clear && d.table === 'none' && !d.shadow}
          set={(v, on) => {
            v.back = on ? 'clear' : 'colors';
            v.table = on ? 'none' : 'plain';
            v.shadow = !on;
          }}
        />
        {moving && (
          <>
            <F.Seg
              label="怎麼動"
              {...F.on('move')}
              options={MOVES.map((value) => ({ value, label: MOVE_LABEL[value] }))}
            />
            <F.Slide label="一輪幾秒" min={2} max={12} step={0.5} unit="秒" {...F.on('seconds')} />
          </>
        )}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2, 2.5]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportView(needStage(), tool.now(), ready, s, ctx)}
      />
      <SpinPageButton
        from="parfait-maker"
        title={baseName(d)}
        around={(make) => spinAround(needStage(), tool.now(), ready, make)}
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
          description: '果凍和玻璃會透光，食物有顏色；給 Blender 等 3D 軟體用。',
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
  { value: 'card', label: '圖卡' },
  { value: 'shelf', label: '展示架' },
  { value: 'model', label: '3D 檔' },
];
export function ExportArea({
  ready,
  card,
  shelf,
}: {
  ready: number;
  card: Picture;
  shelf: { picture: Picture; left: number };
}) {
  const kind = useView((s) => s.data.output);
  const d = tool.use((v) => v);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        fullWidth
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={KINDS}
      />
      {kind === 'view' ? <ViewOutput ready={ready} /> : null}
      {kind === 'card' ? (
        <PictureExport current={{ name: `${baseName(d)}_圖卡`, picture: card }} />
      ) : null}
      {kind === 'shelf' ? (
        d.shelf.length ? (
          <PictureExport
            current={{ name: d.shelfTitle.trim() || '展示架', picture: shelf.picture }}
            disabled={shelf.left ? '還在擺上架子，等一下。' : undefined}
          />
        ) : (
          <p className="m-0 text-sm text-muted">展示架還是空的，先在「展示架」收進幾杯。</p>
        )
      ) : null}
      {kind === 'model' ? <ModelOutput /> : null}
    </div>
  );
}
