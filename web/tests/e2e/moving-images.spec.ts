/** 動圖放在時間軸上照樣動（2026-12-25）：動態圖形編排、角色 cut-in、劇本判定 cut-in */
import { expect, type Page, test } from '@playwright/test';
import { openTool } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
/** 60 × 80，紅、藍各 0.5 秒 */
const GIF = Buffer.from(
  'R0lGODlhPABQAIEAAP8AAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAMgAAACwAAAAAPABQAAAIcQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFixgzatzIsaPHjyBDihxJsqTJkyhTqlzJsqXLlzBjypxJs6bNmzhz6tzJs6fPn0CDCh1KtKjRo0iTKl3KtKnTp1CjSp1KtarVq1izat3KtavXr2DDvgwIACH5BAEyAAEALAAAAAA8AFAAgQAA/wAAAAAAAAAAAAhxAAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWLGDNq3Mixo8ePIEOKHEmypMmTKFOqXMmypcuXMGPKnEmzps2bOHPq3Mmzp8+fQIMKHUq0qNGjSJMqXcq0qdOnUKNKnUq1qtWrWLNq3cq1q9evYMO+DAgAOw==',
  'base64',
);
const file = { name: '紅藍.gif', mimeType: 'image/gif', buffer: GIF };
/** 畫布上紅的與藍的點數 */
const colors = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let [red, blue] = [0, 0];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]! < 200) continue;
      if (d[i]! > 200 && d[i + 1]! < 40 && d[i + 2]! < 40) red++;
      if (d[i + 2]! > 200 && d[i]! < 40 && d[i + 1]! < 40) blue++;
    }
    return { red, blue };
  });
const main = async (page: Page, id: string) => {
  const { red, blue } = await colors(page, id);
  return Math.max(red, blue) < 200 ? '' : red > blue ? '紅' : '藍';
};
/** 停在幾秒 */
async function seek(page: Page, seconds: number) {
  const stop = page.getByRole('button', { name: '暫停', exact: true });
  if (await stop.count()) await stop.click();
  const line = page.getByRole('slider', { name: '時間軸' });
  const max = Number(await line.getAttribute('aria-valuemax'));
  const b = (await line.boundingBox())!;
  await page.mouse.click(b.x + (b.width * seconds) / max, b.y + b.height / 2);
}

test('動態圖形編排：動圖照時間換格，速度與重播可以調', async ({ page }) => {
  const errors = await openTool(page, 'motion-layers');
  await page.getByRole('tab', { name: '圖層', exact: true }).click();
  const remove = page.getByRole('button', { name: /^刪掉「/ });
  while (await remove.count()) await remove.first().click();
  await page.getByRole('button', { name: '加圖片', exact: true }).click();
  await expect(page.getByRole('switch', { name: '播完從頭再播' })).toHaveCount(0);
  await page.locator('input[type=file][accept*="image"]').first().setInputFiles(file);
  const again = page.getByRole('switch', { name: '播完從頭再播' });
  await expect(again).toBeVisible();
  const id = 'motion-canvas';
  await seek(page, 1.2);
  await expect.poll(() => main(page, id)).toBe('紅');
  await seek(page, 1.7);
  await expect.poll(() => main(page, id)).toBe('藍');
  await again.click();
  await seek(page, 1.2);
  await expect.poll(() => main(page, id)).toBe('藍');
  /* 重新整理後還是會動 */
  await again.click();
  await page.waitForTimeout(900);
  await page.reload();
  await seek(page, 1.2);
  await expect.poll(() => main(page, id)).toBe('紅');
  await seek(page, 1.7);
  await expect.poll(() => main(page, id)).toBe('藍');
  expect(errors).toEqual([]);
});

test('立繪切入：動圖的立繪會動', async ({ page }) => {
  const errors = await openTool(page, 'char-cutin');
  await page.getByLabel('選擇檔案').first().setInputFiles(file);
  await expect(page.getByTestId('cast-row')).toHaveCount(1);
  const go = (t: number) =>
    page.evaluate(
      (v) =>
        (window as unknown as { __charCutin: { seek: (t: number) => void } }).__charCutin.seek(v),
      t,
    );
  const id = 'cutin-canvas';
  await go(0.75);
  await expect.poll(() => main(page, id)).toBe('藍');
  await go(1.2);
  await expect.poll(() => main(page, id)).toBe('紅');
  expect(errors).toEqual([]);
});

test('劇本判定 cut-in：圖片形狀裡的動圖會動', async ({ page }) => {
  const errors = await openTool(page, 'verdict-cutin');
  await page.getByRole('tab', { name: '外觀', exact: true }).click();
  await page.getByRole('radio', { name: '自己的圖', exact: true }).click();
  await page.locator('input[type=file][accept*="image"]').first().setInputFiles(file);
  const id = 'verdict-canvas';
  /* 圖上面有染色，比較兩個時間的紅藍比例 */
  const ratio = () =>
    page.getByTestId(id).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let [r, b] = [1, 1];
      for (let i = 0; i < d.length; i += 4) {
        r += d[i]!;
        b += d[i + 2]!;
      }
      return r / b;
    });
  await seek(page, 1.75);
  await page.waitForTimeout(300);
  const blue = await ratio();
  await seek(page, 1.25);
  await expect.poll(ratio).toBeGreaterThan(blue * 1.15);
  expect(errors).toEqual([]);
});
