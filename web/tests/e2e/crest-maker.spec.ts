/** 紋章產生器：隨機與復原、選分割、顏色規則、圖案、十二面 ZIP、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'crest-maker';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();

test('隨機一面：符合顏色規則、可以復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  const text = page.getByTestId('crest-text');
  const first = await text.innerText();
  for (let i = 0; i < 5; i++) {
    await nextStep(page);
    await page.getByTestId('crest-random').click();
    await expect(page.getByText('符合顏色規則')).toBeVisible();
    await expect(text).toContainText('格言「長夜將盡」');
  }
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: '復原' }).click();
  await expect(text).toHaveText(first);
  expect(errors).toEqual([]);
});

test('改盾、分割、顏色；不合規則會說明', async ({ page }) => {
  const errors = await openTool(page, ID);
  const text = page.getByTestId('crest-text');
  await page.getByTestId('crest-shields').getByRole('radio', { name: '水滴盾' }).click();
  await page.getByTestId('crest-partitions').getByRole('radio', { name: '不分割' }).click();
  await page.getByRole('group', { name: '底色' }).getByRole('button', { name: '金' }).click();
  await page
    .getByTestId('crest-ordinaries')
    .getByRole('radio', { name: '橫帶', exact: true })
    .click();
  await expect(text).toContainText('水滴盾；金底；銀色橫帶');
  await expect(page.getByText('橫帶（銀）和底下（金）都是金屬色')).toBeVisible();
  await page
    .getByRole('group', { name: '條帶的顏色' })
    .getByRole('button', { name: '紅', exact: true })
    .click();
  await tab(page, '圖案');
  await page.getByTestId('crest-emblem').click();
  await page.getByRole('button', { name: '鑰匙', exact: true }).click();
  await page.getByRole('group', { name: '圖案的顏色' }).getByRole('button', { name: '黑' }).click();
  await expect(text).toContainText('三個黑色鑰匙');
  await expect(page.getByText('符合顏色規則')).toBeVisible();
  await page.getByRole('button', { name: '刪掉選取的' }).click();
  await expect(page.getByText('還沒有圖案。')).toBeVisible();
  await expect(text).not.toContainText('鑰匙');
  expect(errors).toEqual([]);
});

test('隨機抽 12 面：十二張圖加說明', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  const file = await download(page, () => page.getByRole('button', { name: /抽 12 面/ }).click());
  const zip = unzipSync(new Uint8Array(await readFile(await file.path())));
  expect(Object.keys(zip).filter((n) => n.endsWith('.png'))).toHaveLength(12);
  expect(strFromU8(zip['說明.txt']!).split('\n')).toHaveLength(12);
  expect(errors).toEqual([]);
});

visualTests(ID);
