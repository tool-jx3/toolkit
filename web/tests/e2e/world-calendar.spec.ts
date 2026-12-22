/** 架空曆法：過一天、換月、點一天加事件、改月份時事件跟著走、玩家版、整年 ZIP、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'world-calendar';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();

test('今天往前走、換月、插入的節日不算星期', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '今天');
  const today = page.getByTestId('cal-today');
  await expect(today).toHaveText('北境聯盟 26 年 霜月 12 日');
  await page.getByTestId('cal-next-day').click();
  await expect(today).toHaveText('北境聯盟 26 年 霜月 13 日');
  await nextStep(page);
  await page.getByRole('button', { name: '過一週' }).click();
  await expect(today).toHaveText('北境聯盟 26 年 霜月 19 日');
  await page.getByRole('button', { name: '復原' }).click();
  await page.getByRole('button', { name: '復原' }).click();
  await expect(today).toHaveText('北境聯盟 26 年 霜月 12 日');
  const view = page.getByTestId('cal-view');
  await page.getByRole('button', { name: '下個月' }).click();
  await page.getByRole('button', { name: '下個月' }).click();
  await expect(view).toHaveText('北境聯盟 26 年 播種祭');
  const day = page.getByTestId('cal-day');
  await expect(day).toContainText('北境聯盟 26 年 播種祭，49 天後');
  await page.getByRole('button', { name: '回到今天' }).click();
  await expect(view).toHaveText('北境聯盟 26 年 霜月');
  await page.getByRole('button', { name: '上個月' }).click();
  await expect(view).toHaveText('北境聯盟 25 年 長夜月');
  expect(errors).toEqual([]);
});

test('點一天加事件；把月份搬走，事件跟著那個月', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('button', { name: '霜月 20 日' }).click();
  const day = page.getByTestId('cal-day');
  await expect(day).toContainText('8 天後');
  await day.getByRole('button', { name: '在這天加事件' }).click();
  await page.getByTestId('cal-event-name').fill('抵達港口');
  await expect(day).toContainText('抵達港口');
  await tab(page, '曆法');
  /* 霜月往下移一格 */
  await page.getByTestId('cal-months').getByText('1. 霜月').click();
  await page.keyboard.press('Alt+ArrowDown');
  await expect(page.getByTestId('cal-months')).toContainText('2. 霜月');
  await tab(page, '事件');
  await expect(page.getByTestId('cal-events')).toContainText('512 年 霜月 20 日');
  await tab(page, '今天');
  await expect(page.getByTestId('cal-today')).toHaveText('北境聯盟 26 年 霜月 12 日');
  expect(errors).toEqual([]);
});

test('整年 ZIP：玩家版沒有主持人的事件；套別的起點', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '畫出只給主持人看的事件' }).click();
  await page.getByRole('radio', { name: 'SVG', exact: true }).click();
  const file = await download(page, () =>
    page.getByRole('button', { name: /整年每個月一張/ }).click(),
  );
  const zip = unzipSync(new Uint8Array(await readFile(await file.path())));
  expect(Object.keys(zip)).toHaveLength(15);
  const all = Object.values(zip)
    .map((v) => strFromU8(v))
    .join('');
  expect(all).toContain('商隊失蹤');
  expect(all).not.toContain('儀式完成');
  await tab(page, '曆法');
  await page.getByTestId('cal-preset').click();
  await page.getByRole('option', { name: /和地球一樣/ }).click();
  await expect(page.getByTestId('cal-length')).toHaveText('平年 365 天，閏年 366 天。');
  await expect(page.getByTestId('cal-months')).toContainText('2. 二月');
  await page.getByRole('radio', { name: '年曆' }).click();
  await expect(page.getByTestId('cal-view')).toHaveText('北境聯盟 26 年');
  await page.getByRole('button', { name: '下一年' }).click();
  await expect(page.getByTestId('cal-view')).toHaveText('北境聯盟 27 年');
  expect(errors).toEqual([]);
});

visualTests(ID);
