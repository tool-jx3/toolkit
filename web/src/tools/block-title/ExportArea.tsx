/** 匯出：圖片、向量圖、分層、會動的圖、3D 模型。 */

import { useMemo, useState } from 'react';
import { ExportPanel, type ExportSettings, Section, useWebpSupport } from '@/ui';
import { SpinPageButton } from '@/ui/SpinPageButton';
import { F } from './bind';
import { baseName, exportTitle, isMoving, isShape, sizeOf, spinAround } from './exporting';
import { MOVES, tool } from './model';
import { getStudio, useView } from './session';
import { MOVE_LABEL, S } from './strings';

const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';
export function ExportArea() {
  const d = tool.use((v) => v);
  const ratio = useView((s) => s.data.ratio);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 20,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const moving = isMoving(set.format);
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '最清楚，可以透明。' },
      { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明，會塗上背景的顏色。' },
      { id: 'svg', label: 'SVG', description: '向量圖，放多大都清楚，Illustrator、Figma 打得開。' },
      {
        id: 'layers',
        label: '分層 PNG',
        description: '每一段各一張、位置對齊，包成 ZIP，方便自己後製。',
      },
      {
        id: 'glb',
        label: '3D 模型',
        description: 'GLB 檔，Blender 等 3D 軟體打得開，連材質一起。',
      },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、可以透明；CCFOLIA 可以用。',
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
        description: '會動，最清楚、可以透明，檔案最大。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'mp4', label: 'MP4', description: '影片，不能透明。', animated: true },
    ],
    [webp],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="檔案" fixed description="存成現在預覽的角度。">
        <F.Text
          label="檔名"
          hint="空著就用第一段字。"
          maxLength={40}
          get={(v) => v.name}
          set={(v, x) => {
            v.name = x;
          }}
        />
        <F.Pick
          label="動畫怎麼動"
          hint={
            moving ? '在預覽按「播放動畫」可以先看。' : '存成動態 WebP、GIF、APNG、MP4 時才用得到。'
          }
          options={MOVES.map((value) => ({ value, label: MOVE_LABEL[value] }))}
          get={(v) => v.move}
          set={(v, x) => {
            v.move = x;
          }}
        />
        <F.Slide
          label="動畫幾秒"
          min={1}
          max={10}
          step={0.5}
          unit="秒"
          get={(v) => v.seconds}
          set={(v, x) => {
            v.seconds = x;
          }}
        />
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={isShape(set.format) ? undefined : sizeOf(ratio, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 25, 30, 50]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 2, 4]}
        resetKey={d}
        headerShortcut
        onExport={(v, ctx) => {
          const studio = getStudio();
          if (!studio) throw new Error(S.noWebgl);
          return exportTitle(studio, v, ctx);
        }}
      />
      <SpinPageButton
        from="block-title"
        title={baseName(d)}
        around={(make) => {
          const studio = getStudio();
          if (!studio) throw new Error(S.noWebgl);
          return spinAround(studio, make);
        }}
      />
    </div>
  );
}
