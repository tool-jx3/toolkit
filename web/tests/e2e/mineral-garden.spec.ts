/** 礦石培育：種一顆、圖鑑、造型與光線、我的礦石、道具卡、圖片與動畫、3D 檔、玩家自己種的網頁、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openPlayerHtml, openTool, visualTests } from './docToolHelpers';

const ID = 'mineral-garden';
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** 用同一個引擎拍一張小圖：透明的地方占多少、不透明的平均顏色 */
const shot = (page: Page) =>
  page.evaluate(() => {
    const g = (window as unknown as { __garden: { engine(): Shooter } }).__garden;
    interface Shooter {
      shoot(ctx: CanvasRenderingContext2D, w: number, h: number, phase: number): void;
    }
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 72;
    const ctx = c.getContext('2d') as CanvasRenderingContext2D;
    g.engine().shoot(ctx, 96, 72, 0.12);
    const d = ctx.getImageData(0, 0, 96, 72).data;
    let n = 0;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) {
      if ((d[i + 3] as number) < 128) continue;
      n++;
      for (let k = 0; k < 3; k++) sum[k] = (sum[k] as number) + (d[i + k] as number);
    }
    return { solid: n / (96 * 72), rgb: sum.map((v) => Math.round(v / Math.max(1, n))) };
  });
const ready = (page: Page) =>
  page.waitForFunction(() =>
    Boolean((window as unknown as { __garden?: { engine(): unknown } }).__garden?.engine()),
  );
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = JSON.stringify(await shot(page));
  await act();
  await expect.poll(async () => JSON.stringify(await shot(page))).not.toBe(before);
}
async function save(page: Page, format: string, label = `匯出 ${format}`) {
  await button(page, label).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('種一顆：選種子、餵五天、記進圖鑑，重新整理還在', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await page.getByTestId('seed-dusk').click();
  await page.getByTestId('feed-water').click();
  await button(page, '收回上一樣').click();
  await expect(page.getByText('第 1 天，共 5 天')).toBeVisible();
  for (let i = 0; i < 5; i++) await page.getByTestId('feed-iron').click();
  await expect(page.getByRole('heading', { name: '紫水晶' })).toBeVisible();
  await expect(page.getByTestId('garden-result')).toContainText('新發現');
  await page.reload();
  await expect(page.getByRole('heading', { name: '紫水晶' })).toBeVisible();
  await tab(page, '圖鑑');
  await expect(page.getByRole('heading', { name: '種出 1 種，共 66 種' })).toBeVisible();
  await button(page, '紫水晶').click();
  await expect(page.getByTestId('garden-peek')).toContainText('種出');
  /* 還沒種出來的只給配方 */
  await button(page, '還沒種出來的礦石 1').click();
  await expect(page.getByTestId('garden-peek')).toContainText('還沒種出來。試試看：');
  await button(page, '全部翻開').click();
  await button(page, '鑽石').click();
  await expect(page.getByTestId('garden-peek')).toContainText('配方：');
  await button(page, '清空紀錄').click();
  await page.getByRole('button', { name: '復原' }).last().click();
  await expect(page.getByRole('heading', { name: '種出 1 種，共 66 種' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('造型與光線：換了畫面就會變；轉動、縮放與鍵盤', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '造型');
  await changes(page, () => button(page, '隨機做一顆').click());
  await changes(page, () => page.getByText('方塊', { exact: true }).click());
  await changes(page, () => radio(page, '一根'));
  await changes(page, () => radio(page, '彩虹'));
  await tab(page, '光線');
  for (const name of ['紫外光', '血月', '洞窟', '雪地'])
    await changes(page, () => radio(page, name));
  await radio(page, '沒有');
  await page.getByRole('switch', { name: '有底色' }).click();
  await expect.poll(async () => (await shot(page)).solid).toBeLessThan(0.7);
  const view = () =>
    page.evaluate(
      () =>
        (window as unknown as { __garden: { engine(): { getView(): object } } }).__garden
          .engine()
          .getView() as { yaw: number; zoom: number },
    );
  const canvas = page.getByTestId('garden-canvas');
  const a = await view();
  const b = (await canvas.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 90, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await view()).yaw).not.toBe(a.yaw);
  await canvas.focus();
  const z = (await view()).zoom;
  await page.keyboard.press('+');
  await expect.poll(async () => (await view()).zoom).toBeGreaterThan(z);
  expect(errors).toEqual([]);
});

test('匯出：透明的圖、會動的圖、道具卡、GLB 與 STL', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '匯出');
  await page.getByRole('switch', { name: '有底色' }).click();
  await page.evaluate(() => {
    const g = (window as unknown as { __garden: { edit(f: (d: Loose) => void): void } }).__garden;
    interface Loose {
      stage: string;
      drift: string;
      move: string;
      seconds: number;
    }
    g.edit((d) => {
      d.stage = 'none';
      d.drift = 'none';
      d.move = 'grow';
      d.seconds = 2;
    });
  });
  const png = await save(page, 'PNG');
  expect(png.name).toBe('紫水晶.png');
  const alpha = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.drawImage(img, 0, 0);
    const at = (u: number, v: number) =>
      x.getImageData(Math.floor(u * c.width), Math.floor(v * c.height), 1, 1).data[3];
    return [c.width, c.height, at(0.01, 0.01), at(0.5, 0.6)];
  }, png.bytes.toString('base64'));
  expect(alpha).toEqual([1600, 1200, 0, 255]);

  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option').first().click();
  const gif = await save(page, 'GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');

  await radio(page, '道具卡');
  await radio(page, '夜色卡');
  const card = await save(page, 'PNG');
  expect(card.name).toContain('道具卡');
  await radio(page, '3D 檔');
  const glb = await save(page, 'GLB');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  await page.getByText('STL', { exact: true }).first().click();
  const stl = await save(page, 'STL');
  expect(stl.bytes.length).toBe(84 + stl.bytes.readUInt32LE(80) * 50);
  expect(errors).toEqual([]);
});

test('玩家的網頁：只放我的礦石，種出目標就看到訊息，圖鑑記得', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '說明');
  await page.getByRole('textbox', { name: '名字', exact: true }).fill('鐘塔之心');
  await tab(page, '匯出');
  await radio(page, '玩家種');
  await button(page, '存「鐘塔之心」').click();
  await page.getByRole('spinbutton', { name: '至少要給爐火' }).fill('2');
  await page.getByRole('spinbutton', { name: '至少要給爐火' }).blur();
  await page.getByRole('combobox', { name: '要種出哪一種' }).click();
  await page.getByRole('option', { name: '鐘塔之心（我的）' }).click();
  await page.getByRole('textbox', { name: '顯示的話' }).fill('鑰匙在第三個齒輪裡');
  const html = await openPlayerHtml(page, 'garden-html');
  expect(html).not.toMatch(/<script[^>]+src=/);
  expect(html.length).toBeLessThan(400_000);
  await page.getByRole('button', { name: '開始種' }).click();
  await page.getByRole('button', { name: /^露珠/ }).click();
  for (const name of ['月光', '一滴血', '爐火', '爐火', '泉水'])
    await page.getByRole('button', { name }).click();
  await expect(page.getByRole('heading', { name: /鐘塔之心/ })).toBeVisible();
  await expect(page.getByText('鑰匙在第三個齒輪裡')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /^圖鑑 1／/ }).click();
  await expect(page.getByRole('button', { name: /鐘塔之心/ })).toBeVisible();
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page);
  await tab(page, '造型');
  await page.waitForTimeout(1500);
});
