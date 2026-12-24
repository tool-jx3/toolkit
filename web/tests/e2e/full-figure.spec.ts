/** 全身立繪（復原、專案檔、四種圖檔在 docTools.spec.ts） */
import { expect, type Page, test } from '@playwright/test';
import { initializeCanvas, readPsd } from 'ag-psd';
import { unzipSync } from 'fflate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const shot = (page: Page): Promise<string> =>
  page.getByTestId('figure-canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL());
/** 做一件事，等預覽真的變了 */
async function changes(page: Page, act: () => Promise<void>): Promise<void> {
  const before = await shot(page);
  await act();
  await expect.poll(() => shot(page)).not.toBe(before);
}
/** 展開一段選單，選裡面的一個 */
async function pick(page: Page, section: string, name: string): Promise<void> {
  const head = page.getByRole('button', { name: new RegExp(`^${section}`) }).first();
  if ((await head.getAttribute('aria-expanded')) === 'false') await head.click();
  await page
    .getByRole('radiogroup', { name: section, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
}

test.describe('全身立繪', () => {
  visualTests('full-figure');

  test('換體型、姿勢、臉、頭髮、衣服、手上的東西、配色', async ({ page }) => {
    const errors = await openTool(page, 'full-figure');
    await tab(page, '身體');
    await changes(page, () => pick(page, '體型', '魁梧'));
    await changes(page, () => pick(page, '左邊的手', '舉手'));
    await changes(page, () => page.getByRole('button', { name: '左右翻轉' }).click());
    await tab(page, '臉');
    await changes(page, () => pick(page, '表情', '生氣'));
    await changes(page, () => page.getByRole('button', { name: '眼淚' }).click());
    await tab(page, '頭髮');
    await changes(page, () => pick(page, '加長的頭髮', '長雙馬尾'));
    await tab(page, '衣服');
    await changes(page, () => pick(page, '整套換', '偵探'));
    await expect(page.getByRole('radio', { name: '偵探', exact: true })).toBeChecked();
    await changes(page, () => pick(page, '外套', '披風'));
    await expect(page.getByRole('radio', { name: '偵探', exact: true })).not.toBeChecked();
    await tab(page, '配件');
    await changes(page, () => pick(page, '右邊的手拿的', '提燈'));
    await tab(page, '顏色');
    await changes(page, () => pick(page, '人的配色', '薄荷'));
    await changes(page, () => pick(page, '衣服的配色', '海洋'));
    await expect(page.getByRole('radio', { name: '海洋', exact: true })).toBeChecked();
    expect(errors).toEqual([]);
  });

  test('小孩沒有不適合的衣服；插口袋時拿東西會換姿勢', async ({ page }) => {
    const errors = await openTool(page, 'full-figure');
    await tab(page, '衣服');
    const tops = page.getByRole('radiogroup', { name: '上衣', exact: true });
    await tops.getByRole('radio', { name: '短版上衣' }).click();
    await tab(page, '身體');
    await pick(page, '體型', '小孩');
    await pick(page, '左邊的手', '插口袋');
    await tab(page, '衣服');
    await expect(tops.getByRole('radio', { name: 'T 恤' })).toBeChecked();
    await expect(tops.getByRole('radio', { name: '短版上衣' })).toHaveCount(0);
    await tab(page, '配件');
    await pick(page, '左邊的手拿的', '布偶');
    await tab(page, '身體');
    await expect(
      page
        .getByRole('radiogroup', { name: '左邊的手', exact: true })
        .getByRole('radio', { name: '往前拿著' }),
    ).toBeChecked();
    expect(errors).toEqual([]);
  });

  test('隨機、鎖住顏色、留下來、範例', async ({ page }) => {
    const errors = await openTool(page, 'full-figure');
    const name = page.getByRole('textbox', { name: '名字', exact: true });
    await expect(name).toHaveValue('見習法師');
    await page.getByTestId('figure-keep').click();
    for (const k of ['人的顏色', '衣服的顏色'])
      await page.getByRole('button', { name: k, exact: true }).click();
    await changes(page, () => page.getByTestId('figure-roll').click());
    await expect(name).toHaveValue('');
    await tab(page, '顏色');
    await expect(page.getByRole('radio', { name: '紫藤' })).toBeChecked();
    await expect(page.getByRole('radio', { name: '法師', exact: true })).toBeChecked();
    await tab(page, '開始');
    await page.getByTestId('figure-keep').click();
    const kept = page.getByTestId('figure-kept').getByRole('listitem');
    await expect(kept).toHaveCount(2);
    await tab(page, '匯出');
    const zip = await download(page, () =>
      page.getByRole('button', { name: '留下來的 2 個（ZIP）' }).click(),
    );
    expect(Object.keys(unzipSync(new Uint8Array(await bytesOf(zip)))).sort()).toEqual([
      '1-見習法師.png',
      '2-全身立繪.png',
    ]);
    await tab(page, '開始');
    await page.getByRole('button', { name: '狐仙', exact: true }).click();
    await expect(name).toHaveValue('狐仙');
    await page.getByRole('button', { name: '拿掉第 2 個' }).click();
    await expect(kept).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('三種構圖；表情差分的 ZIP', async ({ page }) => {
    const errors = await openTool(page, 'full-figure');
    const ratio = () =>
      page.getByTestId('figure-canvas').evaluate((el) => {
        const c = el as HTMLCanvasElement;
        return c.width / c.height;
      });
    const corner = () =>
      page
        .getByTestId('figure-canvas')
        .evaluate(
          (el) => (el as HTMLCanvasElement).getContext('2d')!.getImageData(2, 2, 1, 1).data[3],
        );
    expect(await ratio()).toBeLessThan(0.7);
    expect(await corner()).toBe(0);
    await page.getByRole('radio', { name: '胸像', exact: true }).click();
    await expect.poll(ratio).toBeCloseTo(1, 1);
    await tab(page, '匯出');
    const faces = page.getByTestId('figure-faces');
    for (const f of ['生氣', '難過', '驚訝', '害羞'])
      await faces.getByRole('button', { name: f }).click();
    const zip = await download(page, () =>
      page.getByRole('button', { name: '2 種表情的差分（ZIP）' }).click(),
    );
    const files = unzipSync(new Uint8Array(await bytesOf(zip)));
    expect(Object.keys(files).sort()).toEqual(['見習法師_平常.png', '見習法師_開心.png'].sort());
    const [a, b] = Object.values(files);
    expect(Buffer.from(a!).equals(Buffer.from(b!))).toBe(false);
    await tab(page, '構圖');
    await page.getByRole('switch', { name: '背景透明' }).click();
    await expect.poll(corner).toBe(255);
    expect(errors).toEqual([]);
  });

  test('分層 PSD：大小相同、每一層有名字，疊起來和合併的圖一樣', async ({ page }) => {
    const errors = await openTool(page, 'full-figure');
    await page.getByRole('radio', { name: '胸像', exact: true }).click();
    await tab(page, '匯出');
    const file = await download(page, () =>
      page.getByRole('button', { name: 'PSD（1 倍）' }).click(),
    );
    expect(file.suggestedFilename()).toBe('見習法師-胸像.psd');
    initializeCanvas(
      () => {
        throw new Error('不用畫布');
      },
      (width, height) =>
        ({
          width,
          height,
          data: new Uint8ClampedArray(width * height * 4),
          colorSpace: 'srgb',
        }) as ImageData,
    );
    const psd = readPsd(new Uint8Array(await bytesOf(file)), { useImageData: true });
    expect([psd.width, psd.height]).toEqual([840, 840]);
    const names = psd.children!.map((l) => l.name);
    for (const n of ['加長的頭髮', '臉', '嘴巴', '瀏海', '帽子', '外套領子'])
      expect(names).toContain(n);
    /* 由下往上疊起來，和合併的圖比 */
    const [w, h] = [psd.width, psd.height];
    const sum = new Float64Array(w * h * 4);
    for (const l of psd.children!) {
      const { data, width, height } = l.imageData!;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const s = (y * width + x) * 4;
          const t = ((y + l.top!) * w + x + l.left!) * 4;
          const a = data[s + 3]! / 255;
          for (let k = 0; k < 3; k++) sum[t + k] = data[s + k]! * a + sum[t + k]! * (1 - a);
          sum[t + 3] = a + sum[t + 3]! * (1 - a);
        }
    }
    const flat = psd.imageData!.data;
    let off = 0;
    for (let i = 0; i < w * h; i++) {
      const a = flat[i * 4 + 3]! / 255;
      for (let k = 0; k < 3; k++)
        if (Math.abs(flat[i * 4 + k]! * a - sum[i * 4 + k]!) > 12) {
          off++;
          break;
        }
    }
    expect(off / (w * h)).toBeLessThan(0.002);
    expect(errors).toEqual([]);
  });
});
