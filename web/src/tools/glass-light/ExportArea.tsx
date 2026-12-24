/** 匯出：圖片（可以透明）與會動的圖。 */
import { useMemo, useState } from 'react';
import { ExportPanel, type ExportSettings, Field, Section, Segmented, useWebpSupport } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { exportView, type Ground, isMoving, keepsAlpha, viewSize } from './exporting';
import { ASPECTS, MOVES, tool } from './model';
import { getStudio } from './session';
import { ASPECT_LABEL, MOVE_LABEL, S } from './strings';

const F = createDocFields(tool);
const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';

export function ExportArea() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [ground, setGround] = useState<Ground>('full');
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 15,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const moving = isMoving(set.format);
  const clear = keepsAlpha(set.format);
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '最清楚，可以透明。' },
      { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、顏色完整、可以透明；CCFOLIA 可以用。',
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
      <Section title="畫面" fixed description="存成現在預覽的角度。">
        <F.Text label="檔名" maxLength={40} {...F.on('title')} />
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        <Field
          label="背景"
          hint={
            clear
              ? '「連影子和光紋」存成半透明的，疊在別的圖上也看得到桌上的光。'
              : '這個格式不能透明，會存成整個畫面。'
          }
        >
          <Segmented<Ground>
            fullWidth
            disabled={!clear}
            value={clear ? ground : 'full'}
            onValueChange={setGround}
            options={[
              { value: 'full', label: '整個畫面' },
              { value: 'shadow', label: '連影子和光紋' },
              { value: 'glass', label: '只有杯瓶' },
            ]}
          />
        </Field>
        {moving && (
          <>
            <F.Pick
              label="怎麼動"
              hint="頭尾接得起來，可以一直重播。"
              {...F.on('move')}
              options={MOVES.map((value) => ({ value, label: MOVE_LABEL[value] }))}
            />
            <F.Slide label="幾秒" min={2} max={12} step={0.5} unit="秒" {...F.on('seconds')} />
          </>
        )}
        <F.Slide
          label="畫多細"
          hint={
            moving
              ? '越高雜點越少，也越久。會動的圖每一格都要重畫，先用低的試。'
              : '越高雜點越少，也越久。'
          }
          min={40}
          max={600}
          step={20}
          {...F.on('quality')}
        />
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[8, 10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(v, ctx) => {
          const studio = getStudio();
          if (!studio) throw new Error(S.noWebgl);
          return exportView(studio, tool.now(), v, ground, ctx);
        }}
      />
    </div>
  );
}
