/** 匯出那一頁：動圖與圖片、遊戲用的走路圖。 */
import { useMemo, useState } from 'react';
import { ExportPanel, type ExportSettings, Section, Segmented, useWebpSupport } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { pickedIndex } from '@/ui/PickList';
import { exportScene, exportSheet, isMoving, MAX_SIDE, sheetSize } from './exporting';
import { SHEET_DIRS, SHEETS, tool } from './model';
import { boundsOf, shotSize } from './scene';
import { clock, type OutputKind, patchView, useView } from './session';
import { S, SHEET_LABEL } from './strings';

const F = createDocFields(tool);

function AnimOutput() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: 'gif',
    fps: 15,
    plays: 0,
    scale: 2,
    quantize: false,
  });
  const formats = useMemo(
    () => [
      {
        id: 'gif',
        label: 'GIF',
        description: '會動，哪裡都能貼。背景透明時影子會變成網點。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、可以半透明；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : S.noWebp,
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '會動，像素完全不失真。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'mp4', label: 'MP4', description: '影片，一定有底色。', animated: true },
      { id: 'png', label: 'PNG', description: '畫面上這一格；先按暫停可以挑姿勢。' },
      { id: 'jpeg', label: 'JPEG', description: '畫面上這一格，不能透明。' },
    ],
    [webp],
  );
  return (
    <ExportPanel
      formats={formats}
      settings={set}
      onSettingsChange={setSet}
      baseSize={shotSize(d, boundsOf(d))}
      fpsOptions={[8, 10, 12, 15, 20, 24, 30]}
      scaleOptions={isMoving(set.format) ? [1, 2, 3, 4] : [1, 2, 3, 4, 6, 8]}
      resetKey={d}
      headerShortcut
      onExport={(s, ctx) => exportScene(tool.now(), clock.at, s, ctx)}
    />
  );
}

function SheetOutput() {
  const d = tool.use((v) => v);
  const picked = useView((s) => s.data.picked);
  const char = d.chars[pickedIndex(d.chars, picked)];
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 12,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const size = sheetSize(d, char);
  const over = Math.max(size.width, size.height) > MAX_SIDE;
  return (
    <>
      <Section title={`走路圖：${char.name || '選到的角色'}`} fixed>
        <F.Seg
          label="排法"
          hint={
            d.sheet === 'maker'
              ? '3 格 × 4 列（下、左、右、上），給 RPG Maker MV／MZ 用；檔名開頭的 $ 不要拿掉。'
              : d.sheet === 'dirs'
                ? '一列一個方向：第一列是正面，往下依序轉向畫面右邊。做什麼動作照「動作」那一頁。'
                : '只有現在的方向，排成一排。'
          }
          {...F.on('sheet')}
          options={SHEETS.map((value) => ({ value, label: SHEET_LABEL[value] }))}
        />
        {d.sheet === 'dirs' && (
          <F.Seg
            label="幾個方向"
            get={(v) => String(v.sheetDirs)}
            set={(v, n) => {
              v.sheetDirs = SHEET_DIRS.find((x) => String(x) === n) ?? 8;
            }}
            options={SHEET_DIRS.map((n) => ({ value: String(n), label: `${n}` }))}
          />
        )}
        {d.sheet !== 'maker' && (
          <F.Slide label="一個動作幾格" min={1} max={16} unit="格" {...F.on('sheetFrames')} />
        )}
        <F.Slide label="一顆方塊多大" min={1} max={8} unit="px" {...F.on('grain')} />
        <F.Slide
          label="再放大"
          hint={
            over
              ? `單邊超過上限 ${MAX_SIDE} px，請調小。`
              : `每格 ${size.cell.width} × ${size.cell.height} px，整張 ${size.width} × ${size.height} px。`
          }
          min={1}
          max={8}
          unit="倍"
          {...F.on('sheetZoom')}
        />
      </Section>
      <ExportPanel
        formats={[{ id: 'png', label: 'PNG', description: '背景透明。' }]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={{ width: size.width, height: size.height }}
        scaleOptions={[1]}
        resetKey={[d, char.id]}
        headerShortcut
        onExport={() => exportSheet(tool.now(), char)}
      />
    </>
  );
}

const KINDS: readonly { value: OutputKind; label: string }[] = [
  { value: 'anim', label: '動圖與圖片' },
  { value: 'sheet', label: '走路圖' },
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
      {kind === 'anim' ? <AnimOutput /> : <SheetOutput />}
    </div>
  );
}
