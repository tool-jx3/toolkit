/** PDF 分欄閱讀器：文字的整理、欄的分界、段落、頁面上的標示、設定（規格 pdf-reader） */
import { describe, expect, it } from 'vitest';
import type { PageText } from '@/core/pdf';
import { closePdf, configurePdfjs, copyAllowed, openPdf, pageText } from '@/core/pdf/pdfjs';
import {
  findGutter,
  type PageLayout,
  type ReadOptions,
  readPage,
  toLines,
} from '@/core/pdf/reading/columns';
import { buildParagraphs, textBetween, wholeText } from '@/core/pdf/reading/paragraphs';
import {
  looksJapanese,
  markRunningHeads,
  plainLetters,
  type Run,
  type Sheet,
  toSheet,
} from '@/core/pdf/reading/runs';
import { overlaysOf } from '@/tools/pdf-reader/overlay';
import { DEFAULT_SETTINGS, normalizeSettings } from '@/tools/pdf-reader/store';
import { blankPdf, columnPages, type PlacedText, placedTextPdf } from '../helpers/pdfFixtures';
import { encryptPdf, nodeModulePath } from '../helpers/pdfQpdf';

configurePdfjs({
  cMapUrl: nodeModulePath('pdfjs-dist/cmaps/'),
  standardFontDataUrl: nodeModulePath('pdfjs-dist/standard_fonts/'),
  wasmUrl: nodeModulePath('pdfjs-dist/wasm/'),
});

const AUTO: ReadOptions = {
  mode: 'auto',
  split: 0.5,
  preferFound: false,
  top: 0,
  bottom: 0,
  dropHeads: true,
  dropRuby: true,
};
const JOIN = { joinLines: true, pageMarks: false };

const run = (text: string, x: number, y: number, size = 10, em = 1): Run => ({
  text,
  x0: x,
  x1: x + text.length * size * em,
  baseline: y,
  size,
  sideways: false,
});
const sheet = (lines: readonly PlacedText[], number = 1): Sheet => ({
  number,
  width: 420,
  height: 595,
  runs: lines.map((l) => run(l.text, l.x, l.y, l.size)),
});
/** 一欄的幾行（行距 16）→ 全部文字 */
const read = (runs: Run[], options = JOIN) => {
  const layout = readPage({ number: 1, width: 420, height: 595, runs }, { ...AUTO, mode: 'one' });
  return wholeText(buildParagraphs([{ number: 1, layout }], options));
};
const stack = (texts: string[], em = 1) => texts.map((t, i) => run(t, 40, 50 + i * 16, 10, em));

const pages = () => {
  const sheets = columnPages().map((lines, i) => sheet(lines, i + 1));
  markRunningHeads(sheets);
  return sheets;
};
const layoutsOf = (sheets: Sheet[], o = AUTO) => sheets.map((s) => readPage(s, o));
const numbered = (layouts: PageLayout[]) => layouts.map((layout, i) => ({ number: i + 1, layout }));

describe('分欄', () => {
  it('兩欄的頁面找得到中間的空隙，封面是一欄', () => {
    const [cover, page] = layoutsOf(pages());
    expect(cover.split).toBeNull();
    expect(page.split).toBeGreaterThan(190);
    expect(page.split).toBeLessThan(225);
  });

  it('字太少、整頁一欄時找不到', () => {
    expect(findGutter([run('只有一行', 40, 50)], 420)).toBeNull();
    expect(findGutter(stack(Array(8).fill('這一行從左邊一直寫到右邊沒有空隙'), 2), 420)).toBeNull();
  });

  it('橫跨兩欄的章名把頁面切開：章名、左欄、右欄', () => {
    const layout = layoutsOf(pages())[1];
    const first = layout.blocks.filter((b) => b.lines.length).map((b) => b.lines[0].text);
    expect(first).toEqual([
      '第1章　每個人都聽得到的那個聲音',
      '　左第一段寫滿整行的文字喔喔',
      '這一行接在左欄的後面喔。',
    ]);
  });

  it('指定一欄、兩欄；單獨改一頁成兩欄時用找到的分界', () => {
    const [, page] = pages();
    expect(readPage(page, { ...AUTO, mode: 'one' }).split).toBeNull();
    expect(readPage(page, { ...AUTO, mode: 'two', split: 0.4 }).split).toBeCloseTo(168);
    const found = readPage(page, AUTO).split;
    const own = readPage(page, { ...AUTO, mode: 'two', split: 0.4, preferFound: true });
    expect(own.split).toBe(found);
  });

  it('自動去掉每頁重複的頁首與頁碼；封面一樣的書名、只有一頁時留著', () => {
    const layouts = layoutsOf(pages());
    expect(layouts.map((l) => l.heads.map((r) => r.text))).toEqual([
      [],
      ['洋館的鋼琴聲', '2'],
      ['洋館的鋼琴聲', '3'],
    ]);
    const one = [sheet(columnPages()[1])];
    markRunningHeads(one);
    expect(layoutsOf(one)[0].heads).toEqual([]);
  });

  it('長的 PDF 要 3 頁以上重複才算', () => {
    const body = (n: number, top: string) =>
      sheet(
        [
          { text: top, x: 40, y: 20 },
          { text: '內文', x: 40, y: 300 },
        ],
        n,
      );
    const sheets = ['書名', '書名', '書名', '章名', '章名', '內文接續'].map((t, i) =>
      body(i + 1, t),
    );
    markRunningHeads(sheets);
    expect(sheets.map((s) => !!s.runs[0].head)).toEqual([true, true, true, false, false, false]);
    expect(sheets.some((s) => s.runs[1].head)).toBe(false);
  });

  it('上下不讀的範圍去掉頁首與頁碼', () => {
    const o = { ...AUTO, dropHeads: false, top: 0.05, bottom: 0.05 };
    const layouts = layoutsOf(pages(), o);
    const text = wholeText(buildParagraphs(numbered(layouts.slice(1)), JOIN));
    expect(text).not.toContain('洋館的鋼琴聲');
    expect(text).not.toMatch(/\n2(\n|$)/);
    expect(text).toContain('第1章');
  });

  it('大半是直書時標出來，直書的字不排進行裡', () => {
    const runs = Array.from({ length: 6 }, (_, i) => ({
      ...run('直', 40 + i, 50),
      sideways: true,
    }));
    const layout = readPage({ number: 1, width: 420, height: 595, runs }, AUTO);
    expect(layout.mostlyVertical).toBe(true);
    expect(layout.blocks.flatMap((b) => b.lines)).toEqual([]);
  });
});

describe('行', () => {
  it('同一行的片段由左到右接，英文單字之間與很寬的空隙補空格', () => {
    const runs = [run('door', 75, 50, 10, 0.5), run('the', 55, 50, 10, 0.5), run('打開', 40, 80)];
    expect(toLines(runs, true).map((l) => l.text)).toEqual(['the door', '打開']);
    expect(toLines([run('力量', 40, 50), run('60', 90, 50)], true)[0].text).toBe('力量 60');
  });

  it('去掉注音：假名與ㄅㄆㄇ；關掉時留著', () => {
    const base = run('調查員走進房間', 40, 50);
    for (const ruby of ['ちょうさ', 'ㄉㄧㄠˋ']) {
      const runs = [base, run(ruby, 40, 41, 5)];
      expect(toLines(runs, true).map((l) => l.text)).toEqual(['調查員走進房間']);
      expect(toLines(runs, false)).toHaveLength(2);
    }
    /* 一樣小的一般文字不是注音 */
    expect(toLines([base, run('註一', 40, 41, 5)], true)).toHaveLength(2);
  });
});

describe('段落', () => {
  it('接起段落裡的換行，縮排與沒寫滿的地方分段', () => {
    const text = wholeText(buildParagraphs(numbered(layoutsOf(pages()).slice(1, 2)), JOIN));
    expect(text.split('\n').filter(Boolean)).toEqual([
      '第1章　每個人都聽得到的那個聲音',
      '　左第一段寫滿整行的文字喔喔接著第二行才結束。',
      '　左第二段一樣寫滿整行的字喔到這裡還是同一段的內容文字喔結束。',
      '　左最後一段沒有在這裡結束哦這一行接在左欄的後面喔。',
      '　右第一段寫滿整行的文字喔喔接著第二行才結束。',
      '　右第二段一樣寫滿整行的字喔到這裡還是同一段的內容文字喔結束。',
      '　右最後一段沒有在這裡結束哦',
    ]);
  });

  it('不接換行、加頁碼標記', () => {
    const layouts = numbered(layoutsOf(pages()));
    expect(wholeText(buildParagraphs(layouts, { joinLines: false, pageMarks: false }))).toContain(
      '文字喔喔\n接著第二行',
    );
    const marked = wholeText(buildParagraphs(layouts, { joinLines: true, pageMarks: true }));
    expect(marked.match(/\[p\.\d+\]/g)).toEqual(['[p.1]', '[p.2]', '[p.3]']);
  });

  it('條列、編號、章名開新的一段；「第二天」不是章名', () => {
    const full = '這一行剛好寫滿了十三個字喔';
    expect(
      read(stack([full, '・線索寫在這裡剛剛好滿行喔', '第二章是新的一段所以分開喔', full])),
    ).toBe(`${full}\n・線索寫在這裡剛剛好滿行喔\n第二章是新的一段所以分開喔${full}`);
    expect(read(stack([full, '第二天早上還是同一段的內容', full]))).toBe(
      `${full}第二天早上還是同一段的內容${full}`,
    );
  });

  it('標題與內文：字的大小差很多就分段，放大的首字不算', () => {
    const full = '這一行剛好寫滿了十三個字喔';
    const title = run('洋館的鋼琴聲與雨', 40, 100, 16.25);
    expect(read([title, run(full, 40, 122), run(full, 40, 138)])).toBe(
      `洋館的鋼琴聲與雨\n${full}${full}`,
    );
    const initial = [run('這', 40, 100, 20), run('一行剛好寫滿了十三個', 60, 100, 11)];
    expect(read([...initial, run(full, 40, 122)])).toBe(`這一行剛好寫滿了十三個${full}`);
  });

  it('對話：前一句結束了才分段', () => {
    const full = '這一行剛好寫滿了十三個字喔';
    expect(read(stack([full, '「接著上一句」所以不分段喔']))).not.toContain('\n');
    expect(read(stack(['這一行寫滿而且結束了好的喔。', '「新的一句對話」所以要分段']))).toContain(
      '\n',
    );
  });

  it('英文：右端不齊不算分段、單字之間補空格、斷字接回去', () => {
    const lines = [
      'The investigators find a torn letter',
      'under the door and follow the',
      'mysterious footprints into investi-',
      'gation of the old house by the lake.',
    ];
    expect(read(stack(lines, 0.5))).toBe(
      'The investigators find a torn letter under the door and follow the mysterious footprints into investigation of the old house by the lake.',
    );
    expect(read(stack(['The end.', 'A new paragraph starts right here ok'], 0.5))).toContain('\n');
  });

  it('每一行記得自己在段落裡的位置；可以切出跨段落的一段', () => {
    const layouts = layoutsOf(pages());
    const paras = buildParagraphs(numbered(layouts), JOIN);
    for (const p of paras) {
      for (const l of p.lines) {
        expect(p.text.slice(l.start, l.end)).toBe(
          layouts[l.page - 1].blocks[l.block].lines[l.line].text,
        );
      }
    }
    const i = paras.findIndex((p) => p.text.includes('左第一段'));
    expect(textBetween(paras, { para: i, at: 15 }, { para: i + 1, at: 5 })).toBe(
      `${paras[i].text.slice(15)}\n${paras[i + 1].text.slice(0, 5)}`,
    );
  });
});

describe('頁面上的標示', () => {
  it('跨欄的段落有兩塊，旁邊的文字合起來是整份', () => {
    const layouts = layoutsOf(pages());
    const paras = buildParagraphs(numbered(layouts), JOIN);
    const overlays = overlaysOf(layouts, paras);
    const across = paras.findIndex((p) => p.text.includes('左最後一段'));
    const hits = overlays[1].hits.filter((h) => h.para === across);
    expect(hits).toHaveLength(2);
    expect(hits[0].x1).toBeLessThan(hits[1].x0);
    const side = overlays.flatMap((o) => o.side.map((s) => s.text)).join('');
    expect(side).toBe(paras.map((p) => p.text).join(''));
  });
});

describe('換掉長得一樣的字', () => {
  it('部首換回漢字；中文與日文的字形不同', () => {
    expect(plainLetters('⽇⻑⻘〈技能〉'.replace('〈', '\u2329'), false)).toBe('日長青〈技能〉');
    expect(plainLetters('\u2f3e\u2fca\u2027', false)).toBe('戶黑‧');
    expect(plainLetters('\u2f3e\u2fca\u2027', true)).toBe('戸黒・');
  });

  it('假名夠多才當成日文', () => {
    const page = (text: string): PageText => ({
      widthPt: 1,
      heightPt: 1,
      runs: [{ text, x: 0, baseline: 0, length: 1, size: 1, sideways: false }],
    });
    expect(looksJapanese([page('洋館の中はとても暗い')])).toBe(true);
    expect(looksJapanese([page(`${'中文的劇本'.repeat(20)}の`)])).toBe(false);
    expect(looksJapanese([])).toBe(false);
  });

  it('寫成 U+0336 的破折號：換成 — 並補回寬度；真的刪除線不動', () => {
    const at = (text: string, x: number, length: number) => ({
      text,
      x,
      baseline: 50,
      length,
      size: 10,
      sideways: false,
    });
    const of = (runs: PageText['runs']) => toSheet(1, { widthPt: 420, heightPt: 595, runs }, false);
    const [a, b] = of([at('然後\u0336\u0336', 40, 20), at('停下來', 60, 30)]).runs;
    expect(a).toMatchObject({ text: '然後——', x0: 40, x1: 80 });
    expect(b).toMatchObject({ x0: 80, x1: 110 });
    const struck = '刪\u0336掉\u0336的\u0336字\u0336';
    expect(of([at(struck, 40, 40)]).runs[0]).toMatchObject({ text: struck, x1: 80 });
  });
});

describe('設定', () => {
  it('缺的補預設、超出範圍的夾住、不認得的換掉', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(
      normalizeSettings({
        view: 'x',
        mode: 'two',
        split: 999,
        top: -3,
        fontSize: '大',
        dropRuby: false,
      }),
    ).toEqual({ ...DEFAULT_SETTINGS, mode: 'two', split: 70, top: 0, dropRuby: false });
  });
});

describe('core/pdf：文字的位置與複製的權限', () => {
  it('讀出的文字與位置和放進去的一樣', async () => {
    const lines = columnPages();
    const doc = await openPdf(await placedTextPdf(lines));
    try {
      const page = await pageText(doc, 2);
      expect([page.widthPt, page.heightPt]).toEqual([420, 595]);
      /* pdf.js 會在空白的地方切開，空白本身不列 */
      expect(page.runs.map((r) => r.text)).toEqual(
        lines[1].flatMap((l) => l.text.trim().split('　')),
      );
      const title = page.runs[1];
      expect(title).toMatchObject({ x: 90, size: 14, sideways: false });
      expect(title.baseline).toBeCloseTo(70);
      expect(title.length).toBeCloseTo('第1章'.length * 14);
    } finally {
      await closePdf(doc);
    }
  });

  it('沒有加密、只禁止列印的可以複製；禁止複製的不行', async () => {
    const plain = await blankPdf(1);
    const allowed = async (bytes: Uint8Array) => {
      const doc = await openPdf(bytes);
      const ok = await copyAllowed(doc);
      await closePdf(doc);
      return ok;
    };
    expect(await allowed(plain)).toBe(true);
    expect(await allowed(await encryptPdf(plain, ''))).toBe(true);
    expect(await allowed(await encryptPdf(plain, '', 'owner-pw', '--extract=n'))).toBe(false);
  });
});
