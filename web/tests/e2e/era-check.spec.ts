/** 年代考證查詢：查地方與年份、篩選、檢查文字、每日十題、復原與重新整理、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { openTool, visualTests } from './docToolHelpers';

const ID = 'era-check';
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const chip = (page: Page, group: string, name: string) =>
  page
    .getByRole('group', { name: group, exact: true })
    .getByRole('button', { name, exact: true })
    .click();
const row = (page: Page, id: string) => page.locator(`[data-item="${id}"]`);
const title = (page: Page) => page.getByTestId('era-title');

test('換地方、換年份，狀態跟著變；點開看各地的變化與出處', async ({ page }) => {
  const errors = await openTool(page, ID);
  await expect(title(page)).toHaveText('1925 年的日本');
  await expect(row(page, 'mobile')).toContainText('還沒有');
  await expect(row(page, 'mobile')).toContainText('可以改寫成');
  await row(page, 'mobile').getByRole('button').click();
  await expect(row(page, 'mobile').getByRole('region', { name: '美國' })).toContainText('出處：');
  await chip(page, '常用的年份', '2005');
  await expect(row(page, 'mobile')).toContainText('常見');
  await radio(page, '英國');
  await expect(title(page)).toHaveText('2005 年的英國');
  /* 滑桿到不了的年份用打的 */
  const year = page.getByRole('spinbutton').or(page.getByRole('textbox', { name: /哪一年/ }));
  await year.first().fill('1200');
  await year.first().press('Enter');
  await expect(title(page)).toHaveText('1200 年的英國');
  /* 每一條出處都沒有連結：頁面裡只有頁首、頁尾的連結 */
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('照種類、照場面、找東西、只看一種狀態', async ({ page }) => {
  const errors = await openTool(page, ID);
  await chip(page, '照種類', '武器');
  await expect(row(page, 'revolver')).toBeVisible();
  await expect(row(page, 'coffee')).toHaveCount(0);
  await chip(page, '照場面', '案發現場');
  await expect(row(page, 'fingerprint')).toBeVisible();
  await expect(row(page, 'revolver')).toHaveCount(0);
  await page
    .getByRole('group', { name: '那時候的樣子' })
    .getByRole('button', { name: /^還沒有/ })
    .click();
  await expect(row(page, 'dna')).toBeVisible();
  await expect(row(page, 'fingerprint')).toHaveCount(0);
  await chip(page, '照種類', '全部');
  await page
    .getByRole('group', { name: '那時候的樣子' })
    .getByRole('button', { name: /^全部/ })
    .click();
  await page.getByLabel('找東西').fill('懷中');
  await expect(page.locator('[data-item]')).toHaveCount(1);
  await expect(row(page, 'flashlight')).toBeVisible();
  await page.getByLabel('找東西').fill('不存在的東西');
  await expect(page.getByText('找不到符合的東西')).toBeVisible();
  expect(errors).toEqual([]);
});

test('檢查文字：標出還沒有的，照文字裡的年份換過去；復原、重新整理後還在', async ({ page }) => {
  const errors = await openTool(page, ID);
  await radio(page, '檢查文字');
  await radio(page, '英國');
  const text = page.getByLabel('要檢查的文字');
  await text.fill('1890年的倫敦。\n刑警掏出手機報警，再點起煤氣燈。\n他又看了一眼手機。');
  await expect(page.getByRole('heading', { name: '提到 3 樣東西' })).toBeVisible();
  await expect(row(page, 'mobile')).toContainText('寫了 2 次');
  await expect(row(page, 'mobile')).toContainText('還沒有');
  await expect(page.getByRole('textbox', { name: '檢查結果' })).toHaveValue(/■ 還沒有[\s\S]*手機/);
  await page.getByRole('button', { name: '改看 1890 年' }).click();
  await expect(title(page)).toHaveText('1890 年的英國');
  await expect(page.getByRole('button', { name: '改看 1890 年' })).toHaveCount(0);
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(title(page)).toHaveText('1925 年的英國');
  await page.getByRole('button', { name: /^重做/ }).click();
  await row(page, 'mobile').getByRole('button', { name: '看說明：手機' }).click();
  await expect(row(page, 'mobile').getByRole('region', { name: '英國' })).toContainText('1985 年');
  await expect(page.getByText(/^已自動儲存/)).toBeVisible();
  await page.reload();
  await expect(title(page)).toHaveText('1890 年的英國');
  await expect(text).toHaveValue(/倫敦/);
  expect(errors).toEqual([]);
});

test('每日十題：答完十題看成績，複製成績，再來一組', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, ID);
  await radio(page, '每日十題');
  const first = await page.getByTestId('quiz-ask').textContent();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`第 ${i + 1} 題，共 10 題`)).toBeVisible();
    await page.getByRole('button', { name: i % 2 ? '還沒有' : '有了', exact: true }).click();
    await expect(page.getByText(/^答(對|錯)了$/)).toBeVisible();
    await page.getByRole('button', { name: i < 9 ? '下一題' : '看成績' }).click();
  }
  await expect(page.getByRole('heading', { name: /^十題答對 \d+ 題$/ })).toBeVisible();
  await page.getByRole('button', { name: '複製成績' }).click();
  await expect(page.getByText('複製好了', { exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\n[○×]{10}$/);
  await page.getByRole('button', { name: '再來十題' }).click();
  await expect(page.getByRole('heading', { name: '加練十題' })).toBeVisible();
  expect(await page.getByTestId('quiz-ask').textContent()).not.toBe(first);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  if ((page.viewportSize()?.width ?? 0) < 1000)
    await page.getByRole('button', { name: /^篩選/ }).click();
  await chip(page, '照場面', '案發現場');
  await row(page, 'dna').getByRole('button').click();
});
