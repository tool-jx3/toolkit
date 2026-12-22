/**
 * 目前的題目（規格 F03、F07）：設定變了就在 Worker 重做，做好之前保留上一張；連續改設定時只做最新的一份
 * （還在算的舊的直接停掉）。匯出、列印要用時等同一份 Worker 的結果，不在主執行緒重算。
 * 開不了 Worker 時才在主執行緒做，先讓畫面顯示「正在產生」。
 *
 * 做好的題目另外存一份在瀏覽器（saved.ts）；用舊的方法產生的題目照樣用，直到設定或題號改了。
 */
import { useEffect, useMemo, useState } from 'react';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import {
  KINDS,
  type MakeRequest,
  makePuzzle,
  type Puzzle,
  type PuzzleKind,
  requestOf,
} from './make';
import { type Doc, TOOL_ID } from './model';
import type { PuzzleWorkerApi } from './puzzle.worker';
import { oldPuzzles, packPuzzle, requestKey, type SavedPuzzles } from './saved';
import { useDoc } from './store';
import { S } from './strings';

/* ---------- 做好的題目 ---------- */

/** 設定與題號（JSON）→ 題目 */
const cache = new Map<string, Puzzle | null>();
/** 用舊的方法產生的（不會被擠掉） */
const olds = new Map<string, { puzzle: Puzzle; version: number }>();

const keyOf = (d: Doc): string => JSON.stringify(requestOf(d));
const has = (key: string): boolean => olds.has(key) || cache.has(key);
const get = (key: string): Puzzle | null => olds.get(key)?.puzzle ?? cache.get(key) ?? null;

function remember(key: string, p: Puzzle | null): void {
  cache.set(key, p);
  if (cache.size > 40) cache.delete(cache.keys().next().value as string);
}

/* ---------- 產生 ---------- */

let handle: WorkerHandle<PuzzleWorkerApi> | null = null;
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

/** 做到一半設定又改了 */
class StoppedError extends Error {
  override name = 'StoppedError';
}

interface Work {
  key: string;
  done: Promise<Puzzle | null>;
  stop: () => void;
}
let work: Work | null = null;

/** 做一張（已經有的直接拿；正在做同一張時等它；正在做別張時停掉那一張） */
function ask(key: string): Promise<Puzzle | null> {
  if (has(key)) return Promise.resolve(get(key));
  if (work?.key === key) return work.done;
  work?.stop();
  let stopped = false;
  let stop: () => void = () => undefined;
  const halted = new Promise<never>((_, reject) => {
    stop = () => {
      stopped = true;
      handle?.terminate();
      handle = null;
      reject(new StoppedError(S.preview.changed));
    };
  });
  const run = async (): Promise<Puzzle | null> => {
    const q = JSON.parse(key) as MakeRequest;
    handle ??= spawn();
    if (handle) {
      try {
        return (await handle.api.make(q)) as Puzzle | null;
      } catch (e) {
        if (stopped) throw e;
        /* Worker 載入失敗：以後都在主執行緒做 */
        handle = null;
        broken = true;
      }
    }
    await new Promise((r) => setTimeout(r, 30));
    if (stopped) throw new StoppedError(S.preview.changed);
    return makePuzzle(q);
  };
  const mine: Work = {
    key,
    stop,
    done: Promise.race([run(), halted]).then(
      (p) => {
        remember(key, p);
        if (work === mine) work = null;
        return p;
      },
      (e) => {
        if (work === mine) work = null;
        throw e;
      },
    ),
  };
  work = mine;
  return mine.done;
}

/** 匯出、列印用：這份設定的題目，還在做時等它做好 */
export const puzzleOf = (d: Doc): Promise<Puzzle | null> => ask(keyOf(d));

/* ---------- 存下來 ---------- */

const SAVED_KEY = `trpg-toolkit:${TOOL_ID}:puzzles`;

function readSaved(): SavedPuzzles {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** 記下畫面上這一張（自動儲存） */
function saveShown(key: string): void {
  const puzzle = get(key);
  if (!puzzle) return;
  const q = JSON.parse(key) as MakeRequest;
  try {
    const next = { ...readSaved(), [q.kind]: packPuzzle(q, puzzle, olds.get(key)?.version) };
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    /* 存不進去時，重新整理後照題號再做一次 */
  }
}

/** 專案檔要一起存的題目：四種裡已經做好、而且對得上目前設定的 */
export function puzzlesToSave(d: Doc): SavedPuzzles {
  const out: SavedPuzzles = {};
  const kept = readSaved();
  for (const kind of KINDS) {
    const q = requestOf({ ...d, kind });
    const key = JSON.stringify(q);
    const puzzle = get(key);
    if (puzzle) out[kind] = packPuzzle(q, puzzle, olds.get(key)?.version);
    else {
      const saved = kept[kind];
      if (saved && saved.key === requestKey(q)) out[kind] = saved;
    }
  }
  return out;
}

/** 開檔、開頁：存的題目是用別的版本產生、又對得上設定時，之後就用那一張 */
export function adoptPuzzles(raw: unknown, d: Doc): void {
  for (const { request, version, puzzle } of oldPuzzles(raw, d))
    olds.set(JSON.stringify(request), { puzzle, version });
}

adoptPuzzles(readSaved(), useDoc.getState().data);

/* ---------- 畫面 ---------- */

export interface PuzzleState {
  /** 畫面上的題目（重做中時是上一張；換了一種謎題、還沒做好時 null） */
  puzzle: Puzzle | null;
  /** 和這張題目一致的作業：重做中時題目的設定是上一張的，標題與外觀是現在的 */
  doc: Doc;
  /** 正在做新的 */
  pending: boolean;
  /** 用舊的方法產生的 */
  old: boolean;
}

/** 把做這張題目時的設定放回作業裡 */
function docFor(d: Doc, key: string): Doc {
  const q = JSON.parse(key) as MakeRequest;
  if (q.kind === 'words')
    return { ...d, seed: q.seed, words: { ...d.words, ...q.settings, list: q.list } };
  if (q.kind === 'maze') return { ...d, seed: q.seed, maze: { ...d.maze, ...q.settings } };
  if (q.kind === 'nonogram') return { ...d, nonogram: { ...d.nonogram, ...q.settings } };
  return { ...d, seed: q.seed, sudoku: { ...d.sudoku, ...q.settings } };
}

export function usePuzzle(d: Doc): PuzzleState {
  /* 只有影響題目的設定變了才重做 */
  const key = useMemo(() => keyOf(d), [d]);
  /* 各種謎題最後做好的那一張 */
  const [done, setDone] = useState<{ kind: PuzzleKind; key: string } | null>(null);
  const ready = has(key);
  useEffect(() => {
    const show = () => {
      saveShown(key);
      setDone({ kind: (JSON.parse(key) as MakeRequest).kind, key });
    };
    if (has(key)) {
      show();
      return;
    }
    let live = true;
    /* 打字、拖滑桿時等一下再做 */
    const timer = setTimeout(() => {
      ask(key)
        .then(() => {
          if (live) show();
        })
        .catch(() => undefined);
    }, 120);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key]);
  const shown = ready ? key : done?.kind === d.kind && has(done.key) ? done.key : null;
  const doc = useMemo(() => (shown && shown !== key ? docFor(d, shown) : d), [d, shown, key]);
  return {
    puzzle: shown ? get(shown) : null,
    doc,
    pending: !ready,
    old: !!shown && olds.has(shown),
  };
}
