/** 2026-12-23 第十二～十四批的計算：六種謎題、登記簿與菜單的寫法、牌型、腳印、六十四卦、約團時段 */
import { describe, expect, it } from 'vitest';
import {
  castLines,
  changed,
  drawRunes,
  hexagram,
  isYang,
  type Line,
  linesOf,
  RUNES,
  toss,
} from '@/tools/divination/rules';
import { hexName, hexSay, hexTitle, lineName, RUNE, resultText } from '@/tools/divination/strings';
import { parseFloors, parseOrder } from '@/tools/elevator-panel/rules';
import { curve, lengthOf, steps } from '@/tools/footprint-trail/rules';
import { coordinates, makePlan, secretChars } from '@/tools/hole-letter/rules';
import { parseBatch, statRows } from '@/tools/item-card/strings';
import {
  KINDS as JUG_KINDS,
  LEVEL_IDS,
  LEVELS,
  makeJugs,
  pour,
  solve,
} from '@/tools/jug-puzzle/rules';
import { parseRows } from '@/tools/ledger-prop/strings';
import { distances, fullRoute, makeMaze } from '@/tools/maze-walk/rules';
import { parseMenu } from '@/tools/menu-prop/strings';
import { parsePeople } from '@/tools/name-card/strings';
import {
  bestHand,
  blackjack,
  type Card,
  compare as compareHands,
  deal,
  fullDeck,
  HANDS,
  parseCards,
} from '@/tools/playing-cards/rules';
import { candidates, compare, makePotion } from '@/tools/potion-puzzle/rules';
import { numberText, parseRules, plainRule, wrapRuns } from '@/tools/rule-notice/rules';
import {
  cleanDates,
  dateLabel,
  decodeReply,
  encodeForm,
  encodeReply,
  type Form,
  findReplies,
  keyOf,
  type Mark,
  type Marks,
  merge,
  ranked,
  readForm,
  scores,
} from '@/tools/time-poll/rules';
import { bestText, replyText } from '@/tools/time-poll/strings';
import { answerCode, holds, makeTruth, solve as solveTruth } from '@/tools/truth-puzzle/rules';

describe('誰在說謊', () => {
  const all = (['kinds', 'culprit'] as const).flatMap((mode) =>
    (['easy', 'hard'] as const).flatMap((level) =>
      [3, 5, 8].flatMap((people) => [1, 2].map((seed) => ({ mode, level, people, seed, lies: 2 }))),
    ),
  );
  it.each(all)('$mode、$level、$people 人、第 $seed 題：只有一種可能，而且就是答案', (o) => {
    const t = makeTruth(o);
    expect(t.claims).toHaveLength(o.people);
    const list = solveTruth(t.mode, t.claims, t.lies);
    if (o.mode === 'kinds') expect(list).toEqual([t.answer]);
    else expect(new Set(list.map((w) => w.who))).toEqual(new Set([t.answer.who]));
    /* 老實人說的是真的，說謊的人說的是假的 */
    t.claims.forEach((c, i) => {
      expect(holds(c, t.answer)).toBe(!t.answer.liars[i]);
    });
    expect(answerCode(t)).toMatch(o.mode === 'kinds' ? /^[LT]+$/ : /^W\d$/);
    expect(makeTruth(o)).toEqual(t);
  });
});

describe('挖洞的信', () => {
  it('在自己寫的信裡找到密語；洞的字就是密語', () => {
    const p = makePlan({
      mode: 'letter',
      secret: '快跑！',
      letter: '今天過得很快樂，\n早上去河邊跑步。',
      cols: 6,
      seed: 1,
    });
    expect(p.missing).toEqual([]);
    expect(p.inOrder).toBe(true);
    expect(p.holes.map((h) => p.grid.cells[h.at]).join('')).toBe('快跑');
    expect(coordinates(p)).not.toBe('');
  });
  it('少了字、順序不對都說得出來', () => {
    const p = makePlan({ mode: 'letter', secret: '跑快鬼', letter: '快樂地跑', cols: 6, seed: 1 });
    expect(p.missing).toEqual(['鬼']);
    expect(p.inOrder).toBe(false);
  });
  it('亂字裡照順序藏得下整句，同一個字不會在別的地方出現', () => {
    for (const seed of [1, 2, 3]) {
      const secret = '鑰匙在鐘的後面不要相信管家';
      const p = makePlan({ mode: 'scatter', secret, letter: '', cols: 12, seed });
      const at = p.holes.map((h) => h.at);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      expect(p.holes.map((h) => h.ch)).toEqual(secretChars(secret));
      expect(p.grid.cells.filter((c) => c === '鐘')).toHaveLength(1);
    }
  });
});

describe('煉金配方', () => {
  it('對了幾樣、順序不對幾樣（重複的不會算兩次）', () => {
    expect(compare([0, 1, 2], [0, 2, 1])).toEqual([1, 2]);
    expect(compare([0, 0, 1], [1, 0, 2])).toEqual([1, 1]);
    expect(compare([3, 3, 3], [3, 0, 1])).toEqual([1, 0]);
  });
  it.each([
    { kinds: 4, slots: 3, repeat: false },
    { kinds: 6, slots: 4, repeat: false },
    { kinds: 6, slots: 4, repeat: true },
    { kinds: 8, slots: 5, repeat: false },
  ])('$kinds 種放 $slots 樣（重複 $repeat）：紀錄合起來只剩配方', (o) => {
    for (const seed of [1, 2]) {
      const p = makePotion({ ...o, seed });
      expect(candidates(p.kinds, p.slots, o.repeat, p.trials)).toEqual([p.recipe]);
      for (const t of p.trials) expect(t.hit).toBeLessThan(p.slots);
    }
  });
});

describe('電梯面板', () => {
  it('樓層與順序的寫法；重複的樓層不算、不認得的說得出來', () => {
    const f = parseFloors('3｜病房｜一張床\nB1|停屍間\n3｜重複\n\n1');
    expect(f.map((v) => v.label)).toEqual(['3', 'B1', '1']);
    expect(f[0]).toEqual({ label: '3', name: '病房', scene: '一張床' });
    expect(parseOrder('1 b1→3，9', f)).toEqual({ order: [2, 1, 0], unknown: ['9'] });
  });
});

describe('迷宮探索', () => {
  it.each([
    { cols: 5, rows: 5, loops: 0, notes: 3, keys: 1 },
    { cols: 12, rows: 8, loops: 40, notes: 8, keys: 3 },
    { cols: 9, rows: 9, loops: 100, notes: 0, keys: 0 },
  ])('$cols × $rows、打通 $loops：每一格都走得到，走得到出口', (o) => {
    for (const seed of [1, 2, 3]) {
      const m = makeMaze({ ...o, seed });
      const d = distances(m, m.start);
      m.wall.forEach((v, i) => {
        if (!v) expect(d[i]).toBeGreaterThanOrEqual(0);
      });
      expect(m.notes).toHaveLength(o.notes);
      expect(m.keys).toHaveLength(o.keys);
      /* 東西不會疊在一起，也不在起點 */
      const things = [...m.notes, ...m.keys];
      expect(new Set([...things, m.start]).size).toBe(things.length + 1);
      const path = fullRoute(m);
      expect(path[0]).toBe(m.start);
      expect(path.at(-1)).toBe(m.gate);
      for (const k of m.keys) expect(path).toContain(k);
      path.slice(1).forEach((c, i) => {
        expect([1, m.w]).toContain(Math.abs(c - path[i]!));
        expect(m.wall[c]).toBe(0);
      });
    }
  });
});

describe('倒水謎題', () => {
  const all = JUG_KINDS.flatMap((kind) =>
    LEVEL_IDS.flatMap((level) => [2, 3, 4].map((count) => ({ kind, level, count }))),
  );
  it.each(all)('$kind、$level、$count 個：照解法倒得出來', (o) => {
    const j = makeJugs({ ...o, seed: 1 });
    expect(j.sizes).toHaveLength(o.count);
    expect(j.start).not.toContain(j.target);
    let now = j.start;
    for (const s of j.steps) {
      now = pour(j.sizes, now, s);
      expect(now).toEqual(s.now);
    }
    expect(now).toContain(j.target);
    /* 兩個容器互相倒變化很少，不一定到得了指定的難度 */
    if (o.count > 2) expect(j.steps.length).toBeGreaterThanOrEqual(LEVELS[o.level][0]);
  });
  it('倒不出來的說沒有解；經典題是最少步數', () => {
    expect(solve({ kind: 'closed', sizes: [8, 4, 2], start: [8, 0, 0], target: 3 })).toBeNull();
    expect(solve({ kind: 'closed', sizes: [8, 5, 3], start: [8, 0, 0], target: 4 })).toHaveLength(
      6,
    );
    expect(solve({ kind: 'tap', sizes: [5, 3], start: [0, 0], target: 4 })).toHaveLength(6);
  });
});

describe('道具的寫法', () => {
  it('登記簿：劃掉、圈起來、紅字、少的格子補空的', () => {
    const [a, b, c] = parseRows('-王小明｜12:00\n*!李四|13:00｜多的\n', 2, 10);
    expect(a).toMatchObject({ struck: true, ringed: false });
    expect(b).toMatchObject({
      ringed: true,
      cells: [{ text: '李四', red: true }, { text: '13:00' }],
    });
    expect(c).toBeUndefined();
    expect(parseRows('只有名字', 3, 10)[0]!.cells.map((v) => v.text)).toEqual(['只有名字', '', '']);
    expect(parseRows('', 3, 10)).toEqual([]);
  });
  it('守則：空一行跳號、後來加的沒有號碼、塗黑的字不會出現在文字裡', () => {
    const r = parseRules('不要回頭\n\n如果看到[[第三個人]]\n+((快走))\n-可以開燈', 30);
    expect(r.map((v) => v.no)).toEqual([1, 3, 0, 4]);
    expect(r[3]!.struck).toBe(true);
    expect(plainRule(r[1]!, 'dot')).toBe('3. 如果看到████');
    expect(r[2]!.runs).toEqual([{ text: '快走', style: 'red' }]);
    expect(numberText(12, 'han')).toBe('十二、');
    const lines = wrapRuns([{ text: '一二三四五，六七八', style: 'plain' }], 20, 100);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(l[0]!.run.text).not.toMatch(/^，/);
  });
  it('菜單：分類、推薦、賣完、價錢的寫法、不是數字的價錢照寫', () => {
    const g = parseMenu('水｜0\n# 主菜\n*燉肉｜12｜很燙\n-魚|時價', '@ 銀', 60);
    expect(g.map((v) => v.title)).toEqual(['', '主菜']);
    expect(g[0]!.items[0]!.price).toBe('0 銀');
    expect(g[1]!.items[0]).toMatchObject({ star: true, about: '很燙', price: '12 銀' });
    expect(g[1]!.items[1]).toMatchObject({ gone: true, price: '時價' });
  });
  it('名片：一行一個人', () => {
    expect(parsePeople('王｜經理\n\n李|店長|02', 20)).toHaveLength(2);
  });
  it('卡片：數值一行一個；從試算表貼上一整批', () => {
    expect(statRows('傷害｜1d6\nHP|10|多的\n\n只有名字')).toEqual([
      ['傷害', '1d6'],
      ['HP', '10 多的'],
      ['只有名字', ''],
    ]);
    expect(parseBatch('長劍\t武器\t傷害｜1d8；重量｜1\t說明\t小字\n\n盾', 10)).toEqual([
      { name: '長劍', type: '武器', stats: '傷害｜1d8\n重量｜1', body: '說明', flavor: '小字' },
      { name: '盾', type: '', stats: '', body: '', flavor: '' },
    ]);
    expect(parseBatch('一\n二\n三', 2)).toHaveLength(2);
  });
});

describe('撲克牌', () => {
  const hand = (t: string) => bestHand(parseCards(t).cards)!;
  it('各種寫法都看得懂', () => {
    expect(parseCards('♠A 紅心10 方塊 J CK DT 鬼牌 小鬼 ?').cards).toEqual([
      'S1',
      'H10',
      'D11',
      'C13',
      'D10',
      'X1',
      'X2',
      '?',
    ] satisfies Card[]);
    expect(parseCards('S14 龍').bad).toEqual(['S14', '龍']);
  });
  it.each([
    ['SA SK SQ SJ S10', '皇家同花順'],
    ['H5 H4 H3 H2 HA', '同花順'],
    ['S9 H9 D9 C9 S2', '四條'],
    ['S9 H9 D9 C2 S2', '葫蘆'],
    ['S2 S5 S9 SJ SK', '同花'],
    ['SA H2 D3 C4 S5', '順子'],
    ['S9 H9 D9 C3 S2', '三條'],
    ['S9 H9 D3 C3 S2', '兩對'],
    ['S9 H9 D4 C3 S2', '一對'],
    ['S9 H7 D4 C3 S2', '高牌'],
    ['S9 H9 D9 C2 S2 HK DK', '葫蘆'],
  ])('%s 是%s', (t, name) => {
    expect(HANDS[hand(t).kind]).toBe(name);
  });
  it('同樣牌型比大小：A 開頭的小順子最小、七張挑最好的五張', () => {
    expect(compareHands(hand('SA H2 D3 C4 S5'), hand('S2 H3 D4 C5 S6'))).toBeLessThan(0);
    expect(compareHands(hand('S9 H9 DA C3 S2'), hand('D9 C9 HK C4 D2'))).toBeGreaterThan(0);
    expect(hand('S9 H9 D9 C2 S2 HK DK').tie).toEqual([9, 13]);
    expect(bestHand(parseCards('SA SA H2 D3 C4').cards)).toBeNull();
  });
  it('二十一點：A 可以算 1；發牌不重複、同一個號碼一樣', () => {
    expect(blackjack(['S1', 'H13'])).toBe(21);
    expect(blackjack(['S1', 'H1', 'D9'])).toBe(21);
    expect(blackjack(['S13', 'H12', 'D5'])).toBe(25);
    const d = deal(7, 8, 5, 5, true);
    const all = [...d.hands.flat(), ...d.table];
    expect(new Set(all).size).toBe(45);
    expect(d.left).toBe(fullDeck(true).length - 45);
    expect(deal(7, 8, 5, 5, true)).toEqual(d);
    expect(deal(1, 8, 13, 5, false).hands[0]).toHaveLength(5);
  });
});

describe('足跡', () => {
  const line = [
    [0, 0],
    [1000, 0],
  ] as const;
  const o = {
    print: 'shoe',
    size: 50,
    stride: 160,
    spread: 100,
    limp: 0,
    sway: 0,
    seed: 1,
  } as const;
  it('沿著線、左右輪流、間隔一樣；跛腳時兩腳跨得不一樣遠', () => {
    const s = steps(line, o);
    expect(s.length).toBeGreaterThan(8);
    s.forEach((v, i) => {
      expect(v.left).toBe(i % 2 === 0);
      expect(Math.sign(v.y)).toBe(s[0]!.y > 0 === v.left ? 1 : -1);
    });
    const gaps = s.slice(1).map((v, i) => v.x - s[i]!.x);
    for (const g of gaps) expect(g).toBeCloseTo(80, 0);
    const limp = steps(line, { ...o, limp: 80 });
    expect(limp[1]!.x - limp[0]!.x).toBeLessThan(limp[2]!.x - limp[1]!.x - 10);
  });
  it('曲線經過每一個點；一個點、同一個點不會壞', () => {
    const pts = [
      [0, 0],
      [100, 80],
      [240, 20],
    ] as const;
    const c = curve(pts);
    for (const p of pts)
      expect(Math.min(...c.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))).toBeLessThan(1);
    expect(lengthOf(c)).toBeGreaterThan(270);
    expect(steps([[5, 5]], o)).toEqual([]);
    expect(
      steps(
        [
          [5, 5],
          [5, 5],
        ],
        o,
      ),
    ).toEqual([]);
  });
});

describe('卜卦', () => {
  const bits = (no: number) => linesOf(no);
  it('六十四卦一個不少，每一對不是上下顛倒就是陰陽相反（通行本的排法）', () => {
    const all = Array.from({ length: 64 }, (_, i) => i + 1);
    expect(new Set(all.map((n) => bits(n).join())).size).toBe(64);
    for (const n of all) {
      expect(hexagram(bits(n)).no).toBe(n);
      expect(hexName(n)).not.toBe('');
      expect(hexSay(n)).not.toBe('');
    }
    expect(new Set(all.map(hexName)).size).toBe(64);
    for (let n = 1; n < 64; n += 2) {
      const [a, b] = [bits(n), bits(n + 1)];
      const over = [...a].reverse();
      if (over.join() === a.join()) expect(b).toEqual(a.map((v) => !v));
      else expect(b).toEqual(over);
    }
  });
  it('卦名與爻的名字', () => {
    expect(hexTitle(hexagram(bits(1)))).toBe('乾為天');
    expect(hexTitle(hexagram(bits(3)))).toBe('水雷屯');
    expect(hexTitle(hexagram(bits(11)))).toBe('地天泰');
    expect(hexTitle(hexagram(bits(63)))).toBe('水火既濟');
    expect(hexTitle(hexagram(bits(64)))).toBe('火水未濟');
    expect([lineName(9, 0), lineName(8, 1), lineName(7, 4), lineName(6, 5)]).toEqual([
      '初九',
      '六二',
      '九五',
      '上六',
    ]);
  });
  it('變爻反過來就是之後的卦；沒有變爻時沒有', () => {
    const l: Line[] = [9, 7, 7, 7, 7, 7];
    expect(hexagram(changed(l)!).no).toBe(44);
    expect(changed([7, 8, 7, 8, 7, 8])).toBeNull();
  });
  it('銅錢與擲筊的機率', () => {
    const n = 3000;
    const lines = Array.from({ length: n }, (_, i) => castLines(i + 1)).flat();
    const share = (v: Line) => lines.filter((x) => x === v).length / lines.length;
    expect(share(6)).toBeCloseTo(1 / 8, 1);
    expect(share(7)).toBeCloseTo(3 / 8, 1);
    expect(share(8)).toBeCloseTo(3 / 8, 1);
    expect(share(9)).toBeCloseTo(1 / 8, 1);
    expect(lines.filter(isYang).length / lines.length).toBeCloseTo(0.5, 1);
    const yes = Array.from({ length: n }, (_, i) => toss(i + 1, 0)).filter((v) => v === 'yes');
    expect(yes.length / n).toBeCloseTo(0.5, 1);
  });
  it('符文：二十四個都有名字與意思；不會抽到同一顆；倒過來一樣的不會倒', () => {
    expect(RUNES).toHaveLength(24);
    for (const r of RUNES) {
      expect(RUNE[r.id]!.up).not.toBe('');
      expect(!!RUNE[r.id]!.down).toBe(!r.same);
    }
    for (let seed = 1; seed < 60; seed++) {
      const d = drawRunes(seed, 24);
      expect(new Set(d.map((r) => r.id)).size).toBe(24);
      for (const r of d) if (r.turned) expect(RUNES.find((v) => v.id === r.id)!.same).toBeFalsy();
    }
    expect(resultText('runes', '問', [], [], [{ id: 'fehu', turned: true }])).toContain('倒著');
  });
});

describe('約團時段', () => {
  const form: Form = {
    formId: 'abcd1234',
    title: '第三回',
    note: '大約四小時\n用語音',
    dates: ['2026-12-25', '2026-12-26', '2027-01-02'],
    slots: [
      { id: 'a', name: '下午' },
      { id: 'b', name: '晚上' },
    ],
  };
  const marks: Marks = {
    '2026-12-25|a': 2,
    '2026-12-25|b': 0,
    '2027-01-02|b': 1,
  };
  const reply = {
    formId: form.formId,
    replyId: 'p1p1p1p1',
    name: '阿哲',
    note: '晚到_10_分',
    marks,
  };
  it('填寫連結讀回來一模一樣；壞的、沒有的分得出來', () => {
    const hash = encodeForm(form);
    expect(readForm(hash)).toEqual(form);
    expect(readForm('')).toBe('none');
    expect(readForm(hash.slice(0, -9))).toBe('broken');
    expect(readForm('#q=xxxx')).toBe('broken');
  });
  it('六十天、六個時段也放得進連結', () => {
    const dates = Array.from({ length: 60 }, (_, i) =>
      new Date(Date.UTC(2026, 11, 1 + i * 2)).toISOString().slice(0, 10),
    );
    const f = {
      ...form,
      dates,
      slots: 'abcdef'.split('').map((id) => ({ id, name: `很長的時段名字${id}` })),
      note: '說明'.repeat(100),
    };
    const hash = encodeForm(f);
    expect(hash.length).toBeLessThan(1500);
    expect(readForm(hash)).toEqual(f);
    const all = Object.fromEntries(
      dates.flatMap((d, i) => f.slots.map((s, j) => [keyOf(d, s.id), ((i + j) % 3) as Mark])),
    );
    const code = encodeReply({ ...reply, marks: all });
    expect(code.length).toBeLessThan(2000);
    expect(decodeReply(code.slice(6))!.marks).toEqual(all);
  });
  it('回覆碼讀回來一模一樣；夾在聊天裡、一次好幾個也找得到；不會有底線', () => {
    expect(encodeReply(reply)).not.toContain('_');
    const text = `小夜：在這\n${replyText(form, reply)}\n阿哲 今天 20:14\n${encodeReply({
      ...reply,
      name: 'Mira',
      replyId: 'q2q2q2q2',
    })}（貼好了）\nTIME1-壞掉 TIME1-abc`;
    const r = findReplies(text);
    expect(r.replies.map((v) => v.name)).toEqual(['阿哲', 'Mira']);
    expect(r.replies[0]).toEqual(reply);
    expect(r.broken).toBe(1);
  });
  it('同一個人再填一次、同名都是更新；別份調查的不收', () => {
    const one = merge([], [reply], form.formId);
    expect(one.added).toEqual(['阿哲']);
    const again = merge(one.people, [{ ...reply, name: '阿哲哲', marks: {} }], form.formId);
    expect(again.updated).toEqual(['阿哲哲']);
    expect(again.people).toHaveLength(1);
    const same = merge(
      one.people,
      [{ ...reply, replyId: 'zzzz9999', name: '阿哲 '.trim() }],
      form.formId,
    );
    expect(same.people).toHaveLength(1);
    expect(merge([], [reply], 'other123').other).toBe(1);
    const many = Array.from({ length: 25 }, (_, i) => ({
      ...reply,
      replyId: `id${i}00`,
      name: `P${i}`,
    }));
    expect(merge([], many, form.formId)).toMatchObject({
      people: { length: 20 },
      full: { length: 5 },
    });
  });
  it('人最齊的在前面；一定要到的人不行就排到後面；沒填算不行', () => {
    const who = (id: string, list: [string, Mark][], must = false) => ({
      id,
      name: id,
      note: '',
      must,
      marks: Object.fromEntries(list),
    });
    const people = [
      who(
        '甲',
        [
          ['2026-12-25|a', 2],
          ['2026-12-26|a', 2],
          ['2027-01-02|b', 1],
        ],
        true,
      ),
      who('乙', [
        ['2026-12-25|a', 2],
        ['2026-12-25|b', 2],
        ['2026-12-26|a', 1],
      ]),
      who('丙', [
        ['2026-12-25|a', 2],
        ['2026-12-25|b', 2],
      ]),
    ];
    const list = ranked(scores(form.dates, form.slots, people));
    expect(list.map((s) => s.key)).toEqual([
      '2026-12-25|a',
      '2026-12-26|a',
      '2027-01-02|b',
      '2026-12-25|b',
    ]);
    expect(list.at(-1)!.ok).toBe(false);
    expect(bestText('', list, 3)).toContain('1. 12/25（五） 下午　3 人可以');
  });
  it('日期：不存在的、重複的、亂寫的都拿掉', () => {
    expect(cleanDates(['2026-02-30', '2026-02-03', '2026-02-03', 'x', 3, '2025-12-31'])).toEqual([
      '2025-12-31',
      '2026-02-03',
    ]);
    expect(dateLabel('2026-12-23')).toBe('12/23（三）');
  });
});
