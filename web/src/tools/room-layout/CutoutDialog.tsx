/**
 * 挖洞的對話框（規格 F55～F58）：矩形、橢圓、筆刷擦除；一鍵挖出和前景窗 0 px 對齊的洞（翻轉也算）；復原最多 30 步、
 * 回到原圖；套用時存成 PNG（動態 PNG 會變成靜態，打開前先確認）。
 */
import { Circle, Eraser, Square } from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { create } from 'zustand';
import { canvasToBlob } from '@/core/image';
import { pageImageSaves } from '@/core/storage';
import { Button, Dialog, Field, Notice, Segmented, Slider, Toggle, useToast } from '@/ui';
import { cutoutUndoLimit, holeOnImage, holeTouchesImage } from './cutout';
import { box, type Ctx, type Ink, oval, punch } from './draw/pen';
import { addEditedPng, assets } from './images';
import type { ImageItem } from './model';
import { docNow, edit } from './store';
import { S } from './strings';

type Tool = 'rect' | 'ellipse' | 'brush';

/** 圖層要常常讀像素（復原用的快照） */
const READ_OFTEN: CanvasRenderingContext2DSettings = { willReadFrequently: true };

export const useCutout = create<{ itemId: string | null }>(() => ({ itemId: null }));
export const openCutout = (itemId: string): void => useCutout.setState({ itemId });
const closeCutout = () => useCutout.setState({ itemId: null });

function Editor({ item, onDone }: { item: ImageItem; onDone: () => void }) {
  const toast = useToast();
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const undo = useRef<ImageData[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [limit, setLimit] = useState(30);
  const [tool, setTool] = useState<Tool>('rect');
  const [brush, setBrush] = useState(28);
  const [guide, setGuide] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const drag = useRef<{ x0: number; y0: number; x: number; y: number } | null>(null);
  const room = docNow().room;

  const hole = useCallback(() => {
    const c = canvas.current;
    if (!c) return null;
    return holeOnImage(item, room, c.width, c.height);
  }, [item, room]);

  /** 上層的提示：前景窗的位置（虛線與說明）、拖曳中的形狀 */
  const paintGuide = useCallback(
    (shape?: { x: number; y: number; w: number; h: number }) => {
      const o = overlay.current;
      const ctx = canvas.current ? o?.getContext('2d') : null;
      if (!o || !ctx) return;
      ctx.clearRect(0, 0, o.width, o.height);
      const lw = Math.max(2, Math.round(o.width / 500));
      const win = guide ? hole() : null;
      if (win) {
        box(ctx, win.x, win.y, win.width, win.height, {
          line: '#38bdf8',
          width: lw,
          dash: [lw * 5, lw * 3],
        });
        const labelSize = Math.max(13, Math.round(o.width / 60));
        Object.assign(ctx, {
          font: `700 ${labelSize}px system-ui, sans-serif`,
          fillStyle: '#38bdf8eb',
          textBaseline: 'top',
        });
        const note = S.cutout.guideLabel(
          room.fieldWidth,
          room.fieldHeight,
          item.flipH || item.flipV,
        );
        ctx.fillText(note, Math.max(4, win.x + 8), Math.max(4, win.y + 8));
      }
      if (!shape) return;
      const look: Ink = { fill: '#f8717140', line: '#f87171', width: lw, dash: [lw * 3, lw * 2] };
      (tool === 'ellipse' ? oval : box)(ctx, shape.x, shape.y, shape.w, shape.h, look);
    },
    [guide, hole, item.flipH, item.flipV, room.fieldWidth, room.fieldHeight, tool],
  );

  /* 打開時畫上目前的圖（挖過的就接著挖） */
  useEffect(() => {
    let alive = true;
    void (async () => {
      const bmp = await assets.bitmap((item.edited ?? item.image).id);
      const c = canvas.current;
      const o = overlay.current;
      if (!alive || !bmp || !c || !o) return;
      c.width = bmp.width;
      c.height = bmp.height;
      o.width = bmp.width;
      o.height = bmp.height;
      c.getContext('2d', READ_OFTEN)?.drawImage(bmp, 0, 0);
      setLimit(cutoutUndoLimit(bmp.width, bmp.height));
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [item]);

  useEffect(() => {
    if (ready) paintGuide();
  }, [ready, paintGuide]);

  const ctx2d = () => canvas.current?.getContext('2d', READ_OFTEN) ?? null;

  const push = () => {
    const c = canvas.current;
    const ctx = ctx2d();
    if (!c || !ctx) return;
    try {
      undo.current.push(ctx.getImageData(0, 0, c.width, c.height));
      while (undo.current.length > limit) undo.current.shift();
    } catch {
      undo.current = [];
    }
    setUndoCount(undo.current.length);
  };
  const pop = () => {
    const ctx = ctx2d();
    const snap = undo.current.pop();
    if (ctx && snap) ctx.putImageData(snap, 0, 0);
    setUndoCount(undo.current.length);
  };

  /** 在圖上挖掉 trace 描的範圍（有 width 時是沿著線擦） */
  const erase = (trace: (c: Ctx) => void, width?: number) => {
    const ctx = ctx2d();
    if (ctx) punch(ctx, trace, width);
  };

  const at = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const c = overlay.current as HTMLCanvasElement;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * c.width) / r.width,
      y: ((e.clientY - r.top) * c.height) / r.height,
    };
  };
  /* 筆刷的大小是畫面上的 px：換算成圖的 px */
  const brushPx = () => {
    const c = overlay.current;
    if (!c) return brush;
    const r = c.getBoundingClientRect();
    return r.width ? (brush * c.width) / r.width : brush;
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || !ready) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    drag.current = { x0: p.x, y0: p.y, x: p.x, y: p.y };
    push();
    if (tool === 'brush') {
      const r = brushPx();
      erase((c) => c.arc(p.x, p.y, r, 0, Math.PI * 2));
    }
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = at(e);
    if (tool === 'brush') {
      const from = { x: d.x, y: d.y };
      erase((c) => {
        c.moveTo(from.x, from.y);
        c.lineTo(p.x, p.y);
      }, brushPx() * 2);
      d.x = p.x;
      d.y = p.y;
    } else {
      d.x = p.x;
      d.y = p.y;
      paintGuide({
        x: Math.min(d.x0, p.x),
        y: Math.min(d.y0, p.y),
        w: Math.abs(p.x - d.x0),
        h: Math.abs(p.y - d.y0),
      });
    }
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || tool === 'brush') return;
    const x = Math.round(Math.min(d.x0, d.x));
    const y = Math.round(Math.min(d.y0, d.y));
    const w = Math.round(Math.abs(d.x - d.x0));
    const h = Math.round(Math.abs(d.y - d.y0));
    if (w >= 2 && h >= 2) {
      erase(
        tool === 'rect'
          ? (c) => c.rect(x, y, w, h)
          : (c) => c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2),
      );
    } else {
      undo.current.pop();
      setUndoCount(undo.current.length);
    }
    paintGuide();
  };

  const autoHole = () => {
    const c = canvas.current;
    const h = hole();
    if (!c || !h) return;
    if (!holeTouchesImage(h, c.width, c.height)) {
      toast({ title: S.cutout.autoOutside, tone: 'warning' });
      return;
    }
    push();
    erase((c) => c.rect(h.x, h.y, h.width, h.height));
    paintGuide();
  };

  const restoreSource = async () => {
    const bmp = await assets.bitmap(item.image.id);
    const c = canvas.current;
    const ctx = ctx2d();
    if (!bmp || !c || !ctx) return;
    push();
    c.width = bmp.width;
    c.height = bmp.height;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0);
    paintGuide();
  };

  const apply = async () => {
    const c = canvas.current;
    if (!c) return;
    setSaving(true);
    try {
      const blob = await canvasToBlob(c, 'image/png');
      const work = (async () => {
        const r = await addEditedPng(blob, item.image.name, c.width, c.height);
        edit((d) => {
          const it = d.items.find((x) => x.id === item.id);
          if (it?.kind === 'image') it.edited = r.ref;
        });
        return r;
      })();
      const r = await pageImageSaves().track(work);
      toast({
        title: S.cutout.applied,
        description: r.persisted ? undefined : S.project.notSaved,
        tone: r.persisted ? 'success' : 'warning',
      });
      onDone();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {item.image.apng && !item.edited ? <Notice tone="warning">{S.cutout.apngWarn}</Notice> : null}
      <div className="flex flex-wrap items-end gap-3">
        <Field label={S.cutout.toolAria}>
          <Segmented<Tool>
            size="sm"
            value={tool}
            onValueChange={setTool}
            options={[
              { value: 'rect', label: S.cutout.tools.rect, icon: <Square /> },
              { value: 'ellipse', label: S.cutout.tools.ellipse, icon: <Circle /> },
              { value: 'brush', label: S.cutout.tools.brush, icon: <Eraser /> },
            ]}
          />
        </Field>
        {tool === 'brush' ? (
          <Field label={S.cutout.brush} className="min-w-40 flex-1">
            <Slider value={brush} onChange={setBrush} min={4} max={120} unit="px" />
          </Field>
        ) : null}
        <Field label={S.cutout.guide} layout="inline">
          <Toggle checked={guide} onCheckedChange={setGuide} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="primary"
          onClick={autoHole}
          disabled={!ready}
          data-testid="cutout-auto"
        >
          {S.cutout.auto(room.fieldWidth, room.fieldHeight)}
        </Button>
        <Button size="sm" variant="secondary" onClick={pop} disabled={!undoCount}>
          {S.cutout.undo(undoCount, limit)}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => void restoreSource()} disabled={!ready}>
          {S.cutout.reset}
        </Button>
      </div>
      <p className="text-xs text-muted">
        {S.cutout.autoHint}　{S.cutout.hint}
      </p>
      <div className="checker relative mx-auto w-full max-w-full overflow-hidden rounded-md border border-border">
        <canvas ref={canvas} className="block h-auto w-full" />
        <canvas
          ref={overlay}
          className="absolute inset-0 block h-full w-full touch-none"
          style={{ cursor: tool === 'brush' ? 'cell' : 'crosshair' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-testid="cutout-canvas"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          {S.cutout.cancel}
        </Button>
        <Button variant="primary" onClick={() => void apply()} loading={saving} disabled={!ready}>
          {S.cutout.apply}
        </Button>
      </div>
    </div>
  );
}

export function CutoutDialog() {
  const itemId = useCutout((s) => s.itemId);
  const item = itemId ? docNow().items.find((x) => x.id === itemId) : undefined;
  const shown = !!item && item.kind === 'image';
  return (
    <Dialog
      open={shown}
      onOpenChange={(o) => {
        if (!o) closeCutout();
      }}
      title={S.cutout.title}
      description={
        shown ? S.cutout.desc(item.name, item.image.width, item.image.height) : undefined
      }
      size="xl"
      dismissOnOutside={false}
    >
      {shown ? <Editor key={item.id} item={item} onDone={closeCutout} /> : null}
    </Dialog>
  );
}
