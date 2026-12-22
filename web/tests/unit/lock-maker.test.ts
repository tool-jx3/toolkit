/** 密碼鎖：答案的整理、照順序才打得開、後面的內容看不到、答案表、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import { openSealed } from '@/core/interactive/seal';
import {
  answerProblem,
  answerText,
  choices,
  cleanAnswer,
  keysOf,
  type LockKind,
} from '@/tools/lock-maker/answers';
import { type LockPrize, type LocksConfig, normalizeAnswer } from '@/tools/lock-maker/engine';
import { buildConfig, buildHtml, firstProblem, gmText } from '@/tools/lock-maker/exportHtml';
import { initialDoc, type LocksDoc, newLock, normalize } from '@/tools/lock-maker/model';

const a = (kind: LockKind, answer: string) => ({ kind, answer, symbols: ['eye', 'key'] });
/** 和玩家的引擎一樣：前一道的鑰匙＋這一道的答案 */
async function open(cfg: LocksConfig, codes: string[]): Promise<LockPrize[]> {
  const out: LockPrize[] = [];
  let before = '';
  for (const [i, code] of codes.entries()) {
    const box = cfg.boxes[i]!;
    let key: string | null = null;
    for (const k of box.keys) key ??= await openSealed(`${before}|${code}`, k);
    if (!key) break;
    out.push(JSON.parse((await openSealed(key, box.data))!) as LockPrize);
    before = key;
  }
  return out;
}

describe('答案', () => {
  it('文字：大小寫、全形半形、空白、標點都不分；一行一個都算對', () => {
    expect(keysOf(a('text', 'The Key!\nＴＨＥ　ＫＥＹ\n 鑰匙。\n…'))).toEqual(['thekey', '鑰匙']);
    expect(normalizeAnswer('text', '「鑰　匙」')).toBe('鑰匙');
  });
  it('圖形：從哪一頭開始連都一樣', () => {
    expect(normalizeAnswer('pattern', '6,4,2,1,0')).toBe(normalizeAnswer('pattern', '0,1,2,4,6'));
    expect(keysOf(a('pattern', '8,7,6'))).toEqual(['6,7,8']);
  });
  it('轉盤：右、左、右輪流', () => {
    expect(keysOf(a('dial', '12,34,5'))).toEqual(['R12L34R5']);
    expect(answerText(a('dial', '12,34,5'))).toBe('右 12、左 34、右 5');
  });
  it('整理：不合格的字拿掉', () => {
    expect(cleanAnswer('digits', '０4-2 7x')).toBe('0427');
    expect(cleanAnswer('arrows', 'urxdl')).toBe('URDL');
    expect(cleanAnswer('pattern', '1,1,9,x,2')).toBe('1,2');
    expect(cleanAnswer('dial', '3,40,-1,5')).toBe('3,5');
    expect(cleanAnswer('symbols', 'eye,nope,key')).toBe('eye,key');
  });
  it('不能用的會說明原因；幾種可能', () => {
    expect(answerProblem(a('text', ' 。'))).toContain('還沒寫');
    expect(answerProblem(a('digits', '1'))).toContain('2 位');
    expect(answerProblem(a('symbols', 'eye,crown'))).toContain('沒有的圖案');
    expect(answerProblem(a('symbols', 'eye,key'))).toBeNull();
    expect(choices(a('digits', '0427'))).toBe(10000);
    expect(choices(a('text', 'x'))).toBeNull();
  });
});

describe('上鎖', () => {
  const doc = (): LocksDoc => ({
    ...initialDoc(),
    locks: [
      newLock({ label: '門', message: '第一段秘密', answers: { digits: '0427' } as never }),
      newLock({
        kind: 'text',
        label: '日記',
        clue: '貓的名字？',
        message: '第二段秘密',
        answers: { text: '小黑\nBlackie' } as never,
      }),
      newLock({ kind: 'pattern', label: '櫃子', message: '第三段秘密' }),
    ],
  });
  it('照順序打開；後面任何一個算對的答案都行', async () => {
    const cfg = await buildConfig(doc(), new Map(), { iterations: 10 });
    expect(cfg.first.label).toBe('門');
    const all = await open(cfg, ['0427', 'blackie', '0,1,2,4,6']);
    expect(all.map((p) => p.message)).toEqual(['第一段秘密', '第二段秘密', '第三段秘密']);
    expect(all[0]!.next).toMatchObject({ kind: 'text', clue: '貓的名字？' });
    expect(all[2]!.next).toBeNull();
    expect(await open(cfg, ['0428'])).toHaveLength(0);
    expect(await open(cfg, ['0427', '小白'])).toHaveLength(1);
  });
  it('第二道的答案不能單獨用：沒有前一道的鑰匙打不開', async () => {
    const cfg = await buildConfig(doc(), new Map(), { iterations: 10 });
    for (const k of cfg.boxes[1]!.keys) expect(await openSealed('|小黑', k)).toBeNull();
  });
  it('玩家的 HTML 裡看不到答案、獎勵與後面的鎖', async () => {
    const { standalone } = await buildHtml(doc(), new Map());
    for (const secret of ['0427', '秘密', '小黑', 'Blackie', '貓的名字', '日記', '櫃子'])
      expect(standalone).not.toContain(secret);
    expect(standalone).toContain('mount(root');
    expect(standalone).toContain('openSealed');
  });
  it('從中間開始試玩；答案不能用時不給匯出', async () => {
    const cfg = await buildConfig(doc(), new Map(), { from: 2, iterations: 10 });
    expect(cfg.boxes).toHaveLength(1);
    expect(cfg.first.label).toBe('櫃子');
    const bad = doc();
    bad.locks[1]!.answers.text = '';
    expect(firstProblem(bad)).toBe('「日記」還沒寫答案。');
    await expect(buildConfig(bad, new Map())).rejects.toThrow('日記');
  });
});

it('主持人的答案表有每一道的答案與提示', () => {
  const t = gmText(initialDoc());
  expect(t).toContain('答案：0427');
  expect(t).toContain('答案：上 右 下 左');
  expect(t).toContain('提示：把便條上的方位');
});

it('讀回壞資料', () => {
  expect(normalize(null).locks).toHaveLength(2);
  const d = normalize({
    locks: [
      { id: 'a', kind: 'x', symbols: ['eye', 'eye', 'zz'], image: { id: '../x' } },
      { id: 'a' },
    ],
    wait: 1e9,
  });
  expect(d.locks[0]).toMatchObject({ kind: 'digits', image: null });
  expect(new Set(d.locks[0]!.symbols).size).toBe(9);
  expect(new Set(d.locks.map((l) => l.id)).size).toBe(2);
  expect(d.wait).toBe(60);
  const good = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(good)))).toEqual(good);
});
