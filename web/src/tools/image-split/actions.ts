/**
 * 動作（瀏覽器）：放進圖片、從資產庫讀回原圖、切割與取消、下載（ZIP、房間 ZIP、單塊）。
 */

import { errorText } from '@/core/diagnostics';
import { abortError, isAbortError } from '@/core/encode';
import { downloadBytes, zipFiles } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import { MAX_PASSES, type PlacedTile, placeTiles } from './grid';
import { hexRgb, INPUT_MAX_BYTES, MAX_TILES, type SplitImageRef } from './model';
import type { Plan } from './plan';
import { openPool, readSourceOffThread } from './pool';
import { buildSplitRoomZip } from './room';
import { runSplit, SplitError, type SplitTile } from './run';
import { SourceError, type SourceImage, scaleSource, totalMs } from './source';
import { assets, setImage, splitNow, useRun, useSource } from './store';
import { S } from './strings';
import { listFileName, positionsText, roomZipFileName, tileFileName, zipFileName } from './text';

export type Notify = (n: {
  title: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}) => void;

/* ---------- 圖片 ---------- */

function sourceMessage(e: unknown, name: string): string {
  if (e instanceof SourceError) {
    if (e.code === 'not-image') return S.notImage(name);
    if (e.code === 'svg') return S.svgNot(name);
    if (e.code === 'file-size') return S.fileTooBig(name, INPUT_MAX_BYTES);
    if (e.code === 'too-large' && e.problem) return S.tooLarge(name, e.problem);
  }
  return S.decodeError(name);
}

export function imageRef(
  id: string,
  file: { name: string; size: number },
  src: SourceImage,
): SplitImageRef {
  return {
    id,
    name: file.name,
    width: src.width,
    height: src.height,
    kind: src.kind,
    animated: src.animated,
    frames: src.frames.length,
    durationMs: totalMs(src),
    bytes: file.size,
    lossless: src.lossless,
  };
}

let loadToken = 0;

/**
 * 放進圖片（第一張）：先解碼確認，再存進資產庫、換上（一步復原）。失敗時原本的圖片不變。
 * 選檔、拖放、貼上都走這裡：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */
export function loadImageFile(files: File[], notify: Notify): Promise<void> {
  return pageImageSaves().track(loadImageFileNow(files, notify));
}

async function loadImageFileNow(files: File[], notify: Notify): Promise<void> {
  const file = files[0];
  if (!file) return;
  if (files.length > 1) notify({ title: S.onlyFirst(file.name), tone: 'info' });
  /* 讀的時候又放進另一張：只用最後放進來的那張 */
  const token = ++loadToken;
  const done = () => {
    if (token === loadToken) useSource.setState({ pending: null });
  };
  let src: SourceImage;
  useSource.setState({ pending: file.name });
  try {
    src = await readSourceOffThread(file, INPUT_MAX_BYTES);
  } catch (e) {
    done();
    if (token === loadToken) notify({ title: sourceMessage(e, file.name), tone: 'danger' });
    return;
  }
  if (token !== loadToken) return;
  const added = await assets.add(file).finally(done);
  if (token !== loadToken) return;
  useSource.setState({ id: added.id, status: 'ready', source: src });
  setImage(imageRef(added.id, file, src));
  if (!added.persisted) notify({ title: S.imageNotSaved, tone: 'warning' });
}

let loading: string | null = null;

/** 目前的圖片還沒解碼（重新整理、復原、開專案檔之後）：從資產庫讀回來 */
export async function ensureSource(image: SplitImageRef | null): Promise<void> {
  const cur = useSource.getState();
  if (!image) {
    if (cur.id !== null) useSource.setState({ id: null, status: 'none', source: null });
    return;
  }
  if (cur.id === image.id && cur.status !== 'none') return;
  if (loading === image.id) return;
  loading = image.id;
  useSource.setState({ id: image.id, status: 'loading', source: null });
  try {
    const blob = await assets.get(image.id);
    if (useSource.getState().id !== image.id) return;
    if (!blob) {
      useSource.setState({ status: 'missing' });
      return;
    }
    const src = await readSourceOffThread(blob, INPUT_MAX_BYTES);
    if (useSource.getState().id === image.id) useSource.setState({ status: 'ready', source: src });
  } catch {
    if (useSource.getState().id === image.id) useSource.setState({ status: 'error' });
  } finally {
    if (loading === image.id) loading = null;
  }
}

/* ---------- 切割 ---------- */

let controller: AbortController | null = null;
let runningKey: string | null = null;

/** 切割中的設定（和目前的不同時取消） */
export const runningPlanKey = (): string | null => runningKey;

export function cancelSplit(): void {
  controller?.abort();
}

export async function startSplit(plan: Plan): Promise<void> {
  const src = useSource.getState();
  if (!plan.ready || src.status !== 'ready' || !src.source || src.id !== plan.image.id) return;
  controller?.abort();
  const ac = new AbortController();
  controller = ac;
  runningKey = plan.key;
  useRun.setState({ status: 'running', progress: null, result: null, error: null, selected: null });
  const pool = openPool();
  try {
    const scaled = await scaleSource(src.source, plan.scaled, ac.signal);
    if (ac.signal.aborted) throw abortError();
    const res = await runSplit({
      src: scaled,
      grid: plan.input,
      format: plan.format,
      background: hexRgb(splitNow().settings.output.background),
      limit: plan.limit,
      pool,
      signal: ac.signal,
      onProgress: (p) => {
        if (controller === ac) useRun.setState({ progress: p });
      },
    });
    if (controller !== ac) return;
    useRun.setState({
      status: 'done',
      progress: null,
      result: { ...res, key: plan.key, imageId: plan.image.id },
    });
  } catch (e) {
    if (controller !== ac) return;
    if (isAbortError(e, ac.signal)) {
      useRun.setState({ status: 'cancelled', progress: null });
    } else if (e instanceof SplitError) {
      useRun.setState({
        status: 'error',
        progress: null,
        error:
          e.code === 'too-many'
            ? S.splitFailed['too-many'](MAX_TILES)
            : e.code === 'passes'
              ? S.splitFailed.passes(MAX_PASSES)
              : S.splitFailed.impossible(),
      });
    } else {
      useRun.setState({
        status: 'error',
        progress: null,
        error: `${S.splitError}：${errorText(e)}`,
      });
    }
  } finally {
    pool.close();
    if (controller === ac) {
      controller = null;
      runningKey = null;
    }
  }
}

/** 設定或圖片改了：進行中的切割停下來、舊結果標成失效（畫面依 key 判斷） */
export function onPlanChanged(key: string | null, imageId: string | null): void {
  if (runningKey && runningKey !== key) {
    controller?.abort();
    controller = null;
    runningKey = null;
    useRun.setState({ status: 'idle', progress: null });
  }
  /* 換了圖片（或拿掉）：舊圖的結果、錯誤直接清掉（不顯示「設定改了」） */
  if (imageId !== lastImageId) {
    lastImageId = imageId;
    const r = useRun.getState();
    if (r.status !== 'running' && (r.result?.imageId !== imageId || r.status !== 'done'))
      useRun.setState({ status: 'idle', result: null, error: null, selected: null });
  }
}

let lastImageId: string | null | undefined;

/* ---------- 結果與下載 ---------- */

export interface ResultTile extends PlacedTile {
  bytes: Uint8Array<ArrayBuffer>;
  fileName: string;
}

/** 結果的每一塊：位置照目前的設定（位置、檔名開頭改了不必重切） */
export function resultTiles(plan: Plan, tiles: readonly SplitTile[]): ResultTile[] {
  const placed = placeTiles(tiles, plan.cellPx, plan.origin);
  return placed.map((t, i) => ({
    ...t,
    bytes: tiles[i].bytes,
    fileName: tileFileName(plan.prefix, i, tiles.length, plan.format.ext),
  }));
}

export function listText(
  plan: Plan,
  result: {
    grid: {
      x: { per: number; count: number; total: number };
      y: { per: number; count: number; total: number };
    };
    initial: { x: { count: number }; y: { count: number } };
  },
  tiles: readonly ResultTile[],
): string {
  return positionsText({
    imageName: plan.image.name,
    source: { width: plan.image.width, height: plan.image.height },
    scaled: plan.scaled,
    total: { width: result.grid.x.total, height: result.grid.y.total },
    cellPx: plan.cellPx,
    rows: result.grid.y.count,
    cols: result.grid.x.count,
    limit: { width: plan.input.maxWidth, height: plan.input.maxHeight, kb: plan.limit / 1000 },
    refined:
      result.grid.x.count !== result.initial.x.count ||
      result.grid.y.count !== result.initial.y.count,
    step: {
      x: (result.grid.x.per * plan.input.unit) / plan.cellPx,
      y: (result.grid.y.per * plan.input.unit) / plan.cellPx,
    },
    tiles,
  });
}

export function downloadZip(
  plan: Plan,
  tiles: readonly ResultTile[],
  text: string,
  notify: Notify,
): void {
  try {
    const bytes = zipFiles([
      ...tiles.map((t) => ({ name: t.fileName, data: t.bytes, level: 0 as const })),
      { name: listFileName(plan.prefix), data: text },
    ]);
    downloadBytes(bytes, zipFileName(plan.prefix), 'application/zip');
  } catch (e) {
    notify({ title: `${S.zipFailed}：${errorText(e)}`, tone: 'danger' });
  }
}

export async function downloadRoomZip(
  plan: Plan,
  tiles: readonly ResultTile[],
  notify: Notify,
): Promise<void> {
  try {
    const built = await buildSplitRoomZip({
      kind: splitNow().settings.room.kind,
      name: plan.prefix,
      tiles: tiles.map((t) => ({ ...t, mime: plan.format.mime })),
      origin: plan.origin,
      totalCells: plan.totalCells,
    });
    downloadBytes(built.bytes, roomZipFileName(plan.prefix), 'application/zip');
  } catch (e) {
    notify({ title: `${S.zipFailed}：${errorText(e)}`, tone: 'danger' });
  }
}

export function downloadTile(plan: Plan, t: ResultTile): void {
  downloadBytes(t.bytes, t.fileName, plan.format.mime);
}
