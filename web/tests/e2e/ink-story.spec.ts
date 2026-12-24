/** ink 分支劇情：打字與錯誤、照選過的再走一次、自動試玩、匯出的網頁與 .json */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { Story } from 'inkjs';
import { download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

const ID = 'ink-story';
const tab = (page: Page, name: string | RegExp) =>
  page.getByRole('tab', { name, exact: typeof name === 'string' }).click();
const TEXT = `VAR 膽量 = 1
你站在門口。
* [進去] 門在背後關上。
    -> 裡面
* [回家] -> 裡面
=== 裡面 ===
# 結局: 天亮
天亮了。
-> END
=== 地窖 ===
沒人來過。
-> END
`;
const source = (page: Page) => page.getByTestId('ink-source');
/** 內文的編輯區（可能是包在裡面的 textarea） */
const write = async (page: Page, text: string) => {
  const t = source(page)
    .locator('textarea')
    .or(source(page).and(page.locator('textarea')));
  await t.first().fill(text);
};

test('改內文時照剛才選過的再走一次；寫錯說得出哪一行', async ({ page }) => {
  const errors = await openTool(page, ID);
  await write(page, TEXT);
  const play = page.getByTestId('ink-play');
  await play.getByRole('button', { name: '進去' }).click();
  await expect(play).toContainText('門在背後關上');
  await expect(play).toContainText('天亮了');
  await write(page, TEXT.replace('天亮了。', '太陽出來了。'));
  await expect(play).toContainText('太陽出來了');
  await expect(play).toContainText('門在背後關上');
  await write(page, TEXT.replace('* [回家] -> 裡面', '* [回家] -> 沒有這裡'));
  await expect(page.getByTestId('ink-problems')).toContainText('沒有這裡');
  await expect(page.getByTestId('ink-problems')).toContainText('5');
  await write(page, TEXT);
  await expect(page.getByTestId('ink-problems')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('小抄插進內文；自動試玩列出結局與沒走到的節；換排法', async ({ page }) => {
  const errors = await openTool(page, ID);
  await write(page, TEXT);
  await tab(page, '試玩');
  await page.getByTestId('ink-autoplay').click();
  const report = page.getByTestId('ink-report');
  await expect(report).toContainText('天亮', { timeout: 30_000 });
  await expect(report).toContainText('地窖');
  await tab(page, '小抄');
  await page.getByRole('button', { name: /^擲骰/ }).click();
  await tab(page, /內文/);
  await expect
    .poll(() => page.locator('textarea').first().inputValue())
    .toContain('RANDOM(1, 100)');
  await tab(page, '樣子');
  await page.getByRole('radio', { name: '聊天', exact: true }).click();
  await expect(page.getByTestId('ink-play')).toBeVisible();
  expect(errors).toEqual([]);
});

test('匯出的網頁玩得到結局、記得看過的；.json 讀得回來', async ({ page }) => {
  const errors = await openTool(page, ID);
  await write(page, TEXT);
  await expect(page.getByTestId('ink-play')).toContainText('你站在門口');
  await tab(page, '匯出');
  const file = await download(page, () => page.getByTestId('ink-json').click());
  const story = new Story((await readFile(await file.path(), 'utf8')).replace(/^\uFEFF/, ''));
  expect(story.ContinueMaximally()).toContain('你站在門口');
  expect(story.currentChoices).toHaveLength(2);
  const html = await openPlayerHtml(page, 'ink-html');
  expect(html).not.toMatch(/<script[^>]+src=/);
  await page.getByRole('button', { name: '開始' }).click();
  await expect(page.getByRole('button', { name: '進去' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '接著讀' }).click();
  await page.getByRole('button', { name: '進去' }).click();
  await expect(page.locator('body')).toContainText('天亮了');
  expect(errors).toEqual([]);
});

visualTests(ID, (page) =>
  expect(page.getByTestId('ink-play')).toContainText('推開旅館的門', { timeout: 20_000 }),
);
