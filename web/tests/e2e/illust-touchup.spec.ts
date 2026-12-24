/** 插圖調整與消除：前後對照、滑桿、塗了消掉、AI 模型（假的）、簽名、多張匯出、專案檔、視覺回歸 */
import { createHash } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { decodePng } from '../../src/core/decode/png';
import { encodePng } from '../../src/core/encode/png';
import { FAKE_LAMA_COLOR, fakeLamaModel } from '../helpers/onnx';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'illust-touchup';
const W = 400;
const H = 300;
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const after = (page: Page) => page.getByTestId('after');

/** 藍灰的底，中間有一塊紅色的東西 */
async function picture(name: string) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      d.set(
        Math.abs(x - 200) < 20 && Math.abs(y - 150) < 20
          ? [220, 30, 30, 255]
          : [110, 130, 160, 255],
        (y * W + x) * 4,
      );
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(d, W, H)) };
}
async function load(page: Page, ...names: string[]) {
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await Promise.all(names.map(picture)));
  await expect(after(page)).toHaveAttribute('data-sharp', 'true');
}
/** 預覽畫布上一點的顏色（圖的座標） */
const color = (page: Page, id: string, x: number, y: number): Promise<number[]> =>
  page.getByTestId(id).evaluate(
    (e, [px, py]) => {
      const c = e as HTMLCanvasElement;
      return [...c.getContext('2d')!.getImageData(px!, py!, 1, 1).data];
    },
    [x, y],
  );
async function stroke(page: Page, from: [number, number], to: [number, number], right = false) {
  const b = (await page.getByTestId('paint-layer').boundingBox())!;
  const at = ([x, y]: [number, number]) =>
    [b.x + (x / W) * b.width, b.y + (y / H) * b.height] as const;
  const button = right ? ('right' as const) : ('left' as const);
  await page.mouse.move(...at(from));
  await page.mouse.down({ button });
  await page.mouse.move(...at(to), { steps: 8 });
  await page.mouse.up({ button });
}
async function brush(page: Page, size: number) {
  const v = page.getByRole('spinbutton', { name: '粗細' });
  await v.fill(String(size));
  await v.blur();
}
/** 把中間的東西整個塗滿 */
const cover = async (page: Page) => {
  await brush(page, 150);
  await stroke(page, [190, 150], [212, 150]);
};
const isRed = ([r, g]: number[]) => r! > g! + 80;

test('放圖、前後對照的分隔線、滑桿、組合、自動補正、復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await load(page, '圖.png');
  await expect(page.getByTestId('file-name')).toHaveText('圖.png（400 × 300）');

  const line = page.getByTestId('divider');
  await expect(line).toHaveAttribute('aria-valuenow', '50');
  await line.focus();
  await page.keyboard.press('ArrowRight');
  await expect(line).toHaveAttribute('aria-valuenow', '52');
  const b = (await line.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 60);
  await page.mouse.down();
  await page.mouse.move(b.x - 120, b.y + 60, { steps: 5 });
  await page.mouse.up();
  expect(Number(await line.getAttribute('aria-valuenow'))).toBeLessThan(45);

  await tab(page, '調整');
  const was = await color(page, 'after', 50, 50);
  const slider = page.getByRole('spinbutton', { name: '亮度' });
  await slider.fill('80');
  await slider.blur();
  await expect
    .poll(async () => (await color(page, 'after', 50, 50))[0])
    .toBeGreaterThan(was[0]! + 20);
  /* 原圖那一層不變 */
  expect((await color(page, 'before', 50, 50)).slice(0, 3)).toEqual([110, 130, 160]);
  await btn(page, '黑白').click();
  await expect
    .poll(async () => {
      const c = await color(page, 'after', 50, 50);
      return Math.abs(c[0]! - c[2]!);
    })
    .toBeLessThan(3);
  await page.keyboard.press('Control+z');
  await expect(slider).toHaveValue('80');

  await radio(page, '清晰');
  await expect(slider).toBeDisabled();
  await btn(page, '換成滑桿自己調').click();
  await expect(slider).toBeEnabled();
  await expect(slider).not.toHaveValue('80');
  await btn(page, '全部歸零').click();
  await expect
    .poll(async () => (await color(page, 'after', 50, 50)).slice(0, 3))
    .toEqual([110, 130, 160]);
  expect(errors).toEqual([]);
});

test('我的組合：存起來、重新整理後還在、套用、刪掉', async ({ page }) => {
  await openTool(page, ID);
  await tab(page, '調整');
  const slider = page.getByRole('spinbutton', { name: '冷暖' });
  await slider.fill('33');
  await slider.blur();
  await page.getByRole('textbox', { name: '名稱' }).fill('暖暖的');
  await btn(page, '存起來').click();
  await btn(page, '全部歸零').click();
  await expect(slider).toHaveValue('0');
  await page.reload();
  await tab(page, '調整');
  await btn(page, '暖暖的').click();
  await expect(slider).toHaveValue('33');
  await btn(page, '刪除「暖暖的」').click();
  await expect(btn(page, '暖暖的')).toHaveCount(0);
});

test('快速補圖：塗、右鍵擦、消掉、復原、全部還原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await load(page, '圖.png');
  await tab(page, '消除');
  const go = btn(page, '消掉塗的地方');
  await expect(go).toBeDisabled();
  await cover(page);
  await expect(go).toBeEnabled();
  const green = () =>
    page.getByTestId('marks').evaluate((e) => {
      const c = e as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]! > 100) n++;
      return n;
    });
  const all = await green();
  expect(all).toBeGreaterThan(2000);
  await stroke(page, [215, 150], [225, 150], true);
  expect(await green()).toBeLessThan(all);
  await page.keyboard.press('Control+z');
  await expect.poll(green).toBe(all);

  expect(isRed(await color(page, 'after', 200, 150))).toBe(true);
  await go.click();
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(false);
  const [r, , b] = await color(page, 'after', 200, 150);
  const [r0, , b0] = await color(page, 'after', 60, 60);
  expect(Math.abs(r! - r0!)).toBeLessThan(6);
  expect(Math.abs(b! - b0!)).toBeLessThan(6);
  await expect.poll(green).toBe(0);
  /* 一步復原：圖和綠色都回來 */
  await page.keyboard.press('Control+z');
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(true);
  await expect.poll(green).toBe(all);
  await page.keyboard.press('Control+y');
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(false);
  await btn(page, '這張的消除全部還原').click();
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(true);
  expect(errors).toEqual([]);
});

test('動漫專用 AI：沒下載不能用、下載、消掉、刪除模型', async ({ page }) => {
  const model = Buffer.from(fakeLamaModel());
  const url = 'https://models.invalid/lama.onnx';
  let requests = 0;
  await page.route('https://models.invalid/**', (r) => {
    requests++;
    return r.fulfill({
      status: 200,
      body: model,
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.addInitScript(
    (s) => {
      (window as unknown as { __illustTouchupModel: unknown }).__illustTouchupModel = s;
    },
    {
      id: 'test-lama',
      url,
      bytes: model.length,
      sha256: createHash('sha256').update(model).digest('hex'),
      name: '測試用的假模型',
      source: '測試',
      license: 'MIT',
      homepage: url,
    },
  );
  const errors = await openTool(page, ID);
  await load(page, '圖.png');
  await tab(page, '調整');
  await btn(page, '全部歸零').click();
  await tab(page, '消除');
  await radio(page, '動漫專用 AI');
  await cover(page);
  await expect(btn(page, '消掉塗的地方')).toBeDisabled();
  expect(requests).toBe(0);
  await btn(page, /^下載模型/).click();
  await expect(page.getByText('模型已下載')).toBeVisible();
  await page.getByRole('switch', { name: '顏色融進旁邊' }).click();
  await btn(page, '消掉塗的地方').click();
  const want = FAKE_LAMA_COLOR.map((v) => Math.round(v * 255));
  await expect
    .poll(
      async () => {
        const c = await color(page, 'after', 200, 150);
        return Math.max(...want.map((v, i) => Math.abs(v - c[i]!)));
      },
      { timeout: 40_000 },
    )
    .toBeLessThan(3);
  await expect(page.getByText('用處理器算。')).toBeVisible();
  await btn(page, '刪除已下載的模型').click();
  await page.getByRole('alertdialog').getByRole('button', { name: /刪除/ }).click();
  await expect(btn(page, /^下載模型/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('簽名：打開、九宮格、拖曳、拖圓點改大小；圖片簽名', async ({ page }) => {
  const errors = await openTool(page, ID);
  await load(page, '圖.png');
  await tab(page, '簽名');
  await page.getByRole('switch', { name: '加上簽名' }).click();
  await page.getByRole('textbox', { name: '寫什麼' }).fill('Miu');
  const sign = page.getByTestId('sign');
  const stage = (await after(page).boundingBox())!;
  const center = async () => {
    const b = (await sign.boundingBox())!;
    return [
      (b.x + b.width / 2 - stage.x) / stage.width,
      (b.y + b.height / 2 - stage.y) / stage.height,
    ];
  };
  expect((await center())[0]).toBeGreaterThan(0.7);
  await page.getByRole('radio', { name: /左上/ }).click();
  await expect.poll(async () => (await center())[0]).toBeLessThan(0.3);
  const handle = (await page.getByTestId('sign-move').boundingBox())!;
  const [x, y] = [handle.x + handle.width / 2, handle.y + handle.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2, { steps: 6 });
  await page.mouse.up();
  const [cx, cy] = await center();
  expect(Math.abs(cx! - 0.5)).toBeLessThan(0.02);
  expect(Math.abs(cy! - 0.5)).toBeLessThan(0.02);
  const wide = (await sign.boundingBox())!.width;
  const dot = (await page.getByTestId('sign-size').boundingBox())!;
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
  await page.mouse.down();
  await page.mouse.move(dot.x + 60, dot.y + 40, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await sign.boundingBox())!.width).toBeGreaterThan(wide * 1.5);
  /* 拖一次是一步 */
  await page.keyboard.press('Control+z');
  await expect.poll(async () => Math.abs((await sign.boundingBox())!.width - wide)).toBeLessThan(2);

  await radio(page, '圖片');
  await expect(page.getByTestId('sign-move')).toHaveCount(0);
  await page
    .getByRole('group', { name: '拖放或貼上簽名圖' })
    .locator('input[type=file]')
    .setInputFiles(await picture('簽名.png'));
  await expect(page.getByTestId('sign-move')).toBeVisible();
  expect(errors).toEqual([]);
});

test('多張：切換、拿掉；一次匯出全部；只存消除的和原圖一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await load(page, '甲.png', '乙.png', '丙.png');
  await expect(page.getByTestId('counter')).toHaveText('1／3');
  await page.keyboard.press('d');
  await expect(page.getByTestId('file-name')).toContainText('乙.png');
  await tab(page, '匯出');
  await radio(page, '全部 3 張');
  await btn(page, '匯出 PNG').click();
  const result = page.getByRole('region', { name: '匯出' });
  const zip = result.getByRole('button', { name: /ZIP/ });
  await expect(zip).toBeVisible({ timeout: 30_000 });
  const files = unzipSync(await bytesOf(await download(page, () => zip.click())));
  expect(Object.keys(files).sort()).toEqual(['丙_調整.png', '乙_調整.png', '甲_調整.png'].sort());
  const done = decodePng(files['乙_調整.png']!);
  expect([done.width, done.height]).toEqual([W, H]);
  expect([...done.rgba.slice(0, 3)]).not.toEqual([110, 130, 160]);

  await radio(page, '這一張');
  await radio(page, '只有消除');
  await btn(page, '匯出 PNG').click();
  const link = result.getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', '乙_消除.png');
  const plain = decodePng(await bytesOf(await download(page, () => link.click())));
  expect([...plain.rgba.slice(0, 3)]).toEqual([110, 130, 160]);

  await tab(page, '圖片');
  await btn(page, '全部拿掉').click();
  await expect(after(page)).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('counter')).toContainText('／3');
  expect(errors).toEqual([]);
});

test('專案檔：圖、補好的地方、簽名一起存了再開', async ({ page }) => {
  const errors = await openTool(page, ID);
  await load(page, '圖.png');
  await tab(page, '消除');
  await cover(page);
  await btn(page, '消掉塗的地方').click();
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(false);
  await btn(page, '專案').click();
  const saved = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const file = { name: 'a.zip', mimeType: 'application/zip', buffer: await bytesOf(saved) };
  await btn(page, '這張的消除全部還原').click();
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(true);
  await btn(page, '專案').click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles(file);
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect.poll(async () => isRed(await color(page, 'after', 200, 150))).toBe(false);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await btn(page, '用範例圖試試').click();
  await expect(after(page)).toHaveAttribute('data-sharp', 'true', { timeout: 20_000 });
  await expect(page.getByRole('list', { name: '放進來的圖片' }).locator('img')).toHaveCount(2);
});
