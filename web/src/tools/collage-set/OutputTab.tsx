/** 匯出分頁：整張（圖或動畫）、分開的元素、每位角色、六種判定、CCFOLIA 房間 ZIP */
import { useState } from 'react';
import { type CutinFormat, cutinZip } from '@/ccfolia/cutins';
import { loadArt } from '@/core/artlib/sources';
import { loadAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Segmented, Toggle } from '@/ui';
import { useWebpSupport } from '@/ui/ExportPanel';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import type { Playback } from '@/ui/usePlayback';
import { useZipJob, type ZipResult } from '@/ui/useZipJob';
import type { ViewId } from './draw/board';
import { artIds, BOARDS, imageIds, type SetDoc } from './model';
import {
  type Bitmaps,
  castZip,
  cutinFiles,
  type Progress,
  piecesZip,
  type RoomBoard,
  roomZip,
} from './output';
import { assets } from './PicPicker';
import { BOARD_LABEL, S, VIEW_LABEL } from './strings';
import { tool } from './themes';
import { ViewPick } from './ViewPick';

type Job = (d: SetDoc, bitmaps: Bitmaps, p: Progress) => Promise<ZipResult>;

/** 打包前先把用到的圖都讀好 */
async function prepare(d: SetDoc): Promise<Bitmaps> {
  const ids = imageIds(d).filter((x): x is string => !!x);
  const [bitmaps] = await Promise.all([
    loadAssetBitmaps(assets, ids),
    ...artIds(d, BOARDS).map(loadArt),
  ]);
  return bitmaps;
}

export function OutputTab({
  clip,
  playback,
  view,
  onView,
}: {
  clip: PictureClip;
  playback: Playback;
  view: ViewId;
  onView: (v: ViewId) => void;
}) {
  const board = tool.use((d) => d.board);
  const title = tool.use((d) => d.words.title) || S.name;
  const count = tool.use((d) => d.cast.length);
  const who = tool.use((d) => d.cast[d.who % d.cast.length]?.name ?? '');
  const verdict = tool.use((d) => d.verdicts[d.verdict]?.title ?? '');
  const webp = useWebpSupport();
  const [format, setFormat] = useState<CutinFormat>('webp');
  const [moving, setMoving] = useState(true);
  const [cutins, setCutins] = useState(true);
  const [roomBoard, setRoomBoard] = useState<RoomBoard | null>(null);
  /* 沒挑過就跟著正在看的那一張 */
  const shape = roomBoard ?? (board === 'wide' ? 'wide' : 'scene');
  const zip = useZipJob();
  const { busy } = zip;
  const run = (id: string, job: Job) =>
    zip.run(id, async (p) => {
      p.onProgress(0, '準備圖片');
      const d = tool.now();
      return job(d, await prepare(d), p);
    });
  const kind: CutinFormat = format === 'webp' && !webp ? 'apng' : format;
  const part = board === 'cutin' ? verdict : board === 'stand' || board === 'mini' ? who : '';
  const name = [title, BOARD_LABEL[board], part, view === 'all' ? '' : VIEW_LABEL[view]]
    .filter(Boolean)
    .join('-');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {zip.notice}
      <Section title="CCFOLIA 房間" persistKey="collage:room" description={S.roomNote}>
        <Field label="房間的形狀">
          <Segmented<RoomBoard>
            value={shape}
            onValueChange={setRoomBoard}
            options={[
              { value: 'scene', label: '16:9' },
              { value: 'wide', label: '橫長（12:5）' },
            ]}
          />
        </Field>
        <Field label="會動的前景" hint="雪、煙、閃爍做成一張會動的面板。" layout="inline">
          <Toggle checked={moving} onCheckedChange={setMoving} />
        </Field>
        <Field label="放六種判定的 cut-in" layout="inline">
          <Toggle checked={cutins} onCheckedChange={setCutins} />
        </Field>
        <Button
          variant="primary"
          wrap
          disabled={busy}
          loading={zip.id === 'room'}
          data-testid="collage-room"
          onClick={() =>
            void run('room', async (d, b, p) => ({
              bytes: await roomZip(d, b, { board: shape, moving, cutins }, p),
              name: `${title}-房間`,
            }))
          }
        >
          下載房間 ZIP
        </Button>
      </Section>
      <Section title={`分開存：${BOARD_LABEL[board]}`} persistKey="collage:pieces">
        <Button
          wrap
          disabled={busy}
          loading={zip.id === 'pieces'}
          data-testid="collage-pieces"
          onClick={() =>
            void run('pieces', async (d, b, p) => ({
              bytes: await piecesZip(d, b, d.board, p),
              name: `${title}-${BOARD_LABEL[d.board]}-元素`,
            }))
          }
        >
          每個元素各一張透明 PNG（ZIP）
        </Button>
        <p className="m-0 text-sm text-muted">角色框另外拆成一人一張。</p>
      </Section>
      <Section title="角色與判定" persistKey="collage:packs">
        <div className="flex flex-wrap gap-2">
          {(['stand', 'mini'] as const).map((b) => (
            <Button
              key={b}
              wrap
              disabled={busy}
              loading={zip.id === b}
              data-testid={`collage-${b}s`}
              onClick={() =>
                void run(b, async (d, m, p) => ({
                  bytes: await castZip(d, m, b, p),
                  name: `${title}-${BOARD_LABEL[b]}`,
                }))
              }
            >
              {b === 'mini' ? `${count} 位的 SD 卡（ZIP）` : `${count} 位的立繪卡（ZIP）`}
            </Button>
          ))}
        </div>
        <Field label="cut-in 的格式">
          <Segmented<CutinFormat>
            value={kind}
            onValueChange={setFormat}
            options={[
              { value: 'webp', label: 'WebP', disabled: !webp },
              { value: 'apng', label: 'APNG' },
              { value: 'gif', label: 'GIF' },
            ]}
          />
        </Field>
        <Button
          wrap
          disabled={busy}
          loading={zip.id === 'cutins'}
          data-testid="collage-cutins"
          onClick={() =>
            void run('cutins', async (d, b, p) => {
              const files = await cutinFiles(d, b, kind, p);
              const big = files.filter((f) => !f.fits).map((f) => f.title);
              return {
                bytes: await cutinZip(files),
                name: `${title}-判定`,
                note: big.length ? `${big.join('、')}超過 1 MB，CCFOLIA 可能放不進去。` : undefined,
              };
            })
          }
        >
          六種判定的動圖（ZIP）
        </Button>
        <p className="m-0 text-sm text-muted">超過 CCFOLIA 的 1 MB 時會自動縮小。</p>
      </Section>
      <Section title="整張" persistKey="collage:whole-out">
        <ViewPick label="匯出哪一層" view={view} onView={onView} />
        <PictureMotionExport
          clip={clip}
          name={name}
          playback={playback}
          format="webp"
          fps={15}
          plays={board === 'cutin' ? 1 : 0}
          colorOptions={[256, 128, 64, 0]}
          webpQuality={0.85}
          scaleOptions={[0.25, 0.5, 0.75, 1]}
          sequence
        />
      </Section>
    </div>
  );
}
