/** 設定圖與 3D 模型：切圖、找矛盾、草模、讀 3D 檔與對齊、姿勢找穿模、匯出、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { tinyVrm } from '../helpers/tinyVrm';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 20_000 });
test.describe.configure({ timeout: 90_000 });
const ID = 'sheet-model';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pick = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const status = (page: Page) => page.getByTestId('sheet-status');
/** 模型做好、分數算好了 */
const ready = (page: Page) => expect(status(page)).toContainText('重疊', { timeout: 45_000 });
const scoreNow = async (page: Page) =>
  Number(/重疊 ([\d.]+)%/.exec((await status(page).textContent()) ?? '')?.[1] ?? 0);

const undo = (page: Page) => page.getByRole('button', { name: /^復原/ }).click();
type Box = [number, number, number, number];
const RED = [210, 60, 60];
/** 用方塊畫的設定圖：白底，每一格 [x, y, 寬, 高] */
async function sheet(name: string, w: number, h: number, boxes: Box[]) {
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const [x, y, a, b] of boxes)
    for (let j = y; j < y + b; j++)
      for (let i = x; i < x + a; i++) data.set([...RED, 255], (j * w + i) * 4);
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(data, w, h)) };
}
/** T 字站的人，中心在 cx；side＝側面（沒有手） */
const person = (cx: number, side = false): Box[] => [
  [cx - 40, 40, 80, 100],
  [cx - (side ? 20 : 30), 140, side ? 40 : 60, 260],
  ...(side ? [] : [[cx - 130, 170, 260, 30] as Box]),
];
/** 一個直立的方塊人（OBJ，公尺，z 朝上） */
const BLOCK = (() => {
  const v = [0, 1.6]
    .flatMap((z) => [
      [-0.2, -0.1, z],
      [0.2, -0.1, z],
      [0.2, 0.1, z],
      [-0.2, 0.1, z],
    ])
    .map((p) => `v ${p.join(' ')}`);
  const f = ['4 3 2 1', '5 6 7 8', '1 2 6 5', '2 3 7 6', '3 4 8 7', '4 1 5 8'].map((x) => `f ${x}`);
  return Buffer.from(['o 方塊', ...v, ...f].join('\n'));
})();
const modelInput = (page: Page) => page.locator('input[type=file][accept*=".glb"]');

test('範例：捏出草模、轉動、疊圖、跳到每個角度', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  expect(await scoreNow(page)).toBeGreaterThan(92);
  const view = page.getByTestId('sheet-3d');
  await btn(page, '左側').first().click();
  await expect(view).toHaveAttribute('data-yaw', '90');
  await ready(page);
  await view.focus();
  await page.keyboard.press('ArrowRight');
  await expect(view).toHaveAttribute('data-yaw', '95');
  await expect(status(page)).toContainText('這個角度沒有設定圖');
  const b = (await view.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 100, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(view).toHaveAttribute('data-yaw', '45');
  await btn(page, '回到正面').click();
  await expect(view).toHaveAttribute('data-yaw', '0');
  /* 模型蓋住的地方是滿的，差異圖幾乎都是灰的 */
  await pick(page, '差在哪裡');
  await pick(page, '灰模');
  await tab(page, '比對');
  await expect(page.getByTestId('score-mean')).toContainText('平均重疊');
  expect(errors).toEqual([]);
});

test('放三視圖：切成三個、說得出矛盾、改角度、復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  const input = page.locator('input[type=file]').first();
  /* 背面的右手短一截；右邊的小方塊是色票 */
  await input.setInputFiles(
    await sheet('三視圖.png', 1100, 440, [
      ...person(180),
      ...person(480, true),
      [740, 40, 80, 100],
      [750, 140, 60, 260],
      [650, 170, 200, 30],
      [1040, 60, 30, 30],
    ]),
  );
  await expect(page.getByText('切出 3 個角度').first()).toBeVisible();
  await ready(page);
  const list = page.getByLabel('設定圖的角度');
  await expect(list).toContainText('左側');
  await expect(page.getByLabel('設定圖的檢查')).toContainText('正面和背面應該左右相反');
  await page.getByText('左側', { exact: true }).last().click();
  await btn(page, '左右側對調').click();
  await expect(list).toContainText('右側');
  await undo(page);
  await expect(list).toContainText('左側');
  await btn(page, '換回範例設定圖').click();
  await expect(page.getByText('現在是本站做的範例八面圖。')).toBeVisible();
  expect(errors).toEqual([]);
});

test('放模型：OBJ 自動立起來並對齊，壞檔有說明而且不換掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles([
      await sheet('正.png', 300, 440, [[100, 20, 100, 400]]),
      await sheet('側.png', 300, 440, [[125, 20, 50, 400]]),
    ]);
  await expect(page.getByText('切出 2 個角度').first()).toBeVisible();
  await tab(page, '模型');
  await modelInput(page).setInputFiles({ name: '方塊.obj', mimeType: 'text/plain', buffer: BLOCK });
  await expect(page.getByText('現在的檔案：方塊')).toBeVisible();
  await expect(page.getByTestId('model-stats')).toContainText('12');
  await expect.poll(() => scoreNow(page), { timeout: 30_000 }).toBeGreaterThan(97);
  await modelInput(page).setInputFiles({
    name: '壞掉.glb',
    mimeType: 'model/gltf-binary',
    buffer: Buffer.from('不是模型'),
  });
  await expect(page.getByText('這不是 GLB 或 VRM 檔，或檔案不完整。').first()).toBeVisible();
  await expect(page.getByText('現在的檔案：方塊')).toBeVisible();
  await modelInput(page).setInputFiles({
    name: '人.blend',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('BLENDER'),
  });
  await expect(page.getByText('.blend 只有 Blender 讀得懂').first()).toBeVisible();
  /* 重新整理後模型還在 */
  await expect(page.getByText(/已自動儲存/).first()).toBeVisible();
  await page.reload();
  await tab(page, '模型');
  await expect(page.getByText('現在的檔案：方塊')).toBeVisible();
  await ready(page);
  expect(errors).toEqual([]);
});

test('範例模型：比得出差在哪裡、藏起一件、擺姿勢找穿模', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '模型');
  await pick(page, '範例模型（和範例設定圖有幾處不一樣）');
  await expect(page.getByTestId('model-stats')).toContainText('115', { timeout: 30_000 });
  await ready(page);
  await expect.poll(() => scoreNow(page), { timeout: 30_000 }).toBeGreaterThan(75);
  expect(await scoreNow(page)).toBeLessThan(90);
  await page.getByRole('button', { name: '每一件' }).click();
  await page.getByRole('switch', { name: '頭髮' }).click();
  await expect(page.getByRole('switch', { name: '頭髮' })).not.toBeChecked();
  await undo(page);
  await tab(page, '姿勢');
  await btn(page, '檢查每個姿勢').click();
  await expect(page.getByTestId('pierce-result')).toContainText('穿出', { timeout: 60_000 });
  await btn(page, '原本的站姿').click();
  await btn(page, '回到正面').click();
  await ready(page);
  expect(errors).toEqual([]);
});

test('VRM：認得骨架、可以擺姿勢', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '模型');
  await modelInput(page).setInputFiles({
    name: '方塊人.vrm',
    mimeType: 'model/gltf-binary',
    buffer: Buffer.from(tinyVrm()),
  });
  await expect(page.getByText('現在的檔案：方塊人')).toBeVisible();
  await expect(page.getByTestId('model-stats')).toContainText('204');
  await tab(page, '姿勢');
  await expect(page.getByText('要有骨架的模型才能擺')).toHaveCount(0);
  const picture = () =>
    page.getByTestId('sheet-3d').evaluate((e) => (e as HTMLCanvasElement).toDataURL());
  const before = await picture();
  await btn(page, '跑步').click();
  await expect.poll(picture).not.toBe(before);
  expect(errors).toEqual([]);
});

test('匯出：草模 GLB、給 dollkit 的 ZIP、輪廓表、圖片', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '匯出');
  const save = async (format: string, name: RegExp) => {
    await pick(page, format);
    await btn(page, `匯出 ${format}`).click();
    const link = page.getByRole('link', { name: '下載' }).last();
    await expect(link).toHaveAttribute('download', name, { timeout: 30_000 });
    return bytesOf(await download(page, () => link.click()));
  };
  const glb = await save('草模 GLB', /草模\.glb$/);
  expect(glb.subarray(0, 4).toString()).toBe('glTF');
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const pos = json.accessors[json.meshes[0].primitives[0].attributes.POSITION];
  expect(pos.max[1]).toBeGreaterThan(0.9);
  const zip = unzipSync(await save('給 dollkit', /dollkit\.zip$/));
  expect(Object.keys(zip).sort()).toEqual(['ref.png', 'views.json', '輪廓表.csv']);
  const views = JSON.parse(Buffer.from(zip['views.json']!).toString());
  expect(views.views.front.yaw).toBe(0);
  expect(Object.keys(views.views)).toHaveLength(8);
  const csv = (await save('輪廓表 CSV', /輪廓表\.csv$/)).toString('utf8');
  expect(csv).toContain('正面,0,50,');
  await pick(page, '全部');
  await btn(page, '匯出 PNG').click();
  const png = page.getByTestId('export-result').first().getByRole('link', { name: '下載' });
  await expect(png).toHaveAttribute('download', /全部角度對照\.png$/, { timeout: 30_000 });
  expect(errors).toEqual([]);
});

test('F23 草模送到「3D 角色檢視器」裝上骨架', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '匯出');
  const opened = page.waitForEvent('popup');
  await btn(page, '到「3D 角色檢視器」裝上骨架').click();
  const viewer = await opened;
  await expect(viewer.getByTestId('figure-canvas')).toHaveAttribute('data-ready', 'glb', {
    timeout: 45_000,
  });
  await btn(viewer, '裝上骨架').click();
  await expect(viewer.locator('[data-joint=head]')).toBeVisible({ timeout: 30_000 });
  await btn(viewer, '裝上骨架').click();
  await expect(btn(viewer, '拿掉骨架')).toBeVisible({ timeout: 30_000 });
  /* 給人看的一張 */
  await viewer.screenshot({ path: test.info().outputPath('rigged.png') });
  expect(errors).toEqual([]);
});

test('展示動畫：會播，可以換直式', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await tab(page, '動畫');
  await pick(page, '動畫');
  await pick(page, '9:16');
  const time = page.getByRole('slider', { name: '時間軸' });
  await expect
    .poll(async () => Number(await time.getAttribute('aria-valuenow')), { timeout: 20_000 })
    .toBeGreaterThan(1);
  const size = await page.getByTestId('sheet-motion').evaluate((e) => {
    const c = (e instanceof HTMLCanvasElement ? e : e.querySelector('canvas'))!;
    return c.width / c.height;
  });
  expect(size).toBeCloseTo(9 / 16, 1);
  expect(errors).toEqual([]);
});

visualTests(ID, ready);
