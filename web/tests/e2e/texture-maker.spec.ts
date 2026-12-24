/** 材質底紋：換材質、弄舊、鋪開看、3D 用的貼圖打包、自己的照片、立體看 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'texture-maker';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const see = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio', { name }).click();
const print = (page: Page) => canvasPrint(page, 'texture-canvas');
/** 圖不再變了才算畫好 */
const settled = async (page: Page) => {
  let last = '';
  await expect
    .poll(
      async () => {
        const p = await print(page);
        const same = p === last;
        last = p;
        return same;
      },
      { intervals: [300], timeout: 20_000 },
    )
    .toBe(true);
  return last;
};

test('換現成的、換一張、弄舊都會重畫', async ({ page }) => {
  const errors = await openTool(page, ID);
  let last = await settled(page);
  const changed = async () => {
    await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(last);
    last = await settled(page);
  };
  await page.getByRole('radiogroup', { name: '現成的' }).getByRole('radio').nth(3).click();
  await changed();
  await page.getByTestId('texture-next').click();
  await changed();
  await tab(page, '老舊');
  await page.getByRole('slider', { name: '青苔', exact: true }).press('End');
  await changed();
  await see(page, '鋪開看');
  await changed();
  expect(errors).toEqual([]);
});

test('整套貼圖打包：八張、大小照設定、檔名是 3D 軟體看得懂的', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page);
  await see(page, '3D 用的貼圖');
  await tab(page, '匯出');
  await page.getByRole('radio', { name: '256', exact: true }).click();
  const zip = await download(page, () => page.getByRole('button', { name: /ZIP/ }).click());
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  const names = Object.keys(files);
  for (const n of ['basecolor', 'normal', 'roughness', 'ao', 'height'])
    expect(
      names.some((v) => v.includes(n)),
      n,
    ).toBe(true);
  for (const f of Object.values(files)) {
    const b = Buffer.from(f);
    expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([256, 256]);
  }
  expect(errors).toEqual([]);
});

test('放自己的照片：四邊接起來；立體看得到動畫', async ({ page }) => {
  const errors = await openTool(page, ID);
  const first = await settled(page);
  const photo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 120;
    const x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 160, 0);
    g.addColorStop(0, '#5a3a20');
    g.addColorStop(1, '#e8c090');
    x.fillStyle = g;
    x.fillRect(0, 0, 160, 120);
    x.fillStyle = '#40302880';
    for (let i = 0; i < 60; i++) x.fillRect((i * 37) % 160, (i * 53) % 120, 9, 5);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page.getByRole('button', { name: '自己的圖', exact: true }).click();
  await page
    .getByRole('tabpanel', { name: '材質' })
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '牆.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64'),
    });
  await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(first);
  await expect(page.getByRole('slider', { name: '邊緣疊多寬' })).toBeVisible();
  await see(page, '立體看');
  await expect(page.getByTestId('texture-motion')).toBeVisible();
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await expect(page.getByTestId('texture-below')).toContainText('四邊接得起來', {
    timeout: 20_000,
  });
  await settled(page);
});
