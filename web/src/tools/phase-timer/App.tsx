/** 階段計時器：一段一段倒數，另開玩家視窗。規格：docs/refactor/specs/phase-timer.md */
import { MonitorUp, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createMirrorHost, type MirrorHost } from '@/core/mirror';
import { Button, buttonClass, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { schedulePicture } from './art';
import { Face } from './Face';
import {
  addTime,
  advance,
  forPlayers,
  idle,
  jump,
  leftOf,
  MAX_PHASES,
  newPhase,
  type Phase,
  type PlayerState,
  parseBegin,
  pause,
  type Run,
  readRun,
  schedule,
  showLeft,
  start,
  type TimerDoc,
  TOOL_ID,
  tool,
  totalMinutes,
} from './model';
import { S } from './strings';

const F = createDocFields(tool);
const KEY = `trpg-toolkit:${TOOL_ID}:run`;

let audio: AudioContext | null = null;
/** 按開始時先叫醒，時間到才響得出來 */
function wake() {
  try {
    audio = audio ?? new AudioContext();
    void audio.resume();
  } catch {
    /* 沒有聲音也能用 */
  }
}
function chime(notes: readonly number[]) {
  if (!audio) return;
  const t0 = audio.currentTime;
  for (const [i, f] of notes.entries()) {
    const [o, g] = [audio.createOscillator(), audio.createGain()];
    const t = t0 + i * 0.32;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 1.2);
  }
}

function useRun(): [Run, (fn: (r: Run) => Run) => void] {
  const [run, setRun] = useState<Run>(() => {
    try {
      return advance(
        tool.now(),
        readRun(JSON.parse(localStorage.getItem(KEY) ?? 'null'), tool.now()),
        Date.now(),
      );
    } catch {
      return idle(tool.now());
    }
  });
  const phases = tool.use((d) => d.phases);
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(run));
    } catch {
      /* 存不了就算了，只是重新整理後不會接著跑 */
    }
  }, [run]);
  /* 還沒開始的那一段改了分鐘數、段數變少時跟著改 */
  useEffect(() => {
    setRun((r) =>
      r.state === 'idle' || r.at >= phases.length ? idle({ ...tool.now(), phases }, r.at) : r,
    );
  }, [phases]);
  /* 走到底：響鈴、換段；剩一點時間時先提醒 */
  useEffect(() => {
    if (run.state !== 'running') return;
    let before = leftOf(run, Date.now());
    const t = setInterval(() => {
      const d = tool.now();
      const now = Date.now();
      const r = latest.current;
      const left = leftOf(r, now);
      if (d.sound && d.warn && before > d.warn * 1000 && left <= d.warn * 1000 && left > 0)
        chime([660]);
      before = left;
      const next = advance(d, r, now);
      if (next !== r) {
        if (d.sound) chime([784, 659, 523]);
        setRun(next);
      }
    }, 150);
    return () => clearInterval(t);
  }, [run]);
  return [run, setRun];
}

function PhasesTab({ setRun }: { setRun: (fn: (r: Run) => Run) => void }) {
  const list = tool.use((d) => d.phases);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  const on = <K extends keyof Phase>(k: K) => ({
    get: (d: TimerDoc) => (d.phases[i] ?? newPhase())[k],
    set: (d: TimerDoc, v: Phase[K]) => {
      const x = d.phases[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="階段" persistKey="phase-timer:phases">
        <PickList
          aria-label="階段"
          items={list}
          selectedId={list[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.phases))}
          create={() => newPhase(list.length)}
          name={(p, k) => p.name.trim() || `第 ${k + 1} 段`}
          meta={(p) => `${p.minutes} 分`}
          max={MAX_PHASES}
          min={1}
          addLabel="加一段"
          removeLabel="拿掉這段"
        />
      </Section>
      {i >= 0 ? (
        <Section title="這一段" persistKey="phase-timer:phase">
          <F.Text label="名稱" maxLength={24} testId="phase-name" {...on('name')} />
          <F.Num label="多久" unit="分" min={0.1} max={600} step={0.5} {...on('minutes')} />
          <F.Text label="給玩家看的說明" rows={2} maxLength={200} {...on('note')} />
          <F.Text
            label="主持人的備忘"
            hint="不會出現在玩家視窗。"
            rows={2}
            maxLength={400}
            {...on('memo')}
          />
          <F.Color label="顏色" {...on('color')} />
          <Button onClick={() => setRun((r) => jump(tool.now(), r, i, Date.now()))}>
            從這一段開始
          </Button>
        </Section>
      ) : null}
    </div>
  );
}
function SetupTab() {
  const begin = tool.use((d) => d.begin);
  return (
    <Section title="設定" persistKey="phase-timer:setup">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Switch label="自動進下一段" {...F.on('auto')} />
      <F.Switch label="時間到響一聲" {...F.on('sound')} />
      <F.Num
        label="剩多久先提醒一聲"
        hint="0 是不提醒。"
        unit="秒"
        min={0}
        max={600}
        {...F.on('warn')}
      />
      <F.Switch label="讓玩家看到接下來是什麼" {...F.on('showNext')} />
      <F.Text
        label="預定幾點開始"
        hint="時程表用的。"
        error={parseBegin(begin) === null ? '寫成「19:30」。' : undefined}
        maxLength={8}
        {...F.on('begin')}
      />
    </Section>
  );
}
export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [run, setRun] = useRun();
  const [view, setView] = useState<'timer' | 'plan'>('timer');
  const [host, setHost] = useState<'player' | 'host'>('player');
  const state = useMemo(() => forPlayers(live, run), [live, run]);
  const mirror = useRef<MirrorHost<PlayerState> | null>(null);
  useEffect(() => {
    const h = createMirrorHost<PlayerState>(TOOL_ID);
    mirror.current = h;
    return () => {
      h.close();
      mirror.current = null;
    };
  }, []);
  useEffect(() => mirror.current?.publish(state), [state]);
  const picture = useMemo(() => schedulePicture(d, host === 'host'), [d, host]);
  const phase = live.phases[run.at];
  const running = run.state === 'running';
  const act = (fn: (r: Run) => Run) => {
    wake();
    setRun(fn);
  };
  const plan = schedule(live);
  const name = d.title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={[
        {
          keys: 'space',
          label: '開始／暫停',
          handler: () =>
            act((r) => (r.state === 'running' ? pause(r, Date.now()) : start(r, Date.now()))),
        },
      ]}
      onReset={() => setRun(() => idle(tool.now()))}
      headerActions={
        <a
          href="#player"
          target="trpg-phase-timer"
          rel="opener"
          className={buttonClass('secondary', 'sm')}
          data-testid="open-player"
        >
          <MonitorUp aria-hidden className="size-4" />
          開玩家視窗
        </a>
      }
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="phases"
          items={[
            { value: 'phases', label: '階段', content: <PhasesTab setRun={act} /> },
            { value: 'setup', label: '設定', content: <SetupTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{
                    name: `${name}-時程表${host === 'host' ? '（主持人）' : ''}`,
                    picture,
                  }}
                >
                  <Segmented
                    aria-label="時程表給誰看"
                    value={host}
                    onValueChange={setHost}
                    options={[
                      { value: 'player', label: '給玩家' },
                      { value: 'host', label: '主持人（有備忘）' },
                    ]}
                  />
                </PictureExport>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'timer', label: '計時' },
              { value: 'plan', label: '時程表' },
            ]}
          />
          {view === 'plan' ? (
            <PictureStage picture={picture} label="時程表預覽" testId="timer-canvas" />
          ) : (
            <>
              <div className="mx-auto w-full max-w-3xl [container-type:inline-size]">
                <Face state={state} />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  icon={<SkipBack />}
                  disabled={run.at === 0}
                  onClick={() => act((r) => jump(tool.now(), r, r.at - 1, Date.now()))}
                >
                  上一段
                </Button>
                <Button onClick={() => act((r) => addTime(r, -60000, Date.now()))}>−1 分</Button>
                <Button
                  variant="primary"
                  icon={running ? <Pause /> : <Play />}
                  data-testid="timer-go"
                  disabled={run.state === 'done'}
                  onClick={() =>
                    act((r) =>
                      r.state === 'running' ? pause(r, Date.now()) : start(r, Date.now()),
                    )
                  }
                >
                  {running ? '暫停' : run.state === 'paused' ? '繼續' : '開始'}
                </Button>
                <Button onClick={() => act((r) => addTime(r, 60000, Date.now()))}>＋1 分</Button>
                <Button
                  icon={<SkipForward />}
                  data-testid="timer-next"
                  disabled={run.at >= live.phases.length - 1}
                  onClick={() => act((r) => jump(tool.now(), r, r.at + 1, Date.now()))}
                >
                  下一段
                </Button>
                <Button icon={<RotateCcw />} onClick={() => act((r) => idle(tool.now(), r.at))}>
                  這段重來
                </Button>
              </div>
              {phase?.memo.trim() ? (
                <p className="m-0 whitespace-pre-line rounded-md border border-border bg-surface p-3 text-sm">
                  <strong>備忘：</strong>
                  {phase.memo}
                </p>
              ) : null}
              <ol aria-label="全部的階段" className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                {live.phases.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-current={i === run.at ? 'step' : undefined}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-border bg-surface px-3 py-2 text-left hover:border-border-strong focus-visible:outline-2 focus-visible:outline-focus aria-[current]:border-accent aria-[current]:font-bold"
                      onClick={() => act((r) => jump(tool.now(), r, i, Date.now()))}
                    >
                      <span
                        aria-hidden
                        className="size-3 shrink-0 rounded-full"
                        style={{ background: p.color }}
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {p.name.trim() || `第 ${i + 1} 段`}
                      </span>
                      <span className="text-muted tabular-nums">
                        {plan[i]?.from} 起・{showLeft(p.minutes * 60000)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="m-0 text-right text-muted text-sm">一共 {totalMinutes(live)} 分鐘</p>
            </>
          )}
        </div>
      }
    />
  );
}
