/** 預覽：轉鏡頭、拖關節、搬位置，切換四種圖。 */
import { Columns3, FlipVertical2, Minus, Plus, Scan } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { ANGLES, angleOf, nearAngle } from '@/core/doll/angles';
import { drag, type Grab, grab, HANDLE_JOINT, type Handle, mirrored } from '@/core/doll/edit';
import { DollStage, KINDS, type MapKind } from '@/core/doll/stage';
import { Button, Chips, IconButton, Notice, Segmented } from '@/ui';
import { Transport } from '@/ui/Transport';
import { usePlayback } from '@/ui/usePlayback';
import { Viewport3D } from '@/ui/Viewport3D';
import { changeFigure, figureIndex, frame, look, pickHandle } from './actions';
import { filmAt, filmTiming } from './film';
import { aspectOf, SPREAD, tool } from './model';
import { PictureLayer } from './PhotoDialog';
import { backToPicture, turnedAway, useOverlay } from './photo';
import { Sides } from './Sides';
import {
  getStage,
  isRecording,
  type Mode,
  patchView,
  setStage,
  showsFilm,
  type TabId,
  takeHold,
  useView,
  viewNow,
} from './session';
import { ANGLE_LABEL, KIND_HINT, KIND_LABEL, S } from './strings';
import { holdThumbs } from './thumbs';

const round = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Held {
  id: number;
  figure: string;
  handle: Handle;
  grab: Grab;
  /** 把手一開始在舞台的哪裡、游標離它多遠 */
  from: Vector3;
  dx: number;
  dy: number;
  /** 往鏡頭拉近多少（公分） */
  deep: number;
  /** 按著 Shift 時停在哪裡 */
  x: number;
  y: number;
  lastY: number;
}
interface Carry {
  id: number;
  kind: 'figure' | 'thing';
  item: string;
  from: Vector3;
  grip: Vector3;
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doc = tool.use((d) => d);
  const view = useView((s) => s.data);
  const photo = useOverlay();
  const [webgl, setWebgl] = useState(true);
  const [hot, setHot] = useState<Handle | null>(null);
  const aspect = aspectOf(doc.aspect);
  const chosen = doc.figures[figureIndex(doc, view.figure)]!;
  /* 匯出那一頁只看成品：圓點收起來 */
  const film = showsFilm(view);
  const playback = usePlayback({ duration: filmTiming(doc.film).total, autoPlay: false });
  const mode: Mode = view.tab === 'output' || film ? 'look' : view.mode;
  const dots = mode === 'pose';

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: DollStage;
    try {
      stage = new DollStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    setStage(stage);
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
        1600 / Math.max(r.width, r.height),
      );
      stage.resize(Math.round(r.width * k), Math.round(r.height * k));
    };
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    resize();
    const kept = viewNow().look;
    if (kept) stage.setLook(kept);
    else frame();
    stage.view.start();
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      setStage(null);
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    if (!film) getStage()?.setScene(doc, view.kind, dots ? { figure: chosen, hot } : null);
  }, [doc, view.kind, chosen, hot, dots, film]);
  /* 動畫：時間一動就換一格，不經過 React */
  const { clock, play, pause } = playback;
  useEffect(() => {
    if (!film) return;
    const put = (t: number) => {
      if (!isRecording()) getStage()?.setScene({ ...doc, ...filmAt(doc, t) }, view.kind, null);
    };
    put(clock.time);
    return clock.subscribe(put);
  }, [film, doc, view.kind, clock]);
  useEffect(() => {
    if (!film) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play();
    return pause;
  }, [film, play, pause]);
  /* 換比例時重新取景，人才不會跑出去 */
  const shape = useRef(doc.aspect);
  useEffect(() => {
    if (shape.current === doc.aspect) return;
    shape.current = doc.aspect;
    if (!takeHold()) frame();
  }, [doc.aspect]);

  /* ---------- 滑鼠與手指 ---------- */

  const held = useRef<Held | null>(null);
  const carry = useRef<Carry | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const touches = useRef(new Set<number>());
  const orbit = (on: boolean) => {
    const s = getStage();
    if (s) s.view.controls.enabled = on;
    holdThumbs(!on);
  };

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (e.pointerType === 'touch') touches.current.add(e.pointerId);
    if (!stage || e.button !== 0 || touches.current.size > 1) return;
    press.current = { x: e.clientX, y: e.clientY };
    if (dots) {
      const h = stage.pick(chosen, e.clientX, e.clientY, e.pointerType === 'mouse' ? 13 : 24);
      if (!h) return;
      const at = stage.handleClient(chosen, h);
      held.current = {
        id: e.pointerId,
        figure: chosen.id,
        handle: h,
        grab: grab(chosen, h, { feet: view.pinFeet, hands: view.pinHands }),
        from: stage.handleAt(chosen, h),
        dx: e.clientX - at.x,
        dy: e.clientY - at.y,
        deep: 0,
        x: e.clientX,
        y: e.clientY,
        lastY: e.clientY,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      orbit(false);
      setHot(h);
      pickHandle(h, HANDLE_JOINT[h]);
      tool.gesture.begin();
    } else if (mode === 'move') {
      const hit = stage.hit(e.clientX, e.clientY);
      if (!hit) return;
      const now = tool.now();
      const v = hit.kind === 'figure' ? now.figures[hit.index]! : now.things[hit.index]!;
      patchView(hit.kind === 'figure' ? { figure: v.id } : { thing: v.id });
      const from = new Vector3(v.x, 60, v.z);
      carry.current = {
        id: e.pointerId,
        kind: hit.kind,
        item: v.id,
        from,
        grip: stage.unproject(from, e.clientX, e.clientY),
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      orbit(false);
      tool.gesture.begin();
    }
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage) return;
    const h = held.current;
    if (h && h.id === e.pointerId) {
      if (e.shiftKey) {
        /* 往下拖＝拉近，往上拖＝推遠 */
        const step =
          stage.unproject(h.from, e.clientX, h.lastY).y -
          stage.unproject(h.from, e.clientX, e.clientY).y;
        h.deep = clamp(h.deep + step, -150, 150);
        h.dx += e.clientX - h.x;
        h.dy += e.clientY - h.y;
      }
      h.x = e.clientX;
      h.y = e.clientY;
      h.lastY = e.clientY;
      const to = stage.unproject(h.from, e.clientX - h.dx, e.clientY - h.dy, h.deep);
      changeFigure(h.figure, (f) => drag(f, h.grab, to), false);
      return;
    }
    const c = carry.current;
    if (c && c.id === e.pointerId) {
      const d = stage.unproject(c.from, e.clientX, e.clientY).sub(c.grip);
      const { yaw, pitch } = stage.getLook();
      const a = (yaw * Math.PI) / 180;
      const b = (pitch * Math.PI) / 180;
      const side = d.x * Math.cos(a) - d.z * Math.sin(a);
      /* 畫面的上下＝地面的遠近 */
      const up = d.y * Math.cos(b) - (d.x * Math.sin(a) + d.z * Math.cos(a)) * Math.sin(b);
      const x = clamp(c.from.x + side * Math.cos(a) - up * 1.6 * Math.sin(a), -SPREAD, SPREAD);
      const z = clamp(c.from.z - side * Math.sin(a) - up * 1.6 * Math.cos(a), -SPREAD, SPREAD);
      tool.edit((n) => {
        const list: { id: string; x: number; z: number }[] =
          c.kind === 'figure' ? n.figures : n.things;
        const v = list.find((t) => t.id === c.item);
        if (v) {
          v.x = round(x);
          v.z = round(z);
        }
      });
      return;
    }
    if (dots && e.pointerType === 'mouse' && !e.buttons)
      setHot(stage.pick(chosen, e.clientX, e.clientY));
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    touches.current.delete(e.pointerId);
    const start = press.current;
    press.current = null;
    if (held.current?.id === e.pointerId || carry.current?.id === e.pointerId) {
      held.current = null;
      carry.current = null;
      orbit(true);
      if (e.pointerType !== 'mouse') setHot(null);
      tool.gesture.commit();
      return;
    }
    /* 點一下別人＝選那個人 */
    if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return;
    const hit = getStage()?.hit(e.clientX, e.clientY);
    if (hit?.kind === 'figure') patchView({ figure: tool.now().figures[hit.index]?.id ?? '' });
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
    run();
  };

  const away = !!photo && turnedAway(photo, view.look);
  const size = (photo?.size ?? 100) / 100;

  const status = {
    pose: '拖圓點改姿勢（按著 Shift 往前後移），拖空白的地方轉鏡頭，滾輪縮放，右鍵拖曳平移。',
    move: '拖人或家具搬位置：往上拖＝往後退。拖空白的地方轉鏡頭。',
    look: '拖曳轉鏡頭，滾輪縮放，右鍵拖曳平移。',
  }[mode];

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspect}
      background={null}
      maxViewportHeight="min(72dvh, 780px)"
      canvasLabel={S.canvas}
      layer={
        photo?.show &&
        !away && (
          <PictureLayer
            picture={photo.picture}
            opacity={photo.opacity}
            rect={{
              x: photo.rect.x + (photo.rect.w * (1 - size)) / 2 + photo.x / 100,
              y: photo.rect.y + (photo.rect.h * (1 - size)) / 2 + photo.y / 100,
              w: photo.rect.w * size,
              h: photo.rect.h * size,
            }}
          />
        )
      }
      overlay={
        photo?.show &&
        away && (
          <Button size="sm" onClick={backToPicture}>
            回到照片的角度
          </Button>
        )
      }
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'pose-canvas',
        onKeyDown: keys,
        onPointerDown: down,
        onPointerMove: move,
        onPointerUp: up,
        onPointerCancel: up,
        onPointerLeave: () => {
          if (!held.current) setHot(null);
        },
        onContextMenu: (e) => e.preventDefault(),
      }}
      toolbar={
        <>
          <Segmented<MapKind>
            size="sm"
            aria-label="看哪一種圖"
            value={view.kind}
            onValueChange={(kind) => patchView({ kind })}
            options={KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))}
          />
          <Segmented<Mode>
            size="sm"
            aria-label="滑鼠做什麼"
            value={mode}
            onValueChange={(m) => patchView({ mode: m, ...tabFor(m, view.tab) })}
            options={[
              { value: 'pose', label: '擺姿勢' },
              { value: 'move', label: '搬位置' },
              { value: 'look', label: '只看' },
            ]}
          />
          <span className="flex-1" />
          {!film && (
            <IconButton
              size="sm"
              label="三個角度一起看"
              icon={<Columns3 />}
              pressed={view.three}
              onClick={() => patchView({ three: !view.three })}
            />
          )}
          <IconButton
            size="sm"
            label="姿勢左右相反"
            icon={<FlipVertical2 />}
            onClick={() => changeFigure(chosen.id, mirrored, false)}
          />
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1 / 1.2)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.2)} />
          <IconButton size="sm" label="剛好放進畫面" icon={<Scan />} onClick={() => frame()} />
        </>
      }
      footer={
        <div className="flex w-full min-w-0 flex-col gap-2">
          {film && <Transport {...playback} />}
          {view.three && !film && <Sides doc={doc} />}
          <Chips
            aria-label="角度"
            items={ANGLES.map((a) => ({ value: a.id, label: ANGLE_LABEL[a.id] }))}
            value={nearAngle(view.look)}
            onPick={(id) => {
              const same = nearAngle(view.look) === id;
              /* 再按一次＝換另一邊 */
              const flip = same ? (view.look?.yaw ?? 0) > 0 : view.flip;
              const a = angleOf(id as (typeof ANGLES)[number]['id'], flip);
              if (a) frame(a);
            }}
          />
          <p className="m-0 text-xs text-muted">
            {view.kind === 'doll' ? status : `${KIND_LABEL[view.kind]}：${KIND_HINT[view.kind]}`}
          </p>
        </div>
      }
    />
  );
}
/** 在匯出那一頁沒有圓點；按「擺姿勢」「搬位置」就回到能改的那一頁 */
const tabFor = (mode: Mode, tab: TabId): { tab?: TabId } =>
  (tab !== 'output' && tab !== 'film') || mode === 'look'
    ? {}
    : { tab: mode === 'pose' ? 'adjust' : 'scene' };
