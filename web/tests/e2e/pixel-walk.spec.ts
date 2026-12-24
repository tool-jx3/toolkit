/** 像素角色動畫：挑角色、換零件、動作、存檔、連續圖的 ZIP、走來走去、自己的連續圖 */
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import {
  bytesOf,
  canvasPrint,
  download,
  nextStep,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const ID = 'pixel-walk';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const see = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio', { name }).click();
const print = (page: Page) => canvasPrint(page, 'pixel-walk-canvas');
const below = (page: Page) => page.getByTestId('pixel-walk-below');
const sheetSize = (page: Page) =>
  page
    .getByTestId('pixel-walk-canvas')
    .evaluate((c) => [(c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height]);
/** 做了這件事之後圖有變 */
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await print(page);
  await act();
  await expect.poll(() => print(page)).not.toBe(before);
}
/** 走來走去的畫布：有顏色的範圍（左、上、右） */
const extent = (page: Page, root: string) =>
  page.locator(`${root} canvas`).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
    let [left, top, right] = [c.width, c.height, 0];
    for (let i = 3; i < data.length; i += 4) {
      if (data[i]! < 200) continue;
      const x = ((i - 3) / 4) % c.width;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, Math.floor((i - 3) / 4 / c.width));
    }
    return { left, top, right };
  });

test('現成的角色、隨機、換零件與顏色', async ({ page }) => {
  const errors = await openTool(page, ID);
  await see(page, '連續圖');
  const samples = page.getByRole('region', { name: '現成的角色' }).or(page.locator('main'));
  await changes(page, () =>
    samples
      .first()
      .getByRole('button', { name: /黑森林的女巫/ })
      .first()
      .click(),
  );
  await expect(page.getByRole('textbox', { name: '名字' })).toHaveValue('黑森林的女巫');
  await nextStep(page);
  await changes(page, () => page.getByRole('button', { name: '隨機一個' }).click());
  await page.getByRole('button', { name: /^復原/ }).click();
  await tab(page, '外觀');
  await changes(page, () => page.getByRole('radio', { name: '蓋住一眼' }).click());
  await page.getByRole('combobox', { name: '換哪裡' }).click();
  await page.getByRole('option', { name: /帽子、頭飾/ }).click();
  await expect(page.getByText('帽子、頭飾', { exact: true })).toBeVisible();
  await changes(page, () =>
    page.getByRole('radiogroup', { name: '帽子、頭飾' }).getByRole('radio').first().click(),
  );
  await expect(page.getByText('帽子、頭飾', { exact: true })).toHaveCount(0);
  await changes(page, () => page.getByRole('radio', { name: '矮一點' }).click());
  expect(errors).toEqual([]);
});

test('動作、線條、好幾個人排成一排、存成動圖', async ({ page }) => {
  const errors = await openTool(page, ID);
  await see(page, '連續圖');
  await tab(page, '動作');
  await changes(page, () => page.getByRole('radio', { name: '倒下' }).click());
  await changes(page, () => page.getByRole('radio', { name: '4 格' }).click());
  await changes(page, () => page.getByRole('radio', { name: '左邊' }).click());
  await tab(page, '畫面');
  await changes(page, () => page.getByRole('radio', { name: '同色深框' }).click());
  await page.getByRole('slider', { name: '外圍再描一圈' }).press('End');
  await expect(page.getByText('那一圈的顏色')).toBeVisible();
  await see(page, '動畫');
  const width = async () => Number(/存成 (\d+) ×/.exec(await below(page).innerText())![1]);
  await page.getByRole('slider', { name: '動畫一點幾個像素' }).press('Home');
  await expect.poll(width).toBeLessThan(120);
  const one = await width();
  await tab(page, '角色');
  await page.getByRole('button', { name: '加一個人' }).click();
  await tab(page, '動作');
  await page.getByRole('switch', { name: '大家排成一排' }).click();
  await expect.poll(width).toBeGreaterThan(one + 30);
  await tab(page, '匯出');
  await page.getByRole('button', { name: /匯出 GIF/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(gif.readUInt16LE(6)).toBe(await width());
  expect(errors).toEqual([]);
});

test('連續圖的 ZIP 對得起來，放回來當自己的連續圖也會動', async ({ page }) => {
  const errors = await openTool(page, ID);
  await see(page, '連續圖');
  await tab(page, '畫面');
  await page.getByRole('combobox', { name: '排法' }).click();
  await page.getByRole('option', { name: '每個動作左右各一列' }).click();
  await expect(below(page)).toContainText('6 格 × 14 列');
  await page.getByRole('combobox', { name: '排法' }).click();
  await page.getByRole('option', { name: '左右各一列' }).first().click();
  await expect(below(page)).toHaveText('一格 64 × 64，6 格 × 2 列，共 384 × 128');
  expect(await sheetSize(page)).toEqual([384, 128]);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '也放一格一張的 PNG' }).click();
  const save = page.getByRole('button', { name: '連續圖＋說明（ZIP）' });
  const zip = unzipSync(new Uint8Array(await bytesOf(await download(page, () => save.click()))));
  expect(Object.keys(zip)).toHaveLength(2 + 12);
  const png = Buffer.from(zip['見習劍士.png']!);
  const info = JSON.parse(strFromU8(zip['見習劍士.json']!));
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([384, 128]);
  expect(info).toMatchObject({
    image: '見習劍士.png',
    frameWidth: 64,
    frameHeight: 64,
    columns: 6,
  });
  expect(info.rows).toHaveLength(2);
  const before = await print(page);

  await tab(page, '角色');
  const own = page.getByText('自己的連續圖', { exact: true }).first();
  const toggle = page.getByRole('switch', { name: '用自己的連續圖' });
  if (!(await toggle.isVisible())) await own.click();
  await toggle.click();
  await expect(below(page)).toContainText('還沒有放連續圖');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'walk.png', mimeType: 'image/png', buffer: png });
  await expect(below(page)).toHaveText('一格 64 × 64，6 格 × 2 列，共 384 × 128');
  await expect.poll(() => print(page)).toBe(before);
  await tab(page, '動作');
  await expect(page.getByRole('radio', { name: '攻擊' })).toHaveCount(0);
  await tab(page, '外觀');
  await expect(page.getByText(/用的是自己的連續圖/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('走來走去：會移動、點了會跳，匯出的網頁也一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '走動');
  await page.getByRole('combobox', { name: '走法' }).click();
  await page.getByRole('option', { name: '一直往右走' }).click();
  const app = '[data-testid=pixel-walk-play]';
  await expect(page.locator(`${app} canvas`)).toBeVisible();
  await expect.poll(async () => (await extent(page, app)).right).toBeGreaterThan(0);
  const from = (await extent(page, app)).left;
  await expect.poll(async () => (await extent(page, app)).left).toBeGreaterThan(from + 20);

  await page.getByRole('combobox', { name: '走法' }).click();
  await page.getByRole('option', { name: '站在原地' }).click();
  for (const name of ['跳', '揮手', '坐著'])
    await page
      .getByRole('group', { name: '停下來的時候做什麼' })
      .getByRole('button', { name, exact: true })
      .click();
  await page.waitForTimeout(600);
  const still = await extent(page, app);
  const box = (await page.locator(`${app} canvas`).boundingBox())!;
  await page.mouse.click(box.x + (still.left + still.right) / 2, box.y + still.top + 60);
  await expect
    .poll(async () => (await extent(page, app)).top, { intervals: [40] })
    .toBeLessThan(still.top - 12);

  await page.getByRole('combobox', { name: '走法' }).click();
  await page.getByRole('option', { name: '一直往右走' }).click();
  const html = await openPlayerHtml(page, 'pixel-walk-html');
  expect(html).not.toMatch(/<script[^>]+src=/);
  const size = page.viewportSize()!;
  await expect
    .poll(() => page.locator('canvas').evaluate((c) => (c as HTMLCanvasElement).height))
    .toBe(size.height);
  await expect.poll(async () => (await extent(page, 'body')).right).toBeGreaterThan(0);
  const start = (await extent(page, 'body')).left;
  await expect.poll(async () => (await extent(page, 'body')).left).toBeGreaterThan(start + 20);
  const clear = await page.evaluate(() =>
    [document.documentElement, document.body, document.querySelector('canvas')!.parentElement!].map(
      (e) => getComputedStyle(e).backgroundColor,
    ),
  );
  expect(new Set(clear)).toEqual(new Set(['rgba(0, 0, 0, 0)']));
  expect(errors).toEqual([]);
});

visualTests(ID, (page) => see(page, '連續圖'));
