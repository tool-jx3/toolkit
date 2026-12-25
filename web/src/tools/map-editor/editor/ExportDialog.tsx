/**
 * 匯出圖片的對話框（F181～F183、3.3）：格式、背景、網格、每格解析度、尺寸、預覽、下載、其他工具的連結。
 * 2026-12-09：格式多一個 `.dd2vtt`（Universal VTT，F225）：範圍裡的圖＋VTT 的牆、門、窗與光源（只有方格）。
 */
import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { downloadBlob, downloadText } from '@/core/files';
import { exceedsCanvasLimit } from '@/core/grid';
import { canvasToBlob } from '@/core/image';
import { imageSavesToWait, PENDING_STALLED_NOTICE } from '@/core/storage';
import { buildUvtt, cropScene } from '@/core/vtt';
import { getTool, hrefToToolId } from '@/registry';
import { Button, Dialog, Field, Notice, NumberInput, Segmented, Toggle, useToast } from '@/ui';
import { SendMapButton } from '@/ui/SendMap';
import { renderRegion, renderSvg } from '../engine/export';
import { exportFileName } from '../geometry';
import { CELL_SIZE } from '../model';
import { getEngine } from '../runtime';
import { setEditor, useEditor, useMapPrefs, usePrefs, useVttPrefs, useVttStatus } from '../stores';
import { S } from '../strings';

/** 每格解析度：同一頁改過之後記住（F181） */
let rememberedCellPx: number | null = null;

export function ExportDialog() {
  const mode = useEditor((s) => s.exportMode);
  const rect = useEditor((s) => s.exportRect);
  const gridType = useEditor((s) => s.gridType);
  const savedFormat = usePrefs((s) => s.data.exportFormat);
  const uvttImage = useVttPrefs((s) => s.data.uvttImage);
  /* VTT 的牆與光源改了也要重算範圍裡的數量 */
  const vttStat = useVttStatus();
  const bgPref = usePrefs((s) => s.data.exportBg);
  const gridPref = usePrefs((s) => s.data.exportGrid);
  const gridVisible = useMapPrefs((s) => s.gridVisible);
  const [cellPx, setCellPx] = useState(rememberedCellPx ?? CELL_SIZE);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const open = mode === 'dialog' && !!rect;
  const isHex = gridType.startsWith('hex');
  /* .dd2vtt 只有方格：六角格的地圖選到時當成 PNG */
  const format = savedFormat === 'dd2vtt' && isHex ? 'png' : savedFormat;
  const bg = format === 'jpeg' ? 'white' : bgPref;
  const withGrid = format !== 'svg' && gridPref && gridVisible;

  useEffect(() => {
    if (open) setCellPx(rememberedCellPx ?? CELL_SIZE);
  }, [open]);

  useEffect(() => {
    const eng = getEngine();
    if (!open || !rect || !eng) {
      setPreview(null);
      return;
    }
    if (exceedsCanvasLimit(Math.round(rect.w), Math.round(rect.h))) {
      setPreview(null);
      return;
    }
    const el = renderRegion(eng.canvas, rect, {
      scale: 1,
      background: bg,
      grid: withGrid,
      setExporting: (v) => eng.setExporting(v),
    });
    setPreview(el.toDataURL('image/png'));
  }, [open, rect, bg, withGrid]);

  const scale = cellPx / CELL_SIZE;
  const outW = rect ? Math.round(rect.w * scale) : 0;
  const outH = rect ? Math.round(rect.h * scale) : 0;
  const tooLarge = exceedsCanvasLimit(outW, outH);
  const uvttCounts = useMemo(() => {
    const eng = getEngine();
    if (!open || !rect || !eng || format !== 'dd2vtt') return null;
    void vttStat;
    const c = cropScene(eng.vtt.walls, eng.vtt.lights, rect, 1);
    const portals = c.barriers.filter((b) => b.kind !== 'wall').length;
    return { walls: c.barriers.length - portals, portals, lights: c.lamps.length };
  }, [open, rect, format, vttStat]);
  const kind = S.exportDialog.kinds[isHex ? 'hex' : 'square'];
  const links = useMemo(() => {
    const to = (id: string) => (getTool(id) ? hrefToToolId(id) : null);
    return { grid: to('grid-maker'), ruler: to('range-ruler') };
  }, []);

  const close = () => setEditor({ exportMode: 'off', exportRect: null });

  const download = async () => {
    const eng = getEngine();
    if (!eng || !rect || tooLarge) return;
    setBusy(true);
    try {
      /* 剛放上去、還在讀的圖片先放好（沒有時不等；2026-12-10） */
      const wait = imageSavesToWait();
      if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
      if (format === 'svg') {
        const svg = renderSvg(eng.canvas, rect, scale, bg);
        downloadText(svg, exportFileName(rect, gridType, CELL_SIZE, 'svg'), 'image/svg+xml');
      } else if (format === 'dd2vtt') {
        const el = renderRegion(eng.canvas, rect, {
          scale,
          background: bg,
          grid: withGrid,
          setExporting: (v) => eng.setExporting(v),
        });
        const k = el.width / rect.w;
        const image =
          uvttImage === 'webp' ? el.toDataURL('image/webp', 0.9) : el.toDataURL('image/png');
        const scene = cropScene(eng.vtt.walls, eng.vtt.lights, rect, k);
        const file = buildUvtt({
          width: el.width,
          height: el.height,
          pixelsPerGrid: cellPx,
          barriers: scene.barriers,
          lamps: scene.lamps,
          image,
        });
        downloadText(
          JSON.stringify(file),
          exportFileName(rect, gridType, CELL_SIZE, 'dd2vtt'),
          'application/octet-stream',
        );
      } else {
        const el = renderRegion(eng.canvas, rect, {
          scale,
          background: bg,
          grid: withGrid,
          setExporting: (v) => eng.setExporting(v),
        });
        const blob = await canvasToBlob(
          el,
          format === 'jpeg' ? 'image/jpeg' : 'image/png',
          format === 'jpeg' ? 0.92 : undefined,
        );
        downloadBlob(
          blob,
          exportFileName(rect, gridType, CELL_SIZE, format === 'jpeg' ? 'jpg' : 'png'),
        );
      }
      close();
    } catch {
      toast({ title: S.exportDialog.failed, tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  /** 送到跑團工具：照目前的範圍與大小畫一張 PNG（六角格的地圖不說一格多大，收的工具都是方格） */
  const sendable = async () => {
    const eng = getEngine();
    if (!eng || !rect) throw new Error(S.exportDialog.failed);
    await imageSavesToWait();
    const el = renderRegion(eng.canvas, rect, {
      scale,
      background: bg,
      grid: withGrid,
      setExporting: (v) => eng.setExporting(v),
    });
    return {
      blob: await canvasToBlob(el, 'image/png'),
      gridPx: isHex ? undefined : Math.round((el.width / rect.w) * CELL_SIZE),
    };
  };

  const fmt1 = (v: number) => (v / CELL_SIZE).toFixed(1);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) close();
      }}
      title={S.exportDialog.title}
      size="lg"
      footer={
        <>
          <Button
            onClick={() => {
              setEditor({ exportMode: 'pick', exportRect: null });
              getEngine()?.canvas.requestRenderAll();
            }}
          >
            {S.exportDialog.reselect}
          </Button>
          <SendMapButton
            from="map-editor"
            name={S.exportDialog.sentName}
            size="md"
            disabled={tooLarge || busy || !rect}
            make={sendable}
          />
          <Button
            variant="primary"
            onClick={() => void download()}
            loading={busy}
            disabled={tooLarge}
            data-testid="export-download"
          >
            {S.exportDialog.download}
          </Button>
        </>
      }
    >
      {rect ? (
        <div className="flex flex-col gap-3" data-testid="export-dialog">
          <p className="text-sm text-muted" data-testid="export-info">
            {S.exportDialog.info(
              fmt1(rect.w),
              fmt1(rect.h),
              Math.round(rect.w),
              Math.round(rect.h),
            )}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={S.exportDialog.format}>
              <Segmented
                value={format}
                onValueChange={(v) => usePrefs.getState().patch({ exportFormat: v })}
                options={(['png', 'jpeg', 'svg', 'dd2vtt'] as const).map((v) => ({
                  value: v,
                  label: S.exportDialog.formats[v],
                  disabled: v === 'dd2vtt' && isHex,
                }))}
                fullWidth
              />
            </Field>
            <Field
              label={S.exportDialog.bg}
              hint={format === 'jpeg' ? S.exportDialog.jpegNoAlpha : undefined}
            >
              <Segmented
                value={bg}
                onValueChange={(v) => usePrefs.getState().patch({ exportBg: v })}
                options={(['transparent', 'white'] as const).map((v) => ({
                  value: v,
                  label: S.exportDialog.bgs[v],
                  disabled: format === 'jpeg' && v === 'transparent',
                }))}
                fullWidth
              />
            </Field>
            <Field
              label={S.exportDialog.grid}
              layout="inline"
              hint={
                format === 'svg'
                  ? S.exportDialog.svgGridNote
                  : !gridVisible
                    ? S.exportDialog.gridOffNote
                    : undefined
              }
            >
              <Toggle
                checked={gridPref}
                disabled={format === 'svg' || !gridVisible}
                onCheckedChange={(v) => usePrefs.getState().patch({ exportGrid: v })}
              />
            </Field>
            <Field label={S.exportDialog.cellRes}>
              <NumberInput
                value={cellPx}
                min={10}
                max={500}
                step={10}
                unit={S.exportDialog.pxPerCell}
                onChange={(v) => {
                  setCellPx(v);
                  rememberedCellPx = v;
                }}
              />
            </Field>
          </div>
          {format === 'dd2vtt' || isHex ? (
            <p className="text-xs text-muted" data-testid="export-dd2vtt-note">
              {isHex ? S.exportDialog.dd2vttHex : S.exportDialog.dd2vttNote}
            </p>
          ) : null}
          {format === 'dd2vtt' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={S.exportDialog.dd2vttImage}>
                <Segmented
                  value={uvttImage}
                  onValueChange={(v) => useVttPrefs.getState().patch({ uvttImage: v })}
                  options={(['png', 'webp'] as const).map((v) => ({
                    value: v,
                    label: S.exportDialog.dd2vttImages[v],
                  }))}
                  fullWidth
                />
              </Field>
              {uvttCounts ? (
                <p className="self-end text-sm" data-testid="export-dd2vtt-counts">
                  {S.exportDialog.dd2vttCounts(
                    uvttCounts.walls,
                    uvttCounts.portals,
                    uvttCounts.lights,
                  )}
                </p>
              ) : null}
            </div>
          ) : null}
          {uvttCounts && !uvttCounts.walls && !uvttCounts.portals && !uvttCounts.lights ? (
            <Notice tone="info">{S.exportDialog.dd2vttEmpty}</Notice>
          ) : null}
          <p className="text-sm font-medium" data-testid="export-size">
            {S.exportDialog.size(outW, outH)}
          </p>
          {tooLarge ? <Notice tone="danger">{S.exportDialog.tooLarge}</Notice> : null}
          {preview ? (
            <figure className="m-0 flex flex-col gap-1">
              <figcaption className="text-xs text-muted">{S.exportDialog.preview}</figcaption>
              <div className="checker flex max-h-[40dvh] justify-center overflow-auto rounded-md border border-border">
                <img
                  src={preview}
                  alt={S.exportDialog.preview}
                  className="max-w-none"
                  data-testid="export-preview"
                />
              </div>
            </figure>
          ) : null}
          <div className="flex flex-col gap-1 border-t border-border pt-3 text-sm">
            <span className="text-muted">{S.exportDialog.tools}</span>
            <div className="flex flex-wrap gap-2">
              {links.grid ? (
                <a
                  className="inline-flex items-center gap-1 text-accent hover:underline"
                  href={links.grid}
                  target="_blank"
                  rel="noopener"
                >
                  {S.exportDialog.gridTool(kind)}
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              ) : null}
              {links.ruler ? (
                <a
                  className="inline-flex items-center gap-1 text-accent hover:underline"
                  href={links.ruler}
                  target="_blank"
                  rel="noopener"
                >
                  {S.exportDialog.rulerTool(kind)}
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
