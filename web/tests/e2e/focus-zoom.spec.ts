/** 集中線放大動畫：示範、放圖、對準、現成的效果、文字、動圖與影片匯出、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'focus-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
/** 停在最後一格，畫面才不會一直變 */
async function rest(page: Page) {
  const pause = page.getByRole('button', { name: '暫停' });
  if (await pause.isVisible()) await pause.click();
}
/** 左邊紅、右邊藍，中間偏右有一塊黃 */
async function testImage(page: Page): Promise<Buffer> {
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [600, 400];
    const x = c.getContext('2d')!;
    x.fillStyle = '#c02020';
    x.fillRect(0, 0, 300, 400);
    x.fillStyle = '#2040c0';
    x.fillRect(300, 0, 300, 400);
    x.fillStyle = '#ffe040';
    x.fillRect(420, 80, 60, 60);
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1]!, 'base64');
}
const pixel = (page: Page, u: number, v: number) =>
  page.getByTestId(ID).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      return [
        ...c
          .getContext('2d')!
          .getImageData(Math.floor(c.width * u!), Math.floor(c.height * v!), 1, 1).data,
      ];
    },
    [u, v],
  );

test('放圖、點要放大的地方，拉近後那裡在中間', async ({ page }) => {
  const errors = await openTool(page, 'focus-zoom');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '圖.png', mimeType: 'image/png', buffer: await testImage(page) });
  await expect(page.getByText('圖.png（600 × 400）')).toBeVisible();
  /* 放了圖就換到「對準哪裡」：看到整張圖 */
  const aim = page.getByTestId('aim-layer');
  await expect(aim).toBeVisible();
  await expect
    .poll(async () => (await pixel(page, 0.75, 0.275)).slice(0, 3))
    .toEqual([255, 224, 64]);
  const box = (await aim.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.275);
  await expect(aim).toBeHidden();
  await rest(page);
  await tab(page, '拉近');
  /* 不拉近時在原本的地方，拉近到最後在畫面中間 */
  await tab(page, '集中線');
  await page.getByRole('radio', { name: '不要線' }).click();
  const bar = page.getByRole('slider', { name: '時間軸' });
  await bar.press('End');
  await expect.poll(async () => (await pixel(page, 0.5, 0.5)).slice(0, 3)).toEqual([255, 224, 64]);
  /* 鍵盤也能移動 */
  await radio(page, '對準哪裡');
  await aim.focus();
  await aim.press('ArrowLeft');
  await aim.press('Shift+ArrowDown');
  await expect(aim).toHaveAccessibleName(/左右 7[34]%、上下 3[23]%/);
  await aim.press('Enter');
  await expect(aim).toBeHidden();
  expect(errors).toEqual([]);
});

test('現成的效果、線、文字都會改畫面；自己打的字留著', async ({ page }) => {
  const errors = await openTool(page, 'focus-zoom');
  await rest(page);
  await page.getByRole('slider', { name: '時間軸' }).press('End');
  await changes(page, () =>
    page
      .getByRole('button', { name: /大失敗/ })
      .first()
      .click(),
  );
  await tab(page, '文字');
  const words = page.getByLabel('要放的字');
  await expect(words).toHaveValue('大失敗');
  await changes(page, () => words.fill('不可以'));
  await changes(page, () => radio(page, '右邊直書'));
  await tab(page, '集中線');
  for (const name of ['細線', '一束一束', '塗滿尖牙', '短針', '放射光束', '左右流線'])
    await changes(page, () => page.getByRole('radio', { name }).click());
  await tab(page, '圖片');
  await page
    .getByRole('button', { name: /大成功/ })
    .first()
    .click();
  await tab(page, '文字');
  await expect(words).toHaveValue('不可以');
  expect(errors).toEqual([]);
});

test('存 GIF、透明的 APNG', async ({ page }) => {
  const errors = await openTool(page, 'focus-zoom');
  await page.getByRole('radiogroup', { name: '底', exact: true }).getByText('透明').click();
  await page.getByLabel('長邊').fill('240');
  await page.getByLabel('長邊').press('Enter');
  await tab(page, '匯出');
  const save = async () => {
    await page.getByRole('button', { name: /^匯出 / }).click();
    const link = page.getByRole('link', { name: '下載' });
    await expect(link).toBeVisible({ timeout: 30_000 });
    return bytesOf(await download(page, () => link.click()));
  };
  const gif = await save();
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([240, 240]);
  await radio(page, 'APNG');
  const apng = await save();
  expect(apng.includes(Buffer.from('acTL'))).toBe(true);
  expect(errors).toEqual([]);
});

test('存影片：WebM 有聲音軌；沒有聲音時沒有', async ({ page }) => {
  const errors = await openTool(page, 'focus-zoom');
  await page.getByLabel('長邊').fill('240');
  await page.getByLabel('長邊').press('Enter');
  await tab(page, '匯出');
  await radio(page, '影片');
  await radio(page, 'WebM');
  await radio(page, '1 次');
  const save = async () => {
    await page.getByRole('button', { name: /^匯出 / }).click();
    const link = page.getByRole('link', { name: '下載' });
    await expect(link).toBeVisible({ timeout: 40_000 });
    return readFile(await (await download(page, () => link.click())).path());
  };
  const loud = await save();
  expect(loud.subarray(0, 4).toString('hex')).toBe('1a45dfa3');
  expect(loud.includes(Buffer.from('A_OPUS'))).toBe(true);
  await radio(page, '沒有');
  const quiet = await save();
  expect(quiet.includes(Buffer.from('A_OPUS'))).toBe(false);
  expect(errors).toEqual([]);
});

visualTests('focus-zoom', async (page) => {
  /* 示範的人是另外載的；停在拉近之後 */
  await expect(page.getByTestId(ID)).toBeVisible();
  await rest(page);
  await page.getByRole('slider', { name: '時間軸' }).press('End');
  await expect.poll(async () => (await pixel(page, 0.5, 0.35))[1]).toBeGreaterThan(150);
  await page.waitForTimeout(600);
});
