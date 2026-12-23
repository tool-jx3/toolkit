/** 2026-12-23 第九批的謎題規則：滑塊、石板、旋律、棋局、秘匿信封、天平 */
import { describe, expect, it } from 'vitest';
import { FAKES, leastWeighs, treeLines, weighTree } from '@/tools/balance-puzzle/rules';
import {
  afterMoves,
  applyMove,
  gridOf,
  KINDS,
  moveText,
  PUZZLE,
  parseFen,
  promoted,
  START,
  setupOf,
  toFen,
} from '@/tools/board-game/rules';
import {
  answerOf,
  codeOf,
  degreeName,
  isBlack,
  KEYS,
  keyboardOf,
  parseMelody,
  staffOf,
} from '@/tools/melody-puzzle/rules';
import { codeProblem, makeCodes, tidyCode } from '@/tools/secret-letter/rules';
import {
  isOut,
  LEVEL_IDS,
  LEVELS,
  makeSlide,
  occupied,
  room,
  slid,
  solve as solveSlide,
} from '@/tools/slide-puzzle/rules';
import {
  LINKS,
  makeLights,
  solve as solveLights,
  LEVEL_IDS as TILE_LEVELS,
  touchOf,
} from '@/tools/tile-lights/rules';

describe('滑塊機關', () => {
  const all = [5, 6].flatMap((size) =>
    LEVEL_IDS.flatMap((level) =>
      [1, 2, 3].map((seed) => ({ size, level, seed, stones: seed - 1 })),
    ),
  );
  it.each(all)('$size × $size、$level、第 $seed 題：照解法滑得出去，而且是最少步數', (o) => {
    const s = makeSlide(o);
    /* 沒有疊在一起、沒有超出去 */
    const cells = s.blocks.reduce((a, b) => a + b.len, 0) + s.stones.length;
    expect(occupied(s).filter((v) => v !== -1)).toHaveLength(cells);
    expect(isOut(s)).toBe(false);
    let blocks = s.blocks;
    for (const step of s.steps) {
      const [back, fore] = room({ ...s, blocks }, step.block);
      expect(step.by).not.toBe(0);
      expect(step.by).toBeGreaterThanOrEqual(-back);
      expect(step.by).toBeLessThanOrEqual(fore);
      blocks = slid(blocks, step);
    }
    expect(isOut({ ...s, blocks })).toBe(true);
    expect(solveSlide(s)).toHaveLength(s.steps.length);
    expect(s.steps.length).toBeLessThanOrEqual(LEVELS[o.level][1]);
  });
  it('同一個編號每次都是同一題；太難的退一步也不會沒有題目', () => {
    const o = { size: 6, level: 'hard', stones: 1, seed: 7 } as const;
    expect(makeSlide(o)).toEqual(makeSlide(o));
    expect(makeSlide(o).steps.length).toBeGreaterThanOrEqual(6);
  });
});

describe('石板機關', () => {
  /** 按下去之後的樣子 */
  const press = (touch: number[][], start: boolean[], list: number[]) => {
    const now = [...start];
    for (const i of list) for (const j of touch[i]!) now[j] = !now[j];
    return now;
  };
  const all = LINKS.flatMap((link) =>
    TILE_LEVELS.flatMap((level) =>
      [
        [3, 3, 0],
        [4, 4, 2],
        [7, 5, 6],
      ].flatMap(([cols, rows, holes]) =>
        [true, false].map((lit) => ({
          link,
          level,
          cols: cols!,
          rows: rows!,
          holes: holes!,
          lit,
          seed: 3,
        })),
      ),
    ),
  );
  it.each(all)('$link、$level、$cols × $rows、缺 $holes 塊、全亮 $lit：照解答按完就解開', (o) => {
    const s = makeLights(o);
    expect(s.press.length).toBeGreaterThan(0);
    const live = s.start.map((_, i) => i).filter((i) => !s.holes.includes(i));
    expect(live.every((i) => s.start[i] === o.lit)).toBe(false);
    const end = press(s.touch, s.start, s.press);
    expect(live.every((i) => end[i] === o.lit)).toBe(true);
  });
  it('最少步數和暴力找的一樣（3 × 3 全部的按法）', () => {
    for (const link of LINKS) {
      const touch = touchOf(3, 3, link, []);
      const best = new Map<string, number>();
      for (let m = 0; m < 512; m++) {
        const list = [...Array(9).keys()].filter((i) => (m >> i) & 1);
        const key = press(touch, Array(9).fill(false), list).join();
        best.set(key, Math.min(best.get(key) ?? 99, list.length));
      }
      for (let m = 1; m < 512; m += 7) {
        const want = [...Array(9).keys()].map((i) => !!((m >> i) & 1));
        expect(solveLights(touch, want)?.length).toBe(best.get(want.join()));
      }
    }
  });
});

describe('旋律謎題', () => {
  it('簡譜的寫法：升降、高低八度、拍子、小節、全形、看不懂的字', () => {
    const m = parseMelody("１ #2 3b 4' 5, | 6- 7_ 1. 0 ｜ x");
    expect(m.bars.map((b) => b.length)).toEqual([5, 4]);
    expect(m.bad).toEqual(['x']);
    const [a, b] = m.bars as [(typeof m.bars)[0], (typeof m.bars)[0]];
    expect(a.map((n) => [n.degree, n.acc, n.oct])).toEqual([
      [1, 0, 0],
      [2, 1, 0],
      [3, -1, 0],
      [4, 0, 1],
      [5, 0, -1],
    ]);
    expect(b.map((n) => n.beats)).toEqual([2, 0.5, 1.5, 1]);
    expect(parseMelody('3 b7').bars[0]!.map((n) => n.acc)).toEqual([0, -1]);
    expect(parseMelody('').bars).toEqual([[]]);
  });
  it('答案不含休止；鍵盤蓋得住每一個音，頭尾是白鍵', () => {
    for (const key of KEYS) {
      const midi = answerOf(parseMelody("1 2 3 4 5 6 7 1' 0 5,"), key);
      expect(midi).toHaveLength(9);
      expect(codeOf(midi).split('-')).toHaveLength(9);
      const k = keyboardOf(midi);
      expect(k.from).toBeLessThanOrEqual(Math.min(...midi));
      expect(k.to).toBeGreaterThanOrEqual(Math.max(...midi));
      expect(isBlack(k.from) || isBlack(k.to)).toBe(false);
      expect(midi.slice(0, 7).map((v) => degreeName(v, key))).toEqual([...'1234567']);
    }
    expect(answerOf(parseMelody('1 3 5'), 'C')).toEqual([60, 64, 67]);
  });
  it('五線譜的高度與升降記號', () => {
    const [mi, fa] = parseMelody('3 #4').bars[0]!;
    expect(staffOf(mi!, 'C')).toEqual({ step: 0, sign: null, name: 'E' });
    expect(staffOf(fa!, 'C')).toMatchObject({ step: 1, sign: 1 });
    /* D 大調的 3 是 F♯，調號裡已經有了 */
    expect(staffOf(mi!, 'D')).toEqual({ step: 1, sign: null, name: 'F♯' });
    /* F 大調的升 4：B♭ 變成還原的 B */
    expect(staffOf(fa!, 'F')).toMatchObject({ sign: 0, name: 'B' });
  });
});

describe('棋局道具', () => {
  it('開局、殘局讀進來再寫出去一模一樣；讀不懂的回傳 null', () => {
    for (const kind of KINDS) {
      if (kind === 'go') continue;
      const g = gridOf(kind, '9');
      for (const fen of [START[kind], PUZZLE[kind].fen!])
        expect(toFen(parseFen(kind, fen, g)!, g)).toBe(fen);
      expect(parseFen(kind, '9/9', g)).toBeNull();
      expect(parseFen(kind, START[kind].replace('/', '/x'), g)).toBeNull();
    }
    const g = gridOf('xiangqi', '9');
    expect(toFen(parseFen('xiangqi', START.xiangqi.replace(/N/g, 'H'), g)!, g)).toBe(START.xiangqi);
  });
  it('附的殘局走得完，記法看得懂', () => {
    const say = (kind: 'chess' | 'xiangqi' | 'go' | 'shogi') => {
      const g = gridOf(kind, '9');
      const { cells, moves } = setupOf(kind, '9', 'puzzle');
      return moves.map((m, i) => {
        const before = afterMoves(cells, moves.slice(0, i), kind, g);
        expect(m.from < 0 ? m.as : before[m.from]).toBeTruthy();
        return moveText(kind, before, m, g);
      });
    };
    expect(say('chess')).toEqual(['白后 e2→e8', '黑車 d8→e8', '白車 e1→e8']);
    expect(say('xiangqi')[0]).toBe('俥九進二');
    expect(say('shogi')).toEqual(['▲5二金打']);
    expect(say('go')).toEqual(['黑 B9']);
  });
  it('圍棋：沒有氣的提掉，自己有氣的留著', () => {
    const c = Array<string>(81).fill('');
    c[0] = 'W';
    c[1] = 'B';
    const after = applyMove(c, { from: -1, to: 9, as: 'B' }, 9, true);
    expect(after[0]).toBe('');
    expect(after[9]).toBe('B');
    /* 兩塊連在一起的 */
    c[2] = 'W';
    expect(applyMove(c, { from: -1, to: 11, as: 'B' }, 9, true)[2]).toBe('W');
  });
  it('兵走到底線變成后', () => {
    const g = gridOf('chess', '9');
    expect(promoted('chess', 'P', 3, g)).toBe('Q');
    expect(promoted('chess', 'p', 60, g)).toBe('q');
    expect(promoted('chess', 'P', 12, g)).toBeUndefined();
    expect(promoted('xiangqi', 'P', 3, g)).toBeUndefined();
  });
});

describe('秘匿信封的密碼', () => {
  it('不分大小寫、全形半形、空白', () => {
    expect(tidyCode(' ｋ７ rＭ ')).toBe('k7rm');
  });
  it('產生的都不一樣，沒有容易看錯的字', () => {
    const list = makeCodes(12, 5);
    expect(new Set(list).size).toBe(12);
    for (const c of list) expect(c).toMatch(/^[^0O1IL5S2Z8BUV]{4}$/);
    expect(makeCodes(12, 5)).toEqual(list);
    expect(makeCodes(12, 6)).not.toEqual(list);
  });
  it('沒有密碼、和別封一樣會指出來', () => {
    const l = [{ code: 'ab' }, { code: ' ＡＢ' }, { code: '' }, { code: 'c' }];
    expect(l.map((_, i) => codeProblem(l, i))).toEqual(['same', 'same', 'empty', null]);
  });
});

describe('天平謎題', () => {
  type Branch = ReturnType<typeof weighTree>['next'][number];
  /** 假的是 coin 號、比較重或輕時，照秤法走到哪裡、秤了幾次 */
  const follow = (n: number, fake: (typeof FAKES)[number], coin: number, heavy: boolean) => {
    let b: Branch = weighTree(n, fake);
    let times = 0;
    while (b && !('coin' in b)) {
      expect(b.left).toHaveLength(b.right.length);
      expect(new Set([...b.left, ...b.right]).size).toBe(b.left.length * 2);
      times++;
      const side = b.left.includes(coin) ? 0 : b.right.includes(coin) ? 1 : 2;
      b = b.next[side === 2 ? 2 : heavy ? side : 1 - side] as Branch;
    }
    return { found: b && 'coin' in b ? b.coin : null, times };
  };
  it.each(FAKES)('%s：3～13 枚，不管哪一枚是假的都找得到，不超過最少次數', (fake) => {
    for (let n = 3; n <= 13; n++) {
      const most = leastWeighs(n, fake);
      let longest = 0;
      for (let c = 1; c <= n; c++)
        for (const heavy of fake === 'unknown' ? [true, false] : [fake === 'heavy']) {
          const r = follow(n, fake, c, heavy);
          expect(r.found, `${n} 枚的第 ${c} 枚`).toBe(c);
          longest = Math.max(longest, r.times);
        }
      expect(longest).toBe(most);
    }
  });
  it('已知的次數：9 枚知道輕重 2 次、12 枚不知道輕重 3 次', () => {
    expect(leastWeighs(9, 'heavy')).toBe(2);
    expect(leastWeighs(10, 'light')).toBe(3);
    expect(leastWeighs(12, 'unknown')).toBe(3);
    expect(leastWeighs(13, 'unknown')).toBe(3);
  });
  it('寫成一行一行的秤法', () => {
    const lines = treeLines(weighTree(9, 'heavy'), '');
    expect(lines[0]!.text).toMatch(/^先秤 1、2、3 和 4、5、6/);
    expect(lines.every((l) => l.text && !l.text.includes('undefined'))).toBe(true);
    expect(lines.filter((l) => l.text.includes('假的是'))).toHaveLength(9);
  });
});
