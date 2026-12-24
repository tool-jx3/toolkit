/** 捏角色網頁：試玩、放一份什麼圖層都有的 PSD、放一組 PNG、重新放、匯出的網頁真的捏一次、存圖、範例的 PSD、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { type Layer, writePsdUint8Array } from 'ag-psd';
import { zipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { bytesOf, download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'picker-maker';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const flip = (page: Page, name: string) => page.getByRole('switch', { name, exact: true });
const pm = (page: Page) => page.locator('.pm');
const partTab = (page: Page, name: string) =>
  pm(page)
    .locator('.pm-tab')
    .filter({ hasText: new RegExp(`^${name}$`) })
    .click();
const item = (page: Page, name: string) =>
  pm(page)
    .locator('.pm-item')
    .and(page.getByRole('button', { name, exact: true }));
const drop = (page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) =>
  page.locator('input[type=file][multiple]').first().setInputFiles(files);

/** 「部位」分頁的清單點一列 */
const rowOf = (page: Page, name: string) =>
  page.getByRole('list', { name: '部位', exact: true }).getByText(name, { exact: true }).click();

type Rgba = readonly [number, number, number, number];
const W = 200;
const H = 300;
/** 一塊純色的長方形 */
const block = (name: string, [x, y, w, h]: number[], c: Rgba, o: Partial<Layer> = {}): Layer => {
  const data = new Uint8ClampedArray(w! * h! * 4);
  for (let i = 0; i < data.length; i += 4) data.set(c, i);
  return { name, left: x, top: y, imageData: { width: w!, height: h!, data }, ...o };
};
const mask = (w: number, h: number, white: (x: number) => boolean) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      data.set([...Array(3).fill(white(x) ? 255 : 0), 255], (y * w + x) * 4);
  return { width: w, height: h, data };
};
/** 外面包一層、有遮色片、剪裁、色彩增值、藏起來的零件、「換色」圖層、「帽子後」 */
const realPsd = () =>
  Buffer.from(
    writePsdUint8Array(
      {
        width: W,
        height: H,
        children: [
          {
            name: '角色',
            children: [
              {
                name: '01_帽子後',
                children: [block('草帽', [20, 20, 160, 30], [120, 90, 20, 255], { hidden: true })],
              },
              {
                name: '02_身體',
                children: [
                  block('白皙', [50, 50, 100, 200], [240, 200, 180, 255]),
                  block('小麥', [50, 50, 100, 200], [180, 120, 80, 255], { hidden: true }),
                ],
              },
              {
                name: '03_衣服',
                children: [
                  {
                    name: '洋裝',
                    children: [
                      block('布 換色', [40, 150, 120, 100], [200, 60, 60, 255]),
                      /* 只蓋右半邊，超出衣服的地方被剪裁掉 */
                      block('影子', [100, 100, 100, 200], [128, 128, 128, 255], {
                        clipping: true,
                        blendMode: 'multiply',
                      }),
                      block('草稿', [0, 0, 200, 300], [0, 255, 0, 255], { hidden: true }),
                    ],
                  },
                  {
                    name: '斗篷',
                    hidden: true,
                    children: [
                      block('布', [30, 140, 140, 120], [60, 60, 200, 255], {
                        mask: {
                          top: 140,
                          left: 30,
                          bottom: 260,
                          right: 170,
                          defaultColor: 0,
                          imageData: mask(140, 120, (x) => x < 70),
                        },
                      }),
                    ],
                  },
                ],
              },
              {
                name: '04_帽子',
                children: [
                  block('草帽', [60, 10, 80, 40], [230, 200, 90, 255], { hidden: true }),
                  block('陰影帽', [60, 10, 80, 60], [128, 128, 128, 255], {
                    hidden: true,
                    blendMode: 'multiply',
                  }),
                ],
              },
            ],
          },
        ],
      },
      { generateThumbnail: false },
    ),
  );
const psdFile = (buffer: Buffer, name = '角色.psd') => ({
  name,
  mimeType: 'image/vnd.adobe.photoshop',
  buffer,
});
const png = async (c: Rgba, [x0, y0, w, h]: number[]) => {
  const px = new Uint8Array(W * H * 4);
  for (let y = y0!; y < y0! + h!; y++)
    for (let x = x0!; x < x0! + w!; x++) px.set(c, (y * W + x) * 4);
  return Buffer.from(await encodePng(px, W, H));
};
/** 捏角色的畫面上某一點的顏色（畫布的座標）；透明的是 [0,0,0,0] */
const pixel = (page: Page, x: number, y: number): Promise<number[]> =>
  page.locator('.pm-view[data-drawn]').evaluate(
    (v, [px, py, w, h]) => {
      const c = (v instanceof HTMLCanvasElement ? v : v.querySelector('canvas'))!;
      const at = [(px! / w!) * c.width, (py! / h!) * c.height].map(Math.floor);
      return [...c.getContext('2d')!.getImageData(at[0]!, at[1]!, 1, 1).data];
    },
    [x, y, W, H],
  );
const near = async (page: Page, x: number, y: number, want: readonly number[], what: string) =>
  expect
    .poll(async () => {
      const got = await pixel(page, x, y);
      return got.every((v, i) => Math.abs(v - want[i]!) <= 6) ? 'ok' : got.join();
    }, what)
    .toBe('ok');

test('試玩：換零件與顏色、戴帽子藏獸耳、隨機與鎖住、上一步、造型碼', async ({ page }) => {
  const errors = await openTool(page, ID);
  const code = pm(page).getByRole('textbox', { name: '造型碼' });
  const first = await code.inputValue();
  const view = pm(page).locator('.pm-view');
  await partTab(page, '獸耳與角');
  await item(page, '貓耳').click();
  await expect(view).toHaveAttribute('aria-label', /貓耳/);
  await partTab(page, '帽子');
  await item(page, '尖頂帽').click();
  await expect(view).not.toHaveAttribute('aria-label', /貓耳/);
  await item(page, '不要').click();
  await expect(view).toHaveAttribute('aria-label', /貓耳/);
  await partTab(page, '瀏海');
  await pm(page).getByRole('button', { name: '顏色 #5b7be0' }).click();
  await expect(code).toHaveValue(/5b7be0/);
  await pm(page)
    .getByRole('checkbox', { name: /不要動/ })
    .check();
  const now = await code.inputValue();
  await pm(page).getByRole('button', { name: '隨機' }).click();
  await expect(code).not.toHaveValue(now);
  await expect(code).toHaveValue(/5b7be0/);
  await pm(page).getByRole('button', { name: '上一步' }).click();
  await expect(code).toHaveValue(now);
  await code.fill(first);
  await pm(page).getByRole('button', { name: '套用' }).click();
  await expect(view).not.toHaveAttribute('aria-label', /貓耳/);
  await code.fill('亂打的');
  await pm(page).getByRole('button', { name: '套用' }).click();
  await expect(pm(page).getByRole('status')).toContainText('這不是這個網頁的造型碼');
  expect(errors).toEqual([]);
});

test('放一份 PSD：包一層、剪裁、遮色片、色彩增值、藏起來的零件、換色圖層、帽子後', async ({
  page,
}) => {
  const errors = await openTool(page, ID);
  await drop(page, [psdFile(realPsd())]);
  await expect(page.getByText('放好了：4 個部位、7 個零件').first()).toBeVisible();
  /* 一開始：衣服左半紅、右半有影子；影子不會跑到衣服外面；草稿沒有放進來 */
  await near(page, 60, 200, [200, 60, 60, 255], '衣服');
  await near(page, 130, 200, [100, 30, 30, 255], '影子');
  await near(page, 180, 200, [0, 0, 0, 0], '衣服外面');
  await near(page, 100, 100, [240, 200, 180, 255], '身體');
  await expect(pm(page).locator('.pm-tab')).toHaveText(['帽子', '衣服', '身體']);
  /* 身體一定要選（沒有「不要」）；帽子後跟著帽子 */
  await partTab(page, '身體');
  await expect(item(page, '不要')).toHaveCount(0);
  await partTab(page, '帽子');
  await item(page, '草帽').click();
  await near(page, 100, 15, [230, 200, 90, 255], '帽子');
  await near(page, 30, 35, [120, 90, 20, 255], '帽子後面');
  /* 色彩增值的零件和下面的身體一起算 */
  await item(page, '陰影帽').click();
  await near(page, 100, 60, [120, 100, 90, 255], '疊在身體上');
  await near(page, 30, 35, [0, 0, 0, 0], '沒有後面的帽子');
  await item(page, '不要').click();
  /* 遮色片：斗篷只剩左半 */
  await partTab(page, '衣服');
  await item(page, '斗篷').click();
  await near(page, 40, 200, [60, 60, 200, 255], '斗篷');
  await near(page, 160, 200, [0, 0, 0, 0], '被遮掉的斗篷');
  await item(page, '洋裝').click();
  /* 給衣服顏色 */
  await tab(page, '顏色');
  await page
    .getByRole('radio', { name: '衣服', exact: true })
    .or(page.getByRole('button', { name: '衣服', exact: true }))
    .first()
    .click();
  await page.getByRole('button', { name: '加一個顏色' }).click();
  await partTab(page, '衣服');
  await pm(page).locator('.pm-dot[aria-label^="顏色 #"]').first().click();
  await expect.poll(async () => (await pixel(page, 60, 200))[1]! > 80).toBe(true);
  expect(errors).toEqual([]);
});

test('改過的 PSD 再放一次，設定還在；復原可以回到範例；讀不了的檔案說明原因', async ({ page }) => {
  const errors = await openTool(page, ID);
  await drop(page, [psdFile(realPsd())]);
  await expect(page.getByText(/放好了/).first()).toBeVisible();
  await rowOf(page, '帽子');
  await expect(page.getByTestId('picker-part-name')).toHaveValue('帽子');
  await flip(page, '可以選好幾個').click();
  await tab(page, '放圖');
  await drop(page, [psdFile(realPsd())]);
  await expect(page.getByTestId('picker-part-name')).toBeVisible();
  await rowOf(page, '帽子');
  await expect(flip(page, '可以選好幾個')).toBeChecked();
  await tab(page, '放圖');
  await expect(page.getByTestId('picker-count')).toContainText('現在有');
  await drop(page, [psdFile(Buffer.from('不是 PSD'), '壞掉.psd')]);
  await expect(page.getByText('放不進來').first()).toBeVisible();
  await drop(page, [psdFile(Buffer.from('8BPS'), '大.psb')]);
  await expect(page.getByText('讀不了 PSB，請另存成 PSD。').first()).toBeVisible();
  /* 動作太快時會併成一步，所以按到不能按為止 */
  const undo = page.getByRole('button', { name: /^復原/ });
  while (await undo.isEnabled()) await undo.click();
  await expect(page.getByTestId('picker-count')).toContainText('現在是範例');
  expect(errors).toEqual([]);
});

test('放 ZIP 與一組 PNG；在部位裡再加零件', async ({ page }) => {
  const errors = await openTool(page, ID);
  const [red, blue, gold] = await Promise.all([
    png([220, 40, 40, 255], [50, 50, 100, 200]),
    png([40, 40, 220, 255], [50, 50, 100, 200]),
    png([240, 200, 40, 255], [70, 20, 60, 30]),
  ]);
  const zip = Buffer.from(
    zipSync({ '圖/1_身體/紅.png': red, '圖/1_身體/藍.png': blue, '圖/2_帽/金.png': gold }),
  );
  await drop(page, [{ name: '一組.zip', mimeType: 'application/zip', buffer: zip }]);
  await expect(page.getByText('放好了：2 個部位、3 個零件').first()).toBeVisible();
  await near(page, 100, 150, [220, 40, 40, 255], '第一個身體');
  await tab(page, '放圖');
  await drop(page, [
    { name: '臉_甲.png', mimeType: 'image/png', buffer: red },
    { name: '帽_乙.png', mimeType: 'image/png', buffer: gold },
  ]);
  await expect(page.getByText('放好了：2 個部位、2 個零件').first()).toBeVisible();
  await page
    .locator('input[type=file][multiple]')
    .first()
    .setInputFiles([{ name: '丙.png', mimeType: 'image/png', buffer: blue }]);
  await partTab(page, '臉');
  await item(page, '丙').click();
  await near(page, 100, 150, [40, 40, 220, 255], '加進來的零件');
  expect(errors).toEqual([]);
});

test('匯出的網頁：捏角色、記住、網址帶造型、存全身與頭像', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, ID);
  await tab(page, '網頁');
  await page.getByRole('textbox', { name: '標題', exact: true }).fill('我的 <b>捏角色</b>');
  await page.getByRole('textbox', { name: '作者', exact: true }).fill('小明');
  await flip(page, '要賣錢的作品').click();
  const html = await openPlayerHtml(page, `${ID}-html`);
  expect(html).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  expect(html.length).toBeLessThan(6_000_000);
  await expect(page).toHaveTitle('我的 <b>捏角色</b>');
  await expect(page.locator('.pm-view[data-drawn]')).toBeVisible();
  await expect(pm(page)).toContainText('小明');
  await expect(pm(page).getByText('可以用在要賣錢的作品').first()).toBeVisible();
  await partTab(page, '衣服');
  await item(page, '和服').click();
  const code = pm(page).getByRole('textbox', { name: '造型碼' });
  const made = await code.inputValue();
  await page.reload();
  await expect(code).toHaveValue(made);
  await pm(page).getByRole('button', { name: '重來' }).click();
  await expect(code).not.toHaveValue(made);
  await page.goto(`/player.html#${made}`);
  await expect(code).toHaveValue(made);
  await pm(page).getByRole('button', { name: '存圖' }).click();
  const sheet = page.getByRole('dialog', { name: '存圖' });
  for (const [name, w, h] of [
    ['下載全身', 1000, 1200],
    ['下載頭像', 512, 512],
  ] as const) {
    const d = await download(page, () => sheet.getByText(name).click());
    expect(d.suggestedFilename()).toMatch(/\.png$/);
    const b = await bytesOf(d);
    expect([b.readUInt32BE(16), b.readUInt32BE(20)], name).toEqual([w, h]);
  }
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  /* 手機寬度不會左右捲 */
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect(errors).toEqual([]);
});

test('範例存成 PSD，再放回來看起來一樣', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, ID);
  const label = pm(page).locator('.pm-view');
  await expect(label).toHaveAttribute('aria-label', /./);
  const before = await label.getAttribute('aria-label');
  const d = await download(page, () =>
    page.getByRole('button', { name: '下載範例的 PSD' }).click(),
  );
  const psd = await bytesOf(d);
  expect(psd.subarray(0, 4).toString()).toBe('8BPS');
  await drop(page, [psdFile(psd)]);
  await expect(page.getByText('放好了：15 個部位、99 個零件').first()).toBeVisible({
    timeout: 60_000,
  });
  const words = (s: string | null) => [...new Set((s ?? '').split('；'))].sort();
  await expect
    .poll(async () => words(await label.getAttribute('aria-label')))
    .toEqual(words(before));
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await expect(page.locator('.pm-view[data-drawn]')).toBeVisible();
  await page.waitForTimeout(500);
});
