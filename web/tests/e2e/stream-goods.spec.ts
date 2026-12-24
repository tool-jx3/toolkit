/** 直播小物：分頁帶著預覽換、改樣子與顏色、時間表、面板、提示動畫存 GIF、整套 ZIP、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'stream-goods';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const print = (page: Page) => canvasPrint(page, 'goods-canvas');
const size = (page: Page) =>
  page
    .getByTestId('goods-canvas')
    .evaluate((c) => [(c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height]);
const pngSize = (b: Uint8Array) => {
  const v = new DataView(b.buffer, b.byteOffset);
  return [v.getUint32(16), v.getUint32(20)];
};
/** 做一件事，等圖真的變了 */
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await print(page);
  await act();
  await expect.poll(() => print(page)).not.toBe(before);
}

test('樣子與時間表：換樣子、改主色再改回來、改字、關掉一天、下個星期、換大小', async ({ page }) => {
  const errors = await openTool(page, ID);
  await changes(page, () => page.getByRole('radio', { name: '星夜' }).click());
  await expect(page.getByRole('radio', { name: '星夜' })).toBeChecked();
  const plain = await print(page);
  await changes(page, () => page.getByRole('textbox', { name: '主色' }).first().fill('#33aa55'));
  await btn(page, '用風格本來的顏色').click();
  await expect.poll(() => print(page)).toBe(plain);

  await tab(page, '時間表');
  const monday = page.getByRole('group', { name: '週一 12/28' });
  await expect(monday.getByLabel('做什麼')).toHaveCount(0);
  await changes(page, () => monday.getByRole('switch', { name: '開台' }).click());
  await changes(page, () => monday.getByLabel('做什麼').fill('開箱新骰子'));
  await changes(page, () => page.getByTestId('goods-title').fill('年末直播週'));
  await changes(page, () => page.getByLabel('從哪一天開始').fill('2027-02-01'));
  await expect(page.getByRole('group', { name: '週日 2/7' })).toBeVisible();
  await btn(page, '下個星期').click();
  await expect(page.getByLabel('從哪一天開始')).not.toHaveValue('2027-02-01');
  const [w, h] = await size(page);
  expect(w! / h!).toBeCloseTo(16 / 9, 1);
  await page.getByRole('radio', { name: '直的 4:5' }).click();
  await expect.poll(async () => size(page).then(([a, b]) => a! / b!)).toBeCloseTo(0.8, 1);
  expect(errors).toEqual([]);
});

test('面板、提示、徽章：預覽跟著分頁換；提示動畫存成 GIF', async ({ page }) => {
  const errors = await openTool(page, ID);
  const view = (name: string) =>
    page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio', { name });
  await tab(page, '面板');
  await expect(view('資訊面板')).toBeChecked();
  await btn(page, '加一塊').click();
  await changes(page, () => page.getByRole('textbox', { name: '標題', exact: true }).fill('器材'));
  await tab(page, '徽章');
  await expect(view('訂閱徽章')).toBeChecked();
  await changes(page, () => page.getByRole('slider', { name: '有幾級' }).press('ArrowRight'));

  await tab(page, '提示');
  await expect(view('提示動畫')).toBeChecked();
  await expect(page.getByTestId('goods-motion')).toBeVisible();
  await page.getByRole('radio', { name: '揪團' }).click();
  await expect(page.getByTestId('goods-head')).toHaveValue('揪團來了！');
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  await btn(page, '匯出 GIF').first().click();
  const link = page.getByRole('link', { name: /下載/ }).first();
  await expect(link).toBeVisible({ timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString()).toBe('GIF89a');
  expect(errors).toEqual([]);
});

test('整套存成 ZIP：時間表、每塊面板、每級徽章三種大小', async ({ page }) => {
  await openTool(page, ID);
  await tab(page, '匯出');
  const file = await download(page, () =>
    page.getByRole('button', { name: /時間表、面板、徽章（ZIP）/ }).click(),
  );
  const zip = unzipSync(new Uint8Array(await bytesOf(file)));
  const names = Object.keys(zip);
  expect(names).toHaveLength(1 + 6 + 6 * 3);
  const one = (part: string) => zip[names.find((n) => n.includes(part))!]!;
  expect(pngSize(one('時間表'))).toEqual([3840, 2160]);
  expect(pngSize(one('面板-01-關於我'))).toEqual([640, 160]);
  expect(pngSize(one('徽章-1-剛加入-18'))).toEqual([18, 18]);
  expect(pngSize(one('-1 年-72'))).toEqual([72, 72]);
});

visualTests(ID);
