/** 工具之間共用的第五批（2026-12-25）：整組卡、劇本全文、謎題、魔法少女、換頭 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type SharedHead, withHead } from '@/core/flat/share';
import { readHandoffCards } from '@/core/handoff/cards';
import { hasSolved } from '@/core/interactive/puzzleFrame';
import { readMagic, wearMagic } from '@/core/magic';
import { fromFigure } from '@/tools/flat-avatar/model';
import { fromAvatar } from '@/tools/full-figure/model';
import { playConfig } from '@/tools/gamebook/exportHtml';
import { toInk } from '@/tools/gamebook/ink';
import { normalize as asBook, puzzleIds } from '@/tools/gamebook/model';
import { plainBook, readSource, writeSource } from '@/tools/gamebook/numbering';
import { puzzlesOf } from '@/tools/ink-story/scan';
import { docCharCount, docText } from '@/tools/scenario-editor/model/count';
import type { Doc } from '@/tools/scenario-editor/model/types';

const png = () => new Blob(['x'], { type: 'image/png' });
const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => kept.get(k) ?? null,
  setItem: (k: string, v: string) => void kept.set(k, v),
  removeItem: (k: string) => void kept.delete(k),
});
const store = (id: string, data: unknown) =>
  kept.set(`trpg-toolkit:${id}`, JSON.stringify({ state: { data }, version: 1 }));
beforeEach(() => kept.clear());

describe('整組卡', () => {
  it('看不懂的那一張略過，大小不合理就不帶', () => {
    const got = readHandoffCards({
      cards: [{ name: 'A', front: png(), back: png() }, { name: 'B' }, null, { front: png() }],
      sizeMm: { w: 54, h: 0 },
    });
    expect(got?.cards.map((c) => [c.name, !!c.back])).toEqual([
      ['A', true],
      ['', false],
    ]);
    expect(got?.sizeMm).toBeNull();
    expect(readHandoffCards({ cards: [] })).toBeNull();
    expect(readHandoffCards(undefined)).toBeNull();
  });
});

describe('劇本全文', () => {
  it('注音只留本文字；對話的名字、流程圖、NPC 卡都在', () => {
    const doc = {
      pageImgs: [{ cap: '舊照片' }],
      blocks: [
        { type: 'desc', text: '打開《收音機|ラジオ》。' },
        { type: 'dialog', sp: '老人', text: '電視壞了。' },
        { type: 'flow', flow: { nodes: [{ t: '打電話', t2: '' }] } },
        { type: 'npc', npc: { name: '佐藤', role: '警察', memo: '帶著呼叫器' } },
        { type: 'break', text: '看不到' },
      ],
    } as unknown as Doc;
    const all = docText(doc);
    for (const t of ['舊照片', '老人', '電視壞了。', '打電話', '帶著呼叫器'])
      expect(all).toContain(t);
    expect(all).not.toContain('看不到');
    expect(docCharCount(doc)).toBeGreaterThan(10);
  });
});

describe('謎題放進故事', () => {
  const book = () =>
    asBook({
      title: '書',
      parts: [
        {
          id: 'a',
          name: '門',
          text: '門鎖著。',
          puzzle: { id: 'p1', name: '三位數的鎖', gate: true },
          choices: [
            { id: 'c1', text: '進去', to: 'b' },
            { id: 'c2', text: '放棄', to: 'b', early: true },
          ],
        },
        { id: 'b', name: '裡面', text: '到了。', ending: 'good' },
      ],
    });
  it('分得出有沒有「解開了」；樣式裡的不算，已經放了謎題的故事也不算', () => {
    expect(hasSolved('<script>cover("x",[],"win")</script>')).toBe(true);
    expect(hasSolved('<script>root.dataset.done=1</script>')).toBe(true);
    expect(hasSolved('<style>.a[data-result="win"]{}</style><script>1</script>')).toBe(false);
    expect(hasSolved('<style>.pz-frame{}</style><script>".pz-frame";"win"</script>')).toBe(false);
  });
  it('存了再讀、給玩家的設定；檔案不在就當成沒有謎題', () => {
    const d = book();
    expect(asBook(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(puzzleIds(d)).toEqual(['p1', undefined]);
    const c = playConfig(d, new Map(), { puzzles: new Map([['p1', '<b>']]) });
    expect(c.parts[0]!.puzzle).toEqual({ html: '<b>', title: '三位數的鎖', gate: true });
    expect(c.parts[0]!.choices.map((x) => x.early)).toEqual([false, true]);
    expect(playConfig(d, new Map()).parts[0]!.puzzle).toBeNull();
  });
  it('印成書寫出謎題；轉成 ink 有標籤；用文字改整本時謎題還在', () => {
    const d = book();
    expect(plainBook(d)).toContain('〔謎題：三位數的鎖〕');
    const ink = toInk(d);
    expect(puzzlesOf(ink)).toEqual(['三位數的鎖']);
    expect(ink).toContain('[放棄 # 先選]');
    expect(readSource(writeSource(d), d).parts[0]!.puzzle?.id).toBe('p1');
  });
});

describe('魔法少女', () => {
  it('讀隊伍與其他工具，不列自己；看不懂的欄位不帶', () => {
    store('magical-girl', {
      team: [{ name: '甲', call: '口令', main: '#112233', sub: 'red', charm: '不存在' }, null],
    });
    store('magic-gem', { name: '甲的寶石', color: '#445566', sub: '#778899', charm: 'star' });
    kept.set('trpg-toolkit:henshin', '壞掉的');
    const all = readMagic('magic-wand');
    expect(all.map((m) => m.tool)).toEqual(['magical-girl', 'magic-gem']);
    expect(all[0]).toMatchObject({ name: '甲', phrase: '口令', sub: '#112233', charm: null });
    expect(readMagic('magic-gem')).toHaveLength(1);
    const d = { main: '#000000', sub: '#000000', charm: 'moon' as const, name: '乙' };
    wearMagic(d, all[0]!, { name: 16 });
    expect(d).toEqual({ main: '#112233', sub: '#112233', charm: 'moon', name: '甲' });
  });
});

describe('換頭', () => {
  const head = {
    id: '0',
    name: '丙',
    look: { bangs: 'full', eyeL: 'closed', hat: '沒有這種帽子', clothes: 'suit' },
    colors: { hair: '#abcdef', cloth: '#ffffff' },
    eyeSize: 120,
    hairLength: 'twinlong',
  } as unknown as SharedHead;
  it('衣服和衣服的顏色不動', () => {
    const a = { name: '原本', look: { clothes: 'tee' }, colors: { cloth: '#000000' } };
    expect(withHead(a as never, head)).toMatchObject({
      name: '丙',
      look: { clothes: 'tee', eyeL: 'closed' },
      colors: { cloth: '#000000', hair: '#abcdef' },
    });
  });
  it('不認得的零件不會進去；長髮換成最接近的', () => {
    const a = fromFigure(head);
    expect(a.look.hat).toBe('none');
    expect(a.look.backHair).toBe('twin');
    expect(a.frame.eyeSize).toBe(120);
    const c = fromAvatar({ ...head, hairLength: 'none' });
    expect(c.wear.hairLength).toBe('none');
    expect(c.colors.hair).toBe('#abcdef');
  });
});
