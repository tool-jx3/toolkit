/** 角色一問一答：換題組、貼上題目、回答、兩個人、分頁、分享連結 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'chara-qa';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const print = (page: Page) => canvasPrint(page, 'qa-canvas');
const below = (page: Page) => page.getByTestId('qa-below');
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await print(page);
  await act();
  await expect.poll(() => print(page)).not.toBe(before);
}

test('換題組、改題目、貼上、隨機抽、回答', async ({ page }) => {
  const errors = await openTool(page, ID);
  await changes(page, () => page.getByRole('button', { name: /反派/ }).click());
  await page.getByTestId('qa-question').fill('第一題換成這個');
  await expect(page.getByTestId('qa-items')).toContainText('1. 第一題換成這個');
  await page.getByRole('button', { name: '貼上題目' }).click();
  await page.getByTestId('qa-paste').fill('1. 喜歡的食物？\n2. 討厭的食物？\n3. 最近的夢？');
  await page.getByRole('button', { name: /換成這/ }).click();
  await expect(below(page)).toContainText('3 題');
  await tab(page, '回答');
  await changes(page, () => page.getByTestId('qa-answer-0-0').fill('月亮上的飯糰'));
  await tab(page, '題目');
  await page.getByTestId('qa-draw').click();
  await expect(below(page)).toContainText('10 題');
  expect(errors).toEqual([]);
});

test('兩個人、樣子、固定大小會分頁，全部存成 ZIP', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '角色');
  await changes(page, () => page.getByRole('switch', { name: '兩個人一起答' }).click());
  await page.getByTestId('qa-name-1').fill('另一位');
  await tab(page, '樣子');
  for (const look of ['聊天訊息', '問答卡', '古書'])
    await changes(page, () => page.getByRole('radio', { name: look }).click());
  await page.getByRole('radio', { name: '方形 1:1' }).click();
  await expect(below(page)).toContainText(/10 題，[2-9] 頁/);
  await tab(page, '匯出');
  const zip = await download(page, () => page.getByRole('button', { name: /ZIP/ }).click());
  const files = Object.keys(unzipSync(new Uint8Array(await bytesOf(zip))));
  expect(files.length).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});

test('空白的題目分好幾頁：每一頁都看得到，整包存的是空白的', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '樣子');
  await page.getByRole('radio', { name: '方形 1:1' }).click();
  await expect(below(page)).toContainText(/10 題，[2-9] 頁/);
  await changes(page, () => page.getByRole('radio', { name: '空白的題目 1', exact: true }).click());
  await changes(page, () => page.getByRole('radio', { name: '空白的題目 2', exact: true }).click());
  await tab(page, '匯出');
  const zip = await download(page, () =>
    page.getByRole('button', { name: /^空白的題目 \d+ 頁（ZIP）/ }).click(),
  );
  const files = Object.keys(unzipSync(new Uint8Array(await bytesOf(zip))));
  expect(files.length).toBeGreaterThan(1);
  for (const f of files) expect(f).toContain('空白');
  expect(errors).toEqual([]);
});

test('分享連結：先問再換掉，只有題目沒有回答；網址不留下題目', async ({ page, context }) => {
  await openTool(page, ID);
  await page.getByRole('button', { name: /給 KP 的重要 NPC/ }).click();
  await tab(page, '匯出');
  const own = page.url();
  await page.getByTestId('qa-share').click();
  const url = await page
    .getByTestId('qa-share-dialog')
    .getByRole('textbox', { name: '連結' })
    .inputValue();
  expect(url).toContain('#s=');
  expect(page.url()).toBe(own);

  const other = await context.newPage();
  await other.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await other.goto(url);
  await expect(other.getByText(/有人傳了 10 題給你/)).toBeVisible();
  await other.getByTestId('qa-take').click();
  await expect(other.getByTestId('qa-take')).toHaveCount(0);
  await expect(other.getByRole('textbox', { name: '標題', exact: true })).toHaveValue('反派');
  expect(other.url()).not.toContain('#');
  await other.getByRole('tab', { name: '回答', exact: true }).click();
  await expect(other.getByTestId('qa-answer-0-0')).toHaveValue('');
});

test('壞掉的連結不會換掉東西', async ({ page }) => {
  await openTool(page, ID);
  await page.goto(`${page.url()}#s=abc`);
  await page.reload();
  await expect(page.getByTestId('qa-take')).toHaveCount(0);
  await expect(below(page)).toContainText('10 題');
});

visualTests(ID);
