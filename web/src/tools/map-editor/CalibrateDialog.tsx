/**
 * 讀進地圖圖片、對齊格線（規格 1.20，F210～F215）：在圖上放兩個參考點 A、B（兩個格子的角，或框一格），
 * 求出原圖的格寬與偏移；可以自動偵測、自動對準、手動微調；重取樣成每格整數 px（只留整格或整張），
 * 交給呼叫端放進地圖（編輯畫面）或建立新地圖（一覽）。
 */
import { Crosshair, Maximize, ScanSearch, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pickFiles } from '@/core/files';
import { exceedsCanvasLimit } from '@/core/grid';
import { loadImage } from '@/core/image';
import {
  cornersForFit,
  detectGrid,
  driftAfter,
  fitFromCorners,
  type GridFit,
  mod,
  type ResamplePlan,
  refineGrid,
  resamplePlan,
  toGray,
  type Vec,
} from '@/core/vtt';
import {
  Button,
  Dialog,
  Field,
  IconButton,
  Notice,
  NumberInput,
  Segmented,
  TextInput,
  Toggle,
} from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import {
  type PanZoomView,
  PanZoomViewport,
  type PanZoomViewportHandle,
  type ViewportPointer,
} from '@/ui/PanZoomViewport';
import { S } from './strings';

const T = S.calib;

export interface CalibrateResult {
  /** 重取樣好的圖 */
  dataUrl: string;
  /** 每格 px */
  cellPx: number;
  /** 格數（只留整格時是整數） */
  cols: number;
  rows: number;
  /** 圖的左上角（格；相對於第一條格線） */
  place: { x: number; y: number };
  /** 地圖名稱（建立新地圖時） */
  name: string;
}

export interface CalibrateDialogProps {
  /** 有檔案時打開 */
  file: File | null;
  onClose: () => void;
  /** 「換一張」 */
  onPickAnother?: (file: File) => void;
  /** 回傳（或 resolve 成）false＝沒放成功：對話框留著、提示讀不到（2026-12-09）；其他值照常 */
  onConfirm: (r: CalibrateResult) => unknown;
  /** 建立新地圖（一覽）：有地圖名稱欄，按鈕是「建立並開啟」 */
  create?: boolean;
}

type Mode = 'corners' | 'cell';

interface Gray {
  data: Uint8Array;
  width: number;
  height: number;
  /** 原圖 px ÷ 分析用的圖 px */
  k: number;
}

/** 分析用的灰階圖：長邊最多 2048 px */
function grayOf(img: ImageBitmap): Gray | null {
  const k = Math.max(1, Math.max(img.width, img.height) / 2048);
  const w = Math.max(1, Math.round(img.width / k));
  const h = Math.max(1, Math.round(img.height / k));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  return {
    data: toGray(ctx.getImageData(0, 0, w, h).data, w, h),
    width: w,
    height: h,
    k: img.width / w,
  };
}

const scaleFit = (f: GridFit, k: number): GridFit => ({
  cellW: f.cellW * k,
  cellH: f.cellH * k,
  offsetX: f.offsetX * k,
  offsetY: f.offsetY * k,
});

/** 重取樣（瀏覽器的高品質縮放；來源範圍可以是小數） */
export function resampleToDataUrl(
  img: CanvasImageSource,
  plan: ResamplePlan,
  mime: string,
): string {
  const c = document.createElement('canvas');
  c.width = plan.out.w;
  c.height = plan.out.h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, plan.src.x, plan.src.y, plan.src.w, plan.src.h, 0, 0, plan.out.w, plan.out.h);
  return mime === 'image/jpeg' || mime === 'image/webp'
    ? c.toDataURL(mime, 0.92)
    : c.toDataURL('image/png');
}

const f2 = (v: number) => v.toFixed(2);

export function CalibrateDialog({
  file,
  onClose,
  onPickAnother,
  onConfirm,
  create,
}: CalibrateDialogProps) {
  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [error, setError] = useState(false);
  /** 放進地圖失敗（重取樣後的圖讀不出來） */
  const [placeFailed, setPlaceFailed] = useState(false);
  const [mode, setMode] = useState<Mode>('corners');
  const [a, setA] = useState<Vec>({ x: 0, y: 0 });
  const [b, setB] = useState<Vec>({ x: 0, y: 0 });
  const [spanX, setSpanX] = useState(1);
  const [spanY, setSpanY] = useState(1);
  const [square, setSquare] = useState(true);
  const [whole, setWhole] = useState(true);
  const [cellPx, setCellPx] = useState(72);
  const [next, setNext] = useState<'A' | 'B'>('A');
  const [message, setMessage] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const gray = useRef<Gray | null>(null);
  const vp = useRef<PanZoomViewportHandle>(null);
  const open = !!file;

  const spans = mode === 'cell' ? { x: 1, y: 1 } : { x: spanX, y: spanY };
  const fit = useMemo(
    () => (img ? fitFromCorners(a, b, spans.x, spans.y, square) : null),
    [img, a, b, spans.x, spans.y, square],
  );
  const plan = useMemo(
    () => (img && fit ? resamplePlan(fit, img.width, img.height, cellPx, whole) : null),
    [img, fit, cellPx, whole],
  );
  const tooLarge = !!plan && exceedsCanvasLimit(plan.out.w, plan.out.h);

  /** 依格線放 A、B（偵測、對準之後） */
  const placeFor = useCallback((f: GridFit, w: number, h: number) => {
    const c = cornersForFit(f, w, h);
    setA(c.a);
    setB(c.b);
    setSpanX(c.spanX);
    setSpanY(c.spanY);
    setMode('corners');
    setCellPx(Math.min(512, Math.max(16, Math.round(f.cellW))));
  }, []);

  const detect = useCallback(
    (bmp: ImageBitmap) => {
      const g = gray.current;
      const found = g ? detectGrid(g) : null;
      if (found) {
        const f = scaleFit(found, g?.k ?? 1);
        placeFor(f, bmp.width, bmp.height);
        setSquare(true);
        setMessage({ tone: 'info', text: T.detected(f2(f.cellW)) });
        return;
      }
      /* 找不到：框一格，從圖的 1/3 處、約 1/12 寬開始 */
      const s = Math.max(8, Math.round(Math.min(bmp.width, bmp.height) / 12));
      const x = Math.round(bmp.width / 3);
      const y = Math.round(bmp.height / 3);
      setA({ x, y });
      setB({ x: x + s, y: y + s });
      setMode('cell');
      setCellPx(72);
      setMessage({ tone: 'warning', text: T.notDetected });
    },
    [placeFor],
  );

  /* 打開（換檔案）時讀圖、偵測 */
  useEffect(() => {
    if (!file) {
      setImg(null);
      gray.current = null;
      return;
    }
    let live = true;
    setError(false);
    setPlaceFailed(false);
    setMessage(null);
    setNext('A');
    setName(file.name.replace(/\.[^.]+$/, '').slice(0, 60));
    void (async () => {
      try {
        const bmp = await loadImage(file);
        if (!live) return;
        gray.current = grayOf(bmp);
        setImg(bmp);
        detect(bmp);
      } catch {
        if (live) setError(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [file, detect]);

  /* 自動對準：在目前的格線附近找最貼合的，A、B 移到最近的交點 */
  const align = () => {
    const g = gray.current;
    if (!g || !fit || !img) return;
    const r = scaleFit(refineGrid(g, scaleFit(fit, 1 / g.k), { square }), g.k);
    const snap = (v: number, off: number, cell: number) =>
      off + Math.round((v - off) / cell) * cell;
    const na = { x: snap(a.x, r.offsetX, r.cellW), y: snap(a.y, r.offsetY, r.cellH) };
    const sx = Math.sign(b.x - a.x) || 1;
    const sy = Math.sign(b.y - a.y) || 1;
    setA(na);
    setB({ x: na.x + sx * spans.x * r.cellW, y: na.y + sy * spans.y * r.cellH });
    setMessage({ tone: 'info', text: T.detected(f2(r.cellW)) });
  };

  /* 微調：格寬（B 跟著動）、偏移（A、B 一起移） */
  const setCell = (axis: 'x' | 'y', v: number) => {
    if (!(v > 0)) return;
    const sx = Math.sign(b.x - a.x) || 1;
    const sy = Math.sign(b.y - a.y) || 1;
    if (square || axis === 'x') setB((q) => ({ ...q, x: a.x + sx * spans.x * v }));
    if (square || axis === 'y') setB((q) => ({ ...q, y: a.y + sy * spans.y * v }));
  };
  const shift = (axis: 'x' | 'y', v: number) => {
    if (!fit) return;
    const cell = axis === 'x' ? fit.cellW : fit.cellH;
    const cur = axis === 'x' ? fit.offsetX : fit.offsetY;
    let d = mod(v, cell) - cur;
    if (d > cell / 2) d -= cell;
    if (d < -cell / 2) d += cell;
    setA((p) => ({ ...p, [axis]: p[axis] + d }));
    setB((p) => ({ ...p, [axis]: p[axis] + d }));
  };

  const changeMode = (m: Mode) => {
    if (m === mode) return;
    if (fit) {
      const sx = Math.sign(b.x - a.x) || 1;
      const sy = Math.sign(b.y - a.y) || 1;
      const nx = m === 'cell' ? 1 : spanX;
      const ny = m === 'cell' ? 1 : spanY;
      setB({ x: a.x + sx * nx * fit.cellW, y: a.y + sy * ny * fit.cellH });
    }
    setMode(m);
  };

  const changeSpan = (axis: 'x' | 'y', v: number) => {
    const n = Math.max(1, Math.round(v));
    if (axis === 'x') setSpanX(n);
    else setSpanY(n);
  };

  /* ---------- 圖與格線 ---------- */

  const clampToImage = useCallback(
    (p: { x: number; y: number }): Vec =>
      img
        ? { x: Math.min(img.width, Math.max(0, p.x)), y: Math.min(img.height, Math.max(0, p.y)) }
        : p,
    [img],
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, view: PanZoomView) => {
      if (!img) return;
      const p0 = view.toScreen(0, 0);
      const p1 = view.toScreen(img.width, img.height);
      ctx.imageSmoothingEnabled = view.scale < 2;
      ctx.drawImage(img, p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      if (fit && plan) {
        const sx = fit.cellW * view.scale;
        const sy = fit.cellH * view.scale;
        /* 求出的格線（範圍內的整格） */
        const x0 = plan.src.x;
        const y0 = plan.src.y;
        const x1 = plan.src.x + plan.src.w;
        const y1 = plan.src.y + plan.src.h;
        if (sx >= 4 && sy >= 4) {
          ctx.save();
          ctx.strokeStyle = 'rgba(0,229,255,0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          const vis = view.visible;
          const startX =
            fit.offsetX + Math.max(0, Math.floor((vis.x - fit.offsetX) / fit.cellW)) * fit.cellW;
          for (
            let x = whole ? x0 : startX;
            x <= Math.min(x1, vis.x + vis.width) + 0.01;
            x += fit.cellW
          ) {
            const s = view.toScreen(x, 0);
            const top = view.toScreen(0, Math.max(0, whole ? y0 : 0)).y;
            const bot = view.toScreen(0, whole ? y1 : img.height).y;
            ctx.moveTo(Math.round(s.x) + 0.5, top);
            ctx.lineTo(Math.round(s.x) + 0.5, bot);
          }
          const startY =
            fit.offsetY + Math.max(0, Math.floor((vis.y - fit.offsetY) / fit.cellH)) * fit.cellH;
          for (
            let y = whole ? y0 : startY;
            y <= Math.min(y1, vis.y + vis.height) + 0.01;
            y += fit.cellH
          ) {
            const s = view.toScreen(0, y);
            const left = view.toScreen(Math.max(0, whole ? x0 : 0), 0).x;
            const right = view.toScreen(whole ? x1 : img.width, 0).x;
            ctx.moveTo(left, Math.round(s.y) + 0.5);
            ctx.lineTo(right, Math.round(s.y) + 0.5);
          }
          ctx.stroke();
          ctx.restore();
        }
        /* 只留整格時，切掉的圖邊變暗 */
        if (whole) {
          const q0 = view.toScreen(x0, y0);
          const q1 = view.toScreen(x1, y1);
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
          ctx.rect(q0.x, q0.y, q1.x - q0.x, q1.y - q0.y);
          ctx.fill('evenodd');
          ctx.restore();
        }
      }
      /* A 到 B 的框與兩個點 */
      const sa = view.toScreen(a.x, a.y);
      const sb = view.toScreen(b.x, b.y);
      ctx.save();
      ctx.strokeStyle = '#ffb020';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(
        Math.min(sa.x, sb.x),
        Math.min(sa.y, sb.y),
        Math.abs(sb.x - sa.x),
        Math.abs(sb.y - sa.y),
      );
      ctx.setLineDash([]);
      for (const [k, s] of [
        ['A', sa],
        ['B', sb],
      ] as const) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffb020';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
        ctx.moveTo(s.x - 16, s.y);
        ctx.lineTo(s.x + 16, s.y);
        ctx.moveTo(s.x, s.y - 16);
        ctx.lineTo(s.x, s.y + 16);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(k, s.x + 9, s.y - 8);
      }
      ctx.restore();
    },
    [img, fit, plan, whole, a, b],
  );

  const handleAt = (p: ViewportPointer): 'A' | 'B' | null => {
    const view = vp.current?.getView();
    if (!view) return null;
    const sa = view.toScreen(a.x, a.y);
    const sb = view.toScreen(b.x, b.y);
    const da = Math.hypot(sa.x - p.x, sa.y - p.y);
    const db = Math.hypot(sb.x - p.x, sb.y - p.y);
    if (Math.min(da, db) > 16) return null;
    return da <= db ? 'A' : 'B';
  };

  const confirm = async () => {
    if (!img || !plan || tooLarge || !file) return;
    setBusy(true);
    /* 大的圖要一兩秒：先讓按鈕變成處理中再重取樣 */
    await new Promise((r) => window.setTimeout(r, 30));
    try {
      const mime =
        file.type === 'image/jpeg' || file.type === 'image/webp' ? file.type : 'image/png';
      const dataUrl = resampleToDataUrl(img, plan, mime);
      setPlaceFailed(false);
      const ok = await onConfirm({
        dataUrl,
        cellPx: plan.cellPx,
        cols: plan.cols,
        rows: plan.rows,
        place: plan.place,
        name: name.trim().slice(0, 60) || file.name,
      });
      if (ok === false) setPlaceFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const srcCell = fit ? (fit.cellW + fit.cellH) / 2 : 0;
  const drift = fit ? driftAfter(srcCell) : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={T.title}
      description={T.description}
      size="xl"
      dismissOnOutside={false}
      footer={
        <>
          {onPickAnother ? (
            <>
              <Button
                disabled={busy}
                onClick={async () => {
                  const [f] = await pickFiles({ accept: 'image/*' });
                  if (f) onPickAnother(f);
                }}
              >
                {T.change}
              </Button>
              <MyPicsButton accept="image/*" disabled={busy} onFile={onPickAnother} />
            </>
          ) : null}
          <Button
            variant="primary"
            onClick={() => void confirm()}
            loading={busy}
            disabled={!plan || tooLarge}
            data-testid="calib-confirm"
          >
            {create ? T.create : T.place}
          </Button>
        </>
      }
    >
      <div
        className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]"
        data-testid="calib-dialog"
      >
        <div className="order-2 flex min-w-0 flex-col gap-3 md:order-1">
          {error ? <Notice tone="danger">{T.loadFailed}</Notice> : null}
          {placeFailed ? (
            <Notice tone="danger">
              <span data-testid="calib-place-failed">{T.placeFailed}</span>
            </Notice>
          ) : null}
          {message ? (
            <p
              className={message.tone === 'warning' ? 'text-sm text-warning' : 'text-sm text-muted'}
              data-testid="calib-message"
            >
              {message.text}
            </p>
          ) : null}
          {create ? (
            <Field label={T.name}>
              <TextInput value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </Field>
          ) : null}
          <Field label={T.mode} hint={T.modeHints[mode]}>
            <Segmented<Mode>
              value={mode}
              onValueChange={changeMode}
              fullWidth
              options={(['corners', 'cell'] as const).map((v) => ({ value: v, label: T.modes[v] }))}
            />
          </Field>
          {mode === 'corners' ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label={T.spanX}>
                <NumberInput value={spanX} onChange={(v) => changeSpan('x', v)} min={1} max={200} />
              </Field>
              <Field label={T.spanY}>
                <NumberInput value={spanY} onChange={(v) => changeSpan('y', v)} min={1} max={200} />
              </Field>
            </div>
          ) : null}
          <Field label={T.square} layout="inline">
            <Toggle checked={square} onCheckedChange={setSquare} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<ScanSearch />}
              onClick={() => img && detect(img)}
              disabled={!img}
            >
              {T.detect}
            </Button>
            <Button
              size="sm"
              icon={<Crosshair />}
              onClick={align}
              disabled={!fit}
              title={T.alignHint}
            >
              {T.align}
            </Button>
          </div>
          {fit ? (
            <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
              <legend className="mb-1 text-sm font-medium">{T.fine}</legend>
              <div className="grid grid-cols-2 gap-2">
                <Field label={T.cellW}>
                  <NumberInput
                    value={Number(fit.cellW.toFixed(2))}
                    onChange={(v) => setCell('x', v)}
                    min={2}
                    max={4000}
                    step={0.01}
                    precision={2}
                    unit="px"
                  />
                </Field>
                {square ? null : (
                  <Field label={T.cellH}>
                    <NumberInput
                      value={Number(fit.cellH.toFixed(2))}
                      onChange={(v) => setCell('y', v)}
                      min={2}
                      max={4000}
                      step={0.01}
                      precision={2}
                      unit="px"
                    />
                  </Field>
                )}
                <Field label={T.offsetX}>
                  <NumberInput
                    value={Number(fit.offsetX.toFixed(2))}
                    onChange={(v) => shift('x', v)}
                    min={-4000}
                    max={4000}
                    step={0.1}
                    precision={2}
                    unit="px"
                  />
                </Field>
                <Field label={T.offsetY}>
                  <NumberInput
                    value={Number(fit.offsetY.toFixed(2))}
                    onChange={(v) => shift('y', v)}
                    min={-4000}
                    max={4000}
                    step={0.1}
                    precision={2}
                    unit="px"
                  />
                </Field>
              </div>
            </fieldset>
          ) : img ? (
            <Notice tone="warning">{T.tooClose}</Notice>
          ) : null}
          <Field label={T.cellPx} hint={fit ? T.cellPxHint(Math.round(srcCell)) : undefined}>
            <NumberInput value={cellPx} onChange={setCellPx} min={16} max={512} unit="px" />
          </Field>
          <Field label={T.whole} hint={T.wholeHint} layout="inline">
            <Toggle checked={whole} onCheckedChange={setWhole} />
          </Field>
          {fit && plan ? (
            <div className="flex flex-col gap-1 text-sm" data-testid="calib-info">
              <p>{T.info(f2(fit.cellW), f2(fit.cellH), f2(fit.offsetX), f2(fit.offsetY))}</p>
              <p className="font-medium" data-testid="calib-out">
                {T.out(
                  whole ? String(plan.cols) : plan.cols.toFixed(1),
                  whole ? String(plan.rows) : plan.rows.toFixed(1),
                  plan.out.w,
                  plan.out.h,
                  plan.cellPx,
                )}
              </p>
              {drift >= 0.5 ? <p className="text-muted">{T.drift(drift.toFixed(1))}</p> : null}
            </div>
          ) : null}
          {tooLarge ? <Notice tone="danger">{T.tooLarge}</Notice> : null}
        </div>
        <div className="order-1 flex min-w-0 flex-col gap-1 md:order-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted" data-testid="calib-next">
              {T.next(next)}
            </span>
            <div className="flex gap-1">
              <IconButton
                size="sm"
                variant="ghost"
                icon={<ZoomOut />}
                label={T.zoomOut}
                onClick={() => vp.current?.zoomBy(1 / 1.5)}
              />
              <IconButton
                size="sm"
                variant="ghost"
                icon={<ZoomIn />}
                label={T.zoomIn}
                onClick={() => vp.current?.zoomBy(1.5)}
              />
              <IconButton
                size="sm"
                variant="ghost"
                icon={<Maximize />}
                label={T.fit}
                onClick={() => vp.current?.zoomTo(1)}
              />
            </div>
          </div>
          {img ? (
            <PanZoomViewport
              ref={vp}
              aria-label={T.viewer}
              world={{ x: 0, y: 0, width: img.width, height: img.height }}
              minZoom={0.5}
              maxZoom={80}
              pinch
              padding={12}
              background="var(--surface-2, #222)"
              className="h-[45dvh] min-h-56 md:h-[min(68dvh,640px)]"
              draw={draw}
              onPointerDown={(p) => {
                const h = handleAt(p);
                if (!h) return null;
                const set = h === 'A' ? setA : setB;
                return {
                  cursor: 'grabbing',
                  onMove: (q) => set(clampToImage({ x: q.wx, y: q.wy })),
                  onEnd: () => setNext(h === 'A' ? 'B' : 'A'),
                };
              }}
              onEmptyClick={(p) => {
                const q = clampToImage({ x: p.wx, y: p.wy });
                if (next === 'A') setA(q);
                else setB(q);
                setNext(next === 'A' ? 'B' : 'A');
              }}
              getCursor={(p) => (handleAt(p) ? 'move' : 'crosshair')}
            />
          ) : (
            <div className="flex h-[45dvh] min-h-56 items-center justify-center rounded-lg border border-border text-sm text-muted md:h-[min(68dvh,640px)]">
              {error ? T.loadFailed : S.editor.loading}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
