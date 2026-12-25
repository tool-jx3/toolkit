/** 第六批（開鎖、立體視謎圖、疊圖密碼、電話謎題、管線機關）的規則 */
import { describe, expect, it } from 'vitest';
import { makeShares, stack } from '@/tools/hole-letter/overlay-cipher/cipher';
import { build, initialDoc as lockDoc, OUTCOMES } from '@/tools/lockpick/model';
import { countSolutions, fits, LEVELS, makeLock, turned } from '@/tools/lockpick/rules';
import { playConfig as phoneConfig } from '@/tools/phone-puzzle/exportHtml';
import {
  bookRows,
  digitsOf,
  lineProblem,
  menuOf,
  initialDoc as phoneDoc,
} from '@/tools/phone-puzzle/model';
import { flow, makePipes, turnMask } from '@/tools/pipe-puzzle/rules';
import { optionsOf, initialDoc as stereoDoc } from '@/tools/stereogram/model';
import { linkRow, separation, stereogram } from '@/tools/stereogram/render';

describe('開鎖', () => {
  it('每一級 40 把都解得開：照答案轉，每一圈剛好填滿', () => {
    for (let level = 0; level < LEVELS.length; level++)
      for (let seed = 1; seed <= 40; seed++) {
        const l = makeLock(String(seed), level);
        expect(l.rings).toHaveLength(LEVELS[level]!.rings);
        for (const [ring, gaps] of l.rings.entries()) {
          const free = new Set(gaps);
          for (const p of l.picks.filter((x) => x.ring === ring)) {
            expect(fits(p.teeth, p.turn, free)).toBe(true);
            for (const t of turned(p.teeth, p.turn)) free.delete(t);
          }
          expect(free.size).toBe(0);
        }
      }
  });
  it('多出來的鎖針：不管怎麼解都用不到', () => {
    for (let level = 0; level < LEVELS.length; level++)
      for (let seed = 1; seed <= 15; seed++) {
        const l = makeLock(String(seed), level);
        const picks = l.picks.map((p) => p.teeth);
        for (const [i, p] of l.picks.entries())
          if (p.ring === null)
            expect(countSolutions(l.rings, picks, { limit: 1, must: i })).toBe(0);
      }
  });
  it('擲骰結果換成對應難度的鎖，大成功直接打開', () => {
    const d = { ...lockDoc(), ask: true, level: 3 };
    const built = build(d);
    expect(built.map((b) => b.level)).toEqual([...built.map((b) => b.level)].sort());
    expect(built.length).toBeGreaterThan(1);
    expect(build({ ...d, ask: false })).toHaveLength(1);
    expect(OUTCOMES[0]).toBe('critical');
  });
});

describe('立體視謎圖', () => {
  const o = { ...optionsOf(stereoDoc()), width: 400, height: 40, period: 80, strength: 0.6 };
  it('平的地方：每一點和右邊一個週期同色；浮起來的地方距離變短', () => {
    const flat = linkRow(new Float32Array(400), 0, { ...o, cross: false });
    for (let x = 0; x < 320; x++) expect(flat[x]).toBe(x + 80);
    const near = linkRow(new Float32Array(400).fill(1), 0, { ...o, cross: false });
    const s = separation({ ...o, cross: false }, 1);
    expect(s).toBeLessThan(80);
    for (let x = 60; x < 260; x++) expect(near[x]).toBe(x + s);
  });
  it('鬥雞眼看的凹凸相反', () => {
    expect(separation({ ...o, cross: true }, 0)).toBe(separation({ ...o, cross: false }, 1));
    expect(separation({ ...o, cross: true }, 1)).toBe(separation({ ...o, cross: false }, 0));
  });
  it('畫出來的像素真的照著同色', () => {
    const w = o.width;
    const depth = new Float32Array(w * o.height);
    for (let y = 0; y < o.height; y++) depth.fill(1, y * w + 150, y * w + 250);
    const img = stereogram(depth, o);
    expect(img).toHaveLength(w * o.height * 4);
    for (const y of [0, 17, 39]) {
      const same = linkRow(depth, y * w, o);
      for (let x = 0; x < w; x++)
        for (let c = 0; c < 3; c++)
          expect(img[(y * w + x) * 4 + c]).toBe(img[(y * w + same[x]!) * 4 + c]);
    }
  });
});

describe('疊圖密碼', () => {
  const [cols, rows] = [40, 30];
  const secret = Array.from({ length: cols * rows }, (_, i) => i % 7 < 3);
  /** 每一格四個小點裡有幾個黑的 */
  const blacks = (dots: Uint8Array) =>
    secret.map((_, i) => {
      const [x, y] = [i % cols, Math.floor(i / cols)];
      return [0, 1, 2, 3].reduce(
        (a, k) => a + dots[(y * 2 + (k >> 1)) * cols * 2 + x * 2 + (k & 1)]!,
        0,
      );
    });
  it.each([2, 3] as const)('%i 張：全部疊起來才看得到，少一張就是一樣濃的雜點', (count) => {
    const s = makeShares(secret, cols, rows, count, 5);
    expect(s.sheets).toHaveLength(count);
    for (const sheet of s.sheets) expect(new Set(blacks(sheet))).toEqual(new Set([2]));
    const all = blacks(stack(s.sheets));
    const dark = new Set(all.filter((_, i) => secret[i]));
    const pale = new Set(all.filter((_, i) => !secret[i]));
    expect(dark).toEqual(new Set([4]));
    expect(Math.max(...pale)).toBeLessThan(4);
    if (count === 3)
      for (const pair of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        expect(new Set(blacks(stack(pair.map((k) => s.sheets[k]!))))).toEqual(new Set([3]));
  });
});

describe('電話謎題', () => {
  it('號碼：全形、括號、橫線都讀得懂', () => {
    expect(digitsOf('（０４）27-0909')).toBe('04270909');
    expect(digitsOf('＊31＃')).toBe('*31#');
  });
  it('語音選單：一行一個，寫錯的跳過', () => {
    expect(menuOf('1=門診時間\n＃：回上一層\n沒有鍵\n 2 ＝ 掛號 ')).toEqual([
      { key: '1', text: '門診時間' },
      { key: '#', text: '回上一層' },
      { key: '2', text: '掛號' },
    ]);
  });
  it('提醒：沒有號碼、重複、轉盤電話打不出來', () => {
    const d = phoneDoc();
    for (const i of d.lines.keys()) expect(lineProblem(d, i)).toBeNull();
    d.lines[1]!.number = d.lines[0]!.number;
    expect(lineProblem(d, 1)).toContain('一樣');
    d.lines[1]!.number = '';
    expect(lineProblem(d, 1)).toContain('沒有號碼');
    d.lines[1]!.number = '*99';
    expect(lineProblem({ ...d, phone: 'rotary' }, 1)).toContain('轉盤');
  });
  it('電話簿：沒打勾的不會出現，湊數的號碼不會撞到真的', () => {
    const d = phoneDoc();
    d.lines[0]!.listed = false;
    for (let seed = 1; seed <= 30; seed++) {
      const rows = bookRows({ ...d, seed, filler: 40 });
      const real = new Set(d.lines.map((l) => digitsOf(l.number)));
      expect(rows.some((r) => digitsOf(r.number) === digitsOf(d.lines[0]!.number))).toBe(false);
      expect(rows.filter((r) => !r.real)).toHaveLength(40);
      for (const r of rows) if (!r.real) expect(real.has(digitsOf(r.number))).toBe(false);
      expect(new Set(rows.map((r) => digitsOf(r.number))).size).toBe(rows.length);
    }
  });
  it('玩家的設定裡沒有主持人取的名字', () => {
    const d = phoneDoc();
    d.lines[0]!.name = '不可以外流的名字';
    expect(JSON.stringify(phoneConfig(d))).not.toContain('不可以外流的名字');
  });
});

describe('管線機關', () => {
  it('轉四次回到原樣', () => {
    for (let m = 0; m < 16; m++) expect(turnMask(m, 4)).toBe(m);
    expect(turnMask(1, 1)).toBe(2);
    expect(turnMask(8, 1)).toBe(1);
  });
  it('各種大小 200 題：解答接得到每個終點，一開始還沒解開，固定的格子沒有被轉過', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const o = {
        cols: 3 + (seed % 8),
        rows: 3 + (seed % 6),
        sinks: 1 + (seed % 5),
        fixed: (seed * 7) % 45,
        seed,
      };
      const p = makePipes(o);
      const done = flow(p.solved, o.cols, o.rows, p.source);
      expect(done.every(Boolean)).toBe(true);
      expect(p.sinks.length).toBeGreaterThan(0);
      const now = flow(p.start, o.cols, o.rows, p.source);
      expect(p.sinks.some((s) => !now[s])).toBe(true);
      for (const [i, m] of p.solved.entries()) {
        if (p.fixed[i]) expect(p.start[i]).toBe(m);
        expect([0, 1, 2, 3].some((n) => turnMask(p.start[i]!, n) === m)).toBe(true);
      }
    }
  });
});
