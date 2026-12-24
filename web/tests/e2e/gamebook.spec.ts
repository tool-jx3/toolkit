/** 遊戲書：從頭玩到結局、改一段馬上試玩、檢查與地圖點得到、純文字換掉整本、玩家的 HTML 記得進度、PDF */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

const ID = 'gamebook';
const tab = (page: Page, name: string | RegExp) => page.getByRole('tab', { name }).click();
const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

test('試玩：拿到東西、條件、走到結局', async ({ page }) => {
  const errors = await openTool(page, ID);
  await btn(page, '開始').click();
  const book = page.locator('.gb-page');
  await expect(book).toContainText('你踏上月台');
  await expect(book.locator('.gb-bag')).toContainText('手機');
  await btn(page, /敲站務室的門/).click();
  await expect(book).toContainText('拿到：手電筒');
  await btn(page, /翻開值班日誌/).click();
  await btn(page, /收好車票/).click();
  await btn(page, /打開手電筒/).click();
  await btn(page, /往下走到底/).click();
  await expect(btn(page, /老實說自己沒有票/)).toBeDisabled();
  await btn(page, /交出空白車票/).click();
  await expect(book).toContainText('失去：空白車票');
  await btn(page, /寫下你住的那一站/).click();
  await expect(page.locator('.gb-end')).toContainText('結局');
  await btn(page, '從頭開始').click();
  await expect(book.locator('.gb-bag')).toContainText('手機');
  expect(errors).toEqual([]);
});

test('擲骰：先看到結果再走', async ({ page }) => {
  await openTool(page, ID);
  await page.evaluate(() => {
    Math.random = () => 0.999;
  });
  await btn(page, '開始').click();
  await btn(page, /走下樓梯/).click();
  await btn(page, /屏住呼吸/).click();
  const roll = page.locator('.gb-roll');
  await expect(roll).toHaveAttribute('data-result', 'win');
  await expect(roll).toContainText('2D6：6＋6＋鎮定 6 ＝ 18，要 12 以上');
  await btn(page, '繼續').click();
  await expect(page.locator('.gb-page')).toContainText('回程票');
});

test('改一段、從這一段試玩；檢查與地圖會跳到那一段', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '段落');
  await page.getByTestId('gamebook-parts').getByText('壁畫').click();
  await page.getByTestId('gamebook-text').fill('牆上寫著測試兩個字。');
  await page.getByTestId('gamebook-try').click();
  await expect(page.locator('.gb-page')).toContainText('牆上寫著測試兩個字。');

  /* 把一段刪掉，接到它的選項變成還沒接好 */
  await page.getByRole('button', { name: /刪掉/ }).first().click();
  await tab(page, /^檢查 \d/);
  const problems = page.getByTestId('gamebook-problems');
  await expect(problems).toContainText('樓梯');
  await problems.getByRole('button').first().click();
  await expect(page.getByTestId('gamebook-text')).toHaveValue(/樓梯比看起來長/);

  await page.getByRole('radio', { name: '地圖', exact: true }).click();
  await page
    .getByRole('group', { name: '選一段來改' })
    .getByRole('button', { name: /站務室/ })
    .click();
  await expect(page.getByTestId('gamebook-text')).toHaveValue(/門沒鎖/);
  expect(errors).toEqual([]);
});

test('純文字換掉整本，復原回得來', async ({ page }) => {
  await openTool(page, ID);
  await tab(page, '純文字');
  const source = page.getByTestId('gamebook-source');
  await expect(source).toHaveValue(/# 月台/);
  await source.fill('# 開頭\n有兩扇門。\n* 左邊 -> 左\n\n# 左\n到了。\n= 好結局');
  await page.getByTestId('gamebook-apply').click();
  await expect(page.getByTestId('gamebook-below')).toContainText('2 段、1 個結局');
  await btn(page, '開始').click();
  await btn(page, /左邊/).click();
  await expect(page.locator('.gb-end')).toContainText('好結局');
  await btn(page, '復原').click();
  await expect(page.getByTestId('gamebook-below')).toContainText('15 段');
});

test('玩家的 HTML：重新整理後從上次的地方繼續', async ({ page }) => {
  await openTool(page, ID);
  const html = await openPlayerHtml(page, 'gamebook-html');
  /* 自己認的段落名字、專案資料都不在裡面 */
  expect(html).not.toContain('gamebook-parts');
  await btn(page, '開始').click();
  await btn(page, /敲站務室的門/).click();
  await page.reload();
  await btn(page, '從上次的地方繼續').click();
  await expect(page.locator('.gb-page')).toContainText('門沒鎖');
  await btn(page, /翻開值班日誌/).click();
  await btn(page, /把椅子上的外套/).click();
  await expect(page.locator('.gb-end')).toContainText('壞結局');
  await page.reload();
  await expect(page.locator('body')).toContainText('看過的結局：1 /');
});

test('印成書：翻頁與 PDF', async ({ page }) => {
  await openTool(page, ID);
  await page.getByRole('radio', { name: '印成書', exact: true }).click();
  const below = page.getByTestId('gamebook-below');
  await expect(below).toContainText('封面');
  await btn(page, '下一頁').click();
  await expect(below).toContainText('第 1 頁');
  await tab(page, '匯出');
  const pdf = await download(page, () => page.getByTestId('gamebook-pdf').click());
  expect((await bytesOf(pdf)).subarray(0, 5).toString()).toBe('%PDF-');
});

visualTests(ID, (page) => page.getByRole('radio', { name: '地圖', exact: true }).click());
