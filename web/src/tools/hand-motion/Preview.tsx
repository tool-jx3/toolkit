/** 預覽：播放、停在任何一格、轉鏡頭、拖指尖，切換四種圖。 */
import { ChevronLeft, ChevronRight, Minus, Plus, Scan } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Vector3 } from 'three';
import type { MapKind } from '@/core/doll/stage';
import { Button, Chips, IconButton, Notice } from '@/ui';
import { Transport } from '@/ui/Transport';
import { usePlayback, usePlaybackFrame } from '@/ui/usePlayback';
import { Viewport3D } from '@/ui/Viewport3D';
import { bestTurn, ensure, frame, isReady, look, pullTip, turnOf } from './actions';
import { ANGLE_IDS, type AngleId, nearSide } from './angles';
import { aspectOf, clipNow, dollOf, frameAt, shotAt, tool } from './model';
import {
  dataBox,
  getStage,
  patchView,
  playerBox,
  savingBox,
  stageBox,
  useView,
  viewNow,
} from './session';
import { HandStage, type Tip } from './stage';
import { ANGLE_LABEL, KIND_HINT, KIND_LABEL, KINDS, S } from './strings';

const FPS = 30;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
interface Held {
  pointer: number;
  tip: Tip;
  from: Vector3;
  /** 按下去的地方和指尖差多少 */
  dx: number;
  dy: number;
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doc = tool.use((d) => d);
  const view = useView((s) => s.data);
  const data = dataBox.use();
  const saving = savingBox.use();
  const [webgl, setWebgl] = useState(true);
  const clip = clipNow(doc);
  const bending = view.tab === 'bend' && view.kind !== 'bones';
  const { duration, playing, clock, onTimeChange, onPlayingChange, play, pause } = usePlayback({
    duration: clip.seconds,
    autoPlay: false,
    rate: doc.speed / 100,
    loopGap: clip.loop ? 0 : 0.6,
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

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: HandStage;
    try {
      stage = new HandStage(el);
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
    };
  }, []);
  useEffect(() => {
    void ensure({ ...tool.now(), type: doc.type, clip: doc.clip });
  }, [doc.type, doc.clip]);

  const doll = useMemo(() => dollOf(doc), [doc]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 模型下載好要重畫
  const draw = useCallback(
    (t: number) => {
      if (!savingBox.get() && isReady(doc)) getStage()?.setLive(shotAt(doc, t), doll, view.kind);
    },
    [doc, doll, view.kind, data, saving],
  );
  usePlaybackFrame(clock, draw, { layout: true });
  const first = useRef(true);
  useEffect(() => {
    if (data !== 'ready' || !first.current) return;
    first.current = false;
    const kept = viewNow().look;
    if (kept) getStage()?.setLook(kept);
    else frame(bestTurn(tool.now()));
    draw(clock.time);
  }, [data, draw, clock]);
  const shape = useRef(doc.aspect);
  useEffect(() => {
    if (shape.current === doc.aspect) return;
    shape.current = doc.aspect;
    frame();
  }, [doc.aspect]);

  /* ---------- 拖指尖 ---------- */

  const held = useRef<Held | null>(null);
  const [hot, setHot] = useState<Tip | null>(null);
  useEffect(() => {
    const s = getStage();
    if (!s) return;
    s.grips = bending ? { hot } : null;
    s.view.invalidate();
  }, [bending, hot]);
  const touches = useRef(new Set<number>());
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (e.pointerType === 'touch') touches.current.add(e.pointerId);
    if (!stage || !bending || e.button !== 0 || touches.current.size > 1) return;
    const tip = stage.pickTip(e.clientX, e.clientY, e.pointerType === 'mouse' ? 14 : 26);
    if (!tip) return;
    pause();
    const p = stage.tipClient(tip);
    held.current = {
      pointer: e.pointerId,
      tip,
      from: stage.tipAt(tip),
      dx: p.x - e.clientX,
      dy: p.y - e.clientY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    stage.view.controls.enabled = false;
    setHot(tip);
    patchView({ hand: tip.hand as 0 | 1, finger: tip.finger });
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    const h = held.current;
    if (!stage || !bending) return;
    if (!h) {
      if (e.buttons || e.pointerType !== 'mouse') return;
      const tip = stage.pickTip(e.clientX, e.clientY, 14);
      if (tip?.hand !== hot?.hand || tip?.finger !== hot?.finger) setHot(tip);
      return;
    }
    if (h.pointer !== e.pointerId) return;
    pullTip(h.tip, stage.unproject(h.from, e.clientX + h.dx, e.clientY + h.dy));
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    touches.current.delete(e.pointerId);
    if (held.current?.pointer !== e.pointerId) return;
    held.current = null;
    const s = getStage();
    if (s) s.view.controls.enabled = true;
    setHot(null);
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
    look({ ...l, far: clamp(l.far / k, 60, 6000) });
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
      Home: () => frame(bestTurn(tool.now())),
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const near = nearSide(
    view.look,
    bestTurn(doc),
    data === 'ready' && isReady(doc) ? frameAt(doc, doc.at).hands[0] : undefined,
  );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspectOf(doc.aspect)}
        background={null}
        maxViewportHeight="min(66dvh, 720px)"
        canvasLabel={S.canvas}
        busy={data === 'loading' ? '下載手的模型…' : null}
        busyDelay={300}
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'hand-canvas',
          'data-state': data,
          onKeyDown: keys,
          onPointerDown: down,
          onPointerMove: move,
          onPointerUp: up,
          onPointerCancel: up,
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
            <Chips
              aria-label="角度"
              items={ANGLE_IDS.filter((id) => id !== 'now').map((id) => ({
                value: id,
                label: ANGLE_LABEL[id],
              }))}
              value={near}
              onPick={(id) => frame(turnOf(tool.now(), id as Exclude<AngleId, 'now'>, clock.time))}
            />
            <p className="m-0 text-xs text-muted" data-testid="hand-status">
              {bending
                ? '拖藍色的點，手指會跟著彎；拖其他地方轉鏡頭。'
                : view.kind === 'doll'
                  ? '拖曳轉鏡頭，滾輪縮放，右鍵拖曳平移。'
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
          markers={clip.beats.map((time, i) => ({ time, label: `分解動作 ${i + 1}` }))}
          rewind={false}
          className="min-w-0 basis-full sm:flex-1 sm:basis-0"
        />
      </div>
    </div>
  );
}
