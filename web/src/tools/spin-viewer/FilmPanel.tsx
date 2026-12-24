/** 素材：轉圈的影片、動圖，或每個角度各一張的圖（規格 1.3） */
import { RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isAbortError } from '@/core/encode/cancel';
import { Button, Field, Notice, Section, Slider, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { FileDrop, ImageDrop } from '@/ui/ImageDrop';
import { ProgressBar } from '@/ui/ProgressBar';
import {
  type FrameSet,
  findTurn,
  framesFromFiles,
  framesFromReel,
  openReel,
  type Reel,
} from './film';
import { COUNTS, MAX_FRAMES, type SpinDoc, tool } from './model';
import { S } from './strings';

const F = createDocFields(tool);
const MAX_FILM = 200 * 1024 * 1024;
interface Cut {
  start: number;
  end: number;
}
/** 這次開頁放的檔案：重新抽圖用，重新整理後要再放一次 */
let kept: { reel: Reel | null; files: File[]; cut: Cut } = {
  reel: null,
  files: [],
  cut: { start: 0, end: 0 },
};

const onFrames = <K extends keyof SpinDoc['frames']>(k: K) => ({
  get: (d: SpinDoc): SpinDoc['frames'][K] => d.frames[k],
  set: (d: SpinDoc, v: SpinDoc['frames'][K]) => {
    d.frames[k] = v;
  },
});

export function FilmPanel() {
  const toast = useToast();
  const list = tool.use((d) => d.frames.list);
  const solidBack = tool.use((d) => d.frames.solidBack);
  const key = tool.use((d) => d.key);
  const turn = tool.use((d) => d.frames.turn);
  const [reel, setReel] = useState<Reel | null>(kept.reel);
  const [files, setFiles] = useState<File[]>(kept.files);
  const [cut, setCutState] = useState<Cut>(kept.cut);
  const [busy, setBusy] = useState<{ text: string; value: number | null } | null>(null);
  const [error, setError] = useState('');
  const job = useRef<AbortController | null>(null);
  const setCut = (c: Cut) => {
    kept.cut = c;
    setCutState(c);
  };
  useEffect(() => () => job.current?.abort(), []);

  const run = async (work: (signal: AbortSignal) => Promise<void>) => {
    job.current?.abort();
    const mine = new AbortController();
    job.current = mine;
    setError('');
    try {
      await work(mine.signal);
    } catch (e) {
      if (!isAbortError(e) && !mine.signal.aborted)
        setError(e instanceof Error ? e.message : '讀不了這個檔案。');
    } finally {
      if (job.current === mine) {
        job.current = null;
        setBusy(null);
      }
    }
  };
  const store = (r: FrameSet, more: Partial<SpinDoc['frames']> = {}) => {
    tool.edit((d) => {
      d.source = 'frames';
      d.frames = { ...d.frames, list: r.list, crop: r.crop, solidBack: r.solidBack, ...more };
      d.frames.first = Math.min(d.frames.first, r.list.length - 1);
    });
    if (!r.kept) toast({ title: '圖沒有存進瀏覽器，重新整理後會不見', tone: 'warning' });
  };
  const options = (signal: AbortSignal, text: string) => {
    const d = tool.now();
    return {
      key: d.key,
      tolerance: d.tolerance,
      signal,
      onProgress: (value: number) => {
        if (!signal.aborted) setBusy({ text, value });
      },
    };
  };
  const shoot = async (from: Reel, c: Cut, signal: AbortSignal, fresh: boolean) => {
    const count = Number(tool.now().count);
    const r = await framesFromReel(from, { ...options(signal, '抽圖中'), ...c, count });
    store(r, fresh ? { first: 0, turn: 360 } : {});
  };
  const openFilm = (file: File) =>
    run(async (signal) => {
      if (file.size > MAX_FILM) throw new Error('影片太大，請先剪成 200 MB 以下。');
      setBusy({ text: '讀取中', value: null });
      const next = await openReel(file);
      if (signal.aborted) {
        next.close();
        return;
      }
      kept.reel?.close();
      kept = { reel: next, files: [], cut: { start: 0, end: next.duration } };
      setReel(next);
      setFiles([]);
      setBusy({ text: '找轉完一圈的地方', value: null });
      const end = await findTurn(next, 0).catch(() => null);
      if (signal.aborted) return;
      const c = { start: 0, end: end ?? next.duration };
      setCut(c);
      await shoot(next, c, signal, true);
    });
  const openFiles = (all: File[], fresh = true) =>
    run(async (signal) => {
      if (all.length < 2) throw new Error('至少要兩張圖。只有一張立繪時，請用「一到三張立繪」。');
      const some = all.slice(0, MAX_FRAMES);
      kept.reel?.close();
      kept = { reel: null, files: some, cut: { start: 0, end: 0 } };
      setReel(null);
      setFiles(some);
      const r = await framesFromFiles(some, options(signal, '讀圖中'));
      store(r, fresh ? { first: 0, turn: 360 } : {});
      if (all.length > MAX_FRAMES)
        toast({ title: `最多 ${MAX_FRAMES} 張，後面的沒有放進來`, tone: 'warning' });
    });
  const again = () =>
    reel ? run((signal) => shoot(reel, cut, signal, false)) : openFiles(files, false);
  const tenth = (v: number) => Math.round(v * 100) / 100;

  return (
    <>
      <Section title="影片或圖" description={S.clipNote} persistKey="spin-viewer:film">
        <FileDrop
          accept="video/*,image/gif,image/webp,image/apng,image/png"
          label="拖放轉一圈的影片"
          aria-label="轉一圈的影片"
          hint="MP4、WebM，或會動的 GIF、WebP、APNG。"
          paste="off"
          mine={false}
          compact
          onFiles={([f]) => {
            if (f) void openFilm(f);
          }}
        />
        <ImageDrop
          label="或拖放每個角度的圖"
          aria-label="每個角度的圖"
          hint="照檔名排，每張轉一樣多。八張以上比較順。"
          multiple
          paste="off"
          mine={false}
          compact
          onFiles={(f) => void openFiles(f)}
        />
        {busy && (
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm">
                {busy.text}
                {busy.value === null ? '…' : ` ${Math.round(busy.value * 100)}%`}
              </span>
              <ProgressBar value={busy.value} label={busy.text} />
            </div>
            <Button size="sm" icon={<X />} onClick={() => job.current?.abort()}>
              取消
            </Button>
          </div>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        {!busy && list.length > 0 && (
          <p className="m-0 text-sm" data-testid="spin-frames">
            有 {list.length} 張，每張 {list[0]!.width} × {list[0]!.height}。
          </p>
        )}
        {!busy && list.length > 0 && key && solidBack && (
          <Notice tone="warning">背景不是單一顏色，沒有去掉。</Notice>
        )}
      </Section>
      {(reel || files.length > 0) && (
        <Section title="重新抽圖" persistKey="spin-viewer:cut">
          {reel && (
            <>
              <Field label="從第幾秒開始" hint="選角色正對鏡頭的地方。">
                <Slider
                  value={tenth(cut.start)}
                  min={0}
                  max={Math.max(0, tenth(reel.duration - 0.2))}
                  step={0.05}
                  unit="秒"
                  onChange={(start) => setCut({ start, end: Math.max(cut.end, start + 0.2) })}
                />
              </Field>
              <Field label="到第幾秒轉完一圈">
                <Slider
                  value={tenth(cut.end)}
                  min={0.2}
                  max={tenth(reel.duration)}
                  step={0.05}
                  unit="秒"
                  onChange={(end) => setCut({ end, start: Math.min(cut.start, end - 0.2) })}
                />
              </Field>
              <Button
                disabled={!!busy}
                onClick={() =>
                  void run(async () => {
                    setBusy({ text: '找轉完一圈的地方', value: null });
                    const end = await findTurn(reel, cut.start);
                    if (end === null)
                      toast({ title: '找不到轉回開頭的地方，請自己調', tone: 'warning' });
                    else setCut({ start: cut.start, end });
                  })
                }
              >
                自動找轉完一圈的地方
              </Button>
              <F.Seg
                label="抽幾張"
                hint="越多越順，匯出的檔案也越大。"
                {...F.on('count')}
                options={COUNTS.map((v) => ({ value: v, label: `${v} 張` }))}
              />
            </>
          )}
          <Button
            variant="primary"
            icon={<RefreshCw />}
            disabled={!!busy}
            onClick={() => void again()}
          >
            照現在的設定重做
          </Button>
        </Section>
      )}
      {list.length > 0 && (
        <Section title="方向" persistKey="spin-viewer:turn">
          <F.Slide
            label="第幾張是正面"
            min={1}
            max={list.length}
            unit="張"
            get={(d) => d.frames.first + 1}
            set={(d, v) => {
              d.frames.first = v - 1;
            }}
          />
          <F.Switch label="轉的方向相反" hint="往右拖，臉卻往左轉時打開。" {...onFrames('flip')} />
          <F.Slide
            label="一共轉了幾度"
            hint={turn < 360 ? '不到一圈時，轉到底就停。' : '360 是一整圈。'}
            unit="°"
            min={30}
            max={360}
            step={5}
            {...onFrames('turn')}
          />
        </Section>
      )}
    </>
  );
}
