/** 範例長地圖：換一張、編號、畫範例、固定格子、改地形、動圖 */
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, openTool, visualTests } from './docToolHelpers';

const ID = 'map-grow';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const print = (page: Page) => canvasPrint(page, 'grow-canvas');
const grown = (page: Page) =>
  expect(page.getByTestId('grow-below')).toContainText('格，存成', { timeout: 20_000 });

test('換一張會變，填回編號就是同一張', async ({ page }) => {
  const errors = await openTool(page, ID);
  await grown(page);
  const first = await print(page);
  await tab(page, '長法');
  const seed = page.getByLabel('編號');
  const old = await seed.first().inputValue();
  await page.getByTestId('grow-next').click();
  await expect.poll(() => print(page)).not.toBe(first);
  await seed.first().fill(old);
  await seed.first().blur();
  await expect.poll(() => print(page)).toBe(first);
  expect(errors).toEqual([]);
});

test('畫範例、倒滿，長出來的跟著變；換內建的範例', async ({ page }) => {
  const errors = await openTool(page, ID);
  await grown(page);
  const first = await print(page);
  const pad = page.getByTestId('grow-sample-paint');
  await page.getByRole('radiogroup', { name: '畫什麼' }).first().getByRole('radio').last().click();
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => print(page)).not.toBe(first);
  await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(() => print(page), { timeout: 15_000 }).toBe(first);
  await page.getByRole('radio', { name: '迷宮', exact: true }).click();
  await expect.poll(() => print(page)).not.toBe(first);
  expect(errors).toEqual([]);
});

test('在長出來的圖上固定一格，再全部取消', async ({ page }) => {
  const errors = await openTool(page, ID);
  await grown(page);
  const pins = page.getByRole('button', { name: /全部取消固定/ });
  await expect(pins).toBeDisabled();
  const pad = page.getByTestId('grow-pin');
  await pad.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(pins).toContainText('1 格');
  await grown(page);
  await pins.click();
  await expect(pins).toBeDisabled();
  expect(errors).toEqual([]);
});

test('長出來的過程看得到動畫，存成 GIF', async ({ page }) => {
  const errors = await openTool(page, ID);
  await grown(page);
  await page.getByRole('radio', { name: '長出來的過程', exact: true }).click();
  await expect(page.getByTestId('grow-motion')).toBeVisible();
  await tab(page, '匯出');
  await page.getByRole('slider', { name: '幾秒' }).press('Home');
  await page.getByRole('button', { name: /匯出 GIF/ }).click();
  await expect(page.getByTestId('export-result').getByRole('link', { name: '下載' })).toBeVisible({
    timeout: 60_000,
  });
  expect(errors).toEqual([]);
});

visualTests(ID, grown);
