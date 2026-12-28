/**
 * 3D 角色檢視器。規格：docs/refactor/specs/figure-viewer.md 第 6 節。
 * DAZ 的測試檔是 tests/helpers/dazPack.ts 做的小人，不是真的 DAZ 商品。
 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { toBvh } from '@/tools/motion-capture/bvh';
import { STANDARD_REST } from '@/tools/motion-capture/humanoid';
import { sampleClip } from '@/tools/motion-capture/samples';
import { dazZip } from '../helpers/dazPack';
import { plainMan } from '../helpers/plainMan';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { tinyVrm } from '../helpers/tinyVrm';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'figure-viewer';
/* 開頁要現做一個角色；沒有顯示卡的機器慢 */
test.describe.configure({ timeout: 90_000 });

const main = (page: Page) => page.getByRole('main');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const canvas = (page: Page) => page.getByTestId('figure-canvas');
const ready = (page: Page, kind: string) =>
  expect(canvas(page)).toHaveAttribute('data-ready', kind, { timeout: 45_000 });
const button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true });
const spin = async (page: Page, name: string, value: number) => {
  const box = main(page).getByRole('spinbutton', { name }).first();
  await box.fill(String(value));
  await box.press('Enter');
};
async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await ready(page, 'vrm');
  return errors;
}
const put = (page: Page, name: string, buffer: Uint8Array | string) =>
  page
    .locator('input[type=file][accept*=".duf"]')
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(buffer) });
async function openGirl(page: Page) {
  await put(page, 'girl.zip', dazZip());
  await ready(page, 'daz');
}
const shelf = (page: Page, name: string) =>
  page.getByRole('group', { name: '種類' }).getByRole('button', { name, exact: true }).click();
const parts = (page: Page) => page.getByTestId('parts').getByRole('listitem');

/** 小張、透明、沒有影子：好量 */
async function small(page: Page) {
  await tab(page, '畫面');
  await main(page).getByRole('switch', { name: '地上的影子' }).click();
  await tab(page, '匯出');
  await spin(page, '長邊', 160);
  await main(page).getByRole('switch', { name: '有底色' }).click();
}
async function make(page: Page, format: string): Promise<{ name: string; bytes: Buffer }> {
  await tab(page, '匯出');
  const pick = main(page).getByRole('combobox', { name: '格式' });
  if ((await pick.textContent()) !== format) {
    await pick.click();
    await page.getByRole('option', { name: format, exact: true }).click();
  }
  const link = main(page).getByRole('link', { name: '下載', exact: true });
  const old = (await link.count()) ? await link.getAttribute('href') : '';
  await button(page, `匯出 ${format}`).click();
  await expect(link).not.toHaveAttribute('href', old ?? '', { timeout: 60_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}
/** 人在圖上的範圍（比例）、平均顏色 */
function look(png: Buffer) {
  const chunks = parseChunks(new Uint8Array(png));
  const { width, height, colorType } = readIhdr(chunks);
  const data = chunks.filter((c) => c.type === 'IDAT').flatMap((c) => [...c.data]);
  const px = decodePixels(new Uint8Array(data), width, height, colorType);
  let [top, bottom, left, right, n, r, b] = [height, 0, width, 0, 0, 0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (px[i + 3]! < 200) continue;
      n++;
      r += px[i]!;
      b += px[i + 2]!;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  return {
    width,
    height,
    corner: px[3]!,
    solid: n / (width * height),
    tall: (bottom - top) / height,
    wide: (right - left) / width,
    red: r / n,
    blue: b / n,
  };
}

test('F01 F03 F04 F05 F08 DAZ 的 ZIP：開角色、穿衣服、換材質、體型、姿勢檔，重新整理後再放一次還在', async ({
  page,
}) => {
  const errors = await open(page);
  await openGirl(page);
  await expect(page.getByTestId('parts')).toBeHidden();
  await shelf(page, '衣服');
  await button(page, 'Shirt').click();
  await expect(parts(page)).toHaveCount(2);
  await shelf(page, '頭髮');
  await button(page, 'Hat').click();
  await expect(parts(page)).toHaveCount(3);

  await small(page);
  const blue = look((await make(page, 'PNG')).bytes);
  await tab(page, '角色');
  await shelf(page, '材質');
  await button(page, 'Red').click();
  const red = look((await make(page, 'PNG')).bytes);
  expect(red.red - red.blue).toBeGreaterThan(blue.red - blue.blue + 8);

  await tab(page, '體型與表情');
  await spin(page, '體重', 100);
  await expect(button(page, '全部回到原本的樣子')).toBeVisible();
  await page.waitForTimeout(600);
  const fat = look((await make(page, 'PNG')).bytes);
  expect(fat.solid).toBeGreaterThan(red.solid * 1.04);

  await tab(page, '動作');
  await page
    .getByRole('group', { name: '姿勢檔' })
    .getByRole('button', { name: 'Bend', exact: true })
    .click();
  await page.waitForTimeout(600);
  expect(look((await make(page, 'PNG')).bytes).wide).not.toBeCloseTo(fat.wide, 2);

  await tab(page, '角色');
  await expect(parts(page)).toHaveCount(3);
  await page.waitForTimeout(700);
  await page.reload();
  await expect(main(page).getByText('請把同一份 ZIP 或資料夾再放一次').first()).toBeVisible();
  await openGirl(page);
  await tab(page, '角色');
  await expect(parts(page)).toHaveCount(3);
  await button(page, '穿上的全部拿掉').click();
  await expect(page.getByTestId('parts')).toBeHidden();
  expect(errors).toEqual([]);
});

test('F02 F15 只有衣服、不認得的檔案、缺東西：說清楚怎麼辦', async ({ page }) => {
  const errors = await open(page);
  const alert = main(page).getByRole('alert');
  await put(page, 'note.txt', '不是模型');
  await expect(alert.first()).toContainText('讀不了這個檔案');
  await put(page, 'a.glb', '不是模型');
  await expect(alert.first()).toContainText('讀不了這個檔案');
  const { zipSync } = await import('fflate');
  await put(page, 'empty.zip', zipSync({ 'readme.txt': new Uint8Array([65]) }));
  await expect(alert.first()).toContainText('沒有找到可以打開的 DAZ 檔案');
  const all = unzipSync(dazZip());
  const only = Object.fromEntries(Object.entries(all).filter(([p]) => p.includes('Girl.duf')));
  await put(page, 'girl-only.zip', zipSync(only));
  await expect(alert.first()).toContainText('角色的本體沒有放進來');
  expect(errors).toEqual([]);
});

test('F06 F11 自己的 VRM：名字、重新整理還在、藏起一個部分、復原', async ({ page }) => {
  const errors = await open(page);
  await expect(parts(page)).not.toHaveCount(0);
  await button(page, '藏起Hair').click();
  await expect(button(page, '顯示Hair')).toBeVisible();
  await nextStep(page);
  await page.keyboard.press('Control+z');
  await expect(button(page, '藏起Hair')).toBeVisible();
  await put(page, '方塊人.vrm', tinyVrm());
  await tab(page, '匯出');
  await expect(main(page).getByRole('textbox', { name: '檔名' })).toHaveAttribute(
    'placeholder',
    '方塊人',
  );
  await page.waitForTimeout(700);
  await page.reload();
  await ready(page, 'vrm');
  await tab(page, '匯出');
  await expect(main(page).getByRole('textbox', { name: '檔名' })).toHaveAttribute(
    'placeholder',
    '方塊人',
  );
  expect(errors).toEqual([]);
});

test('F07 附的動作、姿勢庫、自己的 BVH；放錯檔案會說', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '動作');
  const chips = page.getByRole('group', { name: '附的動作' });
  await chips.getByRole('button', { name: '跳舞', exact: true }).click();
  const time = main(page).getByText(/秒$/).last();
  const dance = await time.textContent();
  await main(page).getByRole('button', { name: /^姿勢/ }).click();
  await page.getByRole('list', { name: '姿勢' }).getByRole('button').first().click();
  await expect(main(page).getByText('一輪幾秒')).toBeVisible();
  const motion = page.locator('input[type=file][accept*=".bvh"]');
  const bvh = toBvh(sampleClip('walk'), STANDARD_REST, { loop: true });
  await motion.setInputFiles({
    name: '走路.bvh',
    mimeType: 'text/plain',
    buffer: Buffer.from(bvh),
  });
  await expect(main(page).getByText('走路.bvh')).toBeVisible();
  await expect(main(page).getByText('留在原地')).toBeVisible();
  await expect(time).not.toHaveText(dance!);
  await motion.setInputFiles({
    name: '壞的.bvh',
    mimeType: 'text/plain',
    buffer: Buffer.from('HIERARCHY'),
  });
  await expect(main(page).getByRole('alert').first()).toContainText('沒有動作');
  expect(errors).toEqual([]);
});

test('F09 肌力 0 會癱倒在地上，站回來又站好', async ({ page }) => {
  const errors = await open(page);
  await put(page, '方塊人.vrm', tinyVrm());
  await small(page);
  const stand = look((await make(page, 'PNG')).bytes);
  await tab(page, '重力');
  await main(page).getByRole('switch', { name: '受重力影響' }).click();
  await spin(page, '肌力', 0);
  await expect
    .poll(
      async () => {
        /* 匯出會停住：先播一下再拍 */
        await button(page, '播放')
          .click({ timeout: 1000 })
          .catch(() => undefined);
        await page.waitForTimeout(3000);
        return look((await make(page, 'PNG')).bytes).tall;
      },
      { timeout: 60_000 },
    )
    .toBeLessThan(stand.tall * 0.6);
  await tab(page, '重力');
  await spin(page, '肌力', 100);
  await button(page, '站回來').click();
  await page.waitForTimeout(500);
  expect(look((await make(page, 'PNG')).bytes).tall).toBeGreaterThan(stand.tall * 0.9);
  expect(errors).toEqual([]);
});

test('F12 F13 看哪裡、角度、鍵盤轉鏡頭、燈光', async ({ page }) => {
  const errors = await open(page);
  await button(page, '背面').click();
  await expect(button(page, '背面')).toHaveAttribute('aria-pressed', 'true');
  await canvas(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(button(page, '背面')).toHaveAttribute('aria-pressed', 'false');
  await small(page);
  const full = look((await make(page, 'PNG')).bytes);
  await page.getByRole('radio', { name: '臉', exact: true }).click();
  const face = look((await make(page, 'PNG')).bytes);
  expect(face.solid).toBeGreaterThan(full.solid * 1.5);
  await tab(page, '畫面');
  await main(page).getByRole('combobox', { name: '哪一種光' }).click();
  await page.getByRole('option', { name: '夜晚', exact: true }).click();
  const night = look((await make(page, 'PNG')).bytes);
  expect(night.red).toBeLessThan(face.red - 10);
  expect(errors).toEqual([]);
});

test('F16 F17 存成動圖：透明、格數、檔名', async ({ page }) => {
  const errors = await open(page);
  await put(page, '方塊人.vrm', tinyVrm());
  await tab(page, '動作');
  await page.getByRole('group', { name: '附的動作' }).getByRole('button', { name: '走路' }).click();
  await small(page);
  const apng = await make(page, 'APNG');
  expect(apng.name).toBe('方塊人.png');
  const frames = parseChunks(new Uint8Array(apng.bytes)).filter((c) => c.type === 'fcTL').length;
  expect(frames).toBeGreaterThan(10);
  expect(look(apng.bytes).corner).toBe(0);
  const webm = await make(page, 'WebM');
  expect(webm.bytes.readUInt32BE(0)).toBe(0x1a45dfa3);
  expect(errors).toEqual([]);
});

test('F18 DAZ 的角色連衣服存成 GLB，再放回來打得開', async ({ page }) => {
  const errors = await open(page);
  await openGirl(page);
  await shelf(page, '衣服');
  await button(page, 'Shirt').click();
  await expect(parts(page)).toHaveCount(2);
  await tab(page, '匯出');
  const d = await download(page, () => button(page, '下載 GLB').click());
  expect(d.suggestedFilename()).toBe('Girl.glb');
  const bytes = await bytesOf(d);
  expect(bytes.subarray(0, 4).toString()).toBe('glTF');
  await tab(page, '角色');
  await put(page, 'Girl.glb', bytes);
  await ready(page, 'glb');
  await expect(parts(page)).toHaveCount(2);
  await tab(page, '重力');
  await expect(main(page).getByRole('switch', { name: '受重力影響' })).toBeEnabled();
  expect(errors).toEqual([]);
});

test('F21 F22 F23 F24 F25 沒有骨架的 OBJ：找關節、拖點、裝上、走路、重新整理還在、存成 VRM 再打開', async ({
  page,
}) => {
  const errors = await open(page);
  await put(page, '方塊人.obj', plainMan({ down: 45 }).obj);
  await ready(page, 'glb');
  await expect(canvas(page)).toHaveAttribute('data-bones', '0');
  await button(page, '裝上骨架').click();
  const dot = (id: string) => page.locator(`[data-joint=${id}]`);
  const at = async (id: string) => {
    const b = (await dot(id).boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  await expect(dot('leftLowerArm')).toBeVisible({ timeout: 30_000 });
  const [left, right] = [await at('leftLowerArm'), await at('rightLowerArm')];
  expect(left.x).toBeGreaterThan(right.x);
  /* 拖左邊，右邊跟著對稱移動 */
  await page.mouse.move(left.x, left.y);
  await page.mouse.down();
  await page.mouse.move(left.x + 16, left.y - 8, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await at('leftLowerArm')).x - left.x).toBeGreaterThan(10);
  await expect.poll(async () => right.x - (await at('rightLowerArm')).x).toBeGreaterThan(10);
  /* 只動一邊：方向鍵 */
  await main(page).getByRole('switch', { name: '左右一起動' }).click();
  const before = [await at('leftHand'), await at('rightHand')] as const;
  await dot('leftHand').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowDown');
  await expect.poll(async () => (await at('leftHand')).y - before[0].y).toBeGreaterThan(3);
  expect(Math.abs((await at('rightHand')).y - before[1].y)).toBeLessThan(1);
  await button(page, '重新找關節').click();
  await expect.poll(async () => Math.abs((await at('leftHand')).y - before[0].y)).toBeLessThan(2.5);
  await button(page, '裝上骨架').click();
  await expect(button(page, '拿掉骨架')).toBeVisible({ timeout: 30_000 });
  await tab(page, '動作');
  await page.getByRole('group', { name: '附的動作' }).getByRole('button', { name: '走路' }).click();
  await nextStep(page);
  await page.reload();
  await ready(page, 'glb');
  await tab(page, '角色');
  await expect(button(page, '拿掉骨架')).toBeEnabled({ timeout: 30_000 });
  await tab(page, '匯出');
  await main(page).getByLabel('模型的作者').fill('測試');
  const d = await download(page, () => button(page, '下載 VRM').click());
  expect(d.suggestedFilename()).toBe('方塊人.vrm');
  const vrm = await bytesOf(d);
  await tab(page, '角色');
  await button(page, '拿掉骨架').click();
  await expect(button(page, '裝上骨架')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(button(page, '拿掉骨架')).toBeVisible({ timeout: 30_000 });
  await put(page, '方塊人.vrm', vrm);
  await ready(page, 'vrm');
  await tab(page, '重力');
  await expect(main(page).getByRole('switch', { name: '受重力影響' })).toBeEnabled();
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page, 'vrm');
  await button(page, '暫停').click();
  await button(page, '回到開頭').click();
  await page.waitForTimeout(800);
});
