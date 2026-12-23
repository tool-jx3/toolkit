/** 第四批（架空貨幣、旗幟、架空文字、籤詩、電視新聞、星座圖）：畫面上做得到的事 */
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(() => canvasPrint(page, id)).not.toBe(before);
}
async function movie(page: Page, format: string) {
  await tab(page, '匯出');
  await page.getByRole('radio', { name: format, exact: true }).click();
  await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.\w+$/, { timeout: 90_000 });
  return (await download(page, () => link.click())).suggestedFilename();
}

test('架空貨幣：硬幣正反面、鈔票、整套下載', async ({ page }) => {
  const errors = await openTool(page, 'coin-maker');
  await changes(page, 'money-canvas', () => radio(page, '反面'));
  await tab(page, '匯出');
  const zip = await download(page, () => page.getByRole('button', { name: /ZIP/ }).click());
  expect(zip.suggestedFilename()).toMatch(/\.zip$/);
  await changes(page, 'money-canvas', () => radio(page, '鈔票'));
  expect(errors).toEqual([]);
});

test('旗幟：隨機、挑十二面裡的一面、飄動存成 GIF', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'flag-maker');
  await changes(page, 'flag-canvas', () => page.getByTestId('flag-random').click());
  await expect(page.getByTestId('flag-meaning')).not.toBeEmpty();
  const before = await canvasPrint(page, 'flag-canvas');
  await radio(page, '一次 12 面');
  await page.getByRole('button', { name: /用第 5 面/ }).click();
  if (!(await page.getByTestId('flag-canvas').count())) await radio(page, '平面');
  await expect.poll(() => canvasPrint(page, 'flag-canvas')).not.toBe(before);
  await radio(page, '飄動');
  await expect(page.getByTestId('flag-wave')).toBeVisible();
  expect(await movie(page, 'GIF')).toMatch(/\.gif$/);
  expect(errors).toEqual([]);
});

test('架空文字：改字、換一套文字、殘缺的對照表', async ({ page }) => {
  const errors = await openTool(page, 'glyph-maker');
  await changes(page, 'glyph-canvas', () => page.getByTestId('glyph-text').fill('HELLO'));
  await changes(page, 'glyph-canvas', () => page.getByTestId('glyph-again').click());
  const views = page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio');
  for (let i = 1; i < (await views.count()); i++)
    await changes(page, 'glyph-canvas', () => views.nth(i).click());
  await changes(page, 'glyph-canvas', () => radio(page, '魔女古體'));
  await expect(page.getByTestId('glyph-again')).toHaveCount(0);
  for (const name of ['魔女現代體', '魔女樂譜體', '魔女拉丁體'])
    await changes(page, 'glyph-canvas', () => radio(page, name));
  await radio(page, '刻痕');
  await expect(page.getByTestId('glyph-again')).toBeVisible();
  expect(errors).toEqual([]);
});

test('籤詩與符咒：抽籤連內容一起換；三種都畫得出來', async ({ page }) => {
  const errors = await openTool(page, 'fortune-slip');
  const poem = page.getByTestId('fortune-poem');
  const before = await poem.inputValue();
  await page.getByTestId('fortune-draw').click();
  await expect(poem).not.toHaveValue(before);
  const kinds = page.getByRole('radiogroup', { name: '做什麼' }).getByRole('radio');
  for (let i = 1; i < (await kinds.count()); i++)
    await changes(page, 'fortune-canvas', () => kinds.nth(i).click());
  expect(errors).toEqual([]);
});

test('電視新聞：改頭條、換年代、存成影片', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, 'news-screen');
  await page.getByTestId('news-headline').fill('燈塔又亮了');
  await tab(page, '畫面');
  await radio(page, '九〇年代');
  await page.getByRole('slider', { name: '跑馬燈跑一輪' }).focus();
  await page.keyboard.press('Home');
  expect(await movie(page, 'GIF')).toMatch(/燈塔又亮了.*\.gif$/);
  expect(errors).toEqual([]);
});

test('星座圖：隨機、點一下放星星、給玩家的版本', async ({ page }) => {
  const errors = await openTool(page, 'constellation');
  await changes(page, 'sky-canvas', () => page.getByTestId('sky-random').click());
  await tab(page, '星座');
  const overlay = page.getByTestId('sky-overlay');
  const stars = overlay.getByRole('button', { name: /^第 \d+ 顆/ });
  const n = await stars.count();
  expect(n).toBeGreaterThan(3);
  const box = (await overlay.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.42);
  await expect(stars).toHaveCount(n + 1);
  await changes(page, 'sky-canvas', () => radio(page, '玩家版（只有星星）'));
  expect(errors).toEqual([]);
});

for (const id of [
  'coin-maker',
  'flag-maker',
  'glyph-maker',
  'fortune-slip',
  'news-screen',
  'constellation',
])
  test.describe(id, () => visualTests(id));
