/**
 * 卡牌的預覽：一張紙的正面或背面（和 PDF 同一份版面計畫，用縮小的圖畫在 canvas 上）＋換張紙＋下載 PDF。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { abortable, isAbortError, throwIfAborted } from '@/core/encode/cancel';
import { imageSavesToWait, PENDING_STALLED_NOTICE } from '@/core/storage';
import { Notice, Segmented, Stage, useToast } from '@/ui';
import { SampleCover } from '@/ui/SampleCover';
import { CardsPdfError } from './cardsPdf';
import { exportCards, MissingImagesError, savePdf } from './exporter';
import { chain, type Mat } from './geometry';
import {
  backMatrix,
  backPageMatrix,
  cardGrid,
  faceOptions,
  facePlan,
  frontMatrix,
  type Grid,
  perPage,
  type Segment,
  sheetPlans,
  sheetSegments,
  transformSegments,
} from './layout';
import { previewImage } from './media';
import { backOf, type CardsDoc, paperSize } from './model';
import { ExportBar, type ExportState, SheetNav } from './parts';
import { isFresh, loadSample } from './sample';
import samplePicture from './sample.webp';
import { docNow, setView, useDoc, useView } from './store';
import { S } from './strings';

/** 預覽：1 mm 幾 px（畫布本身再 ×2） */
export const PREVIEW_PX_PER_MM = 3;
const RES = 2;

interface DrawJob {
  doc: CardsDoc;
  grid: Grid;
  sheet: number;
  side: 'front' | 'back';
}

/** 畫一面；回傳畫不出來（圖不在）的張數 */
async function drawSide(
  canvas: HTMLCanvasElement,
  job: DrawJob,
  alive: () => boolean,
): Promise<number> {
  const { doc, grid: g, sheet, side } = job;
  const s = doc.settings;
  const page = paperSize(s.paper);
  const plans = sheetPlans(doc.cards, perPage(g));
  const plan = plans[sheet];
  const k = PREVIEW_PX_PER_MM * RES;
  const base: Mat = [k, 0, 0, k, 0, 0];
  const backPage =
    s.duplex === 'front' ? null : backPageMatrix(page.w, page.h, s.duplex, s.offsetX, s.offsetY);
  const fo = faceOptions(s);

  /* 先把這一面要用的圖都準備好，再一次畫完（不會一張一張閃） */
  const faces: { id: string; w: number; h: number; m: Mat }[] = [];
  plan?.slots.forEach((c, i) => {
    if (c === null) return;
    const card = doc.cards[c];
    const img = side === 'front' ? card.front : backOf(card, doc.back);
    if (!img) return;
    const m =
      side === 'front'
        ? frontMatrix(g, i, s.w, s.h)
        : backMatrix(g, i, s.w, s.h, backPage ?? [1, 0, 0, 1, 0, 0]);
    faces.push({ id: img.id, w: img.width, h: img.height, m });
  });
  const ids = [...new Set(faces.map((f) => f.id))];
  const loaded = new Map(
    await Promise.all(ids.map(async (id) => [id, await previewImage(id)] as const)),
  );
  if (!alive()) return 0;

  canvas.width = Math.round(page.w * k);
  canvas.height = Math.round(page.h * k);
  const ctx = canvas.getContext('2d');
  if (!ctx) return 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  let missing = 0;
  for (const f of faces) {
    const img = loaded.get(f.id);
    const outer = chain(base, f.m);
    if (!img) {
      missing++;
      ctx.save();
      ctx.setTransform(...outer);
      ctx.fillStyle = '#d0d0d0';
      ctx.fillRect(0, 0, s.w, s.h);
      ctx.strokeStyle = '#888888';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s.w, s.h);
      ctx.moveTo(s.w, 0);
      ctx.lineTo(0, s.h);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    const fx = img.width / f.w;
    const fy = img.height / f.h;
    for (const op of facePlan(f.w, f.h, fo)) {
      ctx.save();
      ctx.setTransform(...outer);
      ctx.beginPath();
      ctx.rect(op.clip.x, op.clip.y, op.clip.w, op.clip.h);
      ctx.clip();
      ctx.transform(...op.matrix);
      ctx.drawImage(img, op.src.x * fx, op.src.y * fy, op.src.w * fx, op.src.h * fy, 0, 0, 1, 1);
      ctx.restore();
    }
  }
  if (plan) {
    const occupied = plan.slots.flatMap((c, i) => (c === null ? [] : [i]));
    let marks: Segment[] = sheetSegments(g, s, occupied);
    if (side === 'back') marks = s.backMarks && backPage ? transformSegments(marks, backPage) : [];
    ctx.setTransform(...base);
    for (const kind of ['line', 'mark'] as const) {
      const list = marks.filter((m) => (kind === 'line' ? m.kind === 'line' : m.kind !== 'line'));
      if (!list.length) continue;
      ctx.beginPath();
      for (const m of list) {
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
      }
      ctx.strokeStyle = kind === 'line' ? '#999999' : '#000000';
      /* 預覽上至少 1 px */
      ctx.lineWidth = Math.max(1 / k, kind === 'line' ? 0.09 : 0.18);
      ctx.stroke();
    }
  }
  return missing;
}

export function CardsPreview() {
  const doc = useDoc((s) => s.data.cards);
  const fresh = useDoc((s) => isFresh(s.data));
  const sheet = useView((s) => s.data.cardsSheet);
  const sideSel = useView((s) => s.data.cardsSide);
  const s = doc.settings;
  const page = paperSize(s.paper);
  const grid = useMemo(() => cardGrid(s, paperSize(s.paper)), [s]);
  const sheets = grid ? sheetPlans(doc.cards, perPage(grid)).length : 0;
  const index = Math.min(sheet, Math.max(0, sheets - 1));
  const side = s.duplex === 'front' ? 'front' : sideSel;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [missing, setMissing] = useState(0);
  const [exportState, setExportState] = useState<ExportState>({
    running: false,
    done: 0,
    total: 0,
  });
  const abort = useRef<AbortController | null>(null);
  const toast = useToast();

  useEffect(() => {
    const c = canvas.current;
    if (!c || !grid) return;
    let alive = true;
    void drawSide(c, { doc, grid, sheet: index, side }, () => alive).then((m) => {
      if (alive) setMissing(m);
    });
    return () => {
      alive = false;
    };
  }, [doc, grid, index, side]);

  const pages = sheets * (s.duplex === 'front' ? 1 : 2);

  const run = async () => {
    const ac = new AbortController();
    abort.current = ac;
    setExportState({ running: true, done: 0, total: pages });
    try {
      /* 剛加進來、還在存的圖先寫進卡片清單（沒有時不等；等的時候按「取消」立刻結束；2026-12-10） */
      const wait = imageSavesToWait();
      const done = wait ? await abortable(wait, ac.signal) : true;
      throwIfAborted(ac.signal);
      if (!done) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
      const r = await exportCards(
        { ...docNow() },
        {
          signal: ac.signal,
          onProgress: (done, total) => {
            /* 已經結束（或換成下一次匯出）的進度不再改匯出區 */
            if (abort.current === ac) setExportState({ running: true, done, total });
          },
        },
      );
      savePdf(r.bytes, r.fileName);
      toast({ title: S.exported, description: r.fileName, tone: 'success' });
    } catch (e) {
      if (isAbortError(e, ac.signal)) toast({ title: S.exportCanceled });
      else if (e instanceof MissingImagesError)
        toast({ title: S.exportFailed, description: S.missingImages(e.count), tone: 'danger' });
      else if (e instanceof CardsPdfError)
        toast({
          title: S.exportFailed,
          description: e.code === 'no-fit' ? S.noFit : S.noCardsYet,
          tone: 'danger',
        });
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
        total={sheets}
        onChange={(i) => setView({ cardsSheet: Math.max(0, i) })}
      >
        {s.duplex !== 'front' ? (
          <Segmented
            aria-label={S.side}
            size="sm"
            value={side}
            onValueChange={(v) => setView({ cardsSide: v })}
            options={[
              { value: 'front', label: S.sides.front },
              { value: 'back', label: S.sides.back },
            ]}
          />
        ) : null}
      </SheetNav>
      <Stage
        width={Math.round(page.w * PREVIEW_PX_PER_MM)}
        height={Math.round(page.h * PREVIEW_PX_PER_MM)}
        backgrounds={[]}
        aria-label={S.previewLabel}
        cover={
          fresh ? (
            <SampleCover
              src={samplePicture}
              alt="九張人物卡排在一張 A4 上"
              note="這是範例，加了卡片就會收起來。"
              onUse={loadSample}
            />
          ) : null
        }
      >
        <canvas
          ref={canvas}
          className="block size-full bg-white"
          data-testid="cards-canvas"
          data-sheet={index}
          data-side={side}
        />
      </Stage>
      {!doc.cards.length ? <p className="m-0 text-muted text-sm">{S.emptyCards}</p> : null}
      {missing ? <Notice tone="warning">{S.missingImages(missing)}</Notice> : null}
      {!grid ? <Notice tone="warning">{S.noFit}</Notice> : null}
      <ExportBar
        label={S.exportPdf}
        state={exportState}
        onExport={() => void run()}
        onCancel={() => abort.current?.abort()}
        disabled={!grid || !doc.cards.length}
        note={pages ? `${S.exportPages(pages)}・${S.printHint}` : S.noCardsYet}
      />
    </div>
  );
}
