/**
 * 匯出（規格 3.7）：PNG（倍率 1／2／3，預設 2 倍；透明的地方保留透明）、清單裡全部（每張一個 PNG，可以打包成 ZIP）、
 * 複製到剪貼簿。先等字型與圖片載好再畫。
 * 2026-12-07（規格 F67、F71～F73）：狀態（發現時、UV、解讀後）、散開、現場桌面；證據包 ZIP、碎片 ZIP、GM 用文字。
 * 沒用到這些時（發現時、沒有桌面），輸出和以前逐位元組相同。
 */

import { loadAssetBitmaps } from '@/core/assets';
import {
  abortError as aborted,
  type ProgressFn,
  progressRange,
  throwIfAborted,
} from '@/core/encode/cancel';
import { yieldToEventLoop } from '@/core/encode/frames';
import { encodePng } from '@/core/encode/png';
import { safeFileName, uniqueFileName, zipFiles } from '@/core/files';
import type { SentCard } from '@/core/handoff/cards';
import { canvasToBlob } from '@/core/image';
import type { ExportBatchOutput, ExportOutput } from '@/ui';
import { MARK_UV_ONLY, tearActive, type ViewState } from './evidence';
import { loadFonts } from './fonts';
import { gmText } from './gmtext';
import { type Handout, handoutAssetIds, handoutName } from './model';
import { fontNeeds } from './render';
import { piecesInSteps, renderView } from './render/compose';
import type { PaintEnv } from './render/painter';
import { assets } from './store';
import { S } from './strings';

export interface ExportView {
  state: ViewState;
  /** 撕碎時散開 */
  scatter: boolean;
}

/** 預設：發現時、合起來（＝以前的匯出） */
export const FOUND_VIEW: ExportView = { state: 'found', scatter: false };

/** 這張要的圖與字型載好，回傳畫圖用的 env */
async function prepare(h: Handout, scale: number, state: ViewState): Promise<PaintEnv> {
  await loadFonts(fontNeeds(h)).catch(() => false);
  const bitmaps = await loadAssetBitmaps(assets, handoutAssetIds(h));
  return {
    scale,
    image: h.image ? (bitmaps.get(h.image.id) ?? null) : null,
    bgImage: h.bg.image ? (bitmaps.get(h.bg.image.id) ?? null) : null,
    qrIcon: h.qr?.icon ? (bitmaps.get(h.qr.icon.id) ?? null) : null,
    state,
    /* 1.5 倍（2026-12-07 補充）：整塊貼上的東西對齊輸出的像素 */
    ...(Number.isInteger(scale) ? {} : { pixelSnap: true }),
  };
}

/** 畫成 PNG（狀態、散開；有現場桌面時帶桌面） */
export async function renderPng(
  h: Handout,
  scale: number,
  view: ExportView = FOUND_VIEW,
): Promise<{ blob: Blob; width: number; height: number }> {
  const env = await prepare(h, scale, view.state);
  const { canvas } = renderView(h, env, { scatter: view.scatter, desk: true });
  const blob = await canvasToBlob(canvas, 'image/png');
  return { blob, width: canvas.width, height: canvas.height };
}

/** 一張的檔名主體（標題；沒有標題時「線索道具」） */
export const baseName = (h: Handout): string =>
  safeFileName(handoutName(h), { fallback: S.fileBase, maxLength: 60 });

/** 這一張的檔名：發現時「名稱.png」（同以前），其他狀態加「_UV」「_解讀後」，散開再加「_散開」 */
export const viewFileName = (h: Handout, view: ExportView): string =>
  `${baseName(h)}${S.fileState[view.state]}${view.scatter && tearActive(h.tear) ? S.fileScatter : ''}.png`;

/** 一張 */
export async function exportOne(
  h: Handout,
  scale: number,
  view: ExportView = FOUND_VIEW,
): Promise<ExportOutput> {
  const r = await renderPng(h, scale, view);
  return { blob: r.blob, fileName: viewFileName(h, view), width: r.width, height: r.height };
}

/** 清單裡全部：檔名前面加兩位數的序號（01_標題.png），重名時加 _2 */
export async function exportAll(
  list: readonly Handout[],
  scale: number,
  {
    signal,
    onProgress,
  }: { signal: AbortSignal; onProgress: (ratio: number, label?: string) => void },
): Promise<ExportBatchOutput> {
  const files: ExportOutput[] = [];
  const used = new Set<string>();
  const digits = Math.max(2, String(list.length).length);
  for (let i = 0; i < list.length; i++) {
    if (signal.aborted) throw aborted();
    onProgress(i / list.length, S.rendering(i + 1, list.length));
    const h = list[i];
    const r = await renderPng(h, scale);
    const name = uniqueFileName(`${String(i + 1).padStart(digits, '0')}_${baseName(h)}.png`, used);
    files.push({ blob: r.blob, fileName: name, width: r.width, height: r.height });
  }
  if (signal.aborted) throw aborted();
  onProgress(1);
  return { files, zipName: S.zipName };
}

/** 清單裡全部（發現時的樣子），給「卡牌與小冊子列印」 */
export async function handoutsToPrint(list: readonly Handout[]): Promise<SentCard[]> {
  const out: SentCard[] = [];
  for (const h of list) out.push({ name: baseName(h), front: (await renderPng(h, 2)).blob });
  return out;
}

/* ---------- 碎片、證據包（2026-12-07） ---------- */

/** 這一張有 UV 下才看得到的東西嗎（證據包要不要加 UV） */
export const hasUvMarks = (h: Handout): boolean =>
  (h.marks ?? []).some((m) => MARK_UV_ONLY.has(m.kind) || (m.kind === 'blood' && m.wiped));

export interface PieceFile {
  name: string;
  bytes: Uint8Array;
}

/** 碎片位置清單（`碎片位置.json`）：整張的大小與每片裁切後的位置，都是輸出像素 */
export interface PiecesInfo {
  width: number;
  height: number;
  scale: number;
  state: ViewState;
  pieces: { file: string; x: number; y: number; width: number; height: number }[];
}

/** 匯出的取消與進度（碎片、證據包；2026-12-07 修正輪） */
export interface ExportControl {
  signal?: AbortSignal;
  onProgress?: ProgressFn;
}

/**
 * 碎片：每片一個透明 PNG（裁掉空白、不旋轉、不帶桌面）＋位置清單。PNG 直接從整張讀出來的像素編碼
 * （不經過畫布：畫布存的是預乘的顏色，半透明的像素放回畫布再讀出來會差 1），拼回去和整張的 PNG 逐像素相同。
 * 大張時要好幾秒：分成「畫整張 → 切開 → 一片一片存」，每一步回報進度（0～1）、檢查取消。
 */
export async function renderPieces(
  h: Handout,
  scale: number,
  state: ViewState,
  prefix = '',
  ctl: ExportControl = {},
): Promise<{ files: PieceFile[]; info: PiecesInfo }> {
  const { signal } = ctl;
  const report = progressRange(ctl.onProgress, 0, 1);
  report(0, S.progressPrepare);
  const env = await prepare(h, scale, state);
  throwIfAborted(signal);
  report(0.04, S.progressDraw);
  await yieldToEventLoop();
  const { canvas } = renderView(h, env, { scatter: false, desk: false });
  throwIfAborted(signal);
  const pieces = await piecesInSteps(h, canvas, scale, {
    signal,
    onProgress: progressRange(report, 0.12, 0.4),
    label: S.renderingPieces,
  });
  const digits = Math.max(2, String(pieces.length).length);
  const files: PieceFile[] = [];
  const info: PiecesInfo = { width: canvas.width, height: canvas.height, scale, state, pieces: [] };
  for (const [i, p] of pieces.entries()) {
    throwIfAborted(signal);
    report(0.4 + (0.6 * i) / pieces.length, S.progressPiece(i + 1, pieces.length));
    const name = S.pieceFile(String(i + 1).padStart(digits, '0'));
    const bytes = await encodePng(p.data, p.width, p.height);
    files.push({ name: `${prefix}${name}`, bytes: new Uint8Array(bytes) });
    info.pieces.push({ file: name, x: p.x, y: p.y, width: p.width, height: p.height });
  }
  throwIfAborted(signal);
  report(1);
  return { files, info };
}

const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

/** 碎片 ZIP（VTT 用） */
export async function exportPieces(
  h: Handout,
  scale: number,
  state: ViewState,
  ctl: ExportControl = {},
): Promise<ExportOutput> {
  const { files, info } = await renderPieces(h, scale, state, '', {
    signal: ctl.signal,
    onProgress: progressRange(ctl.onProgress, 0, 0.97),
  });
  ctl.onProgress?.(0.97, S.progressZip);
  await yieldToEventLoop();
  throwIfAborted(ctl.signal);
  const zip = zipFiles(
    [
      ...files.map((f) => ({ name: f.name, data: f.bytes })),
      { name: S.piecesJson, data: json(info) },
    ],
    { level: 0 },
  );
  ctl.onProgress?.(1);
  return {
    blob: new Blob([zip], { type: 'application/zip' }),
    fileName: `${baseName(h)}${S.filePieces}${S.fileState[state]}.zip`,
    width: info.width,
    height: info.height,
    details: [{ label: S.secTear, value: S.tearPieces(info.pieces.length) }],
  };
}

/** 證據包要含哪些（2026-12-07 補充：匯出區的勾選；發現時與解讀後一定含） */
export interface PackOptions {
  /** UV・魯米諾版（這一張有 UV 才看得到的東西時） */
  uv: boolean;
  /** GM 用文字 */
  gm: boolean;
  /** 碎片（撕碎時） */
  pieces: boolean;
}

/** 證據包：發現時＋解讀後（＋UV）的 PNG、碎片、GM 用文字；沒有勾的不放（預設全勾＝以前的證據包） */
export async function exportPack(
  h: Handout,
  scale: number,
  {
    signal,
    onProgress,
  }: { signal: AbortSignal; onProgress: (ratio: number, label?: string) => void },
  parts: PackOptions = { uv: true, gm: true, pieces: true },
): Promise<ExportOutput> {
  const states: ViewState[] =
    parts.uv && hasUvMarks(h) ? ['found', 'decoded', 'uv'] : ['found', 'decoded'];
  const entries: { name: string; data: Uint8Array | string }[] = [];
  const base = baseName(h);
  let size = { width: 0, height: 0 };
  /* 進度：每個狀態一份，碎片佔三份（切開與存檔比畫一張久） */
  const torn = parts.pieces && tearActive(h.tear);
  const total = states.length + (torn ? 3 : 0);
  for (const [i, st] of states.entries()) {
    if (signal.aborted) throw aborted();
    onProgress(i / total, S.progressState(S.views[st], i + 1, states.length));
    await yieldToEventLoop();
    const r = await renderPng(h, scale, { state: st, scatter: false });
    if (!size.width) size = { width: r.width, height: r.height };
    entries.push({
      name: `${base}_${S.packState[st]}.png`,
      data: new Uint8Array(await r.blob.arrayBuffer()),
    });
  }
  if (torn) {
    if (signal.aborted) throw aborted();
    const { files, info } = await renderPieces(h, scale, 'found', `${S.piecesDir}/`, {
      signal,
      onProgress: progressRange(onProgress, states.length / total, 0.98),
    });
    for (const f of files) entries.push({ name: f.name, data: f.bytes });
    entries.push({ name: `${S.piecesDir}/${S.piecesJson}`, data: json(info) });
  }
  if (parts.gm) entries.push({ name: S.gmFile, data: gmText(h) });
  if (signal.aborted) throw aborted();
  onProgress(0.98, S.progressZip);
  await yieldToEventLoop();
  if (signal.aborted) throw aborted();
  const zip = zipFiles(entries, { level: 0 });
  onProgress(1);
  return {
    blob: new Blob([zip], { type: 'application/zip' }),
    fileName: `${base}${S.filePack}.zip`,
    width: size.width,
    height: size.height,
  };
}
