/** 匯出：圖片（可以透明）、會動的圖、影片、3D 檔。 */
import { useMemo, useState } from 'react';
import {
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  Toggle,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import {
  exportRoll,
  type Ground,
  isMoving,
  keepsAlpha,
  type Part,
  spanOf,
  viewSize,
} from './exporting';
import { ASPECTS, tool } from './model';
import { getStudio } from './session';
import { ASPECT_LABEL, S } from './strings';

const F = createDocFields(tool);

export function ExportArea() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [ground, setGround] = useState<Ground>('full');
  const [part, setPart] = useState<Part>('all');
  const [paper, setPaper] = useState(true);
  const [set, setSet] = useState<ExportSettings>({
    format: 'webp',
    fps: 24,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const moving = isMoving(set.format);
  const model = set.format === 'glb';
  const clear = keepsAlpha(set.format);
  const formats = useMemo(
    () => [
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、顏色完整、可以透明；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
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
      {
        id: 'webm',
        label: '透明 WebM',
        description: '背景透明的影片，給 OBS 與剪輯軟體用。',
        animated: true,
      },
      { id: 'png', label: 'PNG', description: '預覽停住的這一格，可以透明。' },
      { id: 'jpeg', label: 'JPEG', description: '預覽停住的這一格，檔案小，不能透明。' },
      {
        id: 'glb',
        label: 'GLB',
        description: '立體的寶石，連同滾進來的動作，給 Blender 等 3D 軟體用。',
        sized: false,
      },
    ],
    [webp],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" fixed>
        <F.Text label="檔名" maxLength={40} {...F.on('title')} />
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        {moving && (
          <Field
            label="哪一段"
            hint={`這一段 ${spanOf(d, part).seconds.toFixed(1)} 秒。「只有登場」播完剛好接到「慢慢轉」；「慢慢轉」頭尾接得起來，可以一直重播。`}
          >
            <Segmented<Part>
              fullWidth
              value={part}
              onValueChange={setPart}
              options={[
                { value: 'all', label: '整段' },
                { value: 'enter', label: '只有登場' },
                { value: 'loop', label: '慢慢轉' },
              ]}
            />
          </Field>
        )}
        {model ? (
          <Toggle label="連紙一起存" checked={paper} onCheckedChange={setPaper} />
        ) : (
          <Field
            label="背景"
            hint={
              clear
                ? '「連影子和光斑」存成半透明的，疊在別的圖上也看得到落在紙上的光。'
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
                { value: 'light', label: '連影子和光斑' },
                { value: 'gem', label: '只有寶石' },
              ]}
            />
          </Field>
        )}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30, 60]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(v, ctx) => {
          const studio = getStudio();
          if (!studio) throw new Error(S.noWebgl);
          return exportRoll(studio, tool.now(), v, { ground, part, paper }, ctx);
        }}
      />
    </div>
  );
}
