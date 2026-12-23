/** 顏文字製作器：組合與拆解、隨機產生、換個樣子、收藏的文字檔、讀回存檔 */
import { describe, expect, it } from 'vitest';
import { isCommon, joinArts, splitArts } from '@/core/textart';
import { asFace, asFinder, initialDoc, shelf, tool } from '@/tools/kaomoji/model';
import {
  BARE_BEST,
  DECO_GROUPS,
  EYES,
  GENRES,
  MOOD_DECOS,
  MOODS,
  MOUTHS,
  POSES,
  SAME_EYES,
  SHELLS,
  TOPS,
} from '@/tools/kaomoji/parts';
import {
  CHANGES,
  changesOf,
  compose,
  type Face,
  makeFace,
  makeHead,
  parse,
  rollFaces,
  withHead,
} from '@/tools/kaomoji/rules';
import { MAX_KEPT } from '@/ui/TextShelf';

const roll = (genre: (typeof GENRES)[number], count: number, seed = 1, common = false) =>
  rollFaces({ genre, mood: 'all', common, seed }, count);
const every = (count: number, seed: number): Face[] => GENRES.flatMap((g) => roll(g, count, seed));
const opts = { side: 'a', look: 'both', deco: 'star', common: false } as const;

describe('零件表', () => {
  it('名字不重複，眼睛、嘴巴都有心情', () => {
    for (const list of [
      POSES.map((p) => p.id),
      SHELLS.map((s) => s.key),
      TOPS.map((t) => t.text),
      MOUTHS.map((m) => m.text),
      EYES.map((e) => `${e.l} ${e.r}`),
    ])
      expect(new Set(list).size).toBe(list.length);
    for (const x of [...EYES, ...MOUTHS, ...POSES]) {
      expect(x.moods.length).toBeGreaterThan(0);
      expect(x.moods.every((m) => MOODS.includes(m))).toBe(true);
    }
    for (const d of Object.values(MOOD_DECOS).flat()) expect(d.split('%')).toHaveLength(2);
  });
});

describe('組合與拆解', () => {
  it('照零件組出來', () => {
    const face = makeFace({
      a: makeHead({ ears: 'ᐢ', cheeks: '˶', eyes: ['ᵔ', 'ᵔ'], mouth: 'ᵕ', gap: true, pad: true }),
      pose: 'dice',
      deco: '✩ %♪',
    });
    expect(compose(face)).toBe('✩ (ᐢ ˶ᵔ ᵕ ᵔ˶ ᐢ)っ🎲♪');
  });
  it('頭上多一行、身體多一行：行首用不會被刪掉的空白', () => {
    const lines = compose(
      makeFace({ a: makeHead({ top: '♔', pad: true }), pose: 'sit', deco: '☆☆☆%' }),
    ).split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^\u2800 *♔$/);
    expect(lines[1]).toBe('☆☆☆( ˙ᵕ˙ )');
    expect(lines[2]!.trim()).toMatch(/し＿Ｊ$/);
  });
  it('隨機的 1,200 個拆了再組完全一樣，而且都拆得開', () => {
    for (const f of every(100, 3)) {
      const text = compose(f);
      const back = parse(text);
      expect(compose(back)).toBe(text);
      expect(back.a.raw, text).toBeNull();
    }
  });
  it('常見的顏文字拆成對的零件', () => {
    expect(parse('(๑•̀ㅂ•́)و✧').a).toMatchObject({ cheeks: '๑-', eyes: ['•̀', '•́'], mouth: 'ㅂ' });
    expect(parse('(╯°□°)╯︵ ┻━┻')).toMatchObject({ pose: 'flip', a: { mouth: '□' } });
    expect(parse('ʕ•ᴥ•ʔ').a).toMatchObject({ shell: 'ʕ', mouth: 'ᴥ' });
    expect(parse('(=^･ω･^=)').a).toMatchObject({ ears: '=^', mouth: 'ω' });
    expect(parse('T_T').a).toMatchObject({ shell: '', eyes: ['T', 'T'], mouth: '_' });
  });
  it.each([
    'hello',
    'orz',
    '¯\\_(ツ)_/¯',
    '()',
    '(笑)',
    '%',
    '(%_%)',
    'a\nb\nc',
    '( )( )',
    '_(:3」∠)_',
  ])('奇怪的文字照原樣：%s', (t) => {
    const f = parse(t);
    expect(compose(f)).toBe(t);
    /* 拆不開的也可以加動作與裝飾 */
    const more = compose({ ...f, pose: 'dice', deco: '%♪' });
    expect(more).toContain('🎲♪');
  });
  it('沒有輪廓的也拆得開，連眼睛是字母的；一般的單字不拆', () => {
    expect(parse('°꒳°').a).toMatchObject({ shell: '', eyes: ['°', '°'], mouth: '꒳' });
    expect(parse('ㅇㅅㅇ').a).toMatchObject({ shell: '', eyes: ['ㅇ', 'ㅇ'], mouth: 'ㅅ' });
    for (const t of ['orz', 'abc', 'hello', '哈哈哈']) expect(parse(t).a.raw).toBe(t);
  });
  it('空白行與行尾的空白拿掉，行首的留著', () => {
    expect(compose(parse('\n  a b  \n\n'))).toBe('  a b');
  });
});

describe('隨機產生', () => {
  it('每一種都出得滿、不重複，同一個種子每次一樣', () => {
    for (const g of GENRES) {
      const texts = roll(g, 96).map(compose);
      expect(new Set(texts).size, g).toBe(96);
      expect(roll(g, 96).map(compose)).toEqual(texts);
      expect(roll(g, 12, 2).map(compose)).not.toEqual(texts.slice(0, 12));
      /* 再多一些：前面的不動 */
      expect(roll(g, 12).map(compose)).toEqual(texts.slice(0, 12));
    }
  });
  it('只有五官：同一雙眼睛、每一種嘴巴一個，合心情的在前面', () => {
    const o = { genre: 'bare', mood: 'all', common: false, seed: 1, eyes: '° °' } as const;
    const all = rollFaces(o, 200).map(compose);
    expect(all).toHaveLength(MOUTHS.length);
    /* 使用者貼的那一組 */
    for (const m of 'ᜊ౿ᴥv꒳ꈊ⌓Ⱉ꒫⩊ᗝヮεoᆺㅂω⌂ᴖ□⏠▾з⍢') expect(all).toContain(`°${m}°`);
    expect(rollFaces(o, 12).map(compose)).toEqual(all.slice(0, 12));
    for (const { a } of rollFaces(o, 24)) expect(BARE_BEST).toContain(a.mouth);
    const sad = rollFaces({ ...o, mood: 'cry' }, 12);
    for (const { a } of sad) expect(MOUTHS.find((m) => m.text === a.mouth)?.moods).toContain('cry');
    for (const eyes of SAME_EYES) {
      expect(EYES.map((e) => `${e.l} ${e.r}`)).toContain(eyes);
      for (const f of rollFaces({ ...o, eyes }, 200)) expect(parse(compose(f))).toEqual(f);
    }
    for (const f of rollFaces({ ...o, common: true }, 200)) expect(isCommon(compose(f))).toBe(true);
    expect(asFinder({ ...o, eyes: 'ㅠ ㅠ', common: true, count: 12 }).eyes).toBe('° °');
  });
  it('指定心情時眼睛合那個心情', () => {
    for (const genre of GENRES)
      for (const mood of MOODS)
        for (const { a } of rollFaces({ genre, mood, common: false, seed: 1 }, 12))
          expect(
            EYES.find((e) => e.l === a.eyes[0] && e.r === a.eyes[1])?.moods,
            `${genre} ${mood}`,
          ).toContain(mood);
  });
  it('只用常見的符號', () => {
    for (const genre of GENRES)
      for (const mood of MOODS) {
        const texts = rollFaces({ genre, mood, common: true, seed: 1 }, 12).map(compose);
        expect(texts.length, `${genre} ${mood}`).toBe(12);
        expect(texts.filter((t) => !isCommon(t))).toEqual([]);
      }
    expect(isCommon('(ᐢ•ᴗ•ᐢ)')).toBe(false);
  });
});

describe('換個樣子', () => {
  it('不含現在的、不重複，每一種都有得換', () => {
    for (const f of every(4, 5))
      for (const c of CHANGES) {
        const texts = changesOf(f, c, opts).map(compose);
        expect(texts.length, `${c} ${compose(f)}`).toBeGreaterThan(5);
        expect(new Set(texts).size).toBe(texts.length);
        expect(texts).not.toContain(compose(f));
      }
  });
  it('只換指定的部位、只換指定的那個人', () => {
    const f = makeFace({ pose: 'five' });
    for (const x of changesOf(f, 'look', { ...opts, look: 'eyes', side: 'b' }))
      expect(x).toEqual(withHead(f, 'b', { eyes: x.b.eyes }));
    for (const x of changesOf(f, 'look', { ...opts, look: 'mouth' }))
      expect(x).toEqual(withHead(f, 'a', { mouth: x.a.mouth }));
    for (const deco of DECO_GROUPS)
      for (const x of changesOf(f, 'deco', { ...opts, deco })) expect(x.a).toEqual(f.a);
  });
  it('合現在心情的排前面', () => {
    const sad = makeFace({ a: makeHead({ eyes: ['ㅠ', 'ㅠ'], mouth: '﹏' }) });
    const [first] = changesOf(sad, 'look', { ...opts, look: 'eyes' });
    expect(EYES.find((e) => e.l === first!.a.eyes[0])?.moods).toContain('cry');
  });
  it('拆不開的只有動作與裝飾；只用常見的符號時不換成少見的', () => {
    const raw = parse('hello');
    expect(changesOf(raw, 'look', opts)).toEqual([]);
    expect(changesOf(raw, 'pose', opts).length).toBeGreaterThan(20);
    const f = makeFace({ a: makeHead({ eyes: ['^', '^'], mouth: '_' }) });
    for (const c of CHANGES)
      for (const x of changesOf(f, c, { ...opts, common: true }))
        expect(isCommon(compose(x)), compose(x)).toBe(true);
  });
});

describe('收藏與存檔', () => {
  it('文字檔存了讀回來一樣', () => {
    const list = every(8, 9);
    const back = (text: string) => splitArts(text).map((x) => compose(parse(x)));
    expect(back(joinArts(list.map(compose)))).toEqual([...new Set(list.map(compose))]);
    const one = roll('tall', 1);
    expect(back(joinArts(one.map(compose)))).toEqual(one.map(compose));
    expect(back('\ufeff(^_^)\r\n(T_T)\r\n(^_^)')).toEqual(['(^_^)', '(T_T)']);
  });
  it('收藏有上限、不重複', () => {
    const many = GENRES.flatMap((g) => roll(g, 60));
    const next = shelf.normalize({ kept: [...many, ...many], recent: many });
    expect(next.kept).toHaveLength(MAX_KEPT);
    expect(next.recent).toHaveLength(40);
    expect(new Set(next.kept.map(compose)).size).toBe(MAX_KEPT);
  });
  it('存了讀回來一模一樣，壞資料整理成可以用的', () => {
    for (const f of [...every(6, 11), parse('hello')])
      expect(asFace(JSON.parse(JSON.stringify(f)))).toEqual(f);
    for (const bad of [
      null,
      1,
      {},
      { face: 3 },
      { face: { a: { eyes: 'x', shell: 9 }, deco: 'x', pose: '?' } },
    ])
      expect(compose(tool.normalize(bad).face).length).toBeGreaterThan(0);
    expect(tool.normalize(initialDoc())).toEqual(initialDoc());
    expect(shelf.normalize('x')).toEqual({ kept: [], recent: [] });
    expect(asFinder({ genre: 'x', mood: 1, seed: 'a', count: 1e9 } as never)).toEqual({
      genre: 'plain',
      mood: 'all',
      common: false,
      eyes: '° °',
      seed: 1,
      count: 96,
    });
  });
});
