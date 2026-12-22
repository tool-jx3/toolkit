/** 聲音頻譜謎題：換字會重算、下載的聲音裡真的看得到圖、玩家的 HTML、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { download, openTool, visualTests } from './docToolHelpers';

const ID = 'spectro-puzzle';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const ready = (page: Page) =>
  expect(page.getByTestId('spectro-canvas')).toHaveAttribute('data-busy', 'false', {
    timeout: 30_000,
  });
const pixels = (page: Page) =>
  page.getByTestId('spectro-canvas').evaluate((e) => (e as HTMLCanvasElement).toDataURL());

/** 某個頻率在某一段時間裡的大小（Goertzel） */
function power(x: Int16Array, rate: number, from: number, hz: number): number {
  const n = 2048;
  const w = 2 * Math.cos((2 * Math.PI * hz) / rate);
  let [a, b] = [0, 0];
  const s = Math.round(from * rate);
  for (let i = 0; i < n; i++) [a, b] = [(x[s + i] ?? 0) + w * a - b, a];
  return Math.sqrt(a * a + b * b - w * a * b);
}

test('換字會重算；WAV 裡圖的頻率有聲音、圖以外很安靜', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, ID);
  await ready(page);
  const before = await pixels(page);
  await page.getByRole('radio', { name: '圖案', exact: true }).click();
  await expect.poll(() => pixels(page), { timeout: 30_000 }).not.toBe(before);
  await ready(page);
  await expect(page.getByTestId('spectro-status')).toContainText('看得很清楚');
  await tab(page, '聲音');
  await page.getByRole('radio', { name: '沒有', exact: true }).click();
  await tab(page, '給玩家');
  await page.getByRole('radio', { name: 'WAV' }).click();
  await ready(page);
  await page.waitForTimeout(400);
  await ready(page);
  const file = await download(page, () => page.getByTestId('spectro-download').click());
  expect(file.suggestedFilename()).toMatch(/\.wav$/);
  const buf = await readFile(await file.path());
  const rate = buf.readUInt32LE(24);
  const x = new Int16Array(
    buf.buffer.slice(buf.byteOffset + 44, buf.byteOffset + buf.length - (buf.length % 2)),
  );
  const total = x.length / rate;
  const grid = (hz: number) => {
    let m = 0;
    for (let t = 0; t < total - 0.1; t += 0.1) m = Math.max(m, power(x, rate, t, hz));
    return m;
  };
  /* 預設的頻率範圍中間有圖；範圍外（1000 Hz）沒有 */
  expect(Math.max(...[5000, 5400, 5800, 6200, 6600].map(grid))).toBeGreaterThan(grid(1000) * 20);
  expect(errors).toEqual([]);
});

test('玩家的 HTML：打開頻譜圖就看得到', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '給玩家');
  await page.getByTestId('spectro-html').click();
  const save = page.getByTestId('spectro-html-dialog').getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 40_000 });
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  expect(html).toContain('data:audio/mpeg');
  expect(html).not.toContain('別開地下室');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeHidden();
  await page.getByRole('button', { name: /頻譜圖/ }).click();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await expect
    .poll(
      () =>
        canvas.evaluate((e) => {
          const c = e as HTMLCanvasElement;
          const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
          let bright = 0;
          for (let i = 0; i < px.length; i += 4) if (px[i]! > 200) bright++;
          return bright / (px.length / 4);
        }),
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0.03);
  expect(errors).toEqual([]);
});

visualTests(ID, ready);
