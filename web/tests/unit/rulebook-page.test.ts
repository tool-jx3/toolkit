/** 規則書職業頁（docs/refactor/specs/rulebook-page.md）：存檔、斷行、每種風格都排得下全部的字、接頁、跨頁、試算表、PDF 的字 */
import { describe, expect, it } from 'vitest';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import {
  breakLines,
  column,
  type Fonts,
  guessMeasure,
  oneLine,
  setLines,
  upright,
} from '@/tools/rulebook-page/flow';
import * as m from '@/tools/rulebook-page/model';
import {
  Composer,
  linesText,
  type Page,
  type PageCache,
  pagePicture,
  pairOf,
  spreadsOf,
} from '@/tools/rulebook-page/page';
import * as parts from '@/tools/rulebook-page/parts';
import { runGlyphs } from '@/tools/rulebook-page/pdf';
import type { Portrait } from '@/tools/rulebook-page/portrait';
import { PALETTES, paletteOf, THEMES, themeOf } from '@/tools/rulebook-page/presets';
import { entryText, parseSkills } from '@/tools/rulebook-page/text';

const css = { family: 'x', weight: 400, bold: 700 };
const FONTS: Fonts = { title: css, head: css, body: css };
const doc = (over: Partial<m.RuleDoc> = {}): m.RuleDoc => ({ ...m.initialDoc(), ...over });
const portrait = (cut: boolean, opaque = false): Portrait => ({
  source: null as unknown as CanvasImageSource,
  width: 800,
  height: 1100,
  pad: opaque ? 0 : 30,
  opaque,
  cut,
});
const compose = (d: m.RuleDoc, p?: Portrait): Page[] =>
  new Composer(
    d,
    FONTS,
    guessMeasure,
    new Map(p ? d.entries.map((e) => [e.id, p] as const) : []),
  ).all();
/** 圖檔不畫出來（測試環境沒有畫布） */
const noImages = (s: Shape): Shape =>
  s.type === 'image'
    ? { type: 'rect', x: s.x, y: s.y, w: s.w, h: s.h }
    : s.type === 'group'
      ? { ...s, items: s.items.map(noImages) }
      : s;
const svg = (p: Picture) => pictureSvg({ ...p, items: p.items.map(noImages) });
const plain = (t: string) => t.replace(/[\s*]/g, '');
const textOf = (pages: readonly Page[]) =>
  plain(pages.flatMap((p) => p.runs.map((r) => r.t)).join(''));
const LAYOUTS = parts.keysOf(parts.LAYOUTS);
const TABLES = parts.keysOf(parts.TABLES);
const THEME_IDS = parts.keysOf(THEMES);

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, [null], [{}]])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      for (const p of compose(d))
        expect(svg(pagePicture([p], FONTS))).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
  it('重複的代號會分開', () => {
    const e = m.makeEntry({ id: 'a' });
    const d = m.normalize({ entries: [e, e, e] });
    expect(new Set(d.entries.map((x) => x.id)).size).toBe(3);
  });
  it('複製的職業代號都是新的，內容一樣', () => {
    const e = m.initialDoc().entries[0] as m.Entry;
    const c = m.copyEntry(e);
    expect(c.id).not.toBe(e.id);
    expect(c.skills.map((s) => s.id)).not.toEqual(e.skills.map((s) => s.id));
    expect(c.skills.map((s) => s.effect)).toEqual(e.skills.map((s) => s.effect));
  });
  it('能力值一行一個，幾種寫法都行', () => {
    expect(m.parseStats('體力 9\n靈巧：11\n見識 : 1D6+2\n\n飛行')).toEqual([
      { label: '體力', value: '9' },
      { label: '靈巧', value: '11' },
      { label: '見識', value: '1D6+2' },
      { label: '飛行', value: '' },
    ]);
    expect(m.parseStats('a 1\n'.repeat(30))).toHaveLength(m.MAX_STATS);
  });
});

describe('風格', () => {
  it('每一套名稱不同、認得回來，改一個地方就不是了', () => {
    expect(new Set(THEME_IDS.map((k) => THEMES[k].name)).size).toBe(18);
    for (const k of THEME_IDS) {
      const look = structuredClone(THEMES[k].look) as m.Look;
      expect(themeOf(look)).toBe(k);
      expect(m.normalize({ ...m.initialDoc(), look }).look).toEqual(look);
      look.gap += 5;
      expect(themeOf(look)).toBe('');
    }
  });
  it('配色與技能表認得回來', () => {
    for (const [name, c] of PALETTES) expect(paletteOf({ ...c })).toBe(name);
    for (const t of TABLES) expect(parts.tableOf(parts.tableLook(t))).toBe(t);
    for (const c of parts.keysOf(parts.COLUMN_SETS))
      expect(parts.columnSetOf(parts.columnsOf(c))).toBe(c);
  });
});

describe('斷行', () => {
  const lines = (t: string, w: number) =>
    breakLines(t, w, 'body', guessMeasure).map((l) => l.tokens.map((x) => x.t).join(''));
  it('行首沒有標點，行尾沒有開括號，字都還在', () => {
    const t = '他說：「不要回頭，也不要（真的不要）回答。」然後把燈吹熄。';
    for (let w = 5; w < 20; w++) {
      const out = lines(t, w);
      expect(out.join('')).toBe(t);
      for (const l of out) {
        expect(l).not.toMatch(/^[，。、）」：]/);
        expect(l).not.toMatch(/[「（]$/);
      }
    }
  });
  it('英文不拆開；比一行長的才拆', () => {
    expect(lines('使用 LAMPLIGHTER 時', 9).some((l) => l.includes('LAMPLIGHTER'))).toBe(true);
    expect(lines('A'.repeat(60), 5).length).toBeGreaterThan(3);
  });
  it('粗體的記號拿掉、範圍留著；寫回文字再排一次一樣', () => {
    const t = '前面**很重要的一句話**後面\n第二段**T**：1';
    const l = breakLines(t, 6, 'body', guessMeasure);
    expect(
      l
        .flatMap((x) => x.tokens)
        .filter((x) => x.bold)
        .map((x) => x.t)
        .join(''),
    ).toBe('很重要的一句話T');
    expect(linesText(l)).toBe(t);
  });
  it('左右對齊時每行剛好撐滿', () => {
    const l = breakLines('一二三四五六七，八九十一二三四', 7.5, 'body', guessMeasure);
    const runs = setLines(
      l,
      { x: 0, y: 0, width: 75 },
      { size: 10, lead: 15, color: '#000000', role: 'body' },
    );
    const first = runs.filter((r) => r.y === runs[0]?.y);
    const end = first.at(-1);
    expect((end?.x ?? 0) + guessMeasure(end?.t ?? '', 'body', false) * 10).toBeCloseTo(75, 1);
  });
  it('太長的一行先壓扁再縮小，不超出去', () => {
    for (const n of [3, 8, 14, 30]) {
      const [r] = oneLine(
        '字'.repeat(n),
        0,
        0,
        { size: 10, role: 'head', color: '#000000', max: 80 },
        guessMeasure,
      );
      expect(guessMeasure(r?.t ?? '', 'head', false) * (r?.size ?? 0) * (r?.sx ?? 1)).toBeLessThan(
        80.01,
      );
      expect(r?.sx ?? 1).toBeGreaterThanOrEqual(0.72);
    }
  });
  it('直排：英數整串轉 90°，中文一字一格', () => {
    expect(upright('第13號 A', 'head', true, guessMeasure).map((u) => [u.t, u.turn])).toEqual([
      ['第', false],
      ['13', true],
      ['號', false],
      [' ', false],
      ['A', false],
    ]);
    const c = column(
      '很長很長的名字在這裡',
      0,
      0,
      { size: 20, role: 'head', color: '#000000', max: 100 },
      guessMeasure,
    );
    expect(c.height).toBeLessThanOrEqual(100.01);
  });
});

describe('排頁', () => {
  it.each(THEME_IDS)('風格「%s」：每種版面都排完全部的字，沒有超出紙', (k) => {
    for (const layout of LAYOUTS)
      for (const p of k === 'doujin'
        ? [undefined, portrait(true), portrait(false), portrait(true, true)]
        : [portrait(false)]) {
        const d = doc({ look: { ...structuredClone(THEMES[k].look), layout } as m.Look });
        const pages = compose(d, p);
        const all = textOf(pages);
        for (const e of d.entries)
          for (const s of e.skills) {
            expect(all, `${layout} ${s.name}`).toContain(plain(s.effect));
            expect(all).toContain(plain(s.flavor));
          }
        for (const page of pages) {
          for (const r of page.runs) {
            expect(r.x, r.t).toBeGreaterThan(0);
            expect(r.x, r.t).toBeLessThan(page.width);
            expect(r.y, r.t).toBeGreaterThan(0);
            expect(r.y, r.t).toBeLessThan(page.height);
          }
          expect(svg(pagePicture([page], FONTS, 20))).not.toMatch(/NaN|undefined|Infinity/);
        }
      }
  });
  it('範例在每一套風格都排得剛好：一個職業一頁（跨頁是兩頁），終端機的六個技能多一頁', () => {
    for (const k of THEME_IDS) {
      const d = doc({ look: structuredClone(THEMES[k].look) as m.Look });
      const n = compose(d, portrait(true)).filter((p) => p.kind === 'more').length;
      expect(n, k).toBeLessThanOrEqual(k === 'terminal' ? 1 : 0);
    }
  });
  it('每種技能表、欄位組合都畫得出來', () => {
    for (const t of TABLES)
      for (const c of parts.keysOf(parts.COLUMN_SETS)) {
        const d = doc({ columns: parts.columnsOf(c) });
        d.look.table = parts.tableLook(t);
        for (const p of compose(d))
          expect(svg(pagePicture([p], FONTS)), `${t} ${c}`).not.toMatch(/NaN|undefined|Infinity/);
      }
  });
  it('放不下先縮小，再接到下一頁；關掉縮小就直接接頁', () => {
    const e = m.initialDoc().entries[0] as m.Entry;
    const many = (n: number) => [
      {
        ...e,
        skills: Array.from({ length: n }, (_, i) =>
          m.makeSkill({ name: `技能${i}`, effect: `第${i}個的效果，`.repeat(6) }),
        ),
      },
    ];
    const one = compose(doc({ entries: many(9) }));
    expect(one).toHaveLength(1);
    expect(one[0]?.scale).toBeLessThan(100);
    const off = compose(doc({ entries: many(9), shrink: false }));
    expect(off.length).toBeGreaterThan(1);
    expect(off.every((p) => p.scale === 100)).toBe(true);
    const lots = compose(doc({ entries: many(40) }));
    expect(lots.length).toBeGreaterThan(2);
    expect(lots.slice(1).every((p) => p.kind === 'more')).toBe(true);
    expect(textOf(lots)).toContain('技能39');
  });
  it('一個技能比一頁還長、介紹很長也不會卡住', () => {
    const e = m.makeEntry({
      intro: '很長的介紹。'.repeat(450),
      skills: [m.makeSkill({ effect: '很長的效果。'.repeat(190) })],
    });
    for (const layout of LAYOUTS)
      for (const paper of ['A5', 'B5', 'square', 'screen'] as const) {
        const pages = compose(doc({ entries: [{ ...e, layout }], paper }));
        expect(pages.length).toBeLessThan(30);
        /* 換頁的地方中間夾著頁碼，數字就好 */
        expect(textOf(pages).split('紹').length, `${layout} ${paper}`).toBe(451);
        expect(textOf(pages)).toContain('很長的效果。'.repeat(190));
      }
  });
  it('左右頁：左翻的雙數頁在左邊，右翻的相反；跨頁前面補空白', () => {
    expect(compose(doc()).map((p) => [p.number, p.side])).toEqual([
      [6, 'l'],
      [7, 'r'],
      [8, 'l'],
      [9, 'r'],
    ]);
    expect(compose(doc({ bind: 'right' })).map((p) => p.side)).toEqual(['r', 'l', 'r', 'l']);
    const d = doc({ first: 7 });
    d.look.layout = 'spread';
    const pages = compose(d);
    expect(pages.map((p) => p.kind).slice(0, 4)).toEqual(['blank', 'art', 'main', 'art']);
    for (const [i, p] of pages.entries())
      if (p.kind === 'art') expect(pairOf(pages, i)).toEqual([p, pages[i + 1]]);
    expect(compose({ ...d, pad: false }).some((p) => p.kind === 'blank')).toBe(false);
    expect(spreadsOf(compose(doc())).map((s) => s.map((p) => p?.number ?? 0))).toEqual([
      [6, 7],
      [8, 9],
    ]);
    expect(spreadsOf(compose(doc({ first: 1 }))).map((s) => s.map((p) => p?.number ?? 0))).toEqual([
      [0, 1],
      [2, 3],
      [4, 0],
    ]);
  });
  it('只改一個職業時，其他職業的頁直接沿用', () => {
    const d = doc();
    const cache: PageCache = new Map();
    const run = (v: m.RuleDoc) => new Composer(v, FONTS, guessMeasure, new Map()).all(cache);
    const a = run(d);
    const entries = d.entries.map((e, i) => (i === 1 ? { ...e, name: '改過' } : e));
    const b = run({ ...d, entries });
    expect(b[0]).toBe(a[0]);
    expect(b[1]).not.toBe(a[1]);
    expect(b[3]).toBe(a[3]);
  });
  it('拖曳立繪和名字只移動它們，範圍跟著走', () => {
    const d = doc();
    const at = (e: Partial<m.Entry>) =>
      compose({ ...d, entries: [{ ...(d.entries[0] as m.Entry), ...e }] }, portrait(true))[0]
        ?.spots;
    const [a, b] = [at({}), at({ px: 10, py: -5, tx: 4 })];
    const mm = 192 / 25.4;
    expect((b?.portrait?.x ?? 0) - (a?.portrait?.x ?? 0)).toBeCloseTo(10 * mm, 3);
    expect((b?.portrait?.y ?? 0) - (a?.portrait?.y ?? 0)).toBeCloseTo(-5 * mm, 3);
    expect((b?.title?.x ?? 0) - (a?.title?.x ?? 0)).toBeCloseTo(4 * mm, 3);
  });
});

describe('文字進出', () => {
  const cols = parts.columnsOf('tcr');
  it('試算表：有標題照標題對，沒有標題照順序', () => {
    const a = parseSkills('效果\t名稱\t射程\n倒下一個人\t推\t近\n', cols);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ name: '推', effect: '倒下一個人', values: { range: '近' } });
    const b = parseSkills(
      '推\t主要\t1\t近\t倒下\t「走開」\n拉\t反應\t\t遠\t"兩行\n效果"\n\n',
      cols,
    );
    expect(b.map((s) => s.name)).toEqual(['推', '拉']);
    expect(b[0]).toMatchObject({
      values: { timing: '主要', cost: '1', range: '近' },
      flavor: '「走開」',
    });
    expect(b[1]?.effect).toBe('兩行\n效果');
    expect(parseSkills('  \n', cols)).toEqual([]);
  });
  it('純文字：名字、能力值、技能都在，沒有粗體記號', () => {
    const d = m.initialDoc();
    const t = entryText(d, d.entries[0] as m.Entry);
    expect(t.split('\n')[0]).toBe('職業／點燈人（LAMPLIGHTER）');
    expect(t).toContain('體力 9　靈巧 11');
    expect(t).toContain('技能【熟門熟路】\n時機：常時　費用：無　射程：自己\n效果：');
    expect(t).not.toContain('**');
  });
});

describe('PDF 的字', () => {
  const o = { measure: guessMeasure, central: 0.35, weight: 400, families: ['f'], embolden: false };
  it('一個字一個位置，壓扁、轉 90° 都照畫面', () => {
    const base = { t: '你好 A', x: 100, y: 40, size: 20, role: 'body', bold: false } as const;
    const a = runGlyphs({ ...base, color: '#123456' }, o);
    expect(a.map((g) => g.k === 'glyph' && g.ch)).toEqual(['你', '好', 'A']);
    expect(a[1]).toMatchObject({ x: 10, size: 10, matrix: [1, 0, 0, 1, 50, 20] });
    const b = runGlyphs({ ...base, color: '#123456', sx: 0.8 }, o);
    expect(b[0]).toMatchObject({ matrix: [0.8, 0, 0, 1, 50, 20] });
    const c = runGlyphs({ ...base, color: '#123456', turn: true }, o);
    expect(c[0]).toMatchObject({ matrix: [0, 1, -1, 0, 50, 20] });
  });
});
