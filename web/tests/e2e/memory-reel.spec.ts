/** 走馬燈影片：選照片跳到那一秒、放自己的圖、五種放映方式、彈幕、音樂檔、有聲音的 MP4 */
import { expect, type Page, test } from '@playwright/test';
import { encodeWav } from '../../src/core/audio/pcm';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'memory-reel';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const print = (page: Page) => canvasPrint(page, 'reel-motion');

test('照片與放映方式：改字幕、放圖、換方式、彈幕', async ({ page }) => {
  const errors = await openTool(page, ID);
  const list = page.getByTestId('reel-slides');
  await list.getByText('雪下了三天').click();
  const before = await print(page);
  await page.getByTestId('reel-text').fill('改過的字幕');
  await expect.poll(() => print(page)).not.toBe(before);
  const png = Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 300;
      c.height = 200;
      const x = c.getContext('2d')!;
      x.fillStyle = '#ff2200';
      x.fillRect(0, 0, 300, 200);
      return c.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
  await page
    .locator('input[type=file][multiple]')
    .first()
    .setInputFiles(
      ['a.png', 'b.png'].map((name) => ({ name, mimeType: 'image/png', buffer: png })),
    );
  /* 第一次放自己的照片時，範例會整組換掉 */
  await expect(page.getByTestId('reel-below')).toContainText('2 張');
  await tab(page, '放映');
  for (const mode of ['底片流過', '照片疊起來', '走馬燈', '記憶碎片']) {
    const old = await print(page);
    await page.getByRole('radio', { name: mode, exact: true }).click();
    await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(old);
  }
  await tab(page, '彈幕');
  const old = await print(page);
  await page.getByRole('switch', { name: '放彈幕' }).click();
  await expect.poll(() => print(page), { timeout: 15_000 }).not.toBe(old);
  expect(errors).toEqual([]);
});

test('短片存成 MP4：有畫面也有聲音 @serial', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await openTool(page, ID);
  /* 只留一張、沒有倒數與開頭結尾 */
  const remove = page.getByRole('button', { name: '刪掉選取的' });
  for (let i = 0; i < 5; i++) await remove.click();
  await tab(page, '放映');
  await page.getByRole('slider', { name: '一張停幾秒' }).press('Home');
  await page.getByRole('switch', { name: '放映前倒數 3、2、1' }).click();
  await tab(page, '文字');
  await page.getByRole('textbox', { name: '開頭的字' }).fill('');
  await page.getByRole('textbox', { name: '結尾的字' }).fill('');
  await tab(page, '音樂');
  await page.getByRole('radio', { name: '自己的音檔' }).click();
  const pcm = Float32Array.from({ length: 44100 * 2 }, (_, i) => Math.sin(i * 0.06) * 0.5);
  await page
    .locator('input[type=file][accept*=audio]')
    .first()
    .setInputFiles({
      name: '曲子.wav',
      mimeType: 'audio/wav',
      buffer: Buffer.from(encodeWav({ sampleRate: 44100, channels: [pcm] })),
    });
  await expect(page.getByTestId('reel-below')).toContainText(/1 張，1\.\d 秒.*有聲音/, {
    timeout: 20_000,
  });
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: /^50%/ }).click();
  await page.getByRole('button', { name: /匯出 MP4/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 120_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  const text = bytes.toString('latin1');
  expect(text.slice(4, 8)).toBe('ftyp');
  /* 影片與聲音各有一軌 */
  expect(text).toContain('vide');
  expect(text).toContain('soun');
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await page.getByTestId('reel-slides').getByText('妳說').click();
  await expect(page.getByTestId('reel-below')).toContainText('有聲音', { timeout: 60_000 });
});
