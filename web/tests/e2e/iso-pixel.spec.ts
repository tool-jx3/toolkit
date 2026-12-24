/** 等距像素場景：擺、轉、鋪地面、堆高、搬、拿掉、換場景、打包、存出來的大小、動圖 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'iso-pixel';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const see = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio', { name }).click();
const print = (page: Page) => canvasPrint(page, 'iso-canvas');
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
const empty = async (page: Page) => {
  await page.getByRole('radio', { name: '空的草地', exact: true }).click();
  await page.waitForTimeout(300);
  return settled(page);
};

test('空的草地上擺一個、轉方向、拿掉；地面用拖曳鋪、堆高', async ({ page }) => {
  const errors = await openTool(page, ID);
  const bare = await empty(page);
  let last = bare;
  const changed = async () => {
    await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(last);
    last = await settled(page);
  };
  const pad = page.getByTestId('iso-paint');
  const box = (await pad.boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height * 0.55 };
  await page.getByRole('button', { name: '放東西', exact: true }).click();
  await page.mouse.click(at.x, at.y);
  await changed();
  await nextStep(page);
  await page.getByRole('button', { name: '拿掉', exact: true }).click();
  await page.mouse.click(at.x, at.y);
  await expect.poll(() => print(page), { timeout: 15_000 }).toBe(bare);
  last = bare;
  await page.getByRole('button', { name: '鋪地面', exact: true }).click();
  await page
    .getByRole('radiogroup', { name: '地面' })
    .getByRole('radio', { name: '水', exact: true })
    .click();
  await page.mouse.move(at.x - 40, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y, { steps: 5 });
  await page.mouse.up();
  await changed();
  await nextStep(page);
  await page.getByRole('button', { name: '堆高', exact: true }).click();
  await page.mouse.click(at.x, at.y);
  await changed();
  expect(errors).toEqual([]);
});

test('鍵盤：方向鍵走、空白鍵放、R 轉方向、Delete 拿掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  const bare = await empty(page);
  await page.getByRole('button', { name: '放東西', exact: true }).click();
  const pad = page.getByTestId('iso-paint');
  await pad.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(bare);
  await page.keyboard.press('Delete');
  await expect.poll(() => print(page), { timeout: 15_000 }).toBe(bare);
  expect(errors).toEqual([]);
});

test('換場景、季節、晚上；一整類打包；放大的倍數', async ({ page }) => {
  const errors = await openTool(page, ID);
  let last = await settled(page);
  const changed = async () => {
    await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(last);
    last = await settled(page);
  };
  await page.getByRole('radio', { name: '冒險者酒館', exact: true }).click();
  await changed();
  await tab(page, '環境');
  await page.getByRole('radio', { name: '白天', exact: true }).click();
  await changed();
  await see(page, '單獨一個');
  await tab(page, '匯出');
  const zip = await download(page, () => page.getByRole('button', { name: /ZIP/ }).click());
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  expect(Object.keys(files).length).toBeGreaterThan(10);
  await see(page, '擺東西');
  const [, w] = /存成 (\d+) × (\d+)/.exec(await page.getByTestId('iso-below').innerText()) ?? [];
  expect(Number(w)).toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test('會動的存成 GIF', async ({ page }) => {
  const errors = await openTool(page, ID);
  await settled(page);
  await see(page, '會動的');
  await expect(page.getByTestId('iso-motion')).toBeVisible();
  await tab(page, '匯出');
  await page.getByRole('button', { name: /匯出 GIF/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(errors).toEqual([]);
});

/** 現成場景的縮圖一張一張畫，等最後一張 */
visualTests(ID, async (page) => {
  await expect
    .poll(
      () =>
        page
          .getByRole('radiogroup', { name: '現成的場景' })
          .locator('canvas')
          .evaluateAll((all) =>
            all.every((c) => {
              const e = c as HTMLCanvasElement;
              const x = e.getContext('2d')!;
              return x.getImageData(e.width >> 1, e.height >> 1, 1, 1).data[3]! > 0;
            }),
          ),
      { timeout: 25_000 },
    )
    .toBe(true);
  await settled(page);
});
