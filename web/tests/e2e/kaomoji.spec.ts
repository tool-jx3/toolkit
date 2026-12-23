/** 顏文字製作器：找、換樣子、部位、改字、收藏、兩個人、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000, permissions: ['clipboard-read', 'clipboard-write'] });
const hero = (page: Page) => page.getByTestId('kao-hero');
const heroText = (page: Page) => hero(page).evaluate((e) => e.textContent ?? '');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pill = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).first().click();
const part = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '部位' })
    .or(page.getByRole('group', { name: '部位' }))
    .getByRole('radio', { name, exact: true })
    .click();
const change = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '換什麼' })
    .or(page.getByRole('group', { name: '換什麼' }))
    .getByRole('radio', { name, exact: true })
    .click();
const listText = (page: Page, id = 'kao-list') => page.getByTestId(id).innerText();
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
async function write(page: Page, text: string) {
  await tab(page, '部位');
  await part(page, '改字');
  await page.getByTestId('kao-text').fill(text);
  await page.getByTestId('kao-text-apply').click();
}

test('找一個：換種類、心情、換一批、再多一些；清單上直接複製', async ({ page }) => {
  const errors = await openTool(page, 'kaomoji');
  const items = page.getByTestId('kao-list').locator('li');
  await expect(items).toHaveCount(12);
  let before = await listText(page);
  const changed = async () => {
    await expect.poll(() => listText(page)).not.toBe(before);
    before = await listText(page);
  };
  await pill(page, '貓');
  await changed();
  await pill(page, '想哭');
  await changed();
  await page.getByTestId('kao-reroll').click();
  await changed();
  await page.getByTestId('kao-more').click();
  await expect(items).toHaveCount(24);
  await items.nth(1).getByRole('button', { name: /^複製/ }).click();
  await expect(page.getByText('已複製', { exact: true })).toBeVisible();
  const want = await items.nth(1).locator('button > span').first().textContent();
  expect(await clipboard(page)).toBe(want);
  await items.nth(2).locator('button').first().click();
  await expect(hero(page)).toHaveText(
    (await items.nth(2).locator('button > span').first().textContent())!,
  );
  await page.getByTestId('kao-copy').click();
  expect(await clipboard(page)).toBe(await heroText(page));
  await page.reload();
  await expect.poll(() => listText(page)).toContain((before.split('\n')[0] ?? '').trim());
  expect(errors).toEqual([]);
});

test('只用常見的符號：清單與部位都少了少見的', async ({ page }) => {
  await openTool(page, 'kaomoji');
  await pill(page, '兔子');
  await expect(page.getByTestId('kao-list')).toContainText('ᐢ');
  await page.getByRole('switch', { name: '只用常見的符號' }).click();
  await expect(page.getByTestId('kao-list')).not.toContainText('ᐢ');
  await tab(page, '部位');
  await part(page, '嘴巴');
  await expect(page.getByRole('button', { name: '⩊', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ω', exact: true })).toBeVisible();
});

test('只有五官：整批同一雙眼睛，換眼睛，每個不一樣', async ({ page }) => {
  await openTool(page, 'kaomoji');
  await pill(page, '只有五官');
  const faces = page.getByTestId('kao-list').locator('li > button > span');
  const texts = () => faces.allTextContents();
  await expect.poll(async () => (await texts()).every((t) => /^°.°$/u.test(t))).toBe(true);
  await pill(page, '• •');
  await expect.poll(async () => (await texts()).every((t) => /^•.•$/u.test(t))).toBe(true);
  const want = (await texts())[0]!;
  await faces.first().click();
  await expect.poll(() => heroText(page)).toBe(want);
  await pill(page, '每個不一樣');
  await expect.poll(async () => new Set((await texts()).map((t) => t[0])).size).toBeGreaterThan(3);
  await pill(page, 'ㅠ ㅠ');
  await page.getByRole('switch', { name: '只用常見的符號' }).click();
  await expect(page.getByRole('button', { name: 'ㅠ ㅠ', exact: true })).toHaveCount(0);
  await expect.poll(async () => (await texts()).every((t) => /^°.°$/u.test(t))).toBe(true);
});

test('換個樣子：五種都有，換一批，點了套用', async ({ page }) => {
  await openTool(page, 'kaomoji');
  const cards = page.getByTestId('kao-changes').locator('li');
  for (const name of ['表情', '動物', '動作', '裝飾', '很像的']) {
    await change(page, name);
    await expect(cards).toHaveCount(6);
    const first = await listText(page, 'kao-changes');
    await page.getByTestId('kao-change-more').click();
    await expect.poll(() => listText(page, 'kao-changes')).not.toBe(first);
    const want = await cards.nth(2).locator('button > span').first().textContent();
    await cards.nth(2).locator('button').first().click();
    await expect.poll(() => heroText(page)).toBe(want);
  }
});

test('部位：每一個都點得動；復原、重做', async ({ page }) => {
  await openTool(page, 'kaomoji');
  await write(page, '(˙ᵕ˙)');
  await expect.poll(() => heroText(page)).toBe('(˙ᵕ˙)');
  const grid = page.getByTestId('kao-parts');
  const steps: [string, string, string][] = [
    ['眼睛', '★ ★', '(★ᵕ★)'],
    ['嘴巴', 'ω', '(★ω★)'],
    ['臉頰', '花朵', '(✿★ω★✿)'],
    ['耳朵', '兔子', '(ᐢ✿★ω★✿ᐢ)'],
    ['輪廓', '小圓臉', '₍ᐢ✿★ω★✿ᐢ₎'],
  ];
  for (const [name, item, want] of steps) {
    await nextStep(page);
    await part(page, name);
    await grid.first().getByRole('button', { name: item, exact: true }).click();
    await expect.poll(() => heroText(page)).toBe(want);
  }
  await nextStep(page);
  await part(page, '動作');
  await grid.getByRole('button', { name: '揮手', exact: true }).click();
  await expect.poll(() => heroText(page)).toBe('₍ᐢ✿★ω★✿ᐢ₎ノ');
  await nextStep(page);
  await part(page, '裝飾');
  await pill(page, '音符');
  await grid.getByRole('button', { name: '(・)♪', exact: true }).click();
  await expect.poll(() => heroText(page)).toBe('₍ᐢ✿★ω★✿ᐢ₎ノ♪');
  await page.getByTestId('kao-keep').click();
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect.poll(() => heroText(page)).toBe('₍ᐢ✿★ω★✿ᐢ₎ノ');
  await page.getByRole('button', { name: /^重做/ }).click();
  await expect.poll(() => heroText(page)).toBe('₍ᐢ✿★ω★✿ᐢ₎ノ♪');
  await page.getByRole('button', { name: /^復原/ }).click();
  /* 收藏不跟著復原 */
  await tab(page, '收藏');
  await expect(page.getByTestId('kao-shelf').locator('li')).toHaveCount(1);
});

test('改字：拆得開的繼續換部位，拆不開的留著', async ({ page }) => {
  await openTool(page, 'kaomoji');
  await write(page, '(╯°□°)╯︵ ┻━┻');
  await part(page, '嘴巴');
  await page.getByRole('button', { name: 'ω', exact: true }).click();
  await expect.poll(() => heroText(page)).toBe('(╯°ω°)╯︵ ┻━┻');
  await write(page, 'orz');
  await part(page, '眼睛');
  await expect(page.getByText('這個顏文字拆不出五官')).toBeVisible();
  await part(page, '動作');
  await pill(page, '跑團');
  await page.getByRole('button', { name: '擲骰', exact: true }).click();
  await expect.poll(() => heroText(page)).toBe('orzっ🎲');
});

test('兩個人：只改右邊', async ({ page }) => {
  await openTool(page, 'kaomoji');
  await write(page, '(˙ᵕ˙)人(˙ᵕ˙)');
  await page.getByRole('radio', { name: '改右邊' }).click();
  await part(page, '嘴巴');
  await page.getByRole('button', { name: 'ω', exact: true }).click();
  await expect.poll(() => heroText(page)).toBe('(˙ᵕ˙)人(˙ω˙)');
});

test('收藏：貼上一串、存成文字檔、拿掉、最近複製、重新整理還在', async ({ page }) => {
  const errors = await openTool(page, 'kaomoji');
  await page.getByTestId('kao-copy').click();
  await expect(page.getByText('已複製', { exact: true })).toBeVisible();
  await tab(page, '收藏');
  await page.getByRole('button', { name: '搬到別的裝置' }).click();
  await page.getByTestId('kao-paste').fill('(^_^)\n(T_T)\n(^_^)\norz');
  await page.getByTestId('kao-paste-add').click();
  const items = page.getByTestId('kao-shelf').locator('li');
  await expect(items).toHaveCount(3);
  const file = await download(page, () => page.getByTestId('kao-save').click());
  expect(file.suggestedFilename()).toBe('顏文字收藏.txt');
  expect((await readFile(await file.path(), 'utf8')).replace(/^\ufeff/, '')).toBe(
    '(^_^)\n\n(T_T)\n\norz\n\n',
  );
  await page.getByRole('button', { name: '拿掉 (T_T)' }).click();
  await expect(items).toHaveCount(2);
  await page.reload();
  await tab(page, '收藏');
  await expect(items).toHaveCount(2);
  await page.getByRole('radio', { name: '最近複製（1）' }).click();
  await expect(items).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('隨便來一個；最長的放得進外框', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openTool(page, 'kaomoji');
  const before = await heroText(page);
  await page.getByTestId('kao-random').click();
  await expect.poll(() => heroText(page)).not.toBe(before);
  await write(page, '୨୧ ⊂(ᐢ ⸝⸝⸝╥ ﹏ ╥⸝⸝⸝ ᐢ)⊃⊂(ᐢ ⸝⸝⸝╥ ﹏ ╥⸝⸝⸝ ᐢ)⊃ ୨୧');
  const fits = () =>
    hero(page).evaluate((e) => {
      const box = e.parentElement!;
      return box.scrollWidth <= box.clientWidth;
    });
  await expect.poll(fits).toBe(true);
});

visualTests('kaomoji');
test('視覺回歸 有耳朵與部位', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openTool(page, 'kaomoji');
  await pill(page, '有耳朵');
  await page.getByTestId('kao-list').locator('li').nth(3).locator('button').first().click();
  await tab(page, '部位');
  await part(page, '動作');
  await expect(page).toHaveScreenshot('kaomoji-tall.png', { fullPage: true });
});
