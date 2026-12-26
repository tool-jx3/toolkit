/** 匯出分頁：全部打包、CCFOLIA 房間 ZIP、只存正在看的這一張 */
import { useState } from 'react';
import { loadAssetBitmaps } from '@/core/assets';
import { ensureFonts } from '@/core/fonts';
import { Button, Field, Section, Segmented } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { useWebpSupport } from '@/ui/ExportPanel';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import type { Playback } from '@/ui/usePlayback';
import { useZipJob } from '@/ui/useZipJob';
import { assets, imageIds, type PopupDoc, pageName, tool } from './model';
import { allZip, type Job, type PopupFormat, roomZip, type UseId } from './output';
import { type Bitmaps, fontsOf } from './panel';
import { S } from './strings';

const F = createDocFields(tool);

/** 打包前先等圖與字型都到齊 */
async function prepare(d: PopupDoc): Promise<Bitmaps> {
  const [bitmaps] = await Promise.all([
    loadAssetBitmaps(
      assets,
      imageIds(d).filter((x): x is string => !!x),
    ),
    ensureFonts(fontsOf(d)),
  ]);
  return bitmaps;
}

export function OutputTab({
  clip,
  rest,
  playback,
}: {
  clip: PictureClip;
  rest: number;
  playback: Playback;
}) {
  const webp = useWebpSupport();
  const [use, setUse] = useState<UseId>('panel');
  const [chosen, setFormat] = useState<PopupFormat>('webp');
  const format: PopupFormat = webp ? chosen : 'apng';
  const count = tool.use((d) => d.pages.length);
  const repeat = tool.use((d) => d.repeat);
  const name = tool.use((d) => pageName(d.pages[d.current] ?? d.pages[0]!, d.current));
  const zip = useZipJob();
  const run = async (id: string, job: Job) => {
    const d = tool.now();
    /* 打包時預覽先停在成品，兩邊一起畫會慢很多 */
    const { playing } = playback;
    playback.pause();
    playback.onTimeChange(rest);
    await zip.run(id, async (p) => {
      p.onProgress(0, '準備圖片與字型');
      return job(d, await prepare(d), use, format, p);
    });
    if (playing) playback.play();
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {zip.notice}
      <Section title="在 CCFOLIA 怎麼用" persistKey="holo-popup:use">
        <Field label="用途" hint="超過容量上限時自動降畫質、縮小。">
          <Segmented<UseId>
            fullWidth
            value={use}
            onValueChange={setUse}
            options={[
              { value: 'panel', label: '面板（5 MB）' },
              { value: 'cutin', label: '切入（1 MB）' },
            ]}
          />
        </Field>
        <Field label="格式" hint="WebP 顏色完整；APNG 會減色，檔案通常比較小。">
          <Segmented<PopupFormat>
            value={format}
            onValueChange={setFormat}
            options={[
              { value: 'webp', label: 'WebP', disabled: !webp },
              { value: 'apng', label: 'APNG' },
            ]}
          />
        </Field>
        <F.Switch
          label="一直重播"
          hint="當切入用時打開；關著就播一次，停在最後一格。"
          {...F.on('repeat')}
        />
        <Button
          variant="primary"
          wrap
          disabled={zip.busy}
          loading={zip.id === 'all'}
          data-testid="popup-all"
          onClick={() => void run('all', allZip)}
        >
          {count} 張一次下載（ZIP）
        </Button>
        {use === 'cutin' || repeat ? (
          <p className="m-0 text-sm text-muted">
            會附一樣長的無聲 MP3，設成切入的音效就播完自動消失。
          </p>
        ) : null}
      </Section>
      <Section title="直接加進 CCFOLIA" description={S.roomNote} persistKey="holo-popup:room">
        <Button
          wrap
          disabled={zip.busy}
          loading={zip.id === 'room'}
          data-testid="popup-room"
          onClick={() => void run('room', roomZip)}
        >
          下載房間 ZIP（{use === 'cutin' ? '只加切入' : '只加螢幕面板'}）
        </Button>
        <p className="m-0 text-sm text-muted">{use === 'cutin' ? S.cutinNote : S.panelNote}</p>
      </Section>
      <Section title={`只存「${name}」`} persistKey="holo-popup:one">
        <PictureMotionExport
          clip={clip}
          name={name}
          playback={playback}
          format="webp"
          fps={20}
          fixedPlays={repeat ? 0 : 1}
          colorOptions={[256, 128, 64, 0]}
          webpQuality={0.85}
          sequence
        />
      </Section>
    </div>
  );
}
