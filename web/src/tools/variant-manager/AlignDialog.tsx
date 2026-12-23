/** 裁成同一個位置：以一張為準，在其他差分裡找出一樣的位置，看過、微調之後一起裁好。計算在 align.ts */
import { Crop, ScanSearch, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { canvasToBlob, loadImage, makeCanvas, type Rect } from '@/core/image';
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
  Toggle,
} from '@/ui';
import { CropDialog } from '@/ui/CropDialog';
import { locate, type Placed, type Plane, planeOf, type Verdict, verdictOf } from './align';
import { stripExtension } from './logic';
import { S } from './strings';

const L = S.align;
export interface AlignItem {
  id: string;
  file: File;
  url: string;
  variant: string;
}
interface Found extends Placed {
  id: string;
  bitmap: ImageBitmap;
  base: boolean;
  skip: boolean;
}
type Canvas = HTMLCanvasElement | OffscreenCanvas;
const TONE: Record<Verdict, string> = {
  good: 'text-success',
  ok: 'text-warning',
  check: 'text-danger font-semibold',
};
const nameOf = (it: AlignItem) => it.variant.trim() || it.file.name;
const drawn = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): Canvas => {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;
  if (g) paint(g);
  return c;
};
function planeFrom(source: ImageBitmap, r: Rect): Plane {
  const c = drawn(r.width, r.height, (g) => g.drawImage(source, -r.x, -r.y));
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  return planeOf(g.getImageData(0, 0, r.width, r.height).data, r.width, r.height);
}
const paintCut = (g: CanvasRenderingContext2D, f: Found) => {
  g.imageSmoothingQuality = 'high';
  g.drawImage(
    f.bitmap,
    -f.x / f.scale,
    -f.y / f.scale,
    f.bitmap.width / f.scale,
    f.bitmap.height / f.scale,
  );
};
/** 縮小的畫布（清單與疊圖共用） */
function CutView({
  cut,
  under,
  mix = 1,
  size,
  max,
  label,
}: {
  cut: Found;
  under?: Found;
  mix?: number;
  size: Rect;
  max: number;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const k = Math.min(1, max / Math.max(size.width, size.height));
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    paintCut(g, cut);
    if (under) {
      g.globalAlpha = 1 - mix;
      paintCut(g, under);
      g.globalAlpha = 1;
    }
  }, [cut, under, mix, k]);
  return (
    <canvas
      ref={ref}
      width={Math.max(1, Math.round(size.width * k))}
      height={Math.max(1, Math.round(size.height * k))}
      className="block h-auto max-h-full w-auto max-w-full"
      aria-label={label}
      role="img"
    />
  );
}

function Editor({
  items,
  onApply,
}: {
  items: readonly AlignItem[];
  onApply: (files: Map<string, File>) => void;
}) {
  const [baseId, setBaseId] = useState(items[0]!.id);
  const [mode, setMode] = useState<'done' | 'draw'>('draw');
  const [drawing, setDrawing] = useState<ImageBitmap | null>(null);
  const [range, setRange] = useState<Rect | null>(null);
  const [anyScale, setAnyScale] = useState(false);
  const [format, setFormat] = useState<'png' | 'webp'>('png');
  const [found, setFound] = useState<Found[]>([]);
  const [size, setSize] = useState<Rect | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [mix, setMix] = useState(50);
  const [step, setStep] = useState(0);
  const [note, setNote] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const clear = () => {
    setFound([]);
    setSize(null);
    setNote('');
  };
  const base = items.find((it) => it.id === baseId) ?? items[0]!;
  const find = async () => {
    clear();
    setStep(1);
    try {
      const first = await loadImage(base.file);
      const r =
        mode === 'draw' && range ? range : { x: 0, y: 0, width: first.width, height: first.height };
      const template = planeFrom(first, r);
      setSize({ x: 0, y: 0, width: r.width, height: r.height });
      const list: Found[] = [
        {
          id: base.id,
          bitmap: first,
          base: true,
          skip: mode === 'done',
          x: r.x,
          y: r.y,
          scale: 1,
          score: 1,
        },
      ];
      setFound([...list]);
      const missed: string[] = [];
      const rest = items.filter((it) => it.id !== base.id);
      for (const [i, it] of rest.entries()) {
        setStep(i + 1);
        /* 讓畫面有機會更新 */
        await new Promise((go) => setTimeout(go, 16));
        if (!alive.current) return;
        try {
          const bitmap = await loadImage(it.file);
          const whole = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
          const p = locate(template, planeFrom(bitmap, whole), { anyScale });
          list.push({ ...p, id: it.id, bitmap, base: false, skip: false });
          setFound([...list]);
        } catch {
          missed.push(L.failed(it.file.name));
        }
      }
      setNote(missed.join(''));
      const worst = list.filter((f) => !f.base).sort((a, b) => a.score - b.score)[0];
      setAt(worst?.id ?? null);
    } catch {
      setNote(L.failed(base.file.name));
    } finally {
      if (alive.current) setStep(0);
    }
  };
  const patch = (id: string, p: Partial<Found>) =>
    setFound((list) => list.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const now = found.find((f) => f.id === at && !f.base);
  const first = found.find((f) => f.base);
  const todo = found.filter((f) => !f.skip);
  const apply = async () => {
    if (!size) return;
    setStep(items.length);
    const out = new Map<string, File>();
    for (const f of todo) {
      const it = items.find((q) => q.id === f.id);
      if (!it) continue;
      const c = drawn(size.width, size.height, (g) => paintCut(g, f));
      const blob = await canvasToBlob(c, `image/${format}`, 0.95);
      const ext = blob.type === 'image/webp' ? 'webp' : 'png';
      out.set(
        f.id,
        new File([blob], `${stripExtension(it.file.name)}.${ext}`, { type: blob.type }),
      );
    }
    onApply(out);
  };
  const busy = step > 0;
  const ready = mode === 'done' || !!range;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Field label={L.base}>
          <Select
            value={base.id}
            onValueChange={(v) => {
              setBaseId(v);
              setRange(null);
              clear();
            }}
            options={items.map((it, i) => ({ value: it.id, label: `${i + 1}. ${nameOf(it)}` }))}
          />
        </Field>
        <Field label={L.mode} hint={L.modeHint[mode]}>
          <Segmented
            value={mode}
            onValueChange={(v) => {
              setMode(v);
              clear();
            }}
            options={(['draw', 'done'] as const).map((v) => ({ value: v, label: L.modes[v] }))}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {mode === 'draw' ? (
          <>
            <Button
              icon={<Crop />}
              disabled={busy}
              onClick={() =>
                void loadImage(base.file).then(setDrawing, () => setNote(L.failed(base.file.name)))
              }
            >
              {L.draw}
            </Button>
            <span className="text-sm text-muted" data-testid="align-range">
              {range ? L.range(range.width, range.height) : L.noRange}
            </span>
          </>
        ) : null}
        <Toggle
          label={L.anyScale}
          checked={anyScale}
          onCheckedChange={(v) => {
            setAnyScale(v);
            clear();
          }}
        />
        <Button
          variant="primary"
          icon={<ScanSearch />}
          disabled={busy || !ready}
          onClick={() => void find()}
        >
          {L.find}
        </Button>
      </div>
      <p className="m-0 text-sm text-muted">{L.anyScaleHint}</p>
      <p role="status" className="m-0 text-sm empty:hidden">
        {busy && items.length > 1
          ? L.finding(Math.min(step, items.length - 1), items.length - 1)
          : note}
      </p>
      {size && found.length > 1 ? (
        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <ul
            aria-label={L.list}
            className="m-0 grid max-h-[60dvh] list-none grid-cols-2 content-start gap-2 overflow-y-auto p-1 sm:grid-cols-3"
            data-testid="align-list"
          >
            {found.map((f) => {
              const it = items.find((q) => q.id === f.id);
              const v = verdictOf(f.score);
              const name = it ? nameOf(it) : '';
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    disabled={f.base}
                    aria-pressed={f.id === at}
                    onClick={() => setAt(f.id)}
                    className={`flex w-full min-w-0 flex-col gap-1 rounded-md border p-1.5 text-left text-xs ${f.id === at ? 'border-accent bg-surface-2' : 'border-border bg-surface'} ${f.skip && !f.base ? 'opacity-45' : ''}`}
                  >
                    <span className="checker flex h-28 w-full items-center justify-center overflow-hidden rounded-sm">
                      <CutView cut={f} size={size} max={220} label={name} />
                    </span>
                    <span className="truncate">{name}</span>
                    {f.base ? (
                      <span className="text-muted">{L.base100}</span>
                    ) : (
                      <span className={TONE[v]} data-testid="align-score">
                        {L.score(Math.round(f.score * 100))}・{L.verdict[v]}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {now && first ? (
            <div className="flex min-w-0 flex-col gap-3">
              <div
                role="application"
                aria-label={L.overlay}
                // biome-ignore lint/a11y/noNoninteractiveTabindex: 要能用方向鍵
                tabIndex={0}
                className="checker flex h-[min(44dvh,380px)] items-center justify-center overflow-hidden rounded-md border border-border p-2 focus-visible:outline-2 focus-visible:outline-accent"
                onKeyDown={(e) => {
                  const go = {
                    ArrowLeft: [1, 0],
                    ArrowRight: [-1, 0],
                    ArrowUp: [0, 1],
                    ArrowDown: [0, -1],
                  }[e.key];
                  if (!go) return;
                  e.preventDefault();
                  const n = e.shiftKey ? 10 : 1;
                  patch(now.id, { x: now.x + go[0]! * n, y: now.y + go[1]! * n });
                }}
              >
                <CutView
                  cut={now}
                  under={first}
                  mix={1 - mix / 100}
                  size={size}
                  max={760}
                  label={L.overlay}
                />
              </div>
              <p className="m-0 text-xs text-muted">{L.nudge}</p>
              <Field label={L.onion}>
                <Slider value={mix} min={0} max={100} unit="%" onChange={setMix} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label={L.x}>
                  <NumberInput
                    value={now.x}
                    min={-20000}
                    max={20000}
                    onChange={(x) => patch(now.id, { x })}
                  />
                </Field>
                <Field label={L.y}>
                  <NumberInput
                    value={now.y}
                    min={-20000}
                    max={20000}
                    onChange={(y) => patch(now.id, { y })}
                  />
                </Field>
                <Field label={L.size}>
                  <NumberInput
                    value={Math.round(1000 / now.scale) / 10}
                    min={20}
                    max={500}
                    step={0.5}
                    precision={1}
                    unit="%"
                    onChange={(v) => {
                      /* 以裁切範圍的中心縮放 */
                      const scale = 100 / v;
                      const d = (now.scale - scale) / 2;
                      patch(now.id, {
                        scale,
                        x: Math.round(now.x + size.width * d),
                        y: Math.round(now.y + size.height * d),
                      });
                    }}
                  />
                </Field>
              </div>
              <Checkbox
                checked={now.skip}
                onCheckedChange={(v) => patch(now.id, { skip: v === true })}
                label={L.skip}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      {size && found.length > 1 ? (
        <div className="flex flex-wrap items-end gap-3">
          <Field label={L.format}>
            <Segmented
              value={format}
              onValueChange={setFormat}
              options={[
                { value: 'png', label: 'PNG' },
                { value: 'webp', label: 'WebP' },
              ]}
            />
          </Field>
          <Button
            variant="primary"
            disabled={busy || !todo.length}
            data-testid="align-apply"
            onClick={() => void apply()}
          >
            {L.apply(todo.length)}
          </Button>
        </div>
      ) : null}
      <CropDialog
        open={!!drawing}
        onOpenChange={(o) => {
          if (!o) setDrawing(null);
        }}
        image={drawing}
        title={L.crop}
        initialRect={range ?? undefined}
        freeDraw
        onConfirm={(r) => {
          setRange({
            x: Math.round(r.x),
            y: Math.round(r.y),
            width: Math.round(r.width),
            height: Math.round(r.height),
          });
          clear();
          setDrawing(null);
        }}
      />
    </div>
  );
}

export function AlignSection({
  items,
  onApply,
  onUndo,
}: {
  items: readonly AlignItem[];
  onApply: (files: ReadonlyMap<string, File>) => void;
  onUndo?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Section title={L.title} fixed description={items.length > 1 ? L.lead : L.need}>
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<ScanSearch />}
          disabled={items.length < 2}
          data-testid="align-open"
          onClick={() => setOpen(true)}
        >
          {L.open}
        </Button>
        {onUndo ? (
          <Button variant="ghost" icon={<Undo2 />} onClick={onUndo}>
            {L.undo}
          </Button>
        ) : null}
      </div>
      <Dialog
        title={L.title}
        description={L.lead}
        size="xl"
        open={open}
        onOpenChange={setOpen}
        dismissOnOutside={false}
      >
        {items.length > 1 ? (
          <Editor
            items={items}
            onApply={(files) => {
              onApply(files);
              setOpen(false);
            }}
          />
        ) : null}
      </Dialog>
    </Section>
  );
}
