/** 鏡牢攻略查詢：找飾品、順著名字點下去、事件選項、合成計算、我的計畫、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { openTool, visualTests } from './docToolHelpers';

const ID = 'limbus-mirror';
const mode = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '要查什麼' })
    .getByRole('radio', { name, exact: true })
    .click();
const chip = (page: Page, group: string, name: string) =>
  page
    .getByRole('group', { name: group, exact: true })
    .getByRole('button', { name, exact: true })
    .click();
const detail = (page: Page) => page.getByTestId('detail');
const search = (page: Page) => page.getByLabel('找什麼');
const gifts = (page: Page) => page.locator('[data-gift]');

test('找飾品：打字、篩選；點開後順著名字點到卡包、事件，再回來', async ({ page }) => {
  const errors = await openTool(page, ID);
  await expect(page.getByText('486 個飾品')).toBeVisible();
  await search(page).fill('Soothe the Dead');
  await expect(gifts(page)).toHaveCount(1);
  await gifts(page).first().click();
  await expect(page.getByRole('dialog', { name: '鎮魂' })).toBeVisible();
  await detail(page)
    .getByRole('button', { name: /塵歸塵/ })
    .first()
    .click();
  await expect(page.getByRole('dialog', { name: '塵歸塵' })).toBeVisible();
  await detail(page).getByRole('button', { name: '湧來的灰燼' }).click();
  await expect(page.getByRole('dialog', { name: /湧來的灰燼/ })).toContainText('目標值 8');
  await page.getByRole('button', { name: '回上一個' }).click();
  await expect(page.getByRole('dialog', { name: '塵歸塵' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await search(page).fill('');
  await chip(page, '關鍵字', '燒傷');
  await chip(page, '等級', '4 級');
  const some = await gifts(page).count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(30);
  await search(page).fill('不存在的飾品');
  await expect(page.getByText('找不到符合的')).toBeVisible();
  /* 站內查得到就好，沒有往外的連結 */
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('卡包與事件：每個選項的判定、成功、失敗', async ({ page }) => {
  const errors = await openTool(page, ID);
  await mode(page, '卡包');
  await search(page).fill('黑檀胸針');
  await expect(page.locator('[data-pack]')).toHaveCount(1);
  await page.locator('[data-pack]').click();
  await expect(detail(page)).toContainText('弱點');
  await expect(detail(page)).toContainText('會遇到的一般事件');
  await page.keyboard.press('Escape');

  await mode(page, '事件');
  await search(page).fill('湧來的灰燼');
  const event = page.locator('[data-event]').first();
  await expect(event).toContainText('步入濃霧。');
  await expect(event).toContainText('成功');
  await expect(event).toContainText('失敗');
  await event.getByRole('button', { name: '塵歸塵' }).click();
  await expect(page.getByRole('dialog', { name: '塵歸塵' })).toBeVisible();
  await page.keyboard.press('Escape');
  /* 選了還有下一頁的，接在那個選項下面 */
  await search(page).fill('遇見義體收尾人');
  await expect(page.locator('[data-event]')).toHaveCount(1);
  await expect(page.locator('[data-event]')).toContainText('接著');
  expect(errors).toEqual([]);
});

test('合成計算', async ({ page }) => {
  const errors = await openTool(page, ID);
  await mode(page, '合成');
  const result = page.getByTestId('fusion-result');
  await expect(result).toContainText('會合成出 3 級');
  const first = page.getByRole('radiogroup', { name: '第 1 個材料' });
  await first.getByRole('radio', { name: '2 級' }).click();
  await expect(result).toContainText('會合成出 2 級');
  await page.getByRole('switch', { name: '在特殊商店' }).click();
  await expect(result).toContainText('會合成出 3 級');
  await page.getByRole('button', { name: '加一個材料' }).click();
  await expect(result).toContainText('90%');
  await search(page).fill('鎮魂');
  await expect(page.locator('[data-fusion]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('星之恩惠換級、苦難換層', async ({ page }) => {
  const errors = await openTool(page, ID);
  await mode(page, '恩惠與苦難');
  const star = page.locator('[data-grace="起始之星"]');
  await expect(star).toContainText('30 星芒');
  await page.getByRole('radio', { name: 'I', exact: true }).click();
  await expect(star).toContainText('10 星芒');
  const trials = page.getByTestId('trials');
  const before = await trials.textContent();
  await page.getByRole('button', { name: '打完第 2 層', exact: true }).click();
  await expect(trials).not.toHaveText(before ?? '');
  expect(errors).toEqual([]);
});

test('我的計畫：想要的、還要找的、選卡包、整理成文字，重新整理還在', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, ID);
  await search(page).fill('黑檀胸針');
  await gifts(page).first().click();
  await detail(page).getByRole('button', { name: '想要' }).click();
  await page.keyboard.press('Escape');
  await mode(page, '我的計畫');
  await expect(page.locator('[data-need]').first()).toContainText('身無所屬');
  await page.locator('[data-floor="1"]').getByRole('button', { name: '選卡包' }).click();
  const top = page.locator('[data-choice]').first();
  await expect(top).toContainText('身無所屬');
  await top.click();
  await expect(page.locator('[data-floor="1"]')).toContainText('身無所屬');
  await expect(page.locator('[data-floor]')).toHaveCount(5);
  await page.getByRole('radio', { name: '平行疊加', exact: true }).click();
  await expect(page.locator('[data-floor]')).toHaveCount(10);
  await page.getByRole('button', { name: '複製', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    '1. 身無所屬（黑檀胸針）',
  );
  await page.locator('[data-need]').first().getByRole('button', { name: '拿到了' }).click();
  await expect(page.getByText('都拿到了。')).toBeVisible();
  await expect(page.getByText(/已自動儲存/)).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-floor="1"]')).toContainText('身無所屬');
  await expect(page.getByText('都拿到了。')).toBeVisible();
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await mode(page, '事件');
  await search(page).fill('塵歸塵');
});
