/** 蓋在桌面上的演出：立繪、切入、鬧鐘、立體骰子、背景音樂 */
import { Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, cn, IconButton } from '@/ui';
import { uid } from './chance';
import type { DiceStage } from './dice3d';
import { useFileUrl } from './files';
import type { Fx } from './live';
import type { Cutin, DiceFace, Message } from './model';
import { fxBus, useSession } from './session';
import { inTab, useTalk } from './talk';
import { usePrefs } from './ui';

/** 立繪：這個分頁最近說話的人，最後說話的最亮，最多四個 */
export function standing(
  list: readonly Message[],
  since: number,
  closed: Readonly<Record<string, number>>,
): Message[] {
  const out: Message[] = [];
  for (let i = list.length - 1; i >= 0 && list.length - i <= 30 && out.length < 4; i--) {
    const m = list[i]!;
    if (
      m.n <= since ||
      !m.image ||
      !m.spot ||
      out.some((o) => o.name === m.name || o.spot === m.spot)
    )
      continue;
    if ((closed[m.name] ?? 0) >= m.n) continue;
    out.push(m);
  }
  return out;
}
export function Stands() {
  const t = useSession((s) => s.tables);
  const { tab, since } = useTalk();
  const [closed, setClosed] = useState<Record<string, number>>({});
  const list = standing(inTab(t, tab), since, closed);
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] overflow-hidden"
      data-testid="stands"
    >
      {list
        .map((m, i) => (
          <Stand
            key={m.name}
            m={m}
            first={i === 0}
            onClose={() => setClosed((v) => ({ ...v, [m.name]: m.n }))}
          />
        ))
        .reverse()}
    </div>
  );
}
function Stand({ m, first, onClose }: { m: Message; first: boolean; onClose: () => void }) {
  const url = useFileUrl(m.image);
  if (!url) return null;
  return (
    <div
      className="group absolute bottom-0 h-full max-w-[60%] -translate-x-1/2 transition-[left,filter,opacity] duration-300"
      style={{
        left: `${4 + (m.spot - 1) * 8.36}%`,
        filter: first ? undefined : 'brightness(.62) saturate(.8)',
        opacity: first ? 1 : 0.86,
      }}
    >
      <img
        src={url}
        alt={m.name}
        draggable={false}
        className="ot-stand h-full object-contain object-bottom drop-shadow-[0_4px_10px_rgb(0_0_0/.5)]"
      />
      <button
        type="button"
        data-over
        aria-label={`收起${m.name}的立繪`}
        className="pointer-events-auto absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-sm bg-black/65 px-2 py-0.5 text-xs whitespace-nowrap text-white"
        onClick={onClose}
      >
        {m.name}
        <X className="size-3" aria-hidden />
      </button>
    </div>
  );
}

/** 有聲音的播放：被瀏覽器擋下時（還沒按過頁面）不出錯 */
function playFile(url: string, volume: number): HTMLAudioElement {
  const a = new Audio(url);
  a.volume = Math.min(1, volume / 100);
  void a.play().catch(() => {});
  return a;
}
let tones: AudioContext | null = null;
/** 鬧鐘的三聲叮（瀏覽器現場做的聲音，不用檔案） */
export function chime(): void {
  try {
    tones ??= new AudioContext();
    void tones.resume();
    const at = tones.currentTime + 0.02;
    [880, 1174.7, 1568].forEach((f, i) => {
      const o = tones!.createOscillator();
      const g = tones!.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0, at + i * 0.16);
      g.gain.linearRampToValueAtTime(0.22, at + i * 0.16 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, at + i * 0.16 + 0.7);
      o.connect(g).connect(tones!.destination);
      o.start(at + i * 0.16);
      o.stop(at + i * 0.16 + 0.75);
    });
  } catch {
    /* 沒有聲音也沒關係，畫面上有字 */
  }
}

export function Cutins() {
  const [now, setNow] = useState<{ key: string; c: Cutin } | null>(null);
  const [bell, setBell] = useState<Extract<Fx, { t: 'bell' }> | null>(null);
  useEffect(
    () =>
      fxBus.on((f) => {
        if (f.t === 'cutin') setNow({ key: uid(), c: f.cutin });
        else if (f.t === 'bell') {
          setBell(f);
          if (usePrefs.getState().sound) chime();
          navigator.vibrate?.([120, 80, 120]);
        }
      }),
    [],
  );
  return (
    <>
      {now ? (
        <CutinView
          key={now.key}
          c={now.c}
          onEnd={() => setNow((v) => (v?.key === now.key ? null : v))}
        />
      ) : null}
      {bell ? (
        <div
          role="alert"
          data-over
          data-testid="bell"
          className="ot-ring absolute top-16 left-1/2 z-20 flex max-w-[90%] -translate-x-1/2 items-center gap-3 rounded-lg border border-warning bg-surface px-4 py-3 shadow-2"
        >
          <span className="text-lg">
            <b>{bell.name}</b>
            {bell.text ? `：${bell.text}` : '敲了鐘'}
          </span>
          <IconButton label="關掉" icon={<X />} size="sm" onClick={() => setBell(null)} />
        </div>
      ) : null}
    </>
  );
}
const SPOT_CLASS: Record<Cutin['spot'], string> = {
  full: 'inset-0',
  center: 'inset-[14%]',
  left: 'inset-y-[8%] left-0 w-1/2',
  right: 'inset-y-[8%] right-0 w-1/2',
  bottom: 'inset-x-0 bottom-0 h-[36%]',
};
function CutinView({ c, onEnd }: { c: Cutin; onEnd: () => void }) {
  const url = useFileUrl(c.image);
  const sound = useFileUrl(c.sound);
  const on = usePrefs((s) => s.sound);
  const end = useRef(onEnd);
  end.current = onEnd;
  /* 圖還在路上時先等，最多等 4 秒 */
  const [ready, setReady] = useState(!c.image);
  useEffect(() => {
    if (url) setReady(true);
    const timer = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(timer);
  }, [url]);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => end.current(), c.seconds * 1000);
    return () => clearTimeout(timer);
  }, [ready, c.seconds]);
  useEffect(() => {
    if (!ready || !sound || !on) return;
    const a = playFile(sound, c.volume);
    return () => a.pause();
  }, [ready, sound, on, c.volume]);
  if (!ready) return null;
  return (
    <div
      data-testid="cutin"
      className={cn(
        'ot-cutin pointer-events-none absolute z-10 flex flex-col items-center justify-center overflow-hidden',
        SPOT_CLASS[c.spot],
        c.spot === 'full' && 'bg-black/45',
      )}
      style={{ '--ot-time': `${c.seconds}s` } as React.CSSProperties}
    >
      {url ? (
        <img
          src={url}
          alt={c.name}
          className={cn(
            'min-h-0 max-w-full flex-1 object-contain',
            c.spot === 'full' && 'size-full',
          )}
        />
      ) : null}
      {c.text ? (
        <p
          className={cn(
            'm-0 px-6 py-2 text-center font-black text-white [text-shadow:0_2px_0_rgb(0_0_0/.8),0_0_18px_rgb(0_0_0/.9)]',
            c.spot === 'full' || c.spot === 'center'
              ? 'text-[clamp(28px,6cqw,72px)]'
              : 'text-[clamp(20px,3.6cqw,40px)]',
            url && c.spot === 'full' && 'absolute bottom-[10%]',
          )}
        >
          {c.text}
        </p>
      ) : null}
      <button
        type="button"
        data-over
        className="pointer-events-auto absolute top-2 right-2 rounded-sm bg-black/60 px-2 py-1 text-xs text-white"
        onClick={onEnd}
      >
        關掉
      </button>
    </div>
  );
}

/** 背景音樂：大家聽同一首；音量再乘上自己的開關 */
export function Bgm() {
  const bgm = useSession((s) => s.tables.meta.bgm);
  const on = usePrefs((s) => s.sound);
  const url = useFileUrl(bgm.sound);
  const audio = useRef<HTMLAudioElement>(null);
  const [blocked, setBlocked] = useState(false);
  const go = bgm.playing && on && url !== '';
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.volume = bgm.volume / 100;
    if (!go) {
      a.pause();
      setBlocked(false);
      return;
    }
    a.play().then(
      () => setBlocked(false),
      (e: unknown) => setBlocked(e instanceof DOMException && e.name === 'NotAllowedError'),
    );
  }, [go, bgm.volume]);
  return (
    <>
      {/* biome-ignore lint/a11y/useMediaCaption: 背景音樂沒有台詞 */}
      <audio ref={audio} src={url || undefined} loop data-testid="bgm" />
      {blocked && go ? (
        <Button
          data-over
          icon={<Volume2 />}
          className="absolute top-16 left-1/2 -translate-x-1/2 shadow-2"
          onClick={() => void audio.current?.play().then(() => setBlocked(false))}
        >
          按一下開始播音樂
        </Button>
      ) : null}
    </>
  );
}

/** 立體骰子：第一次擲的時候才下載 3D 程式 */
export function DiceLayer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const on = usePrefs((s) => s.dice3d);
  useEffect(() => {
    const el = canvas.current;
    if (!on || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stage: DiceStage | null = null;
    let gone = false;
    let opening: Promise<void> | null = null;
    const box = el.parentElement!;
    const open = () =>
      import('./dice3d').then((m) => {
        if (gone) return;
        stage = m.createDiceStage(el);
        stage.resize(box.clientWidth, box.clientHeight);
      });
    const watch = new ResizeObserver(() => stage?.resize(box.clientWidth, box.clientHeight));
    watch.observe(box);
    const roll = async (faces: DiceFace[], color: string) => {
      const { toRolling } = await import('./dice3d');
      const list = toRolling(faces);
      if (list.length === 0) return;
      opening ??= open();
      await opening;
      stage?.roll(list, color);
      el.dataset.rolls = String(Number(el.dataset.rolls ?? 0) + 1);
    };
    const off = fxBus.on((f) => {
      /* 沒有 3D 的裝置：聊天裡照樣看得到結果 */
      if (f.t === 'dice') void roll(f.faces, f.color).catch(() => {});
    });
    return () => {
      gone = true;
      off();
      watch.disconnect();
      stage?.dispose();
    };
  }, [on]);
  /* 換掉 key 才拿得到新的繪圖環境（dispose 過的不能再用） */
  return (
    <canvas
      key={String(on)}
      ref={canvas}
      className="pointer-events-none absolute inset-0 size-full"
      data-testid="dice-3d"
      aria-hidden
    />
  );
}
