/**
 * 介面質感第四批（2026-12-13）的選填元件：區塊標題的目前的值（Section 的 summary）、分頁的步驟號碼（Tabs 的 steps）與 Stepper、
 * 摘要小格（StatGrid）、頁首的「匯出」捷徑與沒有像素尺寸的檔（ExportPanel 的 headerShortcut、格式的 sized）。
 * 開頁的範本畫面（TemplateStart）在「範本」分頁（TemplatesDemo.tsx）。
 */
import { useState } from 'react';
import { encodePng } from '@/core/encode/png';
import {
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  SizeBadge,
  StatGrid,
  Tabs,
  Toggle,
} from '@/ui';
import { Stepper } from '@/ui/Stepper';

/** 示範用的小圖（64 × 36 的紫色漸層 PNG） */
async function demoPng(scale: number): Promise<{ blob: Blob; width: number; height: number }> {
  const width = Math.round(64 * scale);
  const height = Math.round(36 * scale);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      data[i] = 120 + Math.round((x / width) * 100);
      data[i + 1] = 90;
      data[i + 2] = 200;
      data[i + 3] = 255;
    }
  const bytes = await encodePng(data, width, height);
  return { blob: new Blob([bytes as BlobPart], { type: 'image/png' }), width, height };
}

const DEMO_TEXT = '第 1 場　開場\n第 2 場　調查\n';

/** 頁首的「匯出」捷徑＋沒有像素尺寸的檔（TXT、JSON 的結果卡不顯示尺寸） */
function ExportDemo() {
  const [shortcut, setShortcut] = useState(false);
  const [settings, setSettings] = useState<ExportSettings>({
    format: 'png',
    fps: 10,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  return (
    <div className="flex flex-col gap-3">
      <Toggle label="在頁首放「匯出」捷徑" checked={shortcut} onCheckedChange={setShortcut} />
      <ExportPanel
        title="匯出（示範）"
        headerShortcut={shortcut}
        formats={[
          { id: 'png', label: 'PNG', description: '圖片：結果卡顯示尺寸。' },
          { id: 'txt', label: 'TXT', description: '文字檔：沒有像素尺寸。', sized: false },
          { id: 'json', label: 'JSON', description: '資料檔：沒有像素尺寸。', sized: false },
        ]}
        baseSize={{ width: 64, height: 36 }}
        scaleOptions={[1, 2]}
        settings={settings}
        onSettingsChange={setSettings}
        onExport={async (s) => {
          if (s.format === 'txt')
            return {
              blob: new Blob([DEMO_TEXT], { type: 'text/plain;charset=utf-8' }),
              fileName: '示範.txt',
            };
          if (s.format === 'json')
            return {
              blob: new Blob([JSON.stringify({ scenes: 2 })], { type: 'application/json' }),
              fileName: '示範.json',
            };
          const png = await demoPng(s.scale);
          return { blob: png.blob, fileName: '示範.png', width: png.width, height: png.height };
        }}
      />
    </div>
  );
}

const STEPS = [
  { label: '出題', description: '答案與線索' },
  { label: '地點', description: '六組地點' },
  { label: '匯出', description: '地圖與台本' },
];

export function PolishDemo() {
  const [step, setStep] = useState(1);
  return (
    <div className="flex flex-col gap-3" data-testid="gallery-polish4">
      <Section title="區塊標題的目前的值 Section summary">
        <p className="m-0 text-xs text-muted">收起來時標題列右邊顯示目前的值；展開時不顯示。</p>
        <Section
          title="畫布"
          defaultOpen={false}
          summary={<SizeBadge width={1280} height={720} unit="px" />}
          summaryText="1280 × 720 px"
        >
          <p className="m-0 text-sm">寬 1280、高 720。</p>
        </Section>
        <Section title="角色" defaultOpen={false} summary="3 個角色">
          <p className="m-0 text-sm">阿誠、小晴、管家。</p>
        </Section>
        <Section
          title="字幕的樣子"
          defaultOpen={false}
          summary="思源宋體、粗體、白字黑框 4 px、陰影、淡入 0.4 秒"
        >
          <p className="m-0 text-sm">很長的值放不下時截斷，滑鼠停留看得到全文。</p>
        </Section>
      </Section>
      <Section title="步驟號碼 Tabs steps／Stepper">
        <Tabs
          aria-label="步驟分頁（示範）"
          steps
          items={[
            { value: 'puzzle', label: '出題', content: <p className="m-0 text-sm">出題</p> },
            { value: 'places', label: '地點', content: <p className="m-0 text-sm">地點</p> },
            { value: 'map', label: '地圖', content: <p className="m-0 text-sm">地圖</p> },
            { value: 'story', label: '故事', content: <p className="m-0 text-sm">故事</p> },
          ]}
        />
        <Field label="Stepper（目前、完成、還沒到）">
          <Stepper steps={STEPS} value={step} onValueChange={setStep} aria-label="示範步驟" />
        </Field>
      </Section>
      <Section title="摘要小格 StatGrid">
        <StatGrid
          columns={3}
          items={[
            { label: '角色', value: 3, unit: '位' },
            { label: '總長', value: '8.2', unit: '秒' },
            { label: '影格', value: 246 },
          ]}
        />
      </Section>
      <Section title="頁首的匯出捷徑、沒有像素尺寸的檔">
        <ExportDemo />
      </Section>
    </div>
  );
}
