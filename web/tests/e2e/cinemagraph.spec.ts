/** 局部動態圖：範圍外和原圖一樣、圈與塗、放影片、專案檔、匯出、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'cinemagraph';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const pause = async (page: Page) => {
  const b = btn(page, '暫停');
  if (await b.count()) await b.first().click();
};

/** 有細條紋的圖：一動就看得出來 */
async function picture(name = '圖.png', w = 400, h = 300) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = (x >> 3) % 2 ? 90 : 190;
      data.set([v, (y >> 3) % 2 ? 60 : 160, 120, 255], (y * w + x) * 4);
    }
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(data, w, h)) };
}
/** 預覽和「看原圖」不一樣的像素：總數與範圍（0～1） */
async function changed(page: Page) {
  const canvas = page.getByTestId('cine-canvas');
  await canvas.evaluate((e) => {
    const c = e as HTMLCanvasElement;
    (window as unknown as { was: ImageData }).was = c
      .getContext('2d')!
      .getImageData(0, 0, c.width, c.height);
  });
  await btn(page, '看原圖').click();
  const out = await canvas.evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const raw = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const was = (window as unknown as { was: ImageData }).was.data;
    let [count, x0, y0, x1, y1] = [0, 1, 1, 0, 0];
    for (let i = 0; i < raw.length; i += 4)
      if (raw[i] !== was[i] || raw[i + 1] !== was[i + 1] || raw[i + 2] !== was[i + 2]) {
        const x = ((i / 4) % c.width) / c.width;
        const y = Math.floor(i / 4 / c.width) / c.height;
        count++;
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
    return { count, x0, y0, x1, y1 };
  });
  await btn(page, '看原圖').click();
  return out;
}
async function drag(page: Page, points: [number, number][]) {
  const b = (await page.getByTestId('cine-overlay').boundingBox())!;
  const at = ([x, y]: [number, number]) => [b.x + x * b.width, b.y + y * b.height] as const;
  await page.mouse.move(...at(points[0]!));
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps: 6 });
  await page.mouse.up();
}
async function own(page: Page) {
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await picture());
  await expect(page.getByText('圖.png（400 × 300）')).toBeVisible();
  await btn(page, '會動的地方').click();
}
const rows = (page: Page) => page.getByRole('button', { name: /^刪掉「/ });

test('放自己的圖、圈一塊水面：範圍外的每個像素都和原圖一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await expect(page.getByTestId('cine-canvas')).toBeVisible();
  await own(page);
  await expect(rows(page)).toHaveCount(0);
  await btn(page, '水面').click();
  await expect(page.getByTestId('cine-hint')).toContainText('圈一圈');
  await drag(page, [
    [0.2, 0.5],
    [0.7, 0.5],
    [0.7, 0.9],
    [0.2, 0.9],
    [0.2, 0.52],
  ]);
  await expect(page.getByTestId('cine-hint')).toContainText('拖圓點');
  await expect(rows(page)).toHaveCount(1);
  await pause(page);
  const a = await changed(page);
  expect(a.count).toBeGreaterThan(2000);
  expect(a.x0).toBeGreaterThan(0.17);
  expect(a.x1).toBeLessThan(0.73);
  expect(a.y0).toBeGreaterThan(0.46);
  expect(a.y1).toBeLessThan(0.94);

  /* 擦掉左半邊 */
  await page.getByRole('radio', { name: '擦掉', exact: true }).click();
  await expect(page.getByTestId('cine-mask')).toBeVisible();
  const brush = page.getByRole('spinbutton', { name: '筆的粗細' });
  await brush.fill('20');
  await brush.blur();
  await drag(page, [
    [0.28, 0.45],
    [0.28, 0.95],
  ]);
  const b = await changed(page);
  expect(b.x0).toBeGreaterThan(0.35);
  await btn(page, '清掉補上與擦掉的地方').click();
  expect((await changed(page)).x0).toBeLessThan(0.3);

  /* 關掉就和原圖一樣；復原會回來 */
  await page
    .getByRole('button', { name: /隱藏|顯示.*水面|水面.*顯示/ })
    .first()
    .click();
  expect((await changed(page)).count).toBe(0);
  await page.getByRole('button', { name: /^復原/ }).click();
  expect((await changed(page)).count).toBeGreaterThan(2000);
  expect(errors).toEqual([]);
});

test('只有暗的地方、拖點、方向鍵、從圖上挑顏色', async ({ page }) => {
  const errors = await openTool(page, ID);
  await own(page);
  await btn(page, '水面').click();
  await page.getByRole('radio', { name: '調整', exact: true }).click();
  await pause(page);
  const before = await changed(page);
  await drag(page, [
    [0.65, 0.65],
    [0.9, 0.9],
  ]);
  const wider = await changed(page);
  expect(wider.x1).toBeGreaterThan(before.x1 + 0.08);
  await btn(page, '整塊移動').press('Shift+ArrowUp');
  expect((await changed(page)).y0).toBeLessThan(wider.y0);

  await page.getByTestId('cine-pick').click();
  await page.getByRole('option', { name: '只有像這個顏色的' }).click();
  await btn(page, '從圖上挑').click();
  await expect(page.getByTestId('cine-hint')).toContainText('點一下');
  const b = (await page.getByTestId('cine-draw').boundingBox())!;
  /* (4, 4) 那一格是亮的 */
  await page.mouse.click(b.x + (4 / 400) * b.width, b.y + (4 / 300) * b.height);
  await expect(page.getByTestId('cine-hint')).toContainText('拖圓點');
  const some = await changed(page);
  expect(some.count).toBeGreaterThan(100);
  expect(some.count).toBeLessThan(wider.count * 0.8);
  expect(errors).toEqual([]);
});

test('電視放自己的影片；專案檔連圖和影片一起存', async ({ page }) => {
  const errors = await openTool(page, ID);
  await own(page);
  const film = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [160, 120];
    const g = c.getContext('2d')!;
    const rec = new MediaRecorder(c.captureStream(20), { mimeType: 'video/webm' });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const paint = () => {
      g.fillStyle = '#00e010';
      g.fillRect(0, 0, 160, 120);
    };
    paint();
    rec.start();
    const timer = setInterval(paint, 40);
    await new Promise((ok) => setTimeout(ok, 1200));
    clearInterval(timer);
    rec.stop();
    await new Promise((ok) => {
      rec.onstop = ok;
    });
    return [...new Uint8Array(await new Blob(parts).arrayBuffer())];
  });
  await btn(page, '畫面裡的畫面').click();
  await expect(page.getByText('還沒放影片，先顯示雜訊。')).toBeVisible();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '電視.webm', mimeType: 'video/webm', buffer: Buffer.from(film) });
  await expect(page.getByText('電視.webm')).toBeVisible();
  const middle = () =>
    page.getByTestId('cine-canvas').evaluate((e) => {
      const c = e as HTMLCanvasElement;
      const at = (x: number, y: number) => [
        ...c.getContext('2d')!.getImageData(c.width * x, c.height * y, 1, 1).data,
      ];
      const p = at(0.45, 0.5);
      return p[1]! > 180 && p[0]! < 60 && p[2]! < 70;
    });
  await expect.poll(middle, { timeout: 20_000 }).toBe(true);

  const menu = btn(page, '專案');
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  expect(file.suggestedFilename()).toMatch(/\.zip$/);
  const buffer = await readFile(await file.path());
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(rows(page)).toHaveCount(7);
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/octet-stream',
    buffer,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect.poll(middle, { timeout: 20_000 }).toBe(true);
  expect(errors).toEqual([]);
});

test('十二種動作都加得上去、都會動', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, ID);
  await own(page);
  const names = await page
    .getByRole('group', { name: '加一個會動的地方' })
    .getByRole('button')
    .allInnerTexts();
  expect(names).toHaveLength(12);
  for (const [i, name] of names.entries()) {
    if (i) await btn(page, '加一個').click();
    await btn(page, name.trim()).click();
    await expect(rows(page)).toHaveCount(i + 1);
  }
  await pause(page);
  expect((await changed(page)).count).toBeGreaterThan(1000);
  expect(errors).toEqual([]);
});

test('匯出：會動的 WebP、GIF 與停住的一格', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, ID);
  const seconds = page.getByRole('spinbutton', { name: '一圈幾秒' });
  await seconds.fill('1');
  await seconds.blur();
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: /^25%/ }).click();
  const result = page.getByTestId('export-result');
  for (const [format, head] of [
    ['WebP', '52494646'],
    ['GIF', '47494638'],
    ['PNG', '89504e47'],
  ] as const) {
    await page.getByRole('radio', { name: format, exact: true }).click();
    await btn(page, `匯出 ${format}`).click();
    const link = result.getByRole('link', { name: '下載' });
    await expect(result).toContainText('300×200', { timeout: 60_000 });
    if (format !== 'PNG') await expect(result).toContainText('15 格');
    const bytes = await bytesOf(await download(page, () => link.click()));
    expect(bytes.subarray(0, 4).toString('hex')).toBe(head);
    if (format === 'WebP') expect(bytes.includes(Buffer.from('ANMF'))).toBe(true);
    await result.getByRole('button').first().click();
  }
  expect(errors).toEqual([]);
});

test('換範例；拿掉自己的圖回到範例', async ({ page }) => {
  const errors = await openTool(page, ID);
  await btn(page, '湖邊的黃昏').click();
  await expect(btn(page, '湖邊的黃昏')).toHaveAttribute('aria-pressed', 'true');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await picture());
  await expect(btn(page, '湖邊的黃昏')).toHaveAttribute('aria-pressed', 'false');
  await btn(page, '拿掉').click();
  await expect(btn(page, '湖邊的黃昏')).toHaveAttribute('aria-pressed', 'true');
  await tab(page, '會動的地方');
  await expect(rows(page)).toHaveCount(5);
  expect(errors).toEqual([]);
});

visualTests(ID, (page) => btn(page, '回到開頭').click());
