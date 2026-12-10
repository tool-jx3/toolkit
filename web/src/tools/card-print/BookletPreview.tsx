/**
 * 小冊子的預覽：拼好的一張紙的外面或裡面（原稿的頁用 pdf.js 畫成小圖，位置和 PDF 同一份計算）、頁碼、
 * 頁序表、下載 PDF。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { abortable, isAbortError, throwIfAborted } from '@/core/encode/cancel';
import { createPdfClient, type PdfClient } from '@/core/pdf';
import { imageSavesToWait, PENDING_STALLED_NOTICE } from '@/core/storage';
import { Notice, Segmented, Stage, useToast } from '@/ui';
import { bookletPaper } from './bookletPdf';
import { exportBooklet, MissingImagesError, savePdf } from './exporter';
import { apply, chain, type Mat } from './geometry';
import {
  type ImposePlan,
  imposeOrder,
  innerSideMatrix,
  pageLabel,
  type Sheet,
  sidePlacements,
} from './impose';
import type { BookletSettings } from './model';
import { ExportBar, type ExportState, SheetNav } from './parts';
import { docNow, pdfAssets, setView, useDoc, useRuntime, useView } from './store';
import { S } from './strings';

const PX_PER_MM = 3;
const RES = 2;

/* ---------- 原稿的頁（pdf.js；最近用到的 24 頁留在記憶體） ---------- */

let client: PdfClient | null = null;
let openedId: string | null = null;
let opening: Promise<void> | null = null;
const pages = new Map<string, Promise<ImageBitmap | null>>();
const KEEP = 24;

async function ensureOpen(id: string): Promise<void> {
  if (openedId === id && opening) return opening;
  client ??= createPdfClient({ name: 'PDF 預覽' });
  const c = client;
  openedId = id;
  for (const p of pages.values()) void p.then((b) => b?.close());
  pages.clear();
  opening = (async () => {
    const blob = await pdfAssets.get(id);
    if (!blob) throw new Error('missing');
    await c.open('booklet', blob);
  })();
  return opening;
}

function pageBitmap(id: string, page: number, width: number): Promise<ImageBitmap | null> {
  const key = `${id}:${page}:${width}`;
  const hit = pages.get(key);
  if (hit) {
    pages.delete(key);
    pages.set(key, hit);
    return hit;
  }
  const p = ensureOpen(id)
    .then(async () => {
      if (openedId !== id || !client) return null;
      const r = await client.render('booklet', page + 1, width);
      return r.bitmap;
    })
    .catch(() => null);
  pages.set(key, p);
  while (pages.size > KEEP) {
    const oldest = pages.keys().next().value as string;
    void pages.get(oldest)?.then((b) => b?.close());
    pages.delete(oldest);
  }
  return p;
}

/* ---------- 畫一面 ---------- */

async function drawSheetSide(
  canvas: HTMLCanvasElement,
  o: {
    id: string;
    sheet: Sheet;
    which: 'outer' | 'inner';
    boxes: Parameters<typeof sidePlacements>[2];
    paper: { w: number; h: number };
    s: BookletSettings;
  },
  alive: () => boolean,
): Promise<void> {
  const { sheet, which, boxes, paper, s } = o;
  const k = PX_PER_MM * RES;
  const side = sheet[which];
  const placements = sidePlacements(side, sheet, boxes, paper, s);
  const sideM: Mat = which === 'inner' ? innerSideMatrix(paper, s) : [1, 0, 0, 1, 0, 0];
  const bitmaps = await Promise.all(
    placements.map((p) =>
      pageBitmap(o.id, p.page, Math.min(1600, Math.max(64, Math.round(p.rect.w * k)))),
    ),
  );
  if (!alive()) return;
  canvas.width = Math.round(paper.w * k);
  canvas.height = Math.round(paper.h * k);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const outer = chain([k, 0, 0, k, 0, 0], sideM);
  placements.forEach((p, i) => {
    const bmp = bitmaps[i];
    ctx.save();
    ctx.setTransform(...outer);
    if (bmp) ctx.drawImage(bmp, p.rect.x, p.rect.y, p.rect.w, p.rect.h);
    else {
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(p.rect.x, p.rect.y, p.rect.w, p.rect.h);
    }
    ctx.restore();
  });
  /* 摺線與頁碼（只在預覽上） */
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.strokeStyle = 'rgba(0, 120, 220, 0.6)';
  ctx.lineWidth = 0.3;
  ctx.setLineDash([2, 1.5]);
  ctx.beginPath();
  ctx.moveTo(paper.w / 2, 0);
  ctx.lineTo(paper.w / 2, paper.h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '600 4px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pos of ['left', 'right'] as const) {
    const label = pageLabel(side[pos]);
    const text = label === null ? S.blankPage : S.pageNo(label);
    const [cx, cy] = apply(sideM, pos === 'left' ? paper.w / 4 : (paper.w * 3) / 4, paper.h - 6);
    const tw = ctx.measureText(text).width + 4;
    ctx.fillStyle = label === null ? 'rgba(120, 120, 120, 0.85)' : 'rgba(0, 90, 180, 0.85)';
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, cy - 3, tw, 6, 1.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, cy + 0.2);
  }
}

/* ---------- 頁序表 ---------- */

function OrderTable({
  plan,
  current,
  onPick,
}: {
  plan: ImposePlan;
  current: number;
  onPick: (i: number) => void;
}) {
  const cell = (n: number | null) => (n === null ? S.blankPage : String(n));
  return (
    <details className="min-w-0 text-sm" data-testid="order">
      <summary className="cursor-pointer select-none">{S.orderTitle}</summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full border-collapse text-xs tabular-nums">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1 pr-2 font-normal">{S.orderTitle}</th>
              <th className="py-1 pr-2 font-normal">{S.bookletSides.outer}</th>
              <th className="py-1 font-normal">{S.bookletSides.inner}</th>
            </tr>
          </thead>
          <tbody>
            {plan.sheets.map((sh) => (
              <tr key={sh.index} className={sh.index === current ? 'bg-accent-soft' : undefined}>
                <td className="py-1 pr-2">
                  <button
                    type="button"
                    className="text-accent underline-offset-2 hover:underline"
                    onClick={() => onPick(sh.index)}
                  >
                    {plan.sections > 1 ? `${S.orderSection(sh.section + 1)}・` : ''}
                    {S.orderSheet(sh.index + 1)}
                  </button>
                </td>
                <td className="py-1 pr-2">
                  {cell(pageLabel(sh.outer.left))}｜{cell(pageLabel(sh.outer.right))}
                </td>
                <td className="py-1">
                  {cell(pageLabel(sh.inner.left))}｜{cell(pageLabel(sh.inner.right))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function BookletPreview() {
  const src = useDoc((s) => s.data.booklet.source);
  const s = useDoc((st) => st.data.booklet.settings);
  const rt = useRuntime();
  const sheetSel = useView((v) => v.data.bookletSheet);
  const which = useView((v) => v.data.bookletSide);
  const ready = !!src && rt.pdfStatus === 'ready' && rt.pdf?.id === src.id;
  const boxes = useMemo(() => (ready ? (rt.pdf?.boxes ?? []) : []), [ready, rt.pdf]);
  const plan = useMemo(
    () => imposeOrder(src && ready ? boxes.length : 0, s),
    [src, ready, boxes.length, s],
  );
  const paper = useMemo(() => bookletPaper(s, boxes), [s, boxes]);
  const index = Math.min(sheetSel, Math.max(0, plan.sheets.length - 1));
  const canvas = useRef<HTMLCanvasElement>(null);
  const [exportState, setExportState] = useState<ExportState>({
    running: false,
    done: 0,
    total: 0,
  });
  const abort = useRef<AbortController | null>(null);
  const toast = useToast();

  useEffect(() => {
    const c = canvas.current;
    const sheet = plan.sheets[index];
    if (!c) return;
    if (!src || !ready || !sheet) {
      /* 還沒有 PDF：一張白紙 */
      c.width = Math.round(paper.w * PX_PER_MM);
      c.height = Math.round(paper.h * PX_PER_MM);
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
      }
      return;
    }
    let alive = true;
    void drawSheetSide(c, { id: src.id, sheet, which, boxes, paper, s }, () => alive);
    return () => {
      alive = false;
    };
  }, [src, ready, plan, index, which, boxes, paper, s]);

  const run = async () => {
    const ac = new AbortController();
    abort.current = ac;
    setExportState({ running: true, done: 0, total: plan.sheets.length * 2 });
    try {
      /* 剛放進來、還在讀的 PDF 先換上（沒有時不等；等的時候按「取消」立刻結束；2026-12-10） */
      const wait = imageSavesToWait();
      const done = wait ? await abortable(wait, ac.signal) : true;
      throwIfAborted(ac.signal);
      if (!done) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
      const r = await exportBooklet(docNow(), {
        signal: ac.signal,
        onProgress: (done, total) => {
          /* 已經結束（或換成下一次匯出）的進度不再改匯出區 */
          if (abort.current === ac) setExportState({ running: true, done, total });
        },
      });
      savePdf(r.bytes, r.fileName);
      toast({ title: S.exported, description: r.fileName, tone: 'success' });
    } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      if (isAbortError(e, ac.signal)) toast({ title: S.exportCanceled });
      else if (e instanceof MissingImagesError)
        toast({ title: S.exportFailed, description: S.pdfMissing, tone: 'danger' });
      else if (code === 'encrypted')
        toast({ title: S.exportFailed, description: S.pdfEncrypted, tone: 'danger' });
      else if (code === 'broken')
        toast({ title: S.exportFailed, description: S.pdfBroken, tone: 'danger' });
      else
        toast({
          title: S.exportFailed,
          description: String((e as Error)?.message ?? e),
          tone: 'danger',
        });
    } finally {
      abort.current = null;
      setExportState({ running: false, done: 0, total: 0 });
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SheetNav
        index={index}
        total={plan.sheets.length}
        onChange={(i) => setView({ bookletSheet: Math.max(0, i) })}
      >
        <Segmented
          aria-label={S.side}
          size="sm"
          value={which}
          onValueChange={(v) => setView({ bookletSide: v })}
          options={[
            { value: 'outer', label: S.bookletSides.outer },
            { value: 'inner', label: S.bookletSides.inner },
          ]}
        />
      </SheetNav>
      <Stage
        width={Math.round(paper.w * PX_PER_MM)}
        height={Math.round(paper.h * PX_PER_MM)}
        backgrounds={[]}
        aria-label={S.previewLabel}
      >
        <canvas
          ref={canvas}
          className="block size-full bg-white shadow-1"
          data-testid="booklet-canvas"
          data-sheet={index}
          data-side={which}
        />
      </Stage>
      {!src ? <p className="m-0 text-muted text-sm">{S.emptyBooklet}</p> : null}
      {src && rt.pdfError ? <Notice tone="danger">{rt.pdfError}</Notice> : null}
      {ready ? (
        <p className="m-0 text-sm" data-testid="booklet-summary">
          {S.summary(plan.pages, plan.blanks, plan.sheets.length, plan.sections)}
        </p>
      ) : null}
      {ready ? (
        <OrderTable plan={plan} current={index} onPick={(i) => setView({ bookletSheet: i })} />
      ) : null}
      <ExportBar
        label={S.exportPdf}
        state={exportState}
        onExport={() => void run()}
        onCancel={() => abort.current?.abort()}
        disabled={!ready}
        note={ready ? S.bookletPrintHint : undefined}
      />
    </div>
  );
}
