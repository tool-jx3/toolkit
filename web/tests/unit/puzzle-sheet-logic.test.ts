/**
 * 謎題紙產生器的四種題目：做好之後都用測試自己寫的方法再解一遍（不用工具自己的檢查），大量亂數驗證。
 */
import { describe, expect, it } from 'vitest';
import { createRandom } from '../../src/core/timeline/random';
import { fillerPool, toCells } from '../../src/tools/puzzle-sheet/letters';
import {
  countRoutes,
  type MazeGates,
  type MazePuzzle,
  type MazeSettings,
  makeMaze,
  route,
} from '../../src/tools/puzzle-sheet/maze';
import {
  analyze,
  chooseGivens,
  cluesOf,
  makeNonogram,
  type Picture,
  pictureFrom,
  pushLine,
  runsOf,
  suggestEdits,
} from '../../src/tools/puzzle-sheet/nonogram';
import {
  countGrids,
  gradeGrid,
  type Level4,
  makeSudoku,
  type SudokuPuzzle,
  symbolsOf,
} from '../../src/tools/puzzle-sheet/sudoku';
import {
  type Level3,
  makeWords,
  parseWords,
  type WordPuzzle,
  type WordSettings,
} from '../../src/tools/puzzle-sheet/wordsearch';

/* ---------- 找字 ---------- */

const W: WordSettings = {
  level: 2,
  auto: true,
  cols: 12,
  rows: 12,
  filler: 'auto',
  custom: '',
  message: '',
  tail: 'mark',
  mark: '・',
  upper: true,
};

/** 測試自己的找法：把每一條線（橫、直、兩種斜，正反）抽成一串，數詞出現幾次；回文正反算同一處 */
function occurrences(p: WordPuzzle, word: string[]): number {
  const at = (r: number, c: number) => p.grid[r * p.cols + c];
  const hits = new Set<string>();
  for (let r = 0; r < p.rows; r++)
    for (let c = 0; c < p.cols; c++)
      for (const dr of [-1, 0, 1])
        for (const dc of [-1, 0, 1]) {
          if (!dr && !dc) continue;
          const cells: number[] = [];
          for (let i = 0; i < word.length; i++) {
            const y = r + dr * i;
            const x = c + dc * i;
            if (y < 0 || x < 0 || y >= p.rows || x >= p.cols || at(y, x) !== word[i]) break;
            cells.push(y * 100 + x);
          }
          if (cells.length === word.length) hits.add(cells.sort((a, b) => a - b).join());
        }
  return hits.size;
}

const HAN_WORDS =
  '圖書館 借書證 地下室 煤油燈 懷錶 舊照片 教堂 鐘樓 羅盤 日記本 守墓人 銀鑰匙 雨夜 站長室 時刻表 月台 行李箱 電報 信封 墨水瓶 望遠鏡 燈塔 潮汐 漁港 鐵門 井底 祭壇 蠟燭 面具 指紋'.split(
    ' ',
  );
const EN_WORDS =
  'mansion lantern compass diary cellar ritual whisper shadow harbor telegram portrait candle archive basement keyhole'.split(
    ' ',
  );
const BPMF_WORDS = ['ㄧㄠˋ ㄕˊ', 'ㄇㄧˋ ㄇㄚˇ', 'ㄉㄥ ㄊㄚˇ', 'ㄒㄧㄣˋ', 'ㄓㄨㄥ ㄌㄡˊ'];

describe('找字', () => {
  it('字拆成格子：空白標點拿掉、聲調併進前一格、只有半形小寫換大寫、異體字與全形不動', () => {
    expect(toCells("Ice cream's 冰、淇淋", true)).toEqual(Array.from('ICECREAMS冰淇淋'));
    expect(toCells('ㄇㄧˋ ㄇㄚˇ', true)).toEqual(['ㄇ', 'ㄧˋ', 'ㄇ', 'ㄚˇ']);
    expect(toCells('ａＢ臺台01', true)).toEqual(['ａ', 'Ｂ', '臺', '台', '0', '1']);
    expect(toCells('ab', false)).toEqual(['a', 'b']);
  });

  it('詞表：提示、頓號分開、重複與太短的列出來', () => {
    const { entries, issues } = parseWords(
      '懷錶：停在三點\n教堂、鐘樓,燈塔\n燈\n教堂\ncat\nCAT',
      true,
    );
    expect(entries.map((e) => e.text)).toEqual(['懷錶', '教堂', '鐘樓', '燈塔', 'cat']);
    expect(entries[0].hint).toBe('停在三點');
    expect(issues).toEqual({ short: ['燈'], repeated: ['教堂', 'CAT'], over: 0 });
  });

  it('亂數 180 張：每個詞都在、只有一處、照這一級的方向、那句話照順序讀得出來', () => {
    const rnd = createRandom('words');
    for (let n = 0; n < 180; n++) {
      const src = n % 6 === 5 ? BPMF_WORDS : n % 3 === 2 ? EN_WORDS : HAN_WORDS;
      const count = Math.min(src.length, rnd.int(3, 16));
      const words = [...new Set(Array.from({ length: count }, () => rnd.pick(src)))];
      const { entries } = parseWords(words.join('\n'), true);
      const message = n % 2 ? '第三排書架後面有門'.slice(0, rnd.int(2, 9)) : '';
      const level = rnd.int(1, 3) as Level3;
      const s: WordSettings = {
        ...W,
        level,
        message,
        tail: n % 4 === 1 ? 'mark' : 'random',
        filler: n % 5 === 0 ? 'words' : 'auto',
      };
      const p = makeWords(entries, s, 1000 + n) as WordPuzzle;
      expect(p.unplaced, `${n}`).toEqual([]);
      expect(p.missing).toBe(0);
      expect(p.extra).toEqual([]);
      expect(p.placed).toHaveLength(entries.length);
      for (const pl of p.placed) {
        const word = entries[pl.word].cells;
        expect(pl.cells.map((k) => p.grid[k])).toEqual(word);
        expect(pl.way).toBeLessThan({ 1: 2, 2: 4, 3: 8 }[level]);
        expect(occurrences(p, word), `${n} ${word.join('')}`).toBe(1);
      }
      expect(p.grid.every((c) => c !== '')).toBe(true);
      /* 沒圈到的格子照順序讀，開頭就是那句話 */
      const used = new Set(p.placed.flatMap((x) => x.cells));
      const left = p.grid.filter((_, k) => !used.has(k)).join('');
      if (message) {
        expect(left.startsWith(message)).toBe(true);
        if (s.tail === 'mark') expect(left.slice(message.length)).toMatch(/^・*$/);
      }
    }
  });

  it('同一組設定同一張；換題號就不同', () => {
    const { entries } = parseWords(HAN_WORDS.join('\n'), true);
    expect(makeWords(entries, W, 7)).toEqual(makeWords(entries, W, 7));
    expect(makeWords(entries, W, 7)?.grid).not.toEqual(makeWords(entries, W, 8)?.grid);
  });

  it('短的詞在長的詞裡面：就用那一處，不會多一個', () => {
    const { entries } = parseWords('圖書館\n圖書\n館', true);
    const p = makeWords(entries, W, 3) as WordPuzzle;
    expect(p.extra).toEqual([]);
    for (const e of entries) expect(occurrences(p, e.cells)).toBe(1);
  });

  it('放不下時說要加大到多少，照著加大就放得下', () => {
    const { entries } = parseWords(HAN_WORDS.slice(0, 12).join('\n'), true);
    const s: WordSettings = {
      ...W,
      auto: false,
      cols: 6,
      rows: 6,
      message: '第三排書架後面有門請小心台階',
    };
    const p = makeWords(entries, s, 5) as WordPuzzle;
    expect(p.missing + p.unplaced.length).toBeGreaterThan(0);
    expect(p.need).not.toBeNull();
    const need = p.need as { cols: number; rows: number };
    const q = makeWords(entries, { ...s, ...need }, 5) as WordPuzzle;
    expect([q.missing, q.unplaced.length]).toEqual([0, 0]);
  });

  it('填充字：同一種文字的常用字、只用詞表的字、自己的字', () => {
    const pool = fillerPool(toCells('CAT狗狗狗', true), 'auto', '');
    expect(pool.some((c) => /[A-Z]/.test(c)) && pool.some((c) => c === '山')).toBe(true);
    expect(pool.some((c) => /[a-z0-9]/.test(c))).toBe(false);
    expect(new Set(fillerPool(['貓', '狗'], 'words', 'x'))).toEqual(new Set(['貓', '狗']));
    expect(fillerPool(['貓'], 'custom', '甲 乙')).toEqual(['甲', '乙']);
  });
});

/**
 * 和產生器無關的窮舉檢查：把盤面的每一條線（橫、直、兩種斜，正著與倒著）抽成一串字，在每一串裡找詞；
 * 位置記成排序過的格子。整段落在另一個詞擺的格子裡的是「避不開」，其他的是「多出來」。
 */
function auditByLines(p: WordPuzzle, words: string[][]) {
  const lines: number[][] = [];
  const add = (starts: [number, number][], dr: number, dc: number) => {
    for (const [r0, c0] of starts) {
      const line: number[] = [];
      for (let r = r0, c = c0; r >= 0 && c >= 0 && r < p.rows && c < p.cols; r += dr, c += dc)
        line.push(r * p.cols + c);
      lines.push(line, line.slice().reverse());
    }
  };
  const rows = Array.from({ length: p.rows }, (_, r) => r);
  const cols = Array.from({ length: p.cols }, (_, c) => c);
  add(
    rows.map((r) => [r, 0]),
    0,
    1,
  );
  add(
    cols.map((c) => [0, c]),
    1,
    0,
  );
  add(
    [
      ...rows.map((r): [number, number] => [r, 0]),
      ...cols.slice(1).map((c): [number, number] => [0, c]),
    ],
    1,
    1,
  );
  add(
    [
      ...cols.map((c): [number, number] => [0, c]),
      ...rows.slice(1).map((r): [number, number] => [r, p.cols - 1]),
    ],
    1,
    -1,
  );
  const spots = words.map((word) => {
    const found = new Map<string, number[]>();
    for (const line of lines)
      for (let i = 0; i + word.length <= line.length; i++) {
        const cells = line.slice(i, i + word.length);
        if (cells.every((k, j) => p.grid[k] === word[j])) {
          const sorted = cells.sort((a, b) => a - b);
          found.set(sorted.join(), sorted);
        }
      }
    return found;
  });
  const extra: [number, number][] = [];
  const inner: number[] = [];
  for (const { word, cells } of p.placed) {
    const mine = [...cells].sort((a, b) => a - b).join();
    expect(spots[word].has(mine)).toBe(true);
    const others = [...spots[word]].filter(([key]) => key !== mine).map(([, v]) => v);
    if (!others.length) continue;
    const held = (v: number[]) =>
      p.placed.some((q) => q.word !== word && v.every((k) => q.cells.includes(k)));
    if (others.every(held)) inner.push(word);
    else extra.push([word, spots[word].size]);
  }
  return { extra, inner };
}

describe('找字：每個詞在哪裡讀得出來', () => {
  it('重現：句子裡倒著讀得出詞表的詞——300 個題號都沒有漏報，也都排得掉', () => {
    const { entries } = parseWords('上海\n海上花\n船屋', true);
    const s: WordSettings = { ...W, level: 1, message: '約在海上的船屋見面' };
    for (let seed = 1; seed <= 300; seed++) {
      const p = makeWords(entries, s, seed) as WordPuzzle;
      const seen = auditByLines(
        p,
        entries.map((e) => e.cells),
      );
      expect(p.extra, `${seed}`).toEqual([]);
      expect(seen.extra).toEqual([]);
      /* 「上海」在「海上花」裡倒著也讀得出來，避不開，要列出來 */
      expect(p.inner.map((x) => x.word)).toEqual(seen.inner);
      expect(p.inner).toEqual([{ word: 0, hosts: [1] }]);
    }
  });

  it('亂數 320 題（字很少、互相包含、倒過來、句子裡有詞表的詞）：回報的和窮舉完全相同', () => {
    const rnd = createRandom('audit');
    const sets = ['上海花船屋', '大人天地上中小', '圖書館長借證鑰匙海上', 'ABCDE', 'ㄅㄆㄧㄨㄚ'];
    let clean = 0;
    let noted = 0;
    for (let n = 0; n < 320; n++) {
      const set = Array.from(sets[n % sets.length]);
      const word = (len: number) => Array.from({ length: len }, () => rnd.pick(set)).join('');
      const list: string[] = [];
      for (let i = rnd.int(2, 9); i > 0; i--) {
        const base = list.length && rnd.next() < 0.4 ? rnd.pick(list) : '';
        /* 四成從前面的詞改：倒過來、取一段、接一個字 */
        if (!base) list.push(word(rnd.int(2, 5)));
        else if (rnd.next() < 0.4) list.push(Array.from(base).reverse().join(''));
        else if (rnd.next() < 0.5) list.push(base.slice(0, Math.max(2, base.length - 1)));
        else list.push(base + word(1));
      }
      const { entries } = parseWords(list.join('\n'), true);
      const message =
        n % 3
          ? `${word(2)}${rnd.pick(list)}${word(1)}${Array.from(rnd.pick(list)).reverse().join('')}`
          : '';
      const fixed = n % 4 === 3;
      const s: WordSettings = {
        ...W,
        level: rnd.int(1, 3) as Level3,
        message,
        auto: !fixed,
        cols: rnd.int(5, 12),
        rows: rnd.int(5, 12),
        tail: n % 2 ? 'mark' : 'random',
        filler: n % 5 ? 'auto' : 'words',
      };
      const p = makeWords(entries, s, n + 1) as WordPuzzle;
      const seen = auditByLines(
        p,
        entries.map((e) => e.cells),
      );
      expect(
        p.extra.map((x) => [x.word, x.places]),
        `${n}`,
      ).toEqual(seen.extra);
      expect(
        p.inner.map((x) => x.word),
        `${n}`,
      ).toEqual(seen.inner);
      if (!p.extra.length) clean++;
      if (p.inner.length) noted++;
      for (const { word: w, hosts } of p.inner) for (const h of hosts) expect(h).not.toBe(w);
    }
    /* 排得掉的大多排掉了 */
    expect(clean).toBeGreaterThan(220);
    expect(noted).toBeGreaterThan(50);
  }, 120_000);

  it('自動大小：範例的詞表換 60 個題號，剩下的格子都只有 0～1 格；寬高可以不同', () => {
    const words =
      '圖書館 借書證 煤油燈 懷錶 舊照片 管理員 地下室 日記本 銀鑰匙 鐘樓 墨水瓶 雨傘'.split(' ');
    const { entries } = parseWords(words.join('\n'), true);
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const p = makeWords(entries, { ...W, message: '第三排書架後面有門' }, seed) as WordPuzzle;
      expect(p.spare, `${seed}`).toBeLessThanOrEqual(1);
      expect(p.extra).toEqual([]);
      shapes.add(`${p.cols}x${p.rows}`);
    }
    expect([...shapes].some((x) => x.split('x')[0] !== x.split('x')[1])).toBe(true);
    /* 填充字（難）：後面留一些格子放別的字 */
    const hard = makeWords(entries, { ...W, message: '第三排書架後面有門', tail: 'random' }, 1);
    expect(hard?.spare).toBeGreaterThan(8);
  });

  it('選的填充字不夠用時改用常用字，不會多湊出一個詞', () => {
    const { entries } = parseWords('啊啊\n啊啊啊\n啊啊啊啊', true);
    const p = makeWords(entries, { ...W, filler: 'words' }, 1) as WordPuzzle;
    expect(p.borrowed).toBeGreaterThan(0);
    expect(
      auditByLines(
        p,
        entries.map((e) => e.cells),
      ).extra,
    ).toEqual([]);
  });

  it('試到上限就停（用次數算）：很難排的也在合理的時間內，結果固定', () => {
    const rnd = createRandom('heavy');
    const list = Array.from({ length: 40 }, () =>
      Array.from({ length: rnd.int(2, 5) }, () => rnd.pick(Array.from('ABCD'))).join(''),
    ).join('\n');
    const { entries } = parseWords(list, true);
    const s: WordSettings = { ...W, message: 'ABCDDCBAABCDDCBAABCD' };
    const t = performance.now();
    const p = makeWords(entries, s, 1) as WordPuzzle;
    expect(performance.now() - t).toBeLessThan(40_000);
    expect(p.capped).toBe(true);
    expect(p.unplaced).toEqual([]);
    expect(makeWords(entries, s, 1)).toEqual(p);
  }, 120_000);
});

/* ---------- 迷宮 ---------- */

const M: MazeSettings = { cols: 12, rows: 12, level: 2, gates: 'corner', message: '', upper: true };

/** 測試自己的檢查：打通的邊兩邊一致、不通到外面、連通而且邊數＝格數 − 1（＝一棵樹，任兩格之間只有一條路） */
function expectTree(m: MazePuzzle) {
  const parent = m.open.map((_, k) => k);
  const root = (k: number): number => (parent[k] === k ? k : root(parent[k]));
  let edges = 0;
  m.open.forEach((bits, k) => {
    const r = Math.floor(k / m.cols);
    const c = k % m.cols;
    if (r === 0) expect(bits & 1).toBe(0);
    if (c === m.cols - 1) expect(bits & 2).toBe(0);
    if (r === m.rows - 1) expect(bits & 4).toBe(0);
    if (c === 0) expect(bits & 8).toBe(0);
    if (bits & 2) expect(m.open[k + 1] & 8).toBe(8);
    if (bits & 4) expect(m.open[k + m.cols] & 1).toBe(1);
    for (const to of [bits & 2 ? k + 1 : -1, bits & 4 ? k + m.cols : -1]) {
      if (to < 0) continue;
      edges++;
      expect(root(k)).not.toBe(root(to));
      parent[root(k)] = root(to);
    }
  });
  expect(edges).toBe(m.open.length - 1);
}

/** 從入口出發的每一條路（走到底或走到出口）依序讀到的字 */
function readings(m: MazePuzzle): { end: number; text: string }[] {
  const out: { end: number; text: string }[] = [];
  const stack = [{ at: m.start, from: -1, text: '' }];
  while (stack.length) {
    const { at, from, text } = stack.pop() as (typeof stack)[number];
    const now = text + m.letters[at];
    const next = (
      [
        [1, -m.cols],
        [2, 1],
        [4, m.cols],
        [8, -1],
      ] as const
    )
      .filter(([b, d]) => m.open[at] & b && at + d !== from)
      .map(([, d]) => at + d);
    if (at === m.goal || !next.length) out.push({ end: at, text: now });
    if (at !== m.goal) for (const to of next) stack.push({ at: to, from: at, text: now });
  }
  return out;
}

describe('迷宮', () => {
  it('亂數 120 個：只有一條路、路線不穿牆、難度越高路線越長', () => {
    const length = { 1: 0, 2: 0, 3: 0 };
    const gates: MazeGates[] = ['corner', 'vertical', 'horizontal', 'center'];
    const rnd = createRandom('maze');
    for (let n = 0; n < 120; n++) {
      const level = ((n % 3) + 1) as Level3;
      const s = { ...M, level, cols: rnd.int(5, 26), rows: rnd.int(5, 26), gates: gates[n % 4] };
      const m = makeMaze(s, n);
      expectTree(m);
      expect(countRoutes(m, m.start, m.goal)).toBe(1);
      expect(m.path[0]).toBe(m.start);
      expect(m.path.at(-1)).toBe(m.goal);
      expect(new Set(m.path).size).toBe(m.path.length);
      for (let i = 1; i < m.path.length; i++) {
        const d = m.path[i] - m.path[i - 1];
        const bit = d === 1 ? 2 : d === -1 ? 8 : d > 0 ? 4 : 1;
        expect(m.open[m.path[i - 1]] & bit).toBe(bit);
      }
      length[level] += m.path.length / (m.cols * m.rows);
    }
    expect(length[1]).toBeLessThan(length[2]);
    expect(length[2]).toBeLessThan(length[3]);
  });

  it('藏一句話：只有走對的路讀得出來；岔路讀到的第一個字就不是下一個字', () => {
    const message = '沿著水聲走到鐘樓下的鐵門';
    for (let n = 0; n < 60; n++) {
      const m = makeMaze({ ...M, message, level: ((n % 3) + 1) as Level3, cols: 14, rows: 11 }, n);
      expect(m.missing).toBe(0);
      expectTree(m);
      const all = readings(m);
      expect(all.filter((r) => r.end === m.goal).map((r) => r.text)).toEqual([message]);
      /* 走錯的路讀不出整句（最後一個字在出口前一格：只有在那一格才轉錯彎的例外） */
      for (const r of all)
        if (r.end !== m.goal && !route(m, m.start, r.end).includes(m.path.at(-2) as number))
          expect(r.text.startsWith(message)).toBe(false);
      /* 岔路也有字（不然看哪裡有字就知道怎麼走） */
      const onPath = new Set(m.path);
      const off = m.letters.filter((c, k) => c && !onPath.has(k)).length;
      const share = off / (m.open.length - m.path.length);
      expect(share).toBeGreaterThan(((message.length / m.path.length) * 1) / 3);
    }
  });

  it('放不下時說要加大到多少', () => {
    const message =
      '沿著水聲走到鐘樓下的鐵門再往左轉三次就會看見祭壇不要回頭也不要出聲數到七再開門';
    const s = { ...M, cols: 5, rows: 5, message };
    const m = makeMaze(s, 1);
    expect(m.missing).toBeGreaterThan(0);
    expect(m.need).not.toBeNull();
    expect(makeMaze({ ...s, ...(m.need as { cols: number; rows: number }) }, 1).missing).toBe(0);
  });

  it('同一組設定同一張', () => {
    expect(makeMaze({ ...M, message: '井底' }, 4)).toEqual(makeMaze({ ...M, message: '井底' }, 4));
    expect(makeMaze(M, 4).open).not.toEqual(makeMaze(M, 5).open);
  });
});

/* ---------- 數織 ---------- */

/** 測試自己的解法：小圖一列一列列出所有排法，數有幾個解（數到 2） */
function solutions(p: Picture): number {
  const { rows, cols } = cluesOf(p);
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);
  const options = rows.map((r) =>
    Array.from({ length: 1 << p.cols }, (_, v) => v).filter((v) =>
      same(runsOf(Array.from({ length: p.cols }, (_, c) => (v >> c) & 1)), r),
    ),
  );
  let n = 0;
  const pick: number[] = [];
  const bad = (upto: number) =>
    cols.some((want, c) => {
      const got = runsOf(pick.map((v) => (v >> c) & 1));
      if (upto === p.rows) return !same(got, want);
      return got.length > want.length || got.slice(0, -1).some((v, i) => v !== want[i]);
    });
  const go = (r: number) => {
    if (n >= 2) return;
    if (r === p.rows) {
      n++;
      return;
    }
    for (const v of options[r]) {
      pick.push(v);
      if (!bad(r + 1)) go(r + 1);
      pick.pop();
    }
  };
  go(0);
  return n;
}

const randomPicture = (cols: number, rows: number, density: number, seed: number): Picture => {
  const rnd = createRandom(seed);
  return pictureFrom(
    cols,
    rows,
    Array.from({ length: cols * rows }, () => (rnd.next() < density ? '1' : '0')).join(''),
  );
};

describe('數織', () => {
  it('一行的推理和「列出全部排法再取交集」相同（亂數 1500 行）', () => {
    const rnd = createRandom('line');
    for (let n = 0; n < 1500; n++) {
      const len = rnd.int(1, 11);
      const real = Array.from({ length: len }, () => (rnd.next() < 0.55 ? 1 : 0));
      const runs = runsOf(real);
      const line = Uint8Array.from(real, (v) => (rnd.next() < 0.3 ? (v ? 1 : 2) : 0));
      const all = Array.from({ length: 1 << len }, (_, v) =>
        Array.from({ length: len }, (_x, i) => (v >> i) & 1),
      ).filter(
        (a) =>
          runsOf(a).join() === runs.join() &&
          a.every((v, i) => line[i] === 0 || (line[i] === 1) === !!v),
      );
      const want = Array.from({ length: len }, (_, i) => {
        const on = all.filter((a) => a[i]).length;
        return on === all.length ? 1 : on === 0 ? 2 : 0;
      });
      expect(pushLine(line, runs)).toBe(true);
      expect([...line]).toEqual(want);
    }
    expect(pushLine(Uint8Array.from([2, 0, 0]), [3])).toBe(false);
  });

  it('只有一個解的判斷和窮舉相同；先給幾格之後就推得出整張圖（亂數 160 張小圖）', () => {
    const seen = { logic: 0, guess: 0, many: 0, unknown: 0 };
    for (let n = 0; n < 160; n++) {
      const p = randomPicture(5 + (n % 3), 5 + (n % 4), 0.45 + (n % 5) * 0.07, n);
      const a = analyze(p);
      seen[a.verdict]++;
      const count = solutions(p);
      expect(count === 1, `${n}`).toBe(a.verdict === 'logic' || a.verdict === 'guess');
      if (a.verdict === 'logic') expect(a.unsure).toEqual([]);
      else expect(a.unsure.length).toBeGreaterThan(0);
      expect(analyze(p, chooseGivens(p)).verdict).toBe('logic');
    }
    expect(seen.logic).toBeGreaterThan(20);
    expect(seen.many).toBeGreaterThan(20);
    expect(seen.unknown).toBe(0);
  });

  it('建議改的格子照著改就不用猜', () => {
    const p = pictureFrom(5, 5, '1000001000001000001000001');
    const a = analyze(p);
    expect(a.verdict).toBe('many');
    let tried = 0;
    for (let n = 0; n < 60; n++) {
      const q = randomPicture(8, 8, 0.6, 500 + n);
      const r = analyze(q);
      if (r.verdict === 'logic') continue;
      for (const k of suggestEdits(q, r.unsure)) {
        const cells = q.cells.slice();
        cells[k] = cells[k] ? 0 : 1;
        expect(analyze({ ...q, cells }).verdict).toBe('logic');
        tried++;
      }
    }
    expect(tried).toBeGreaterThan(5);
  });

  it('40 × 40 的亂圖也在合理的時間內做完', () => {
    const p = randomPicture(40, 40, 0.55, 9);
    const bits = [...p.cells].join('');
    const t = performance.now();
    const made = makeNonogram({ cols: 40, rows: 40, bits, help: true });
    expect(made?.verdict).toBe('logic');
    expect(performance.now() - t).toBeLessThan(40_000);
    expect(makeNonogram({ cols: 5, rows: 5, bits: '0'.repeat(25), help: false })).toBeNull();
  });
});

/* ---------- 數獨 ---------- */

/** 測試自己的解法：照順序一格一格試（數到 2） */
function plainSolve(g0: number[]): number[][] {
  const g = g0.slice();
  const out: number[][] = [];
  const ok = (k: number, d: number) => {
    const r = Math.floor(k / 9);
    const c = k % 9;
    for (let i = 0; i < 9; i++) {
      if (g[r * 9 + i] === d || g[i * 9 + c] === d) return false;
      if (
        g[(Math.floor(r / 3) * 3 + Math.floor(i / 3)) * 9 + Math.floor(c / 3) * 3 + (i % 3)] === d
      )
        return false;
    }
    return true;
  };
  const go = () => {
    if (out.length >= 2) return;
    let at = -1;
    let least: number[] = [];
    for (let k = 0; k < 81; k++) {
      if (g[k]) continue;
      const list = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => ok(k, d));
      if (at < 0 || list.length < least.length) {
        at = k;
        least = list;
      }
    }
    if (at < 0) {
      out.push(g.slice());
      return;
    }
    for (const d of least) {
      g[at] = d;
      go();
      g[at] = 0;
    }
  };
  go();
  return out;
}

function expectSudoku(p: SudokuPuzzle) {
  const all = plainSolve(p.given);
  expect(all).toHaveLength(1);
  expect(all[0]).toEqual(p.solution);
  /* 提示的步驟走完就是解答 */
  const g = p.given.slice();
  for (const s of p.steps) if (s.put) g[s.put.cell] = s.put.digit;
  expect(g).toEqual(p.solution);
}

describe('數獨', () => {
  it('四級各 12 題：唯一解、難度與提示數在範圍內、同一題號同一題', () => {
    const range: Record<Level4, [number, number]> = {
      1: [38, 42],
      2: [30, 34],
      3: [24, 31],
      4: [22, 28],
    };
    for (const level of [1, 2, 3, 4] as const)
      for (let seed = 1; seed <= 12; seed++) {
        const p = makeSudoku({ level, code: '', symbols: '' }, seed);
        expectSudoku(p);
        expect(p.clues).toBeGreaterThanOrEqual(range[level][0]);
        expect(p.clues).toBeLessThanOrEqual(range[level][1]);
        const hardest = Math.max(
          ...p.steps.map((s) =>
            s.id === 'only' || s.id === 'place'
              ? 1
              : s.id === 'locked'
                ? 2
                : s.id === 'pair' || s.id === 'triple'
                  ? 3
                  : 4,
          ),
        );
        expect(hardest).toBe(level <= 2 ? 1 : level === 3 ? Math.max(2, Math.min(3, hardest)) : 4);
        expect(p.answer).toEqual([]);
        if (seed === 1) expect(makeSudoku({ level, code: '', symbols: '' }, seed)).toEqual(p);
      }
  });

  it('藏數字：答案格是空格、照順序讀就是那串數字、唯一解與難度不變', () => {
    const codes = ['1924', '7', '1122', '99999', '123456789', '312312312'];
    codes.forEach((code, i) => {
      for (const level of [1, 3] as const) {
        const p = makeSudoku({ level, code, symbols: '' }, 40 + i);
        expect(p.problem, code).toBeNull();
        expectSudoku(p);
        expect(p.answer.map((k) => p.solution[k]).join('')).toBe(code);
        expect(new Set(p.answer).size).toBe(code.length);
        for (const k of p.answer) expect(p.given[k]).toBe(0);
        const q = makeSudoku({ level, code: '', symbols: '' }, 40 + i);
        expect(p.given.map(Boolean)).toEqual(q.given.map(Boolean));
      }
    });
  });

  it('代號一個字一個字切、全形和半形算同一個', () => {
    expect(symbolsOf('🎲🐱🔥🗝️👨‍👩‍👧🌙⭐🏰🕯️')).toEqual({
      list: ['🎲', '🐱', '🔥', '🗝️', '👨‍👩‍👧', '🌙', '⭐', '🏰', '🕯️'],
      ok: true,
    });
    const p = makeSudoku({ level: 1, code: '👨‍👩‍👧🗝️', symbols: '🎲🐱🔥🗝️👨‍👩‍👧🌙⭐🏰🕯️' }, 5);
    expect(p.problem).toBeNull();
    expect(p.answer.map((k) => p.symbols[p.solution[k] - 1])).toEqual(['👨‍👩‍👧', '🗝️']);
    /* 1 和 １ 讀答案時分不出來，所以檢查時也算重複 */
    expect(symbolsOf('1１2345678').ok).toBe(false);
    expect(makeSudoku({ level: 1, code: '12', symbols: '1１2345678' }, 5).problem).toBe('symbols');
    expect(makeSudoku({ level: 1, code: '１-２', symbols: '' }, 5).answer).toHaveLength(2);
  });

  it('做不到的數字說原因：有 0、太長、同一個數字太多次', () => {
    const problem = (code: string, symbols = '') =>
      makeSudoku({ level: 1, code, symbols }, 2).problem;
    expect(problem('1905')).toBe('zero');
    expect(problem('12a4')).toBe('unknown');
    expect(problem('1234567891234')).toBe('long');
    expect(problem('1111111111')).toBe('repeat');
    expect(problem('１９-２４')).toBeNull();
    expect(problem('12', '甲乙丙')).toBe('symbols');
  });

  it('文字數獨：9 個自己的字，藏一個詞', () => {
    const p = makeSudoku({ level: 2, code: '井底月', symbols: '月光下的井底藏鑰匙' }, 3);
    expect(p.problem).toBeNull();
    expect(p.answer.map((k) => p.symbols[p.solution[k] - 1]).join('')).toBe('井底月');
  });

  it('數解的個數與分級', () => {
    expect(countGrids(new Array(81).fill(0), 2)).toBe(2);
    const twice = new Array(81).fill(0);
    twice[0] = 5;
    twice[1] = 5;
    expect(countGrids(twice)).toBe(0);
    expect(gradeGrid(new Array(81).fill(0)).level).toBeNull();
  });
});
