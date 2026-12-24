/** 播放以外的四種看法：鏡頭、接點、對設定圖、報告 */
import { ChevronLeft, ChevronRight, Combine, Flag } from 'lucide-react';
import { type CSSProperties, memo, useEffect, useMemo, useState } from 'react';
import { useAssetBitmaps, useAssetImage } from '@/core/assets';
import { Button, cn, Field, Notice, PRESSED_CLASS, Segmented, Select, Slider, Toggle } from '@/ui';
import { PictureStage } from '@/ui/DocToolShell';
import { assets, type CheckDoc, tool, type Video, videoOf } from './model';
import { reportPages } from './report';
import { joinShot, setScene, useSession } from './session';
import { shotAt } from './status';
import { clockText, FINDING, secondsText } from './strings';

/** 三格排成一張的縮圖，只露出其中一格 */
const Still = memo(function Still({
  id,
  part,
  ratio,
  className,
  style,
}: {
  id: string | null;
  part: 0 | 1 | 2;
  ratio: number;
  className?: string;
  style?: CSSProperties;
}) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let alive = true;
    setUrl(undefined);
    if (id) void assets.url(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <span
      aria-hidden
      className={cn('block w-full bg-surface-3 bg-no-repeat', className)}
      style={{
        aspectRatio: ratio,
        backgroundImage: url ? `url("${url}")` : undefined,
        backgroundSize: '300% 100%',
        backgroundPosition: `${part * 50}% 0`,
        ...style,
      }}
    />
  );
});
const ratioOf = (v: Video): number => (v.info ? v.info.width / v.info.height : 16 / 9);
/** 直的影片一排多放幾張 */
const gridOf = (v: Video, big: number): CSSProperties => ({
  gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${Math.round(ratioOf(v) < 1 ? big * 0.6 : big)}px), 1fr))`,
});
const Empty = () => <Notice>影片看完之後，這裡會列出每個鏡頭。</Notice>;

export interface Go {
  /** 到播放的畫面，停在這個時間 */
  seek: (t: number) => void;
  /** 記一個要改的地方 */
  note: (t: number, item?: string, text?: string) => void;
}

export function ShotsView({ video, go }: { video: Video; go: Go }) {
  const [only, setOnly] = useState(false);
  const ready = useSession((s) => !!s.measures[video.id]);
  if (!video.shots.length) return <Empty />;
  const scenes = Math.max(...video.shots.map((s) => s.scene));
  const list = video.shots.map((s, i) => ({ s, i })).filter(({ s }) => !only || !s.ok);
  const left = video.shots.filter((s) => !s.ok).length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span data-testid="shots-left">
          {left ? `還有 ${left} / ${video.shots.length} 個鏡頭沒看` : '每個鏡頭都看過了'}
        </span>
        <Field label="只看還沒看的" layout="inline">
          <Toggle checked={only} onCheckedChange={setOnly} />
        </Field>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0" style={gridOf(video, 300)}>
        {list.map(({ s, i }) => {
          const found = video.findings.filter(
            (f) =>
              !f.hidden &&
              f.start >= s.start - 0.01 &&
              f.start < s.end - 0.01 &&
              f.end - f.start <= s.end - s.start + 0.1,
          );
          const notes = video.notes.filter((n) => !n.done && shotAt(video, n.time) === i).length;
          return (
            <li
              key={s.id}
              data-testid="shot"
              className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface p-2"
            >
              <button
                type="button"
                className="focus-visible:focus-ring flex cursor-pointer gap-0.5 overflow-hidden rounded-sm border-0 bg-transparent p-0"
                aria-label={`播放第 ${i + 1} 個鏡頭`}
                onClick={() => go.seek(s.start)}
              >
                {([0, 1, 2] as const).map((k) => (
                  <Still key={k} id={s.strip} part={k} ratio={ratioOf(video)} />
                ))}
              </button>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                <strong>第 {i + 1} 個</strong>
                <span className="text-xs text-muted tabular-nums">
                  {clockText(s.start)}・{secondsText(s.end - s.start)}
                </span>
              </div>
              {found.length || notes ? (
                <p className="m-0 text-xs">
                  {notes ? <span className="text-danger">要改 {notes} 個　</span> : null}
                  {found.length ? (
                    <span className="text-warning">
                      {[...new Set(found.map((f) => FINDING[f.code].title))].join('、')}
                    </span>
                  ) : null}
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  pressed={s.ok}
                  onClick={() =>
                    tool.edit((d) => {
                      const x = videoOf(d, video.id)?.shots.find((q) => q.id === s.id);
                      if (x) x.ok = !x.ok;
                    })
                  }
                >
                  沒問題
                </Button>
                <Button size="sm" icon={<Flag />} onClick={() => go.note((s.start + s.end) / 2)}>
                  要改
                </Button>
                <Select
                  size="sm"
                  aria-label={`第 ${i + 1} 個鏡頭是哪一場`}
                  className="w-24"
                  value={String(s.scene)}
                  onValueChange={(x) => setScene(video.id, s.id, Number(x))}
                  options={Array.from({ length: scenes + 1 }, (_, k) => ({
                    value: String(k + 1),
                    label: k < scenes ? `第 ${k + 1} 場` : '新的一場',
                  }))}
                />
                {i ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Combine />}
                    disabled={!ready}
                    title={ready ? undefined : '影片要再放一次才能改切點'}
                    onClick={() => void joinShot(video.id, i)}
                  >
                    併到前一個
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function JointsView({ video, go }: { video: Video; go: Go }) {
  const [over, setOver] = useState(false);
  const [mix, setMix] = useState(50);
  if (video.shots.length < 2)
    return video.shots.length ? <Notice>只有一個鏡頭，沒有接點。</Notice> : <Empty />;
  const ratio = ratioOf(video);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="text-muted">左邊是前一個鏡頭的最後一格，右邊是下一個鏡頭的第一格。</span>
        <Field label="疊起來看" layout="inline">
          <Toggle checked={over} onCheckedChange={setOver} />
        </Field>
        {over ? (
          <Field label="後面那格多濃" className="w-56">
            <Slider value={mix} min={0} max={100} step={5} unit="%" onChange={setMix} />
          </Field>
        ) : null}
      </div>
      <ul className="m-0 grid list-none gap-3 p-0" style={gridOf(video, over ? 300 : 420)}>
        {video.shots.slice(1).map((b, i) => {
          const a = video.shots[i]!;
          const same = a.scene === b.scene;
          return (
            <li
              key={b.id}
              data-testid="joint"
              className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface p-2"
            >
              <button
                type="button"
                className="focus-visible:focus-ring relative flex cursor-pointer gap-1 overflow-hidden rounded-sm border-0 bg-transparent p-0"
                aria-label={`播放第 ${i + 1} 和第 ${i + 2} 個鏡頭中間`}
                onClick={() => go.seek(Math.max(a.start, b.start - 0.8))}
              >
                <Still id={a.strip} part={2} ratio={ratio} />
                <Still
                  id={b.strip}
                  part={0}
                  ratio={ratio}
                  className={over ? 'absolute inset-0' : undefined}
                  style={over ? { opacity: mix / 100 } : undefined}
                />
              </button>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <strong>
                  {i + 1} → {i + 2}
                </strong>
                <span className="text-xs text-muted tabular-nums">{clockText(b.start)}</span>
                <span className="text-xs text-muted">
                  {same ? `都是第 ${b.scene} 場` : '換了一場'}
                </span>
                <Button
                  size="sm"
                  icon={<Flag />}
                  className="ml-auto"
                  onClick={() => go.note(b.start, 'joint')}
                >
                  要改
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RefPicture({ id, name }: { id: string; name: string }) {
  const { status } = useAssetImage(assets, id);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let alive = true;
    void assets.url(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  if (status === 'missing')
    return <Notice tone="danger">這張圖讀不到（瀏覽器的資料可能已經清掉），請重新放。</Notice>;
  return url ? (
    <img src={url} alt={name} className="block max-h-[70dvh] w-full rounded-md object-contain" />
  ) : null;
}
export function CompareView({ video, go }: { video: Video; go: Go }) {
  const refs = tool.use((d) => d.refs);
  const [picked, setPicked] = useState('');
  const [part, setPart] = useState<'0' | '1' | '2'>('1');
  if (!video.shots.length) return <Empty />;
  const ref = refs.find((r) => r.id === picked) ?? refs[0];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {refs.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={r === ref}
            onClick={() => setPicked(r.id)}
            className={cn(
              'focus-visible:focus-ring h-7 max-w-40 cursor-pointer truncate rounded-md border px-2.5 text-sm',
              r === ref ? PRESSED_CLASS : 'border-border bg-surface-2 text-fg',
            )}
          >
            {r.name || r.image.name}
          </button>
        ))}
        <Segmented<'0' | '1' | '2'>
          aria-label="看每個鏡頭的哪裡"
          value={part}
          onValueChange={setPart}
          options={[
            { value: '0', label: '開頭' },
            { value: '1', label: '中間' },
            { value: '2', label: '結尾' },
          ]}
        />
      </div>
      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 md:sticky md:top-0 md:self-start">
          {ref ? (
            <RefPicture key={ref.image.id} id={ref.image.id} name={ref.name || ref.image.name} />
          ) : (
            <Notice>
              在「影片」分頁的「設定圖」放角色或道具的圖，這裡就會和每個鏡頭排在一起。
            </Notice>
          )}
        </div>
        <ul
          className="m-0 grid min-w-0 list-none content-start gap-3 p-0"
          style={gridOf(video, 190)}
        >
          {video.shots.map((s, i) => (
            <li key={s.id} className="flex min-w-0 flex-col gap-1">
              <button
                type="button"
                className="focus-visible:focus-ring cursor-pointer overflow-hidden rounded-sm border-0 bg-transparent p-0"
                aria-label={`播放第 ${i + 1} 個鏡頭`}
                onClick={() => go.seek(s.start)}
              >
                <Still id={s.strip} part={Number(part) as 0 | 1 | 2} ratio={ratioOf(video)} />
              </button>
              <div className="flex items-center justify-between gap-1 text-xs text-muted tabular-nums">
                <span>
                  {i + 1}・{clockText(s.start)}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Flag />}
                  onClick={() => go.note((s.start + s.end) / 2, 'face')}
                >
                  要改
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export const framesOf = (v: Video, shots: boolean): string[] =>
  [...v.notes.map((n) => n.frame), ...(shots ? v.shots.map((s) => s.strip) : [])].filter(
    (x): x is string => !!x,
  );
export function PagesView({
  doc,
  video,
  shots,
  done,
}: {
  doc: CheckDoc;
  video: Video;
  shots: boolean;
  done: boolean;
}) {
  const { bitmaps, pending } = useAssetBitmaps(assets, framesOf(video, shots));
  const pages = useMemo(
    () => reportPages(doc, video, bitmaps, { shots, done }),
    [doc, video, bitmaps, shots, done],
  );
  const [at, setAt] = useState(0);
  const i = Math.min(at, pages.length - 1);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Button
          size="sm"
          icon={<ChevronLeft />}
          aria-label="上一頁"
          disabled={i <= 0}
          onClick={() => setAt(i - 1)}
        />
        <span className="tabular-nums" data-testid="report-at">
          {i + 1} / {pages.length} 頁
        </span>
        <Button
          size="sm"
          icon={<ChevronRight />}
          aria-label="下一頁"
          disabled={i >= pages.length - 1}
          onClick={() => setAt(i + 1)}
        />
        {pending ? <span className="text-muted">還在讀圖…</span> : null}
      </div>
      <PictureStage
        picture={pages[i]!}
        label="報告"
        testId="report-canvas"
        backgrounds={[]}
        sharp
        maxViewportHeight="calc(100dvh - 11rem)"
      />
    </div>
  );
}
