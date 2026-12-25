/** 右邊的畫面：換衣服時是更衣室，拍照時是這一格的鏡頭，相片與匯出時是整張相紙。 */
import { Camera, Minus, Move, Orbit, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, cn, IconButton, Notice } from '@/ui';
import { Stage } from '@/ui/Stage';
import { Darkroom, type Extras, sheetSize, usedCuts } from './darkroom';
import { useCanvasSize, useExtras, usePaint, usePartsTick } from './hooks';
import { DrawLayer, PickLayer } from './MarksLayer';
import { type BoothDoc, tool } from './model';
import { Show } from './Show';
import { rollPoses } from './scripts';
import { HOME, lease, patchView, setRoom, useView, viewNow } from './session';
import { newAct, newBack, newCut, SHOT } from './sets';
import { cellsOf } from './sheet';
import { wakeAudio } from './sound';
import { S } from './strings';
import type { CutDoc, DollDoc } from './types';
import { useHandling } from './View3D';

const wrap = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const FRAME = 'relative flex min-w-0 items-center justify-center overflow-hidden bg-surface-2 p-3';

/** 開拍 */
export function startShow(): void {
  const v = viewNow();
  if (v.surprise)
    tool.edit((d) => {
      rollPoses(d.cuts);
    });
  if (v.sound) wakeAudio();
  patchView({ show: true, mark: null });
}
const ShootButton = () => (
  <Button size="sm" variant="primary" icon={<Camera />} onClick={startShow} data-testid="booth-go">
    開拍
  </Button>
);

const DRESS_ASPECT = 0.92;
function Dressing({ room, doc, extras, tick }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { look, doll: at } = useView((s) => s.data);
  const [w, h] = useCanvasSize(canvas, DRESS_ASPECT);
  const [ready, setReady] = useState(false);
  const d = doc.dolls[at] ?? (doc.dolls[0] as DollDoc);
  const prop = useMemo(
    () => doc.cuts.map((c) => c.acts[at]?.prop).find((p) => p) ?? null,
    [doc.cuts, at],
  );
  const paint = useCallback(() => {
    const c = canvas.current;
    const x = c?.getContext('2d');
    if (!c || !x || !w) return;
    const cut = newCut(
      [newAct('stand', 'calm', { prop, gaze: 'front', low: true })],
      newBack('spot', '#f6d9e2', '#fff8f4'),
      { shot: { ...SHOT, ...look } },
    );
    room.parts.only(Darkroom.needs([d], [cut]));
    setReady(room.shoot(x, w, h, cut, [d], extras));
    /* tick：零件做好了 */
    void tick;
  }, [room, d, prop, look, extras, tick, w, h]);
  usePaint(paint);
  const hand = useHandling(canvas, {
    onDrag: (dx, dy) => {
      const v = viewNow().look;
      patchView({
        look: { ...v, yaw: wrap(v.yaw - dx * 260), pitch: clamp(v.pitch + dy * 120, -15, 70) },
      });
    },
    onZoom: (k) => {
      const v = viewNow().look;
      patchView({ look: { ...v, zoom: clamp(v.zoom * k, 0.6, 3) } });
    },
    onReset: () => patchView({ look: HOME }),
  });
  const zoom = (k: number) => patchView({ look: { ...look, zoom: clamp(look.zoom * k, 0.6, 3) } });
  return (
    <Frame
      toolbar={
        <>
          <DollTabs doc={doc} />
          <span className="flex-1" />
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(0.85)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.18)} />
          <IconButton
            size="sm"
            label="轉回正面"
            icon={<RotateCcw />}
            onClick={() => patchView({ look: HOME })}
          />
          <ShootButton />
        </>
      }
      busy={!ready}
      footer="拖曳轉一圈看看；滾輪或兩指放大縮小。"
    >
      <canvas
        ref={canvas}
        width={w || 2}
        height={h || 2}
        tabIndex={0}
        role="img"
        aria-label={S.canvas}
        data-testid="booth-dress"
        data-ready={ready}
        className="block w-full cursor-grab touch-none rounded-md active:cursor-grabbing"
        style={{
          aspectRatio: String(DRESS_ASPECT),
          maxWidth: `calc(min(66dvh, 680px) * ${DRESS_ASPECT})`,
        }}
        {...hand}
      />
    </Frame>
  );
}
function DollTabs({ doc }: { doc: BoothDoc }) {
  const at = useView((s) => s.data.doll);
  if (doc.dolls.length < 2) return null;
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組按鈕（不是表單欄位）
    <div className="flex flex-wrap gap-1" role="group" aria-label="看哪一隻">
      {doc.dolls.map((d, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 位置就是第幾隻
        <Button key={i} size="sm" pressed={i === at} onClick={() => patchView({ doll: i })}>
          {d.name || `第 ${i + 1} 隻`}
        </Button>
      ))}
    </div>
  );
}
interface Props {
  room: Darkroom;
  doc: BoothDoc;
  extras: Extras;
  tick: number;
}
function Frame({
  toolbar,
  children,
  footer,
  busy,
}: {
  toolbar: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  busy: boolean;
}) {
  /* 換一件衣服很快就好，不要閃；久一點才說 */
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) {
      setSlow(false);
      return;
    }
    const t = window.setTimeout(() => setSlow(true), 700);
    return () => window.clearTimeout(t);
  }, [busy]);
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-2 py-1.5">
        {toolbar}
      </div>
      <div className={FRAME}>
        {children}
        {slow ? (
          <span
            role="status"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-border bg-surface px-3 py-1 text-sm shadow-1"
          >
            {S.building}
          </span>
        ) : null}
      </div>
      {footer ? (
        <div className="border-t border-border px-3 py-1.5 text-xs text-muted">{footer}</div>
      ) : null}
    </div>
  );
}

const editShot = (f: (s: CutDoc['shot']) => void) =>
  tool.edit((d) => {
    const c = d.cuts[viewNow().cut];
    if (c) f(c.shot);
  });
function Shooting({ room, doc, extras, tick }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { cut: at, drag } = useView((s) => s.data);
  const cells = cellsOf(doc.paper);
  const box = cells[at] ?? (cells[0] as (typeof cells)[number]);
  const cut = doc.cuts[at] ?? (doc.cuts[0] as CutDoc);
  const aspect = box[2] / box[3];
  const [w, h] = useCanvasSize(canvas, aspect);
  const [ready, setReady] = useState(false);
  const paint = useCallback(() => {
    const c = canvas.current;
    const x = c?.getContext('2d');
    if (!c || !x || !w) return;
    room.parts.only(Darkroom.needs(doc.dolls, [cut, ...usedCuts(doc)]));
    const r = room.print('shoot-0', w, h, cut, doc.dolls, doc.paper.filter, extras);
    x.clearRect(0, 0, w, h);
    x.drawImage(r.canvas, 0, 0);
    setReady(r.ready);
    void tick;
  }, [room, doc, cut, extras, tick, w, h]);
  usePaint(paint);
  const reset = () =>
    editShot((s) => {
      Object.assign(s, { yaw: 0, pitch: 4, roll: 0, zoom: 1, x: 0, y: 0 });
    });
  const hand = useHandling(canvas, {
    begin: tool.gesture.begin,
    commit: tool.gesture.commit,
    onDrag: (dx, dy) =>
      editShot((s) => {
        if (viewNow().drag === 'move') {
          s.x = clamp(s.x + dx, -1.5, 1.5);
          s.y = clamp(s.y + dy, -1.5, 1.5);
        } else {
          s.yaw = wrap(s.yaw - dx * 200);
          s.pitch = clamp(s.pitch + dy * 100, -20, 70);
        }
      }),
    onZoom: (k) =>
      editShot((s) => {
        s.zoom = clamp(s.zoom * k, 0.4, 3);
      }),
    onReset: reset,
  });
  return (
    <Frame
      toolbar={
        <>
          <Button
            size="sm"
            icon={<Orbit />}
            pressed={drag === 'turn'}
            onClick={() => patchView({ drag: 'turn' })}
          >
            轉
          </Button>
          <Button
            size="sm"
            icon={<Move />}
            pressed={drag === 'move'}
            onClick={() => patchView({ drag: 'move' })}
          >
            移
          </Button>
          <span className="flex-1" />
          <IconButton
            size="sm"
            label="拉遠"
            icon={<Minus />}
            onClick={() =>
              editShot((s) => {
                s.zoom = clamp(s.zoom * 0.9, 0.4, 3);
              })
            }
          />
          <IconButton
            size="sm"
            label="拉近"
            icon={<Plus />}
            onClick={() =>
              editShot((s) => {
                s.zoom = clamp(s.zoom * 1.1, 0.4, 3);
              })
            }
          />
          <IconButton size="sm" label="鏡頭回到原本的位置" icon={<RotateCcw />} onClick={reset} />
          <ShootButton />
        </>
      }
      busy={!ready}
      footer={<Reel room={room} doc={doc} extras={extras} tick={tick} />}
    >
      <canvas
        ref={canvas}
        width={w || 2}
        height={h || 2}
        tabIndex={0}
        role="img"
        aria-label={S.shotCanvas}
        data-testid="booth-shot"
        data-ready={ready}
        className={cn(
          'block w-full touch-none rounded-md',
          drag === 'turn' ? 'cursor-grab active:cursor-grabbing' : 'cursor-move',
        )}
        style={{ aspectRatio: String(aspect), maxWidth: `calc(min(54dvh, 560px) * ${aspect})` }}
        {...hand}
      />
    </Frame>
  );
}
/** 下面一排小格子，點哪一格就調哪一格 */
function Reel({ room, doc, extras, tick }: Props) {
  const at = useView((s) => s.data.cut);
  const cells = cellsOf(doc.paper);
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組按鈕（不是表單欄位）
    <div className="flex gap-2 overflow-x-auto py-1" role="group" aria-label="選一格">
      {usedCuts(doc).map((c, i) => {
        const box = cells[i] as (typeof cells)[number];
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: 位置就是第幾格
            key={i}
            type="button"
            aria-label={`第 ${i + 1} 格`}
            aria-pressed={i === at}
            data-testid={`booth-cut-${i + 1}`}
            className="focus-visible:focus-ring h-16 flex-none cursor-pointer overflow-hidden rounded-md border-2 border-border bg-surface-2 p-0 aria-pressed:border-accent"
            style={{ aspectRatio: String(box[2] / box[3]) }}
            onClick={() => patchView({ cut: i })}
          >
            <Mini
              room={room}
              cut={c}
              slot={i}
              doc={doc}
              aspect={box[2] / box[3]}
              extras={extras}
              tick={tick}
            />
          </button>
        );
      })}
    </div>
  );
}
function Mini({
  room,
  cut,
  slot,
  doc,
  aspect,
  extras,
  tick,
}: Props & { cut: CutDoc; slot: number; aspect: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const h = 128;
  const w = Math.round(h * aspect);
  const { dolls } = doc;
  const { filter } = doc.paper;
  const paint = useCallback(() => {
    const x = ref.current?.getContext('2d');
    if (!x) return;
    const r = room.print(`mini-${slot}`, w, h, cut, dolls, filter, extras);
    x.clearRect(0, 0, w, h);
    x.drawImage(r.canvas, 0, 0);
    void tick;
  }, [room, slot, w, cut, dolls, filter, extras, tick]);
  usePaint(paint, 260);
  return <canvas ref={ref} width={w} height={h} aria-hidden className="block size-full" />;
}

function Sheet({ room, doc, extras, tick, edit }: Props & { edit: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { hand } = useView((s) => s.data);
  const { width, height } = sheetSize(doc);
  const [ready, setReady] = useState(false);
  const [play, setPlay] = useState(false);
  const k = Math.min(1, 1500 / Math.max(width, height));
  const paint = useCallback(() => {
    const c = canvas.current;
    const x = c?.getContext('2d');
    if (!x || !c) return;
    room.parts.only(Darkroom.needs(doc.dolls, usedCuts(doc)));
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    setReady(room.sheet(x, doc, k, extras));
    void tick;
  }, [room, doc, k, extras, tick]);
  usePaint(paint);
  /* 看會動的樣子：另外一塊畫布，畫小一點 */
  const moving = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!play) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 55 || lease.busy) return;
      last = now;
      const c = moving.current;
      const x = c?.getContext('2d');
      if (!c || !x) return;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, c.width, c.height);
      room.sheet(x, doc, c.width / width, extras, {
        slot: 'play',
        t: ((now - start) / 1000) % doc.seconds,
        loop: doc.seconds,
      });
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      room.forget('play');
    };
  }, [play, room, doc, extras, width]);
  const small = Math.min(1, 720 / Math.max(width, height));
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="booth-sheet" data-ready={ready}>
      <Stage
        width={width}
        height={height}
        aria-label={S.page}
        backgrounds={[]}
        maxViewportHeight="min(76dvh, 860px)"
        toolbarExtra={
          <>
            <Button
              size="sm"
              icon={play ? <Pause /> : <Play />}
              pressed={play}
              onClick={() => setPlay(!play)}
            >
              {play ? '停' : '看會動的'}
            </Button>
            <ShootButton />
          </>
        }
      >
        <canvas
          ref={canvas}
          width={Math.round(width * k)}
          height={Math.round(height * k)}
          role="img"
          aria-label={S.page}
          className="block size-full"
        />
        {play ? (
          <canvas
            ref={moving}
            width={Math.round(width * small)}
            height={Math.round(height * small)}
            aria-hidden
            className="absolute inset-0 size-full"
          />
        ) : null}
        {edit && !play ? (
          hand === 'pen' ? (
            <DrawLayer doc={doc} />
          ) : (
            <PickLayer doc={doc} extras={extras} />
          )
        ) : null}
      </Stage>
      {ready ? null : (
        <p role="status" className="m-0 text-xs text-muted">
          {S.building}
        </p>
      )}
    </div>
  );
}

export function Preview() {
  const doc = tool.use((d) => d);
  const { tab, show, doll, cut } = useView((s) => s.data);
  const [room, setMine] = useState<Darkroom | null>(null);
  const [broken, setBroken] = useState(false);
  const extras = useExtras();
  const tick = usePartsTick(room);
  useEffect(() => {
    let r: Darkroom;
    try {
      r = new Darkroom();
    } catch {
      setBroken(true);
      return;
    }
    setRoom(r);
    setMine(r);
    return () => {
      setRoom(null);
      setMine(null);
      r.dispose();
    };
  }, []);
  /* 復原、開別的專案之後，選的那一隻、那一格可能不在了 */
  const cells = usedCuts(doc).length;
  useEffect(() => {
    if (doll >= doc.dolls.length) patchView({ doll: doc.dolls.length - 1 });
    if (cut >= cells) patchView({ cut: 0 });
  }, [doll, cut, doc.dolls.length, cells]);
  if (broken) return <Notice tone="warning">{S.noWebgl}</Notice>;
  if (!room) return null;
  const p = { room, doc, extras, tick };
  if (show) return <Show {...p} />;
  if (tab === 'doll' || tab === 'wear') return <Dressing {...p} />;
  if (tab === 'shoot') return <Shooting {...p} />;
  return <Sheet {...p} edit={tab === 'photo'} />;
}
