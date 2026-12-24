/**
 * 還沒有內容時的範例（ui/SampleCover）：每個工具開頁就看得到成品圖；「用這個範例試試」放進範例後收起來；
 * 可以復原；重新整理後照存的內容開，不會再出現範例，也不會蓋掉。
 */
import { expect, type Page, test } from '@playwright/test';

const open = async (page: Page, id: string) => {
  await page.goto(`/tools/${id}/`);
  await expect(page.locator('main')).toBeVisible();
};
const picture = (page: Page) => page.getByTestId('sample-picture').first();

/** 有自動儲存、範例放進文件的 */
const SAVED: [id: string, inside: string][] = [
  ['ai-fail', '烤全雞 97%'],
  ['polaroid', '末班車之前 10.31'],
  ['review-grid', '守門人的天平'],
  ['char-chart', '沈墨'],
  ['card-print', '紅龍的後裔'],
  ['token-maker', '見習法師'],
  ['pl-profile', '阿澄'],
  ['vhs-frame', '範例照片'],
];
for (const [id, inside] of SAVED)
  test(`${id}：範例放進來、復原、重新整理後不再出現`, async ({ page }) => {
    await open(page, id);
    await expect(picture(page)).toBeVisible();
    // 看到範例圖不等於文件有內容
    const saved = () => page.evaluate((k) => localStorage.getItem(k) ?? '', `trpg-toolkit:${id}`);
    expect(await saved()).not.toContain(inside);

    await page.getByTestId('sample-use').first().click();
    await expect(page.getByTestId('sample-cover')).toHaveCount(0, { timeout: 20_000 });
    await expect.poll(saved).toContain(inside);

    await page.getByRole('button', { name: /^復原/ }).first().click();
    await expect.poll(saved).not.toContain(inside);
    await expect(picture(page)).toBeVisible(); // 一步就回到剛打開的樣子
    await page
      .getByRole('button', { name: /^(重做|取消復原)/ })
      .first()
      .click();
    await expect.poll(saved).toContain(inside);

    const before = await saved();
    await page.reload();
    await expect(page.locator('main')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.getByTestId('sample-cover')).toHaveCount(0);
    expect(JSON.parse(await saved())).toEqual(JSON.parse(before));
  });

test('先填了自己的東西：範例收起來，清掉又回來', async ({ page }) => {
  await open(page, 'review-grid');
  await expect(picture(page)).toBeVisible();
  const name = page.getByRole('textbox', { name: '暱稱' });
  await name.fill('小草');
  await expect(page.getByTestId('sample-cover')).toHaveCount(0);
  await name.fill('');
  await expect(picture(page)).toBeVisible();
  await page.getByRole('button', { name: '收起範例' }).click();
  await expect(page.getByTestId('sample-cover')).toHaveCount(0);
});

for (const [id, after] of [
  ['gif-combiner', '[data-testid=gc-canvas]'],
  ['rpg-screenshot', '[data-testid=rpg-canvas]'],
  ['image-split', '[data-stage-sheet]'],
  ['log-converter', '[data-testid=preview-frame]'],
] as const)
  test(`${id}：用範例試試`, async ({ page }) => {
    await open(page, id);
    await expect(picture(page)).toBeVisible();
    await page.getByTestId('sample-use').first().click();
    await expect(page.getByTestId('sample-use')).toHaveCount(0, { timeout: 30_000 });
    await expect(page.locator(after).first()).toBeVisible();
  });

test('原本就有範例按鈕的工具：空白時看得到成品圖', async ({ page }) => {
  test.setTimeout(90_000);
  for (const id of [
    'line-boil',
    'log-stats',
    'novel-book',
    'relation-chart',
    'table-buttons',
    'book-shelf',
    'ccfolia-batch',
    'illust-touchup',
    'emotion-maker',
    'screenshot-fx',
    'map-fx',
  ]) {
    await open(page, id);
    await expect(picture(page), id).toBeVisible();
    expect(
      await picture(page).evaluate((el) => (el as HTMLImageElement).naturalWidth),
      id,
    ).toBeGreaterThan(300);
  }
});
