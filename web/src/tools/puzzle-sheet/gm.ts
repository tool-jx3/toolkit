/** GM 說明（規格 F74）：解答、藏的線索、卡住時一段一段給的提示（純文字） */
import type { Puzzle } from './make';
import type { MazePuzzle } from './maze';
import type { Doc } from './model';
import { hiddenText } from './sheet';
import { placeOf, S, stepText } from './strings';
import type { SudokuPuzzle } from './sudoku';
import { parseWords, type WordPuzzle } from './wordsearch';

/** 八個方向的說法（順序同 wordsearch 的 WAYS） */
const WAY_NAMES = ['往右', '往下', '往右下', '往左下', '往左', '往上', '往右上', '往左上'] as const;

/** 迷宮的走法：「往右 3、往下 2」 */
export function directions(m: MazePuzzle, path: readonly number[]): string {
  const out: { name: string; n: number }[] = [];
  for (let i = 1; i < path.length; i++) {
    const d = path[i] - path[i - 1];
    const name = d === 1 ? '往右' : d === -1 ? '往左' : d === m.cols ? '往下' : '往上';
    const last = out[out.length - 1];
    if (last?.name === name) last.n++;
    else out.push({ name, n: 1 });
  }
  return out.map((s) => `${s.name} ${s.n}`).join('、');
}

function wordLines(d: Doc, p: WordPuzzle): { answer: string[]; hints: string[] } {
  const { entries } = parseWords(d.words.list, d.words.upper);
  const left = p.unplaced.map((i) => entries[i]?.text ?? '');
  const where = (w: WordPuzzle['placed'][number]) =>
    `${entries[w.word].text}：${placeOf(w.cells[0], p.cols)}起${WAY_NAMES[w.way]}`;
  const longest = p.placed
    .slice()
    .sort((a, b) => entries[b.word].cells.length - entries[a.word].cells.length);
  const hints = longest
    .slice(0, 2)
    .map((w, i) =>
      i
        ? `${where(w)}。`
        : `先找最長的「${entries[w.word].text}」，第一個字在第 ${Math.floor(w.cells[0] / p.cols) + 1} 列。`,
    );
  if (p.message.length)
    hints.push(
      `沒圈到的字由左到右、由上到下讀，開頭是「${p.message
        .slice(0, Math.min(3, Math.ceil(p.message.length / 2)))
        .map((k) => p.grid[k])
        .join('')}」。`,
    );
  return {
    answer: [
      ...p.placed.map(where),
      ...(left.length ? [S.gm.left(left)] : []),
      '',
      ...Array.from({ length: p.rows }, (_, r) =>
        p.grid.slice(r * p.cols, (r + 1) * p.cols).join(' '),
      ),
    ],
    hints,
  };
}

function mazeLines(m: MazePuzzle) {
  const third = m.path.slice(0, Math.max(2, Math.ceil(m.path.length / 3)));
  return {
    answer: [`正解路線（${m.path.length} 格）：${directions(m, m.path)}`],
    hints: [
      '從出口倒著走走看。',
      `開頭這樣走：${directions(m, third)}。`,
      m.message.length
        ? `路上的字開頭是「${m.message
            .slice(0, Math.min(3, Math.ceil(m.message.length / 2)))
            .map((k) => m.letters[k])
            .join('')}」。`
        : `走到一半會經過${placeOf(m.path[Math.floor(m.path.length / 2)], m.cols)}。`,
    ],
  };
}

function sudokuLines(p: SudokuPuzzle) {
  const show = (g: readonly number[]) =>
    Array.from({ length: 9 }, (_, r) =>
      g
        .slice(r * 9, r * 9 + 9)
        .map((v) => (v ? p.symbols[v - 1] : '・'))
        .join(' '),
    );
  return {
    answer: [
      ...show(p.solution),
      ...(p.answer.length
        ? [
            '',
            `答案格：${p.answer.map((k, i) => `${String.fromCharCode(65 + i)}＝${placeOf(k, 9)}`).join('、')}`,
          ]
        : []),
    ],
    hints: p.steps.slice(0, 12).map((s) => stepText(s, p.symbols)),
  };
}

export function gmText(d: Doc, p: Puzzle): string {
  const title = d.title.trim() || S.html.untitled;
  const seed = p.kind === 'nonogram' ? '' : `　題號 ${d.seed}`;
  const said = hiddenText(d, p);
  let part: { answer: string[]; hints: string[] };
  if (p.kind === 'words') part = wordLines(d, p);
  else if (p.kind === 'maze') part = mazeLines(p);
  else if (p.kind === 'sudoku') part = sudokuLines(p);
  else {
    const row = (r: number) =>
      Array.from(p.bits.slice(r * p.cols, (r + 1) * p.cols), (b) => (b === '1' ? '■' : '□')).join(
        '',
      );
    const weight = p.clues.rows.map((runs) => runs.reduce((a, b) => a + b, 0) + runs.length);
    const best = weight.indexOf(Math.max(...weight));
    const colW = p.clues.cols.map((runs) => runs.reduce((a, b) => a + b, 0) + runs.length);
    const bestCol = colW.indexOf(Math.max(...colW));
    part = {
      answer: Array.from({ length: p.rows }, (_, r) => row(r)),
      hints: [
        `先看第 ${best + 1} 列（${p.clues.rows[best].join('、')}）：數字加起來最多，有幾格一定要塗。`,
        `再看第 ${bestCol + 1} 欄（${p.clues.cols[bestCol].join('、')}）。`,
        `第 ${best + 1} 列的答案：${row(best)}`,
      ],
    };
  }
  const lines = [
    `【${title}】${S.kinds[p.kind]}　${p.kind === 'sudoku' ? '9 × 9' : `${p.cols} × ${p.rows}`}${seed}`,
    '',
    ...(said ? [`線索：${said}`, ''] : []),
    '■ 解答',
    ...part.answer,
    '',
    '■ 卡住時一段一段給',
    ...part.hints.map((h, i) => `${i + 1}. ${h}`),
  ];
  if (d.ending.trim()) lines.push('', '■ 解開後（念給玩家聽）', d.ending.trim());
  return `${lines.join('\n')}\n`;
}
