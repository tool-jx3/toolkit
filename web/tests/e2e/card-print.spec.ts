/**
 * 卡牌與小冊子列印（建置產物 tools/card-print/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、兩個分頁；
 * - 卡牌：加入圖片與 ZIP、張數、共用與各自的背面、每頁張數、預覽換張紙與正背面；
 *   下載 PDF 用 pdf-lib 讀回來量（頁數、頁面大小、圖的位置、背面左右鏡射、裁切標記）；只印正面；對位測試頁；
 * - 小冊子：讀 PDF、頁序表、下載 PDF 讀回頁序（嵌入的頁裡的文字）、分台、長邊翻、加密的 PDF；
 * - 復原、自動儲存（重新整理後卡片的圖與 PDF 都還在）、專案檔（ZIP 附上圖與 PDF）；
 * - 窄畫面沒有橫向捲動；視覺基準 1280／390；
 * - 200 張卡（@serial）：加入與匯出的時間。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { strToU8, zipSync } from 'fflate';
import {
  beginText,
  endText,
  PDFDocument,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  PDFString,
  StandardFonts,
  setFontAndSize,
} from 'pdf-lib';
import { getTool, outputDir } from '../../src/registry';
import { at, makePng, readPdfDraws, rgbPng, solidPng, unitBounds } from '../helpers/cardPrintPdf';

const URL = `/${outputDir(getTool('card-print') ?? { id: 'card-print', status: 'next' })}/`;
const mm = (pt: number) => Math.round(((pt * 25.4) / 72) * 100) / 100;

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '卡牌與小冊子列印' })).toBeVisible();
  return errors;
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const doc = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __cardPrint: { doc: () => unknown } }).__cardPrint.doc(),
  ) as Promise<{
    cards: {
      cards: { name: string; count: number; back: { id: string } | null }[];
      back: { id: string } | null;
      settings: Record<string, unknown>;
    };
    booklet: { source: { name: string; pages: number } | null };
  }>;

/** 卡片圖：每張不同顏色（RGB，可以直接放進 PDF） */
const card = (i: number, w = 63, h = 88) =>
  Buffer.from(rgbPng(w, h, (x, y) => [(i * 40) % 256, (x * 3) % 256, (y * 2 + i * 9) % 256]));

async function addCards(page: Page, files: { name: string; buffer: Buffer; mimeType?: string }[]) {
  await page
    .getByLabel('選擇圖片')
    .setInputFiles(
      files.map((f) => ({ name: f.name, mimeType: f.mimeType ?? 'image/png', buffer: f.buffer })),
    );
}

async function download(page: Page, click: () => Promise<unknown>) {
  const dl = page.waitForEvent('download');
  await click();
  const d = await dl;
  return { name: d.suggestedFilename(), bytes: readFileSync((await d.path()) as string) };
}

/** 原稿：每頁寫「Pn」（A5） */
async function sourcePdf(pages: number): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const p = pdf.addPage([419.53, 595.28]);
    const f = p.node.newFontDictionary('F', font.ref);
    p.pushOperators(
      beginText(),
      setFontAndSize(f, 60),
      PDFOperator.of(PDFOperatorNames.ShowText, [PDFString.of(`P${i + 1}`)]),
      endText(),
    );
    p.drawRectangle({ x: 20, y: 20, width: 380, height: 555, borderWidth: 4 });
  }
  return Buffer.from(await pdf.save());
}

/** 每一頁的左、右是原稿的哪一頁 */
function readSides(pdf: PDFDocument) {
  const out: (string | null)[][] = [];
  for (let p = 0; p < pdf.getPageCount(); p++) {
    const draws = readPdfDraws(pdf, p).draws;
    const mid = pdf.getPage(p).getWidth() / 2;
    const left = draws.find((d) => at(d.ctm, 0.5, 0.5)[0] < mid);
    const right = draws.find((d) => at(d.ctm, 0.5, 0.5)[0] >= mid);
    out.push([left?.text ?? null, right?.text ?? null]);
  }
  return out;
}

/** 截圖前關掉所有通知 */
async function closeToasts(page: Page) {
  const close = page.getByRole('button', { name: '關閉通知' });
  while ((await close.count()) > 0) await close.first().click();
  await expect(close).toHaveCount(0);
  await expect(page.locator('li[data-state]')).toHaveCount(0);
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

test.describe('1280 寬', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  test('開頁：標題、頁尾只有靈感來源、兩個分頁、沒有錯誤', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('footer')).toContainText('靈感來源：mephitrpg/rpg-cards');
    await expect(page.locator('footer a')).toHaveCount(1);
    await expect(page.getByRole('tab', { name: '卡牌' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: '小冊子' })).toBeVisible();
    await expect(page.getByTestId('per-page')).toHaveText('每頁 9 張（3 欄 × 3 列）');
    expect(errors).toEqual([]);
  });

  test('卡牌：加入圖片與 ZIP、張數、背面，下載的 PDF 量起來對', async ({ page }) => {
    const errors = await open(page);
    const zip = Buffer.from(
      zipSync({ 'deck/b-2.png': card(4), 'deck/b-1.png': card(3), 'readme.txt': strToU8('x') }),
    );
    await addCards(page, [
      { name: 'a-1.png', buffer: card(1) },
      { name: 'a-2.png', buffer: card(2) },
      { name: 'deck.zip', buffer: zip, mimeType: 'application/zip' },
      { name: 'note.txt', buffer: Buffer.from('x'), mimeType: 'text/plain' },
    ]);
    await expect(page.getByTestId('cards-summary')).toHaveText('4 種、合計 4 張');
    await expect(page.getByText('「note.txt」不是圖片').first()).toBeVisible();
    let d = await doc(page);
    /* ZIP 裡的圖照檔名的自然順序 */
    expect(d.cards.cards.map((c) => c.name)).toEqual(['a-1', 'a-2', 'b-1', 'b-2']);

    /* 張數：第一張 9 張 → 合計 12 張、2 張紙 */
    const count = page.getByRole('spinbutton', { name: '「a-1」的張數' });
    await count.fill('9');
    await count.press('Enter');
    await expect(page.getByTestId('cards-summary')).toHaveText('4 種、合計 12 張');
    await expect(page.getByTestId('sheet-nav')).toContainText('第 1／2 張紙');

    /* 共用的背面、第二張自己的背面 */
    await page
      .getByLabel('選擇背面')
      .setInputFiles({ name: 'back.png', mimeType: 'image/png', buffer: card(9) });
    await expect(page.getByTestId('shared-back')).toBeVisible();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '設定「a-2」的背面' }).click();
    await (await chooser).setFiles({ name: 'own.png', mimeType: 'image/png', buffer: card(7) });
    await expect(page.getByRole('button', { name: '「a-2」改用共用的背面' })).toBeVisible();
    d = await doc(page);
    expect(d.cards.back).not.toBeNull();
    expect(d.cards.cards[1].back).not.toBeNull();

    /* 預覽：第 2 張紙的背面 */
    await page.getByRole('button', { name: '下一張紙' }).click();
    await page.getByRole('radio', { name: '背面' }).click();
    await expect(page.getByTestId('cards-canvas')).toHaveAttribute('data-sheet', '1');
    await expect(page.getByTestId('cards-canvas')).toHaveAttribute('data-side', 'back');

    const { name, bytes } = await download(page, () =>
      page.getByRole('button', { name: '下載 PDF' }).click(),
    );
    expect(name).toMatch(/^卡牌列印_\d{8}\.pdf$/);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(4);
    const size = pdf.getPage(0).getSize();
    expect([Math.round(size.width * 100) / 100, Math.round(size.height * 100) / 100]).toEqual([
      595.28, 841.89,
    ]);
    const front = readPdfDraws(pdf, 0);
    const back = readPdfDraws(pdf, 1);
    expect(front.draws).toHaveLength(9);
    expect(back.draws).toHaveLength(9);
    /* 正面第 1 張在左上（x 10.5 mm、從下算 192.5 mm）；背面第 1 張在右上（長邊翻） */
    const f0 = unitBounds(front.draws[0].ctm);
    expect([mm(f0.x), mm(f0.y), mm(f0.w), mm(f0.h)]).toEqual([10.5, 192.5, 63, 88]);
    const b0 = unitBounds(back.draws[0].ctm);
    expect([mm(b0.x), mm(b0.y)]).toEqual([136.5, 192.5]);
    /* 頁邊短線 16 條，背面不畫 */
    expect(front.lines).toHaveLength(16);
    expect(back.lines).toHaveLength(0);
    /* 第 2 張紙：3 張（a-2、b-1、b-2），a-2 用自己的背面 */
    expect(readPdfDraws(pdf, 2).draws).toHaveLength(3);
    /* 圖片：正面 4 張＋共用背面＋自己的背面，各嵌入一次 */
    const imgs = pdf.context
      .enumerateIndirectObjects()
      .filter(
        ([, o]) =>
          String(
            (o as { dict?: { get(k: PDFName): unknown } }).dict?.get(PDFName.of('Subtype')),
          ) === '/Image',
      );
    expect(imgs).toHaveLength(6);
    expect(errors).toEqual([]);
  });

  test('卡牌：尺寸、紙張、出血與標記、只印正面、對位測試頁', async ({ page }) => {
    await open(page);
    await addCards(page, [{ name: 'x.png', buffer: card(1, 70, 120) }]);
    await expect(page.getByTestId('cards-summary')).toBeVisible();
    await page.getByTestId('card-size').click();
    await page.getByRole('option', { name: '塔羅（70 × 120 mm）' }).click();
    await expect(page.getByTestId('per-page')).toHaveText('每頁 4 張（2 欄 × 2 列）');
    /* A3 橫式 */
    await page.getByTestId('paper').click();
    await page.getByRole('option', { name: 'A3（297 × 420 mm）' }).click();
    await page.getByRole('radio', { name: '橫式' }).click();
    /* 自動：橫放 3 × 4 = 12 比直放 5 × 2 = 10 多 */
    await expect(page.getByTestId('per-page')).toHaveText('每頁 12 張（3 欄 × 4 列）');
    await page.getByRole('radio', { name: '直放' }).click();
    await expect(page.getByTestId('per-page')).toHaveText('每頁 10 張（5 欄 × 2 列）');
    /* 出血 2 mm、間距 4 mm、角落標記、只印正面 */
    const bleed = page.getByRole('spinbutton', { name: '出血（每邊）' });
    await bleed.fill('2');
    await bleed.press('Enter');
    const gap = page.getByRole('spinbutton', { name: '間距' });
    await gap.fill('4');
    await gap.press('Enter');
    await page.getByRole('switch', { name: '角落裁切標記' }).click();
    await page.getByRole('radio', { name: '只印正面' }).click();
    await expect(page.getByRole('radio', { name: '背面' })).toHaveCount(0);
    const { bytes } = await download(page, () =>
      page.getByRole('button', { name: '下載 PDF' }).click(),
    );
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    const sz = pdf.getPage(0).getSize();
    expect([mm(sz.width), mm(sz.height)]).toEqual([420, 297]);
    const { draws, lines } = readPdfDraws(pdf, 0);
    /* 主圖＋四邊＋四角 */
    expect(draws).toHaveLength(9);
    expect([mm(draws[0].clip!.w), mm(draws[0].clip!.h)]).toEqual([70, 120]);
    expect(mm(draws[1].clip!.w)).toBe(2);
    /* 角落標記：一張卡的 4 個角 × 2 */
    expect(lines.filter((l) => l.width === 0.5).length).toBeGreaterThanOrEqual(8);

    /* 只印正面時測試頁照樣可以下載（照長邊翻：橫的 A3 長邊翻＝上下鏡射） */
    await expect(page.getByText('只印正面時照「雙面・長邊翻」產生測試頁').first()).toBeVisible();
    const cal = await download(page, () =>
      page.getByRole('button', { name: '下載對位測試頁' }).click(),
    );
    expect(cal.name).toBe('雙面對位測試頁_A3.pdf');
    const calPdf = await PDFDocument.load(cal.bytes);
    expect(calPdf.getPageCount()).toBe(2);
    /* 左上四分之一的目標 (105, 74.25) mm → 背面頁上下鏡射到 (105, 135.75)：PDF 從下算 74.25 */
    const cross = readPdfDraws(calPdf, 1).lines.find(
      (l) => l.y1 === l.y2 && Math.abs(mm((l.x1 + l.x2) / 2) - 105) < 0.01,
    );
    expect(cross && mm(cross.y1)).toBe(74.25);
  });

  test('小冊子：讀 PDF、頁序表、下載的頁序照摺紙的順序；分台、長邊翻', async ({ page }) => {
    const errors = await open(page);
    await tab(page, '小冊子');
    await page.getByLabel('選擇 PDF').setInputFiles({
      name: '劇本.pdf',
      mimeType: 'application/pdf',
      buffer: await sourcePdf(10),
    });
    await expect(page.getByTestId('booklet-summary')).toHaveText(
      '原稿 10 頁、補 2 頁空白 → 3 張紙、6 頁 PDF',
    );
    await expect(page.getByTestId('pdf-info')).toContainText('10 頁・第 1 頁 148 × 210 mm');
    await page.getByTestId('order').locator('summary').click();
    await expect(page.getByTestId('order').locator('tbody tr').first()).toContainText('空白｜1');
    await expect(page.getByTestId('order').locator('tbody tr').first()).toContainText('2｜空白');

    let r = await download(page, () => page.getByRole('button', { name: '下載 PDF' }).click());
    expect(r.name).toBe('劇本_小冊子.pdf');
    let pdf = await PDFDocument.load(r.bytes);
    expect(pdf.getPageCount()).toBe(6);
    expect(readSides(pdf)).toEqual([
      [null, 'P1'],
      ['P2', null],
      ['P10', 'P3'],
      ['P4', 'P9'],
      ['P8', 'P5'],
      ['P6', 'P7'],
    ]);

    /* 分台：每台 1 張；空白頁放在封底之前；長邊翻 */
    await page.getByRole('radio', { name: '分台' }).click();
    const sheets = page.getByRole('spinbutton', { name: '每台幾張紙' });
    await sheets.fill('1');
    await sheets.press('Enter');
    await page.getByRole('radio', { name: '封底之前' }).click();
    await page.getByRole('radio', { name: '長邊翻' }).click();
    await expect(page.getByTestId('booklet-summary')).toHaveText(
      '原稿 10 頁、補 2 頁空白 → 3 張紙（3 台）、6 頁 PDF',
    );
    r = await download(page, () => page.getByRole('button', { name: '下載 PDF' }).click());
    pdf = await PDFDocument.load(r.bytes);
    /* 補空白後第 10 頁在第 12 頁的位置；長邊翻的裡面左右對調 */
    expect(readSides(pdf)).toEqual([
      ['P4', 'P1'],
      ['P3', 'P2'],
      ['P8', 'P5'],
      ['P7', 'P6'],
      ['P10', 'P9'],
      [null, null],
    ]);
    expect(errors).toEqual([]);
  });

  test('小冊子：加密的 PDF、不是 PDF', async ({ page }) => {
    await open(page);
    await tab(page, '小冊子');
    const enc = Buffer.from(
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 100 100]>>endobj\n4 0 obj<</Filter/Standard/V 1/R 2/O(x)/U(y)/P -4>>endobj\ntrailer<</Root 1 0 R/Encrypt 4 0 R/Size 5>>\n%%EOF',
    );
    await page
      .getByLabel('選擇 PDF')
      .setInputFiles({ name: 'lock.pdf', mimeType: 'application/pdf', buffer: enc });
    await expect(page.getByText('這個 PDF 有密碼或權限保護，不能拼版。').first()).toBeVisible();
    await page
      .getByLabel('選擇 PDF')
      .setInputFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('hello') });
    await expect(page.getByText('「x.pdf」不是 PDF').first()).toBeVisible();
    expect((await doc(page)).booklet.source).toBeNull();
  });

  test('復原、自動儲存（重新整理後圖與 PDF 都在）、專案檔', async ({ page }) => {
    await open(page);
    await addCards(page, [{ name: 'one.png', buffer: card(1) }]);
    await expect(page.getByTestId('cards-summary')).toHaveText('1 種、合計 1 張');
    await page.getByRole('button', { name: /^復原/ }).click();
    await expect(page.getByTestId('cards-summary')).toHaveCount(0);
    await page.getByRole('button', { name: /^重做/ }).click();
    await expect(page.getByTestId('cards-summary')).toHaveText('1 種、合計 1 張');
    await tab(page, '小冊子');
    await page
      .getByLabel('選擇 PDF')
      .setInputFiles({ name: 'book.pdf', mimeType: 'application/pdf', buffer: await sourcePdf(4) });
    await expect(page.getByTestId('booklet-summary')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('tab', { name: '小冊子' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByTestId('booklet-summary')).toHaveText('原稿 4 頁 → 1 張紙、2 頁 PDF');
    await tab(page, '卡牌');
    await expect(page.getByTestId('cards-summary')).toHaveText('1 種、合計 1 張');
    await expect(page.getByTestId('cards-canvas')).toBeVisible();

    /* 存成專案檔（ZIP：project.json＋圖＋PDF） */
    await page.getByRole('button', { name: '專案' }).click();
    const saved = await download(page, () =>
      page.getByRole('menuitem', { name: /存成專案檔/ }).click(),
    );
    expect(saved.name).toMatch(/\.zip$/);
    /* 全部重來 → 開啟專案檔 */
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: /全部重來/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '全部重來' }).click();
    await expect(page.getByTestId('cards-summary')).toHaveCount(0);
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: /開啟專案檔/ }).click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '選擇專案檔' }).click();
    await (await chooser).setFiles({
      name: saved.name,
      mimeType: 'application/zip',
      buffer: saved.bytes,
    });
    await expect(page.getByTestId('cards-summary')).toHaveText('1 種、合計 1 張');
    const d = await doc(page);
    expect(d.booklet.source).toMatchObject({ name: 'book.pdf', pages: 4 });
  });

  test('下載的卡牌 PDF 用 pdf.js 畫出來顏色與方向都對（不透明的 PNG 直接放、有透明的鋪白底）', async ({
    page,
  }) => {
    await open(page);
    await addCards(page, [
      {
        name: 'rgb.png',
        buffer: Buffer.from(rgbPng(630, 880, (x) => (x < 315 ? [200, 30, 60] : [20, 160, 90]))),
      },
      {
        name: 'rgba.png',
        buffer: Buffer.from(
          makePng(630, 880, (_x, y) => (y < 440 ? [10, 20, 200, 255] : [255, 0, 0, 0])),
        ),
      },
    ]);
    await expect(page.getByTestId('cards-summary')).toHaveText('2 種、合計 2 張');
    const { bytes } = await download(page, () =>
      page.getByRole('button', { name: '下載 PDF' }).click(),
    );
    /* 拿下載的 PDF 當小冊子的原稿：預覽用 pdf.js 畫，第 1 頁在外面的右半（縮成 210 ÷ 297） */
    await tab(page, '小冊子');
    await page
      .getByLabel('選擇 PDF')
      .setInputFiles({ name: 'cards.pdf', mimeType: 'application/pdf', buffer: bytes });
    await expect(page.getByTestId('booklet-summary')).toBeVisible();
    const sample = () =>
      page.getByTestId('booklet-canvas').evaluate((c: HTMLCanvasElement) => {
        const ctx = c.getContext('2d') as CanvasRenderingContext2D;
        const k = 6;
        const s = 210 / 297;
        const at = (x: number, y: number) =>
          Array.from(
            ctx.getImageData(Math.round((148.5 + x * s) * k), Math.round(y * s * k), 1, 1).data,
          );
        return [at(25.5, 56.5), at(60.5, 56.5), at(103.5, 36.5), at(103.5, 86.5), at(5, 5)];
      });
    await expect.poll(sample).toEqual([
      [200, 30, 60, 255],
      [20, 160, 90, 255],
      [10, 20, 200, 255],
      [255, 255, 255, 255],
      [255, 255, 255, 255],
    ]);
  });

  test('視覺基準 1280', async ({ page }) => {
    await open(page);
    await addCards(
      page,
      [1, 2, 3, 4, 5].map((i) => ({ name: `card-${i}.png`, buffer: card(i, 126, 176) })),
    );
    await expect(page.getByTestId('cards-summary')).toHaveText('5 種、合計 5 張');
    await page.getByLabel('選擇背面').setInputFiles({
      name: 'back.png',
      mimeType: 'image/png',
      buffer: Buffer.from(solidPng(63, 88, [40, 40, 90])),
    });
    await expect(page.getByTestId('shared-back')).toBeVisible();
    await closeToasts(page);
    await page.mouse.move(0, 0);
    await page.waitForFunction(() => !document.querySelector('[data-placeholder]'));
    await expect(page).toHaveScreenshot('card-print-1280.png', { fullPage: true });
  });
});

/** 窄畫面 */
for (const width of [390, 360, 320]) {
  test.describe(`${width} 寬`, () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width, height: 800 } });
    test(`沒有橫向捲動（${width}）`, async ({ page }) => {
      await open(page);
      await addCards(page, [
        { name: 'long-name-card-for-narrow-screen-check.png', buffer: card(1) },
      ]);
      await expect(page.getByTestId('cards-summary')).toBeVisible();
      await noHorizontalScroll(page);
      await tab(page, '小冊子');
      await page.getByLabel('選擇 PDF').setInputFiles({
        name: 'a-very-long-scenario-file-name.pdf',
        mimeType: 'application/pdf',
        buffer: await sourcePdf(8),
      });
      await expect(page.getByTestId('booklet-summary')).toBeVisible();
      await page.getByTestId('order').locator('summary').click();
      await noHorizontalScroll(page);
      if (width === 390) {
        await tab(page, '卡牌');
        await closeToasts(page);
        await page.mouse.move(0, 0);
        await page.waitForFunction(() => !document.querySelector('[data-placeholder]'));
        await expect(page).toHaveScreenshot('card-print-390.png', { fullPage: true });
      }
    });
  });
}

test('CPU 減速 8 倍：連續匯出之後下載按鈕都恢復；取消時通知「已取消匯出。」', {
  tag: '@serial',
}, async ({ page }) => {
  /* 驗證時偶發：最後一頁的進度比結果晚到，匯出區被改回「產生中」、按鈕一直停用（client.ts 的 settledProgress） */
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await tab(page, '小冊子');
  await page
    .getByLabel('選擇 PDF')
    .setInputFiles({ name: 'b.pdf', mimeType: 'application/pdf', buffer: await sourcePdf(40) });
  await expect(page.getByTestId('booklet-summary')).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
  const btn = page.getByRole('button', { name: '下載 PDF' });
  for (let i = 0; i < 5; i++) {
    await download(page, () => btn.click());
    await expect(btn).toBeEnabled({ timeout: 10_000 });
    await expect(page.getByRole('progressbar')).toHaveCount(0);
  }

  /*
   * 取消：40 頁一下就做完，點下去時取消鈕可能已經拿掉（驗證時遇到）。CPU 減速只作用在頁面的主執行緒、不管 Worker，
   * 減速時進度反而比較晚才顯示出來（顯示第 1 頁時 Worker 可能快做完了），所以這一步不減速，改用 8000 頁的原稿
   * （2000 張紙、4000 頁的 PDF；這台機器不減速時第一頁的進度約 2 秒、做完約 12 秒），等進度真的開始（第 1 頁以後）才點取消。
   */
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page
    .getByLabel('選擇 PDF')
    .setInputFiles({ name: 'big.pdf', mimeType: 'application/pdf', buffer: await sourcePdf(8000) });
  await expect(page.getByTestId('booklet-summary')).toHaveText(
    '原稿 8,000 頁 → 2,000 張紙、4,000 頁 PDF',
    { timeout: 60_000 },
  );
  let downloads = 0;
  page.on('download', () => downloads++);
  await btn.click();
  const bar = page.getByRole('progressbar');
  await expect(bar).toHaveAttribute('aria-valuetext', /^第 [1-9]/, { timeout: 60_000 });
  const done = Number(
    ((await bar.getAttribute('aria-valuetext')) ?? '')
      .match(/^第 ([\d,]+)/)?.[1]
      ?.replace(/,/g, ''),
  );
  expect(done).toBeLessThan(4000);
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByText('已取消匯出。').first()).toBeVisible();
  await expect(btn).toBeEnabled({ timeout: 10_000 });
  await expect(bar).toHaveCount(0);
  /* 取消走的是失敗的那一條（通知「已取消匯出。」），存檔在成功那一條：按鈕恢復時一定沒有下載 */
  expect(downloads).toBe(0);
});

test('200 張卡：加入與匯出的時間', { tag: '@serial' }, async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  /* 一次超過 50 MB 要寫成檔案再交給選檔欄 */
  const dir = info.outputPath('cards');
  mkdirSync(dir, { recursive: true });
  const paths = Array.from({ length: 200 }, (_, i) => {
    const p = join(dir, `c${String(i + 1).padStart(3, '0')}.png`);
    writeFileSync(p, card(i, 744, 1039));
    return p;
  });
  const t0 = Date.now();
  await page.getByLabel('選擇圖片').setInputFiles(paths);
  await expect(page.getByTestId('cards-summary')).toHaveText('200 種、合計 200 張', {
    timeout: 120_000,
  });
  const added = Date.now() - t0;
  await page
    .getByLabel('選擇背面')
    .setInputFiles({ name: 'back.png', mimeType: 'image/png', buffer: card(999, 744, 1039) });
  await expect(page.getByTestId('shared-back')).toBeVisible();
  const t1 = Date.now();
  const { bytes } = await download(page, () =>
    page.getByRole('button', { name: '下載 PDF' }).click(),
  );
  const exported = Date.now() - t1;
  const pdf = await PDFDocument.load(bytes);
  /* 200 ÷ 9 → 23 張紙 × 2 面 */
  expect(pdf.getPageCount()).toBe(46);
  console.log(
    `200 張（744 × 1039 px）：加入 ${added} ms、匯出 ${exported} ms、PDF ${(bytes.length / 1e6).toFixed(1)} MB`,
  );
  expect(exported).toBeLessThan(60_000);
});
