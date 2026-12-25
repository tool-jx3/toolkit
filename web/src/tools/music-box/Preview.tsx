/** 預覽：立體的音樂盒、播放列、下面的紙帶與鍵盤。 */
import { Maximize, Minus, Plus } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { IconButton, Notice, Segmented } from '@/ui';
import { Transport } from '@/ui/Transport';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { Viewport3D } from '@/ui/Viewport3D';
import { LID_FONT } from './exporting';
import { KeysPanel } from './Keys';
import { aspectOf, assets, type MusicBoxDoc, tool } from './model';
import { press } from './recorder';
import { StripEditor } from './StripEditor';
import { momentAt, paintMoment } from './scene';
import {
  BOX_HEIGHT,
  extrasNow,
  live,
  patchView,
  setExtras,
  usePlan,
  usePlaying,
  useView,
} from './session';
import { BoxStage, type Extras } from './stage';

const wrap = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
type Look = Pick<MusicBoxDoc, 'yaw' | 'pitch' | 'zoom'>;
const aim = tool.gesture.live((fn: (v: Look) => void) =>
  tool.edit((d) => {
    fn(d);
    d.yaw = Math.round(wrap(d.yaw));
    d.pitch = Math.round(Math.min(80, Math.max(5, d.pitch)));
    d.zoom = Math.round(Math.min(260, Math.max(50, d.zoom)));
  }),
);
const step = (fn: (v: Look) => void) => {
  aim(fn);
  tool.gesture.commit();
};
const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function useBitmap(id: string | undefined): ImageBitmap | null {
  const [img, setImg] = useState<{ id: string; bmp: ImageBitmap } | null>(null);
  useEffect(() => {
    if (!id) return;
    let on = true;
    void assets
      .bitmap(id)
      .then((bmp) => {
        if (on && bmp) setImg({ id, bmp });
      })
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, [id]);
  return img && img.id === id ? img.bmp : null;
}

function BoxView() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const [ok, setOk] = useState(true);
  const [round, setRound] = useState(0);
  const kick = useRef<() => void>(() => undefined);
  const lidImage = useBitmap(d.lid === 'own' ? d.lidImage?.id : undefined);
  const figureImage = useBitmap(d.figure === 'own' ? d.figureImage?.id : undefined);
  const fonts = usePictureFonts([[LID_FONT, 400]], d.lidText);
  const extras: Extras = useMemo(
    () => ({ lidImage, figureImage, font: LID_FONT, fonts }),
    [lidImage, figureImage, fonts],
  );
  setExtras(extras);

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    let stage: BoxStage;
    try {
      stage = new BoxStage();
    } catch (e) {
      console.warn(e);
      setOk(false);
      return;
    }
    let raf = 0;
    let dirty = true;
    let cost = 0;
    let fine = 1;
    let rest = 0;
    let [cw, ch] = [0, 0];
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    stage.canvas.addEventListener('webglcontextlost', lost);
    stage.canvas.addEventListener('webglcontextrestored', back);
    const tick = (now: number) => {
      raf = 0;
      if (now < rest) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const doc = tool.now();
      const taps = live.taps().filter((t) => now - t.at < 5200);
      const moving = live.playing || taps.length > 0;
      if (!dirty && !moving) return;
      if (cw < 2) return;
      /* 動的時候畫不完就縮小；停下來再畫清楚 */
      const want = moving || !dirty ? fine : 1;
      const w = Math.max(2, Math.round(cw * want));
      const h = Math.max(2, Math.round(ch * want));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      dirty = false;
      const from = performance.now();
      stage.update(doc, extrasNow());
      const t = live.time();
      const m = momentAt(
        doc,
        live.plan(),
        t,
        taps.map((x) => ({ age: (now - x.at) / 1000, p: x.p })),
      );
      /* 停在開頭時蓋子是打開的，才看得到裡面 */
      if (!live.playing && t <= 0.01) m.pose = { ...m.pose, lid: 1 };
      paintMoment(g, stage, doc, w, h, m, {
        t: live.playing || !taps.length ? t : now / 1000,
        span: doc.end === 'loop' && live.playing ? live.plan().total : 0,
      });
      const ms = performance.now() - from;
      cost = cost ? cost * 0.7 + ms * 0.3 : ms;
      if (moving) {
        if (cost > 45 && fine > 0.4) [fine, cost] = [Math.max(0.4, fine * 0.8), 0];
        /* 很慢的機器：畫一格休息一下，按鈕才按得動 */
        if (ms > 60) rest = performance.now() + ms * 0.6;
        raf = requestAnimationFrame(tick);
      } else if (want < 1) {
        dirty = true;
        raf = requestAnimationFrame(tick);
      }
      el.dataset.ready = 'true';
    };
    const go = () => {
      dirty = true;
      raf ||= requestAnimationFrame(tick);
    };
    kick.current = go;
    const watch = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(Math.min(2, devicePixelRatio || 1), 1600 / Math.max(r.width, r.height));
      [cw, ch] = [r.width * k, r.height * k];
      go();
    });
    watch.observe(el);
    const off = live.subscribe(go);
    const offClock = live.clock.subscribe(() => {
      if (!live.playing) go();
    });

    /* 拖曳轉鏡頭；沒有拖動就是彈那根齒 */
    const held = new Map<number, { x: number; y: number }>();
    let far = 0;
    let pinch = 0;
    const down = (e: PointerEvent) => {
      if (e.button) return;
      el.setPointerCapture(e.pointerId);
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (held.size === 1) far = 0;
      else {
        const [a, b] = [...held.values()] as [{ x: number; y: number }, { x: number; y: number }];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const start = { yaw: 0, pitch: 0 };
    const move = (e: PointerEvent) => {
      const was = held.get(e.pointerId);
      if (!was) return;
      const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const old = far;
      far += Math.abs(dx) + Math.abs(dy);
      if (held.size === 2) {
        const [a, b] = [...held.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && now > 0)
          aim((v) => {
            v.zoom *= now / pinch;
          });
        pinch = now;
        return;
      }
      if (far < 5) return;
      if (old < 5) Object.assign(start, { yaw: tool.now().yaw, pitch: tool.now().pitch });
      const r = el.getBoundingClientRect();
      start.yaw -= (dx / r.width) * 200;
      start.pitch += (dy / r.height) * 110;
      start.pitch = Math.min(80, Math.max(5, start.pitch));
      aim((v) => {
        v.yaw = start.yaw;
        v.pitch = start.pitch;
      });
    };
    const up = (e: PointerEvent) => {
      if (!held.delete(e.pointerId)) return;
      if (held.size) return;
      tool.gesture.commit();
      if (far >= 5 || e.type !== 'pointerup') return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      let best = -1;
      let gap = 0.03;
      for (const [p, [a, b]] of stage.tips(el.width, el.height)) {
        const q = Math.hypot(
          a - x,
          Math.max(0, Math.abs(b + 0.02 - y) - 0.03) * (r.height / r.width),
        );
        if (q < gap) [best, gap] = [p, q];
      }
      if (best > 0 && !tool.now().sound.broken.includes(best)) press(best);
    };
    let wheeling = 0;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && document.activeElement !== el) return;
      e.preventDefault();
      aim((v) => {
        v.zoom *= Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.003);
      });
      clearTimeout(wheeling);
      wheeling = window.setTimeout(tool.gesture.commit, 300);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      off();
      offClock();
      clearTimeout(wheeling);
      stage.canvas.removeEventListener('webglcontextlost', lost);
      stage.canvas.removeEventListener('webglcontextrestored', back);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      kick.current = () => undefined;
      stage.dispose();
    };
  }, [round]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 內容變了就重畫
  useEffect(() => kick.current(), [d, extras]);

  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const turn: Record<string, (v: Look) => void> = {
      ArrowLeft: (v) => {
        v.yaw += 6;
      },
      ArrowRight: (v) => {
        v.yaw -= 6;
      },
      ArrowUp: (v) => {
        v.pitch += 4;
      },
      ArrowDown: (v) => {
        v.pitch -= 4;
      },
      '+': (v) => {
        v.zoom *= 1.1;
      },
      '=': (v) => {
        v.zoom *= 1.1;
      },
      '-': (v) => {
        v.zoom /= 1.1;
      },
    };
    const fn = turn[e.key];
    if (!fn) return;
    e.preventDefault();
    step(fn);
  };
  if (!ok)
    return <Notice tone="danger">這個瀏覽器不能畫立體的畫面（WebGL），請換一個瀏覽器。</Notice>;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspectOf(d.aspect)}
      canvasLabel="立體的音樂盒：拖曳轉動，按一下音梳的齒會響"
      canvasProps={{ tabIndex: 0, onKeyDown: keys, 'data-testid': 'box' }}
      maxViewportHeight={BOX_HEIGHT}
      toolbar={
        <div className="flex items-center gap-1">
          <IconButton
            size="sm"
            icon={<Minus />}
            label="拉遠"
            onClick={() =>
              step((v) => {
                v.zoom /= 1.15;
              })
            }
          />
          <IconButton
            size="sm"
            icon={<Plus />}
            label="拉近"
            onClick={() =>
              step((v) => {
                v.zoom *= 1.15;
              })
            }
          />
          <IconButton
            size="sm"
            icon={<Maximize />}
            label="鏡頭回到原位"
            onClick={() => step((v) => Object.assign(v, { yaw: 24, pitch: 27, zoom: 100 }))}
          />
        </div>
      }
    />
  );
}

export function Preview() {
  const playing = usePlaying();
  const plan = usePlan();
  const lower = useView((s) => s.data.lower);
  const loop = tool.use((d) => d.end === 'loop');
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <BoxView />
      <Transport
        clock={live.clock}
        duration={plan.total}
        playing={playing}
        formatTime={fmt}
        onTimeChange={(t) => live.seek(t)}
        onPlayingChange={(v) => (v ? void live.play() : live.pause())}
        onRestart={() => void live.play(0)}
        loop={loop}
      />
      <Segmented
        aria-label="下面放什麼"
        value={lower}
        onValueChange={(v) => patchView({ lower: v })}
        options={[
          { value: 'strip', label: '打洞紙帶' },
          { value: 'keys', label: '彈彈看' },
        ]}
      />
      {lower === 'strip' ? <StripEditor /> : <KeysPanel />}
    </div>
  );
}
