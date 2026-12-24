/** 「精靈圖」匯出：選每一格多寬，下載 PNG 與 JSON（作畫特效、立體技能特效共用；排法在 `@/core/timeline/sheet`） */
import { useState } from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { sheetPlan, spriteSheet } from '@/core/timeline/sheet';
import { Button } from './Button';
import { Field } from './Field';
import { NumberInput } from './NumberInput';
import { clipSource, type PictureClip } from './PictureMotion';
import { Section } from './Section';
import { Segmented } from './Segmented';
import { useToast } from './Toast';

export function SpriteSheetExport({
  clip,
  name,
  fps,
  fpsOptions,
  frames,
  extra,
  persistKey,
}: {
  clip: PictureClip;
  name: string;
  /** 一開始每秒幾格 */
  fps: number;
  /** 可以選的影格率；不給時固定用 fps */
  fpsOptions?: readonly number[];
  /** 一共幾格；不給時照長度與影格率算 */
  frames?: number;
  /** 一起寫進 JSON 的其他東西 */
  extra?: () => Record<string, unknown>;
  persistKey: string;
}) {
  const toast = useToast();
  const [width, setWidth] = useState(256);
  const [rate, setRate] = useState(fps);
  const [busy, setBusy] = useState(false);
  const count = frames ?? Math.max(1, Math.round(clip.duration * rate));
  const plan = sheetPlan(count, clip.width, clip.height, width);
  return (
    <Section title="精靈圖" persistKey={persistKey} defaultOpen={false}>
      {fpsOptions && (
        <Field label="每秒幾格" hint={`一共 ${count} 格。`}>
          <Segmented<string>
            value={String(rate)}
            onValueChange={(v) => setRate(Number(v))}
            options={fpsOptions.map((v) => ({ value: String(v), label: String(v) }))}
            fullWidth
          />
        </Field>
      )}
      <Field
        label="每一格的寬度"
        hint={`${plan.columns} × ${plan.rows} 格，一共 ${plan.width} × ${plan.height} px。`}
        error={plan.tooBig ? '排起來太大了，請改小。' : undefined}
      >
        <NumberInput value={width} onChange={setWidth} min={32} max={1920} unit="px" />
      </Field>
      <Button
        loading={busy}
        disabled={busy || plan.tooBig}
        wrap
        onClick={async () => {
          setBusy(true);
          try {
            const base = safeFileName(name);
            const set = {
              frames: count,
              fps: rate,
              cellWidth: width,
              name: base,
              extra: extra?.(),
            };
            downloadBlob(await spriteSheet(clipSource(clip), set), `${base}-精靈圖.zip`);
            toast({ title: '已下載精靈圖', tone: 'success' });
          } catch (e) {
            toast({
              title: '精靈圖做不出來',
              description: e instanceof Error ? e.message : undefined,
              tone: 'danger',
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        下載精靈圖（PNG 與 JSON）
      </Button>
    </Section>
  );
}
