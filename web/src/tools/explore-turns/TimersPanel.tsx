/**
 * 計時器（規格 F50～F53）：真實時間（關頁後照樣算）與遊戲時間（跟著回合倒數）。
 * 新增時可以選常用的（火把、提燈、法術）或自己填。
 */
import { Pause, Play, Plus, RotateCcw, Timer as TimerIcon, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  Button,
  cn,
  Dialog,
  Field,
  IconButton,
  NumberInput,
  ProgressBar,
  Segmented,
  TextInput,
  useConfirm,
} from '@/ui';
import { LIMITS, type Timer, type TimerMode } from './model';
import { step, useExplore } from './store';
import { duration, realText, S } from './strings';
import { makeTimer, pauseTimer, remaining, resetTimer, startTimer, timerStatus } from './timers';

/** 有真實時間的計時器在跑時，每 0.5 秒更新一次現在的時刻 */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return active ? now : Date.now();
}

type Unit = 'sec' | 'min' | 'hour' | 'day';
const UNIT_MS: Record<Unit, number> = { sec: 1000, min: 60_000, hour: 3600_000, day: 86_400_000 };

interface Preset {
  name: string;
  mode: TimerMode;
  value: number;
  unit: Unit;
}

/** 常用的計時器（名稱與長度是一般的說法） */
const PRESETS: readonly Preset[] = [
  { name: S.timers.torch, mode: 'real', value: 1, unit: 'hour' },
  { name: S.timers.torch, mode: 'game', value: 1, unit: 'hour' },
  { name: S.timers.lantern, mode: 'game', value: 6, unit: 'hour' },
  { name: S.timers.candle, mode: 'game', value: 1, unit: 'hour' },
  { name: S.timers.spell, mode: 'game', value: 10, unit: 'min' },
  { name: S.timers.spell, mode: 'game', value: 1, unit: 'hour' },
];

const presetText = (p: Preset) =>
  `${p.name} ${p.value} ${S.timers.units[p.unit]}（${p.mode === 'real' ? S.timers.real : S.timers.game}）`;

function AddTimerDialog({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  returnFocus: HTMLElement | null;
}) {
  const [name, setName] = useState('');
  const [mode, setMode] = useState<TimerMode>('game');
  const [value, setValue] = useState(10);
  const [unit, setUnit] = useState<Unit>('min');
  useEffect(() => {
    if (open) {
      setName('');
      setMode('game');
      setValue(10);
      setUnit('min');
    }
  }, [open]);
  const units: Unit[] = mode === 'real' ? ['sec', 'min', 'hour'] : ['min', 'hour', 'day'];
  const add = (start: boolean) => {
    const ms = value * UNIT_MS[unit];
    const total = mode === 'real' ? ms : Math.round(ms / 60_000);
    step((d) => {
      if (d.timers.length >= LIMITS.timers) return;
      const t = makeTimer(name.trim() || S.timers.defaultName, mode, total);
      if (start) startTimer(t, Date.now(), d.minute);
      d.timers.push(t);
    });
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.timers.dialogTitle}
      returnFocus={returnFocus}
      footer={
        <>
          <Button onClick={() => add(false)}>{S.timers.addOnly}</Button>
          <Button variant="primary" onClick={() => add(true)}>
            {S.timers.addStart}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3" data-testid="timer-dialog">
        <Field label={S.timers.presets}>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <Button
                key={presetText(p)}
                size="sm"
                onClick={() => {
                  setName(p.name);
                  setMode(p.mode);
                  setValue(p.value);
                  setUnit(p.unit);
                }}
              >
                {presetText(p)}
              </Button>
            ))}
          </div>
        </Field>
        <Field label={S.timers.name}>
          <TextInput
            value={name}
            maxLength={LIMITS.timerName}
            placeholder={S.timers.namePlaceholder}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label={S.timers.mode} hint={S.timers.modeHint[mode]}>
          <Segmented
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              if (m === 'real' && unit === 'day') setUnit('hour');
              if (m === 'game' && unit === 'sec') setUnit('min');
            }}
            options={[
              { value: 'game', label: S.timers.game },
              { value: 'real', label: S.timers.real },
            ]}
          />
        </Field>
        <Field label={S.timers.length}>
          <div className="flex flex-wrap items-center gap-2">
            <NumberInput value={value} onChange={setValue} min={1} max={999} className="w-28" />
            <Segmented
              aria-label={S.timers.unit}
              value={unit}
              onValueChange={setUnit}
              options={units.map((u) => ({ value: u, label: S.timers.units[u] }))}
            />
          </div>
        </Field>
      </div>
    </Dialog>
  );
}

function TimerRow({
  t,
  now,
  minute,
  turnMinutes,
}: {
  t: Timer;
  now: number;
  minute: number;
  turnMinutes: number;
}) {
  const confirm = useConfirm();
  const left = remaining(t, now, minute);
  const status = timerStatus(t, now, minute);
  const ratio = t.total ? left / t.total : 0;
  const low = status !== 'ended' && ratio <= 1 / 6;
  const label = S.timers.nameOf(t.name);
  const text =
    status === 'ended'
      ? S.timers.ended
      : t.mode === 'real'
        ? realText(left)
        : S.timers.gameLeft(duration(left), Math.ceil(left / Math.max(1, turnMinutes)));
  const toggle = () =>
    step((d) => {
      const x = d.timers.find((y) => y.id === t.id);
      if (!x) return;
      if (timerStatus(x, Date.now(), d.minute) === 'running') pauseTimer(x, Date.now(), d.minute);
      else startTimer(x, Date.now(), d.minute);
    });
  const playLabel =
    status === 'running'
      ? S.timers.pause
      : status === 'ended'
        ? S.timers.restart
        : status === 'paused'
          ? S.timers.resume
          : S.timers.start;
  return (
    <li
      className={cn(
        'flex flex-col gap-1.5 rounded-md border p-2',
        status === 'ended' ? 'border-danger bg-danger-soft' : 'border-border bg-surface-2',
      )}
      data-testid="timer"
      data-name={t.name}
      data-status={status}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
        <span className="rounded-sm bg-surface-3 px-1.5 py-0.5 text-xs text-muted">
          {t.mode === 'real' ? S.timers.real : S.timers.game}
        </span>
        <span
          role="timer"
          aria-label={label}
          className={cn(
            'font-mono tabular-nums',
            status === 'ended' ? 'text-danger' : low ? 'text-warning' : 'text-fg',
          )}
          data-testid="timer-left"
        >
          {text}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <ProgressBar value={ratio} label={label} valueText={text} className="flex-1" />
        <IconButton
          size="sm"
          label={`${playLabel}：${label}`}
          icon={status === 'running' ? <Pause /> : <Play />}
          onClick={toggle}
        />
        <IconButton
          size="sm"
          label={`${S.timers.reset}（${S.timers.resetHint}）：${label}`}
          icon={<RotateCcw />}
          disabled={status === 'ready'}
          onClick={() =>
            step((d) => {
              const x = d.timers.find((y) => y.id === t.id);
              if (x) resetTimer(x);
            })
          }
        />
        <IconButton
          size="sm"
          label={`${S.timers.remove}：${label}`}
          icon={<Trash2 />}
          onClick={async () => {
            if (!(await confirm({ title: S.timers.removeTitle(label), danger: true }))) return;
            step((d) => {
              d.timers = d.timers.filter((y) => y.id !== t.id);
            });
          }}
        />
      </div>
    </li>
  );
}

export function TimersPanel() {
  const timers = useExplore((s) => s.data.timers);
  const minute = useExplore((s) => s.data.minute);
  const turnMinutes = useExplore((s) => s.data.settings.turnMinutes);
  const now = useNow(timers.some((t) => t.mode === 'real' && t.endsAt !== null));
  const [open, setOpen] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const full = timers.length >= LIMITS.timers;
  return (
    <section
      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      aria-labelledby="explore-timers-title"
      data-testid="timers"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="explore-timers-title"
          className="m-0 flex items-center gap-1.5 text-base font-semibold"
        >
          <TimerIcon aria-hidden className="size-4 text-accent" />
          {S.timers.title}
        </h2>
        <Button
          ref={addRef}
          size="sm"
          icon={<Plus />}
          disabled={full}
          title={full ? S.timers.full(LIMITS.timers) : undefined}
          onClick={() => setOpen(true)}
        >
          {S.timers.add}
        </Button>
      </div>
      {timers.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {timers.map((t) => (
            <TimerRow key={t.id} t={t} now={now} minute={minute} turnMinutes={turnMinutes} />
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{S.timers.empty}</p>
      )}
      <AddTimerDialog open={open} onOpenChange={setOpen} returnFocus={addRef.current} />
    </section>
  );
}
