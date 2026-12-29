/** 預覽：播放、停在任何一格、轉鏡頭、點肌肉、正確與錯誤互換，切換四種圖。 */
import { ChevronLeft, ChevronRight, Minus, Plus, Scan, Search } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MathUtils } from 'three';
import { nearAngle } from '@/core/doll/angles';
import type { MapKind } from '@/core/doll/stage';
import { Button, Chips, IconButton, Notice, Segmented } from '@/ui';
import { Transport } from '@/ui/Transport';
import { usePlayback, usePlaybackFrame } from '@/ui/usePlayback';
import { Viewport3D } from '@/ui/Viewport3D';
import { ensure, face, faceBest, frame, isReady, kitNow, look, setWrong } from './actions';
import { MUSCLES, REGIONS } from './catalog';
import { aspectOf, clipNow, dollOf, mistakeNow, shotAt, tool } from './model';
import {
  type AngleId,
  dataBox,
  getStage,
  patchView,
  playerBox,
  savingBox,
  stageBox,
  touchedBox,
  useView,
  viewNow,
} from './session';
import { GymStage } from './stage';
import { ANGLE_LABEL, ANGLES, KIND_HINT, KIND_LABEL, KINDS, S } from './strings';

const FPS = 30;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** 正確與錯誤互換要多久（毫秒） */
const SWAP = 420;

/** 點到的那塊肌肉：叫什麼、這個動作用多少、找別的動作（在「動作」分頁點，清單已經換好了） */
function Touched() {
  const listed = useView((s) => (s.data.tab === 'clips' ? s.data.muscle : -1));
  const at = touchedBox.use();
  const clip = tool.use(clipNow);
  if (at === null) return null;
  const share = clip.muscles.find(([i]) => i === at)?.[1];
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-2 text-sm"
      role="status"
      data-testid="gym-touched"
    >
      <span>
        <b>{MUSCLES[at]}</b>：
        {share ? `這個動作用到 ${Math.round(share * 100)}%。` : '這個動作幾乎用不到。'}
        {listed === at && '清單只列出練這裡的動作。'}
      </span>
      {listed === at ? (
        <Button size="sm" onClick={() => patchView({ muscle: -1 })}>
          列出全部
        </Button>
      ) : (
        <Button
          size="sm"
          icon={<Search />}
          onClick={() => patchView({ tab: 'clips', muscle: at, gear: -1 })}
        >
          找練這裡的動作
        </Button>
      )}
    </div>
  );
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doc = tool.use((d) => d);
  const view = useView((s) => s.data);
  const data = dataBox.use();
  const saving = savingBox.use();
  const [webgl, setWebgl] = useState(true);
  const clip = clipNow(doc);
  const mistake = mistakeNow(doc);
  const { duration, playing, clock, onTimeChange, onPlayingChange, play, pause } = usePlayback({
    duration: clip.seconds,
    autoPlay: false,
    rate: doc.speed / 100,
  });

  /* ---------- 時間 ---------- */

  const live = useRef({ playing, saving });
  live.current = { playing, saving };
  const own = useRef(Number.NaN);
  /* 換動作、復原、開啟專案：跳到存著的那一刻 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換動作時停的時間剛好一樣也要跳過去
  useEffect(() => {
    if (own.current === doc.at) return;
    onTimeChange(doc.at);
  }, [doc.at, doc.clip, onTimeChange]);
  /* 停下來才記住停在哪裡 */
  useEffect(() => {
    let timer = 0;
    const keep = () => {
      window.clearTimeout(timer);
      if (live.current.playing) return;
      timer = window.setTimeout(() => {
        const t = Math.round(clock.time * 1000) / 1000;
        if (live.current.playing || Math.abs(tool.now().at - t) < 0.001) return;
        own.current = t;
        tool.edit((d) => {
          d.at = t;
        });
      }, 250);
    };
    if (!playing) keep();
    const off = clock.subscribe(keep);
    return () => {
      window.clearTimeout(timer);
      off();
    };
  }, [clock, playing]);
  useEffect(() => {
    playerBox.set({
      time: () => clock.time,
      seek: (t) => {
        pause();
        onTimeChange(t);
      },
      play,
      pause,
      toggle: () => (live.current.playing ? pause() : play()),
    });
    return () => playerBox.set(null);
  }, [clock, onTimeChange, play, pause]);
  const nudge = (n: number) => {
    pause();
    const f = Math.round(clock.time * FPS) + n;
    onTimeChange(clamp(f / FPS, 0, duration));
  };

  /* ---------- 畫面 ---------- */

  const first = useRef(true);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: GymStage;
    try {
      stage = new GymStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    stageBox.set(stage);
    let timer = 0;
    stage.onLook = (l) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => patchView({ look: l }), 200);
    };
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1500 / Math.max(r.width, r.height),
      );
      stage.resize(Math.round(r.width * k), Math.round(r.height * k));
    };
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    resize();
    stage.view.start();
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      stageBox.set(null);
      stage.dispose();
      /* 切到「訓練表與紀錄」再回來會重建畫面：鏡頭要重新放好 */
      first.current = true;
    };
  }, []);
  useEffect(() => {
    void ensure({ clip: doc.clip, sex: doc.sex });
  }, [doc.clip, doc.sex]);

  const doll = useMemo(() => dollOf(doc), [doc]);
  /** 換到錯誤的那一邊走了幾成 */
  const amount = useRef(doc.mistake && doc.wrong ? 1 : 0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 資料下載好要重畫
  const draw = useCallback(
    (t: number) => {
      const kit = kitNow(doc);
      if (!savingBox.get() && kit)
        getStage()?.setLive(shotAt(doc, kit, t, amount.current), doll, view.kind);
    },
    [doc, doll, view.kind, data, saving],
  );
  usePlaybackFrame(clock, draw, { layout: true });
  const paint = useRef(draw);
  paint.current = draw;
  const shown = useRef(doc.mistake);
  useEffect(() => {
    if (shown.current !== doc.mistake) {
      shown.current = doc.mistake;
      amount.current = 0;
    }
    const to = doc.mistake && doc.wrong ? 1 : 0;
    const from = amount.current;
    if (from === to) return;
    const start = performance.now();
    let id = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / SWAP);
      amount.current = MathUtils.lerp(from, to, MathUtils.smoothstep(k, 0, 1));
      paint.current(clock.time);
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [doc.mistake, doc.wrong, clock]);
  useEffect(() => {
    if (data !== 'ready' || !first.current) return;
    first.current = false;
    const kept = viewNow().look;
    if (kept) getStage()?.setLook(kept);
    else faceBest();
    draw(clock.time);
  }, [data, draw, clock]);
  const shape = useRef(doc.aspect);
  useEffect(() => {
    if (shape.current === doc.aspect) return;
    shape.current = doc.aspect;
    frame();
  }, [doc.aspect]);

  /* ---------- 點肌肉 ---------- */

  const muscleAt = (e: { clientX: number; clientY: number }): number | null => {
    const at = getStage()?.muscleAt(e.clientX, e.clientY) ?? null;
    return at === null || at < 0 ? null : at;
  };
  const pressed = useRef<{ x: number; y: number } | null>(null);
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    pressed.current = e.button === 0 && e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = pressed.current;
    pressed.current = null;
    /* 拖著轉鏡頭不算點 */
    if (!p || view.kind === 'bones' || Math.hypot(p.x - e.clientX, p.y - e.clientY) > 5) return;
    const at = muscleAt(e);
    touchedBox.set(at);
    /* 正在找動作：點哪一塊就列哪一塊的 */
    if (at !== null && view.tab === 'clips') patchView({ muscle: at });
  };
  /* 滑鼠指到的肌肉亮起來 */
  const hover = useRef(0);
  const glow = (muscle: number | null) => {
    const s = getStage();
    if (!s?.point(muscle)) return;
    if (canvas.current) canvas.current.style.cursor = muscle === null ? '' : 'pointer';
    s.view.invalidate();
  };
  const over = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse') return;
    cancelAnimationFrame(hover.current);
    const at = { clientX: e.clientX, clientY: e.clientY };
    const idle = e.buttons === 0 && view.kind === 'doll';
    hover.current = requestAnimationFrame(() => glow(idle ? muscleAt(at) : null));
  };
  const leave = () => {
    cancelAnimationFrame(hover.current);
    glow(null);
  };

  /* ---------- 鏡頭 ---------- */

  const spin = (yaw: number, pitch: number) => {
    const s = getStage();
    if (!s) return;
    const l = s.getLook();
    look({ ...l, yaw: l.yaw + yaw, pitch: clamp(l.pitch + pitch, -88, 88) });
  };
  const zoom = (k: number) => {
    const s = getStage();
    if (!s) return;
    const l = s.getLook();
    look({ ...l, far: clamp(l.far / k, 40, 3000) });
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const big = e.shiftKey ? 3 : 1;
    const act: Record<string, () => void> = {
      ArrowLeft: () => spin(-5 * big, 0),
      ArrowRight: () => spin(5 * big, 0),
      ArrowUp: () => spin(0, 4 * big),
      ArrowDown: () => spin(0, -4 * big),
      '+': () => zoom(1.12),
      '=': () => zoom(1.12),
      '-': () => zoom(1 / 1.12),
      ',': () => nudge(-1),
      '.': () => nudge(1),
      Home: faceBest,
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const angles: AngleId[] = ANGLES.filter((id) => id !== 'now');
  if (mistake) angles.splice(1, 0, 'guide');
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspectOf(doc.aspect)}
        background={null}
        maxViewportHeight="min(56dvh, 720px)"
        canvasLabel={S.canvas}
        busy={data === 'loading' ? '下載動作…' : null}
        busyDelay={300}
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'gym-canvas',
          'data-state': data === 'ready' && isReady(doc) ? 'ready' : data,
          onKeyDown: keys,
          onPointerDown: down,
          onPointerUp: up,
          onPointerMove: over,
          onPointerLeave: leave,
          onPointerCancel: () => {
            pressed.current = null;
          },
          onContextMenu: (e) => e.preventDefault(),
        }}
        toolbar={
          <>
            <Chips
              aria-label="看哪一種圖"
              items={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k], title: KIND_HINT[k] }))}
              value={view.kind}
              onPick={(k) => patchView({ kind: k as MapKind })}
            />
            <span className="flex-1" />
            <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1 / 1.2)} />
            <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.2)} />
            <IconButton size="sm" label="剛好放進畫面" icon={<Scan />} onClick={() => frame()} />
          </>
        }
        footer={
          <div className="flex min-w-0 flex-col gap-2">
            {data === 'failed' && (
              <Notice tone="danger">
                <span className="flex flex-wrap items-center gap-3">
                  {S.failed}
                  <Button size="sm" onClick={() => void ensure(tool.now())}>
                    再試一次
                  </Button>
                </span>
              </Notice>
            )}
            {mistake && (
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Segmented
                  aria-label="看正確還是錯誤的做法"
                  value={doc.wrong ? 'wrong' : 'good'}
                  onValueChange={(v) => setWrong(v === 'wrong')}
                  options={[
                    { value: 'good', label: '正確' },
                    { value: 'wrong', label: '錯誤' },
                  ]}
                />
                <span className="text-sm" data-testid="gym-mistake">
                  {doc.wrong ? mistake.name : `注意${REGIONS[mistake.region]}`}
                </span>
              </div>
            )}
            <Chips
              aria-label="角度"
              items={angles.map((id) => ({ value: id, label: ANGLE_LABEL[id] }))}
              value={nearAngle(view.look)}
              onPick={(id) => face(id as Exclude<AngleId, 'now'>)}
            />
            <Touched />
            <p className="m-0 text-xs text-muted" data-testid="gym-status">
              {view.kind === 'doll'
                ? view.tab === 'clips'
                  ? '拖曳轉鏡頭，滾輪縮放，右鍵拖曳平移；點一塊肌肉，清單就只列出練那裡的動作。'
                  : '拖曳轉鏡頭，滾輪縮放，右鍵拖曳平移；點一下肌肉看它叫什麼。'
                : KIND_HINT[view.kind]}
            </p>
          </div>
        }
      />
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <IconButton size="sm" label="上一格" icon={<ChevronLeft />} onClick={() => nudge(-1)} />
        <IconButton size="sm" label="下一格" icon={<ChevronRight />} onClick={() => nudge(1)} />
        <span className="text-xs text-muted sm:hidden">一格一格移動</span>
        <Transport
          duration={duration}
          playing={playing}
          clock={clock}
          onTimeChange={onTimeChange}
          onPlayingChange={onPlayingChange}
          fps={FPS}
          markers={[{ time: clip.peak, label: '離起點最遠' }]}
          rewind={false}
          className="min-w-0 basis-full sm:flex-1 sm:basis-0"
        />
      </div>
      <p className="m-0 text-xs text-muted">{S.care}</p>
    </div>
  );
}
