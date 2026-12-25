/** 預覽：髮絲、對照、原本的模型、髮流、髮片；轉鏡頭、播放晃動。 */
import { Minus, Plus, Scan } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Chips, IconButton, Notice } from '@/ui';
import { Transport } from '@/ui/Transport';
import { usePlayback, usePlaybackFrame } from '@/ui/usePlayback';
import { Viewport3D } from '@/ui/Viewport3D';
import {
  bakedBox,
  disposeEngine,
  fibersBox,
  hairBox,
  loadedBox,
  shellBox,
  statusBox,
  want,
  wantBake,
  wantFinish,
  wantGrow,
  wantShell,
} from './engine';
import { lookAt, pose, poseBuffer, shellCanvas } from './exporting';
import { aspectOf, motionOf, paintOf, styleOf, tool } from './model';
import { dress } from './scene';
import {
  ANGLES,
  type AngleId,
  getStage,
  patchView,
  playerBox,
  savingBox,
  stageBox,
  useView,
  VIEWS,
  type ViewId,
  viewNow,
} from './session';
import { HairStage, type Look } from './stage';
import { ANGLE_LABEL, S, SHELL_LABEL, STEP, TROUBLE, VIEW_HINT, VIEW_LABEL } from './strings';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const EASY = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

export function setLook(l: Look): void {
  getStage()?.setLook(l);
  patchView({ look: l });
}
export function frame(id: Exclude<AngleId, 'now'> = 'quarter'): void {
  const s = getStage();
  if (s) setLook(lookAt(s, id, aspectOf(tool.now().aspect)));
}

/** 設定變了就重算；每一步自己看要不要重做 */
function useEngine() {
  const d = tool.use((v) => v);
  const loaded = loadedBox.use();
  const hair = hairBox.use();
  const fibers = fibersBox.use();
  const show = useView((s) => s.data.show);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 讀好檔之後要接著長
  useEffect(() => {
    void want(d).then(() => wantGrow(tool.now()));
  }, [d, loaded]);
  const style = JSON.stringify([styleOf(d), d.seed]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只看造型的設定
  useEffect(() => {
    if (hair) void wantFinish({ hair, d });
  }, [hair, style]);
  const motion = JSON.stringify(motionOf(d));
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只看晃動的設定
  useEffect(() => {
    if (hair) void wantBake({ hair, d });
  }, [hair, motion]);
  const shell = show === 'shell' ? JSON.stringify([d.shell, d.cards, d.rows]) : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只看髮片的設定
  useEffect(() => {
    if (fibers && shell) void wantShell({ ...fibers, d });
  }, [fibers, shell]);
  useEffect(() => disposeEngine, []);
}

export function Preview() {
  useEngine();
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const status = statusBox.use();
  const hair = hairBox.use();
  const made = fibersBox.use();
  const baked = bakedBox.use();
  const shell = shellBox.use();
  const saving = savingBox.use();
  const [webgl, setWebgl] = useState(true);
  const { duration, playing, clock, onTimeChange, onPlayingChange, toggle, pause } = usePlayback({
    duration: baked?.seconds ?? 1,
    ...(EASY ? { autoPlay: false } : {}),
  });

  /* ---------- 畫面 ---------- */

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: HairStage;
    try {
      stage = new HairStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    stage.setPaint(paintOf(tool.now()));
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
        1400 / Math.max(r.width, r.height),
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
  /* 換了模型才重新取景 */
  const framed = useRef('');
  useEffect(() => {
    const s = getStage();
    if (!s) return;
    if (!made) {
      s.clear();
      return;
    }
    dress(s, made.hair, made.fibers);
    const now = tool.now();
    const which = now.file?.id ?? now.sample;
    if (framed.current === which) return;
    const first = !framed.current;
    framed.current = which;
    const kept = viewNow().look;
    if (first && kept) s.setLook(kept);
    else frame();
  }, [made]);
  const shape = useRef(d.aspect);
  useEffect(() => {
    if (shape.current === d.aspect) return;
    shape.current = d.aspect;
    frame();
  }, [d.aspect]);
  useEffect(() => {
    if (!saving) getStage()?.setPaint(paintOf(d, view.density / 100));
  }, [d, view.density, saving]);
  useEffect(() => {
    const s = getStage();
    if (!s) return;
    s.show = view.show === 'compare' ? 'fiber' : view.show;
    s.wipe = view.show === 'compare' ? view.wipe : null;
    s.touch();
  }, [view.show, view.wipe]);
  const colors = JSON.stringify([d.source, d.root, d.mid, d.tip, d.saturation, d.vary]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換顏色時貼圖要重畫
  useEffect(() => {
    const s = getStage();
    if (!s) return;
    if (!shell) {
      s.setShell(null);
      return;
    }
    const timer = window.setTimeout(() => {
      const map = shellCanvas(shell.shell, shell.hair, shell.fibers, tool.now(), 1024);
      s.setShell({ ...shell.shell, map });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [shell, colors]);

  /* ---------- 晃動 ---------- */

  const buffer = useRef<Float32Array | null>(null);
  const draw = useCallback(
    (t: number) => {
      const s = getStage();
      if (!s || savingBox.get()) return;
      if (!baked) buffer.current = null;
      else if (buffer.current?.length !== poseBuffer(baked)?.length)
        buffer.current = poseBuffer(baked);
      pose(s, baked, t, buffer.current);
    },
    [baked],
  );
  usePlaybackFrame(clock, draw, { layout: true });
  // biome-ignore lint/correctness/useExhaustiveDependencies: 髮絲換了要把這一刻的晃動放回去
  useEffect(() => draw(clock.time), [draw, clock, made, saving]);
  useEffect(() => {
    if (saving) pause();
  }, [saving, pause]);
  useEffect(() => {
    playerBox.set({
      toggle: () => bakedBox.get() && toggle(),
      rewind: () => {
        pause();
        onTimeChange(0);
      },
      time: () => clock.time,
    });
    return () => playerBox.set(null);
  }, [toggle, pause, onTimeChange, clock]);

  /* ---------- 鏡頭 ---------- */

  const spin = (yaw: number, pitch: number) => {
    const s = getStage();
    if (!s) return;
    const l = s.getLook();
    setLook({ ...l, yaw: l.yaw + yaw, pitch: clamp(l.pitch + pitch, -88, 88) });
  };
  const zoom = (k: number) => {
    const s = getStage();
    if (!s) return;
    const l = s.getLook();
    setLook({ ...l, far: clamp(l.far / k, 1.3, 55) });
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
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };
  const near = (() => {
    const l = view.look;
    if (!l) return null;
    const y = ((((l.yaw + 180) % 360) + 360) % 360) - 180;
    if (l.pitch > 45) return 'top';
    const a = Math.abs(y);
    return a < 14 ? 'front' : a < 60 ? 'quarter' : a < 120 ? 'side' : a > 150 ? 'back' : null;
  })();

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const busy =
    status.phase === 'load'
      ? '正在讀模型…'
      : status.phase === 'grow'
        ? `${STEP[status.step]}… ${Math.round(status.part * 100)}%`
        : null;
  const hint =
    view.show === 'shell' && shell
      ? `${SHELL_LABEL[shell.shell.kind]} ${shell.shell.locks} 束，${(shell.shell.idx.length / 3).toLocaleString()} 個三角面。`
      : view.show === 'fiber' && made
        ? `${made.fibers.n.toLocaleString()} 根髮絲。拖曳轉鏡頭，滾輪或兩指縮放。`
        : VIEW_HINT[view.show];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspectOf(d.aspect)}
        background={null}
        maxViewportHeight="min(68dvh, 760px)"
        canvasLabel={S.canvas}
        busy={busy}
        busyDelay={hair ? 400 : 0}
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'hair-canvas',
          'data-state': status.phase,
          onKeyDown: keys,
          onContextMenu: (e) => e.preventDefault(),
        }}
        layer={view.show === 'compare' ? <Wipe /> : null}
        toolbar={
          <>
            <Chips
              aria-label="看哪一種"
              items={VIEWS.map((v) => ({ value: v, label: VIEW_LABEL[v], title: VIEW_HINT[v] }))}
              value={view.show}
              onPick={(show) => patchView({ show: show as ViewId })}
            />
            <span className="ml-auto flex shrink-0 gap-1">
              <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1 / 1.2)} />
              <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.2)} />
              <IconButton
                size="sm"
                label="剛好放進畫面"
                icon={<Scan />}
                onClick={() => frame((near as Exclude<AngleId, 'now'>) ?? 'quarter')}
              />
            </span>
          </>
        }
        footer={
          <div className="flex min-w-0 flex-col gap-2">
            {status.phase === 'error' && status.trouble && (
              <Notice tone="danger">{TROUBLE[status.trouble]}</Notice>
            )}
            <Chips
              aria-label="角度"
              items={ANGLES.filter((id) => id !== 'now').map((id) => ({
                value: id,
                label: ANGLE_LABEL[id],
              }))}
              value={near}
              onPick={(id) => frame(id as Exclude<AngleId, 'now'>)}
            />
            <p className="m-0 text-xs text-muted" data-testid="hair-status">
              {hint}
            </p>
          </div>
        }
      />
      {baked && (
        <Transport
          duration={duration}
          playing={playing}
          clock={clock}
          onTimeChange={onTimeChange}
          onPlayingChange={onPlayingChange}
          fps={30}
        />
      )}
    </div>
  );
}

/** 對照線：拖曳，或用左右鍵 */
function Wipe() {
  const at = useView((s) => s.data.wipe);
  const root = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLElement>) => {
    const r = root.current?.getBoundingClientRect();
    if (r && e.currentTarget.hasPointerCapture(e.pointerId))
      patchView({ wipe: clamp((e.clientX - r.left) / r.width, 0.02, 0.98) });
  };
  return (
    <div ref={root} className="absolute inset-0">
      <div
        role="slider"
        tabIndex={0}
        aria-label="對照線的位置"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(at * 100)}
        className="pointer-events-auto absolute inset-y-0 flex w-8 -translate-x-1/2 cursor-ew-resize touch-none items-center justify-center"
        style={{ left: `${at * 100}%` }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={move}
        onKeyDown={(e) => {
          const by = e.key === 'ArrowLeft' ? -0.03 : e.key === 'ArrowRight' ? 0.03 : 0;
          if (!by) return;
          e.preventDefault();
          patchView({ wipe: clamp(at + by, 0.02, 0.98) });
        }}
      >
        <span className="h-full w-0.5 bg-white shadow-[0_0_4px_rgba(0,0,0,0.6)]" />
        <span className="absolute size-7 rounded-full border-2 border-white bg-black/50" />
      </div>
    </div>
  );
}
