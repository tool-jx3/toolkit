/** 匯出分頁：整套、CCFOLIA 房間 ZIP、正在看的這一個 */
import { useState } from 'react';
import type { CutinFormat } from '@/ccfolia/cutins';
import { loadAssetBitmaps } from '@/core/assets';
import { ensureFonts } from '@/core/fonts';
import { Button, Field, Section, Segmented } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { useWebpSupport } from '@/ui/ExportPanel';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import type { Playback } from '@/ui/usePlayback';
import { useZipJob, type ZipProgress, type ZipResult } from '@/ui/useZipJob';
import type { Bitmaps } from './draw/base';
import { restOf } from './draw/clip';
import { lettersOf } from './draw/letters';
import { assets, type CutinDoc, cueOf, imageIds, SIZE_IDS, TRIGGERS, tool } from './model';
import { roomZip, setZip } from './output';
import { S, SIZE_LABEL, TRIGGER_LABEL } from './strings';

const F = createDocFields(tool);
type Job = (
  d: CutinDoc,
  bitmaps: Bitmaps,
  format: CutinFormat,
  p: ZipProgress,
) => Promise<ZipResult>;

/** 打包前先等圖與字型都到齊 */
async function prepare(d: CutinDoc): Promise<Bitmaps> {
  const text = lettersOf(d);
  const [bitmaps] = await Promise.all([
    loadAssetBitmaps(
      assets,
      imageIds(d).filter((x): x is string => !!x),
    ),
    ensureFonts([
      { ...d.titleFont, text: text.title },
      { ...d.font, text: text.big },
      { ...d.subFont, text: text.small },
    ]),
  ]);
  return bitmaps;
}

export function OutputTab({ clip, playback }: { clip: PictureClip; playback: Playback }) {
  const webp = useWebpSupport();
  const [chosen, setFormat] = useState<CutinFormat>('apng');
  const format: CutinFormat = chosen === 'webp' && !webp ? 'apng' : chosen;
  const count = tool.use((d) => d.verdicts.length);
  const sheet = tool.use((d) => d.sheet);
  const title = tool.use((d) => d.title.replace(/\s+/g, '')) || S.name;
  const word = tool.use((d) => d.verdicts[d.current]?.title.trim() ?? '');
  const cue = tool.use((d) => cueOf(d.verdicts[d.current] ?? d.verdicts[0]!, d.trigger));
  const zip = useZipJob();
  const run = async (id: string, job: Job) => {
    const d = tool.now();
    /* 打包時預覽先停在成品，兩邊一起畫會慢很多 */
    const { playing } = playback;
    playback.pause();
    playback.onTimeChange(restOf(d));
    await zip.run(id, async (p) => {
      p.onProgress(0, '準備圖片與字型');
      return job(d, await prepare(d), format, p);
    });
    if (playing) playback.play();
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {zip.notice}
      <Section
        title="整套"
        description="每一種各一張透明動圖，播一次。"
        persistKey="verdict-cutin:set"
      >
        <F.Pick
          label="尺寸"
          {...F.on('canvas')}
          options={SIZE_IDS.map((value) => ({ value, label: SIZE_LABEL[value] }))}
        />
        <Field
          label="格式"
          hint="APNG 動得比較順；WebP 顏色比較細；GIF 的半透明會變硬邊，也縮得比較小。"
        >
          <Segmented<CutinFormat>
            value={format}
            onValueChange={setFormat}
            options={[
              { value: 'apng', label: 'APNG' },
              { value: 'webp', label: 'WebP', disabled: !webp },
              { value: 'gif', label: 'GIF' },
            ]}
          />
        </Field>
        <Button
          variant="primary"
          wrap
          disabled={zip.busy}
          loading={zip.id === 'set'}
          data-testid="verdict-set"
          onClick={() => void run('set', setZip)}
        >
          {count} 種判定一次下載（ZIP）
        </Button>
        <p className="m-0 text-sm text-muted">超過 CCFOLIA 的 1 MB 時會自動降畫質、縮小。</p>
      </Section>
      <Section title="直接加進 CCFOLIA" description={S.roomNote} persistKey="verdict-cutin:room">
        <F.Pick
          label="什麼時候播"
          hint={S.triggerNote(cue)}
          {...F.on('trigger')}
          options={TRIGGERS.map((value) => ({ value, label: TRIGGER_LABEL[value] }))}
        />
        <Button
          wrap
          disabled={zip.busy}
          loading={zip.id === 'room'}
          data-testid="verdict-room"
          onClick={() => void run('room', roomZip)}
        >
          下載房間 ZIP（只加切入）
        </Button>
      </Section>
      <Section
        title={sheet ? '全部排在一起（展示圖）' : `只存「${word || '這一種'}」`}
        persistKey="verdict-cutin:one"
      >
        {/* 展示圖有好幾組顏色，一開始就用多一點色數；換過去時設定重新來 */}
        <PictureMotionExport
          key={sheet ? 'all' : 'one'}
          clip={clip}
          name={`${title}-${sheet ? '全部' : word || '判定'}`}
          playback={playback}
          format="apng"
          fps={15}
          plays={sheet ? 0 : 1}
          colorOptions={sheet ? [256, 128, 0] : [128, 256, 64, 0]}
          webpQuality={0.82}
          scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
          sequence
        />
      </Section>
    </div>
  );
}
