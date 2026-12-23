import { useState } from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { type Cel, FPS, totalFrames } from '@/core/sakugafx';
import { Button, Field, Notice, NumberInput, Section, Segmented, useToast } from '@/ui';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import type { Playback } from '@/ui/usePlayback';
import { sheetPlan, spriteSheet } from './draw';
import { coverOf, flickers } from './model';

export function CoverNote({ cels }: { cels: readonly Cel[] }) {
  const cover = coverOf(cels);
  if (!cover) return null;
  const [a, b] = cover;
  return (
    <Notice>
      第 {a + 1}～{b + 1} 格（{(a / FPS).toFixed(2)}～{((b + 1) / FPS).toFixed(2)}{' '}
      秒）整個畫面都被蓋住，在這幾格換掉底下的場景。
    </Notice>
  );
}
function Sprite({ cels, clip, name }: { cels: readonly Cel[]; clip: PictureClip; name: string }) {
  const toast = useToast();
  const [width, setWidth] = useState(256);
  const [busy, setBusy] = useState(false);
  const plan = sheetPlan(totalFrames(cels), clip.width, clip.height, width);
  return (
    <Section title="精靈圖" persistKey="sakuga-fx:sprite" defaultOpen={false}>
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
            downloadBlob(await spriteSheet(cels, clip, width, base), `${base}-精靈圖.zip`);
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
export function OutputTab({
  cels,
  clip,
  parts,
  name,
  playback,
}: {
  cels: readonly Cel[];
  clip: PictureClip;
  /** 每一層自己的動畫 */
  parts: readonly { name: string; clip: PictureClip }[];
  name: string;
  playback: Playback;
}) {
  const [apart, setApart] = useState(false);
  const many = cels.length > 1;
  const filled = cels[0]?.recipe.duo?.fill;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {flickers(cels) && (
        <Notice tone="warning">
          這段特效會快速閃爍，可能讓對光敏感的人不舒服。公開播放前請先提醒觀眾。
        </Notice>
      )}
      {many && (
        <Field
          label="疊加的圖層"
          hint={
            apart
              ? `一層一個檔案，一樣大、一樣長，照編號疊回去就和預覽一樣。${filled ? '底色不會放進去。' : ''}`
              : '全部疊在一起，存成一個檔案。'
          }
        >
          <Segmented<'one' | 'each'>
            value={apart ? 'each' : 'one'}
            onValueChange={(v) => setApart(v === 'each')}
            options={[
              { value: 'one', label: '合成一份' },
              { value: 'each', label: '每一層分開' },
            ]}
          />
        </Field>
      )}
      <PictureMotionExport
        parts={many && apart ? parts : undefined}
        clip={clip}
        name={name}
        playback={playback}
        format="webp"
        sequence
        fps={FPS}
        fpsOptions={[12, FPS, 30]}
        plays={clip.loop ? 0 : 1}
      />
      <Sprite cels={cels} clip={clip} name={name} />
    </div>
  );
}
