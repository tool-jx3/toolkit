/** 預覽欄：招牌、時間、換一個樣子、播放閃爍、複製圖片、匯出。 */
import { Copy, Dices, LampCeiling, Pause, Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { copyImage } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { Button, COARSE_POINTER, Notice, Segmented, Stage, useMediaQuery } from '@/ui';
import { ExportArea } from './ExportArea';
import { stillPicture } from './exporting';
import { flickers, wantsSpot } from './lamps';
import { TIMES } from './model';
import { notify, useSignPreview } from './session';
import { docNow, reroll, step, useDoc, useSession, viewNow } from './store';
import { S } from './strings';

const T = S.preview;

export function togglePlay(): void {
  const s = useSession.getState();
  if (s.exporting || (!s.playing && !flickers(docNow()))) return;
  useSession.setState({ playing: !s.playing });
}

/** 複製圖片：照匯出區選的倍率（動圖的格式時用 100%） */
export async function copyPicture(): Promise<void> {
  const v = viewNow();
  const scale = v.format === 'png' || v.format === 'times' ? v.scale : 1;
  const r = await copyImage(
    stillPicture(docNow(), scale).then((c) => canvasToBlob(c, 'image/png')),
  );
  if (r.ok) notify({ title: S.exp.copied, tone: 'success' });
  else
    notify({
      title: r.reason === 'unsupported' ? S.exp.copyUnsupported : S.exp.copyFailed,
      tone: 'warning',
    });
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = useDoc((s) => s.data);
  const { size, ready, failed, playing, exporting, took, notes } = useSession();
  const lost = [...new Set((notes.name?.lost ?? '') + (notes.small?.lost ?? ''))].join('');
  const [copying, setCopying] = useState(false);
  useSignPreview(canvas);
  const can = flickers(d);
  const touch = useMediaQuery(COARSE_POINTER);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Segmented
          size="sm"
          aria-label={S.place.time}
          value={d.time}
          onValueChange={(v) =>
            step((x) => {
              x.time = v;
            })
          }
          options={TIMES.map((t) => ({ value: t, label: S.place.times[t] }))}
        />
        <Button size="sm" icon={<Dices />} onClick={reroll}>
          {S.wear.reroll}
        </Button>
        <Button
          size="sm"
          icon={playing ? <Pause /> : <Play />}
          pressed={playing}
          disabled={!can || exporting}
          title={can ? undefined : T.noFlicker}
          onClick={togglePlay}
        >
          {playing ? T.stop : T.play}
        </Button>
        <Button
          size="sm"
          icon={<Copy />}
          loading={copying}
          disabled={!size}
          onClick={async () => {
            setCopying(true);
            try {
              await copyPicture();
            } finally {
              setCopying(false);
            }
          }}
        >
          {S.exp.copy}
        </Button>
      </div>
      {wantsSpot(d) ? (
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span>{S.place.spotMissing}</span>
          <Button
            size="sm"
            icon={<LampCeiling />}
            onClick={() =>
              step((x) => {
                x.spot = true;
              })
            }
          >
            {S.place.spotTurnOn}
          </Button>
        </p>
      ) : null}
      <Stage width={size?.w ?? 1600} height={size?.h ?? 1000} aria-label={T.label}>
        <canvas
          ref={canvas}
          width={1600}
          height={1000}
          role="img"
          aria-label={T.canvas(d.name.replace(/\s+/g, ' ').trim(), S.kinds[d.kind])}
          data-testid="sign-canvas"
          data-ready={ready}
          data-build={took?.build}
          data-frame={took?.frame}
          className="block size-full"
        />
      </Stage>
      <p className="m-0 flex flex-wrap gap-x-3 text-xs text-muted">
        <span className="tabular-nums" data-testid="sign-size">
          {size ? T.size(size.w, size.h) : T.drawing}
        </span>
        {touch ? null : <span>{T.tip}</span>}
      </p>
      {failed ? <Notice tone="danger">{T.failed}</Notice> : null}
      {lost ? (
        <Notice tone="warning">
          <span data-testid="lost-note">{S.words.lost(lost)}</span>
        </Notice>
      ) : null}
      <ExportArea />
    </div>
  );
}
