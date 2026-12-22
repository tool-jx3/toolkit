/** 密碼與符號謎題：開頁、換密碼、寫不出來的字、解答與格板、存回、匯出 PNG／SVG／ZIP、視覺回歸 */
import { expect, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'cipher-maker';

test('換密碼、略過寫不出來的字、重新整理後還在', async ({ page }) => {
  const errors = await openTool(page, ID);
  const status = page.getByTestId('cipher-status');
  await expect(status).toContainText('已經照密文解一次');
  await page.getByTestId('cipher-kind').click();
  await page.getByRole('option', { name: /凱撒密碼/ }).click();
  await page.getByTestId('cipher-plain').fill('Hello');
  await page.getByRole('tab', { name: '主持人' }).click();
  await expect(page.getByTestId('cipher-text')).toHaveText('KHOOR');
  await page.getByRole('tab', { name: '密碼' }).click();
  await page.getByTestId('cipher-kind').click();
  await page.getByRole('option', { name: /豬圈密碼/ }).click();
  await page.getByTestId('cipher-plain').fill('A門B');
  await expect(status).toContainText('寫不出「門」');
  await page.waitForTimeout(700);
  await page.reload();
  await expect(page.getByTestId('cipher-plain')).toHaveValue('A門B');
  expect(errors).toEqual([]);
});

test('中文電碼：載入電碼本；格板：三張圖', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('button', { name: '名冊背面的數字' }).click();
  await page.getByRole('tab', { name: '主持人' }).click();
  await expect(page.getByTestId('cipher-text')).toHaveText('0582 1123 0961 4316 7333 6015');
  await page.getByRole('tab', { name: '密碼' }).click();
  await page.getByRole('button', { name: '普通的家書' }).click();
  await page.getByRole('radio', { name: '格板' }).click();
  await expect(page.getByTestId('cipher-canvas')).toBeVisible();
  await expect(page.getByTestId('cipher-status')).toContainText('結果和要藏的話相同');
  expect(errors).toEqual([]);
});

test('匯出：SVG 與整包 ZIP', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('button', { name: '日記的最後一頁' }).click();
  await page.getByRole('tab', { name: '匯出' }).click();
  const zip = await download(page, () => page.getByRole('button', { name: /全部打包/ }).click());
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  expect(Object.keys(files).sort()).toEqual([
    '1-謎題.png',
    '2-解答.png',
    '3-對照表.png',
    '主持人資料.txt',
  ]);
  const text = new TextDecoder().decode(files['主持人資料.txt']);
  expect(text).toContain('鑰匙字：ARKHAM');
  expect(text).toContain('THEY COME FROM THE SEA');
  expect(errors).toEqual([]);
});

visualTests(ID);
