/** 復古終端機：玩家的 HTML 登入、翻資料夾、密碼、信件、自訂指令；點的也能玩；畫面圖片；視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'terminal-prop';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();

test('玩家的 HTML：登入、進資料夾、猜密碼、讀信、自訂指令', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '系統');
  await page.getByTestId('term-login').fill('北谷');
  await tab(page, '匯出');
  await page.getByTestId('term-html').click();
  const save = page.getByTestId('term-html-dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 20_000 });
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  expect(html).not.toContain('值班表');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  const root = page.locator('.tm');
  const log = root.getByRole('log');
  const input = root.locator('.tm-input');
  const type = async (s: string) => {
    await expect(root).not.toHaveAttribute('data-busy', '');
    await input.fill(s);
    await input.press('Enter');
  };
  await expect(log).toContainText('需要登入');
  await type('南谷');
  await expect(log).toContainText('密碼錯誤（第 1 次）');
  await type(' 北谷 ');
  await expect(log).toContainText('密碼正確');
  await expect(log).toContainText('輸入「說明」');
  await type('說明');
  await expect(log).toContainText('關閉觀測窗');
  await type('ls');
  await expect(log).toContainText('[觀測日誌]');
  await type('cd 沒有的');
  await expect(log).toContainText('找不到資料夾');
  await type('進入　觀測日誌');
  await expect(root.locator('.tm-prompt')).toContainText('/觀測日誌>');
  /* Tab 補完檔名 */
  await input.fill('打開 1103');
  await input.press('Tab');
  await expect(input).toHaveValue('打開 1103.txt');
  await input.press('Enter');
  await expect(log).toContainText('「1103.txt」需要密碼');
  await type('三樓');
  await expect(log).toContainText('密碼錯誤（第 1 次）');
  await type('五樓');
  await expect(log).toContainText('提示：觀測窗在幾樓？');
  await type('四樓');
  await expect(log).toContainText('我要把窗戶關');
  /* 解開過的不用再輸入 */
  await type('cat 1103');
  await expect(log.getByText('02:14　我要把窗戶關')).toHaveCount(2);
  await type('信件 1');
  await expect(log).toContainText('寄件人：總部');
  await type('CLOSE window');
  await expect(log).toContainText('有東西卡在窗框上');
  await type('format c:');
  await expect(log).toContainText('沒有「format c:」這個指令');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('format c:');
  await type('清除');
  await expect(log).toBeEmpty();
  expect(errors).toEqual([]);
});

test('不打字也能玩：點按鈕與檔名；取消輸入密碼', async ({ page }) => {
  const errors = await openTool(page, ID);
  const play = page.getByTestId('term-play');
  const log = play.getByRole('log');
  await expect(log).toContainText('輸入「說明」');
  await play.getByRole('button', { name: '檔案', exact: true }).click();
  await log.getByRole('button', { name: '[觀測日誌]' }).click();
  await log.getByRole('button', { name: '1103.txt' }).click();
  await play.getByRole('button', { name: '不輸入了' }).click();
  await expect(log).toContainText('已取消');
  await log.getByRole('button', { name: '1102.txt' }).click();
  await expect(log).toContainText('所有狗同時安靜下來');
  await play.getByRole('button', { name: '上一層' }).click();
  await expect(log.getByRole('button', { name: '值班表.txt' })).toHaveCount(2);
  await play.getByRole('button', { name: '信件', exact: true }).click();
  await log.getByRole('button', { name: /關於上個月的報告/ }).click();
  await expect(log).toContainText('人事紀錄上並沒有姓陳的觀測員');
  expect(errors).toEqual([]);
});

test('加檔案、同名的提醒、畫面圖片', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('button', { name: '加檔案' }).click();
  await page.getByTestId('term-name').fill('1102.txt');
  await expect(page.getByText('有兩個檔案都叫「1102.txt」')).toBeVisible();
  await page.getByTestId('term-name').fill('秘密.log');
  await page.getByTestId('term-body').fill('只有一行');
  await expect(page.getByText('有兩個檔案都叫')).toHaveCount(0);
  await page.getByRole('radio', { name: '畫面圖片' }).click();
  await expect(
    page
      .getByRole('group', { name: '「秘密.log」的畫面' })
      .or(page.getByLabel('「秘密.log」的畫面'))
      .first(),
  ).toBeVisible();
  await tab(page, '匯出');
  await page.getByRole('button', { name: '匯出 PNG', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 20_000 });
  const png = await bytesOf(await download(page, () => link.click()));
  expect(png.readUInt32BE(16)).toBe(1920);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await expect(page.getByRole('log')).toContainText('輸入「說明」');
});
