/** 可愛相框：套範本、換零件、放照片、中間是透明的、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { canvasPrint, openTool, visualTests } from './docToolHelpers';

const ID = 'frame-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const choose = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const open = async (page: Page, name: string) => {
  const b = page.getByRole('button', { name, exact: true });
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
};
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
/** 畫布上一點的顏色（位置是 0～1） */
const pixel = (page: Page, x: number, y: number) =>
  page.getByTestId(ID).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      return [
        ...c
          .getContext('2d')!
          .getImageData(Math.floor(c.width * u!), Math.floor(c.height * v!), 1, 1).data,
      ];
    },
    [x, y],
  );

test('範本、隨機、尺寸、配色', async ({ page }) => {
  const errors = await openTool(page, 'cute-frame');
  expect((await pixel(page, 0.5, 0.5))[3]).toBe(0);
  await changes(page, () => choose(page, '範本', '玫瑰庭園'));
  await expect(
    page
      .getByRole('radiogroup', { name: '範本', exact: true })
      .getByRole('radio', { checked: true }),
  ).toHaveAccessibleName('玫瑰庭園');
  await changes(page, () => page.getByTestId('frame-shuffle').click());
  await page.getByRole('combobox', { name: '圖片尺寸', exact: true }).click();
  await changes(page, () =>
    page
      .getByRole('option', { name: '自訂', exact: true })
      .click()
      .then(async () => {
        const f = page.getByRole('spinbutton', { name: '高', exact: true });
        await f.fill('800');
        await f.blur();
      }),
  );
  await expect(page.getByTestId('frame-below')).toContainText('1080 × 800 px');
  await page.getByRole('combobox', { name: '現成的配色', exact: true }).click();
  await changes(page, () => page.getByRole('option', { name: '黑玫瑰', exact: true }).click());
  expect(errors).toEqual([]);
});

test('裝飾：角落、邊線、中間、散落、底紙、描邊', async ({ page }) => {
  const errors = await openTool(page, 'cute-frame');
  await tab(page, '裝飾');
  await changes(page, () => choose(page, '角落的樣子', '枝葉'));
  await changes(page, () => choose(page, '角落的圖案', '貓咪'));
  await page.getByRole('combobox', { name: '邊線的樣子', exact: true }).click();
  await changes(page, () => page.getByRole('option', { name: '藤蔓', exact: true }).click());
  await changes(page, () => choose(page, '邊線的圖案', '玫瑰'));
  await open(page, '每邊的中間');
  await changes(page, () => page.getByRole('radio', { name: '大小三個', exact: true }).click());
  await changes(page, () => page.getByRole('radio', { name: '只有上面', exact: true }).click());
  await open(page, '散落的圖案');
  await changes(page, () => page.getByRole('switch', { name: '沿著邊散落', exact: true }).click());
  await changes(page, () => page.getByRole('button', { name: '換一種散法', exact: true }).click());
  await open(page, '底紙');
  expect((await pixel(page, 0.004, 0.3))[3]).toBe(0);
  await changes(page, () => page.getByRole('radio', { name: '格紋', exact: true }).click());
  expect((await pixel(page, 0.004, 0.3))[3]).toBe(255);
  expect((await pixel(page, 0.5, 0.5))[3]).toBe(0);
  await changes(page, () => page.getByRole('slider', { name: '外面描一圈邊' }).press('End'));
  expect(errors).toEqual([]);
});

test('放照片：套好的圖與只有相框；下面的字', async ({ page }) => {
  const errors = await openTool(page, 'cute-frame');
  await tab(page, '照片與文字');
  const photo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 200;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(0, 0, 300, 200);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '照片.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64'),
    });
  await expect.poll(() => pixel(page, 0.5, 0.5)).toEqual([32, 160, 64, 255]);
  await page.getByRole('radio', { name: '只有相框', exact: true }).click();
  await expect.poll(async () => (await pixel(page, 0.5, 0.5))[3]).toBe(0);
  await page.getByRole('radio', { name: '套上照片', exact: true }).click();
  await changes(page, () => page.getByRole('slider', { name: '放大', exact: true }).press('Home'));
  await changes(page, () => page.getByRole('radio', { name: '緞帶', exact: true }).click());
  await changes(page, () => page.getByTestId('frame-text').fill('生日快樂'));
  await changes(page, () => page.getByRole('radio', { name: '字和橫線', exact: true }).click());
  await page.getByRole('button', { name: '拿掉' }).click();
  await expect.poll(async () => (await pixel(page, 0.5, 0.5))[3]).toBe(0);
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('cute-frame');
});
