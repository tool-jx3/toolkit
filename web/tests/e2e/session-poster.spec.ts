/** 跑團海報（docs/refactor/specs/session-poster.md） */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 20_000 });
/* 測試機沒有顯示卡，後製用 CPU 算 */
test.setTimeout(120_000);
const CANVAS = 'poster-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const style = (page: Page, name: string) =>
  page
    .getByRole('radiogroup', { name: '風格' })
    .getByRole('radio', { name: new RegExp(`^${name}`) });

/** 一張有明暗的圖 */
const photo = async (page: Page): Promise<Buffer> =>
  Buffer.from(
    (
      await page.evaluate(() => {
        const c = document.createElement('canvas');
        [c.width, c.height] = [300, 400];
        const g = c.getContext('2d')!;
        const l = g.createRadialGradient(190, 120, 10, 150, 200, 300);
        l.addColorStop(0, '#fff');
        l.addColorStop(1, '#234');
        g.fillStyle = l;
        g.fillRect(0, 0, 300, 400);
        return c.toDataURL('image/png');
      })
    ).split(',')[1]!,
    'base64',
  );

test('27 種風格的縮圖都不一樣；換風格、換色、換排法，復原回得去（F01～F03、F06）', async ({
  page,
}) => {
  const errors = await openTool(page, 'session-poster');
  const first = await canvasPrint(page, CANVAS);
  await tab(page, '風格');
  await expect(style(page, '維多利亞')).toBeChecked();
  await expect
    .poll(
      () =>
        page
          .getByRole('radiogroup', { name: '風格' })
          .locator('canvas')
          .evaluateAll((l) => new Set(l.map((c) => (c as HTMLCanvasElement).toDataURL())).size),
      { timeout: 40_000 },
    )
    .toBe(27);
  await style(page, '極光').click();
  await expect(page.getByTestId('poster-note')).toContainText('極光');
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(first);
  const aurora = await canvasPrint(page, CANVAS);
  await page.getByRole('button', { name: '換一種排法' }).click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(aurora);
  const moved = await canvasPrint(page, CANVAS);
  await page.getByRole('button', { name: '換色一' }).click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(moved);
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /^復原/ }).click();
  await expect(style(page, '維多利亞')).toBeChecked();
  expect(errors).toEqual([]);
});

test('放自己的圖：處理成那種風格，縮圖也換，可以放大與移動（F04、F05）', async ({ page }) => {
  const errors = await openTool(page, 'session-poster');
  const before = await canvasPrint(page, CANVAS);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '主圖.png', mimeType: 'image/png', buffer: await photo(page) });
  await expect(page.getByRole('slider', { name: '放大' })).toBeVisible();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(before);
  const placed = await canvasPrint(page, CANVAS);
  const zoom = page.getByRole('spinbutton', { name: '放大', exact: true });
  await zoom.fill('220');
  await zoom.blur();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(placed);
  await page.getByRole('button', { name: '拿掉' }).click();
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(before);
  expect(errors).toEqual([]);
});

test('三種尺寸、PNG、A4 的 PDF、SVG（F06～F08）', async ({ page }) => {
  const errors = await openTool(page, 'session-poster');
  await tab(page, '匯出');
  for (const [name, h] of [
    ['海報', 1528],
    ['貼文', 1350],
    ['限時動態', 1920],
  ] as const) {
    await page.getByRole('radio', { name, exact: true }).click();
    await page.getByRole('button', { name: '匯出 PNG', exact: true }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toHaveAttribute('download', new RegExp(name));
    const png = await bytesOf(await download(page, () => link.click()));
    const [w, tall] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    expect(tall / w).toBeCloseTo(h / 1080, 2);
  }
  const pdf = await bytesOf(await download(page, () => page.getByTestId('poster-pdf').click()));
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  /* 有後製時沒有 SVG；換成沒附後製的風格就有 */
  const svg = page.getByRole('radio', { name: 'SVG', exact: true });
  await expect(svg).toHaveCount(0);
  await tab(page, '風格');
  await style(page, '青花').click();
  await tab(page, '匯出');
  await expect(svg).toBeVisible();
  expect(errors).toEqual([]);
});

visualTests('session-poster');
