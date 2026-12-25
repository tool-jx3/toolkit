/**
 * 聲音頻譜謎題：把字、圖案或圖片藏進一段聲音，用頻譜圖才看得到。
 * 規格：docs/refactor/specs/spectro-puzzle.md。
 */
import { Code2, Download, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { addImageFile, importAssetFiles, referencedAssetIds, useAssetImage } from '@/core/assets';
import { type PcmAudio, wavBlob } from '@/core/audio';
import { AMBIENCE_CATEGORIES, ambienceSound, soundsInCategory } from '@/core/audio/ambience';
import { encodeMp3 } from '@/core/audio/mp3';
import { downloadBlob, readAsDataUrl, safeFileName } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import { emblemOptions } from '@/core/vector/emblems';
import {
  AudioDrop,
  Button,
  ImageDrop,
  type IssueItem,
  IssueList,
  Section,
  Segmented,
  Tabs,
  Transport,
  useAudioPlayback,
  usePlaybackTime,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { InteractiveHtmlDialog } from '@/ui/InteractiveHtmlDialog';
import type { PlaybackClock } from '@/ui/usePlayback';
import { VIEW_COLS, VIEW_ROWS } from './dsp';
import { mountSpectro } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss, viewMax } from './exportHtml';
import { buildMask } from './mask';
import {
  assets,
  bandOf,
  LIMITS,
  MAX_COVER,
  MIN_SPAN,
  type SpectroDoc,
  TEXT_MAX,
  tool,
} from './model';
import { addCover, finished, player, request, useSession } from './session';
import { S } from './strings';

const F = createDocFields(tool);
const range = (k: keyof typeof LIMITS, step = 1) => ({
  min: LIMITS[k][0],
  max: LIMITS[k][1],
  step,
});
const clock = (t: number) => {
  const s = Math.max(0, t);
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};

/* ---------- 設定 ---------- */

function HideTab() {
  const toast = useToast();
  const source = tool.use((d) => d.source);
  const image = tool.use((d) => d.image);
  const add = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const added = await addImageFile(assets, file, { maxSide: 1200 });
      tool.edit((d) => {
        d.image = added.ref;
        d.source = 'image';
      });
      if (!added.persisted)
        toast({ title: '這張圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch {
      toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要藏的東西" persistKey="spectro-puzzle:source">
        <F.Seg
          label="種類"
          get={(d) => d.source}
          set={(d, v) => {
            d.source = v === 'image' && !d.image ? 'text' : v;
          }}
          options={[
            { value: 'text', label: '文字' },
            { value: 'emblem', label: '圖案' },
            { value: 'image', label: '圖片', disabled: !image },
          ]}
        />
        {source === 'text' ? (
          <>
            <F.Text
              label="文字"
              hint="越短越清楚；換行最多 4 行。"
              rows={2}
              maxLength={TEXT_MAX}
              testId="spectro-text"
              {...F.on('text')}
            />
            <F.Seg
              label="字型"
              {...F.on('font')}
              options={[
                { value: 'sans', label: '黑體' },
                { value: 'serif', label: '明體' },
                { value: 'mono', label: '等寬' },
              ]}
            />
          </>
        ) : null}
        {source === 'emblem' ? (
          <F.Pick label="圖案" options={emblemOptions()} {...F.on('emblem')} />
        ) : null}
        <ImageDrop
          library="item"
          label="拖放或貼上圖片"
          hint="黑底白圖最清楚；照片要對比強。"
          onFiles={(f) => pageImageSaves().track(add(f))}
        />
        {image ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">
              {image.name || '圖片'}（{image.width} × {image.height}）
            </span>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() =>
                tool.edit((d) => {
                  d.image = null;
                  if (d.source === 'image') d.source = 'text';
                })
              }
            >
              拿掉
            </Button>
          </div>
        ) : null}
        <F.Switch
          label="黑白相反"
          hint="白底黑字的圖打開這個；聲音會變得很吵。"
          {...F.on('invert')}
        />
      </Section>
    </div>
  );
}

function SoundTab() {
  const toast = useToast();
  const d = tool.use((x) => x);
  const band = bandOf(d);
  const add = async (file: File) => {
    try {
      const { id, persisted } = await addCover(file);
      tool.edit((x) => {
        x.coverFile = { id, name: file.name.slice(0, 200) };
        x.cover = 'file';
      });
      if (!persisted) toast({ title: '這個音檔沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch (e) {
      toast({
        title: `讀不了「${file.name}」`,
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖在聲音裡的位置" persistKey="spectro-puzzle:band">
        <F.Slide
          label="圖有多長"
          hint="一句話大約 5～10 秒；太短字會擠在一起。"
          {...range('seconds', 0.5)}
          unit="秒"
          {...F.on('seconds')}
        />
        <F.Slide
          label="最低的頻率"
          hint="人聲和環境音多半在 2000 Hz 以下，圖放高一點就不會被蓋住。"
          {...range('low', 100)}
          unit="Hz"
          {...F.on('low')}
        />
        <F.Slide
          label="最高的頻率"
          hint={
            d.high - d.low < MIN_SPAN
              ? `上下至少差 ${MIN_SPAN} Hz，實際用 ${band.low}～${band.high} Hz。`
              : undefined
          }
          {...range('high', 100)}
          unit="Hz"
          {...F.on('high')}
        />
        <F.Slide
          label="細緻"
          hint="圖切成幾條橫線；越多越清楚，聲音也越厚。"
          {...range('rows', 8)}
          unit="條"
          {...F.on('rows')}
        />
        <F.Seg
          label="玩家的軟體用哪種刻度"
          hint="本站的頻譜圖與多數軟體的線性刻度選「線性」；對數刻度的軟體選「對數」，圖才不會變形。"
          {...F.on('scale')}
          options={[
            { value: 'linear', label: '線性' },
            { value: 'log', label: '對數' },
          ]}
        />
      </Section>
      <Section title="音量與前後" persistKey="spectro-puzzle:level">
        <F.Slide label="圖的音量" {...range('level')} {...F.on('level')} />
        <F.Slide label="前面留白" {...range('lead', 0.5)} unit="秒" {...F.on('lead')} />
        <F.Slide label="後面留白" {...range('tail', 0.5)} unit="秒" {...F.on('tail')} />
      </Section>
      <Section title="蓋在上面的聲音" persistKey="spectro-puzzle:cover">
        <F.Seg
          label="種類"
          get={(x) => x.cover}
          set={(x, v) => {
            x.cover = v === 'file' && !x.coverFile ? 'none' : v;
          }}
          options={[
            { value: 'none', label: '沒有' },
            { value: 'ambience', label: '環境音' },
            { value: 'file', label: '自己的音檔', disabled: !d.coverFile },
          ]}
        />
        {d.cover === 'ambience' ? (
          <F.Pick<string>
            label="環境音"
            hint="和環境音混音器同一組，都是程式合成的。"
            {...F.on('ambience')}
            options={AMBIENCE_CATEGORIES.map((c) => ({
              label: c.label,
              options: soundsInCategory(c.id).map((s) => ({ value: s.id, label: s.label })),
            }))}
          />
        ) : null}
        <AudioDrop
          sounds="ambience"
          label="把音檔拖到這裡"
          buttonLabel="選擇音檔"
          onFile={(f) => void add(f)}
          onReject={() => toast({ title: '這不是音檔', tone: 'danger' })}
          aria-label="蓋在上面的音檔"
        />
        <p className="m-0 text-xs text-muted">
          可以用自己的配樂或錄好的台詞，只用前 {MAX_COVER / 60} 分鐘。
        </p>
        {d.coverFile ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{d.coverFile.name}</span>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() =>
                tool.edit((x) => {
                  x.coverFile = null;
                  if (x.cover === 'file') x.cover = 'none';
                })
              }
            >
              拿掉
            </Button>
          </div>
        ) : null}
        {d.cover !== 'none' ? (
          <F.Slide
            label={`${d.cover === 'file' ? '音檔' : (ambienceSound(d.ambience)?.label ?? '環境音')}的音量`}
            {...range('coverLevel')}
            {...F.on('coverLevel')}
          />
        ) : null}
      </Section>
    </div>
  );
}

async function encode(pcm: PcmAudio, format: SpectroDoc['format']): Promise<Blob> {
  if (format === 'wav') return wavBlob(pcm);
  const bytes = await encodeMp3(pcm, { kbps: 192 });
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'audio/mpeg' });
}

function PlayerTab() {
  const toast = useToast();
  const d = tool.use((x) => x);
  const seconds = useSession((s) => s.result?.seconds ?? 0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const build = useCallback(
    async () => buildHtml(d, await readAsDataUrl(await encode(await finished(), d.format))),
    [d],
  );
  const mb = d.format === 'mp3' ? (seconds * 24) / 1000 : (seconds * 88.2) / 1000;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="玩家的網頁" persistKey="spectro-puzzle:page">
        <F.Text label="標題" maxLength={60} {...F.on('title')} />
        <F.Text label="說明" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Pick
          label="頻譜圖"
          {...F.on('view')}
          options={[
            { value: 'button', label: '按了才打開', description: '玩家要想到去看頻譜圖。' },
            { value: 'live', label: '邊播邊畫', description: '圖跟著聲音慢慢出現。' },
            { value: 'none', label: '不給', description: '只有聲音，玩家要自己找軟體看。' },
          ]}
        />
        <F.Color label="強調色" {...F.on('accent')} />
        <Button
          ref={trigger}
          variant="primary"
          icon={<Code2 />}
          onClick={() => setOpen(true)}
          data-testid="spectro-html"
        >
          玩家的 HTML
        </Button>
      </Section>
      <Section title="只要聲音" persistKey="spectro-puzzle:audio">
        <F.Seg
          label="格式"
          hint={d.format === 'mp3' ? '192 kbps。CCFOLIA 可以用。' : '沒有壓縮，圖最清楚；檔案大。'}
          {...F.on('format')}
          options={[
            { value: 'mp3', label: 'MP3' },
            { value: 'wav', label: 'WAV' },
          ]}
        />
        <p className="m-0 text-sm text-muted">
          {clock(seconds)}，大約 {mb.toFixed(1)} MB。
        </p>
        <Button
          icon={<Download />}
          loading={busy}
          disabled={busy}
          data-testid="spectro-download"
          onClick={async () => {
            setBusy(true);
            try {
              const name = safeFileName(`${d.title.trim() || S.name}.${d.format}`);
              downloadBlob(await encode(await finished(), d.format), name);
              toast({ title: `已下載 ${name}`, tone: 'success' });
            } catch (e) {
              toast({
                title: '匯出失敗',
                description: e instanceof Error ? e.message : undefined,
                tone: 'danger',
              });
            } finally {
              setBusy(false);
            }
          }}
        >
          下載 {d.format.toUpperCase()}
        </Button>
      </Section>
      <InteractiveHtmlDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.html}
        build={build}
        fileName={htmlFileName(d)}
        returnFocus={trigger.current}
        data-testid="spectro-html-dialog"
      />
    </div>
  );
}

/* ---------- 預覽 ---------- */

function Playhead({ time, duration }: { time: PlaybackClock; duration: number }) {
  const t = usePlaybackTime(time);
  return (
    <span
      className="pointer-events-none absolute inset-y-0 w-0.5 bg-danger"
      style={{ left: `${duration > 0 ? Math.min(100, (t / duration) * 100) : 0}%` }}
    />
  );
}

function Chart() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const result = useSession((s) => s.result);
  const busy = useSession((s) => s.busy);
  const error = useSession((s) => s.error);
  const max = viewMax(tool.use((d) => d));
  const playback = useAudioPlayback(player);
  useLayoutEffect(() => {
    if (result) canvas.current?.getContext('2d')?.putImageData(result.image, 0, 0);
  }, [result]);
  const items: IssueItem[] = [];
  if (error) items.push({ level: 'error', message: error });
  if (result && !busy) {
    const c = result.clarity;
    items.push(
      c >= 20
        ? { level: 'info', message: '看得很清楚。' }
        : c >= 10
          ? { level: 'info', message: '看得出來，但有點淡。想清楚一點就把圖的音量調大。' }
          : {
              level: 'warning',
              message:
                '幾乎看不出來：圖的音量太小，或被上面的聲音蓋住。調大圖的音量，或把頻率移到別的地方。',
            },
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative overflow-hidden rounded-md border border-border bg-black">
        <canvas
          ref={canvas}
          width={VIEW_COLS}
          height={VIEW_ROWS}
          role="img"
          aria-label="成品的頻譜圖"
          data-testid="spectro-canvas"
          data-busy={busy}
          className="block h-auto w-full"
        />
        <Playhead time={playback.clock} duration={playback.duration} />
        <div
          className="pointer-events-none absolute inset-y-1 left-2 flex flex-col justify-between text-xs"
          style={{ color: 'rgb(255 255 255 / 0.7)' }}
        >
          {[1, 0.75, 0.5, 0.25, 0].map((k) => (
            <span key={k}>{Math.round(max * k) / 1000} kHz</span>
          ))}
        </div>
      </div>
      <Transport {...playback} fps={10} formatTime={clock} />
      <div data-testid="spectro-status">
        <IssueList items={items} aria-label="檢查結果" />
      </div>
    </div>
  );
}

function TryOut() {
  const root = useRef<HTMLDivElement>(null);
  const d = tool.use((x) => x);
  const result = useSession((s) => s.result);
  useEffect(() => {
    const el = root.current;
    if (!el || !result) return;
    let handle: ReturnType<typeof mountSpectro> | null = null;
    let live = true;
    void readAsDataUrl(wavBlob(result.pcm)).then((url) => {
      if (live) handle = mountSpectro(el, playConfig(d, url));
    });
    return () => {
      live = false;
      handle?.destroy();
    };
  }, [d, result]);
  return (
    <>
      <style>{playCss('#spectro-play')}</style>
      <div id="spectro-play" ref={root} data-testid="spectro-play" />
    </>
  );
}

export function App() {
  const d = tool.use((x) => x);
  const { bitmap, status } = useAssetImage(assets, d.source === 'image' ? d.image?.id : null);
  const [mode, setMode] = useState<'chart' | 'play'>('chart');
  const { source, text, font, emblem, invert, rows, seconds } = d;
  const mask = useMemo(
    () =>
      source === 'image' && !bitmap
        ? null
        : buildMask({ source, text, font, emblem, invert, rows, seconds }, bitmap),
    [source, text, font, emblem, invert, rows, seconds, bitmap],
  );
  const { low, high, scale, lead, tail, level, coverLevel, cover, ambience } = d;
  const file = cover === 'file' ? (d.coverFile?.id ?? null) : null;
  useEffect(() => {
    if (!mask) return;
    const shape = { low, high, scale };
    request({
      mask,
      band: bandOf(shape),
      seconds,
      lead,
      tail,
      level,
      coverLevel,
      maxHz: viewMax(shape),
      ambience: cover === 'ambience' ? ambience : null,
      file,
    });
  }, [mask, low, high, scale, seconds, lead, tail, level, coverLevel, cover, ambience, file]);
  useEffect(() => {
    const t = setTimeout(() => {
      void assets
        .gcStale(referencedAssetIds(tool.store, (x) => [x.image?.id, x.coverFile?.id]))
        .catch(() => undefined);
    }, 5000);
    return () => {
      clearTimeout(t);
      player.pause();
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      getFiles={async () => {
        const now = tool.now();
        return assets.exportFiles(
          [now.image?.id, now.coverFile?.id].filter((x): x is string => !!x),
        );
      }}
      beforeLoad={async (next, files) => {
        await importAssetFiles(assets, files.entries());
        for (const id of [next.image?.id, next.coverFile?.id])
          if (id && !(await assets.get(id))) throw new Error('專案檔裡少了圖片或音檔。');
      }}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="hide"
          items={[
            { value: 'hide', label: '藏什麼', content: <HideTab /> },
            { value: 'sound', label: '聲音', content: <SoundTab /> },
            { value: 'player', label: '給玩家', content: <PlayerTab /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'chart' | 'play'>
            aria-label="預覽"
            value={mode}
            onValueChange={(v) => {
              player.pause();
              setMode(v);
            }}
            options={[
              { value: 'chart', label: '頻譜圖' },
              { value: 'play', label: '玩家的畫面' },
            ]}
          />
          {status === 'missing' ? (
            <IssueList
              items={[{ level: 'error', message: '這個瀏覽器找不到圖片，請重新放一次。' }]}
            />
          ) : null}
          {mode === 'chart' ? <Chart /> : <TryOut />}
        </div>
      }
    />
  );
}
