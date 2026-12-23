/** X 橫幅預覽與裁切：放圖、拖曳、重要的地方、自動移開、三種預覽、匯出、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'banner-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const pick = async (page: Page, label: string, name: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
/** 畫一張測試圖：左紅右藍，左下的邊有一塊白，右上有一張黃色的臉 */
async function testImage(page: Page, w: number, h: number): Promise<Buffer> {
  const url = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement('canvas');
      c.width = w!;
      c.height = h!;
      const x = c.getContext('2d')!;
      x.fillStyle = '#c02020';
      x.fillRect(0, 0, w! / 2, h!);
      x.fillStyle = '#2040c0';
      x.fillRect(w! / 2, 0, w! / 2, h!);
      x.fillStyle = '#f0f0f0';
      x.fillRect(0, h! * 0.75, w! * 0.03, h! * 0.15);
      x.fillStyle = '#ffe040';
      x.fillRect(w! * 0.7, h! * 0.15, h! * 0.3, h! * 0.3);
      return c.toDataURL('image/png');
    },
    [w, h],
  );
  return Buffer.from(url.split(',')[1]!, 'base64');
}
async function put(page: Page, w: number, h: number) {
  const buffer = await testImage(page, w, h);
  await changes(page, () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: '橫幅.png', mimeType: 'image/png', buffer }),
  );
  await expect(page.getByText(`橫幅.png（${w} × ${h}）`)).toBeVisible();
}
/** 匯出一張，回傳檔名、大小與幾個點的顏色（點是 0～1） */
async function save(page: Page, points: [number, number][] = []) {
  await page.getByRole('button', { name: /^匯出 / }).click();
  const link = page.getByRole('link', { name: '下載' });
  await expect(link).toBeVisible();
  const d = await download(page, () => link.click());
  const data = (await bytesOf(d)).toString('base64');
  const r = await page.evaluate(
    async ([data, points]) => {
      const bin = Uint8Array.from(atob(data as string), (c) => c.charCodeAt(0));
      const b = await createImageBitmap(new Blob([bin]));
      const c = document.createElement('canvas');
      c.width = b.width;
      c.height = b.height;
      const x = c.getContext('2d')!;
      x.drawImage(b, 0, 0);
      return {
        size: [b.width, b.height],
        colors: (points as [number, number][]).map(([u, v]) => [
          ...x.getImageData(Math.floor(u * b.width), Math.floor(v * b.height), 1, 1).data,
        ]),
      };
    },
    [data, points] as const,
  );
  return { name: await link.getAttribute('download'), ...r };
}
const near = (a: readonly number[], b: readonly number[]) =>
  expect(Math.max(...b.map((v, i) => Math.abs(v - a[i]!)))).toBeLessThan(12);

test('放圖、補邊、比例、拖曳、方向鍵、拿掉圖', async ({ page }) => {
  const errors = await openTool(page, 'x-banner');
  await expect(page.getByTestId('banner-report')).toContainText('都看得到');
  await put(page, 1500, 600);
  await expect(page.getByTestId('banner-report')).toContainText('看不到的兩側沒有圖');
  await changes(page, () => pick(page, '圖不夠寬的地方', '模糊的同一張圖'));
  await changes(page, () => pick(page, '圖不夠寬的地方', '單色'));
  await changes(page, () => radio(page, '5:2'));
  await changes(page, () => page.getByRole('switch', { name: '照 X 現在的裁法預覽' }).click());
  await changes(page, () => radio(page, '3:1（建議）'));
  await tab(page, '位置');
  const pan = page.getByRole('button', { name: '拖曳移動圖片' });
  for (const view of ['整張', '手機', '電腦']) {
    await radio(page, view);
    await expect(pan).toBeVisible();
    await changes(page, async () => {
      const b = (await pan.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2 + 30, b.y + b.height * 0.2 + 5, { steps: 3 });
      await page.mouse.up();
    });
    await changes(page, () => pan.press('Shift+ArrowLeft'));
  }
  await changes(page, () => page.getByRole('button', { name: '對齊看得到的範圍' }).click());
  await expect(page.getByRole('slider', { name: '左右', exact: true })).toHaveAttribute(
    'aria-valuenow',
    '0',
  );
  await changes(page, () => page.getByRole('button', { name: '蓋滿整張' }).click());
  await expect(page.getByTestId('banner-report')).not.toContainText('沒有圖');
  await tab(page, '圖片');
  await page.getByRole('button', { name: '拿掉' }).click();
  await expect(page.getByTestId('banner-report')).toContainText('標題、開團時間');
  expect(errors).toEqual([]);
});

test('重要的地方：加、拖曳、改大小、說出被什麼蓋住、自動移開、復原、刪掉', async ({ page }) => {
  const errors = await openTool(page, 'x-banner');
  await put(page, 1800, 600);
  const report = page.getByTestId('banner-report');
  await tab(page, '位置');
  await page.getByRole('button', { name: 'Logo', exact: true }).click();
  const mark = page.getByRole('button', { name: '移動「Logo」' });
  await changes(page, async () => {
    const b = (await mark.boundingBox())!;
    const all = (await page.getByRole('button', { name: '拖曳移動圖片' }).boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(all.x + all.width * 0.73, all.y + all.height * 0.5, { steps: 4 });
    await page.mouse.up();
  });
  await expect(report).toContainText('手機上被右上的按鈕蓋住');
  await changes(page, () =>
    page.getByRole('slider', { name: '框的寬', exact: true }).press('ArrowRight'),
  );
  await page.getByRole('button', { name: '幫我移到看得到的地方' }).click();
  await expect(report).toContainText('Logo：手機和電腦上都看得到');
  await page.getByRole('button', { name: '復原' }).click();
  await expect(report).toContainText('手機上被右上的按鈕蓋住');
  await page.getByRole('button', { name: /^刪除/ }).first().click();
  await expect(mark).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('手機與電腦的預覽：前鏡頭、頭像、名字、深色', async ({ page }) => {
  const errors = await openTool(page, 'x-banner');
  await changes(page, () => page.getByRole('switch', { name: '參考線' }).click());
  await changes(page, () => radio(page, '手機'));
  await tab(page, '預覽');
  for (const c of ['瀏海', '中間挖孔', '沒有']) await changes(page, () => pick(page, '前鏡頭', c));
  await changes(page, () => page.getByRole('switch', { name: '深色模式' }).click());
  await changes(page, () => radio(page, '電腦'));
  await changes(page, () => radio(page, '圓角方形'));
  await changes(page, () => page.getByRole('textbox', { name: '名字' }).fill('夜行列車'));
  const buffer = await testImage(page, 300, 300);
  await changes(page, () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({ name: '頭像.png', mimeType: 'image/png', buffer }),
  );
  expect(errors).toEqual([]);
});

test('匯出：橫幅沒有參考線、參考線是透明的、對照圖', async ({ page }) => {
  const errors = await openTool(page, 'x-banner');
  await put(page, 1800, 600);
  await tab(page, '匯出');
  /* 左邊是紅、右上的按鈕那裡是藍，都沒有蓋上別的顏色 */
  const banner = await save(page, [
    [0.02, 0.5],
    [0.7, 0.6],
  ]);
  expect(banner.size).toEqual([3600, 1200]);
  expect(banner.name).toBe('霧港偵探社-X橫幅-3600x1200.jpg');
  near(banner.colors[0]!, [192, 32, 32]);
  near(banner.colors[1]!, [32, 64, 192]);
  await radio(page, 'PNG');
  await pick(page, '尺寸', '50%（1800×600）');
  expect((await save(page)).size).toEqual([1800, 600]);
  await pick(page, '尺寸', '100%（3600×1200）');
  for (const kind of ['有文字', '沒有文字']) {
    await pick(page, '存哪一種', `參考線，${kind}（透明 PNG）`);
    const g = await save(page, [
      [0.5, 0.5],
      [0.02, 0.1],
    ]);
    expect(g.size).toEqual([3600, 1200]);
    expect(g.colors[0]![3]).toBe(0);
    expect(g.colors[1]![3]).toBeGreaterThan(80);
  }
  await pick(page, '存哪一種', '手機與電腦的對照圖');
  expect((await save(page)).size[0]).toBe(2400);
  await tab(page, '圖片');
  await radio(page, '5:2');
  await tab(page, '匯出');
  expect((await save(page)).size).toEqual([3000, 1200]);
  expect(errors).toEqual([]);
});

visualTests('x-banner');
