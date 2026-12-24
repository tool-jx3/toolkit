/** 預覽：拖曳轉鏡頭、點一下選一段、按住 Shift 拖曳搬位置。 */
import { Pause, Play, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, Notice } from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { type Built, buildTitle } from './build';
import { eyeOf, project, ratioOf } from './camera';
import { layerName } from './layerName';
import { cameraOf, type LayerDoc, type TitleDoc, tool } from './model';
import { poseAt } from './motion';
import { lease, patchView, setStudio, shown, useView, viewNow } from './session';
import { useSources } from './sources';
import { createStage, type TitleStage } from './stage';
import { S } from './strings';

const SOFT = 640;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
type CamEdit = (c: TitleDoc['cam']) => void;
const editCam = tool.gesture.live((f: CamEdit) =>
  tool.edit((d) => {
    f(d.cam);
    d.cam.pitch = Math.round(clamp(d.cam.pitch, -80, 80) * 10) / 10;
    d.cam.yaw = Math.round(((((d.cam.yaw + 180) % 360) + 360) % 360) * 10) / 10 - 180;
    d.cam.fov = Math.round(clamp(d.cam.fov, 1, 100));
  }),
);
const carry = tool.gesture.live((id: string, x: number, y: number) =>
  tool.edit((d) => {
    const l = d.layers.find((v) => v.id === id);
    if (!l) return;
    l.x = Math.round(clamp(x, -300, 300));
    l.y = Math.round(clamp(y, -300, 300));
  }),
);
/** 畫面上這一點是哪一段（前面的優先） */
export function pickAt(built: Built, d: TitleDoc, stage: TitleStage, u: number, v: number) {
  const { frame } = stage.viewOf(d);
  const eye = eyeOf(d.cam, built);
  const px = frame.left + (frame.right - frame.left) * u;
  const py = frame.top - (frame.top - frame.bottom) * v;
  let best: { layer: string; depth: number } | null = null;
  for (const p of built.pieces) {
    const { pos } = p.faces;
    for (let i = 0; i < pos.length; i += 12) {
      let inside = 0;
      let deep = 0;
      let last: readonly number[] = project(
        eye,
        pos[i + 9] as number,
        pos[i + 10] as number,
        pos[i + 11] as number,
      );
      for (let k = 0; k < 4; k++) {
        const at = i + k * 3;
        const now = project(eye, pos[at] as number, pos[at + 1] as number, pos[at + 2] as number);
        const side =
          (now[0] - (last[0] as number)) * (py - (last[1] as number)) -
          (now[1] - (last[1] as number)) * (px - (last[0] as number));
        inside += side >= 0 ? 1 : -1;
        deep += now[2] / 4;
        last = now;
      }
      if (inside === 4 && (!best || deep < best.depth)) best = { layer: p.layer, depth: deep };
    }
  }
  return best?.layer ?? '';
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const play = useView((s) => s.data.play);
  const picked = useView((s) => s.data.layer);
  const [stage, setStage] = useState<TitleStage | null>(null);
  const [webgl, setWebgl] = useState(true);
  /* 顯示卡把畫布收走又還回來時，整個重做一次 */
  const [round, setRound] = useState(0);
  const { loaded, busy } = useSources(d);
  const { layers } = d;
  const built = useMemo(() => (loaded ? buildTitle({ layers }, loaded) : null), [layers, loaded]);
  const aspect = useMemo(() => {
    if (!stage || !built) return 16 / 9;
    if (stage.built() !== built) stage.setTitle(built);
    return clamp(ratioOf(stage.viewOf(d, play).frame), 0.2, 12);
  }, [stage, built, d, play]);
  useEffect(() => {
    if (built) patchView({ ratio: Math.round(aspect * 1000) / 1000 });
  }, [built, aspect]);
  shown.busy = busy || !built;
  shown.built = built;
  shown.sources = loaded;

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    let made: TitleStage;
    try {
      made = createStage();
    } catch (e) {
      console.warn(e);
      setWebgl(false);
      return;
    }
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    made.canvas.addEventListener('webglcontextlost', lost);
    made.canvas.addEventListener('webglcontextrestored', back);
    setStage(made);
    return () => {
      made.canvas.removeEventListener('webglcontextlost', lost);
      made.canvas.removeEventListener('webglcontextrestored', back);
      setStage(null);
      setStudio(null);
      made.dispose();
    };
  }, [round]);

  /* 畫 */
  const dirty = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 這幾項變了就要重畫
  useEffect(() => {
    dirty.current = true;
  }, [d, built, stage, aspect]);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || !stage) return;
    setStudio({
      stage,
      redraw: () => {
        dirty.current = true;
      },
    });
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(2, devicePixelRatio || 1, 2000 / Math.max(r.width, r.height));
      const [w, h] = [Math.round(r.width * k), Math.round(r.height * k)];
      if (el.width === w && el.height === h) return;
      el.width = w;
      el.height = h;
      dirty.current = true;
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    let raf = 0;
    let last = 0;
    let clock = 0;
    let spent = 0;
    let settle = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const real = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (lease.busy || el.width < 2 || !shown.built) return;
      const doc = tool.now();
      const { play: on } = viewNow();
      if (on) clock = (clock + real / doc.seconds) % 1;
      else clock = 0;
      /* 正在改的時候先畫粗一點的，停下來再補一張清楚的 */
      const again = settle > 0 && now > settle;
      if (!on && !dirty.current && !again) return;
      const soft = on || (dirty.current && spent > 24);
      dirty.current = false;
      settle = soft && !on ? now + 140 : 0;
      const from = performance.now();
      const k = soft && spent > 24 ? Math.min(1, SOFT / Math.max(el.width, el.height)) : 1;
      if (k < 1) {
        const small = document.createElement('canvas');
        small.width = Math.round(el.width * k);
        small.height = Math.round(el.height * k);
        const c = small.getContext('2d');
        if (!c) return;
        const { frame } = stage.viewOf(doc, on);
        stage.shoot(c, small.width, small.height, doc, {
          soft: true,
          frame,
          pose: on ? poseAt(doc.move, clock) : undefined,
        });
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(small, 0, 0, el.width, el.height);
      } else {
        const { frame } = stage.viewOf(doc, on);
        stage.shoot(ctx, el.width, el.height, doc, {
          soft,
          frame,
          pose: on ? poseAt(doc.move, clock) : undefined,
        });
      }
      spent = spent * 0.5 + (performance.now() - from) * 0.5;
      el.dataset.drawn = String(Number(el.dataset.drawn ?? 0) + 1);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [stage]);

  /* 拖曳 */
  useEffect(() => {
    const el = canvas.current;
    if (!el || !stage) return;
    let held: { x: number; y: number; far: number; drag: boolean; layer?: LayerDoc } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button || !shown.built) return;
      el.setPointerCapture(e.pointerId);
      el.focus({ preventScroll: true });
      const r = el.getBoundingClientRect();
      const doc = tool.now();
      const id = pickAt(
        shown.built,
        doc,
        stage,
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      );
      if (id) patchView({ layer: id });
      held = {
        x: e.clientX,
        y: e.clientY,
        far: 0,
        drag: e.shiftKey && !!id,
        layer: e.shiftKey ? doc.layers.find((l) => l.id === id) : undefined,
      };
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const r = el.getBoundingClientRect();
      const [dx, dy] = [e.clientX - held.x, e.clientY - held.y];
      if (held.drag && held.layer) {
        const doc = tool.now();
        const { eye, frame } = stage.viewOf(doc);
        /* 畫面上的距離 → 標題的距離（一格是字高的 1%） */
        const k = ((frame.right - frame.left) / r.width) * eye.far * 10;
        carry(held.layer.id, held.layer.x + dx * k, held.layer.y - dy * k);
        return;
      }
      held.far += Math.abs(dx) + Math.abs(dy);
      if (held.far < 4) return;
      held.x = e.clientX;
      held.y = e.clientY;
      editCam((c) => {
        c.yaw -= dx * 0.35;
        c.pitch -= dy * 0.35;
      });
    };
    const up = () => {
      if (!held) return;
      held = null;
      tool.gesture.commit();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [stage]);

  const keys = useCallback((e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const way = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as const
    )[e.key as 'ArrowLeft'];
    if (!way) return;
    e.preventDefault();
    const l = e.shiftKey && tool.now().layers.find((v) => v.id === viewNow().layer);
    if (l) carry(l.id, l.x + way[0] * 5, l.y + way[1] * 5);
    else
      editCam((c) => {
        c.yaw += way[0] * 4;
        c.pitch -= way[1] * 4;
      });
    tool.gesture.commit();
  }, []);
  const layer = layers.find((l) => l.id === picked);
  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const nothing = built && !built.pieces.length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspect}
        background={d.back ? d.backColor : null}
        busy={busy ? '讀取字型中…' : null}
        busyDelay={400}
        maxViewportHeight="min(70dvh, 680px)"
        canvasLabel={S.canvas}
        overlay={
          nothing && !busy ? <Notice>還沒有字。到「字與圖案」打字，或選一個範本。</Notice> : null
        }
        canvasProps={{ tabIndex: 0, 'data-testid': 'title-canvas', onKeyDown: keys }}
        toolbar={
          <>
            <Button
              size="sm"
              icon={play ? <Pause /> : <Play />}
              pressed={play}
              onClick={() => patchView({ play: !play })}
            >
              {play ? '停住' : '播放動畫'}
            </Button>
            <span className="min-w-0 flex-1 truncate text-sm text-muted">
              {layer ? `選取：${layerName(layer)}` : ''}
            </span>
            <IconButton
              size="sm"
              label="鏡頭回到經典仰視"
              icon={<RotateCcw />}
              onClick={() =>
                tool.edit((v) => {
                  v.cam = cameraOf('hero');
                })
              }
            />
          </>
        }
        footer={<p className="m-0 text-xs text-muted">{S.hint}</p>}
      />
      {loaded?.failed && !busy && (
        <Notice tone="warning">選的字型讀不到，先用內建的字型代替。檢查網路後再選一次。</Notice>
      )}
      {loaded?.missing && !busy ? (
        <Notice tone="warning">這幾個字畫不出來：{loaded.missing}</Notice>
      ) : null}
    </div>
  );
}
