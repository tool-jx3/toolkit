/**
 * 給玩家的 HTML（規格 F72、F73）：一個檔案、沒有外部資源、沒有網路也能開。
 * 題目是內嵌的 SVG（一格 10 個單位；沒有 JavaScript 也看得到題目），互動的程式是 playerEngine.ts 的 mountPuzzle 原樣放進去。
 *
 * 檔案裡不放解答：找字的詞（詞表不印出來時）只放雜湊，數織、數獨、迷宮由程式檢查玩家的盤面；
 * 「解開後的文字」用答案加密，解對了才解得開（只是演出，不是保密）。
 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { scriptJson, standaloneDocument, styleText } from '@/core/interactive';
import type { SealedText } from '@/core/interactive/seal';
import { graphemes } from './letters';
import type { Puzzle } from './make';
import type { MazePuzzle } from './maze';
import type { Doc } from './model';
import type { NonogramPuzzle } from './nonogram';
import { mountPuzzle, type PlayerConfig } from './playerEngine';
import { ruleText, S } from './strings';
import type { SudokuPuzzle } from './sudoku';
import { THEMES } from './themes';
import { parseWords, type WordPuzzle } from './wordsearch';

const SANS =
  'system-ui,-apple-system,"Segoe UI","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const SERIF = '"Noto Serif TC","Songti TC","PMingLiU","Source Han Serif TC",serif';

/** 解開時玩家的盤面整理成的一串字（和 playerEngine.ts 的 answer() 相同） */
export function solvedKey(d: Doc, p: Puzzle): string {
  switch (p.kind) {
    case 'words': {
      const { entries } = parseWords(d.words.list, d.words.upper);
      return p.placed
        .map((w) => entries[w.word].cells.join(''))
        .sort()
        .join('|');
    }
    case 'maze':
      return p.path.join(',');
    case 'nonogram':
      return p.bits;
    default:
      return p.solution.join('');
  }
}

/** 32 位元 FNV-1a（和 playerEngine.ts 的 hash 相同；只用來認詞，不是保密） */
export function wordHash(code: string, word: string): number {
  let h = 2166136261;
  const all = `${code}|${word}`;
  for (let i = 0; i < all.length; i++) h = Math.imul(h ^ all.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * 擺好的那一處：兩端的格子＋詞的雜湊。玩家圈到別的地方讀得出同一個詞時不算（那幾格可能是線索的字）；
 * 從哪一頭圈都一樣。
 */
export function spotHash(code: string, word: string, cells: readonly number[]): number {
  const ends = [cells[0], cells[cells.length - 1]].sort((a, b) => a - b);
  return wordHash(code, `${word}@${ends.join('-')}`);
}

/** 題目的代碼：進度的鍵名與檔案的識別（同一份題目固定） */
export function puzzleCode(d: Doc, p: Puzzle): string {
  const text = `${p.kind}|${solvedKey(d, p)}|${p.kind === 'words' ? p.grid.join('') : ''}|${
    p.kind === 'maze' ? p.open.join('') : p.kind === 'sudoku' ? p.given.join('') : ''
  }`;
  return wordHash('sheet', text).toString(36);
}

const fix = (v: number) => String(Math.round(v * 100) / 100);
const txt = (cls: string, x: number, y: number, s: string, extra = '') =>
  `<text class="${cls}" x="${fix(x)}" y="${fix(y)}"${extra}>${escapeHtml(s)}</text>`;

/** 格線：thin 每一格、thick 每 every 格（0＝只有外框） */
function gridPath(cols: number, rows: number, every: number, thin: boolean): string {
  let a = '';
  let b = '';
  for (let i = 0; i <= cols; i++) {
    const s = `M${i * 10},0v${rows * 10}`;
    if (i === 0 || i === cols || (every && i % every === 0)) b += s;
    else a += s;
  }
  for (let i = 0; i <= rows; i++) {
    const s = `M0,${i * 10}h${cols * 10}`;
    if (i === 0 || i === rows || (every && i % every === 0)) b += s;
    else a += s;
  }
  return `${thin ? `<path class="pz-thin" d="${a}"/>` : ''}<path class="pz-thick" d="${b}"/>`;
}

interface Board {
  /** viewBox：[x, y, w, h] */
  view: [number, number, number, number];
  /** 會動的底（圈起來、走過、塗滿）下面與上面的部分 */
  below: string;
  above: string;
}

function wordsBoard(d: Doc, p: WordPuzzle): Board {
  const letters = p.grid
    .map((ch, k) =>
      txt(
        `pz-ch${Array.from(ch).length > 1 ? ' is-long' : ''}`,
        (k % p.cols) * 10 + 5,
        Math.floor(k / p.cols) * 10 + 7.2,
        ch,
        ` data-k="${k}"`,
      ),
    )
    .join('');
  return {
    view: [-0.4, -0.4, p.cols * 10 + 0.8, p.rows * 10 + 0.8],
    below: '',
    above: gridPath(p.cols, p.rows, 0, d.look.grid) + letters,
  };
}

function mazeBoard(d: Doc, p: MazePuzzle): Board {
  let walls = '';
  for (let k = 0; k < p.open.length; k++) {
    const x = (k % p.cols) * 10;
    const y = Math.floor(k / p.cols) * 10;
    const gap = (side: string) =>
      (k === p.start && p.startSide === side) || (k === p.goal && p.goalSide === side);
    if (!(p.open[k] & 1) && !gap('n')) walls += `M${x},${y}h10`;
    if (!(p.open[k] & 8) && !gap('w')) walls += `M${x},${y}v10`;
    if (k % p.cols === p.cols - 1 && !gap('e')) walls += `M${x + 10},${y}v10`;
    if (k >= p.cols * (p.rows - 1) && !gap('s')) walls += `M${x},${y + 10}h10`;
  }
  const letters = p.letters
    .map((ch, k) =>
      ch ? txt('pz-ch is-small', (k % p.cols) * 10 + 5, Math.floor(k / p.cols) * 10 + 6.9, ch) : '',
    )
    .join('');
  /* 入口、出口的名稱寫在開口外面；一個字大約 5 個單位，左右兩邊的最寬 4 個字、折成幾行 */
  const fold = (label: string): string[] => {
    const out: string[] = [];
    let wide = 99;
    for (const ch of graphemes(label.trim())) {
      const w = ch > '\u2e80' ? 1 : 0.6;
      if (wide + w > 4) {
        out.push('');
        wide = 0;
      }
      out[out.length - 1] += ch;
      wide += w;
    }
    return out;
  };
  const W = p.cols * 10;
  const H = p.rows * 10;
  const gate = (k: number, side: string | null, label: string) => {
    const name = label.trim();
    const cx = (k % p.cols) * 10 + 5;
    const cy = Math.floor(k / p.cols) * 10 + 5;
    if (!side)
      return `<circle class="pz-goal" cx="${cx}" cy="${cy}" r="3.2"/>${txt('pz-gate', W, H + 6, name, ' text-anchor="end"')}`;
    if (side === 'w' || side === 'e') {
      const rows = fold(name);
      return rows
        .map((row, i) =>
          txt(
            'pz-gate',
            side === 'w' ? -2 : W + 2,
            cy + 1.8 + (i - (rows.length - 1) / 2) * 6,
            row,
            ` text-anchor="${side === 'w' ? 'end' : 'start'}"`,
          ),
        )
        .join('');
    }
    const anchor = cx < W / 3 ? 'start' : cx > (W * 2) / 3 ? 'end' : 'middle';
    const px = anchor === 'start' ? cx - 4 : anchor === 'end' ? cx + 4 : cx;
    return txt('pz-gate', px, side === 'n' ? -2.6 : H + 6, name, ` text-anchor="${anchor}"`);
  };
  const wide = p.startSide === 'w';
  const pad = wide
    ? 6 +
      5 *
        Math.max(
          1,
          ...[d.maze.startLabel, d.maze.goalLabel].flatMap(fold).map((r) => graphemes(r).length),
        )
    : 1;
  return {
    view: [-pad, wide ? -1 : -9, W + pad * 2, H + (wide ? 2 : 18)],
    below: '',
    above: `${letters}<path class="pz-wall" d="${walls}"/>${gate(p.start, p.startSide, d.maze.startLabel)}${gate(p.goal, p.goalSide, d.maze.goalLabel)}`,
  };
}

function nonogramBoard(p: NonogramPuzzle): Board {
  const deepR = Math.max(...p.clues.rows.map((r) => r.length || 1));
  const deepC = Math.max(...p.clues.cols.map((r) => r.length || 1));
  const w = p.clues.rows.some((r) => r.some((v) => v > 9)) ? 7.4 : 6;
  const h = 7;
  const list = (runs: number[]) => (runs.length ? runs : [0]);
  const clues =
    p.clues.rows
      .map(
        (runs, r) =>
          `<g data-pz-clue="r${r}">${list(runs)
            .map((v, i, a) =>
              txt('pz-clue', -1.5 - (a.length - i - 0.5) * w, r * 10 + 7, String(v)),
            )
            .join('')}</g>`,
      )
      .join('') +
    p.clues.cols
      .map(
        (runs, c) =>
          `<g data-pz-clue="c${c}">${list(runs)
            .map((v, i, a) =>
              txt('pz-clue', c * 10 + 5, -1.4 - (a.length - i - 0.5) * h + 2, String(v)),
            )
            .join('')}</g>`,
      )
      .join('');
  const left = deepR * w + 3;
  const top = deepC * h + 3;
  return {
    view: [-left, -top, left + p.cols * 10 + 0.5, top + p.rows * 10 + 0.5],
    below: '',
    above: gridPath(p.cols, p.rows, 5, true) + clues,
  };
}

function sudokuBoard(p: SudokuPuzzle): Board {
  const rings = p.answer
    .map((k, i) => {
      const x = (k % 9) * 10 + 5;
      const y = Math.floor(k / 9) * 10 + 5;
      return `<circle class="pz-ring" cx="${x}" cy="${y}" r="4.1"/>${txt('pz-mark', x - 3.8, y - 2.7, String.fromCharCode(65 + i))}`;
    })
    .join('');
  return { view: [-0.6, -0.6, 91.2, 91.2], below: '', above: rings + gridPath(9, 9, 3, true) };
}

function css(): string {
  const s = '.pz';
  return [
    `${s}{box-sizing:border-box;max-width:1120px;margin:0 auto;padding:20px 16px 40px;color:var(--pz-ink);font:16px/1.7 ${SANS};-webkit-text-size-adjust:100%}`,
    `${s} *{box-sizing:border-box}`,
    `${s} h1,${s} h2,${s} p,${s} ul{margin:0;padding:0;overflow-wrap:anywhere}`,
    `${s} h1{font:700 clamp(22px,5vw,34px)/1.35 ${SERIF};text-align:center}`,
    `${s} .pz-note{margin-top:8px;text-align:center;white-space:pre-wrap}`,
    `${s} .pz-rule{margin-top:6px;text-align:center;font-size:14px;color:var(--pz-soft)}`,
    `${s} .pz-main{display:grid;gap:18px;margin-top:18px;grid-template-columns:minmax(0,1fr);justify-items:center}`,
    `@media (min-width:900px){${s} .pz-main{grid-template-columns:minmax(0,1.7fr) minmax(240px,1fr);align-items:start}}`,
    `${s} svg{display:block;width:100%;max-height:86vh;overflow:visible;touch-action:pinch-zoom;user-select:none;-webkit-user-select:none;cursor:pointer}`,
    `${s} svg:focus-visible{outline:3px solid var(--pz-accent);outline-offset:6px;border-radius:4px}`,
    `${s} .pz-sheet{fill:var(--pz-cell)}`,
    `${s} text{font-family:${SANS};fill:var(--pz-ink);text-anchor:middle}`,
    `${s} .pz-ch{font-size:6.2px}${s} .pz-ch.is-long{font-size:4.6px}${s} .pz-ch.is-small{font-size:5px}`,
    `${s} .pz-thin{fill:none;stroke:var(--pz-line);stroke-width:.25}`,
    `${s} .pz-thick{fill:none;stroke:var(--pz-ink);stroke-width:.7;stroke-linecap:square}`,
    `${s} .pz-wall{fill:none;stroke:var(--pz-ink);stroke-width:1.1;stroke-linecap:round}`,
    `${s} .pz-word,${s} .pz-pick{fill:none;stroke:var(--pz-tint);stroke-width:8;stroke-linecap:round}`,
    `${s} .pz-pick{stroke:var(--pz-accent);opacity:.45}`,
    `${s}.is-done .is-used{opacity:.28}${s}.is-done .pz-ch:not(.is-used){fill:var(--pz-accent);font-weight:700}`,
    `${s} .pz-trail{fill:none;stroke:var(--pz-tint);stroke-width:5;stroke-linecap:round;stroke-linejoin:round}`,
    `${s} .pz-here,${s} .pz-goal{fill:var(--pz-accent)}${s} .pz-goal{opacity:.55}`,
    `${s} .pz-gate{font-size:5px;font-weight:700}${s} .pz-gate[text-anchor="end"]{text-anchor:end}${s} .pz-gate[text-anchor="start"]{text-anchor:start}`,
    `${s} .pz-on{fill:var(--pz-ink)}${s} .pz-x{fill:none;stroke:var(--pz-soft);stroke-width:.7;stroke-linecap:round}`,
    `${s} .pz-clue{font-size:5.4px;font-weight:700}${s} .is-ok .pz-clue{opacity:.35}`,
    `${s} .pz-ring{fill:none;stroke:var(--pz-accent);stroke-width:.4}${s} .pz-mark{font-size:2.6px;font-weight:700;fill:var(--pz-accent)}`,
    `${s} .pz-see{fill:var(--pz-tint);opacity:.35}${s} .pz-same{fill:var(--pz-tint)}`,
    `${s} .pz-num{font-size:6px;fill:var(--pz-accent)}${s} .pz-num.is-given{fill:var(--pz-ink);font-weight:700}${s} .pz-num.is-bad{text-decoration:underline wavy;fill:var(--pz-bad)}${s} .pz-tiny{font-size:2.6px;fill:var(--pz-soft)}`,
    `${s} .pz-cursor{fill:none;stroke:var(--pz-accent);stroke-width:.8;visibility:hidden}${s} svg:focus .pz-cursor{visibility:visible}${s}[data-kind="sudoku"] .pz-cursor{visibility:visible}`,
    `${s}.is-solved svg{cursor:default}`,
    `${s} .pz-side{width:100%;display:flex;flex-direction:column;gap:12px;min-width:0}`,
    `${s} .pz-how{font-size:14px;color:var(--pz-soft)}`,
    `${s} .pz-progress{font-weight:700;overflow-wrap:anywhere}${s} .pz-progress:empty{display:none}`,
    `${s} .pz-list{list-style:none;display:grid;gap:4px 14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,8.5em),1fr))}`,
    `${s} .pz-list.is-wide{grid-template-columns:minmax(0,1fr)}`,
    `${s} .pz-list li{display:flex;flex-wrap:wrap;gap:0 8px}${s} .pz-list li::before{content:"□"}${s} .pz-list li.is-found{color:var(--pz-soft)}${s} .pz-list li.is-found::before{content:"■";color:var(--pz-accent)}${s} .pz-list li.is-found .pz-w{text-decoration:line-through}`,
    `${s} .pz-list .pz-name{font-weight:700}`,
    `${s} .pz-row{display:flex;flex-wrap:wrap;gap:8px}`,
    `${s} button{min-height:44px;min-width:44px;padding:6px 14px;border-radius:10px;border:1.5px solid var(--pz-line);background:var(--pz-cell);color:inherit;font:inherit;font-weight:600;cursor:pointer}`,
    `${s} button:hover{border-color:var(--pz-accent)}${s} button[aria-pressed="true"]{border-color:var(--pz-accent);background:var(--pz-tint)}`,
    `${s} button:focus-visible,${s} .pz-ending:focus-visible{outline:3px solid var(--pz-accent);outline-offset:2px}`,
    `${s} .pz-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:340px}${s} .pz-pad button{padding:4px;font-size:20px}`,
    `${s} .pz-say{min-height:1.7em;font-size:14px;color:var(--pz-soft)}`,
    `${s} .pz-ending{padding:16px 18px;border-radius:12px;border:2px solid var(--pz-accent);background:var(--pz-cell)}`,
    `${s} .pz-ending h2{font:700 20px/1.5 ${SERIF};color:var(--pz-accent)}${s} .pz-ending p{margin-top:4px;white-space:pre-wrap;font:600 17px/1.9 ${SERIF}}${s} .pz-ending p:empty{display:none}`,
    `${s} [hidden]{display:none!important}`,
    `@media (prefers-reduced-motion:no-preference){${s} .pz-ending{animation:pz-in .5s ease}@keyframes pz-in{from{opacity:0;transform:translateY(8px)}}}`,
  ].join('\n');
}

const button = (attr: string, label: string, pressed?: boolean) =>
  `<button type="button" ${attr}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${escapeHtml(label)}</button>`;

function sidePanel(d: Doc, p: Puzzle): string {
  const T = S.html;
  const how = {
    words: T.wordsHow,
    maze: T.mazeHow,
    nonogram: T.nonogramHow,
    sudoku: T.sudokuHow,
  }[p.kind];
  let body = '';
  if (p.kind === 'words') {
    const { entries } = parseWords(d.words.list, d.words.upper);
    const { show } = d.words;
    const items = p.placed
      .map(({ word }) => {
        const e = entries[word];
        const name = {
          words: `<span class="pz-w">${escapeHtml(e.text)}</span>`,
          hints: `<span>${escapeHtml(e.hint || S.sheet.noHint)}</span><span class="pz-name" data-pz-name>${'○'.repeat(e.cells.length)}</span>`,
          lengths: `<span class="pz-name" data-pz-name>${'○'.repeat(e.cells.length)}</span>`,
          none: '<span class="pz-name" data-pz-name>？</span>',
        }[show];
        return `<li data-pz-word>${name}</li>`;
      })
      .join('');
    body = `<ul class="pz-list${show === 'hints' ? ' is-wide' : ''}">${items}</ul>`;
  } else if (p.kind === 'nonogram')
    body = `<div class="pz-row">${button('data-pz-mode="1"', T.modeFill, true)}${button('data-pz-mode="2"', T.modeCross, false)}</div>`;
  else if (p.kind === 'sudoku')
    body = `<div class="pz-pad" role="group" aria-label="${escapeHtmlAttr(T.keypad)}">${p.symbols
      .map((s, i) => button(`data-pz-key="${i + 1}"`, s))
      .join(
        '',
      )}${button('data-pz-key="0"', T.erase)}</div><div class="pz-row">${button('data-pz="note"', T.note, false)}</div>`;
  return `<p class="pz-how">${escapeHtml(how)}</p><p class="pz-progress" data-pz="progress"></p>${body}`;
}

export function playerConfig(d: Doc, p: Puzzle, lock: SealedText | null): PlayerConfig {
  const code = puzzleCode(d, p);
  const base = { code, lock, text: S.html };
  switch (p.kind) {
    case 'words': {
      const { entries } = parseWords(d.words.list, d.words.upper);
      return {
        ...base,
        kind: 'words',
        cols: p.cols,
        rows: p.rows,
        grid: p.grid,
        words: p.placed.map((w) => wordHash(code, entries[w.word].cells.join(''))),
        spots: p.placed.map((w) => spotHash(code, entries[w.word].cells.join(''), w.cells)),
        hidden: d.words.show !== 'words',
      };
    }
    case 'maze':
      return {
        ...base,
        kind: 'maze',
        cols: p.cols,
        rows: p.rows,
        open: p.open,
        start: p.start,
        goal: p.goal,
        letters: p.letters,
      };
    case 'nonogram':
      return {
        ...base,
        kind: 'nonogram',
        cols: p.cols,
        rows: p.rows,
        clues: p.clues,
        givens: p.givens.map((k) => (p.bits[k] === '1' ? k + 1 : -k - 1)),
      };
    default:
      return {
        ...base,
        kind: 'sudoku',
        cols: 9,
        rows: 9,
        given: p.given,
        symbols: p.symbols,
        marks: p.answer,
      };
  }
}

/** 玩家的 HTML（獨立網頁檔）；lock＝用 solvedKey 加密的「解開後的文字」 */
export function buildPlayerHtml(d: Doc, p: Puzzle, lock: SealedText | null): string {
  const c = THEMES[d.look.theme];
  const title = d.title.trim() || S.html.untitled;
  const board =
    p.kind === 'words'
      ? wordsBoard(d, p)
      : p.kind === 'maze'
        ? mazeBoard(d, p)
        : p.kind === 'nonogram'
          ? nonogramBoard(p)
          : sudokuBoard(p);
  const cfg = playerConfig(d, p, lock);
  const vars = `--pz-paper:${c.paper};--pz-cell:${c.cell};--pz-ink:${c.ink};--pz-line:${c.line};--pz-soft:${c.soft};--pz-accent:${c.accent};--pz-tint:${c.tint};--pz-bad:${c.dark ? '#ff9b9b' : '#b3001b'}`;
  const [vx, vy, vw, vh] = board.view;
  /* 一格最大 56 px：小題目不會撐得太大 */
  const maxW = Math.round((vw / 10) * 56);
  const note = d.note.trim();
  const message = p.kind === 'words' && p.message.length > 0;
  const body = `<main class="pz" data-kind="${p.kind}"${message ? ' data-message' : ''} style="${vars}">
<h1>${escapeHtml(title)}</h1>
${note ? `<p class="pz-note">${escapeHtml(note)}</p>` : ''}
${d.rule ? `<p class="pz-rule">${escapeHtml(ruleText(d, p))}</p>` : ''}
<div class="pz-main">
<svg data-pz="board" viewBox="${fix(vx)} ${fix(vy)} ${fix(vw)} ${fix(vh)}" style="max-width:${maxW}px" tabindex="0" role="application" aria-label="${escapeHtmlAttr(S.html.board)}"><rect class="pz-sheet" x="0" y="0" width="${cfg.cols * 10}" height="${cfg.rows * 10}"/>${board.below}<g data-pz="under"></g>${board.above}<g data-pz="over"></g></svg>
<div class="pz-side">
${sidePanel(d, p)}
<p class="pz-say" data-pz="say" role="status" aria-live="polite"></p>
<section class="pz-ending" data-pz="ending" tabindex="-1" hidden><h2 data-pz="endhead"></h2><p data-pz="endtext"></p></section>
<div class="pz-row">${button('data-pz="reset"', S.html.reset)}</div>
</div>
</div>
</main>`;
  const script = `(function () {
  var root = document.querySelector('.pz');
  var mount = (${mountPuzzle.toString()});
  mount(root, ${scriptJson(cfg)});
})();`;
  return standaloneDocument({
    title: S.htmlDoc(title),
    css: `html,body{margin:0}body{background:${c.paper};min-height:100vh}\n${styleText(css())}`,
    body: `${body}\n<script>\n${script}\n</script>`,
  });
}
