/** 動態圖表產生器：換種類、填表格、貼上試算表、公開與真正的數字、範例、匯出、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const cell = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, 'chart-canvas');
  await act();
  await expect.poll(async () => (await canvasPrint(page, 'chart-canvas')) !== before).toBe(true);
}
async function paste(page: Page, name: string, text: string) {
  await cell(page, name).evaluate((el, t) => {
    const data = new DataTransfer();
    data.setData('text/plain', t);
    el.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, text);
}

test('換每一種圖表、風格、填色，圖都跟著變', async ({ page }) => {
  const errors = await openTool(page, 'chart-maker');
  await radio(page, '公開的');
  for (const kind of [
    '直條',
    '橫條',
    '長條競賽',
    '折線',
    '面積',
    '圓餅',
    '雷達',
    '環狀',
    '方格',
    '區塊',
    '前後對照',
    '熱度',
  ])
    await changes(page, () => radio(page, kind));
  await radio(page, '直條');
  await tab(page, '樣子');
  await changes(page, () => radio(page, '羊皮紙'));
  await changes(page, () => radio(page, '斜線'));
  await changes(page, () => radio(page, '方形'));
  await changes(page, () => page.getByRole('switch', { name: '不要背景' }).click());
  await changes(page, () => page.getByRole('switch', { name: '警戒線' }).click());
  expect(errors).toEqual([]);
});

test('表格：打字、空白、貼上一整塊、加列加欄、對調、復原', async ({ page }) => {
  const errors = await openTool(page, 'chart-maker');
  await radio(page, '公開的');
  await tab(page, '資料');
  const first = cell(page, '一月，失蹤人數');
  await changes(page, () => first.fill('9'));
  await first.fill('-');
  await expect(first).toHaveAttribute('aria-invalid', 'true');
  await first.blur();
  await expect(first).toHaveValue('9');
  await paste(page, '十月，大潮天數', '11\t1,200\n12\t13');
  await expect(cell(page, '第 11 筆，數列 3')).toHaveValue('13');
  await expect(cell(page, '十月，數列 3')).toHaveValue('1200');
  await page.getByRole('button', { name: '復原', exact: true }).click();
  await expect(cell(page, '第 11 筆，數列 3')).toHaveCount(0);
  await page.getByRole('button', { name: '加一列' }).click();
  await page.getByRole('button', { name: '加一欄' }).click();
  await expect(cell(page, '第 11 筆，數列 3')).toHaveValue('');
  await page.getByRole('button', { name: '刪掉第 11 列' }).click();
  await page.getByRole('button', { name: '列和欄對調' }).click();
  await expect(cell(page, '失蹤人數，一月')).toHaveValue('9');
  expect(errors).toEqual([]);
});

test('從試算表貼上整張表', async ({ page }) => {
  await openTool(page, 'chart-maker');
  await tab(page, '資料');
  await page.getByRole('button', { name: '從試算表貼上' }).click();
  await page.getByTestId('chart-paste').fill('\t水\t食物\n週一\t40\t36\n週二\t31\t30');
  await expect(page.getByText('讀到 2 列、2 欄。')).toBeVisible();
  await page.getByTestId('chart-paste-apply').click();
  await expect(cell(page, '週二，食物')).toHaveValue('30');
  await expect(cell(page, '第 1 欄的名稱')).toHaveValue('水');
});

test('真正的數字：只改「真正的」那張圖', async ({ page }) => {
  await openTool(page, 'chart-maker');
  await tab(page, '資料');
  await page.getByRole('radio', { name: '真正的', exact: true }).first().click();
  await expect(cell(page, '十月，失蹤人數')).toHaveValue('47');
  await expect(cell(page, '十月，大潮天數')).toHaveAttribute('placeholder', '9');
  await page.getByRole('radio', { name: '公開的', exact: true }).last().click();
  const shown = await canvasPrint(page, 'chart-canvas');
  await cell(page, '九月，失蹤人數').fill('99');
  await page.waitForTimeout(400);
  expect(await canvasPrint(page, 'chart-canvas')).toBe(shown);
  await page.getByRole('radio', { name: '真正的', exact: true }).last().click();
  await expect.poll(() => canvasPrint(page, 'chart-canvas')).not.toBe(shown);
  await page.getByRole('switch', { name: '過幾秒換成真正的數字' }).click();
  await expect(page.getByRole('radio', { name: '完成圖', exact: true })).toBeVisible();
});

test('範例、標記、顏色、匯出 GIF', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'chart-maker');
  await radio(page, '公開的');
  await changes(page, async () => {
    await page.getByRole('button', { name: /剩下的物資/ }).click();
    await page.getByRole('alertdialog').getByRole('button').last().click();
  });
  await tab(page, '資料');
  await changes(page, async () => {
    await page.getByTestId('chart-mark').click();
    await page.getByRole('option', { name: '第 2 天' }).click();
  });
  await tab(page, '樣子');
  await page.getByRole('button', { name: '顏色', exact: true }).click();
  await changes(page, () => page.getByRole('switch', { name: '自己選顏色' }).click());
  await tab(page, '動畫');
  await page.getByRole('radio', { name: '動畫', exact: true }).click();
  await tab(page, '匯出');
  await radio(page, 'GIF');
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  expect(bytes.subarray(0, 6).toString()).toBe('GIF89a');
  expect(errors).toEqual([]);
});

test.describe('視覺', () => {
  visualTests('chart-maker', async (page) => {
    await page.getByRole('radio', { name: '真正的', exact: true }).click();
    await tab(page, '資料');
  });
});
