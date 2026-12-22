/**
 * 輸出（規格 F60～F64）：PNG、整組 ZIP、列印的頁面、清單的文字。每一種都先做出 Edition，之後只看 Edition。
 */
import { loadAssetBitmaps } from '@/core/assets';
import {
  copyText,
  downloadText,
  safeFileName,
  uniqueFileName,
  type ZipEntry,
  zipFiles,
} from '@/core/files';
import { escapeHtml } from '@/core/html';
import { canvasToBlob, type DrawableImage } from '@/core/image';
import { PAPER_SIZES, printPages } from '@/core/paged';
import { imageSavesToWait } from '@/core/storage';
import { getTool, hrefToTool } from '@/registry';
import type { ExportBatchOutput, ExportContext, ExportOutput } from '@/ui';
import { canvasMeasurer, drawPage, drawSheet } from './draw/page';
import { type Measure, type PagePlan, planPage } from './draw/plan';
import { type Audience, type Edition, editionOf, hasPlaces } from './edition';
import { ensureMapFonts } from './fonts';
import { type Box, grow } from './geometry';
import { assets } from './images';
import {
  buildListing,
  listingForEditor,
  listingMarkdown,
  listingText,
  pageListHtml,
  pageTitle,
} from './listing';
import { type Doc, docImageIds, type Look, type Page } from './model';
import type { ExportFormatId, ListFormat } from './store';
import { S } from './strings';

/** 有東西的地方外面留多寬 */
const CROP_PAD = 40;

export interface PngOptions {
  scale: number;
  clear: boolean;
  crop: 'content' | 'sheet';
}

/** 匯出的範圍（紙上的 px；整數） */
export function cropOf(plan: PagePlan, crop: PngOptions['crop']): Box {
  const { page } = plan;
  if (crop === 'sheet' || !plan.box) return { x: 0, y: 0, w: page.w, h: page.h };
  const b = grow(plan.box, CROP_PAD);
  const x = Math.floor(b.x);
  const y = Math.floor(b.y);
  return { x, y, w: Math.ceil(b.x + b.w) - x, h: Math.ceil(b.y + b.h) - y };
}

/** 一頁匯出的大小（px，1 倍） */
export function exportSize(ed: Edition, page: Page, crop: PngOptions['crop'], measure: Measure) {
  const b = cropOf(planPage(ed, page, measure, { titleAbove: crop === 'content' }), crop);
  return { width: b.w, height: b.h };
}

/** 畫一頁到新的畫布 */
export function renderPage(
  ed: Edition,
  page: Page,
  o: PngOptions,
  images: ReadonlyMap<string, DrawableImage>,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const plan = planPage(ed, page, canvasMeasurer(ctx, ed.look), {
    titleAbove: o.crop === 'content',
  });
  const b = cropOf(plan, o.crop);
  canvas.width = Math.round(b.w * o.scale);
  canvas.height = Math.round(b.h * o.scale);
  ctx.scale(o.scale, o.scale);
  if (!o.clear) drawSheet(ctx, ed.look, b.w, b.h, o.scale);
  ctx.translate(-b.x, -b.y);
  drawPage(ctx, ed.look, plan, { k: o.scale, ground: false, images });
  return canvas;
}

/** 匯出前：等還在存的圖、字型、背景圖 */
async function prepare(doc: Doc): Promise<ReadonlyMap<string, DrawableImage>> {
  const wait = imageSavesToWait();
  if (wait) await wait;
  await ensureMapFonts(doc);
  return loadAssetBitmaps(assets, docImageIds(doc));
}

/** 檔名的開頭：地圖標題（沒寫時「地點關係圖」） */
export const fileBase = (title: string): string =>
  safeFileName(title.trim() || S.files.fallback, { fallback: S.files.fallback });

const editionWord = (a: Audience) => (a === 'gm' ? S.files.gm : S.files.player);

/** 每一頁的檔名：只有一頁時不寫頁名；同名的頁自動加號碼。頁數、頁名都看這一版的（不會跳號） */
export function pageFileNames(ed: Edition): string[] {
  const base = `${fileBase(ed.title)}_${editionWord(ed.audience)}`;
  if (ed.pages.length === 1) return [`${base}.png`];
  const used = new Set<string>();
  return ed.pages.map((p, i) => {
    const name = uniqueFileName(safeFileName(`${base}_${pageTitle(p, i)}.png`), used);
    used.add(name);
    return name;
  });
}

async function pagePngs(
  ed: Edition,
  pages: readonly Page[],
  o: PngOptions,
  images: ReadonlyMap<string, DrawableImage>,
  ctx: ExportContext,
  from = 0,
  total = pages.length,
): Promise<ExportOutput[]> {
  const names = pageFileNames(ed);
  const out: ExportOutput[] = [];
  for (const page of pages) {
    ctx.signal.throwIfAborted();
    const i = ed.pages.indexOf(page);
    ctx.onProgress((from + out.length) / total, S.exports.drawing(pageTitle(page, i)));
    /* 讓進度先畫出來 */
    await new Promise((r) => setTimeout(r, 0));
    const canvas = renderPage(ed, page, o, images);
    const blob = await canvasToBlob(canvas, 'image/png');
    out.push({ blob, fileName: names[i], width: canvas.width, height: canvas.height });
  }
  return out;
}

export interface ExportRequest extends PngOptions {
  format: ExportFormatId;
  /** 全部的頁；false＝只有 pageId 那一頁 */
  all: boolean;
  pageId: string;
}

/** 清單、列印沒有東西時寫什麼：真的還沒有地點，還是都沒公開 */
export const noPlacesText = (doc: Doc): string =>
  hasPlaces(doc) ? S.list.emptyPublic : S.list.empty;

/** 清單的檔案：純文字與 Markdown */
function listFiles(ed: Edition): ExportOutput[] {
  const l = buildListing(ed);
  const base = `${fileBase(ed.title)}_${editionWord(ed.audience)}_${S.files.list}`;
  return [
    {
      blob: new Blob([listingText(l)], { type: 'text/plain;charset=utf-8' }),
      fileName: `${base}.txt`,
    },
    {
      blob: new Blob([listingMarkdown(l)], { type: 'text/markdown;charset=utf-8' }),
      fileName: `${base}.md`,
    },
  ];
}

export async function runExport(
  doc: Doc,
  req: ExportRequest,
  ctx: ExportContext,
): Promise<ExportOutput | ExportBatchOutput> {
  const images = await prepare(doc);
  if (req.format !== 'bundle') {
    const ed = editionOf(doc, req.format);
    const pages = req.all ? ed.pages : ed.pages.filter((p) => p.id === req.pageId);
    const files = await pagePngs(ed, pages, req, images, ctx);
    if (files.length === 1) return files[0];
    return { files, zipName: `${fileBase(doc.title)}_${editionWord(req.format)}` };
  }
  /* 整組：兩版各一個資料夾，玩家版那個可以整個給玩家 */
  const editions = (['player', 'gm'] as const).map((a) => editionOf(doc, a));
  const total = editions.reduce((n, e) => n + e.pages.length, 0);
  const entries: ZipEntry[] = [];
  let done = 0;
  for (const ed of editions) {
    if (!ed.pages.length) continue;
    const pngs = await pagePngs(ed, ed.pages, req, images, ctx, done, total);
    done += pngs.length;
    for (const f of [...pngs, ...listFiles(ed)])
      entries.push({
        name: `${editionWord(ed.audience)}/${f.fileName}`,
        data: new Uint8Array(await f.blob.arrayBuffer()),
      });
  }
  ctx.signal.throwIfAborted();
  ctx.onProgress(1, S.exports.zipping);
  const zip = zipFiles(entries);
  return {
    blob: new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' }),
    fileName: `${fileBase(doc.title)}.zip`,
  };
}

/* ---------- 列印 ---------- */

export interface PrintRequest {
  audience: Audience;
  plain: boolean;
  tall: boolean;
  list: boolean;
}

/** 省墨：白底線稿，顏色照線稿的配色 */
const plainLook = (look: Look): Look => ({
  ...look,
  style: 'line',
  palette: { ...look.palette, line: 'paper' },
  colors: {},
});

const PRINT_CSS = (tall: boolean, list: boolean) => `
*{box-sizing:border-box}
body{font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;font-size:10pt;line-height:1.6;color:#1a1a1a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h2{margin:0 0 3mm;font-size:15pt;line-height:1.3}
h2 small{margin-left:3mm;font-size:10pt;font-weight:400}
.map{display:block;margin:0 auto 5mm;max-width:100%;max-height:${tall ? (list ? 130 : 250) : list ? 105 : 172}mm}
.lead{margin:0 0 3mm}
.memo{color:#5c2018}
.memo b,.who b{margin-right:.6em;font-size:8.5pt}
.memo b{border:.3mm solid #8c3a2c;border-radius:1mm;padding:0 1mm}
.list{columns:${tall ? 2 : 3};column-gap:8mm}
.place{break-inside:avoid;margin:0 0 4mm}
.place h3{margin:0 0 1mm;font-size:11.5pt;line-height:1.4;border-bottom:.3mm solid #999}
.place h3 i{display:inline-block;min-width:1.6em;margin-right:.4em;padding:0 .3em;border-radius:3mm;background:#222;color:#fff;font-style:normal;font-size:9pt;text-align:center}
.place h3 small{font-size:8.5pt;font-weight:400;margin-left:.4em}
.place h3 em{display:inline-block;margin-left:.5em;padding:0 .4em;border:.3mm solid #777;border-radius:1mm;font-size:8pt;font-style:normal;font-weight:400}
.place p{margin:0 0 1mm}
.place ul{margin:0;padding:0;list-style:none;font-size:9.5pt}
.place li .memo{display:block;padding-left:1.4em;font-size:8.5pt}`;

/** 列印的每一頁：地圖一張，接著這一頁的清單 */
export async function printBody(
  doc: Doc,
  o: PrintRequest,
): Promise<{ title: string; css: string; pages: string[] }> {
  const images = await prepare(o.plain ? { ...doc, look: plainLook(doc.look) } : doc);
  const base = editionOf(doc, o.audience);
  const ed: Edition = o.plain ? { ...base, look: plainLook(base.look) } : base;
  const listing = buildListing(ed);
  const pages = ed.pages.map((page, i) => {
    /* 標題印在紙上（文字），圖裡不重複 */
    const quiet: Edition = { ...ed, look: { ...ed.look, heading: false } };
    const src = renderPage(
      quiet,
      page,
      { scale: 2, clear: false, crop: 'content' },
      images,
    ).toDataURL('image/png');
    const entry = listing.pages[i];
    const flags = entry.flags.length ? `（${entry.flags.join('，')}）` : '';
    const head = [listing.title, `${entry.name}${flags}`].filter(Boolean).map(escapeHtml);
    return [
      `<h2>${head[0]}${head[1] ? `<small>${head[1]}</small>` : ''}</h2>`,
      `<img class="map" alt="" src="${src}">`,
      o.list && entry.text ? `<p class="lead">${escapeHtml(entry.text)}</p>` : '',
      o.list && entry.memo
        ? `<p class="lead memo"><b>${S.list.memo}</b>${escapeHtml(entry.memo)}</p>`
        : '',
      o.list ? pageListHtml(entry) : '',
    ].join('');
  });
  return {
    title: `${fileBase(doc.title)}_${editionWord(o.audience)}`,
    css: PRINT_CSS(o.tall, o.list),
    pages,
  };
}

export async function printMap(doc: Doc, o: PrintRequest): Promise<void> {
  const body = await printBody(doc, o);
  const a4 = PAPER_SIZES.A4;
  await printPages({
    ...body,
    size: o.tall ? a4 : { ...a4, w: a4.h, h: a4.w },
    pageMargin: '12mm',
  });
}

/* ---------- 清單 ---------- */

export function listText(ed: Edition, format: ListFormat): string {
  const l = buildListing(ed);
  if (format === 'markdown') return listingMarkdown(l);
  return format === 'editor' ? listingForEditor(l) : listingText(l);
}

/** 下載清單；回傳檔名 */
export function downloadList(ed: Edition, format: ListFormat): string {
  const base = `${fileBase(ed.title)}_${editionWord(ed.audience)}_${S.files.list}`;
  const name = `${base}.${format === 'text' ? 'txt' : 'md'}`;
  downloadText(
    listText(ed, format),
    name,
    format === 'text' ? undefined : 'text/markdown;charset=utf-8',
  );
  return name;
}

/**
 * 複製給劇本排版台的 markdown、開新分頁。劇本排版台沒有收件（core/handoff）的入口，但它的文字欄會把貼上的 markdown
 * 讀成段落（scenario-editor F289），所以是「複製＋開啟」（規格 D9）。
 */
export async function sendToEditor(ed: Edition): Promise<'ok' | 'blocked' | 'failed'> {
  if (!(await copyText(listText(ed, 'editor')))) return 'failed';
  const tool = getTool('scenario-editor');
  if (!tool) return 'blocked';
  /* noopener 時 window.open 一律回傳 null，分不出有沒有被擋，所以自己切斷 opener */
  const w = window.open(hrefToTool(tool), '_blank');
  if (!w) return 'blocked';
  w.opener = null;
  return 'ok';
}
