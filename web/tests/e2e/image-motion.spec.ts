/** 圖片動態產生器：選了真的有變、自己的圖與背面、畫面不會被切、文字、存出來的動圖、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'image-motion';
const CANVAS = 'motion-canvas';
test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true }).first();
  await f.fill(String(value));
  await f.blur();
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, CANVAS);
  await act();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(before);
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const line = page.getByRole('slider', { name: '時間軸' });
  const b = (await line.boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
const size = (page: Page) =>
  page.getByTestId(CANVAS).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    return [c.width, c.height] as [number, number];
  });
/** 畫布中間的顏色 */
const middle = (page: Page) =>
  page.getByTestId(CANVAS).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    return [...c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data];
  });
/** 一張單色的圖放進第 n 個上傳欄 */
async function upload(page: Page, nth: number, color: string) {
  const data = await page.evaluate((fill) => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 160;
    const g = c.getContext('2d')!;
    g.fillStyle = fill;
    g.fillRect(0, 0, 240, 160);
    return c.toDataURL('image/png').split(',')[1]!;
  }, color);
  await page
    .locator('input[type=file]')
    .nth(nth)
    .setInputFiles({
      name: '卡片.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    });
}

test('動作與效果：疊好幾個、各自調、換順序、關掉、拿掉；可以復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0.3);
  await tab(page, '動作');
  await changes(page, () => button(page, '鐘擺').click());
  await expect(button(page, '鐘擺')).toHaveAttribute('aria-pressed', 'true');
  const card = page.getByRole('group', { name: '鐘擺' });
  const amount = card.getByRole('spinbutton', { name: '幅度' });
  await changes(page, async () => {
    await amount.fill('60');
    await amount.blur();
  });
  await nextStep(page);
  await changes(page, () => button(page, '拿掉「鐘擺」').click());
  await changes(page, () => page.getByRole('button', { name: '復原' }).click());
  await expect(card).toBeVisible();

  await tab(page, '效果');
  await changes(page, () => button(page, '描邊').click());
  await changes(page, () => button(page, '像素化').click());
  await changes(page, () => button(page, '「像素化」往前').click());
  await changes(page, () => page.getByRole('switch', { name: '打開「描邊」' }).click());
  await changes(page, () => button(page, '全部拿掉').click());
  await expect(page.getByText('還沒有效果。')).toBeVisible();
  expect(errors).toEqual([]);
});

test('登場與退場：開頭與結尾是空的；只有一邊時可以把尾巴接回開頭', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '登場');
  await changes(page, () => radio(page, '從火中出現'));
  await tab(page, '圖片');
  const join = page.getByRole('switch', { name: '把尾巴接回開頭' });
  await expect(join).toBeChecked();
  await tab(page, '退場');
  await radio(page, '化成沙');
  await tab(page, '圖片');
  await expect(join).toHaveCount(0);
  const ink = () =>
    page.getByTestId(CANVAS).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]! > 20) n++;
      return n;
    });
  await stopAt(page, 0.5);
  await expect.poll(ink).toBeGreaterThan(1000);
  await button(page, '回到開頭').click();
  await expect.poll(ink).toBe(0);
  expect(errors).toEqual([]);
});

test('自己的圖：翻面時換成背面的圖；沒放圖時先用內建圖案示範', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0);
  await radio(page, '自己的圖');
  await expect(page.getByText('還沒放圖，先用內建圖案示範。')).toBeVisible();
  await expect(page.getByText('背面的圖', { exact: true })).toHaveCount(0);
  await upload(page, 0, '#d02020');
  await expect(page.getByText('還沒放圖，先用內建圖案示範。')).toHaveCount(0);
  await tab(page, '動作');
  await button(page, '全部拿掉').click();
  await button(page, '硬幣翻轉').click();
  await tab(page, '效果');
  await button(page, '全部拿掉').click();
  await tab(page, '圖片');
  await upload(page, 1, '#2040d0');
  await stopAt(page, 0.5);
  await expect.poll(async () => (await middle(page))[2]).toBeGreaterThan(180);
  await button(page, '回到開頭').click();
  await expect.poll(async () => (await middle(page))[0]).toBeGreaterThan(180);
  expect(errors).toEqual([]);
});

test('畫面大小：自動留邊會變大；固定大小時提醒會被切掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  const warn = page.getByText('有東西會超出畫面、被切掉。');
  const [, before] = await size(page);
  await tab(page, '動作');
  await setNumber(page, '幅度', 50);
  await expect.poll(async () => (await size(page))[1]).toBeGreaterThan(before + 200);
  await expect(warn).toHaveCount(0);
  await tab(page, '圖片');
  await radio(page, '自訂');
  await expect.poll(() => size(page)).toEqual([640, 640]);
  await expect(warn).toBeVisible();
  await setNumber(page, '圖的長邊', 160);
  await expect(warn).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('文字與現成的組合：組合不會動到字；只有文字也可以', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0.4);
  const [, before] = await size(page);
  await tab(page, '文字');
  await page.getByTestId('motion-text').fill('獲得道具！\n生鏽的鑰匙');
  await expect.poll(async () => (await size(page))[1]).toBeGreaterThan(before + 60);
  await changes(page, () => radio(page, '疊在中間'));
  await tab(page, '圖片');
  for (const name of ['發光的聖物', '壞掉的畫面', '燒成灰'])
    await changes(page, () => radio(page, name));
  await expect(page.getByRole('radio', { name: '只播一次' })).toBeChecked();
  await changes(page, () => radio(page, '只有文字'));
  await tab(page, '文字');
  await expect(page.getByTestId('motion-text')).toHaveValue('獲得道具！\n生鏽的鑰匙');
  await page.getByTestId('motion-text').fill('');
  await expect(page.getByText('還沒寫字。')).toBeVisible();
  expect(errors).toEqual([]);
});

test('自訂移動：在小地圖上加點、拖曳、拿掉，換走法；轉動的中心', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0.3);
  await tab(page, '動作');
  await changes(page, () => button(page, '自訂移動').click());
  const bend = page.getByRole('button', { name: '第 1 個轉折點' });
  await changes(page, () => button(page, '加轉折點').click());
  await expect(bend).toHaveAttribute('aria-pressed', 'true');
  await changes(page, async () => {
    const b = (await bend.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + 50, b.y - 40, { steps: 4 });
    await page.mouse.up();
  });
  await changes(page, () => radio(page, '朝前進的方向'));
  await changes(page, () => radio(page, '繞一圈'));
  await changes(page, () => button(page, '拿掉選到的點').click());
  await expect(bend).toHaveCount(0);
  await expect(button(page, '拿掉選到的點')).toBeDisabled();

  await expect(page.getByText('轉動的中心')).toHaveCount(0);
  await button(page, '左右搖晃').click();
  await changes(page, () => radio(page, '上面'));
  expect(errors).toEqual([]);
});

test('效果用在哪一段；登場的圖案與顏色；背景與位置', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '效果');
  await changes(page, () => button(page, '描邊').click());
  await expect(page.getByText('用在哪一段')).toHaveCount(0);
  await tab(page, '登場');
  await radio(page, '圖案聚攏');
  await stopAt(page, 0.1);
  await changes(page, async () => {
    await page.getByRole('textbox', { name: '顏色' }).fill('#00ff00');
    await page.getByRole('textbox', { name: '顏色' }).blur();
  });
  await expect(page.getByRole('switch', { name: '登場時動作繼續' })).toBeChecked();
  await tab(page, '效果');
  const part = page.getByRole('group', { name: '「描邊」用在哪一段' });
  const chip = (name: string) => part.getByRole('button', { name, exact: true });
  await stopAt(page, 0.6);
  await chip('登場').click();
  await changes(page, () => chip('動作').click());
  await chip('退場').click();
  await expect(chip('退場')).toHaveAttribute('aria-pressed', 'true');

  await tab(page, '圖片');
  await radio(page, '單色');
  const corner = () =>
    page.getByTestId(CANVAS).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      return [...c.getContext('2d')!.getImageData(2, 2, 1, 1).data];
    });
  await expect.poll(corner).toEqual([27, 36, 48, 255]);
  await radio(page, '自訂');
  await changes(page, () => setNumber(page, '圖往右移', 20));
  expect(errors).toEqual([]);
});

test('我的組合：存起來、換掉、套用回來，重新整理還在；刪掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0.3);
  await tab(page, '動作');
  await button(page, '全部拿掉').click();
  await button(page, '鐘擺').click();
  await tab(page, '圖片');
  await button(page, '存下現在的組合').click();
  const name = page.getByRole('textbox', { name: /名稱/ }).first();
  await expect(name).toHaveValue('鐘擺');
  await name.fill('我的懷錶');
  await radio(page, '轉動的硬幣');
  await button(page, '套用「我的懷錶」').click();
  await tab(page, '動作');
  await expect(page.getByRole('group', { name: '鐘擺' })).toBeVisible();
  await page.waitForTimeout(700);
  await page.reload();
  await expect(button(page, '套用「我的懷錶」')).toBeVisible();
  await page.getByRole('button', { name: /刪除.*我的懷錶/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
  await expect(page.getByText('還沒有存過。')).toBeVisible();
  expect(errors).toEqual([]);
});

test('檔案上限：超過時自動調整到放得進去', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, ID);
  await radio(page, '發光的聖物');
  await setNumber(page, '動作的長度', 2);
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '檔案上限' }).click();
  await page.getByRole('option', { name: '1 MB', exact: true }).click();
  const apng = await save(page, 'APNG');
  expect(apng.length).toBeLessThanOrEqual(1_000_000);
  expect(apng.indexOf('acTL')).toBeGreaterThan(0);
  await expect(page.getByTestId('export-result').getByText('自動調整')).toBeVisible();
  expect(errors).toEqual([]);
});

async function save(page: Page, format: string): Promise<Buffer> {
  await radio(page, format);
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  return bytesOf(await download(page, () => link.click()));
}
test('匯出 APNG、WebP、GIF、PNG：會動、播幾次照設定', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, ID);
  await setNumber(page, '圖的長邊', 160);
  await setNumber(page, '動作的長度', 1);
  await tab(page, '匯出');
  const apng = await save(page, 'APNG');
  const at = apng.indexOf('acTL');
  expect(at).toBeGreaterThan(0);
  expect(apng.readUInt32BE(at + 4)).toBeGreaterThan(5);
  expect(apng.readUInt32BE(at + 8)).toBe(0);
  /* 減到 256 色也留著透明度 */
  expect(apng.indexOf('tRNS')).toBeGreaterThan(0);
  const webp = await save(page, 'WebP');
  expect(webp.subarray(8, 12).toString()).toBe('WEBP');
  expect(webp.indexOf('ANIM')).toBeGreaterThan(0);
  expect((await save(page, 'GIF')).subarray(0, 6).toString()).toBe('GIF89a');
  const png = await save(page, 'PNG');
  expect(png.indexOf('acTL')).toBe(-1);
  expect((await save(page, '連番 PNG')).subarray(0, 2).toString()).toBe('PK');

  await tab(page, '圖片');
  await radio(page, '只播一次');
  await tab(page, '匯出');
  const once = await save(page, 'APNG');
  expect(once.readUInt32BE(once.indexOf('acTL') + 8)).toBe(1);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await stopAt(page, 0);
  await button(page, '回到開頭').click();
  await page.mouse.move(0, 0);
});
