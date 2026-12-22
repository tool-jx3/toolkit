/** 四種謎題的入口：設定 → 做好的題目（Worker 與主執行緒共用；不依賴瀏覽器） */

import { type MazePuzzle, type MazeSettings, makeMaze } from './maze';
import type { Doc } from './model';
import { makeNonogram, type NonogramPuzzle, type NonogramSettings } from './nonogram';
import { makeSudoku, type SudokuPuzzle, type SudokuSettings } from './sudoku';
import { makeWords, parseWords, type WordPuzzle, type WordSettings } from './wordsearch';

export type PuzzleKind = 'words' | 'maze' | 'nonogram' | 'sudoku';
export const KINDS: readonly PuzzleKind[] = ['words', 'maze', 'nonogram', 'sudoku'];

export type MakeRequest =
  | { kind: 'words'; seed: number; list: string; settings: WordSettings }
  | { kind: 'maze'; seed: number; settings: MazeSettings }
  | { kind: 'nonogram'; settings: NonogramSettings }
  | { kind: 'sudoku'; seed: number; settings: SudokuSettings };

export type Puzzle = WordPuzzle | MazePuzzle | NonogramPuzzle | SudokuPuzzle;

/** 還沒有內容（沒有詞、沒有塗任何一格）時 null */
export function makePuzzle(q: MakeRequest): Puzzle | null {
  switch (q.kind) {
    case 'words':
      return makeWords(parseWords(q.list, q.settings.upper).entries, q.settings, q.seed);
    case 'maze':
      return makeMaze(q.settings, q.seed);
    case 'nonogram':
      return makeNonogram(q.settings);
    default:
      return makeSudoku(q.settings, q.seed);
  }
}

/** 影響題目的設定（標題、外觀、詞表怎麼印等不影響，不會重新產生） */
export function requestOf(d: Doc): MakeRequest {
  switch (d.kind) {
    case 'words': {
      const { list, show: _show, ...settings } = d.words;
      return { kind: 'words', seed: d.seed, list, settings };
    }
    case 'maze': {
      const { startLabel: _s, goalLabel: _g, ...settings } = d.maze;
      return { kind: 'maze', seed: d.seed, settings };
    }
    case 'nonogram': {
      const { cols, rows, bits, help } = d.nonogram;
      return { kind: 'nonogram', settings: { cols, rows, bits, help } };
    }
    default:
      return { kind: 'sudoku', seed: d.seed, settings: { ...d.sudoku } };
  }
}
