/** 影片那一頁：放影片 → 選範圍與人 → 抓動作；下面是附的動作 */
import { Camera, Play, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Person } from '@/core/doll/photo';
import { isAbortError } from '@/core/encode/cancel';
import { formatModelSize } from '@/core/models';
import { createVideoGrabber, drawVideoFrame, fitWithin } from '@/core/video';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  Notice,
  ProgressBar,
  Section,
  Segmented,
  Slider,
  Toggle,
  useToast,
} from '@/ui';
import { type ModelCache, ModelDownloadPanel, useModelCache } from '@/ui/ModelDownload';
import {
  type CaptureSettings,
  captureTake,
  drawPerson,
  FACE_MODEL,
  findPeople,
  frameCountOf,
  HAND_MODEL,
  openFilm,
  POSE_MODEL,
  POSE_MODEL_HEAVY,
} from './capture';
import { assets, MAX_SECONDS, tool } from './model';
import { Recorder } from './Recorder';
import { boundsOf, type Region } from './region';
import { SAMPLE_IDS } from './samples';
import { type Film, patchLive, patchView, setFilm, useLive, useView } from './session';
import { S, SAMPLE_LABEL } from './strings';
import { takeToText } from './take';

const ACCENT = '#22c55e';
const time = (s: number) => `${s.toFixed(1)} 秒`;

/** 影片的一格，點一下選人 */
function Still({
  film,
  at,
  people,
  picked,
  onPick,
}: {
  film: Film;
  at: number;
  people: readonly Person[];
  picked: number;
  onPick: (i: number) => void;
}) {
  const el = useRef<HTMLCanvasElement>(null);
  const grabber = useRef<ReturnType<typeof createVideoGrabber> | null>(null);
  const size = fitWithin(film.width, film.height, 720, 720);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const g = createVideoGrabber(film.blob);
    grabber.current = g;
    return () => {
      grabber.current = null;
      g.close();
    };
  }, [film]);
  const wanted = useRef(at);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換影片時也要重畫
  useEffect(() => {
    wanted.current = at;
    void grabber.current
      ?.frameAt(at, (v) => {
        const c = el.current;
        /* 拖得很快時只畫最後一次的 */
        if (!c || wanted.current !== at) return;
        const ctx = c.getContext('2d')!;
        drawVideoFrame(ctx, v);
        setShown((n) => n + 1);
      })
      .catch(() => undefined);
  }, [at, film]);
  const marks = useRef<HTMLCanvasElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 底圖換了也要重畫
  useEffect(() => {
    const ctx = marks.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size.width, size.height);
    people.forEach((p, i) => {
      drawPerson(ctx, p, i === picked ? ACCENT : 'rgba(255,255,255,0.75)');
    });
  }, [people, picked, shown]);
  return (
    <div
      className="relative mx-auto max-h-[40dvh] max-w-full overflow-hidden rounded-md bg-black"
      style={{ aspectRatio: `${size.width} / ${size.height}` }}
    >
      <canvas
        ref={el}
        width={size.width}
        height={size.height}
        role="img"
        aria-label={`影片第 ${time(at)}`}
        data-testid="film-still"
        className="block size-full"
      />
      <canvas
        ref={marks}
        width={size.width}
        height={size.height}
        aria-label="找到的人"
        role="img"
        className="pointer-events-none absolute inset-0 size-full"
      />
      {people.length > 1
        ? people.map((p, i) => {
            const b = boundsOf(p);
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: 畫面裡的第幾個人
                key={i}
                type="button"
                aria-label={`第 ${i + 1} 個人`}
                aria-pressed={i === picked}
                onClick={() => onPick(i)}
                className="absolute cursor-pointer rounded-sm border-0 bg-transparent p-0 outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
                style={{
                  left: `${Math.max(0, b.x) * 100}%`,
                  top: `${Math.max(0, b.y) * 100}%`,
                  width: `${b.w * 100}%`,
                  height: `${b.h * 100}%`,
                }}
              >
                <span
                  className="absolute top-0 left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full text-sm font-bold text-white"
                  style={{ background: i === picked ? ACCENT : '#555' }}
                >
                  {i + 1}
                </span>
              </button>
            );
          })
        : null}
    </div>
  );
}

/** 需要的模型一次下載好 */
function useModels(heavy: boolean, fingers: boolean, face: boolean) {
  const all = [
    { spec: POSE_MODEL, cache: useModelCache(POSE_MODEL), on: !heavy },
    { spec: POSE_MODEL_HEAVY, cache: useModelCache(POSE_MODEL_HEAVY), on: heavy },
    { spec: HAND_MODEL, cache: useModelCache(HAND_MODEL), on: fingers },
    { spec: FACE_MODEL, cache: useModelCache(FACE_MODEL), on: face },
  ];
  const fake = typeof window !== 'undefined' && !!window.__motionTracker;
  const need = fake ? [] : all.filter((m) => m.on && m.cache.state.status !== 'ready');
  return {
    ready: !need.length,
    checking: need.some((m) => m.cache.state.status === 'checking'),
    need,
    downloadAll: async () => {
      for (const m of need) await m.cache.download();
    },
  };
}
const waiting = (c: ModelCache) =>
  c.state.status === 'missing' || c.state.status === 'checking' || c.state.status === 'ready';

interface Work {
  done: number;
  total: number;
  found: number;
}
export function FilmTab() {
  const film = useLive((s) => s.film);
  const v = useView((s) => s.data);
  const take = tool.use((d) => d.take);
  const sample = tool.use((d) => d.sample);
  const [record, setRecord] = useState(false);
  const toast = useToast();
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(0);
  const [at, setAt] = useState(0);
  const [people, setPeople] = useState<Person[]>([]);
  const [picked, setPicked] = useState(0);
  const [looking, setLooking] = useState(false);
  const [work, setWork] = useState<Work | null>(null);
  const picture = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);
  const enough = useRef(false);
  const models = useModels(v.heavy, v.fingers, v.face);
  const drop = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!film) return;
    setFrom(0);
    setTo(Math.min(film.duration, 15));
    setAt(0);
    setPeople([]);
  }, [film]);

  const open = useCallback(async (blob: Blob, name: string) => {
    setError('');
    setOpening(true);
    try {
      const f = await openFilm(blob, name);
      if (f.duration < 0.2) {
        URL.revokeObjectURL(f.url);
        throw new Error('這段影片太短了。');
      }
      setFilm(f);
    } catch (e) {
      setError(e instanceof Error ? e.message : '讀不了這段影片。');
    } finally {
      setOpening(false);
    }
  }, []);

  const settings = (): CaptureSettings => {
    const who: Region | null = people.length > 1 ? boundsOf(people[picked]!) : null;
    return { from, to, fps: v.fps, heavy: v.heavy, fingers: v.fingers, face: v.face, who };
  };
  const count = film ? frameCountOf({ from, to, fps: v.fps }) : 0;

  const start = async () => {
    if (!film) return;
    const job = new AbortController();
    abort.current = job;
    enough.current = false;
    setError('');
    setWork({ done: 0, total: count, found: 0 });
    patchLive({ capturing: true });
    let found = 0;
    let last = 0;
    try {
      const got = await captureTake(film, settings(), {
        signal: job.signal,
        enough: () => enough.current,
        onFrame: (done, total, frame, p) => {
          if (p) found++;
          const now = performance.now();
          if (now - last < 120 && done < total) return;
          last = now;
          setWork({ done, total, found });
          const c = picture.current;
          const ctx = c?.getContext('2d');
          if (!c || !ctx) return;
          const s = fitWithin(frame.width, frame.height, 480, 480);
          if (c.width !== s.width || c.height !== s.height) {
            c.width = s.width;
            c.height = s.height;
          }
          ctx.drawImage(frame, 0, 0, s.width, s.height);
          if (p) drawPerson(ctx, p, ACCENT);
        },
      });
      if (!found) throw new Error(S.noPerson);
      const text = takeToText(got);
      const saved = await assets.add(new Blob([text], { type: 'application/json' }));
      const seconds = got.frames.length / got.fps;
      const name = film.name.replace(/\.[^.]+$/, '');
      patchLive({ take: { id: saved.id, take: got }, filmStart: from, filmTake: saved.id });
      tool.edit((d) => {
        d.take = { id: saved.id, name, seconds };
        d.start = 0;
        d.end = 0;
      });
      const miss = got.frames.length - found;
      /* 接著換到「動作」那一頁，所以用提示說 */
      toast({
        title: `抓好了 ${time(seconds)} 的動作。`,
        description:
          [
            miss ? `有 ${miss} 格沒看到人，用前後的動作補起來了。` : '',
            saved.persisted ? '' : '瀏覽器存不下，重新整理後會不見，請先存專案檔。',
          ].join('') || undefined,
        tone: saved.persisted ? 'success' : 'warning',
      });
      patchView({ tab: 'motion', compare: true });
    } catch (e) {
      if (!isAbortError(e))
        setError(
          e instanceof Error && e.message === 'no-simd'
            ? '這個瀏覽器太舊，跑不動辨識的模型。請更新瀏覽器再試。'
            : e instanceof Error
              ? e.message
              : '抓動作時出錯了，請再試一次。',
        );
    } finally {
      abort.current = null;
      setWork(null);
      patchLive({ capturing: false });
    }
  };
  const look = async () => {
    if (!film) return;
    setLooking(true);
    setError('');
    try {
      await new Promise((r) => setTimeout(r, 30));
      const r = await findPeople(film, from, v.heavy);
      setAt(from);
      setPeople(r.people);
      setPicked(0);
      if (!r.people.length) setError('開始的那一格沒有找到人，把「從第幾秒」移到看得到人的地方。');
    } catch {
      setError('找人的時候出錯了，請再試一次。');
    } finally {
      setLooking(false);
    }
  };

  const active = models.need.find((m) => !waiting(m.cache));
  const bytes = models.need.reduce((s, m) => s + m.spec.bytes, 0);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="影片"
        fixed
        description="一個人、全身都在畫面裡、鏡頭不動時抓得最準。影片只在這台裝置上看，不會傳出去。"
      >
        <div ref={drop} className="flex min-w-0 flex-col gap-2">
          <FileDrop
            label={film ? '換一段影片' : '拖放影片到這裡'}
            buttonLabel="選擇影片"
            hint="MP4、MOV、WebM"
            accept="video/*,.mp4,.mov,.webm,.m4v"
            compact={!!film}
            disabled={!!work}
            readNow={false}
            mine={false}
            onFiles={(files) => files[0] && open(files[0], files[0].name)}
            onReject={() => setError('請放影片檔（MP4、MOV、WebM）。')}
          />
          <Button
            icon={<Camera />}
            className="self-start"
            disabled={!!work}
            onClick={() => setRecord(true)}
          >
            用鏡頭錄一段
          </Button>
        </div>
        {opening ? <p className="m-0 text-sm text-muted">正在讀影片…</p> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Recorder
          open={record}
          onClose={() => setRecord(false)}
          onDone={(blob) => {
            setRecord(false);
            void open(blob, '鏡頭錄影');
          }}
        />
      </Section>

      {film && work ? (
        <Section title="正在抓動作" fixed>
          <canvas
            ref={picture}
            {...fitWithin(film.width, film.height, 480, 480)}
            role="img"
            aria-label="正在看的這一格"
            className="mx-auto block max-h-[40dvh] max-w-full rounded-md bg-black"
          />
          <ProgressBar
            value={work.done / work.total}
            label="抓動作的進度"
            valueText={`${work.done}／${work.total} 格`}
          />
          <p className="m-0 text-sm text-muted tabular-nums" data-testid="capture-progress">
            {work.done}／{work.total} 格。這一頁要開著，切到別的分頁會停下來。
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={work.found < v.fps / 2}
              onClick={() => {
                enough.current = true;
              }}
            >
              到這裡就好
            </Button>
            <Button variant="ghost" onClick={() => abort.current?.abort()}>
              取消
            </Button>
          </div>
        </Section>
      ) : null}

      {film && !work ? (
        <Section title="抓哪一段" fixed>
          <Still film={film} at={at} people={people} picked={picked} onPick={setPicked} />
          <Field label="從第幾秒">
            <Slider
              min={0}
              max={Math.max(0.1, Math.round(film.duration * 10) / 10 - 0.1)}
              step={0.1}
              unit="秒"
              value={Math.round(from * 10) / 10}
              onChange={(x) => {
                setFrom(x);
                setAt(x);
                setPeople([]);
                setTo((e) =>
                  Math.min(film.duration, Math.max(x + 0.2, Math.min(e, x + MAX_SECONDS))),
                );
              }}
            />
          </Field>
          <Field label="到第幾秒" hint={`一次最多 ${MAX_SECONDS} 秒。`}>
            <Slider
              min={0.1}
              max={Math.max(0.2, Math.round(film.duration * 10) / 10)}
              step={0.1}
              unit="秒"
              value={Math.round(to * 10) / 10}
              onChange={(x) => {
                const end = Math.min(film.duration, x);
                setTo(end);
                setAt(Math.max(0, end - 0.05));
                setFrom((s) => Math.max(0, Math.min(end - 0.2, Math.max(s, end - MAX_SECONDS))));
                setPeople([]);
              }}
            />
          </Field>
          {models.ready ? (
            <Field
              label="畫面裡有好幾個人"
              hint={
                people.length > 1
                  ? '在上面點要跟的那個人。'
                  : people.length === 1
                    ? '這一格只有一個人，不用選。'
                    : '不選的話，跟著最明顯的那一個。'
              }
            >
              <Button icon={<Users />} loading={looking} disabled={looking} onClick={look}>
                選要跟著誰
              </Button>
            </Field>
          ) : null}
          <Field label="每秒幾格" hint="跳舞、打鬥用 30；手機比較慢時用 15，時間少一半。">
            <Segmented
              fullWidth
              value={String(v.fps)}
              onValueChange={(x) => patchView({ fps: x === '15' ? 15 : 30 })}
              options={[
                { value: '30', label: '30 格' },
                { value: '15', label: '15 格' },
              ]}
            />
          </Field>
          <Field label="手指" layout="inline">
            <Toggle checked={v.fingers} onCheckedChange={(fingers) => patchView({ fingers })} />
          </Field>
          <Field label="表情" hint="眨眼、嘴巴、笑、眼神；給 VRM 角色用。" layout="inline">
            <Toggle checked={v.face} onCheckedChange={(face) => patchView({ face })} />
          </Field>
          <Field
            label="用比較準的模型"
            hint={`手腳交叉、側面比較準；慢兩倍以上，要多下載${formatModelSize(POSE_MODEL_HEAVY.bytes)}。`}
            layout="inline"
          >
            <Toggle checked={v.heavy} onCheckedChange={(heavy) => patchView({ heavy })} />
          </Field>
          {active ? (
            <ModelDownloadPanel spec={active.spec} {...active.cache} />
          ) : models.ready ? (
            <Button
              variant="primary"
              icon={<Play />}
              className="self-start"
              onClick={() => void start()}
            >
              開始抓動作（{count} 格）
            </Button>
          ) : models.checking ? (
            <p className="m-0 text-sm text-muted">正在檢查模型…</p>
          ) : (
            <div className="flex flex-col gap-2" data-testid="models-needed">
              <p className="m-0 text-sm">
                第一次用要下載辨識的模型，{formatModelSize(bytes)}。只要下載一次，存在這個瀏覽器裡。
              </p>
              <p className="m-0 text-xs text-muted">
                來源：Google 的 MediaPipe；授權：Apache-2.0。建議在 Wi-Fi 下下載。
              </p>
              <Button
                variant="primary"
                className="self-start"
                onClick={() => void models.downloadAll()}
              >
                下載模型
              </Button>
            </div>
          )}
        </Section>
      ) : null}

      <Section
        title="附的動作"
        fixed
        description={
          take ? '換成附的動作後，可以按復原換回你抓的。' : '還沒有影片時，先用這幾段試試看。'
        }
      >
        <Chips
          aria-label="附的動作"
          size="md"
          items={SAMPLE_IDS.map((value) => ({ value, label: SAMPLE_LABEL[value] }))}
          value={take ? null : sample}
          onPick={(id) =>
            tool.edit((d) => {
              d.take = null;
              d.sample = id as (typeof SAMPLE_IDS)[number];
              d.start = 0;
              d.end = 0;
            })
          }
        />
      </Section>
    </div>
  );
}
