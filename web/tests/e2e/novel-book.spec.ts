/** 小說本排版：貼稿、讀檔、記號、版面、配件、圖片、檢查、搜尋與跳轉、PDF、PNG、專案檔 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const FONT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/core/fonts/files/cubic-11/Cubic_11.woff2',
);
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const bodies = (page: Page) => page.getByRole('textbox', { name: /的內文$/ });
const stats = (page: Page) => page.getByTestId('book-stats');
const example = async (page: Page) => {
  await button(page, '放進範例').click();
  await expect(stats(page)).toContainText('頁6');
  await expect(page.getByTestId('page-name')).toContainText('書名頁');
};
/** 單色的 PNG */
const png = (page: Page, w: number, h: number, color: string) =>
  page.evaluate(
    ([w, h, color]) => {
      const c = document.createElement('canvas');
      c.width = w as number;
      c.height = h as number;
      const x = c.getContext('2d') as CanvasRenderingContext2D;
      x.fillStyle = color as string;
      x.fillRect(0, 0, c.width, c.height);
      return c.toDataURL('image/png').split(',')[1];
    },
    [w, h, color] as const,
  );
/** Google 字型換成 repo 裡的像素字型，匯出 PDF 不用連網路 */
async function fonts(page: Page) {
  const font = await readFile(FONT);
  await page.route(/fonts\.gstatic\.com/, (r) =>
    r.fulfill({
      body: font,
      contentType: 'font/woff2',
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.route(/fonts\.googleapis\.com/, (r) => {
    const q = new URL(r.request().url()).searchParams.get('family') ?? 'Noto Serif TC';
    return r.fulfill({
      contentType: 'text/css',
      headers: { 'access-control-allow-origin': '*' },
      body: `@font-face{font-family:'${q.split(':')[0]}';font-weight:100 900;src:url(https://fonts.gstatic.com/x.woff2) format('woff2');}`,
    });
  });
}
/** 按匯出，等新的結果，再按下載 */
async function save(page: Page, format: 'PDF' | 'PNG') {
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  const old = (await link.count()) ? await link.getAttribute('href') : null;
  await button(page, `匯出 ${format}`).click();
  await expect(async () => {
    expect(await link.getAttribute('href', { timeout: 500 })).not.toBe(old);
  }).toPass({ timeout: 30_000 });
  return download(page, () => link.click());
}
const page1 = (page: Page, n: number) => page.locator(`[data-page="${n}"]`);
/** 頁面上有墨的格子（位置大約對就好） */
const ink = (page: Page, n: number) =>
  page1(page, n)
    .locator('canvas')
    .evaluate((c: HTMLCanvasElement) => {
      const d = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(
        0,
        0,
        c.width,
        c.height,
      );
      let sum = 0;
      for (let i = 0; i < d.data.length; i += 4) if (d.data[i] < 128) sum++;
      return sum;
    });

test('貼上內文就排好；加章、刪章、排序、收合、復原', async ({ page }) => {
  const errors = await openTool(page, 'novel-book');
  await expect(page.getByText('還沒有內容')).toBeVisible();
  await bodies(page).fill('雨下了一整天。\n\n「還沒停嗎？」');
  await expect(stats(page)).toContainText('字數14');
  await expect(page1(page, 1)).toBeVisible();
  await expect.poll(() => ink(page, 1)).toBeGreaterThan(50);

  await button(page, '加一章').click();
  await bodies(page).nth(1).fill('第二章的內容');
  await page.getByRole('textbox', { name: '第 2 章的章名' }).fill('晴天');
  await expect(stats(page)).toContainText('章2');
  await expect(stats(page)).toContainText('頁2');
  await expect(page.getByTestId('chapter').nth(1)).toContainText('從第 2 頁開始');

  await page.getByRole('list', { name: '章' }).getByRole('listitem').first().focus();
  await page.keyboard.press('Alt+ArrowDown');
  await expect(page.getByRole('textbox', { name: '第 1 章的章名' })).toHaveValue('晴天');

  await button(page, '全部收起').click();
  await expect(bodies(page)).toHaveCount(0);
  await button(page, '全部打開').click();
  await expect(bodies(page)).toHaveCount(2);

  await nextStep(page);
  await button(page, '刪除「晴天」').click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
  await expect(stats(page)).toContainText('章1');
  await button(page, /^復原/).click();
  await expect(stats(page)).toContainText('章2');
  expect(errors).toEqual([]);
});

test('讀檔：TXT 照章名切開、Markdown、原作的 JSON、讀不了的檔', async ({ page }) => {
  await openTool(page, 'novel-book');
  const pick = async (files: { name: string; text: string }[]) => {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      button(page, '讀稿子的檔案').click(),
    ]);
    await chooser.setFiles(
      files.map((f) => ({ name: f.name, mimeType: 'text/plain', buffer: Buffer.from(f.text) })),
    );
  };
  await pick([{ name: 'a.txt', text: '第一章　雨\n下雨了。\n第二章　晴\n放晴了。' }]);
  await expect(page.getByText('加了 2 章', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '第 2 章的章名' })).toHaveValue('第二章　晴');
  await pick([{ name: 'b.md', text: '# 書\n## 三\n內文' }]);
  await expect(stats(page)).toContainText('章3');
  await expect(page.getByRole('textbox', { name: '書名' })).toHaveValue('書');
  await pick([
    {
      name: 'c.json',
      text: JSON.stringify({
        version: 1,
        bookTitle: '原作的本',
        mode: 'horizontal',
        paper: 'a6',
        chapters: [{ title: '一', body: '本文' }],
      }),
    },
  ]);
  await expect(page.getByRole('textbox', { name: '書名' })).toHaveValue('原作的本');
  await expect(stats(page)).toContainText('章1');
  await tab(page, '版面');
  await expect(page.getByRole('radio', { name: '橫書' })).toBeChecked();
  await tab(page, '原稿');
  await pick([{ name: 'd.json', text: '{}' }]);
  await expect(page.getByText('讀不了「d.json」')).toBeVisible();
});

test('記號按鈕：注音、著重號、大小、偏移、效果、換頁', async ({ page }) => {
  await openTool(page, 'novel-book');
  const body = bodies(page);
  const select = async (from: number, to: number) =>
    body.evaluate(
      (t: HTMLTextAreaElement, [a, b]) => {
        t.focus();
        t.setSelectionRange(a, b);
      },
      [from, to] as const,
    );
  const menu = async (name: string, item: string | RegExp) => {
    await button(page, name).click();
    await page.getByRole('menuitem', { name: item }).click();
  };
  await body.fill('彼女走了');
  await select(0, 2);
  await menu('注音', /注音、讀音/);
  await expect(body).toHaveValue('｜彼女《讀音》走了');
  await page.keyboard.type('かのじょ');
  await expect(body).toHaveValue('｜彼女《かのじょ》走了');
  await body.fill('彼女走了');
  await select(2, 3);
  await menu('注音', /著重號/);
  await expect(body).toHaveValue('彼女《《走》》了');
  await body.fill('走了');
  await select(0, 1);
  await menu('大小', '1.6 倍');
  await expect(body).toHaveValue('[大小=1.6]走[/大小]了');
  await body.fill('走了');
  await select(0, 1);
  await menu('偏移', /往左/);
  await expect(body).toHaveValue('[偏移=左,0.3]走[/偏移]了');
  for (const name of ['粗體', '塗黑', '反白', '鏡像']) {
    await body.fill('走了');
    await select(0, 1);
    await menu('效果', new RegExp(`^${name}`));
    await expect(body).toHaveValue(`[${name}]走[/${name}]了`);
  }
  await body.fill('走了');
  await select(1, 1);
  await button(page, '換頁').click();
  await expect(body).toHaveValue('走\n[換頁]\n了');
  await expect(stats(page)).toContainText('頁2');
});

test('版面：版型、紙張、邊界、方向、兩欄', async ({ page }) => {
  const errors = await openTool(page, 'novel-book');
  await example(page);
  await tab(page, '版面');
  const geometry = page.getByTestId('geometry');
  const before = await geometry.textContent();
  await button(page, /^A5 上下兩欄/).click();
  await expect(geometry).not.toHaveText(before ?? '');
  await expect(page.getByRole('radio', { name: '上下兩欄' })).toBeChecked();
  await button(page, /^橫書/).click();
  await expect(page.getByRole('radio', { name: '橫書' })).toBeChecked();
  await expect(page.getByText('自動：橫書裝左邊')).toBeVisible();
  await expect(page.getByTestId('page-count')).toHaveText('/ 6');
  /* 改一邊的邊界就變成自訂 */
  const outer = page.getByLabel('外側', { exact: true });
  await outer.fill('70');
  await outer.press('Enter');
  await expect(page.getByRole('radio', { name: '自訂' })).toBeChecked();
  await page.getByLabel('內側（裝訂邊）').fill('70');
  await page.getByLabel('內側（裝訂邊）').press('Enter');
  await expect(geometry).toContainText('版心太小');
  await expect(page.getByRole('alert').filter({ hasText: '版心太小' })).toBeVisible();
  await page.getByRole('radio', { name: '標準' }).click();
  await expect(geometry).toContainText('一行');
  await page.getByRole('combobox', { name: '大小' }).click();
  await page.getByRole('option', { name: '自訂' }).click();
  await page.getByLabel('寬', { exact: true }).fill('100');
  await page.getByLabel('寬', { exact: true }).press('Enter');
  await tab(page, '檢查');
  await expect(page.getByText('100 × 210')).toBeVisible();
  expect(errors).toEqual([]);
});

test('配件：書名頁、目錄、頁碼、書眉、完、版權頁與 QR code', async ({ page }) => {
  await openTool(page, 'novel-book');
  await page.getByRole('textbox', { name: '書名' }).fill('書');
  await bodies(page).fill('字');
  await tab(page, '配件');
  const count = page.getByTestId('page-count');
  await expect(count).toHaveText('/ 1');
  await page.getByRole('switch', { name: '加書名頁' }).click();
  await expect(count).toHaveText('/ 2');
  await page.getByRole('switch', { name: '加目錄' }).click();
  await expect(count).toHaveText('/ 3');
  await page.getByRole('switch', { name: '加版權頁' }).click();
  await expect(count).toHaveText('/ 4');
  await page.keyboard.press('Escape');
  await page.getByRole('radio', { name: '單頁' }).click();

  await page.getByLabel('第幾張').last().fill('4');
  await page.getByLabel('第幾張').last().press('Enter');
  await expect(page.getByTestId('page-name')).toContainText('版權頁');
  const plain = await ink(page, 4);
  await button(page, '加 QR code').click();
  await page.getByLabel('QR code 1 的網址').fill('https://example.com');
  await expect.poll(() => ink(page, 4)).toBeGreaterThan(plain + 500);
  await page.getByLabel('QR code 1 的網址').fill('字'.repeat(1000));
  await expect(page.getByText('太長了，做不出 QR code。')).toBeVisible();

  await page.getByLabel('第幾張').last().fill('3');
  await page.getByLabel('第幾張').last().press('Enter');
  const text = await ink(page, 3);
  await page.getByRole('switch', { name: '在最後加一行' }).click();
  await expect.poll(() => ink(page, 3)).toBeGreaterThan(text);
  const ending = await ink(page, 3);
  await page.getByRole('switch', { name: '在頁面上方印書名或章名' }).click();
  await page.getByRole('radio', { name: '都印' }).last().click();
  await expect.poll(() => ink(page, 3)).toBeGreaterThan(ending);
  const head = await ink(page, 3);
  await page.getByRole('switch', { name: '印頁碼' }).click();
  await expect.poll(() => ink(page, 3)).toBeLessThan(head);
});

test('圖片：封面、插圖、滿版；檢查提醒解析度與出血', async ({ page }) => {
  const errors = await openTool(page, 'novel-book');
  await bodies(page).fill('前面\n[插圖:2]\n後面');
  const files = [
    {
      name: '封面.png',
      mimeType: 'image/png',
      buffer: Buffer.from(await png(page, 300, 420, '#a03030'), 'base64'),
    },
    {
      name: '插圖.png',
      mimeType: 'image/png',
      buffer: Buffer.from(await png(page, 1800, 1200, '#203060'), 'base64'),
    },
  ];
  await tab(page, '圖片');
  await page.getByLabel('選擇檔案').setInputFiles(files);
  await expect(page.getByTestId('image-card')).toHaveCount(2);
  await page.getByRole('combobox', { name: '放在' }).first().click();
  await page.getByRole('option', { name: '封面' }).click();
  await expect(page.getByTestId('page-count')).toHaveText('/ 4');
  await expect(page.getByRole('radio', { name: '滿版' }).first()).toBeChecked();
  await button(page, '看這一頁').nth(1).click();
  await expect(page.getByTestId('page-name')).toContainText('第 3 張，圖片');
  await tab(page, '檢查');
  await expect(page.getByText(/圖 1（封面\.png）印出來是 \d+ dpi，會糊/)).toBeVisible();
  await expect(page.getByText(/有滿版的圖，但沒有出血/)).toBeVisible();
  await tab(page, '匯出');
  await page.getByRole('radio', { name: '3 mm' }).click();
  await page.getByRole('switch', { name: '包含封面和封底' }).click();
  await expect(page.getByTestId('page-count')).toHaveText('/ 3');
  expect(errors).toEqual([]);
});

test('檢查：列出問題、跳到那一頁、標在書頁上、改這裡', async ({ page }) => {
  await openTool(page, 'novel-book');
  await bodies(page).fill('第一段\n[粗體]沒有關\n。句號開頭\n[插圖:8]');
  await tab(page, '檢查');
  await expect(page.getByTestId('mark-list').getByRole('button')).toHaveCount(3);
  await page.getByRole('switch', { name: '在預覽上標出來' }).click();
  await expect(page.getByTestId('mark')).toHaveCount(1);
  await page
    .getByTestId('mark-list')
    .getByRole('button', { name: /行首是標點/ })
    .click();
  await button(page, '改這裡').click();
  await expect(bodies(page)).toBeFocused();
  expect(
    await bodies(page).evaluate((t: HTMLTextAreaElement) =>
      t.value.slice(t.selectionStart, t.selectionEnd),
    ),
  ).toBe('。句號開頭');
});

test('搜尋、書頁雙擊回原稿、原稿跳到書頁', async ({ page }) => {
  await openTool(page, 'novel-book');
  await example(page);
  await page.getByRole('searchbox').fill('筆記本變重了');
  await expect(page.getByTestId('search-count')).toHaveText('1 處');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByTestId('page-name')).toContainText('第 5 張');
  await expect(page.getByTestId('spot')).toBeVisible();
  const area = page.getByRole('textbox', { name: '「第三章　雨停」的內文' });
  await expect(area).toBeFocused();
  const picked = () =>
    area.evaluate((t: HTMLTextAreaElement) => t.value.slice(t.selectionStart, t.selectionEnd));
  expect(await picked()).toBe('筆記本變重了');

  /* 框起來的那一行的第一個字 */
  const spot = await page.getByTestId('spot').boundingBox();
  if (!spot) throw new Error('沒有框');
  await page.mouse.dblclick(spot.x + spot.width / 2, spot.y + 8);
  await expect.poll(picked).toBe('筆');
  await area.evaluate((t: HTMLTextAreaElement) => t.setSelectionRange(0, 0));
  await page.getByTestId('chapter').nth(2).getByRole('button', { name: '看游標在哪一頁' }).click();
  await expect(page.getByTestId('spot')).toBeVisible();
});

test('怎麼看：跨頁、單頁、捲動、一覽、縮放、鍵盤與滾輪翻頁', async ({ page }) => {
  await openTool(page, 'novel-book');
  await example(page);
  const name = page.getByTestId('page-name');
  /* 右翻的書：往左是下一頁 */
  await page.locator('h1').click();
  await page.keyboard.press('ArrowLeft');
  await expect(name).toContainText('第 2 張，目錄');
  await expect(page.getByTestId('page')).toHaveCount(2);
  await page.keyboard.press('ArrowRight');
  await expect(name).toContainText('第 1 張');
  await page.getByRole('radio', { name: '單頁' }).click();
  await expect(page.getByTestId('page')).toHaveCount(1);
  await page.getByTestId('book-view').hover();
  await page.mouse.wheel(0, 120);
  await expect(name).toContainText('第 2 張');
  await button(page, '下一頁').click();
  await expect(name).toContainText('第 3 張，內文，第 1 頁');

  const width = async () => (await page.getByTestId('page').first().boundingBox())?.width ?? 0;
  await page.getByRole('combobox', { name: '縮放' }).click();
  await page.getByRole('option', { name: '100%' }).click();
  await expect.poll(width).toBeCloseTo((148 / 25.4) * 96, 0);

  await page.getByRole('radio', { name: '捲動' }).click();
  await page.getByTestId('book-view').evaluate((e) => e.scrollTo({ top: e.scrollHeight }));
  await expect(name).toContainText('第 6 張，版權頁');
  await page.getByRole('radio', { name: '一覽' }).click();
  await expect(page.getByTestId('page')).toHaveCount(6);
  await button(page, /^第 4 張/).click();
  await expect(page.getByRole('radio', { name: '跨頁' })).toBeChecked();
  await expect(name).toContainText('第 4 張');
});

test('PDF：頁數、紙張、出血、選幾頁', async ({ page }) => {
  const errors = await openTool(page, 'novel-book');
  await fonts(page);
  await page.reload();
  await example(page);
  await tab(page, '匯出');
  await page.getByRole('radio', { name: '3 mm' }).click();
  const pdf = await PDFDocument.load(await bytesOf(await save(page, 'PDF')), {
    updateMetadata: false,
  });
  expect(pdf.getPageCount()).toBe(6);
  expect(pdf.getTitle()).toBe('雨停之前');
  const mm = (n: number) => (n / 25.4) * 72;
  const p = pdf.getPage(2);
  expect(p.getWidth()).toBeCloseTo(mm(154), 1);
  expect(p.getTrimBox().width).toBeCloseTo(mm(148), 1);
  expect(p.getTrimBox().x).toBeCloseTo(mm(3), 1);
  await expect(page.getByTestId('export-result')).toContainText('6 頁');
  await expect(page.getByTestId('export-result')).not.toContainText('沒印出來的字');

  await page.getByRole('radio', { name: '選幾頁' }).click();
  await page.getByRole('textbox', { name: '頁', exact: true }).fill('9');
  await expect(page.getByText('寫成「3-10」或「1,4,8-12」。')).toBeVisible();
  await page.getByRole('textbox', { name: '頁', exact: true }).fill('2-3');
  expect((await PDFDocument.load(await bytesOf(await save(page, 'PDF')))).getPageCount()).toBe(2);
  expect(errors).toEqual([]);
});

test('PNG：這一頁一張、全部是 ZIP，解析度寫在檔案裡', async ({ page }) => {
  await openTool(page, 'novel-book');
  await example(page);
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'PNG' }).click();
  await page.getByRole('radio', { name: '150 dpi' }).click();
  await page.getByRole('radio', { name: '這一頁' }).click();
  const one = await save(page, 'PNG');
  expect(one.suggestedFilename()).toBe('雨停之前-001.png');
  const bytes = await bytesOf(one);
  expect(bytes.readUInt32BE(16)).toBe(Math.round((148 / 25.4) * 150));
  const at = bytes.indexOf('pHYs');
  expect(bytes.readUInt32BE(at + 4)).toBe(Math.round(150 / 0.0254));
  await page.getByRole('radio', { name: '全部' }).click();
  const zip = await save(page, 'PNG');
  expect(zip.suggestedFilename()).toBe('雨停之前-PNG.zip');
  expect(Object.keys(unzipSync(await bytesOf(zip)))).toHaveLength(6);
});

test('自動儲存、專案檔帶著圖片、重設', async ({ page }) => {
  await openTool(page, 'novel-book');
  await bodies(page).fill('存起來\n[插圖:1]');
  await tab(page, '圖片');
  const buffer = Buffer.from(await png(page, 200, 300, '#308050'), 'base64');
  await page.getByLabel('選擇檔案').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer });
  await expect(page.getByTestId('image-card')).toHaveCount(1);
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByTestId('page-count')).toHaveText('/ 2');
  await button(page, '專案').click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: /存成專案檔/ }).click(),
  );
  const saved = await file.path();
  await button(page, '專案').click();
  await page.getByRole('menuitem', { name: /重設|清空|重新開始/ }).click();
  await page.getByRole('alertdialog').getByRole('button').last().click();
  await expect(page.getByText('還沒有內容')).toBeVisible();
  await button(page, '專案').click();
  const [open] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: /開啟專案檔/ }).click(),
  ]);
  await open.setFiles({
    name: 'p.zip',
    mimeType: 'application/zip',
    buffer: await readFile(saved),
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(bodies(page)).toHaveValue('存起來\n[插圖:1]');
  await tab(page, '圖片');
  await expect(page.getByTestId('image-card')).toHaveCount(1);
});

test.describe('novel-book', () =>
  visualTests('novel-book', async (page) => {
    await example(page);
    await page.getByLabel('第幾張').last().fill('3');
    await page.getByLabel('第幾張').last().press('Enter');
    await expect(page.getByTestId('page-name')).toContainText('第 3 張');
  }));
