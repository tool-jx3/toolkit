/** 文字裝飾產生器：種類、主題、字、換個樣子、細節、收藏、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000, permissions: ['clipboard-read', 'clipboard-write'] });
const hero = (page: Page) => page.getByTestId('deco-hero').evaluate((e) => e.textContent ?? '');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pill = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
/** 做了之後預覽會變 */
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await hero(page);
  await act();
  await expect.poll(() => hero(page)).not.toBe(before);
}

test('換種類、主題、字、字體；復原', async ({ page }) => {
  const errors = await openTool(page, 'text-deco');
  for (const kind of ['小裝飾', '分隔線', '左右包住', '滿天散落', '上下包住'])
    await changes(page, () => pill(page, kind));
  await changes(page, () => pill(page, '跑團'));
  await changes(page, () => pill(page, 'The End'));
  expect(await hero(page)).toContain('The End');
  await page.getByTestId('deco-letters').click();
  await page.getByRole('option', { name: '花體' }).click();
  await expect.poll(() => hero(page)).toContain('𝓣𝓱𝓮 𝓔𝓷𝓭');
  await nextStep(page);
  await page.getByTestId('deco-text').fill('雨夜的洋館');
  await expect.poll(() => hero(page)).toContain('雨夜的洋館');
  await page.getByTestId('deco-text').blur();
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect.poll(() => hero(page)).toContain('𝓣𝓱𝓮 𝓔𝓷𝓭');
  await changes(page, () => page.getByRole('switch', { name: '加表情符號' }).click());
  expect(errors).toEqual([]);
});

test('清單：換一批、再多一些、複製、點了拿來改', async ({ page }) => {
  await openTool(page, 'text-deco');
  const items = page.getByTestId('deco-list').locator('li');
  await expect(items).toHaveCount(10);
  const before = await page.getByTestId('deco-list').innerText();
  await page.getByTestId('deco-reroll').click();
  await expect.poll(() => page.getByTestId('deco-list').innerText()).not.toBe(before);
  await page.getByTestId('deco-more').click();
  await expect(items).toHaveCount(20);
  const want = await items.nth(3).locator('button > span').first().textContent();
  await items.nth(3).getByRole('button', { name: /^複製/ }).click();
  await expect(page.getByText('已複製', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(want);
  await items.nth(3).locator('button').first().click();
  await expect.poll(() => hero(page)).toBe(want);
});

test('換個樣子三種、細節、收藏重新整理還在', async ({ page }) => {
  await openTool(page, 'text-deco');
  const cards = page.getByTestId('deco-changes').locator('li');
  for (const name of ['主題', '種類', '排法']) {
    await page.getByRole('radio', { name, exact: true }).click();
    await page.getByTestId('deco-change-more').click();
    await changes(page, () => cards.nth(1).locator('button').first().click());
  }
  await pill(page, '滿天散落');
  await tab(page, '細節');
  await changes(page, async () => {
    await page.getByRole('slider', { name: '行數' }).focus();
    await page.keyboard.press('ArrowRight');
  });
  await page.getByTestId('deco-art').fill('☆ 自己寫的 ☆');
  await expect.poll(() => hero(page)).toBe('☆ 自己寫的 ☆');
  await page.getByTestId('deco-keep').click();
  await page.reload();
  expect(await hero(page)).toBe('☆ 自己寫的 ☆');
  await tab(page, '收藏');
  await expect(page.getByTestId('deco-shelf').locator('li')).toHaveCount(1);
});

visualTests('text-deco');
