// @vitest-environment jsdom
/** 謎題紙產生器：資料整理、圖的來源、題目紙的排版、玩家的 HTML（在 jsdom 裡真的解一遍）、GM 說明、固定題號的結果 */
import { beforeEach, describe, expect, it } from 'vitest';
import { contrastRatio } from '../../src/core/color';
import { openSealed, sealText } from '../../src/core/interactive/seal';
import { reportOf } from '../../src/tools/puzzle-sheet/CheckPanel';
import { gmText } from '../../src/tools/puzzle-sheet/gm';
import { makePuzzle, type Puzzle, requestOf } from '../../src/tools/puzzle-sheet/make';
import { blankDoc, type Doc, normalizeDoc, THEME_IDS } from '../../src/tools/puzzle-sheet/model';
import { analyze, pictureFrom } from '../../src/tools/puzzle-sheet/nonogram';
import {
  grayOf,
  paintBits,
  photoBits,
  pixelLines,
  resizeBits,
} from '../../src/tools/puzzle-sheet/picture';
import { mountPuzzle } from '../../src/tools/puzzle-sheet/playerEngine';
import {
  buildPlayerHtml,
  playerConfig,
  puzzleCode,
  solvedKey,
  wordHash,
} from '../../src/tools/puzzle-sheet/playerHtml';
import { SAMPLE_IDS, SAMPLES, sampleDoc } from '../../src/tools/puzzle-sheet/samples';
import { hiddenText, layoutSheet, type Measure } from '../../src/tools/puzzle-sheet/sheet';
import { THEMES } from '../../src/tools/puzzle-sheet/themes';
import { parseWords } from '../../src/tools/puzzle-sheet/wordsearch';

const made = (d: Doc): Puzzle => makePuzzle(requestOf(d)) as Puzzle;
/** 假的量字：中文 1 個字寬、其他半個 */
const measure: Measure = (text, size) =>
  Array.from(text).reduce((w, c) => w + (c > '\u2e80' ? size : size * 0.55), 0);

describe('資料', () => {
  it('壞掉的內容用預設值、超出範圍的夾回來、多餘的欄位丟掉', () => {
    expect(normalizeDoc(null)).toEqual(blankDoc());
    const d = normalizeDoc({
      kind: 'chess',
      seed: -3,
      title: 'あ'.repeat(200),
      words: { level: 9, cols: 999, tail: 'x', message: 5 },
      maze: { cols: 2, gates: 'up' },
      nonogram: { cols: 6, rows: 5, bits: '01', threshold: 400, photo: { w: 2, h: 2, gray: '!!' } },
      sudoku: { level: 0 },
      look: { theme: 'neon', line: 99, bodyFont: { source: 'web', family: 'x' } },
      extra: 1,
    });
    expect(d.kind).toBe('words');
    expect(d.seed).toBe(1);
    expect(Array.from(d.title)).toHaveLength(60);
    expect([d.words.level, d.words.cols, d.words.tail, d.words.message]).toEqual([
      2,
      30,
      'mark',
      '',
    ]);
    expect([d.maze.cols, d.maze.gates]).toEqual([5, 'corner']);
    expect(d.nonogram.bits).toBe('0'.repeat(30));
    expect([d.nonogram.threshold, d.nonogram.photo]).toEqual([100, null]);
    expect(d.sudoku.level).toBe(2);
    expect([d.look.theme, d.look.line, d.look.bodyFont.family]).toEqual([
      'white',
      2.5,
      'Noto Sans TC',
    ]);
    expect('extra' in d).toBe(false);
  });

  it('範例整理過也不變；存檔再讀回同一張', () => {
    for (const id of SAMPLE_IDS) {
      const d = sampleDoc(id);
      expect(normalizeDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(made(normalizeDoc(d))).toEqual(made(d));
    }
  });

  it('標題、外觀、詞表怎麼印不影響題目', () => {
    const d = sampleDoc('library');
    const key = JSON.stringify(requestOf(d));
    d.title = '別的';
    d.ending = '別的';
    d.look.theme = 'night';
    d.words.show = 'none';
    d.maze.cols = 9;
    expect(JSON.stringify(requestOf(d))).toBe(key);
    d.seed++;
    expect(JSON.stringify(requestOf(d))).not.toBe(key);
  });

  it('配色：墨對紙與格子 ≥ 7、次要的字與重點 ≥ 4.5', () => {
    for (const id of THEME_IDS) {
      const c = THEMES[id];
      for (const bg of [c.paper, c.cell]) {
        expect(contrastRatio(c.ink, bg), `${id} ink`).toBeGreaterThanOrEqual(7);
        expect(contrastRatio(c.soft, bg), `${id} soft`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(c.accent, bg), `${id} accent`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrastRatio(c.ink, c.tint), `${id} tint`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('範例', () => {
  it('四個都沒有問題，藏的線索讀得出來', () => {
    const lib = made(SAMPLES.library);
    expect(lib.kind === 'words' && [lib.unplaced, lib.extra, lib.missing]).toEqual([[], [], 0]);
    const sewer = made(SAMPLES.sewer);
    expect(sewer.kind === 'maze' && sewer.path.map((k) => sewer.letters[k]).join('')).toBe(
      '沿著水聲走到鐘樓下',
    );
    const crest = made(SAMPLES.crest);
    expect(crest.kind === 'nonogram' && [crest.verdict, crest.givens]).toEqual(['logic', []]);
    const safe = made(SAMPLES.safe);
    expect(hiddenText(SAMPLES.safe, safe)).toBe('1924');
    expect(safe.kind === 'sudoku' && [safe.near, safe.problem]).toEqual([false, null]);
  });

  /* 產生的順序改了，使用者記下來的題號就會變成別的題目：要改的話這裡一起改，並寫進規格 */
  it('固定題號的結果不變', () => {
    const codes = SAMPLE_IDS.map((id) => puzzleCode(SAMPLES[id], made(SAMPLES[id])));
    const more: Doc[] = ([1, 2, 3] as const).flatMap((level) => {
      const w = sampleDoc('library');
      Object.assign(w.words, { level, message: '', filler: level === 2 ? 'words' : 'auto' });
      const m = sampleDoc('sewer');
      Object.assign(m.maze, { level, message: '', gates: level === 1 ? 'center' : 'horizontal' });
      const s = sampleDoc('safe');
      s.sudoku = { level: (level + 1) as 2 | 3 | 4, code: '', symbols: '' };
      return [w, m, s];
    });
    codes.push(...more.map((d) => puzzleCode(d, made(d))));
    expect(codes).toMatchInlineSnapshot(`
      [
        "1x18dmp",
        "1ovfcue",
        "9l9w39",
        "1lh5th9",
        "qyns3o",
        "1kvxkrh",
        "ta9f1d",
        "quwwf0",
        "xby5tg",
        "1sa0rcy",
        "6xfd8q",
        "102esgc",
        "1j3d71i",
      ]
    `);
  });
});

describe('檢查', () => {
  const messages = (d: Doc) => {
    const r = reportOf(d, made(d));
    return { ...r, text: r.issues.map((x) => `${x.level}:${x.message}`).join('\n') };
  };
  it('找字、迷宮放不下時說差多少、加大到多少', () => {
    const d = sampleDoc('library');
    Object.assign(d.words, { auto: false, cols: 6, rows: 6 });
    const w = messages(d);
    expect(w.text).toMatch(/error:.*加大到 \d+ × \d+ 就放得下/);
    expect(w.need).not.toBeNull();
    Object.assign(d.words, w.need);
    expect(messages(d).issues).toEqual([]);
    const m = sampleDoc('sewer');
    Object.assign(m.maze, {
      cols: 5,
      rows: 5,
      level: 1,
      message: '往左轉三次就會看見井底的祭壇不要回頭數到七再開門',
    });
    expect(messages(m).text).toMatch(/這句話還有 \d+ 個字放不下。加大到/);
    d.words.message = '長'.repeat(200);
    d.words.list = Array.from(
      { length: 60 },
      (_, i) => `${'甲乙丙丁戊己庚辛壬癸'.slice(i % 9)}${i}號房間的鑰匙在這裡不要告訴別人`,
    ).join('\n');
    expect(messages(d).text).toContain('加到最大也放不下');
  });

  it('數織：不只一個解的位置與改法；數獨：做不到的數字', () => {
    const d = blankDoc();
    d.kind = 'nonogram';
    Object.assign(d.nonogram, {
      cols: 5,
      rows: 5,
      bits: `100000100${'0'.repeat(16)}`,
      help: false,
    });
    const r = messages(d);
    expect(r.text).toMatch(/^warning:不只一個解.*有 4 格可以換一種塗法，在第 \d 列第 \d 欄一帶/);
    expect(r.edits.length).toBeGreaterThan(0);
    d.nonogram.help = true;
    expect(messages(d).text).toMatch(/^info:先給 \d 格之後/);
    d.kind = 'sudoku';
    d.sudoku.code = '10';
    expect(messages(d).text).toBe('error:答案格：數獨沒有 0，換成 1～9 的數字。');
    d.sudoku.code = '';
    d.sudoku.symbols = '甲乙';
    expect(messages(d).text).toMatch(/^warning:要剛好 9 個/);
  });
});

describe('數織的圖', () => {
  it('照片：比門檻暗的塗、比例不同時兩邊留白、反相不塗到留白', () => {
    const rgba = new Uint8ClampedArray(20 * 10 * 4);
    for (let i = 0; i < 200; i++) rgba.set([i % 20 < 10 ? 0 : 255, 0, 0, 255], i * 4);
    for (let i = 0; i < 200; i++) if (i % 20 >= 10) rgba.set([255, 255, 255, 255], i * 4);
    const photo = grayOf(rgba, 20, 10, 'x.png');
    expect(photoBits(photo, 10, 10, 50, false)).toBe(
      `${'0'.repeat(20)}${'1111100000'.repeat(6)}${'0'.repeat(20)}`,
    );
    const inv = photoBits(photo, 10, 10, 50, true);
    expect(inv.slice(30, 40)).toBe('0000011111');
    expect(inv.slice(0, 10)).toBe('0'.repeat(10));
    expect(photoBits(photo, 10, 10, 100, false)).toContain('1');
    /* 透明當成白紙 */
    expect(photoBits(grayOf(new Uint8ClampedArray(400), 10, 10, ''), 5, 5, 60, false)).toBe(
      '0'.repeat(25),
    );
  });

  it('換大小時圖留在中間、塗與擦', () => {
    const b = '11011';
    expect(resizeBits(b, 5, 1, 7, 3)).toBe(`${'0'.repeat(7)}0110110${'0'.repeat(7)}`);
    expect(resizeBits(resizeBits(b, 5, 1, 7, 3), 7, 3, 5, 1)).toBe(b);
    expect(paintBits('0000', [1, 9, -1], 1)).toBe('0100');
    expect(pixelLines('月光下的井\n底')).toEqual(['月光下', '的井', '底']);
  });
});

describe('題目紙的排版', () => {
  it('盤面、數字、詞表都在紙裡；標題很長時換行；列印補滿一頁 A4', () => {
    const cases: Doc[] = SAMPLE_IDS.map(sampleDoc);
    const big = sampleDoc('library');
    big.title = '很長的標題'.repeat(8);
    big.words.show = 'hints';
    cases.push(big);
    const maze = sampleDoc('sewer');
    Object.assign(maze.maze, { cols: 40, rows: 40, gates: 'horizontal' });
    cases.push(maze);
    const pic = blankDoc();
    pic.kind = 'nonogram';
    Object.assign(pic.nonogram, { cols: 40, rows: 40, bits: '10'.repeat(800), help: false });
    cases.push(pic);
    for (const d of cases) {
      const p = made(d);
      for (const answer of [false, true]) {
        const L = layoutSheet(d, p, answer, measure);
        expect(L.width).toBe(1240);
        const b = L.board;
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.cell * b.cols).toBeLessThanOrEqual(1240 - 60);
        expect(b.y + b.cell * b.rows).toBeLessThan(L.height);
        for (const t of L.lines) {
          const w = measure(t.text, t.size, t.role);
          const x0 = t.align === 'center' ? t.x - w / 2 : t.x;
          expect(x0, t.text).toBeGreaterThanOrEqual(20);
          expect(x0 + w, t.text).toBeLessThanOrEqual(1240 - 20);
          expect(t.y).toBeLessThan(L.height);
          /* 文字不壓到盤面 */
          expect(t.y < b.y || t.y > b.y + b.cell * b.rows, t.text).toBe(true);
        }
        if (p.kind === 'nonogram') {
          const deep = Math.max(...p.clues.rows.map((r) => r.length));
          expect(b.x - deep * L.slot.w).toBeGreaterThan(40);
        }
        expect(layoutSheet(d, p, answer, measure, 3000).height).toBe(3000);
      }
    }
  });
});

/* ---------- 玩家的 HTML ---------- */

async function openGame(d: Doc, p: Puzzle, ending = '門開了。') {
  const lock = ending ? await sealText(solvedKey(d, p), ending, { iterations: 1000 }) : null;
  const html = buildPlayerHtml(d, p, lock);
  document.body.innerHTML = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7);
  const root = document.querySelector('.pz') as HTMLElement;
  mount(root, playerConfig(d, p, lock));
  const board = root.querySelector('[data-pz="board"]') as SVGSVGElement;
  const key = (k: string) =>
    board.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const get = (name: string) => root.querySelector(`[data-pz="${name}"]`) as HTMLElement;
  return { html, root, key, get };
}

/** 放進 HTML 的函式在乾淨的範圍裡重建（和 <script> 一樣：不能引用模組裡的任何東西） */
const mount = new Function(`return (${String(mountPuzzle)})`)() as typeof mountPuzzle;

/** 用方向鍵把游標從 a 移到 b */
function walk(key: (k: string) => void, a: number, b: number, cols: number) {
  const dc = (b % cols) - (a % cols);
  const dr = Math.floor(b / cols) - Math.floor(a / cols);
  for (let i = 0; i < Math.abs(dc); i++) key(dc > 0 ? 'ArrowRight' : 'ArrowLeft');
  for (let i = 0; i < Math.abs(dr); i++) key(dr > 0 ? 'ArrowDown' : 'ArrowUp');
}

async function solved(get: (n: string) => HTMLElement, text: string) {
  await expect.poll(() => get('ending').hidden, { timeout: 8000 }).toBe(false);
  expect(get('endhead').textContent).toBe('解開了！');
  expect(get('endtext').textContent).toContain(text);
}

describe('玩家的 HTML', () => {
  beforeEach(() => localStorage.clear());

  it('不連外、不放解答與解開後的文字；只印提示時詞也不在裡面', async () => {
    for (const id of SAMPLE_IDS) {
      const d = sampleDoc(id);
      if (id === 'library') d.words.show = 'hints';
      const p = made(d);
      const { html } = await openGame(d, p, d.ending);
      expect(html).not.toMatch(/\b(?:src|href)=["']?https?:/);
      expect(html).not.toMatch(/@import|url\(/);
      expect(html).not.toContain(d.ending);
      if (p.kind === 'sudoku') {
        expect(html).not.toContain(p.solution.join(''));
        expect(html).not.toContain(p.solution.join(','));
      }
      if (p.kind === 'nonogram') expect(html).not.toContain(p.bits);
      if (p.kind === 'maze') expect(html).not.toContain(p.path.join(','));
      if (p.kind === 'words') expect(html).not.toContain('煤油燈');
      const lock = await sealText(solvedKey(d, p), d.ending, { iterations: 1000 });
      expect(await openSealed(solvedKey(d, p), lock)).toBe(d.ending);
    }
  });

  it('標題與說明的 HTML 會跳脫', async () => {
    const d = sampleDoc('safe');
    d.title = '<img src=x onerror=1>';
    d.note = '</script><b>';
    const { html } = await openGame(d, made(d), '</script><i>');
    expect(html).not.toContain('<img');
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });

  it('找字：用鍵盤圈完全部的詞（有一個倒著圈）→ 解開；重新載入時接著玩', async () => {
    const d = sampleDoc('library');
    const p = made(d);
    if (p.kind !== 'words') throw new Error();
    let game = await openGame(d, p);
    let at = 0;
    const pick = (cells: number[]) => {
      walk(game.key, at, cells[0], p.cols);
      game.key('Enter');
      walk(game.key, cells[0], cells[cells.length - 1], p.cols);
      game.key('Enter');
      at = cells[cells.length - 1];
    };
    pick([0, 1]);
    expect(game.get('say').textContent).toBe('這一段不是要找的詞。');
    for (const [i, w] of p.placed.slice(0, 5).entries())
      pick(i === 2 ? w.cells.slice().reverse() : w.cells);
    expect(game.get('progress').textContent).toBe('找到 5／12 個');
    expect(game.root.querySelectorAll('li.is-found')).toHaveLength(5);
    game = await openGame(d, p);
    expect(game.get('progress').textContent).toBe('找到 5／12 個');
    at = 0;
    for (const w of p.placed.slice(5)) pick(w.cells);
    await solved(game.get, '門開了。');
    expect(game.get('endtext').textContent).toContain('沒圈到的字');
    const left = [...game.root.querySelectorAll('.pz-ch:not(.is-used)')].map((e) => e.textContent);
    expect(left.join('').startsWith('第三排書架後面有門')).toBe(true);
    /* 重新開始要按兩次 */
    game.get('reset').click();
    expect(game.get('progress').textContent).toBe('找到 12／12 個');
    game.get('reset').click();
    expect(game.get('progress').textContent).toBe('找到 0／12 個');
    expect(game.get('ending').hidden).toBe(true);
  });

  it('迷宮：方向鍵走到出口，不能穿牆，退回去會擦掉', async () => {
    const d = sampleDoc('sewer');
    const p = made(d);
    if (p.kind !== 'maze') throw new Error();
    const g = await openGame(d, p);
    g.key('ArrowLeft');
    const go = (a: number, b: number) => walk(g.key, a, b, p.cols);
    for (let i = 1; i < 30; i++) go(p.path[i - 1], p.path[i]);
    const text = g.get('progress').textContent;
    go(p.path[29], p.path[28]);
    go(p.path[28], p.path[29]);
    expect(g.get('progress').textContent).toBe(text);
    for (let i = 30; i < p.path.length; i++) go(p.path[i - 1], p.path[i]);
    expect(g.get('progress').textContent).toBe('走過的字：沿著水聲走到鐘樓下');
    await solved(g.get, '門開了。');
  });

  it('數織：照圖塗完 → 解開；對的數字變淡；先給的格子不能改', async () => {
    const d = blankDoc();
    d.kind = 'nonogram';
    Object.assign(d.nonogram, { cols: 5, rows: 5, bits: '1000001000001000001000001' });
    const p = made(d);
    if (p.kind !== 'nonogram') throw new Error();
    expect(p.givens.length).toBeGreaterThan(0);
    expect(analyze(pictureFrom(5, 5, p.bits), p.givens).verdict).toBe('logic');
    const g = await openGame(d, p);
    walk(g.key, 0, p.givens[0], 5);
    g.key(' ');
    g.key('x');
    expect(g.root.querySelectorAll('.pz-on').length + (p.bits[p.givens[0]] === '1' ? 0 : 1)).toBe(
      p.givens.filter((k) => p.bits[k] === '1').length + (p.bits[p.givens[0]] === '1' ? 0 : 1),
    );
    let at = p.givens[0];
    for (let k = 0; k < 25; k++) {
      if (p.bits[k] !== '1' || p.givens.includes(k)) continue;
      walk(g.key, at, k, 5);
      g.key(' ');
      at = k;
    }
    expect(g.root.querySelectorAll('.is-ok')).toHaveLength(10);
    await solved(g.get, '門開了。');
  });

  it('數獨：重複的數字會標出來；填滿而且對了 → 解開；沒有寫文字時也說解開了', async () => {
    const d = sampleDoc('safe');
    const p = made(d);
    if (p.kind !== 'sudoku') throw new Error();
    const g = await openGame(d, p, '');
    let at = p.given.indexOf(0);
    const wrong = p.given.find((v, k) => v && Math.floor(k / 9) === Math.floor(at / 9)) as number;
    g.key(String(wrong));
    expect(g.root.querySelectorAll('.is-bad').length).toBeGreaterThanOrEqual(2);
    g.key('0');
    g.get('note').click();
    g.key('3');
    expect(g.root.querySelectorAll('.pz-tiny')).toHaveLength(1);
    g.get('note').click();
    p.given.forEach((v, k) => {
      if (v) return;
      walk(g.key, at, k, 9);
      g.key(String(p.solution[k]));
      at = k;
    });
    expect(g.get('progress').textContent).toBe('A 1　B 9　C 2　D 4');
    await solved(g.get, '');
  });

  it('雜湊與鑰匙：工具算的和玩家那邊相同', () => {
    const d = sampleDoc('library');
    const p = made(d);
    const cfg = playerConfig(d, p, null);
    const { entries } = parseWords(d.words.list, true);
    expect(cfg.words?.[0]).toBe(wordHash(cfg.code, entries[0].cells.join('')));
    expect(solvedKey(d, p).split('|')).toHaveLength(12);
  });
});

describe('GM 說明', () => {
  it('有解答、線索、提示與解開後的文字', () => {
    const lib = gmText(SAMPLES.library, made(SAMPLES.library));
    expect(lib).toContain('線索：第三排書架後面有門');
    expect(lib).toMatch(/圖書館：第 \d+ 列第 \d+ 欄起往/);
    const sewer = gmText(SAMPLES.sewer, made(SAMPLES.sewer));
    expect(sewer).toMatch(/正解路線（\d+ 格）：往下/);
    const crest = gmText(SAMPLES.crest, made(SAMPLES.crest));
    expect(crest).toContain('■■■■■■■■■■■■■■■');
    const safe = gmText(SAMPLES.safe, made(SAMPLES.safe));
    expect(safe).toContain('答案格：A＝');
    expect(safe.match(/^\d+\. /gm)).toHaveLength(12);
    for (const id of SAMPLE_IDS)
      expect(gmText(SAMPLES[id], made(SAMPLES[id]))).toContain(SAMPLES[id].ending);
  });
});
