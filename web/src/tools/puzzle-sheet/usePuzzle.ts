/**
 * 目前的題目（規格 F03）：設定變了就在 Worker 重做，做好之前保留上一張；連續改設定時只做最新的一份
 * （還在算的舊的直接停掉）。開不了 Worker 時在主執行緒做，先讓畫面顯示「正在產生」。
 */
import { useEffect, useMemo, useState } from 'react';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { type MakeRequest, makePuzzle, type Puzzle, requestOf } from './make';
import type { Doc } from './model';
import type { PuzzleWorkerApi } from './puzzle.worker';

let handle: WorkerHandle<PuzzleWorkerApi> | null = null;
let running = false;
let broken = false;

function spawn(): WorkerHandle<PuzzleWorkerApi> | null {
  if (broken || !canUseWorker()) return null;
  try {
    return wrapWorker<PuzzleWorkerApi>(
      new Worker(new URL('./puzzle.worker.ts', import.meta.url), { type: 'module' }),
    );
  } catch {
    broken = true;
    return null;
  }
}

/** 做一張；前一張還沒做完時放棄它（回傳的 promise 不會結束，由呼叫端不理它） */
async function make(q: MakeRequest): Promise<Puzzle | null> {
  if (running) {
    handle?.terminate();
    handle = null;
    running = false;
  }
  handle ??= spawn();
  if (handle) {
    const mine = handle;
    running = true;
    try {
      const p = await mine.api.make(q);
      if (handle === mine) running = false;
      return p as Puzzle | null;
    } catch {
      /* Worker 載入失敗（或被新的一份停掉）：這一份改在主執行緒做；結果不需要時呼叫端會丟掉 */
      if (handle !== mine) throw new Error('stopped');
      running = false;
      handle = null;
      broken = true;
    }
  }
  await new Promise((r) => setTimeout(r, 30));
  return makePuzzle(q);
}

const cache = new Map<string, Puzzle | null>();
function remember(key: string, p: Puzzle | null): void {
  cache.set(key, p);
  if (cache.size > 40) cache.delete(cache.keys().next().value as string);
}

/** 匯出用：目前這份設定的題目（已經做好的直接拿） */
export async function puzzleOf(d: Doc): Promise<Puzzle | null> {
  const q = requestOf(d);
  const key = JSON.stringify(q);
  const have = cache.get(key);
  if (have !== undefined) return have;
  const p = makePuzzle(q);
  remember(key, p);
  return p;
}

export interface PuzzleState {
  /** 畫面上的題目（重做中時是上一張；換了一種謎題、還沒做好時 null） */
  puzzle: Puzzle | null;
  /** 正在做新的 */
  pending: boolean;
}

export function usePuzzle(d: Doc): PuzzleState {
  /* 只有影響題目的設定變了才重做 */
  const key = useMemo(() => JSON.stringify(requestOf(d)), [d]);
  const [done, setDone] = useState<{ key: string; puzzle: Puzzle | null } | null>(null);
  const ready = cache.has(key);
  useEffect(() => {
    if (cache.has(key)) {
      setDone({ key, puzzle: cache.get(key) ?? null });
      return;
    }
    let live = true;
    /* 打字、拖滑桿時等一下再做 */
    const timer = setTimeout(() => {
      make(JSON.parse(key) as MakeRequest)
        .then((p) => {
          remember(key, p);
          if (live) setDone({ key, puzzle: p });
        })
        .catch(() => undefined);
    }, 120);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key]);
  if (ready) return { puzzle: cache.get(key) ?? null, pending: false };
  const last = done?.puzzle ?? null;
  return { puzzle: last?.kind === d.kind ? last : null, pending: true };
}
