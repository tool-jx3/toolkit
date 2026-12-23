/** 扁平風頭像（復原、專案檔、四種圖檔在 docTools.spec.ts） */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
/** 預覽上某一點的顏色（圖的座標，0～900） */
const pixel = (page: Page, x: number, y: number): Promise<number[]> =>
  page.getByTestId('avatar-canvas').evaluate(
    (el, [px, py]) => {
      const c = el as HTMLCanvasElement;
      const k = c.width / 900;
      return [...c.getContext('2d')!.getImageData(px! * k, py! * k, 1, 1).data];
    },
    [x, y],
  );
const shot = (page: Page): Promise<string> =>
  page.getByTestId('avatar-canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL());

test.describe('扁平風頭像', () => {
  visualTests('flat-avatar');

  test('換零件、換配色、框的外面是透明的', async ({ page }) => {
    const errors = await openTool(page, 'flat-avatar');
    expect((await pixel(page, 5, 5))[3]).toBe(0);
    let before = await shot(page);
    const changed = async () => {
      await expect.poll(() => shot(page)).not.toBe(before);
      before = await shot(page);
    };
    await tab(page, '臉');
    await page.getByRole('radio', { name: '大笑' }).click();
    await changed();
    await page.getByRole('button', { name: '眼淚' }).click();
    await expect(page.getByRole('button', { name: '眼淚' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await changed();
    await tab(page, '頭髮');
    await page.getByRole('radio', { name: '雙馬尾', exact: true }).click();
    await changed();
    await tab(page, '穿戴');
    await page.getByRole('radio', { name: '魔女帽' }).click();
    await changed();
    for (const [title, name] of [
      ['耳環', '流蘇'],
      ['背後', '天使翅膀'],
    ] as const) {
      const section = page.getByRole('button', { name: title });
      if ((await section.getAttribute('aria-expanded')) === 'false') await section.click();
      await page.getByRole('radio', { name, exact: true }).click();
      await changed();
    }
    await tab(page, '顏色');
    await page.getByRole('radio', { name: '葡萄汽水' }).click();
    await expect(page.getByRole('radio', { name: '葡萄汽水' })).toBeChecked();
    await changed();
    await tab(page, '構圖');
    await page.getByRole('switch', { name: '底色透明' }).click();
    await changed();
    expect(errors).toEqual([]);
  });

  test('隨機、留著不換、留下來、存成 ZIP', async ({ page }) => {
    const errors = await openTool(page, 'flat-avatar');
    await page.getByTestId('avatar-keep').click();
    await page.getByRole('button', { name: '顏色', exact: true }).click();
    const roll = page.getByTestId('avatar-roll');
    const before = await shot(page);
    await roll.click();
    await expect.poll(() => shot(page)).not.toBe(before);
    await expect(page.getByRole('textbox', { name: '名字', exact: true })).toHaveValue('');
    await tab(page, '顏色');
    await expect(page.getByRole('radio', { name: '海風' })).toBeChecked();
    await tab(page, '開始');
    await page.getByTestId('avatar-keep').click();
    await expect(page.getByTestId('avatar-kept').getByRole('listitem')).toHaveCount(2);
    await tab(page, '匯出');
    const zip = await download(page, () =>
      page.getByRole('button', { name: '留下來的 2 個（ZIP）' }).click(),
    );
    expect(Object.keys(unzipSync(new Uint8Array(await bytesOf(zip)))).sort()).toEqual([
      '1-海邊的店員.png',
      '2-扁平風頭像.png',
    ]);
    await tab(page, '開始');
    await page
      .getByTestId('avatar-kept')
      .getByRole('button', { name: '海邊的店員' })
      .first()
      .click();
    await expect(page.getByRole('textbox', { name: '名字', exact: true })).toHaveValue(
      '海邊的店員',
    );
    await page.getByRole('button', { name: '拿掉第 2 個' }).click();
    await expect(page.getByTestId('avatar-kept').getByRole('listitem')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('拖曳人物、用方向鍵移動貼圖', async ({ page }) => {
    const errors = await openTool(page, 'flat-avatar');
    await tab(page, '構圖');
    const x = page.getByRole('spinbutton', { name: '左右', exact: true });
    await expect(x).toHaveValue('430');
    const person = page.getByRole('button', { name: '人物', exact: true }).last();
    const box = (await person.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4 - 60, box.y + box.height * 0.4, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => Number(await x.inputValue())).toBeLessThan(360);
    await nextStep(page);
    await page.getByRole('button', { name: '復原' }).click();
    await expect(x).toHaveValue('430');
    const before = await shot(page);
    await page.getByRole('button', { name: '蝴蝶 1' }).focus();
    await page.keyboard.press('Shift+ArrowUp');
    await expect.poll(() => shot(page)).not.toBe(before);
    expect(errors).toEqual([]);
  });

  test('自己的圖當貼圖：沿著形狀加白邊', async ({ page }) => {
    const errors = await openTool(page, 'flat-avatar');
    await tab(page, '貼圖');
    await page.getByRole('button', { name: '拿掉這個' }).click();
    await page.getByRole('radio', { name: '自己的圖' }).click();
    /* 透明的底、中間一塊綠色 */
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 200;
      const g = c.getContext('2d')!;
      g.fillStyle = '#00c040';
      g.fillRect(50, 50, 100, 100);
      return c.toDataURL().split(',')[1]!;
    });
    await page
      .getByRole('tabpanel', { name: '貼圖' })
      .locator('input[type=file]')
      .setInputFiles({
        name: 'mark.png',
        mimeType: 'image/png',
        buffer: Buffer.from(png, 'base64'),
      });
    /* 剩下的那隻蝴蝶在 (690, 730)、大小 86：綠色到 ±21，白邊到約 ±34 */
    await expect.poll(() => pixel(page, 690, 730)).toEqual([0, 192, 64, 255]);
    await tab(page, '構圖');
    await page.getByRole('slider', { name: '貼紙白邊' }).focus();
    const edge = async () => (await pixel(page, 690, 730 - 33)).slice(0, 3).every((v) => v > 240);
    await expect.poll(edge).toBe(true);
    expect(errors).toEqual([]);
  });
});
