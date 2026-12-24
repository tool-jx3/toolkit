/** 預覽：照時間軸播放；停下來時同一格多畫幾次疊起來，邊緣和光斑才乾淨。寶石可以直接拖。 */
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Notice, Transport } from '@/ui';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { usePlayback } from '@/ui/usePlayback';
import { Viewport3D } from '@/ui/Viewport3D';
import { type RollEngine, rollEngine } from './engine';
import { aspectOf, assets, type RollDoc, tool } from './model';
import { paintPaper } from './papers';
import { SAMPLES } from './samples';
import { gemAt, halfOf, loopStart, posesAt, RISE, shotAt, totalOf } from './scene';
import { getStudio, lease, patchView, setStudio, useView, viewNow } from './session';
import { S } from './strings';
import { paintInk } from './text';
import { thumbUrl } from './thumbs';

/** 停住之後疊到幾次為止 */
const ENOUGH = 32;
const ENOUGH_SOFT = 10;

/** 改停在哪裡（%） */
const carry = tool.gesture.live((id: string, x: number, y: number) =>
  tool.edit((d) => {
    const g = d.gems.find((v) => v.id === id);
    if (!g) return;
    g.x = Math.round(Math.max(-50, Math.min(50, x)) * 10) / 10;
    g.y = Math.round(Math.max(-50, Math.min(50, y)) * 10) / 10;
  }),
);

/** 把紙和字畫成 w × h，交給引擎 */
export async function dressEngine(
  engine: RollEngine,
  d: RollDoc,
  w: number,
  h: number,
  /** 要去背：字的周圍不留紙的顏色 */
  clear = false,
) {
  const { paper } = d;
  const photo =
    paper.kind === 'own' && paper.image
      ? await assets.bitmap(paper.image.id).catch(() => null)
      : null;
  engine.setPaper(paintPaper(w, h, { ...paper, strength: paper.strength / 100 }, photo ?? null));
  engine.setInk(paintInk(w, h, d.text, clear ? undefined : paper.color));
}

/** 拖曳中的那一顆外面畫一圈 */
function mark(ctx: CanvasRenderingContext2D, d: RollDoc, t: number, id: string) {
  const i = d.gems.findIndex((g) => g.id === id);
  const g = d.gems[i];
  const p = posesAt(d, t)[i]?.p;
  if (!g || !p) return;
  const [w, h] = halfOf(d);
  const tilt = (d.tilt * Math.PI) / 180;
  const k = ctx.canvas.width / (w * 2);
  const x = (p[0] + w) * k;
  const y = (h - (p[1] * Math.cos(tilt) + p[2] * Math.sin(tilt))) * k;
  ctx.save();
  ctx.lineWidth = Math.max(1.5, ctx.canvas.width / 460);
  for (const [color, dash] of [
    ['rgba(0,0,0,.45)', 0],
    ['rgba(255,255,255,.95)', 7],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.setLineDash(dash ? [dash * ctx.lineWidth * 0.8, dash * ctx.lineWidth * 0.6] : []);
    ctx.beginPath();
    ctx.arc(x, y, (g.size / 100) * 1.2 * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const picked = useView((s) => s.data.gem);
  const [webgl, setWebgl] = useState(true);
  const [engine, setEngine] = useState<RollEngine | null>(null);
  /* 顯示卡把畫布收走又還回來時，整個重做一次 */
  const [round, setRound] = useState(0);
  const [waiting, setWaiting] = useState(true);
  /* 紙和字畫多大 */
  const [sheet, setSheet] = useState<[number, number]>([0, 0]);
  const grab = useRef<string | null>(null);
  const aspect = aspectOf(d.aspect);
  const playback = usePlayback({ duration: totalOf(d) });
  const player = useRef(playback);
  player.current = playback;

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const gl = document.createElement('canvas');
    let made: RollEngine;
    try {
      made = rollEngine(gl);
    } catch (e) {
      console.warn(e);
      setWebgl(false);
      return;
    }
    /** 疊了幾次；0＝要重畫 */
    let count = 0;
    let touched = 0;
    setStudio({
      engine: made,
      redraw: () => {
        count = 0;
        touched = performance.now();
      },
      replay: () => player.current.onRestart(),
      time: () => player.current.clock.time,
      dress: (w, h, clear) => dressEngine(made, tool.now(), w, h, clear),
      sheet: () => [el.width, el.height],
    });
    setEngine(made);
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    gl.addEventListener('webglcontextlost', lost);
    gl.addEventListener('webglcontextrestored', back);

    const watch = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const most = made.soft ? 640 : 1600;
      const k = Math.min(Math.min(2, devicePixelRatio || 1), most / Math.max(r.width, r.height));
      el.width = Math.round(r.width * k);
      el.height = Math.round(r.height * k);
      setSheet([el.width, el.height]);
      getStudio()?.redraw();
    });
    watch.observe(el);

    let raf = 0;
    let ticks = 0;
    let last = 0;
    let scale = made.soft ? 0.6 : 1;
    let shown = -1;
    let rest = 0;
    let first = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const gap = last ? now - last : 16;
      last = now;
      if (lease.busy || el.width < 2 || now < rest) return;
      /* 讓頁面先出現，再開始準備 */
      if (ticks < 4) {
        ticks++;
        return;
      }
      const t = player.current.clock.time;
      const on = player.current.playing;
      if (t !== shown) {
        count = 0;
        touched = now;
      }
      const moving = on || now - touched < 180;
      /* 正在動：畫小一點，一格畫得完；停下來再畫清楚 */
      if (on && gap < 400) {
        if (gap > 40) scale = Math.max(made.soft ? 0.3 : 0.4, scale * 0.94);
        else if (gap < 21) scale = Math.min(1, scale * 1.01);
      }
      if (moving) {
        if (count && t === shown) return;
        /* 一次只跳一小階，才不會每一格都重新要記憶體 */
        const k = Math.round(scale * 10) / 10;
        made.draw(shotAt(tool.now(), t), Math.round(el.width * k), Math.round(el.height * k));
        count = 1;
      } else {
        const enough = made.soft ? ENOUGH_SOFT : ENOUGH;
        if (count >= enough + 1) return;
        const from = count <= 1 ? 0 : count - 1;
        made.draw(shotAt(tool.now(), t), el.width, el.height, { from, fine: true });
        count = from + 2;
        /* 沒有顯示卡時畫一次、停一下，按鈕才按得動 */
        if (made.soft) rest = performance.now() + 40;
      }
      shown = t;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(gl, 0, 0, el.width, el.height);
      if (grab.current) mark(ctx, tool.now(), t, grab.current);
      el.dataset.time = t.toFixed(2);
      el.dataset.passes = String(count);
      if (first) {
        first = false;
        setWaiting(false);
        /* 編譯花的時間不算 */
        last = 0;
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

  /* 紙與字：字型載好要重畫 */
  const { paper, text } = d;
  const words = text.on ? `${text.main}${text.sub}` : '';
  const fonts = usePictureFonts([[text.font.family, text.font.weight]], words);
  const [w, h] = sheet;
  // biome-ignore lint/correctness/useExhaustiveDependencies: paper、text、fonts 變了才要重畫
  useEffect(() => {
    if (!engine || w < 2) return;
    let live = true;
    /* 匯出中的話，匯出完會自己換回來 */
    const run = async () => {
      if (!live || lease.busy) return;
      await dressEngine(engine, tool.now(), w, h);
      getStudio()?.redraw();
    };
    void run();
    return () => {
      live = false;
    };
  }, [engine, w, h, paper, text, fonts]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 文件變了就重畫
  useEffect(() => {
    getStudio()?.redraw();
  }, [d]);

  /* 拖曳寶石 */
  useEffect(() => {
    const el = canvas.current;
    if (!el || !engine) return;
    let hold: { id: string; dx: number; dy: number; resume: boolean } | null = null;
    const at = (e: PointerEvent): [number, number] => {
      const r = el.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const doc = tool.now();
      const p = player.current;
      const [fx, fy] = at(e);
      const g = doc.gems[gemAt(doc, p.clock.time, fx, fy)];
      el.focus({ preventScroll: true });
      if (!g) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      patchView({ gem: g.id });
      hold = { id: g.id, dx: g.x - fx * 100, dy: g.y + fy * 100, resume: p.playing };
      grab.current = g.id;
      /* 還在滾的時候抓不準，先跳到停好的樣子 */
      p.pause();
      if (p.clock.time < loopStart(doc)) p.onTimeChange(loopStart(doc));
      getStudio()?.redraw();
    };
    const move = (e: PointerEvent) => {
      const [fx, fy] = at(e);
      if (hold) carry(hold.id, fx * 100 + hold.dx, hold.dy - fy * 100);
      else if (e.pointerType === 'mouse')
        el.style.cursor = gemAt(tool.now(), player.current.clock.time, fx, fy) < 0 ? '' : 'grab';
    };
    const up = () => {
      if (!hold) return;
      tool.gesture.commit();
      if (hold.resume) player.current.play();
      hold = null;
      grab.current = null;
      getStudio()?.redraw();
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
  }, [engine]);
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const way = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    }[e.key];
    const g = tool.now().gems.find((v) => v.id === viewNow().gem) ?? tool.now().gems[0];
    if (!way || !g || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const k = e.shiftKey ? 5 : 1;
    carry(g.id, g.x + (way[0] ?? 0) * k, g.y + (way[1] ?? 0) * k);
    tool.gesture.commit();
  };

  const segments = useMemo(
    () => [
      { id: 'enter', label: '滾進來', start: 0, end: d.enter },
      { id: 'rise', label: '浮起來', start: d.enter, end: d.enter + RISE },
      {
        id: 'loop',
        label: d.spin === 'still' ? '停住' : '慢慢轉（頭尾接得起來）',
        start: d.enter + RISE,
        end: d.enter + RISE + d.after,
      },
    ],
    [d.enter, d.after, d.spin],
  );
  const cover = useMemo(() => {
    const sample = SAMPLES.find((v) => v.data().title === d.title);
    return waiting && sample ? thumbUrl('sample', sample.id) : undefined;
  }, [waiting, d.title]);
  useEffect(() => {
    const el = canvas.current;
    if (el) el.style.background = cover ? `center / cover url("${cover}")` : '';
  }, [cover]);
  const name = d.gems.length > 1 ? d.gems.find((g) => g.id === picked)?.name : undefined;
  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspect}
        background="#141414"
        maxViewportHeight="min(70dvh, 760px)"
        canvasLabel={S.canvas}
        canvasProps={{ tabIndex: 0, 'data-testid': 'roll-canvas', onKeyDown: keys }}
        footer={
          <p className="m-0 text-xs text-muted">
            {name ? `選取：${name}。` : ''}
            {S.hint}
          </p>
        }
      />
      <Transport {...playback} segments={segments} />
    </div>
  );
}
