/** 預覽：拖布、轉鏡頭、暫停與重來，切換六種圖。 */
import { Hand, Minus, Pause, Play, Plus, RotateCcw, Scan, SkipForward } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import type { Vector3 } from 'three';
import { ANGLES, angleOf, nearAngle } from '@/core/doll/angles';
import { Button, Chips, IconButton, Notice, Segmented } from '@/ui';
import { holdThumbs } from '@/ui/PoseThumbs';
import { Viewport3D } from '@/ui/Viewport3D';
import { frame, keepLook, look, setMode, whenStill } from './actions';
import { aspectOf, type ClothDoc, tool } from './model';
import { again, dragTo, grab, release, setPlaying, step, stop, sync } from './runner';
import {
  getStage,
  heldBox,
  patchView,
  phaseBox,
  playingBox,
  stageBox,
  useView,
  viewNow,
} from './session';
import { CLOTH_KINDS, type ClothKind, ClothStage } from './stage';
import { ANGLE_LABEL, S, VIEW_HINT, VIEW_LABEL } from './strings';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
let grabs = 0;

interface Held {
  pointer: number;
  id: string;
  from: Vector3;
  /** 往鏡頭拉近多少（公分） */
  deep: number;
  x: number;
  y: number;
  /** 本來就釘著的點，沒有拖動＝放掉 */
  old: boolean;
  moved: boolean;
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doc = tool.use((d) => d);
  const view = useView((s) => s.data);
  const phase = phaseBox.use();
  const playing = playingBox.use();
  const pinned = heldBox.use();
  const [webgl, setWebgl] = useState(true);
  const aspect = aspectOf(doc.aspect);
  const mode = view.tab === 'output' ? 'look' : view.mode;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: ClothStage;
    try {
      stage = new ClothStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    stageBox.set(stage);
    let timer = 0;
    stage.onLook = (l) => {
      keepLook();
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
    stage.setLive(tool.now(), viewNow().kind);
    const kept = viewNow().look;
    if (kept) stage.setLook(kept);
    else frame();
    stage.view.start();
    sync(tool.now());
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      stop();
      stageBox.set(null);
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    getStage()?.setLive(doc, view.kind);
  }, [doc, view.kind]);
  useEffect(() => {
    if (getStage()) sync(doc);
  }, [doc]);
  useEffect(() => {
    if (phase === 'still') whenStill();
  }, [phase]);
  const shape = useRef(doc.aspect);
  useEffect(() => {
    if (shape.current === doc.aspect) return;
    shape.current = doc.aspect;
    frame();
  }, [doc.aspect]);

  /* ---------- 拖布 ---------- */

  const held = useRef<Held | null>(null);
  const touches = useRef(new Set<number>());
  const orbit = (on: boolean) => {
    const s = getStage();
    if (s) s.view.controls.enabled = on;
    holdThumbs(!on);
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (e.pointerType === 'touch') touches.current.add(e.pointerId);
    if (!stage || e.button !== 0 || touches.current.size > 1 || mode !== 'grab') return;
    const old = stage.pickHeld(e.clientX, e.clientY, e.pointerType === 'mouse' ? 13 : 24);
    const hit = old ? null : stage.pickCloth(e.clientX, e.clientY);
    const from = old ? stage.heldAt(old) : hit?.at;
    if (!from || (!old && !hit)) return;
    const id = old ?? `g${++grabs}`;
    if (hit) grab(id, hit.i);
    held.current = {
      pointer: e.pointerId,
      id,
      from,
      deep: 0,
      x: e.clientX,
      y: e.clientY,
      old: !!old,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    orbit(false);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    const h = held.current;
    if (!stage || !h || h.pointer !== e.pointerId) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 4) return;
    h.moved = true;
    if (e.shiftKey) {
      /* 往下拖＝往鏡頭拉近 */
      const d =
        stage.unproject(h.from, e.clientX, h.y).y - stage.unproject(h.from, e.clientX, e.clientY).y;
      h.deep = clamp(h.deep + d, -150, 150);
    }
    h.x = e.clientX;
    h.y = e.clientY;
    dragTo(h.id, stage.toSim(stage.unproject(h.from, e.clientX, e.clientY, h.deep)));
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    touches.current.delete(e.pointerId);
    const h = held.current;
    if (!h || h.pointer !== e.pointerId) return;
    held.current = null;
    orbit(true);
    /* 只是點一下：釘著的放掉，沒釘的不留 */
    if (!h.moved) release(h.id);
  };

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
    look({ ...l, far: clamp(l.far / k, 15, 1800) });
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
      Home: () => frame({ yaw: 25, pitch: 6 }),
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    keepLook();
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const live = playing && phase === 'moving';
  const status =
    phase === 'making'
      ? '正在裁布…'
      : !playing
        ? '暫停中。'
        : phase === 'still'
          ? '布靜下來了。'
          : '布正在動…';
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspect}
      background={null}
      maxViewportHeight="min(72dvh, 780px)"
      canvasLabel={S.canvas}
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'cloth-canvas',
        onKeyDown: keys,
        onPointerDown: down,
        onPointerMove: move,
        onPointerUp: up,
        onPointerCancel: up,
        onContextMenu: (e) => e.preventDefault(),
      }}
      toolbar={
        <>
          <Segmented<ClothDoc['mode']>
            size="sm"
            aria-label="看人還是看布"
            value={doc.mode}
            onValueChange={setMode}
            options={[
              { value: 'figure', label: '穿在身上' },
              { value: 'scene', label: '練習' },
            ]}
          />
          <Segmented<'grab' | 'look'>
            size="sm"
            aria-label="滑鼠做什麼"
            value={mode}
            onValueChange={(m) =>
              patchView({
                mode: m,
                ...(view.tab === 'output' && m === 'grab' ? { tab: 'move' } : {}),
              })
            }
            options={[
              { value: 'grab', label: '拉布' },
              { value: 'look', label: '只看' },
            ]}
          />
          <span className="flex-1" />
          <IconButton
            size="sm"
            label={live ? '暫停' : '繼續'}
            icon={live ? <Pause /> : <Play />}
            disabled={phase === 'making' || (playing && phase === 'still')}
            onClick={() => setPlaying(!playing)}
          />
          <IconButton
            size="sm"
            label="往前一格"
            icon={<SkipForward />}
            disabled={playing || phase === 'making'}
            onClick={() => void step()}
          />
          <IconButton size="sm" label="重新穿一次" icon={<RotateCcw />} onClick={again} />
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1 / 1.2)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.2)} />
          <IconButton size="sm" label="剛好放進畫面" icon={<Scan />} onClick={() => frame()} />
        </>
      }
      footer={
        <div className="flex min-w-0 flex-col gap-2">
          {phase === 'failed' && <Notice tone="danger">{S.failed}</Notice>}
          <Chips
            aria-label="看哪一種圖"
            items={CLOTH_KINDS.map((k) => ({
              value: k,
              label: VIEW_LABEL[k],
              title: VIEW_HINT[k],
            }))}
            value={view.kind}
            onPick={(k) => patchView({ kind: k as ClothKind })}
          />
          <Chips
            aria-label="角度"
            items={ANGLES.map((a) => ({ value: a.id, label: ANGLE_LABEL[a.id] }))}
            value={nearAngle(view.look)}
            onPick={(id) => {
              /* 再按一次＝換另一邊 */
              const same = nearAngle(view.look) === id;
              const flip = same ? (view.look?.yaw ?? 0) > 0 : view.flip;
              const a = angleOf(id as (typeof ANGLES)[number]['id'], flip);
              if (a) frame(a);
            }}
          />
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <p className="m-0 text-xs text-muted" data-testid="cloth-status" data-phase={phase}>
              {status}
              {view.kind === 'doll'
                ? mode === 'grab'
                  ? '拖布可以拉（按著 Shift 往前後拉），放開會釘住；拖空白的地方轉鏡頭。'
                  : '拖曳轉鏡頭，滾輪縮放，右鍵拖曳平移。'
                : VIEW_HINT[view.kind]}
            </p>
            {pinned > 0 && (
              <Button size="sm" icon={<Hand />} onClick={() => release()}>
                放掉釘住的 {pinned} 個點
              </Button>
            )}
          </div>
        </div>
      }
    />
  );
}
