/** 預覽：畫面、搬東西、轉鏡頭。停著不動時一直累加到畫面乾淨為止。 */
import { Maximize, Minus, Pause, Play, Plus } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, Notice } from '@/ui';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { Viewport3D } from '@/ui/Viewport3D';
import { buildScene, camOf, frameAll, spread } from './build';
import { type GlassEngine, glassEngine } from './engine';
import { labelWords, paintLabel } from './label';
import { aspectOf, assets, type GlassDoc, MAX_PROPS, tool } from './model';
import { paintShade, paintStudio } from './rooms';
import { SAMPLES } from './samples';
import { getStudio, lease, patchView, setStudio, useView, viewNow, whenFree } from './session';
import { S } from './strings';
import { thumbUrl } from './thumbs';

/** 停住之後累加到幾次為止 */
const ENOUGH = 320;
const ENOUGH_SOFT = 60;
const clampPitch = (v: number) => Math.min(89, Math.max(1, v));

type CamEdit = (c: GlassDoc['cam']) => void;
const editCam = tool.gesture.live((f: CamEdit) =>
  tool.edit((d) => {
    f(d.cam);
    d.cam.pitch = clampPitch(d.cam.pitch);
    d.cam.yaw = ((((d.cam.yaw + 180) % 360) + 360) % 360) - 180;
    d.cam.dist = Math.min(400, Math.max(8, d.cam.dist));
    d.cam.y = Math.min(60, Math.max(0, d.cam.y));
  }),
);
/** 在桌上搬；別的東西會讓開 */
const carry = tool.gesture.live((id: string, x: number, z: number) =>
  tool.edit((d) => {
    const p = d.props.find((q) => q.id === id);
    if (!p) return;
    p.x = Math.max(-40, Math.min(40, x));
    p.z = Math.max(-40, Math.min(40, z));
    spread(d.props, id);
  }),
);
const zoom = (k: number) => {
  editCam((c) => {
    c.dist *= k;
  });
  tool.gesture.commit();
};

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const play = useView((s) => s.data.play);
  const picked = useView((s) => s.data.prop);
  const [webgl, setWebgl] = useState(true);
  const [engine, setEngine] = useState<GlassEngine | null>(null);
  /* 顯示卡把畫布收走又還回來時，整個重做一次 */
  const [round, setRound] = useState(0);
  const [waiting, setWaiting] = useState(true);
  const pending = useRef<Promise<void>[]>([]);
  const aspect = aspectOf(d.aspect);

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const gl = document.createElement('canvas');
    let made: GlassEngine;
    try {
      made = glassEngine(gl);
    } catch (e) {
      console.warn(e);
      setWebgl(false);
      return;
    }
    let touched = performance.now();
    let clean = false;
    setStudio({
      engine: made,
      redraw: () => {
        touched = performance.now();
        clean = false;
      },
      ready: async () => {
        await Promise.all(pending.current);
      },
    });
    setEngine(made);
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    gl.addEventListener('webglcontextlost', lost);
    gl.addEventListener('webglcontextrestored', back);

    const watch = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const most = made.soft ? 640 : 1800;
      const k = Math.min(Math.min(2, devicePixelRatio || 1), most / Math.max(r.width, r.height));
      el.width = Math.round(r.width * k);
      el.height = Math.round(r.height * k);
      getStudio()?.redraw();
    });
    watch.observe(el);

    let raf = 0;
    let ticks = 0;
    let begun = false;
    let shown = true;
    let rest = 0;
    setWaiting(true);
    let fine = 0;
    let clock = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const real = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (lease.busy || el.width < 2 || now < rest) return;
      /* 讓頁面先出現，再開始準備 */
      if (ticks < 4 && ++ticks < 4) return;
      if (!begun) {
        if (!made.ready()) return;
        begun = true;
        getStudio()?.redraw();
      }
      const { play: on } = viewNow();
      const doc = tool.now();
      if (on) {
        clock = (clock + real / Math.max(2, doc.seconds)) % 1;
        /* 上一格畫完才換下一格，慢的電腦才看得到東西在動 */
        if (shown) {
          made.setScene(buildScene(doc, { clock, moving: true }));
          shown = false;
        }
        touched = now;
      }
      const moving = on || now - touched < 260;
      if (!moving && clean) return;
      /* 正在動：縮小到一格畫得完；停下來再畫清楚 */
      const limit = made.soft ? 85 : 18;
      const want = moving
        ? Math.min(
            1,
            Math.max(0.22, Math.sqrt(limit / Math.max(1, made.cost(el.width, el.height)))),
          )
        : 1;
      if (!fine || want >= 1 !== fine >= 1 || Math.abs(want - fine) > 0.18) {
        fine = want;
        made.resize(el.width * fine, el.height * fine);
      }
      const done = made.work(camOf(doc), made.soft ? 90 : 20);
      /* 沒有顯示卡時畫一段、停一下，按鈕才按得動 */
      if (made.soft) rest = performance.now() + 50;
      if (done) {
        setWaiting(false);
        shown = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(gl, 0, 0, el.width, el.height);
        el.dataset.samples = String(made.samples);
        if (!moving && made.samples >= (made.soft ? ENOUGH_SOFT : ENOUGH)) clean = true;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      gl.removeEventListener('webglcontextlost', lost);
      gl.removeEventListener('webglcontextrestored', back);
      setStudio(null);
      setEngine(null);
      made.dispose();
    };
  }, [round]);

  /* 背景 */
  const { studio, sun } = d;
  const photo = studio.kind === 'image' ? studio.image : null;
  useEffect(() => {
    if (!engine) return;
    const key = JSON.stringify([
      studio.kind,
      studio.kind === 'plain' ? studio.color : '',
      photo?.id,
    ]);
    if (!photo) {
      whenFree(() => {
        engine.setBackdrop(paintStudio(studio.kind, studio.color), key);
        getStudio()?.redraw();
      });
      return;
    }
    let live = true;
    const job = assets
      .bitmap(photo.id)
      .then((bmp) => {
        if (!live || !bmp) return;
        whenFree(() => {
          engine.setBackdrop(bmp, key);
          getStudio()?.redraw();
        });
      })
      .catch(() => undefined);
    pending.current = [...pending.current.slice(-12), job];
    return () => {
      live = false;
    };
  }, [engine, studio.kind, studio.color, photo]);
  useEffect(() => {
    whenFree(() => {
      engine?.setGobo(paintShade(sun.shade), sun.shade);
      getStudio()?.redraw();
    });
  }, [engine, sun.shade]);

  /* 標籤：字型載好要重畫 */
  const words = d.props.map((p) => (p.label.style === 'none' ? '' : labelWords(p.label))).join('');
  const fonts = usePictureFonts(
    d.props
      .filter((p) => p.label.style !== 'none')
      .map((p) => [p.label.font.family, p.label.font.weight] as const),
    words,
  );
  const labels = JSON.stringify(d.props.map((p) => p.label));
  const drawn = useRef<string[]>([]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: labels 就是全部的標籤
  useEffect(() => {
    if (!engine) return;
    let live = true;
    const list = tool.now().props;
    if (drawn.current[MAX_PROPS] !== String(round)) drawn.current = [];
    drawn.current[MAX_PROPS] = String(round);
    for (let i = 0; i < MAX_PROPS; i++) {
      const label = list[i]?.label;
      const key = label && label.style !== 'none' ? `${JSON.stringify(label)}|${fonts}` : '';
      if (drawn.current[i] === key || (!key && !drawn.current[i])) continue;
      drawn.current[i] = key;
      if (label?.style === 'image' && label.image) {
        const job = assets
          .bitmap(label.image.id)
          .then((bmp) => {
            if (!live || !bmp) return;
            whenFree(() => {
              engine.setDecal(i, paintLabel(label, bmp));
              getStudio()?.redraw();
            });
          })
          .catch(() => undefined);
        pending.current = [...pending.current.slice(-12), job];
      } else whenFree(() => engine.setDecal(i, label ? paintLabel(label, null) : null));
    }
    getStudio()?.redraw();
    return () => {
      live = false;
    };
  }, [engine, labels, fonts]);

  /* 場景：鏡頭以外的都在這裡 */
  const { props, table, wall, look } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 這幾項變了才要重做
  useEffect(() => {
    if (!engine) return;
    whenFree(() => {
      engine.setScene(buildScene(tool.now()));
      getStudio()?.redraw();
    });
  }, [engine, props, table, wall, studio, sun, look, play]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只有鏡頭變了
  useEffect(() => {
    whenFree(() => {
      engine?.restart();
      getStudio()?.redraw();
    });
  }, [engine, d.cam, aspect]);

  /* 拖曳 */
  useEffect(() => {
    const el = canvas.current;
    if (!el || !engine) return;
    const held = new Map<number, { x: number; y: number }>();
    let grab: { id: string; dx: number; dz: number } | null = null;
    let pinch = 0;
    let mid = { x: 0, y: 0 };
    const at = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, h: r.height };
    };
    const pan = (dx: number, dy: number, h: number) =>
      editCam((c) => {
        const k = (2 * c.dist * Math.tan((c.fov * Math.PI) / 360)) / h;
        const a = (c.yaw * Math.PI) / 180;
        c.x -= Math.cos(a) * dx * k;
        c.z += Math.sin(a) * dx * k;
        c.y += dy * k;
      });
    const down = (e: PointerEvent) => {
      if (e.button === 1) return;
      el.setPointerCapture(e.pointerId);
      el.focus({ preventScroll: true });
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (held.size === 1 && e.button === 0) {
        const p = at(e);
        const hit = engine.touch(p.x, p.y, camOf(tool.now()));
        const prop = tool.now().props[hit.prop];
        if (prop) {
          patchView({ prop: prop.id });
          if (hit.floor)
            grab = { id: prop.id, dx: prop.x - hit.floor[0], dz: prop.z - hit.floor[2] };
        }
      } else if (held.size === 2) {
        grab = null;
        const [a, b] = [...held.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
        mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      }
    };
    const move = (e: PointerEvent) => {
      const was = held.get(e.pointerId);
      if (!was) return;
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const h = el.getBoundingClientRect().height;
      if (held.size === 2) {
        const [a, b] = [...held.values()];
        const wide = Math.hypot(a.x - b.x, a.y - b.y);
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (pinch > 0 && wide > 0)
          editCam((c) => {
            c.dist *= pinch / wide;
          });
        pan(m.x - mid.x, m.y - mid.y, h);
        pinch = wide;
        mid = m;
        return;
      }
      const dx = e.clientX - was.x;
      const dy = e.clientY - was.y;
      if (grab) {
        const p = at(e);
        const { floor } = engine.touch(p.x, p.y, camOf(tool.now()));
        const g = grab;
        if (!floor) return;
        carry(g.id, floor[0] + g.dx, floor[2] + g.dz);
      } else if (e.buttons & 2 || e.shiftKey) pan(dx, dy, h);
      else
        editCam((c) => {
          c.yaw -= (dx / h) * 130;
          c.pitch += (dy / h) * 90;
        });
    };
    const up = (e: PointerEvent) => {
      if (!held.delete(e.pointerId)) return;
      if (!held.size) {
        grab = null;
        tool.gesture.commit();
      }
    };
    let wheeling = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      editCam((c) => {
        c.dist *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022);
      });
      window.clearTimeout(wheeling);
      wheeling = window.setTimeout(tool.gesture.commit, 300);
    };
    const menu = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('contextmenu', menu);
    return () => {
      window.clearTimeout(wheeling);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('contextmenu', menu);
    };
  }, [engine]);

  const keys = useCallback((e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const turn: Record<string, CamEdit> = {
      ArrowLeft: (c) => {
        c.yaw += 6;
      },
      ArrowRight: (c) => {
        c.yaw -= 6;
      },
      ArrowUp: (c) => {
        c.pitch += 4;
      },
      ArrowDown: (c) => {
        c.pitch -= 4;
      },
      '+': (c) => {
        c.dist /= 1.12;
      },
      '=': (c) => {
        c.dist /= 1.12;
      },
      '-': (c) => {
        c.dist *= 1.12;
      },
    };
    const run = turn[e.key];
    if (!run) return;
    e.preventDefault();
    editCam(run);
    tool.gesture.commit();
  }, []);

  const name = useMemo(() => props.find((p) => p.id === picked)?.name, [props, picked]);
  const sample = waiting && SAMPLES.find((v) => v.name === d.title);
  const cover = sample ? thumbUrl('sample', sample.id) : undefined;
  /* 第一張畫好之前，先放範本的縮圖 */
  useEffect(() => {
    const el = canvas.current;
    if (el) el.style.background = cover ? `center / cover url("${cover}")` : '';
  }, [cover]);
  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspect}
      background="#141414"
      maxViewportHeight="min(76dvh, 820px)"
      canvasLabel={S.canvas}
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'glass-canvas',
        onKeyDown: keys,
      }}
      toolbar={
        <>
          <Button
            size="sm"
            icon={play ? <Pause /> : <Play />}
            pressed={play}
            onClick={() => patchView({ play: !play })}
          >
            {play ? '停住' : '讓飲料流動'}
          </Button>
          <span className="min-w-0 flex-1 truncate text-sm text-muted">
            {name ? `選取：${name}` : ''}
          </span>
          <Button
            size="sm"
            icon={<Maximize />}
            onClick={() =>
              tool.edit((v) => {
                v.cam = frameAll(v);
              })
            }
          >
            全部放進畫面
          </Button>
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1.15)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1 / 1.15)} />
        </>
      }
      footer={<p className="m-0 text-xs text-muted">{waiting ? S.waiting : S.hint}</p>}
    />
  );
}
