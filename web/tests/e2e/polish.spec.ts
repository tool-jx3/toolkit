/** 後製（docs/refactor/specs/polish.md）：套用、縮圖、調整、復原與存檔、輸出，圖片、動畫與歌詞演出各一個工具 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, nextStep, openTool } from './docToolHelpers';

test.use({ actionTimeout: 20_000 });
/* 測試機沒有顯示卡，後製用 CPU 算 */
test.setTimeout(120_000);
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const look = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true }).first();
  await f.fill(String(value));
  await f.blur();
}
/** 最亮的一塊在哪裡（寬、高的 0～1） */
const brightest = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((e) => {
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    const g = c.getContext('2d')!;
    g.drawImage(e as HTMLCanvasElement, 0, 0, 12, 12);
    const d = g.getImageData(0, 0, 12, 12).data;
    let [best, at] = [-1, 0];
    for (let i = 0; i < 144; i++) {
      const v = d[i * 4]! + d[i * 4 + 1]! + d[i * 4 + 2]!;
      if (v > best) [best, at] = [v, i];
    }
    return { x: ((at % 12) + 0.5) / 12, y: (Math.floor(at / 12) + 0.5) / 12 };
  });
const pngSize = (b: Buffer) => [b.readUInt32BE(16), b.readUInt32BE(20)];

test('圖片：套用、縮圖、強度、光源、復原、重新整理、PNG（F01～F04、F08、F10）', async ({
  page,
}) => {
  const errors = await openTool(page, 'magic-gem');
  const CANVAS = 'gem-canvas';
  const plain = await canvasPrint(page, CANVAS);
  await tab(page, '後製');
  await expect(look(page, '沒有')).toBeChecked();
  const group = page.getByRole('radiogroup', { name: '後製風格' });
  await expect(group.getByRole('radio')).toHaveCount(15);
  await expect
    .poll(
      () =>
        group
          .locator('canvas')
          .evaluateAll((l) => new Set(l.map((c) => (c as HTMLCanvasElement).toDataURL())).size),
      { timeout: 40_000 },
    )
    .toBe(15);

  await look(page, '聖光').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(plain);
  await nextStep(page);
  await setNumber(page, '整體強度', 0);
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(plain);
  await nextStep(page);
  await setNumber(page, '整體強度', 100);
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(plain);

  await page.getByRole('button', { name: '光', exact: true }).click();
  await setNumber(page, '光源', 100);
  await setNumber(page, '光源左右', 5);
  await setNumber(page, '光源上下', 92);
  await expect
    .poll(async () => {
      const b = await brightest(page, CANVAS);
      return b.x < 0.25 && b.y > 0.75;
    })
    .toBe(true);

  await nextStep(page);
  const kept = await canvasPrint(page, CANVAS);
  await page.reload();
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(kept);

  await tab(page, '匯出');
  await expect(page.getByRole('radio', { name: 'SVG', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '匯出 PNG', exact: true }).click();
  const d = await download(page, () => page.getByRole('link', { name: '下載' }).click());
  const [w, h] = pngSize(await bytesOf(d));
  expect(Math.min(w!, h!)).toBeGreaterThan(300);

  await tab(page, '後製');
  await look(page, '沒有').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(plain);
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(kept);
  expect(errors).toEqual([]);
});

test('透明的圖：透明的地方還是透明（F09）', async ({ page }) => {
  await openTool(page, 'magic-wand');
  const CANVAS = 'wand-canvas';
  const corner = () =>
    page.getByTestId(CANVAS).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      return c.getContext('2d')!.getImageData(3, 3, 1, 1).data[3];
    });
  const plain = await canvasPrint(page, CANVAS);
  expect(await corner()).toBe(0);
  await tab(page, '後製');
  await look(page, '印刷').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(plain);
  expect(await corner()).toBe(0);
});

test('動畫：套用後換了畫面，轉一輪回到同一格（F08）', async ({ page }) => {
  const errors = await openTool(page, 'title-screen');
  const CANVAS = 'title-canvas';
  const stop = page.getByRole('button', { name: '暫停', exact: true });
  if (await stop.count()) await stop.click();
  await page.getByRole('button', { name: '回到開頭' }).click();
  const plain = await canvasPrint(page, CANVAS);
  await tab(page, '後製');
  await look(page, '深海光').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(plain);
  await look(page, '沒有').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(plain);
  expect(errors).toEqual([]);
});

test('歌詞演出：三種風格的畫面不同，後製可以加也可以拿掉（lyric-fx F84～F86）', async ({
  page,
}) => {
  const errors = await openTool(page, 'lyric-fx');
  const CANVAS = 'preview-canvas';
  const stop = page.getByRole('button', { name: '暫停', exact: true });
  if (await stop.count()) await stop.click();
  const line = page.getByRole('slider', { name: '時間軸' });
  const b = (await line.boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.3, b.y + b.height / 2);
  await tab(page, '風格');
  const shots = new Set([await canvasPrint(page, CANVAS)]);
  for (const name of ['星線連字', '聚光成句']) {
    await page.getByRole('combobox', { name: '風格', exact: true }).click();
    await page.getByRole('option', { name }).click();
    await expect.poll(async () => shots.has(await canvasPrint(page, CANVAS))).toBe(false);
    await page.waitForTimeout(400);
    shots.add(await canvasPrint(page, CANVAS));
  }
  expect(shots.size).toBe(3);
  const plain = await canvasPrint(page, CANVAS);
  await tab(page, '後製');
  await look(page, '夢境').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(plain);
  await look(page, '沒有').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).toBe(plain);
  expect(errors).toEqual([]);
});
