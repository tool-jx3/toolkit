/**
 * PDF 分欄閱讀器（建置產物 tools/pdf-reader/）的端對端測試：開檔、三種顯示、點段落、拖曳選取、分欄與去頁首、
 * 開不了的檔案、設定記住、很多頁的檔案、手機寬度。PDF 由程式產生（tests/helpers/pdfFixtures.ts）。
 */
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';
import { blankPdf, columnPages, placedTextPdf } from '../helpers/pdfFixtures';
import { encryptPdf } from '../helpers/pdfQpdf';

const URL = `/${outputDir(getTool('pdf-reader') ?? { id: 'pdf-reader', status: 'next' })}/`;

/* 找不到元素時早點失敗，不要等到整個測試的上限 */
test.use({ actionTimeout: 10_000, permissions: ['clipboard-read', 'clipboard-write'] });

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: 'PDF 分欄閱讀器' })).toBeVisible();
  return errors;
}

const load = (page: Page, name: string, bytes: Uint8Array) =>
  page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name, mimeType: 'application/pdf', buffer: Buffer.from(bytes) });

async function openBook(page: Page, chapters = 2) {
  await load(page, '洋館.pdf', await placedTextPdf(columnPages(chapters)));
  await expect(page.getByTestId('file-name')).toHaveText('洋館.pdf');
}

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const sheet = (page: Page, n: number) => page.locator(`[data-page="${n}"] [data-sheet]`);
/** 頁面上含有這段文字的段落區塊（一段跨欄時有好幾塊） */
const para = (page: Page, n: number, text: string) =>
  sheet(page, n).locator('[data-para]').filter({ hasText: text });
const view = (page: Page, name: '頁面' | '對照' | '文字') =>
  page.getByRole('radio', { name, exact: true });
const goTo = async (page: Page, n: number) => {
  const box = page.getByLabel('跳到第幾頁');
  await box.fill(String(n));
  await box.press('Enter');
  await expect(sheet(page, n).locator('canvas[data-drawn]')).toBeVisible();
};

const LEFT_TO_RIGHT = '左最後一段沒有在這裡結束哦這一行接在左欄的後面喔。';

async function noHorizontalScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra, '不應出現橫向捲動').toBeLessThanOrEqual(0);
}

test('開檔：頁面、欄的分界與閱讀順序、點段落複製整段（跨欄的一起）', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('contentinfo').getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/shiki365/pdf-column-reader',
  );
  await openBook(page);
  await expect(page.getByTestId('file-info')).toHaveText('3 頁，其中 2 頁讀成兩欄');
  await goTo(page, 2);
  await expect(sheet(page, 2).getByTestId('gutter')).toHaveCount(2);
  await expect(sheet(page, 2).getByTestId('order')).toHaveText(['1', '2', '3']);
  /* 頁首與頁碼自動去掉、在頁面上標出來 */
  await expect(sheet(page, 2).getByTestId('head')).toHaveCount(2);

  await para(page, 2, '左最後一段').click({ position: { x: 3, y: 3 } });
  await expect(page.getByText('已複製段落（25 字）', { exact: true })).toBeVisible();
  expect(await clipboard(page)).toBe(LEFT_TO_RIGHT);
  await expect(sheet(page, 2).locator('[data-copied]')).toHaveCount(2);
  await expect(sheet(page, 2).locator('[data-copied]')).toHaveCount(0, { timeout: 5000 });
  expect(errors).toEqual([]);
});

test('拖曳選取：只複製選到的字；跨欄照閱讀順序；拖曳與取消選取不會複製段落', async ({ page }) => {
  const errors = await open(page);
  await openBook(page);
  await goTo(page, 2);
  await page.evaluate(() => navigator.clipboard.writeText('原本的'));

  /* 從「左第二段」的第 2 個字拖到第 5 個字後面 */
  const first = sheet(page, 2).locator('[data-span]', { hasText: '左第二段一樣' });
  const box = (await first.boundingBox())!;
  const em = box.width / 13;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + em * 1.05, y);
  await page.mouse.down();
  await page.mouse.move(box.x + em * 3, y, { steps: 3 });
  await page.mouse.move(box.x + em * 5.05, y, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  expect(await clipboard(page)).toBe('原本的');
  await page.keyboard.press('Control+c');
  await expect(page.getByText('已複製選取的文字（4 字）', { exact: true })).toBeVisible();
  expect(await clipboard(page)).toBe('第二段一');

  /* 點一下只取消選取 */
  await page.mouse.click(box.x + em * 8, y);
  await page.waitForTimeout(100);
  expect(await clipboard(page)).toBe('第二段一');

  /* 左欄拖到右欄：中間的段落照順序 */
  const last = (await sheet(page, 2)
    .locator('[data-span]', { hasText: '這一行接在' })
    .boundingBox())!;
  const from = (await sheet(page, 2)
    .locator('[data-span]', { hasText: '左最後一段' })
    .boundingBox())!;
  await page.mouse.move(from.x + em * 5.05, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(last.x + em * 3.05, last.y + last.height / 2, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press('Control+c');
  await expect.poll(() => clipboard(page)).toBe('沒有在這裡結束哦這一行');

  /* Shift＋點：延長選取 */
  await page.keyboard.down('Shift');
  await page.mouse.click(last.x + em * 5.05, last.y + last.height / 2);
  await page.keyboard.up('Shift');
  await page.keyboard.press('Control+c');
  await expect.poll(() => clipboard(page)).toBe('沒有在這裡結束哦這一行接在');
  expect(errors).toEqual([]);
});

test('透明的文字疊在印出來的字上（位置與寬度）', async ({ page }) => {
  await open(page);
  await openBook(page);
  await goTo(page, 2);
  const paper = (await sheet(page, 2).boundingBox())!;
  const span = (await sheet(page, 2)
    .locator('[data-span]', { hasText: '這一行接在' })
    .boundingBox())!;
  const pt = paper.width / 420;
  expect((span.x - paper.x) / pt).toBeCloseTo(225, 0);
  expect(span.width / pt).toBeCloseTo(120, 0);
  expect((span.y - paper.y) / pt).toBeGreaterThan(98);
  expect((span.y + span.height - paper.y) / pt).toBeLessThan(114);
  /* 縮窄頁面之後還是對得上 */
  await page.getByRole('slider', { name: '頁面寬度' }).focus();
  await page.keyboard.press('Home');
  await expect
    .poll(async () => (await sheet(page, 2).boundingBox())!.width / paper.width)
    .toBeCloseTo(0.4, 1);
  const small = (await sheet(page, 2).boundingBox())!;
  const moved = (await sheet(page, 2)
    .locator('[data-span]', { hasText: '這一行接在' })
    .boundingBox())!;
  expect(moved.width / small.width).toBeCloseTo(120 / 420, 2);
});

test('對照：文字在旁邊、滑過時兩邊一起標、兩邊都能點；換顯示方式留在同一頁', async ({ page }) => {
  const errors = await open(page);
  await openBook(page, 6);
  await goTo(page, 5);
  await view(page, '對照').click();
  await expect(page.getByLabel('跳到第幾頁')).toHaveValue('5');
  const side = page.locator('[data-page="5"] [data-side="text"]');
  const text = side.getByText('左第一段');
  await expect(text).toBeVisible();
  const [a, b] = [(await sheet(page, 5).boundingBox())!, (await side.boundingBox())!];
  expect(b.x).toBeGreaterThan(a.x + a.width);

  await text.hover();
  await expect(sheet(page, 5).locator('[data-lit]')).toHaveCount(1);
  await text.click();
  await expect.poll(() => clipboard(page)).toBe('左第一段寫滿整行的文字喔喔接著第二行才結束。');

  await view(page, '文字').click();
  await expect(page.getByTestId('text')).toContainText('第6章');
  await view(page, '頁面').click();
  await expect(page.getByLabel('跳到第幾頁')).toHaveValue('5');
  expect(errors).toEqual([]);
});

test('文字：複製全部、不接換行、頁碼標記、不去頁首', async ({ page }) => {
  await open(page);
  await openBook(page);
  await view(page, '文字').click();
  const text = page.getByTestId('text');
  await expect(text).toContainText(LEFT_TO_RIGHT);
  await page.getByRole('button', { name: '複製全部文字' }).click();
  await expect.poll(() => clipboard(page)).toBe(await text.textContent());
  await page.getByRole('switch', { name: '接起段落裡的換行' }).click();
  await expect(text).toContainText('文字喔喔\n接著第二行才結束。');
  await page.getByRole('switch', { name: '加上頁碼標記 [p.3]' }).click();
  await expect(text).toContainText('[p.3]');
  const heads = async () => ((await text.textContent()) ?? '').split('洋館的鋼琴聲').length - 1;
  await expect.poll(heads).toBe(1);
  await page.getByRole('switch', { name: '自動去掉頁首與頁碼' }).click();
  await expect.poll(heads).toBe(3);
});

test('分欄：全部一欄、單獨改一頁、兩欄的分界；設定記住、PDF 不留', async ({ page }) => {
  await open(page);
  await openBook(page);
  const info = page.getByTestId('file-info');
  await page.getByRole('radio', { name: '一欄', exact: true }).click();
  await expect(info).toHaveText('3 頁，其中 0 頁讀成兩欄');
  await goTo(page, 2);
  await page.getByRole('combobox', { name: '第 2 頁的分欄' }).click();
  await page.getByRole('option', { name: '這一頁兩欄' }).click();
  await expect(info).toHaveText('3 頁，其中 1 頁讀成兩欄');
  await page.getByRole('radio', { name: '兩欄', exact: true }).click();
  await expect(page.getByRole('slider', { name: '兩欄的分界' })).toBeVisible();
  await expect(info).toHaveText('3 頁，其中 3 頁讀成兩欄');
  await page.getByRole('slider', { name: '上方不讀' }).focus();
  await page.keyboard.press('End');
  await expect(sheet(page, 2).getByText('每個人都聽得到')).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('radio', { name: '兩欄', exact: true })).toBeChecked();
  await expect(page.getByText('還沒有開啟 PDF。')).toBeVisible();
});

test('開不了的檔案：不是 PDF、有密碼、不允許複製；原本開著的留著；掃描檔只能看', async ({
  page,
}) => {
  const errors = await open(page);
  const alert = page.getByRole('alert').filter({ hasText: /PDF|檔案/ });
  await load(page, 'a.pdf', new TextEncoder().encode('hello'));
  await expect(alert).toContainText('這不是 PDF 檔案。');
  await load(page, 'empty.pdf', new Uint8Array());
  await expect(alert).toContainText('這是空的檔案。');
  await load(page, 'broken.pdf', new TextEncoder().encode('%PDF-1.7\nbroken'));
  await expect(alert).toContainText('這個 PDF 讀不出來');
  const bytes = await placedTextPdf(columnPages());
  await load(page, 'b.pdf', await encryptPdf(bytes, 'secret'));
  await expect(alert).toContainText('這個 PDF 有開啟密碼');
  await load(page, 'c.pdf', await encryptPdf(bytes, '', 'owner-pw', '--extract=n'));
  await expect(alert).toContainText('作者設定了不允許複製這個 PDF 的內容');
  /* 只禁止列印的可以 */
  await load(page, 'd.pdf', await encryptPdf(bytes, ''));
  await expect(page.getByTestId('file-name')).toHaveText('d.pdf');
  await expect(alert).toHaveCount(0);

  const again = async (name: string, data: Uint8Array) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '開啟別的 PDF' }).click();
    await (await chooser).setFiles({
      name,
      mimeType: 'application/pdf',
      buffer: Buffer.from(data),
    });
  };
  await again('e.pdf', new TextEncoder().encode('hello'));
  await expect(alert).toContainText('這不是 PDF 檔案。');
  await expect(page.getByTestId('file-name')).toHaveText('d.pdf');
  await again('scan.pdf', await blankPdf(2));
  await expect(page.getByTestId('file-name')).toHaveText('scan.pdf');
  await expect(page.getByText('這個 PDF 沒有文字資料')).toBeVisible();
  await expect(page.getByRole('button', { name: '複製全部文字' })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('400 頁：跳到後面也畫得出來，離開畫面的圖會放掉', async ({ page }) => {
  await open(page);
  await openBook(page, 400);
  for (const n of [2, 200, 401]) await goTo(page, n);
  await expect(page.locator('[data-sheet] canvas')).not.toHaveCount(0);
  expect(await page.locator('[data-sheet] canvas').count()).toBeLessThan(8);
});

test('手機寬度：沒有橫向捲動，點段落可以複製，對照時文字在頁面下面', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = await open(page);
  await noHorizontalScroll(page);
  await openBook(page);
  await goTo(page, 2);
  await noHorizontalScroll(page);
  await para(page, 2, '左第一段').tap();
  await expect.poll(() => clipboard(page)).toBe('左第一段寫滿整行的文字喔喔接著第二行才結束。');
  await view(page, '對照').tap();
  const side = (await page.locator('[data-page="2"] [data-side="text"]').boundingBox())!;
  const paper = (await sheet(page, 2).boundingBox())!;
  expect(side.y).toBeGreaterThan(paper.y + paper.height);
  await noHorizontalScroll(page);
  expect(errors).toEqual([]);
  await context.close();
});

for (const [width, height] of [
  [1280, 900],
  [390, 844],
]) {
  test(`視覺：${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await expect(page).toHaveScreenshot(`pdf-reader-${width}.png`, { fullPage: true });
  });
}
