/** 彈彈看：螢幕上的鍵、電腦鍵盤、MIDI 鍵盤，可以錄成紙帶上的洞。 */
import { Circle, Piano, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button, cn, Notice, Segmented, Toggle, useToast } from '@/ui';
import { usePlaybackFrame } from '@/ui/usePlayback';
import { tool } from './model';
import { COMBS, HIGH, isSharp, LOW, noteName } from './music';
import { press, recorder } from './recorder';
import { live, patchView, useView, viewNow } from './session';

const ALL = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);
const WHITE = ALL.filter((p) => !isSharp(p));
/** 電腦鍵盤的位置（不看輸入法、不看鍵盤語言） */
const CODES: Record<string, number> = Object.fromEntries([
  ...[
    'KeyZ',
    'KeyS',
    'KeyX',
    'KeyD',
    'KeyC',
    'KeyV',
    'KeyG',
    'KeyB',
    'KeyH',
    'KeyN',
    'KeyJ',
    'KeyM',
    'Comma',
    'KeyL',
    'Period',
    'Semicolon',
    'Slash',
  ].map((c, i) => [c, i]),
  ...[
    'KeyQ',
    'Digit2',
    'KeyW',
    'Digit3',
    'KeyE',
    'KeyR',
    'Digit5',
    'KeyT',
    'Digit6',
    'KeyY',
    'Digit7',
    'KeyU',
    'KeyI',
    'Digit9',
    'KeyO',
    'Digit0',
    'KeyP',
  ].map((c, i) => [c, i + 12]),
]);
const CAPS = Object.fromEntries(
  Object.entries(CODES).map(([c, i]) => [
    i,
    c
      .replace(/^Key|^Digit/, '')
      .replace('Comma', ',')
      .replace('Period', '.')
      .replace('Semicolon', ';')
      .replace('Slash', '/'),
  ]),
);

/** 鋼琴鍵盤。onKey 按下就叫；on：標成按著的 */
export function Piano48({
  onKey,
  label,
  marks,
  caps,
  low = 60,
  watch,
}: {
  onKey: (p: number) => void;
  label: string;
  /** 標紅的（斷掉的齒） */
  marks: readonly number[];
  /** 鍵上寫電腦鍵盤的字 */
  caps?: boolean;
  low?: number;
  /** 跟著播放亮起來 */
  watch?: boolean;
}) {
  const comb = tool.use((d) => d.comb);
  const has = new Set(COMBS[comb]);
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  /* 窄的畫面一開始捲到中間 */
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) * 0.45;
  }, []);
  const light = useCallback(() => {
    if (!watch) return;
    const now = live.time();
    const hot = new Set<number>();
    if (live.playing)
      for (const h of live.plan().hits) if (h.at <= now && now - h.at < 0.22) hot.add(h.p);
    const t = performance.now();
    for (const x of live.taps()) if (t - x.at < 220) hot.add(x.p);
    for (const el of root.current?.querySelectorAll<HTMLElement>('[data-p]') ?? [])
      el.toggleAttribute('data-hot', hot.has(Number(el.dataset.p)));
  }, [watch]);
  usePlaybackFrame(live.clock, light);
  useEffect(
    () =>
      live.subscribe(() => {
        light();
        window.setTimeout(light, 260);
      }),
    [light],
  );
  const unit = 100 / WHITE.length;
  const key = (p: number) => {
    const sharp = isSharp(p);
    const at = WHITE.filter((w) => w < p).length;
    const cap = caps ? CAPS[p - low] : undefined;
    const bad = marks.includes(p);
    return (
      <button
        key={p}
        type="button"
        data-p={p}
        disabled={!has.has(p)}
        aria-label={`${noteName(p)}${bad ? '（斷掉的）' : ''}`}
        aria-pressed={marks.length || !watch ? bad : undefined}
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.releasePointerCapture?.(e.pointerId);
          onKey(p);
        }}
        onClick={(e) => {
          /* 鍵盤按的 */
          if (e.detail === 0) onKey(p);
        }}
        className={cn(
          'absolute top-0 flex flex-col items-center justify-end rounded-b-md border border-black/40 pb-1 font-ui text-[10px] leading-tight outline-none transition-colors focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-default',
          sharp
            ? 'z-10 h-[60%] bg-[#26221f] text-white data-[hot]:bg-accent disabled:bg-[#a8a4a0]'
            : 'h-full bg-white text-[#4a4540] data-[hot]:bg-accent data-[hot]:text-accent-contrast disabled:bg-[#cfcac4] disabled:text-[#6d6862]',
          bad && (sharp ? 'bg-[#8e2a1c]' : 'bg-[#f3c1b6] text-[#7a1d10]'),
        )}
        style={
          sharp
            ? { left: `${(at - 0.3) * unit}%`, width: `${unit * 0.6}%` }
            : { left: `${at * unit}%`, width: `${unit}%` }
        }
      >
        {cap ? <span aria-hidden>{cap}</span> : null}
        {!sharp && p % 12 === 0 ? <span aria-hidden>{noteName(p)}</span> : null}
      </button>
    );
  };
  return (
    <div ref={box} className="overflow-x-auto rounded-lg">
      <fieldset
        ref={root as never}
        aria-label={label}
        className="relative m-0 h-28 min-w-[720px] touch-pan-x select-none border-0 p-0"
      >
        {[...WHITE, ...ALL.filter(isSharp)].map(key)}
      </fieldset>
    </div>
  );
}

/** 接上 MIDI 鍵盤：按下的鍵叫 press */
function useMidi() {
  const [names, setNames] = useState<string[] | null>(null);
  const access = useRef<MIDIAccess | null>(null);
  const toast = useToast();
  const link = async () => {
    try {
      if (!navigator.requestMIDIAccess)
        throw new Error('這個瀏覽器不能接 MIDI 鍵盤，請換成 Chrome 或 Edge。');
      const a = await navigator.requestMIDIAccess();
      access.current = a;
      const hook = () => {
        const list: string[] = [];
        a.inputs.forEach((x) => {
          list.push(x.name ?? 'MIDI 鍵盤');
          x.onmidimessage = (e) => {
            const [s = 0, p = 0, v = 0] = e.data ?? [];
            if ((s & 0xf0) === 0x90 && v > 0) play(p);
          };
        });
        setNames(list);
      };
      a.onstatechange = hook;
      hook();
    } catch (e) {
      toast({
        title: '接不上 MIDI 鍵盤',
        description:
          e instanceof DOMException
            ? '瀏覽器沒有同意使用 MIDI 裝置。'
            : e instanceof Error
              ? e.message
              : undefined,
        tone: 'danger',
      });
    }
  };
  useEffect(
    () => () => {
      const a = access.current;
      if (!a) return;
      a.onstatechange = null;
      a.inputs.forEach((x) => {
        x.onmidimessage = null;
      });
    },
    [],
  );
  return { names, link };
}
/** 音梳上有的音才彈 */
const play = (p: number) => {
  if (COMBS[tool.now().comb].includes(p)) press(p);
};

export function KeysPanel() {
  const low = useView((s) => s.data.low);
  const over = useView((s) => s.data.over);
  const state = useSyncExternalStore(recorder.subscribe, recorder.state);
  const broken = tool.use((d) => d.sound.broken);
  const toast = useToast();
  const midi = useMidi();
  /* 電腦鍵盤：這一區打開時，沒有在打字就能彈 */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target as HTMLElement | null;
      if (
        t?.closest(
          'input,textarea,select,[contenteditable="true"],[role="dialog"],[role="listbox"],[role="application"],[role="slider"],[role="combobox"]',
        )
      )
        return;
      const i = CODES[e.code];
      if (i === undefined) return;
      e.preventDefault();
      play(viewNow().low + i);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);
  useEffect(
    () => () => {
      recorder.stop();
    },
    [],
  );
  const toggle = () => {
    if (state === 'idle') {
      void recorder.start().catch((e: unknown) =>
        toast({
          title: '沒辦法開始錄音',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        }),
      );
      return;
    }
    const n = recorder.stop();
    toast(
      n
        ? { title: `錄到 ${n} 個音，已經打在紙帶上`, tone: 'success' }
        : { title: '沒有錄到音，紙帶沒有變' },
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Piano48 label="鍵盤" onKey={press} marks={broken} caps low={low} watch />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          variant={state === 'idle' ? 'primary' : 'danger'}
          icon={state === 'idle' ? <Circle /> : <Square />}
          onClick={toggle}
          data-testid="record"
        >
          {state === 'idle' ? '錄音' : state === 'count' ? '預備…' : '停止錄音'}
        </Button>
        <Toggle
          checked={over}
          onCheckedChange={(v) => patchView({ over: v })}
          label="疊在原本的曲子上"
          disabled={state !== 'idle'}
        />
        <Segmented
          aria-label="電腦鍵盤彈哪個八度"
          size="sm"
          value={String(low)}
          onValueChange={(v) => patchView({ low: Number(v) })}
          options={[
            { value: '60', label: '低' },
            { value: '72', label: '高' },
          ]}
        />
        <Button size="sm" icon={<Piano />} onClick={() => void midi.link()}>
          接 MIDI 鍵盤
        </Button>
      </div>
      {midi.names && (
        <Notice tone={midi.names.length ? 'success' : 'info'}>
          {midi.names.length
            ? `已接上：${midi.names.join('、')}`
            : '還沒看到 MIDI 鍵盤，插上之後會自動接起來。'}
        </Notice>
      )}
      <p className="m-0 text-xs text-muted">
        錄音會先打一小節拍子。彈的音照紙帶上「對齊」的格子對齊；快慢用「曲子」裡的速度。
      </p>
    </div>
  );
}
