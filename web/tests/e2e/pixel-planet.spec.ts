/** 像素星球：換一顆、換種類、配色、同一個編號一樣、連續圖、動圖 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'pixel-planet';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const see = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio', { name }).click();
const print = (page: Page) => canvasPrint(page, 'planet-canvas');

test('換一顆、換種類、換配色都會重畫；編號叫得回同一顆', async ({ page }) => {
  const errors = await openTool(page, ID);
  await see(page, '連續圖');
  const first = await print(page);
  const seed = page.getByRole('textbox', { name: '編號' }).or(page.getByLabel('編號'));
  const old = await seed.first().inputValue();
  await page.getByTestId('planet-next').click();
  await expect.poll(() => print(page)).not.toBe(first);
  await seed.first().fill(old);
  await seed.first().blur();
  await expect.poll(() => print(page)).toBe(first);
  for (const kind of ['熔岩', '黑洞', '星系']) {
    const before = await print(page);
    await page.getByRole('radio', { name: kind, exact: true }).click();
    await expect.poll(() => print(page)).not.toBe(before);
  }
  await tab(page, '顏色');
  const before = await print(page);
  await page.getByRole('button', { name: '火紅', exact: true }).click();
  await expect.poll(() => print(page)).not.toBe(before);
  await page.getByTestId('planet-below').waitFor();
  expect(errors).toEqual([]);
});

test('存成動圖與連續圖，連續圖的大小和寫的一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('slider', { name: '大小' }).press('Home');
  await see(page, '連續圖');
  const [, w, h] = /每格 (\d+) × (\d+)/.exec(await page.getByTestId('planet-below').innerText())!;
  const size = await page
    .getByTestId('planet-canvas')
    .evaluate((c) => [(c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height]);
  expect(size[0]! % Number(w)).toBe(0);
  expect(size[1]! % Number(h)).toBe(0);
  await see(page, '會動的');
  await tab(page, '匯出');
  await page.getByRole('button', { name: /匯出 GIF/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(errors).toEqual([]);
});

visualTests(ID, (page) => see(page, '資料卡'));
