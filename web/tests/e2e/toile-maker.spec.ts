/** 復古花紋桌布：範本、花紋、布料、主角、星星、自己的圖、無縫拼貼真的接得起來、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'toile-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
/** 版畫都下載好了 */
const ready = (page: Page) =>
  expect(page.getByTestId('toile-below')).toContainText('桌布', { timeout: 20_000 });
async function changes(page: Page, act: () => Promise<unknown>) {
  await ready(page);
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
const pick = async (page: Page, label: string, name: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
/** 左右、上下兩邊的顏色差多少：接得起來的圖，跨過接縫和裡面相鄰兩排差不多 */
const seams = (page: Page) =>
  page.getByTestId(ID).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const { width: w, height: h } = c;
    const d = c.getContext('2d')!.getImageData(0, 0, w, h).data;
    const col = (a: number, b: number) => {
      let s = 0;
      for (let y = 0; y < h; y++) s += Math.abs(d[(y * w + a) * 4 + 1]! - d[(y * w + b) * 4 + 1]!);
      return s / h;
    };
    const row = (a: number, b: number) => {
      let s = 0;
      for (let x = 0; x < w; x++) s += Math.abs(d[(a * w + x) * 4 + 1]! - d[(b * w + x) * 4 + 1]!);
      return s / w;
    };
    const mean = (f: (a: number, b: number) => number, n: number) =>
      [0.2, 0.35, 0.5, 0.65, 0.8].reduce(
        (s, q) => s + f(Math.floor(n * q), Math.floor(n * q) + 1),
        0,
      ) / 5;
    return { x: col(w - 1, 0) / mean(col, w), y: row(h - 1, 0) / mean(row, h) };
  });

test('範本、隨機、尺寸、布料與顏色', async ({ page }) => {
  const errors = await openTool(page, 'toile-maker');
  await changes(page, () => page.getByRole('button', { name: '黑底玫瑰', exact: true }).click());
  await expect(page.getByRole('button', { name: '黑底玫瑰', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await changes(page, () => page.getByTestId('toile-shuffle').click());
  await changes(page, () => pick(page, '圖片尺寸', 'CCFOLIA 房間（1920 × 1080）'));
  await expect(page.getByTestId('toile-below')).toContainText('桌布 1920 × 1080 px');
  await tab(page, '布料與顏色');
  await changes(page, () => pick(page, '現成的配色', '米白與藍'));
  await changes(page, () => pick(page, '質感', '灰泥筆觸'));
  await changes(page, () => pick(page, '畫面的邊', '拱窗'));
  await changes(page, () => page.getByRole('slider', { name: '磨損', exact: true }).press('End'));
  expect(errors).toEqual([]);
});

test('花紋：排法、藤蔓、題材、從版畫裡挑、換一種排列', async ({ page }) => {
  const errors = await openTool(page, 'toile-maker');
  await tab(page, '花紋');
  for (const name of ['大馬士革', '菱格']) await changes(page, () => pick(page, '排法', name));
  await changes(page, () => pick(page, '藤蔓', '緞帶'));
  await changes(page, () => pick(page, '題材', '深海'));
  await changes(page, () => page.getByTestId('toile-reseed').click());
  await changes(page, () => pick(page, '底下的細紋', '細直條'));
  const count = () => page.getByTestId('toile-parts').getByRole('button').count();
  const before = await count();
  await page.getByRole('button', { name: '從版畫裡挑', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '挑花紋裡的圖' });
  await dialog.getByRole('button', { name: '獨角獸', exact: true }).click();
  await dialog.getByRole('button', { name: '獅鷲', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect.poll(count).toBe(before + 2);
  await page.getByRole('button', { name: '拿掉獅鷲', exact: true }).click();
  await expect.poll(count).toBe(before + 1);
  await changes(page, () => pick(page, '排法', '不鋪花紋'));
  await expect(page.getByRole('radio', { name: '無縫拼貼', exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('主角與星星：加、上色、拖曳、撒、拿掉', async ({ page }) => {
  const errors = await openTool(page, 'toile-maker');
  await ready(page);
  await tab(page, '主角');
  await changes(page, async () => {
    await page.getByTestId('toile-add').click();
    await page
      .getByRole('dialog', { name: '加一個主角' })
      .getByRole('button', { name: '坐著的貓', exact: true })
      .click();
  });
  await changes(page, () => page.getByRole('radio', { name: '黃金', exact: true }).click());
  const hero = page.getByRole('button', { name: '主角 2', exact: true });
  await changes(page, async () => {
    const b = (await hero.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 - 30, b.y - 60, { steps: 4 });
    await page.mouse.up();
  });
  await changes(page, () => page.getByRole('switch', { name: '左右翻過去', exact: true }).click());
  await changes(page, () => page.getByRole('button', { name: '拿掉', exact: true }).click());
  await expect(hero).toHaveCount(0);
  /* 點預覽上的星星會跳到那一頁 */
  await page.getByRole('button', { name: '星星 1', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /選中的星星/ })).toBeVisible();
  await changes(page, () => page.getByRole('button', { name: '拿掉這一顆', exact: true }).click());
  await changes(page, () => page.getByTestId('toile-restar').click());
  await changes(page, () => pick(page, '怎麼放', '從上面垂下'));
  await changes(page, () => page.getByRole('radio', { name: '紅寶石', exact: true }).click());
  await changes(page, () => page.getByTestId('toile-text').fill('Vintage'));
  await page.getByRole('radio', { name: '鎖定畫面', exact: true }).click();
  await expect(page.getByTestId('toile-lock')).toBeVisible();
  expect(errors).toEqual([]);
});

test('自己的圖變成刻線印進花紋；存檔重開還在', async ({ page }) => {
  const errors = await openTool(page, 'toile-maker');
  await ready(page);
  await tab(page, '花紋');
  await page.getByRole('button', { name: '自己的圖', exact: true }).click();
  const photo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 400;
    const g = c.getContext('2d')!;
    const f = g.createLinearGradient(0, 0, 240, 0);
    f.addColorStop(0, '#201010');
    f.addColorStop(1, '#fff0e0');
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(120, 200, 110, 190, 0, 0, 7);
    g.fill();
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await changes(page, () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: '莉可.png',
        mimeType: 'image/png',
        buffer: Buffer.from(photo, 'base64'),
      }),
  );
  await expect(page.getByText('莉可.png')).toBeVisible();
  await changes(page, () =>
    page.getByRole('slider', { name: '刻線的濃淡', exact: true }).press('End'),
  );
  await changes(page, () => page.getByRole('button', { name: '先不畫', exact: true }).click());
  await page.waitForTimeout(600);
  await page.reload();
  await tab(page, '花紋');
  await expect(page.getByText('莉可.png')).toBeVisible();
  expect(errors).toEqual([]);
});

test('無縫拼貼：每種排法上下左右都接得起來；只要花紋時底是透明的', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'toile-maker');
  await ready(page);
  await page.getByRole('radio', { name: '無縫拼貼', exact: true }).click();
  await tab(page, '花紋');
  for (const name of [
    '鏡框小景',
    '直條花綵',
    '對稱渦卷',
    '大馬士革',
    '菱格',
    '滿地花',
    '田園散點',
  ]) {
    await changes(page, () => pick(page, '排法', name));
    const s = await seams(page);
    expect(s.x, `${name} 左右`).toBeLessThan(2);
    expect(s.y, `${name} 上下`).toBeLessThan(2);
  }
  await tab(page, '匯出');
  await changes(page, () =>
    page.getByRole('switch', { name: '無縫拼貼只要花紋', exact: true }).click(),
  );
  const alpha = await page.getByTestId(ID).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]! < 10) clear++;
    return clear / (d.length / 4);
  });
  expect(alpha).toBeGreaterThan(0.15);
  await page.getByRole('button', { name: '匯出 PNG', exact: true }).click();
  const save = page.getByRole('link', { name: '下載', exact: true });
  await expect(save).toBeVisible({ timeout: 30_000 });
  const file = await download(page, () => save.click());
  expect(file.suggestedFilename()).toContain('無縫');
  const png = await bytesOf(file);
  expect(png.readUInt32BE(16)).toBeGreaterThan(1000);
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('toile-maker', ready);
});
