/** 直播倒數時鐘：疊在直播畫面上的倒數，歸零時有演出。規格：docs/refactor/specs/countdown-clock.md */
import { Download } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { downloadText } from '@/core/files';
import {
  Button,
  Field,
  FontPicker,
  Notice,
  Section,
  Segmented,
  Stage,
  Tabs,
  TextInput,
  ThumbChoice,
  useToast,
} from '@/ui';
import { SourceUrlField } from '@/ui/CssExport';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { SessionPickButton } from '@/ui/SessionPickButton';
import { usePictureFonts } from '@/ui/usePictureFonts';
import type { Playback } from '@/ui/usePlayback';
import { makeKit } from './clock/kit';
import { goalOf } from './clock/run';
import { PAINTERS } from './clock/scenes';
import {
  BURST_IDS,
  type ClockSpec,
  charsOf,
  LIMITS,
  LOOKS,
  lookOf,
  SCENE_IDS,
  type SceneId,
  SHAPE_IDS,
  SHAPES,
  TEXT_MAX,
  UNIT_IDS,
  ZONE_IDS,
} from './clock/spec';
import {
  clockClip,
  clockText,
  clockUrl,
  fileBase,
  offlineHtml,
  paintAt,
  panelUrl,
} from './exporting';
import { type ClockDoc, fillFrom, OCCASIONS, occasion, spanText, specOf, tool } from './model';
import {
  BURST_LABEL,
  OCCASION_LABEL,
  S,
  SCENE_LABEL,
  SCENE_NOTE,
  SHAPE_LABEL,
  UNIT_LABEL,
  ZONE_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const range = ([min, max]: readonly [number, number]) => ({ min, max });

/** 每半秒重算一次的現在時刻 */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function GoalLine() {
  const at = tool.use((d) => d.at);
  const zone = tool.use((d) => d.zone);
  const early = tool.use((d) => d.early);
  const now = useNow();
  const goal = goalOf(at, zone) - early * 1000;
  if (goal <= now) return <Notice tone="warning">{S.passed}</Notice>;
  const d = new Date(goal);
  const seconds = d.getSeconds() ? `:${String(d.getSeconds()).padStart(2, '0')}` : '';
  const when = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${clockText(goal)}${seconds}`;
  return (
    <p className="m-0 text-sm text-muted" data-testid="goal">
      {S.goal(when, spanText((goal - now) / 1000))}
    </p>
  );
}

function TimeTab() {
  const at = tool.use((d) => d.at);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="倒數到什麼時候"
        description="按一個節日，日期、場景與文字會一起換好。"
        persistKey="countdown-clock:goal"
      >
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((id) => (
            <Button
              key={id}
              size="sm"
              onClick={() => tool.edit((d) => Object.assign(d, occasion(id, new Date())))}
            >
              {OCCASION_LABEL[id]}
            </Button>
          ))}
        </div>
        <SessionPickButton
          fills="日期與時刻、歸零之後的字"
          onPick={(s) => tool.edit((d) => fillFrom(d, s))}
        />
        <Field label="日期與時刻">
          <TextInput
            type="datetime-local"
            value={at}
            onFocus={tool.gesture.begin}
            onBlur={tool.gesture.commit}
            onChange={(e) => {
              const v = e.target.value.slice(0, 16);
              /* 打到一半（年份還沒打完）時先不改 */
              if (/^(19[7-9]|2[01]\d)\d-/.test(v))
                tool.edit((d) => {
                  d.at = v;
                });
            }}
          />
        </Field>
        <F.Pick label="哪裡的時間" {...F.on('zone')} options={opts(ZONE_IDS, ZONE_LABEL)} />
        <GoalLine />
      </Section>
      <Section title="細部時間" persistKey="countdown-clock:detail">
        <F.Num
          label="提早歸零"
          hint="直播會慢幾秒。填慢了幾秒，觀眾的畫面就剛好在零點歸零。"
          {...range(LIMITS.early)}
          step={0.5}
          unit="秒"
          {...F.on('early')}
        />
        <F.Num label="最後幾秒場景開始變化" {...range(LIMITS.rise)} unit="秒" {...F.on('rise')} />
        <F.Num
          label="最後幾秒換成大數字"
          hint="0 是不要。"
          {...range(LIMITS.final)}
          unit="秒"
          {...F.on('final')}
        />
        <F.Num
          label="剩幾分鐘才出現"
          hint="0 是一直都在。"
          {...range(LIMITS.from)}
          unit="分"
          {...F.on('from')}
        />
        <F.Num
          label="歸零後幾秒消失"
          hint="0 是留在畫面上。"
          {...range(LIMITS.after)}
          unit="秒"
          {...F.on('after')}
        />
      </Section>
    </div>
  );
}

const THUMB = { width: 192, height: 120 };
const thumbKit = makeKit();
/** 小圖只畫場景：0～1 從剩 60 秒走到歸零後 6 秒 */
function drawThumb(c: CanvasRenderingContext2D, scene: SceneId, u: number): void {
  const { width: W, height: H } = THUMB;
  const left = 60 - u * 66;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  PAINTERS[scene](thumbKit, c, {
    W,
    H,
    x: W / 2,
    y: H * (LOOKS[scene].mid ? 0.5 : 0.68),
    u: H / 100,
    t: 5000 - left,
    left,
    rise: Math.min(1, 1 - left / 60),
    done: left <= 0 ? -left : -1,
    accent: LOOKS[scene].accent,
  });
  c.restore();
}

function LookTab() {
  const scene = tool.use((d) => d.scene);
  const accent = tool.use((d) => d.accent);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="場景" description={SCENE_NOTE[scene]} persistKey="countdown-clock:scene">
        <ThumbChoice<SceneId>
          aria-label="場景"
          value={scene}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.scene = v;
            })
          }
          options={opts(SCENE_IDS, SCENE_LABEL)}
          draw={drawThumb}
          thumbWidth={THUMB.width}
          thumbHeight={THUMB.height}
          stillTime={0.8}
          frames={132}
          fps={24}
        />
      </Section>
      <Section title="樣子" persistKey="countdown-clock:shape">
        <F.Seg label="形狀" {...F.on('shape')} options={opts(SHAPE_IDS, SHAPE_LABEL)} />
        <F.Color
          label="重點色"
          get={(d) => d.accent || LOOKS[d.scene].accent}
          set={(d, v) => {
            d.accent = v.slice(0, 7);
          }}
        />
        {accent && (
          <div>
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.accent = '';
                })
              }
            >
              換回場景的顏色
            </Button>
          </div>
        )}
        <F.Seg
          label="歸零時"
          {...F.on('burst')}
          options={opts(BURST_IDS, BURST_LABEL)}
          columns={3}
        />
        <F.Switch label="動態" hint="關掉後場景不會動，倒數照走。" {...F.on('motion')} />
      </Section>
    </div>
  );
}

function WordsTab() {
  const font = tool.use((d) => d.font);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="文字" persistKey="countdown-clock:words">
        <F.Text label="倒數時上面的字" maxLength={TEXT_MAX.label} {...F.on('label')} />
        <F.Text label="歸零後的大字" maxLength={TEXT_MAX.big} {...F.on('big')} />
        <F.Text label="歸零後下面的字" maxLength={TEXT_MAX.sub} {...F.on('sub')} />
        <F.Seg label="時間的寫法" {...F.on('units')} options={opts(UNIT_IDS, UNIT_LABEL)} />
        <F.Switch label="寫出現在幾點" {...F.on('now')} />
      </Section>
      <Section title="字型" persistKey="countdown-clock:font">
        <Field label="字型">
          <FontPicker
            mode="css"
            value={font}
            onChange={(v) =>
              tool.edit((d) => {
                d.font = v;
              })
            }
            showWeight={!!font.family}
            previewText="2027 新年快樂"
            inherit={{ label: S.fontInherit, description: S.fontInheritHint }}
            localFontNote={S.fontLocal}
          />
        </Field>
      </Section>
    </div>
  );
}

function ObsTab() {
  const spec = specOf(useDeferredValue(tool.use((d) => d)));
  const size = SHAPES[spec.shape];
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const { html, missing } = await offlineHtml(spec);
      downloadText(html, `${fileBase(spec)}.html`, 'text/html;charset=utf-8');
      if (missing) toast({ title: S.offlineNote, tone: 'warning' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時鐘" persistKey="countdown-clock:obs">
        <Field label="時鐘的網址">
          <SourceUrlField url={clockUrl(spec)} copiedMessage={S.copied} />
        </Field>
        <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 text-sm">
          <li>在 OBS 的「來源」按「＋」，選「瀏覽器」。</li>
          <li>「網址」貼上面的網址。</li>
          <li data-testid="source-size">
            「寬度」填 {size.w}，「高度」填 {size.h}。
          </li>
          <li>按「確定」，再拖到想放的位置。想縮小就直接拉外框，不要改寬度與高度。</li>
        </ol>
        <p className="m-0 text-sm text-muted">改了設定，網址就會變，要重新貼一次。</p>
      </Section>
      <Section title="控制面板" persistKey="countdown-clock:panel">
        <Field label="控制面板的網址">
          <SourceUrlField url={panelUrl()} copiedMessage={S.panelCopied} />
        </Field>
        <p className="m-0 text-sm text-muted">{S.panelNote}</p>
      </Section>
      <Section title="不用網路的檔案" persistKey="countdown-clock:offline">
        <div>
          <Button icon={<Download />} onClick={save} disabled={busy}>
            {busy ? '正在準備…' : '下載 HTML'}
          </Button>
        </div>
        <p className="m-0 text-sm text-muted">{S.offlineHow}</p>
      </Section>
    </div>
  );
}

function MotionTab({
  spec,
  playback,
  lead,
}: {
  spec: ClockSpec;
  playback: Playback;
  lead: number;
}) {
  const before = tool.use((d) => d.before);
  const tail = tool.use((d) => d.tail);
  const clip = useMemo(() => clockClip(spec, before, tail), [spec, before, tail]);
  /* 存 PNG 時用預覽停住的那一刻，換算成這一段的時間 */
  const own = useMemo<Playback>(
    () => ({
      ...playback,
      clock: {
        get time() {
          return Math.min(before + tail, Math.max(0, playback.clock.time - lead + before));
        },
        subscribe: playback.clock.subscribe,
      },
    }),
    [playback, lead, before, tail],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="長度"
        description="只有歸零前後的一小段，放在 CCFOLIA 或影片裡用。"
        persistKey="countdown-clock:clip"
      >
        <F.Num label="歸零前" min={1} max={90} unit="秒" {...F.on('before')} />
        <F.Num label="歸零後" min={1} max={30} unit="秒" {...F.on('tail')} />
      </Section>
      <PictureMotionExport
        clip={clip}
        name={fileBase(spec)}
        playback={own}
        format="webp"
        fps={15}
        plays={1}
      />
    </div>
  );
}

/** 照現在的時間走，和 OBS 裡看到的一樣 */
function LiveStage({ spec, fonts }: { spec: ClockSpec; fonts: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { w, h } = SHAPES[spec.shape];
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好了要重畫
  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const goal = goalOf(spec.at, spec.zone) - spec.early * 1000;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = still ? { ...spec, motion: false } : spec;
    let frame = 0;
    let last = 0;
    const tick = (at: number) => {
      frame = requestAnimationFrame(tick);
      if (at - last < (still ? 250 : 30)) return;
      last = at;
      c.clearRect(0, 0, w, h);
      const now = Date.now();
      paintAt(c, s, (goal - now) / 1000, s.now ? clockText(now) : '');
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [spec, fonts, w, h]);
  return (
    <Stage
      width={w}
      height={h}
      surface="plain"
      defaultBackground={{ kind: 'dark' }}
      aria-label={`${S.name}：現在`}
    >
      <canvas
        ref={canvas}
        width={w}
        height={h}
        data-testid="live-canvas"
        className="block size-full"
      />
    </Stage>
  );
}

export function App() {
  const d = useDeferredValue(tool.use((v: ClockDoc) => v));
  const spec = useMemo(() => specOf(d), [d]);
  const look = lookOf(spec);
  const fonts = usePictureFonts(
    look.font.web ? [[look.font.family, look.font.weight]] : [],
    charsOf(spec),
  );
  const [view, setView] = useState<'zero' | 'now'>('zero');
  /* 預覽從場景開始變化之前 3 秒演到歸零後 10 秒 */
  const lead = spec.rise + 3;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好了要重畫
  const clip = useMemo(() => clockClip(spec, lead, 10), [spec, lead, fonts]);
  const playback = useClipPlayback(clip, 1);
  const jump = useCallback(
    (left: number) => {
      playback.onTimeChange(Math.max(0, lead - left));
      playback.play();
    },
    [playback, lead],
  );
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="time"
          items={[
            { value: 'time', label: '時間', content: <TimeTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            { value: 'words', label: '文字', content: <WordsTab /> },
            { value: 'obs', label: '放進 OBS', content: <ObsTab /> },
            {
              value: 'motion',
              label: '動圖',
              content: <MotionTab spec={spec} playback={playback} lead={lead} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Segmented
              aria-label="看哪一刻"
              value={view}
              onValueChange={setView}
              options={[
                { value: 'zero', label: '歸零前後' },
                { value: 'now', label: '現在' },
              ]}
            />
            {view === 'zero' && (
              <>
                <Button size="sm" onClick={() => jump(spec.final + 2)}>
                  從大數字看
                </Button>
                <Button size="sm" onClick={() => jump(1.5)}>
                  看歸零
                </Button>
              </>
            )}
          </div>
          {view === 'zero' ? (
            /* 疊在直播畫面上的透明畫面：背景鋪滿，預設用深色 */
            <PictureMotionStage
              clip={clip}
              playback={playback}
              label={`${S.name}：歸零前後`}
              testId="clock-canvas"
              surface="plain"
              defaultBackground={{ kind: 'dark' }}
            />
          ) : (
            <LiveStage spec={spec} fonts={fonts} />
          )}
        </div>
      }
    />
  );
}
