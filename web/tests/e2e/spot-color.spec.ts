/** 限定色立繪：範本、放圖、分色、裝飾、「自動」的顏色、匯出（透明、PSD、ZIP）、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { readPsd } from 'ag-psd';
import { unzipSync } from 'fflate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const canvas = (page: Page) => page.getByTestId('spot-canvas');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
/** 停手之後那張清楚的畫好了 */
const settled = async (page: Page) => {
  await expect(canvas(page)).toHaveAttribute('data-busy', 'false', { timeout: 20_000 });
  await expect(canvas(page)).toHaveAttribute('data-quality', 'sharp');
};
const print = async (page: Page) => {
  await settled(page);
  return canvas(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL('image/jpeg', 0.4));
};
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await print(page);
  await act();
  await expect.poll(() => print(page), { timeout: 20_000 }).not.toBe(before);
}
const choose = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
/** 畫布上一點的顏色（位置是 0～1） */
const pixel = async (page: Page, x: number, y: number) => {
  await settled(page);
  return canvas(page).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      return [...g.getImageData(Math.floor(c.width * u!), Math.floor(c.height * v!), 1, 1).data];
    },
    [x, y],
  );
};
const open = async (page: Page) => {
  const errors = await openTool(page, 'spot-color');
  await settled(page);
  return errors;
};
/** 一張有人（深色方塊）的圖；back 是背景的顏色，兩個顏色就是左右各一 */
const photo = (page: Page, back: [string, string]) =>
  page.evaluate(([a, b]) => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 400;
    const g = c.getContext('2d')!;
    g.fillStyle = a!;
    g.fillRect(0, 0, 300, 400);
    g.fillStyle = b!;
    g.fillRect(150, 0, 150, 400);
    g.fillStyle = '#18203c';
    g.fillRect(100, 100, 100, 300);
    return c.toDataURL('image/png').split(',')[1]!;
  }, back);
const upload = async (page: Page, data: string) =>
  page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '立繪.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    });

test('範本、隨機、配色、尺寸', async ({ page }) => {
  const errors = await open(page);
  await changes(page, () => choose(page, '範本', '朱紅的訪客'));
  await changes(page, () => choose(page, '範本', '戴面紗的雕像'));
  await changes(page, () => choose(page, '現成的配色', '翡翠'));
  await changes(page, () => page.getByTestId('spot-shuffle').click());
  await page.getByRole('combobox', { name: '圖片尺寸', exact: true }).click();
  await page.getByRole('option', { name: '自訂', exact: true }).click();
  const height = page.getByRole('spinbutton', { name: '高', exact: true });
  await height.fill('600');
  await height.blur();
  await expect
    .poll(() =>
      canvas(page).evaluate((e) => {
        const c = e as HTMLCanvasElement;
        return c.width / c.height;
      }),
    )
    .toBeCloseTo(2, 1);
  await settled(page);
  expect(errors).toEqual([]);
});

test('放圖：單色背景去掉、有景的不去；取景、翻面、不畫立繪', async ({ page }) => {
  const errors = await open(page);
  await choose(page, '範本', '只有分色');
  await tab(page, '立繪');
  const cut = page.getByRole('switch', { name: '去掉單色背景', exact: true });
  await changes(page, async () => upload(page, await photo(page, ['#7fb0c8', '#7fb0c8'])));
  await expect(cut).toBeChecked();
  /* 背景去掉了＝留白；人在中間 */
  expect(await pixel(page, 0.04, 0.5)).toEqual([255, 255, 255, 255]);
  expect((await pixel(page, 0.5, 0.6))[0]).toBeLessThan(120);
  await changes(page, () => page.getByRole('button', { name: '胸口以上', exact: true }).click());
  await changes(page, () => page.getByRole('button', { name: '整個人', exact: true }).click());
  await changes(page, async () => upload(page, await photo(page, ['#305070', '#90b0a0'])));
  await expect(cut).not.toBeChecked();
  await changes(page, () => page.getByRole('button', { name: '左右翻', exact: true }).click());
  await changes(page, () => page.getByRole('switch', { name: '不要畫立繪', exact: true }).click());
  expect(await pixel(page, 0.5, 0.6)).toEqual([255, 255, 255, 255]);
  await page.getByRole('button', { name: '拿掉' }).click();
  await changes(page, () => choose(page, '內建的人', '兜帽的旅人'));
  expect(errors).toEqual([]);
});

test('分色：留白、花紋、消失', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '分色');
  await changes(page, () => page.getByRole('slider', { name: '留白' }).press('End'));
  await changes(page, () => choose(page, '花紋', '青海波'));
  await page.getByRole('combobox', { name: '從哪一邊', exact: true }).click();
  await changes(page, () => page.getByRole('option').nth(3).click());
  await changes(page, () => page.getByRole('button', { name: '換一種筆觸' }).click());
  expect(errors).toEqual([]);
});

test('在畫面上拖曳立繪與裝飾，復原一步回來', async ({ page }) => {
  const errors = await open(page);
  const box = (await canvas(page).boundingBox())!;
  const at = (x: number, y: number) => [box.x + box.width * x, box.y + box.height * y] as const;
  const before = await print(page);
  await page.mouse.move(...at(0.45, 0.8));
  await page.mouse.down();
  await page.mouse.move(...at(0.6, 0.85), { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('spot-selected')).toHaveText('立繪');
  await expect.poll(() => print(page)).not.toBe(before);
  await page.keyboard.press('Control+z');
  await expect.poll(() => print(page)).toBe(before);
  expect(errors).toEqual([]);
});

test('裝飾：加、換樣子、設定、清單、快速列、館藏圖', async ({ page }) => {
  const errors = await open(page);
  await choose(page, '範本', '只有分色');
  await tab(page, '裝飾');
  const add = async (kind: string, name: string) => {
    await page.getByRole('button', { name: '加裝飾', exact: true }).click();
    const d = page.getByRole('dialog', { name: '加裝飾' });
    await d.getByRole('tab', { name: kind, exact: true }).click();
    await d.getByRole('button', { name, exact: true }).first().click();
    await expect(d).toBeHidden();
  };
  await changes(page, () => add('線', '圓頭直線'));
  const panel = page.getByTestId('spot-inspector');
  await expect(page.getByTestId('spot-selected')).toHaveText('垂直線：圓頭直線');
  await changes(page, () => panel.getByRole('slider', { name: '多少' }).press('End'));
  await changes(page, () => panel.getByRole('radio', { name: '點綴二', exact: true }).click());
  await changes(page, () => page.getByTestId('spot-reseed').click());
  await panel.getByRole('button', { name: /^樣子：/ }).click();
  await changes(page, () =>
    page.getByRole('dialog', { name: '換樣子' }).getByRole('button', { name: '階梯' }).click(),
  );
  await changes(page, () => add('文字', '直排'));
  await changes(page, () => page.getByTestId('spot-text').fill('夜の魔法'));
  await changes(page, () => add('館藏圖', '燭台'));
  const quick = page.getByTestId('spot-quick');
  await changes(page, () => quick.getByRole('button', { name: '左右翻' }).click());
  await changes(page, () => quick.getByRole('button', { name: '複製一個' }).click());
  await changes(page, () => quick.getByRole('radio', { name: '立繪後面' }).click());
  /* 移到後面之後被臉擋住，刪掉看不出來，所以只數清單 */
  await quick.getByRole('button', { name: '刪除' }).click();
  await expect(page.getByTestId('spot-items').getByRole('listitem')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('「自動」的顏色：色塊上是留白、空白的地方是主色', async ({ page }) => {
  const errors = await open(page);
  await choose(page, '範本', '只有分色');
  await tab(page, '立繪');
  await page.getByRole('switch', { name: '不要畫立繪', exact: true }).click();
  await tab(page, '裝飾');
  const panel = page.getByTestId('spot-inspector');
  const size = async (name: string, v: string) => {
    const f = panel.getByRole('spinbutton', { name, exact: true });
    await f.fill(v);
    await f.blur();
  };
  const add = async (kind: string, name: string) => {
    await page.getByRole('button', { name: '加裝飾', exact: true }).click();
    const d = page.getByRole('dialog', { name: '加裝飾' });
    await d.getByRole('tab', { name: kind, exact: true }).click();
    await d.getByRole('button', { name, exact: true }).click();
  };
  /* 右上角一個方的大色塊（中心 0.72, 0.26），中間一大個實心的「靶」 */
  await add('色塊與筆刷', '方塊');
  await size('寬', '900');
  await size('高', '900');
  await add('線', '靶');
  await panel.getByRole('radio', { name: '自動', exact: true }).click();
  await size('寬', '900');
  await size('高', '900');
  /* 往下一個一個點看：色塊外面的圈是主色 */
  const blue = [42, 53, 245, 255];
  const white = [255, 255, 255, 255];
  await settled(page);
  const column = await canvas(page).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const g = c.getContext('2d')!;
    return Array.from({ length: 60 }, (_, i) => [
      ...g.getImageData(c.width / 2, Math.floor((c.height * (15 + i)) / 100), 1, 1).data,
    ]);
  });
  const is = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 6);
  expect(is(column[50]!, blue)).toBe(true);
  expect(is(column[46]!, white)).toBe(true);
  /* 色塊裡（畫面高的 15%～50%）兩色都有：色塊是主色、疊上去的圈是留白 */
  const inside = column.slice(10, 30);
  expect(inside.some((p) => is(p, white))).toBe(true);
  expect(inside.some((p) => is(p, blue))).toBe(true);
  expect(errors).toEqual([]);
});

test('匯出：背景透明、PSD 四層、分層 ZIP、每種尺寸', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await open(page);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '背景透明' }).click();
  await page.getByRole('button', { name: '匯出 PNG', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 20_000 });
  const png = await bytesOf(await download(page, () => link.click()));
  const corner = await page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    return [img.width, img.height, g.getImageData(2, 2, 1, 1).data[3]];
  }, png.toString('base64'));
  expect(corner).toEqual([1200, 1700, 0]);

  await page.getByRole('switch', { name: '背景透明' }).click();
  await page.getByRole('radio', { name: 'PSD', exact: true }).click();
  await page.getByRole('button', { name: '匯出 PSD', exact: true }).click();
  await expect(link).toHaveAttribute('download', /\.psd$/, { timeout: 30_000 });
  const psd = readPsd(await bytesOf(await download(page, () => link.click())), {
    skipLayerImageData: true,
    skipCompositeImageData: true,
    skipThumbnail: true,
  });
  expect([psd.width, psd.height]).toEqual([1200, 1700]);
  expect(psd.children?.map((c) => c.name)).toEqual(['留白', '後面的裝飾', '立繪', '前面的裝飾']);

  const names = async (id: string) =>
    unzipSync(
      new Uint8Array(await bytesOf(await download(page, () => page.getByTestId(id).click()))),
    );
  const layers = await names('spot-layers');
  expect(Object.keys(layers)).toEqual([
    '0-完成圖.png',
    '1-後面的裝飾.png',
    '2-立繪.png',
    '3-前面的裝飾.png',
  ]);
  const sizes = Object.values(await names('spot-sizes')).map((b) => {
    const v = new DataView(b.buffer, b.byteOffset);
    return [v.getUint32(16), v.getUint32(20)];
  });
  expect(sizes).toEqual([
    [1200, 1700],
    [1080, 1350],
    [1200, 1200],
    [1080, 1920],
    [1920, 1080],
    [1500, 500],
  ]);
  /* 很多張的可以取消 */
  await page.getByTestId('spot-palettes').click();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByTestId('spot-palettes')).toBeEnabled({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('spot-color', async (page) => {
    await settled(page);
    /* 十六張小圖都畫好 */
    await page.waitForTimeout(6000);
  });
});
