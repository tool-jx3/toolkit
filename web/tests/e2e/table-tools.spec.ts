/** 第五批（進度鐘、招團貼、骰子機率、賓果卡、紙立牌、日誌擲骰統計）：畫面上做得到的事與玩家的視窗、HTML、PDF、CSV */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import LC from '../../../docs/refactor/specs/log-converter.examples.json' with { type: 'json' };
import {
  bytesOf,
  canvasPrint,
  download,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
/** 瀏覽器裡畫一張去背的人形當立繪 */
const portrait = (page: Page) =>
  page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 400;
    const x = c.getContext('2d')!;
    x.fillStyle = '#cc3355';
    x.fillRect(60, 0, 80, 400);
    return [
      ...new Uint8Array(
        await (await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))).arrayBuffer(),
      ),
    ];
  });

test('進度鐘：點一下填一格，玩家視窗跟著變、看不到主持人專用的', async ({ page, context }) => {
  const errors = await openTool(page, 'progress-clock');
  const [player] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('open-player').click(),
  ]);
  const view = player.getByTestId('clock-player');
  await expect(view).toHaveAttribute('aria-label', /儀式完成 3 \/ 8/);
  await expect(view).not.toHaveAttribute('aria-label', /警察起疑/);
  await page.getByRole('button', { name: /^儀式完成：3 \/ 8/ }).click();
  await expect(page.getByTestId('clock-value-0')).toHaveText('4 / 8');
  await expect(view).toHaveAttribute('aria-label', /儀式完成 4 \/ 8/);
  await page.getByRole('button', { name: '儀式完成退一格' }).click();
  await expect(view).toHaveAttribute('aria-label', /儀式完成 3 \/ 8/);
  await tab(page, '匯出');
  const zip = await download(page, () =>
    page.getByRole('button', { name: /每一格（9 張/ }).click(),
  );
  expect(zip.suggestedFilename()).toMatch(/儀式完成\.zip$/);
  await page.close();
  await expect(player.getByRole('status')).toContainText('關掉了');
  expect(errors).toEqual([]);
});

test('招團貼：放主視覺、換風格與大小、Discord 與 X 的文字', async ({ page }) => {
  const errors = await openTool(page, 'recruit-post');
  await page.getByTestId('recruit-title').fill('霧港的最後一班船');
  await tab(page, '畫面');
  const before = await canvasPrint(page, 'recruit-canvas');
  const png = Buffer.from(await portrait(page));
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '主視覺.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('slider', { name: '圖片露出哪裡' })).toBeVisible();
  await expect.poll(() => canvasPrint(page, 'recruit-canvas')).not.toBe(before);
  await tab(page, '匯出');
  await expect(page.getByText('# 霧港的最後一班船')).toBeVisible();
  await expect(page.getByText(/\d+ \/ 280/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('骰子機率：算式的錯誤、滑過去看數字、CoC 的對抗', async ({ page }) => {
  const errors = await openTool(page, 'dice-odds');
  const expr = page.getByTestId('odds-expr-0');
  await expr.fill('4d6kh');
  await expect(page.getByText(/看不懂|沒有寫完/)).toBeVisible();
  await expr.fill('2d6');
  await expect(page.getByTestId('odds-stats').getByRole('row').nth(1)).toContainText('7.00');
  const box = (await page.getByTestId('odds-hover').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await expect(page.getByTestId('odds-hover')).toContainText('%');
  await tab(page, 'CoC 7 版');
  const opposed = page.getByTestId('coc-opposed');
  const before = await opposed.textContent();
  await page.getByRole('spinbutton', { name: '技能值', exact: true }).fill('80');
  await page.getByRole('spinbutton', { name: '技能值', exact: true }).blur();
  await expect(opposed).not.toHaveText(before!);
  expect(errors).toEqual([]);
});

test('賓果卡：PDF 頁數、玩家的 HTML 連線與存檔', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'bingo-card');
  await tab(page, '匯出');
  await radio(page, '兩張');
  const pdf = await PDFDocument.load(
    await bytesOf(await download(page, () => page.getByTestId('bingo-pdf').click())),
  );
  expect(pdf.getPageCount()).toBe(3);
  expect(Math.round((pdf.getPage(0).getWidth() / 72) * 25.4)).toBe(297);

  await openPlayerHtml(page, 'bingo-html');
  const cells = page.locator('.bg-cell');
  await expect(cells).toHaveCount(25);
  const text = await cells.allTextContents();
  /* 中間那一橫排：免費格已經蓋好 */
  for (const i of [10, 11, 13, 14]) await cells.nth(i).click();
  await expect(page.getByRole('status')).toContainText('BINGO！　1 條連線');
  await page.reload();
  expect(await cells.allTextContents()).toEqual(text);
  await expect(page.getByRole('status')).toContainText('1 條連線');
  await page.getByRole('button', { name: '換一張卡' }).click();
  expect(await cells.allTextContents()).toEqual(text);
  await page.getByRole('button', { name: /確定要換/ }).click();
  expect(await cells.allTextContents()).not.toEqual(text);
  expect(errors).toEqual([]);
});

test('賓果卡：題目不夠會說差幾題', async ({ page }) => {
  await openTool(page, 'bingo-card');
  await page.getByRole('button', { name: '拿這組來改' }).click();
  await page.getByTestId('bingo-own').fill('一\n二\n三');
  await expect(page.getByRole('alert').filter({ hasText: '要 24 題，現在有 3 題' })).toBeVisible();
});

test('紙立牌：放立繪、PDF 的紙張大小、放不下的提醒', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'paper-mini');
  await expect(page.getByTestId('mini-count')).toHaveText(/7 個/);
  const before = await canvasPrint(page, 'mini-canvas');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '立繪.png',
      mimeType: 'image/png',
      buffer: Buffer.from(await portrait(page)),
    });
  await expect.poll(() => canvasPrint(page, 'mini-canvas')).not.toBe(before);
  await tab(page, '匯出');
  const pdf = await PDFDocument.load(
    await bytesOf(await download(page, () => page.getByTestId('mini-pdf').click())),
  );
  const size = [pdf.getPage(0).getWidth(), pdf.getPage(0).getHeight()].map((v) =>
    Math.round((v / 72) * 25.4),
  );
  expect(size).toEqual([210, 297]);
  await tab(page, '棋子');
  await page.getByRole('spinbutton', { name: '高度（公釐）' }).fill('180');
  await page.getByRole('spinbutton', { name: '高度（公釐）' }).blur();
  await expect(page.getByRole('alert').filter({ hasText: '這張紙放不下：調查員' })).toBeVisible();
  expect(errors).toEqual([]);
});

const LOGS = (LC as unknown as { 樣本日誌: Record<string, string> }).樣本日誌;
test('日誌擲骰統計：讀日誌檔、關掉一個人、CSV；沒有擲骰會說', async ({ page }) => {
  const errors = await openTool(page, 'log-stats');
  const name = '霧港燈塔 [all].html';
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name, mimeType: 'text/html', buffer: Buffer.from(LOGS[name]!) });
  await expect(page.getByTestId('log-source')).toContainText(name);
  const rows = page.getByTestId('stats-table').locator('tbody tr');
  await expect(rows.first()).toBeVisible();
  await page.getByTestId('log-text').fill('今天的聊天沒有擲骰');
  await page.getByRole('button', { name: '讀這段文字' }).click();
  await expect(page.getByText('沒有找到擲骰', { exact: true })).toBeVisible();
  await page.getByTestId('log-sample').click();
  await expect(rows).toHaveCount(4);
  await tab(page, '人物');
  await page.getByRole('switch', { name: '算進去' }).first().click();
  await expect(rows).toHaveCount(3);
  await tab(page, '匯出');
  const csv = await download(page, () => page.getByTestId('log-csv').click());
  const text = await readFile(await csv.path(), 'utf8');
  expect(text.charCodeAt(0)).toBe(0xfeff);
  expect(text).toContain('人物,擲骰,檢定');
  expect(errors).toEqual([]);
});

for (const id of ['progress-clock', 'recruit-post', 'dice-odds', 'bingo-card', 'paper-mini'])
  test.describe(id, () => visualTests(id));
test.describe('log-stats', () =>
  visualTests('log-stats', async (page) => {
    await page.getByTestId('log-sample').click();
    await expect(page.getByTestId('stats-canvas')).toBeVisible();
    await expect(page.getByText(/^讀到/)).toHaveCount(0, { timeout: 15_000 });
  }));
