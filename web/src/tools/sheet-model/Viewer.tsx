/** 中間的 3D：拖曳轉、滾輪放大、點角度跳過去和設定圖疊在一起（規格 3.4） */
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef } from 'react';
import { Button, Chips, IconButton, Notice } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { Viewport3D } from '@/ui/Viewport3D';
import { engine, type Window2, windowOf } from './engine';
import { OVERLAYS, STYLES, tool } from './model';
import { paintMixed, shotOf } from './overlay';
import type { Plate } from './plates';
import { HOME, live, marksOf, patch, useLive } from './session';
import { gapOf, HIGH, LOW, nameOfYaw, wrap360 } from './space';
import { OVERLAY_LABEL, S, STYLE_LABEL } from './strings';
import type { Work } from './useWork';

const F = createDocFields(tool);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** 現在的角度剛好有設定圖時，是哪一張 */
export const plateAt = (list: readonly Plate[], yaw: number, pitch: number): Plate | null =>
  Math.abs(pitch) > 0.5 ? null : (list.find((p) => gapOf(p.view.yaw, yaw) < 1) ?? null);

export function Viewer({ work }: { work: Work }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((x) => x);
  const s = useLive();
  const { list, frame } = work.plates;
  const { subject, version, busy } = work;
  const half = Math.max(frame.half, 0.42);
  const aspect = (2 * half) / (HIGH - LOW);
  const plate = s.pose ? null : plateAt(list, s.yaw, s.pitch);
  const marks = marksOf(s);

  const draw = useCallback(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g || c.width < 4) return;
    const e = engine();
    g.clearRect(0, 0, c.width, c.height);
    if (!e || !subject || !version) return;
    const base = windowOf(half);
    const [mx, my] = [s.x, (base.y0 + base.y1) / 2 + s.y];
    const [w, h] = [(base.x1 - base.x0) / 2 / s.zoom, (base.y1 - base.y0) / 2 / s.zoom];
    const win: Window2 = { x0: mx - w, x1: mx + w, y0: my - h, y1: my + h };
    paintMixed(g, c.width, c.height, {
      model: e.shoot(
        shotOf(d, win, c.width, c.height, { yaw: s.yaw, pitch: s.pitch, pose: s.pose, marks }),
      ),
      plate,
      half: frame.half,
      win,
      overlay: d.overlay,
      mix: d.mix,
      line: d.line,
    });
  }, [subject, version, half, frame.half, s, d, plate, marks]);
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    const t = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(t);
  }, [draw]);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const resize = () => {
      const r = c.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1600 / Math.max(r.width, r.height),
      );
      const [w, h] = [Math.round(r.width * k), Math.round(r.height * k)];
      if (c.width === w && c.height === h) return;
      c.width = w;
      c.height = h;
      latest.current();
    };
    const watch = new ResizeObserver(resize);
    watch.observe(c);
    resize();
    /* React 的滾輪監聽是被動的，擋不住頁面捲動 */
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && document.activeElement !== c) return;
      e.preventDefault();
      patch({ zoom: clamp(live().zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 12) });
    };
    c.addEventListener('wheel', wheel, { passive: false });
    return () => {
      watch.disconnect();
      c.removeEventListener('wheel', wheel);
    };
  }, []);

  const hold = useRef(new Map<number, { x: number; y: number }>());
  const scale = () => (canvas.current?.getBoundingClientRect().height ?? 400) || 400;
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = hold.current.get(e.pointerId);
    if (!p) return;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    const now = live();
    const unit = (HIGH - LOW) / now.zoom / scale();
    const others = [...hold.current].filter(([id]) => id !== e.pointerId).map(([, v]) => v);
    if (others[0]) {
      /* 兩指：放大與移動 */
      const o = others[0];
      const far = (x: number, y: number) => Math.hypot(x - o.x, y - o.y) || 1;
      patch({
        zoom: clamp((now.zoom * far(e.clientX, e.clientY)) / far(p.x, p.y), 0.6, 12),
        x: now.x - (dx * unit) / 2,
        y: now.y + (dy * unit) / 2,
      });
    } else if (e.shiftKey || e.buttons & 6) patch({ x: now.x - dx * unit, y: now.y + dy * unit });
    else
      patch({
        yaw: wrap360(now.yaw - dx * 0.5),
        pitch:
          Math.abs(now.pitch + dy * 0.35) < 1.2 && Math.abs(dy) < 2
            ? 0
            : clamp(now.pitch + dy * 0.35, -89, 89),
      });
    hold.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const by = e.shiftKey ? 15 : 5;
    const n = live();
    const to = {
      ArrowLeft: { yaw: wrap360(n.yaw - by) },
      ArrowRight: { yaw: wrap360(n.yaw + by) },
      ArrowUp: { pitch: clamp(n.pitch + by, -89, 89) },
      ArrowDown: { pitch: clamp(n.pitch - by, -89, 89) },
      '+': { zoom: clamp(n.zoom * 1.15, 0.6, 12) },
      '=': { zoom: clamp(n.zoom * 1.15, 0.6, 12) },
      '-': { zoom: clamp(n.zoom / 1.15, 0.6, 12) },
      '0': HOME,
    }[e.key];
    if (!to) return;
    e.preventDefault();
    patch(to);
  };
  if (!engine()) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const score = plate && work.scores.get(plate.view.id);
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="sheet-viewer">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspect}
        maxViewportHeight="max(20rem, min(100dvh - 26rem, 640px))"
        busy={busy || null}
        busyDelay={250}
        canvasLabel="3D 模型：左右拖曳轉動，方向鍵也可以轉"
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'sheet-3d',
          'data-yaw': Math.round(s.yaw),
          'data-plate': plate?.view.id ?? '',
          onKeyDown: keys,
          onPointerDown: (e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            hold.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          },
          onPointerMove: move,
          onPointerUp: (e) => hold.current.delete(e.pointerId),
          onPointerCancel: (e) => hold.current.delete(e.pointerId),
          onContextMenu: (e) => e.preventDefault(),
        }}
        overlay={work.error ? <Notice tone="danger">{work.error}</Notice> : undefined}
        footer={
          <>
            <span className="min-w-0 flex-1 text-sm text-muted" data-testid="sheet-status">
              {nameOfYaw(s.yaw)}
              {score
                ? `：重疊 ${(score.overlap * 100).toFixed(1)}%，外框平均差 ${score.mean.toFixed(1)}% 身高`
                : plate || s.pose
                  ? ''
                  : '：這個角度沒有設定圖，點上面的角度就會疊起來'}
            </span>
            <IconButton
              label="縮小"
              icon={<ZoomOut />}
              onClick={() => patch({ zoom: clamp(s.zoom / 1.25, 0.6, 12) })}
            />
            <IconButton
              label="放大"
              icon={<ZoomIn />}
              onClick={() => patch({ zoom: clamp(s.zoom * 1.25, 0.6, 12) })}
            />
            <Button size="sm" icon={<RotateCcw />} onClick={() => patch(HOME)}>
              回到正面
            </Button>
          </>
        }
        toolbar={
          <Chips
            aria-label="看哪個角度"
            items={[...list]
              .sort((a, b) => a.view.yaw - b.view.yaw)
              .map((p) => ({ value: p.view.id, label: nameOfYaw(p.view.yaw) }))}
            value={plate?.view.id ?? null}
            onPick={(id) => {
              const p = list.find((v) => v.view.id === id);
              if (p) patch({ yaw: p.view.yaw, pitch: 0, picked: id, pose: '' });
            }}
          />
        }
      />
      <F.Seg
        label="和設定圖"
        {...F.on('overlay')}
        options={OVERLAYS.map((value) => ({ value, label: OVERLAY_LABEL[value] }))}
      />
      {(d.overlay === 'blend' || d.overlay === 'wipe') && (
        <F.Slide
          label={d.overlay === 'blend' ? '設定圖多明顯' : '切在哪裡'}
          unit="%"
          min={0}
          max={100}
          {...F.on('mix')}
        />
      )}
      <F.Seg
        label="模型的樣子"
        {...F.on('style')}
        options={STYLES.map((value) => ({ value, label: STYLE_LABEL[value] }))}
      />
    </div>
  );
}
