import { describe, expect, it } from 'vitest';
import {
  type Book,
  buildBook,
  drawPage,
  type Env,
  findPage,
  folioText,
  qrState,
  spreads,
  textOf,
} from '@/tools/novel-book/book';
import { imageDpi, printIssues } from '@/tools/novel-book/check';
import { glyphMatrix } from '@/tools/novel-book/exporting';
import { fromBiblio, isBiblio, splitChapters } from '@/tools/novel-book/importText';
import { parseBody, plainText, readScale, readShift } from '@/tools/novel-book/markup';
import {
  type BookDoc,
  initial,
  newChapter,
  normalize,
  STYLE_PRESETS,
} from '@/tools/novel-book/model';
import { chineseNumber, pageNumber } from '@/tools/novel-book/numbers';
import type { GlyphOp } from '@/tools/novel-book/ops';
import { readRange } from '@/tools/novel-book/range';
import { sampleDoc } from '@/tools/novel-book/sample';

/** 假的字寬：全形 1 em、半形 0.5 em */
const env: Env = {
  central: 0.38,
  measure: (ch) => {
    const w = [...ch].reduce(
      (a, c) => a + ((c.codePointAt(0) ?? 0) > 0x2e80 || /[—…]/.test(c) ? 1 : 0.5),
      0,
    );
    return { w, l: 0, r: w, a: 0.88, d: 0.12 };
  },
};
const make = (edit: (d: BookDoc) => void): Book => {
  const d = initial();
  edit(d);
  return buildBook(d, env);
};
const text = (body: string, edit?: (d: BookDoc) => void) =>
  make((d) => {
    d.chapters = [newChapter('', body)];
    d.text.indent = 0;
    edit?.(d);
  });
const po = { dir: 'v', punct: 'tw', tcy: 2, bareRuby: false } as const;
const units = (body: string, o: Partial<Parameters<typeof parseBody>[1]> = {}) => {
  const b = parseBody(body, { ...po, ...o }).blocks[0];
  return b.kind === 'text' ? b.units : [];
};
/** 每一行的字 */
const linesOf = (b: Book, page = 0): string[] => {
  const f = b.pages[page].flow;
  return f?.kind === 'text'
    ? f.columns.flat().map((l) => l.cells.map((c) => c.unit.text).join(''))
    : [];
};
const glyphs = (b: Book, page = 0) =>
  drawPage(b, page).ops.filter((o): o is GlyphOp => o.k === 'g');

describe('記號', () => {
  it('注音、讀音、著重號', () => {
    const r = units('｜漢字《かんじ》');
    expect(r[0].ruby).toEqual({ text: 'かんじ', bopomofo: false, count: 2 });
    expect(r[1].rubyIn).toBe(true);
    expect(units('《《重點》》').every((u) => u.style.dots)).toBe(true);
  });
  it('注音符號：一個字、用空白分開、自動照音節分給每個字', () => {
    expect(units('｜星《ㄒㄧㄥ》')[0].ruby?.bopomofo).toBe(true);
    for (const s of ['｜星海《ㄒㄧㄥ ㄏㄞˇ》', '｜星海《ㄒㄧㄥㄏㄞˇ》'])
      expect(units(s).map((u) => u.ruby?.text)).toEqual(['ㄒㄧㄥ', 'ㄏㄞˇ']);
    expect(units('｜桌子《ㄓㄨㄛ˙ㄗ》').map((u) => u.ruby?.text)).toEqual(['ㄓㄨㄛ', '˙ㄗ']);
  });
  it('《》平常是書名號，打開日文寫法才當讀音', () => {
    expect(units('讀了紅樓夢《紅樓夢》').some((u) => u.ruby)).toBe(false);
    expect(units('漢字《かんじ》', { bareRuby: true })[0].ruby?.text).toBe('かんじ');
  });
  it('粗體、大小、偏移、鏡像、塗黑、反白，和英文寫法', () => {
    expect(units('[粗體]字[/粗體]')[0].style.bold).toBe(true);
    expect(units('[b]字[/b]')[0].style.bold).toBe(true);
    expect(units('[大小=1.5]字[/大小]')[0].style.scale).toBe(1.5);
    expect(units('[偏移=上,0.3]字[/偏移]')[0].style.shift).toMatchObject({
      dir: 'up',
      strength: 0.3,
    });
    expect(units('[鏡像]字[/鏡像]')[0].style.mirror).toBeGreaterThan(0);
    expect(units('[塗黑]字[/塗黑]')[0].style.black).toBeGreaterThan(0);
    expect(units('[反白]字[/反白]')[0].style.invert).toBeGreaterThan(0);
  });
  it('沒有成對、數值不對的列出來', () => {
    expect(parseBody('[粗體]字', po).problems.map((p) => p.kind)).toEqual(['tag']);
    expect(parseBody('[大小=9]字[/大小]', po).problems.map((p) => p.kind)).toContain('value');
    expect(readScale('1.2')).toBe(1.2);
    expect(readScale('99')).toBeNull();
    expect(readShift('左,0.5')).toEqual({ dir: 'left', strength: 0.5 });
    expect(readShift('斜,0.5')).toBeNull();
  });
  it('插圖、換頁、置中', () => {
    const b = parseBody('[插圖:3]\n[換頁]\n[置中]字', po).blocks;
    expect(b.map((x) => x.kind)).toEqual(['image', 'break', 'text']);
    expect(b[2]).toMatchObject({ align: 'center' });
  });
  it('字數不算記號', () => {
    expect(parseBody('｜漢字《かんじ》[粗體]好[/粗體]', po).count).toBe(3);
    expect(plainText('[粗體]第一章[/粗體]　｜雨《あめ》')).toBe('第一章　雨');
  });
  it('直書：兩位數橫著擠一格，四位數躺著', () => {
    expect(units('11').map((u) => u.kind)).toEqual(['tcy']);
    expect(units('1998').map((u) => u.kind)).toEqual(['word']);
    expect(units('11', { tcy: 0 }).map((u) => u.kind)).toEqual(['word']);
  });
});

describe('排版', () => {
  it('避頭尾：句號不在行首，上引號不在行尾', () => {
    const n = Math.round(text('字').geo.length / text('字').geo.size);
    const a = linesOf(text(`${'字'.repeat(n)}。後面`));
    expect(a[1].startsWith('。')).toBe(false);
    const b = linesOf(text(`${'字'.repeat(n - 1)}「後面」`));
    expect(b[0].endsWith('「')).toBe(false);
  });
  it('掛標點：句號掛在行尾外面', () => {
    const n = Math.round(text('字').geo.length / text('字').geo.size);
    const a = linesOf(text(`${'字'.repeat(n)}。後面`, (d) => (d.text.hang = true)));
    expect(a[0]).toBe(`${'字'.repeat(n)}。`);
  });
  it('段落之間的一個空行不印；關掉就照原稿', () => {
    expect(linesOf(text('一\n\n二\n\n\n三'))).toEqual(['一', '二', '', '三']);
    expect(linesOf(text('一\n\n二', (d) => (d.text.tight = false)))).toEqual(['一', '', '二']);
  });
  it('段首縮排：對話可以不空', () => {
    const b = text('敘述\n「對話」', (d) => {
      d.text.indent = 2;
      d.text.indentTalk = false;
    });
    const f = b.pages[0].flow;
    const starts = f?.kind === 'text' ? f.columns[0].map((l) => l.start) : [];
    expect(starts[0]).toBeCloseTo(b.geo.size * 2);
    expect(starts[1]).toBe(0);
  });
  it('字放得滿的頁剛好換頁，兩欄先上再下', () => {
    const b = text(Array.from({ length: 200 }, () => '字').join('\n'), (d) => (d.page.columns = 2));
    const f = b.pages[0].flow;
    expect(f?.kind === 'text' && f.columns.map((c) => c.length)).toEqual([b.geo.rows, b.geo.rows]);
    expect(b.pages.length).toBe(Math.ceil(200 / (b.geo.rows * 2)));
  });
  it('每章：換頁、換到單數頁、接著排', () => {
    const of = (start: BookDoc['chapter']['start']) =>
      make((d) => {
        d.chapters = [newChapter('甲', '一'), newChapter('乙', '二'), newChapter('丙', '三')];
        d.chapter.start = start;
      });
    expect(of('page').starts).toEqual([1, 2, 3]);
    expect(of('odd').starts).toEqual([1, 3, 5]);
    expect(of('odd').pages.map((p) => p.kind)).toEqual(['text', 'blank', 'text', 'blank', 'text']);
    expect(of('flow').starts).toEqual([1, 1, 1]);
  });
  it('版心太小時說明，不會當掉', () => {
    const b = make((d) => {
      d.page.margin = 'custom';
      d.page.margins = { top: 80, bottom: 80, gutter: 70, outer: 70 };
    });
    expect(b.error).toContain('版心太小');
    expect(b.pages).toEqual([]);
  });
  it('六個版型都排得出來', () => {
    for (const p of STYLE_PRESETS) {
      const d = sampleDoc();
      p.apply(d);
      const b = buildBook(d, env);
      expect(b.error).toBeNull();
      for (let i = 0; i < b.pages.length; i++)
        for (const g of glyphs(b, i)) {
          expect(g.x).toBeGreaterThan(0);
          expect(g.x).toBeLessThan(b.geo.w);
          expect(g.y).toBeGreaterThan(0);
          expect(g.y).toBeLessThan(b.geo.h);
        }
    }
  });
});

describe('一本書', () => {
  it('書名頁、目錄、內文、版權頁的順序；目錄的頁碼對得上', () => {
    const b = buildBook(sampleDoc(), env);
    expect(b.pages.map((p) => p.kind)).toEqual([
      'title',
      'toc',
      'text',
      'text',
      'text',
      'colophon',
    ]);
    expect(b.starts).toEqual([1, 2, 3]);
    const toc = glyphs(b, 1).map((g) => g.ch);
    for (const n of ['1', '2', '3']) expect(toc).toContain(n);
  });
  it('左右頁：直書第一頁在左邊、橫書在右邊，跨頁照書翻的方向', () => {
    const v = buildBook(sampleDoc(), env);
    expect(v.binding).toBe('right');
    expect(v.pages[0].side).toBe('left');
    expect(spreads(v)).toEqual([
      { left: 0, right: null },
      { left: 2, right: 1 },
      { left: 4, right: 3 },
      { left: null, right: 5 },
    ]);
    const d = sampleDoc();
    d.page.dir = 'h';
    const h = buildBook(d, env);
    expect(h.pages[0].side).toBe('right');
    expect(spreads(h)[1]).toEqual({ left: 1, right: 2 });
  });
  it('封面、封底、前後的圖、插圖', () => {
    const d = initial();
    const image = { id: 'a', name: 'a.png', width: 600, height: 800 };
    d.chapters = [newChapter('', '一\n[插圖:3]\n二\n[插圖:9]')];
    d.images = [
      { no: 1, image, place: 'cover', fit: 'bleed', folio: false },
      { no: 2, image, place: 'before', fit: 'page', folio: false },
      { no: 3, image, place: 'inline', fit: 'page', folio: true },
      { no: 4, image, place: 'after', fit: 'frame', folio: false },
      { no: 5, image, place: 'back', fit: 'bleed', folio: false },
    ];
    const b = buildBook(d, env);
    expect(b.pages.map((p) => p.kind)).toEqual([
      'cover',
      'image',
      'text',
      'image',
      'text',
      'image',
      'back',
    ]);
    expect(b.pages[3].image?.no).toBe(3);
    expect(b.marks.map((m) => m.kind)).toEqual(['image']);
    expect(spreads(b)[0]).toEqual({ single: 0 });
    d.output.covers = false;
    expect(buildBook(d, env).pages[0].kind).toBe('image');
    /* 有印頁碼的插圖頁才有字 */
    expect(glyphs(b, 3).length).toBeGreaterThan(0);
    expect(glyphs(b, 5).length).toBe(0);
  });
  it('頁碼：寫法、裝飾、起始號、第一頁不印', () => {
    expect(chineseNumber(105)).toBe('一百零五');
    expect(pageNumber(105, 'digits')).toBe('一〇五');
    const b = text('字', (d) => {
      d.folio.start = 7;
      d.folio.deco = 'dash';
    });
    expect(folioText(7, b.doc.folio)).toBe('— 7 —');
    expect(glyphs(b).map((g) => g.ch)).toContain('7');
    b.doc.folio.hideFirst = true;
    expect(glyphs(b).map((g) => g.ch)).not.toContain('7');
  });
  it('原稿 ↔ 頁面', () => {
    const body = Array.from({ length: 60 }, (_, i) => `第${i}行`).join('\n');
    const b = text(body);
    const src = body.indexOf('第45行');
    const at = findPage(b, 0, src);
    expect(at?.page).toBe(Math.floor(45 / b.geo.rows));
    const hit = drawPage(b, at?.page ?? 0, true).hits.find((h) => h.src === src);
    expect(body.slice(hit?.src, hit?.end)).toBe('第');
  });
  it('塗黑的字不會留在頁面裡', () => {
    const b = text('[塗黑]祕密[/塗黑]公開');
    expect(
      glyphs(b)
        .map((g) => g.ch)
        .join(''),
    ).not.toMatch(/[祕密]/);
    expect(drawPage(b, 0).ops.some((o) => o.k === 'r')).toBe(true);
  });
  it('改一章時別章的結果相同，內容照樣更新', () => {
    const d = sampleDoc();
    const a = buildBook(d, env, 'k');
    const next = structuredClone(d);
    next.chapters[2].body = '換掉';
    const b = buildBook(next, env, 'k');
    expect(linesOf(b, 2)).toEqual(linesOf(a, 2));
    expect(linesOf(b, 4)).toContain('換掉');
  });
  it('版權頁的 QR code：太長時不畫並提醒', () => {
    const d = sampleDoc();
    d.colophon.qr = [{ text: 'https://example.com', label: '網站', size: 22 }];
    const b = buildBook(d, env);
    const n = drawPage(b, 5).ops.filter((o) => o.k === 'r').length;
    expect(n).toBeGreaterThan(50);
    expect(qrState('https://example.com')).toBe('ok');
    expect(qrState('字'.repeat(1000))).toBe('long');
  });
  it('載入字型用的字包含版權頁與目錄', () => {
    const s = textOf(sampleDoc());
    for (const ch of '雨目錄桌燈') expect(s).toContain(ch);
  });
});

describe('檢查', () => {
  it('行首標點、被拉開的字距', () => {
    const b = text('。開頭');
    expect(b.marks.map((m) => m.kind)).toContain('head');
  });
  it('印刷前：頁數、出血、解析度、沒用到的插圖', () => {
    const image = { id: 'a', name: 'a.png', width: 600, height: 800 };
    const b = text('字', (d) => {
      d.images = [
        { no: 1, image, place: 'cover', fit: 'bleed', folio: false },
        { no: 2, image, place: 'inline', fit: 'page', folio: false },
      ];
    });
    const all = printIssues(b).map((i) => String(i.message));
    expect(all.some((m) => m.includes('4 的倍數'))).toBe(true);
    expect(all.some((m) => m.includes('沒有出血'))).toBe(true);
    expect(all.some((m) => m.startsWith('圖 1') && m.includes('dpi'))).toBe(true);
    expect(all.some((m) => m.includes('[插圖:2]'))).toBe(true);
    expect(imageDpi(300, 96)).toBe(300);
  });
});

describe('讀檔', () => {
  it('Markdown：# 是書名、## 是章', () => {
    const r = splitChapters('# 書\n\n## 一\n\n內文**重**\n\n## 二\n\n---\n內文');
    expect(r.title).toBe('書');
    expect(r.chapters).toEqual([
      { title: '一', body: '內文[粗體]重[/粗體]' },
      { title: '二', body: '[換頁]\n內文' },
    ]);
  });
  it('純文字：照「第…章」「序章」切，句子不算', () => {
    const r = splitChapters('前言\r\n第一章　雨\r\n第一章是這樣開始的。\r\n序章\r\n字');
    expect(r.chapters.map((c) => c.title)).toEqual(['', '第一章　雨', '序章']);
    expect(r.chapters[1].body).toBe('第一章是這樣開始的。');
  });
  it('原作的檔', () => {
    const raw = {
      version: 1,
      bookTitle: '本',
      mode: 'vertical2',
      paper: 'a6',
      font: '14',
      line: '1.9',
      folio: { style: 'dash', start: 3 },
      colophon: { enabled: true, author: '私', qrEnabled: true, qrUrl: 'https://example.com' },
      chapters: [{ title: '一', body: '漢字《かんじ》' }],
    };
    expect(isBiblio(raw)).toBe(true);
    expect(isBiblio({ chapters: [] })).toBe(false);
    const d = normalize(fromBiblio(raw));
    expect(d).toMatchObject({ title: '本', author: '私' });
    expect(d.page).toMatchObject({ paper: 'a6', columns: 2, dir: 'v' });
    expect(d.text).toMatchObject({ size: 10.5, leading: 1.9, bareRuby: true, punct: 'jp' });
    expect(d.folio).toMatchObject({ deco: 'dash', start: 3 });
    expect(d.colophon.qr[0].text).toBe('https://example.com');
  });
});

describe('資料與匯出', () => {
  it('壞的資料整理成可以用的', () => {
    const d = normalize({
      chapters: [{ id: 'x', body: 3 }, { id: 'x' }],
      page: { paper: '?', columns: 9 },
      images: [{ image: null }, { no: 1, image: { id: 'a' } }, { no: 1, image: { id: 'b' } }],
    });
    expect(new Set(d.chapters.map((c) => c.id)).size).toBe(2);
    expect(d.page).toMatchObject({ paper: 'a5', columns: 1 });
    expect(d.images.map((i) => i.no)).toEqual([1, 2]);
    expect(normalize(null)).toMatchObject({ title: '' });
    expect(normalize(sampleDoc())).toEqual(sampleDocIds());
  });
  it('頁的範圍', () => {
    expect(readRange('1,4,8-10', 12)).toEqual([0, 3, 7, 8, 9]);
    expect(readRange('３～５、1', 12)).toEqual([0, 2, 3, 4]);
    for (const s of ['', '0', '5-3', '1-13', 'x']) expect(readRange(s, 12)).toBeNull();
  });
  it('字的矩陣：轉 90° 時筆往下走，鏡像時左右相反', () => {
    const g: GlyphOp = {
      k: 'g',
      ch: 'A',
      x: 100,
      y: 200,
      size: 10,
      turn: false,
      sx: 1,
      bold: false,
      tone: 'ink',
    };
    const at = (m: readonly number[], x: number, y: number) => [
      m[0] * x + m[2] * y + m[4],
      m[1] * x + m[3] * y + m[5],
    ];
    expect(at(glyphMatrix(g), 5, 0)).toEqual([105, 200]);
    expect(at(glyphMatrix({ ...g, turn: true }), 5, 0)).toEqual([100, 205]);
    expect(at(glyphMatrix({ ...g, mirror: 110 }), 5, 0)).toEqual([115, 200]);
  });
});

/** 範例每次的章 id 不同：整理前後比內容 */
function sampleDocIds() {
  const d = sampleDoc();
  return { ...d, chapters: d.chapters.map((c) => ({ ...c, id: expect.any(String) })) };
}
