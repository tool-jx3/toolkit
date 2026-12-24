/** 萬用擲骰：找系統、擲骰、看不懂的指令、先蓋住、擲很多次、自己的指令與表、紀錄、存檔 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'any-dice';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const result = (page: Page) => page.getByTestId('any-dice-result');
async function roll(page: Page, command: string) {
  await page.getByTestId('any-dice-command').fill(command);
  await page.getByTestId('any-dice-roll').click();
}

test('擲骰：判定、加總、看不懂的指令、叫回之前的', async ({ page }) => {
  const errors = await openTool(page, ID);
  await roll(page, '3D6+2>=1');
  await expect(result(page)).toHaveAttribute('data-outcome', 'success');
  await roll(page, '3D6>=100');
  await expect(result(page)).toHaveAttribute('data-outcome', /failure|fumble/);
  await expect(page.getByTestId('any-dice-log')).toContainText('3D6+2>=1');
  await roll(page, '這不是指令');
  await expect(page.getByText(/看不懂「這不是指令」/)).toBeVisible();
  const input = page.getByTestId('any-dice-command');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('3D6>=100');
  expect(errors).toEqual([]);
});

test('換系統：用中文找得到，指令跟著換', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByTestId('any-dice-search').fill('雙重十字');
  await page.getByTestId('any-dice-systems').getByRole('button').first().click();
  await expect(page.getByTestId('any-dice-quick').getByRole('button').first()).toBeVisible();
  await expect(page.getByTestId('any-dice-quick')).toContainText('DX');
  await page.getByTestId('any-dice-quick').getByRole('button').first().click();
  await expect(result(page)).not.toBeEmpty();
  await tab(page, '說明');
  await expect(page.getByTestId('any-dice-help')).toContainText('DX', { timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('先蓋住、擲很多次', async ({ page }) => {
  await openTool(page, ID);
  await page.getByRole('switch', { name: '先蓋住' }).click();
  await roll(page, '1D100');
  await expect(result(page)).toHaveCount(0);
  await page.getByTestId('any-dice-reveal').click();
  await expect(result(page)).toBeVisible();
  await page.getByTestId('any-dice-command').fill('CC<=50');
  await page.getByTestId('any-dice-many').click();
  const trial = page.getByTestId('any-dice-trial');
  await expect(trial).toContainText('10,000 次', { timeout: 30_000 });
  await expect(trial).toContainText(/成功\s*(4[6-9]|5[0-4])%/);
});

test('自己的指令、自己的表、紀錄存成文字檔', async ({ page }) => {
  await openTool(page, ID);
  await page.getByTestId('any-dice-command').fill('2D6+3');
  await page.getByRole('button', { name: '存起來' }).click();
  await page
    .getByRole('region', { name: '自己的指令' })
    .getByRole('button', { name: '2D6+3' })
    .click();
  await expect(result(page)).toBeVisible();
  await tab(page, '自己的表');
  await page.getByTestId('any-dice-roll-table').click();
  await expect(page.getByTestId('any-dice-log')).toContainText('2D6+3');
  const file = await download(page, () => page.getByRole('button', { name: '存成文字檔' }).click());
  expect((await bytesOf(file)).toString('utf8')).toContain('自己的表');
  /* 重新整理後紀錄還在 */
  await expect(page.getByText(/已自動儲存|設定會自動儲存/).first()).toBeVisible();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByTestId('any-dice-log')).toContainText('2D6+3');
});

visualTests(ID, (page) =>
  /* 系統檔下載完，說明裡找出來的指令也列出來了 */
  expect(page.getByTestId('any-dice-quick')).toContainText('CC(+2)<=50', { timeout: 30_000 }),
);
