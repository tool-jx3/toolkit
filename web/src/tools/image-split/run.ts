/**
 * 切割（規格 F31、F32、3.3）：照格子編出每一塊；有塊不小於上限時整張圖換更細的格子重編，直到每一塊都小於上限。
 * 編碼交給 TilePool（Worker 或主執行緒）；這裡只決定格子、切出每一塊、收結果。不依賴 DOM（單元測試在 Node 跑）。
 */
import { abortError, throwIfAborted } from '@/core/encode';
import { WorkerFailedError } from '@/core/worker';
import type { TileJob } from './encodeTile';
import {
  type Grid,
  type GridInput,
  gridTiles,
  initialGrid,
  MAX_PASSES,
  nextGrid,
  type TileRect,
  type TileSize,
  tileCount,
} from './grid';
import { MAX_TILES, type ResolvedFormat } from './model';
import type { TilePool } from './pool';
import { cropTile, type SourceImage } from './source';

export interface RunInput {
  /** 縮放後的圖 */
  src: Pick<SourceImage, 'width' | 'height' | 'frames' | 'delays' | 'loops' | 'fractions'>;
  grid: GridInput;
  format: Pick<ResolvedFormat, 'format' | 'quality'>;
  background: [number, number, number];
  /** 位元組上限（每塊要小於這個值） */
  limit: number;
  pool: TilePool;
  signal?: AbortSignal;
  onProgress?: (p: RunProgress) => void;
  maxTiles?: number;
}

export interface RunProgress {
  /** 第幾輪（1 起算） */
  pass: number;
  done: number;
  total: number;
}

export interface SplitTile extends TileRect {
  bytes: Uint8Array<ArrayBuffer>;
}

export interface RunResult {
  grid: Grid;
  /** 依尺寸的切法（多切之前） */
  initial: Grid;
  tiles: SplitTile[];
  passes: number;
}

export class SplitError extends Error {
  constructor(
    readonly code: 'too-many' | 'passes' | 'impossible',
    /** 最後一輪最大的一塊（位元組，估計） */
    readonly largest = 0,
  ) {
    super(code);
    this.name = 'SplitError';
  }
}

/** 依序處理清單，同時最多 n 個；全部完成或第一個錯誤時結束 */
async function mapLimited<T, R>(
  list: readonly T[],
  n: number,
  fn: (item: T, i: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const out: R[] = new Array(list.length);
  let next = 0;
  let failed: unknown = null;
  const lane = async () => {
    while (next < list.length && !failed) {
      const i = next++;
      try {
        throwIfAborted(signal);
        out[i] = await fn(list[i], i);
      } catch (e) {
        failed ??= e;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, list.length)) }, lane));
  if (failed) throw failed;
  return out;
}

export async function runSplit(o: RunInput): Promise<RunResult> {
  const maxTiles = o.maxTiles ?? MAX_TILES;
  const initial = initialGrid(o.grid);
  if (tileCount(initial) > maxTiles) throw new SplitError('too-many');
  const job = (t: TileRect): TileJob => ({
    width: t.w,
    height: t.h,
    frames: cropTile(o.src, t),
    delays: o.src.delays,
    loops: o.src.loops,
    ...(o.src.fractions ? { fractions: o.src.fractions } : {}),
    format: o.format.format,
    quality: o.format.quality,
    background: o.background,
    limit: o.limit,
  });
  const encodeOne = async (t: TileRect) => {
    try {
      return await o.pool.encode(job(t), o.signal);
    } catch (e) {
      /* Worker 壞掉：影格已經交出去了，重切一次（池子之後改在主執行緒） */
      if (e instanceof WorkerFailedError) return o.pool.encode(job(t), o.signal);
      throw e;
    }
  };
  let grid = initial;
  let largest = 0;
  for (let pass = 1; pass <= MAX_PASSES; pass++) {
    const tiles = gridTiles(grid, o.grid.unit);
    let done = 0;
    o.onProgress?.({ pass, done, total: tiles.length });
    const results = await mapLimited(
      tiles,
      o.pool.size,
      async (t) => {
        const r = await encodeOne(t);
        done++;
        if (!o.signal?.aborted) o.onProgress?.({ pass, done, total: tiles.length });
        return r;
      },
      o.signal,
    );
    if (o.signal?.aborted) throw abortError();
    if (results.every((r) => r.ok)) {
      return {
        grid,
        initial,
        passes: pass,
        tiles: tiles.map((t, i) => {
          const r = results[i];
          if (!r.ok) throw new Error('unreachable');
          return { ...t, bytes: r.bytes };
        }),
      };
    }
    const sizes: TileSize[] = results.map((r, i) => ({
      pixels: tiles[i].w * tiles[i].h,
      bytes: r.ok ? r.bytes.length : r.size,
    }));
    largest = Math.max(...sizes.map((s) => s.bytes));
    const next = nextGrid(o.grid, grid, sizes, o.limit, maxTiles);
    if (!next) {
      /* 每塊只剩 1 個單位、再也切不細：impossible；否則是塊數到了上限 */
      const finest = grid.x.per === 1 && grid.y.per === 1;
      throw new SplitError(finest ? 'impossible' : 'too-many', largest);
    }
    grid = next;
  }
  throw new SplitError('passes', largest);
}
