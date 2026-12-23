/** 動態圖形編排：圖層的增減與順序、時間表、登場與變化、拖曳位置、圖片與 Lottie、流光與挖洞、存出來的動圖、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'motion-layers';
const CANVAS = 'motion-canvas';
test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true }).first();
  await f.fill(String(value));
  await f.blur();
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, CANVAS);
  await act();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(before);
}
/** 停在整段的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const line = page.getByRole('slider', { name: '時間軸' });
  const b = (await line.boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 有顏色的點：幾個、重心在哪裡（0～1）、平均的紅綠藍 */
const ink = (page: Page) =>
  page.getByTestId(CANVAS).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let [n, x, y, r, g, b] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3]! > 60) {
        const at = i / 4;
        n++;
        x += at % c.width;
        y += Math.floor(at / c.width);
        r += d[i]!;
        g += d[i + 1]!;
        b += d[i + 2]!;
      }
    const k = Math.max(1, n);
    return { n, x: x / k / c.width, y: y / k / c.height, r: r / k, g: g / k, b: b / k };
  });
const names = (page: Page) =>
  page
    .getByRole('slider', { name: /離開的時間$/ })
    .evaluateAll((list) =>
      list.map((v) => v.getAttribute('aria-label')!.replace(/^「(.*)」.*$/, '$1')),
    );
const timeOf = (page: Page, name: string, side: '出現' | '離開') =>
  page
    .getByRole('slider', { name: `「${name}」${side}的時間` })
    .getAttribute('aria-valuenow')
    .then(Number);
/** 全部刪光，加一種圖層 */
async function only(page: Page, kind: string) {
  await tab(page, '圖層');
  while (await page.getByRole('button', { name: /^刪掉「/ }).count())
    await page
      .getByRole('button', { name: /^刪掉「/ })
      .first()
      .click();
  await button(page, `加${kind}`).click();
}
test('圖層：加、複製、關掉、刪掉、復原；清單和時間表的順序一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0.5);
  const first = await names(page);
  expect(first).toHaveLength(4);
  await tab(page, '圖層');
  await changes(page, () => button(page, '加圖形').click());
  expect(await names(page)).toHaveLength(5);
  await nextStep(page);
  await changes(page, () => page.getByRole('button', { name: '復原' }).click());
  await expect.poll(() => names(page)).toEqual(first);

  await button(page, '複製「雨夜的洋館」').click();
  await expect
    .poll(async () => (await names(page)).filter((v) => v === '雨夜的洋館').length)
    .toBe(2);
  await page.getByTestId('layer-text').fill('第二幕');
  await expect.poll(() => names(page)).toContain('第二幕');
  await changes(page, () => button(page, '刪掉「第二幕」').click());
  await expect.poll(() => names(page)).toEqual(first);
  await changes(page, () => button(page, '隱藏「斜條」').click());
  expect(errors).toEqual([]);
});

test('時間表：拖兩端、整條移動、方向鍵；沒到時間的不會出現', async ({ page }) => {
  const errors = await openTool(page, ID);
  await only(page, '圖形');
  await tab(page, '登場');
  await radio(page, '直接出現');
  const [name] = await names(page);
  const start = page.getByRole('slider', { name: `「${name}」出現的時間` });
  await start.scrollIntoViewIfNeeded();
  const b = (await start.boundingBox())!;
  const bar = (await page
    .getByRole('button', { name: new RegExp(`^移動「${name}」：`) })
    .boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + bar.width / 2, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
  const from = await timeOf(page, name!, '出現');
  expect(from).toBeGreaterThan(1.6);
  expect(from).toBeLessThan(2.4);
  await stopAt(page, 0.2);
  await expect.poll(async () => (await ink(page)).n).toBe(0);
  await stopAt(page, 0.8);
  await expect.poll(async () => (await ink(page)).n).toBeGreaterThan(500);

  const end = page.getByRole('slider', { name: `「${name}」離開的時間` });
  await end.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(() => timeOf(page, name!, '離開')).toBeCloseTo(3.5);
  await page.getByRole('button', { name: new RegExp(`^移動「${name}」：`) }).focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(() => timeOf(page, name!, '離開')).toBeCloseTo(3);
  await expect.poll(() => timeOf(page, name!, '出現')).toBeCloseTo(from - 0.5);
  expect(errors).toEqual([]);
});

test('登場、動作、中途變化：選了真的有變；變化開始前是原來的樣子', async ({ page }) => {
  const errors = await openTool(page, ID);
  await only(page, '圖形');
  await stopAt(page, 0.06);
  await tab(page, '登場');
  await radio(page, '直接出現');
  const full = (await ink(page)).n;
  await radio(page, '由大變小');
  await expect.poll(async () => Math.abs((await ink(page)).n - full)).toBeGreaterThan(300);
  await radio(page, '直接出現');

  await stopAt(page, 0.3);
  await tab(page, '動作');
  const calm = await canvasPrint(page, CANVAS);
  await changes(page, () => button(page, '旋轉').click());
  const card = page.getByRole('group', { name: '旋轉' });
  await expect(card).toBeVisible();
  await changes(page, () => button(page, '虛線流動').click());
  await button(page, '拿掉「旋轉」').click();
  await button(page, '拿掉「虛線流動」').click();
  await expect.poll(() => canvasPrint(page, CANVAS)).not.toBe(calm);

  await stopAt(page, 0.5);
  await tab(page, '變化');
  await button(page, '加一個變化').click();
  const step = page.getByRole('group', { name: '變化 1' });
  await expect(step.getByRole('spinbutton', { name: '從幾秒開始' })).toHaveValue(/^(1\.9|2)/);
  await step.getByRole('button', { name: '位置' }).click();
  await step.getByRole('spinbutton', { name: '左右' }).fill('80');
  await step.getByRole('spinbutton', { name: '左右' }).blur();
  await stopAt(page, 0.3);
  await expect.poll(async () => (await ink(page)).x).toBeLessThan(0.55);
  const before = await canvasPrint(page, CANVAS);
  await stopAt(page, 0.8);
  await expect.poll(async () => (await ink(page)).x).toBeGreaterThan(0.75);
  expect(await canvasPrint(page, CANVAS)).not.toBe(before);
  expect(errors).toEqual([]);
});

test('暫停時在預覽上拖曳：移到新的位置；播放時沒有框', async ({ page }) => {
  const errors = await openTool(page, ID);
  await only(page, '圖形');
  await tab(page, '登場');
  await radio(page, '直接出現');
  await stopAt(page, 0.4);
  const at = await ink(page);
  const c = (await page.getByTestId(CANVAS).boundingBox())!;
  await page.mouse.move(c.x + c.width * at.x, c.y + c.height * at.y);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width * 0.25, c.y + c.height * 0.3, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await ink(page)).x).toBeLessThan(0.3);
  await expect.poll(async () => (await ink(page)).y).toBeLessThan(0.36);
  await button(page, '播放').click();
  await expect(page.getByRole('button', { name: /^移動「[^」]*」$/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('圖片與 Lottie：放進來看得到；不是 Lottie 的說清楚；重新整理還在；不連到外面', async ({
  page,
}) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('example.com')) outside.push(r.url());
  });
  const errors = await openTool(page, ID);
  await only(page, '圖片');
  await stopAt(page, 0.5);
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = 80;
    const g = c.getContext('2d')!;
    g.fillStyle = '#d02020';
    g.fillRect(0, 0, 120, 80);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file][accept*="image"]')
    .first()
    .setInputFiles({ name: '紅.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect.poll(async () => (await ink(page)).r).toBeGreaterThan(180);
  await expect.poll(() => names(page)).toEqual(['紅']);

  await only(page, ' Lottie');
  const still = (k: unknown) => ({ a: 0, k });
  const box = {
    v: '5.7.0',
    fr: 30,
    ip: 0,
    op: 60,
    w: 200,
    h: 200,
    assets: [{ id: 'i0', w: 10, h: 10, u: 'https://example.com/', p: 'x.png', e: 0 }],
    layers: [
      {
        ty: 4,
        ip: 0,
        op: 60,
        st: 0,
        sr: 1,
        ind: 1,
        ks: {
          o: still(100),
          r: still(0),
          p: {
            a: 1,
            k: [
              { t: 0, s: [40, 100], i: { x: 1, y: 1 }, o: { x: 0, y: 0 } },
              { t: 60, s: [160, 100] },
            ],
          },
          a: still([0, 0, 0]),
          s: still([100, 100, 100]),
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              { ty: 'rc', p: still([0, 0]), s: still([60, 60]), r: still(0) },
              { ty: 'fl', c: still([0.1, 0.8, 0.2, 1]), o: still(100) },
              {
                ty: 'tr',
                p: still([0, 0]),
                a: still([0, 0]),
                s: still([100, 100]),
                r: still(0),
                o: still(100),
              },
            ],
          },
        ],
      },
    ],
  };
  const file = page.locator('input[type=file][accept*=".lottie"]');
  const json = (name: string, v: unknown) => ({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(v)),
  });
  await file.setInputFiles(json('壞.json', { a: 1 }));
  await expect(page.getByText('讀不了「壞.json」').first()).toBeVisible();
  await file.setInputFiles(json('方塊.json', box));
  await expect(page.getByText('有 1 張圖沒有包在檔案裡').first()).toBeVisible();
  /* 通知會蓋住右下角 */
  while (await button(page, '關閉通知').count()) await button(page, '關閉通知').first().click();
  await button(page, '總長改成和它一樣（2 秒）').click();
  await stopAt(page, 0.2);
  await expect.poll(async () => (await ink(page)).g).toBeGreaterThan(180);
  const left = (await ink(page)).x;
  await stopAt(page, 0.8);
  await expect.poll(async () => (await ink(page)).x).toBeGreaterThan(left + 0.05);

  await expect(page.getByText(/已自動儲存/)).toBeVisible();
  await page.reload();
  await expect(page.getByTestId(CANVAS)).toBeVisible();
  await stopAt(page, 0.5);
  await expect.poll(async () => (await ink(page)).g).toBeGreaterThan(180);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('流光只顯示在下面的圖形裡；挖洞會變透明；背景色與大小', async ({ page }) => {
  const errors = await openTool(page, ID);
  await only(page, '圖形');
  await tab(page, '登場');
  await radio(page, '直接出現');
  await stopAt(page, 0.5);
  const shape = (await ink(page)).n;
  await button(page, '加流光').click();
  await tab(page, '內容');
  await expect.poll(async () => (await ink(page)).n).toBeGreaterThan(shape * 2);
  for (const v of ['絲綢', '極光', '雲霧', '水光', '色團', '玻璃條'])
    await changes(page, () => radio(page, v));
  await tab(page, '質感');
  await page.getByRole('switch', { name: '只在下面那層裡顯示' }).click();
  await expect.poll(async () => Math.abs((await ink(page)).n - shape)).toBeLessThan(shape * 0.05);

  await tab(page, '畫面');
  await page.getByRole('switch', { name: '塗上背景色' }).click();
  await button(page, '方 480 × 480').click();
  await expect.poll(async () => (await ink(page)).n).toBe(480 * 480);
  await tab(page, '圖層');
  await tab(page, '質感');
  await page.getByRole('switch', { name: '只在下面那層裡顯示' }).click();
  await page.getByRole('combobox', { name: '和下面怎麼疊' }).click();
  await page.getByRole('option', { name: /^挖洞/ }).click();
  await expect.poll(async () => (await ink(page)).n).toBeLessThan(480 * 480 * 0.9);
  expect(errors).toEqual([]);
});

test('範例：換一個就整份換掉，可以復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await stopAt(page, 0.5);
  const first = await names(page);
  for (const name of ['大成功', '契約之印', '流光大字']) {
    await changes(page, () => radio(page, name));
    await nextStep(page);
  }
  expect(await names(page)).not.toEqual(first);
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(() => names(page)).toEqual(first);
  expect(errors).toEqual([]);
});

async function save(page: Page, format: string): Promise<Buffer> {
  await radio(page, format);
  await button(page, `匯出 ${format}`).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  return bytesOf(await download(page, () => link.click()));
}
test('匯出 APNG、WebP、GIF、PNG、連番：會動、透明、播幾次照設定', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, ID);
  await only(page, '圖形');
  await tab(page, '畫面');
  await button(page, '方 480 × 480').click();
  await setNumber(page, '總長', 1);
  await tab(page, '匯出');
  const apng = await save(page, 'APNG');
  const at = apng.indexOf('acTL');
  expect(at).toBeGreaterThan(0);
  expect(apng.readUInt32BE(at + 4)).toBeGreaterThan(5);
  expect(apng.readUInt32BE(at + 8)).toBe(0);
  expect(apng.indexOf('tRNS')).toBeGreaterThan(0);
  const webp = await save(page, 'WebP');
  expect(webp.subarray(8, 12).toString()).toBe('WEBP');
  expect(webp.indexOf('ANIM')).toBeGreaterThan(0);
  expect((await save(page, 'GIF')).subarray(0, 6).toString()).toBe('GIF89a');
  expect((await save(page, 'PNG')).indexOf('acTL')).toBe(-1);
  expect((await save(page, '連番 PNG')).subarray(0, 2).toString()).toBe('PK');
  await tab(page, '畫面');
  await radio(page, '只播一次');
  await tab(page, '匯出');
  const once = await save(page, 'APNG');
  expect(once.readUInt32BE(once.indexOf('acTL') + 8)).toBe(1);
  expect(errors).toEqual([]);
});

test('快捷鍵：刪掉、複製選的圖層；打字時不會刪掉圖層', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '圖層');
  await page.getByTestId('layer-text').focus();
  await page.keyboard.press('Delete');
  expect(await names(page)).toHaveLength(4);
  await page.getByRole('tab', { name: '圖層', exact: true }).focus();
  await page.keyboard.press('Control+d');
  await expect.poll(async () => (await names(page)).length).toBe(5);
  await page.getByRole('tab', { name: '圖層', exact: true }).focus();
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await names(page)).length).toBe(4);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await stopAt(page, 0.5);
  await page.mouse.move(0, 0);
});
