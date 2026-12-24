/** 模擬畫像：五種畫法、零件與滑桿、隨機、目擊者、三種畫像單 */
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, openTool, visualTests } from './docToolHelpers';

const ID = 'photofit';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const print = (page: Page) => canvasPrint(page, 'fit-canvas');
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await print(page);
  await act();
  await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(before);
}
const seen = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '預覽', exact: true })
    .getByRole('radio', { name, exact: true });

test('畫法、零件、滑桿、特徵都會重畫；隨機一張臉可以復原', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, ID);
  for (const style of ['炭筆', '鋼筆', '電腦合成', '條狀拼臉', '鉛筆'])
    await changes(page, () => page.getByRole('radio', { name: style, exact: true }).click());
  await changes(page, () => page.getByRole('slider', { name: '臉寬' }).press('End'));
  await tab(page, '五官');
  await changes(page, () => page.getByRole('radio', { name: '圓眼' }).click());
  await tab(page, '髮型和穿戴');
  await changes(page, () => page.getByRole('radio', { name: '爆炸捲' }).click());
  await changes(page, () => page.getByRole('checkbox', { name: '臉頰的長疤' }).click());
  await tab(page, '臉');
  const mine = await print(page);
  await changes(page, () => page.getByTestId('fit-random').click());
  await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(() => print(page), { timeout: 20_000 }).toBe(mine);
  expect(errors).toEqual([]);
});

test('目擊者：記得 100% 沒有記錯，證詞可以自己寫', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '目擊者');
  await expect(seen(page, '目擊者')).toBeChecked();
  await expect(page.getByTestId('fit-wrong-1')).not.toContainText('都沒有記錯');
  await changes(page, () => page.getByRole('slider', { name: '記得多準' }).first().press('End'));
  await expect(page.getByTestId('fit-wrong-0')).toHaveText('都沒有記錯');
  await changes(page, () => page.getByLabel('證詞').first().fill('我什麼都沒看到。'));
  await tab(page, '匯出');
  await expect(page.getByRole('textbox', { name: '三個人的證詞' })).toHaveValue(/我什麼都沒看到。/);
  expect(errors).toEqual([]);
});

test('畫像單：三種樣子、改標題、關掉蓋章', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '畫像單');
  await expect(seen(page, '畫像單')).toBeChecked();
  await changes(page, () => page.getByRole('switch', { name: '蓋章' }).click());
  await changes(page, () => page.getByRole('radio', { name: '懸賞' }).click());
  await changes(page, () => page.getByRole('textbox', { name: '標題' }).fill('通緝'));
  await changes(page, () => page.getByRole('radio', { name: '尋人啟事' }).click());
  await expect(page.getByRole('textbox', { name: '聯絡方式' })).toBeVisible();
  await changes(page, () => page.getByRole('switch', { name: '舊舊的紙' }).click());
  expect(errors).toEqual([]);
});

visualTests(ID);
