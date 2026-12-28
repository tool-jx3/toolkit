/** 頭像外框合成：示範、放頭像、拖曳縮放、自己的外框（自動挖空）、站內的外框、ZIP、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'ring-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const number = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
const pad = (page: Page) => page.getByTestId('ring-pad');
const open = async (page: Page, name: string) => {
  const b = page.getByRole('button', { name, exact: true });
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
};
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
/** 畫布上一點的顏色（位置是 0～1） */
const pixel = (page: Page, x: number, y: number) =>
  page.getByTestId(ID).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      const at = [Math.floor(c.width * u!), Math.floor(c.height * v!)] as const;
      return [...c.getContext('2d')!.getImageData(...at, 1, 1).data];
    },
    [x, y],
  );

type Kind = 'face' | 'white' | 'clear' | 'full';
/** 測試用的圖：左紅右藍的頭像、白底或透明底的圓環、挖不出洞的滿版圖 */
async function picture(page: Page, kind: Kind, name: string) {
  const data = await page.evaluate((k) => {
    const c = document.createElement('canvas');
    c.width = k === 'face' ? 600 : 500;
    c.height = k === 'face' ? 900 : 500;
    const g = c.getContext('2d')!;
    if (k === 'face') {
      g.fillStyle = '#e02020';
      g.fillRect(0, 0, 300, 900);
      g.fillStyle = '#2040e0';
      g.fillRect(300, 0, 300, 900);
    } else if (k === 'full') {
      /* 每一格顏色都不同，中間那一格挖掉也不夠大 */
      for (let i = 0; i < 625; i++) {
        g.fillStyle = `hsl(${(i * 137) % 360} 80% 50%)`;
        g.fillRect((i % 25) * 20, Math.floor(i / 25) * 20, 20, 20);
      }
    } else {
      if (k === 'white') {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, 500, 500);
      }
      g.strokeStyle = '#108040';
      g.lineWidth = 50;
      g.beginPath();
      g.arc(250, 250, 200, 0, Math.PI * 2);
      g.stroke();
    }
    return c.toDataURL('image/png').split(',')[1]!;
  }, kind);
  return { name, mimeType: 'image/png', buffer: Buffer.from(data, 'base64') };
}
async function addFaces(page: Page, ...names: string[]) {
  await tab(page, '頭像');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await Promise.all(names.map((n) => picture(page, 'face', n))));
  await expect(page.getByRole('button', { name: '左右翻轉', exact: true })).toBeVisible();
  await expect.poll(async () => (await pixel(page, 0.4, 0.5))[0]).toBeGreaterThan(200);
}
async function ownRing(page: Page, kind: Kind) {
  await tab(page, '外框');
  await radio(page, '自己的圖').click();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(await picture(page, kind, '外框.png'));
}
const RED = [224, 32, 32, 255];
const BLUE = [32, 64, 224, 255];
const GREEN = [16, 128, 64, 255];

test('還沒放頭像：示範人物只給看，匯出的是透明的外框', async ({ page }) => {
  const errors = await openTool(page, 'icon-ring');
  await expect(page.getByText('裡面的人是示範，不會匯出')).toBeVisible();
  expect((await pixel(page, 0.5, 0.5))[3]).toBe(0);
  await expect(radio(page, '合成')).toHaveCount(0);
  await addFaces(page, '小夜.png');
  await expect(page.getByText('裡面的人是示範，不會匯出')).toHaveCount(0);
  expect(await pixel(page, 0.6, 0.5)).toEqual(BLUE);
  expect((await pixel(page, 0.01, 0.01))[3]).toBe(0);
  /* 只有外框：中間是透明的 */
  await changes(page, () => radio(page, '只有外框').click());
  expect((await pixel(page, 0.5, 0.5))[3]).toBe(0);
  expect(errors).toEqual([]);
});

test('拖曳、滾輪、鍵盤移動頭像；復原一次回一步', async ({ page }) => {
  const errors = await openTool(page, 'icon-ring');
  await addFaces(page, '小夜.png');
  expect(await pixel(page, 0.45, 0.5)).toEqual(RED);
  const b = (await pad(page).boundingBox())!;
  const [cx, cy] = [b.x + b.width / 2, b.y + b.height / 2];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - b.width * 0.1, cy, { steps: 4 });
  await page.mouse.move(cx - b.width * 0.2, cy, { steps: 4 });
  await page.mouse.up();
  /* 往左移兩成：分界從 0.5 變成 0.3 */
  await expect.poll(() => pixel(page, 0.33, 0.5)).toEqual(BLUE);
  expect(await pixel(page, 0.27, 0.5)).toEqual(RED);
  await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(() => pixel(page, 0.45, 0.5)).toEqual(RED);

  /* 滾輪：游標在分界上，放大後分界還在原地 */
  const zoom = number(page, '大小');
  await page.mouse.move(cx, cy);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -200);
  await expect.poll(async () => Number(await zoom.inputValue())).toBeGreaterThan(180);
  expect(await pixel(page, 0.47, 0.5)).toEqual(RED);
  expect(await pixel(page, 0.53, 0.5)).toEqual(BLUE);
  await nextStep(page);
  await page.getByRole('button', { name: '復原' }).click();
  await expect(zoom).toHaveValue('100');

  await pad(page).focus();
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(() => pixel(page, 0.54, 0.5)).toEqual(RED);
  await page.keyboard.press('+');
  await expect(zoom).toHaveValue('104');
  await page.getByRole('button', { name: '左右翻轉', exact: true }).click();
  await expect.poll(() => pixel(page, 0.65, 0.5)).toEqual(RED);
  await page.getByRole('button', { name: '全部重設', exact: true }).click();
  await expect(zoom).toHaveValue('100');
  await expect.poll(() => pixel(page, 0.45, 0.5)).toEqual(RED);
  expect(errors).toEqual([]);
});

test('自己的外框：白底自動挖空、頭像裁進洞裡，可以分開移動', async ({ page }) => {
  const errors = await openTool(page, 'icon-ring');
  await addFaces(page, '小夜.png');
  await ownRing(page, 'white');
  await expect(page.getByRole('radiogroup', { name: '自動挖空的強度' })).toBeVisible();
  await expect.poll(() => pixel(page, 0.1, 0.5)).toEqual(GREEN);
  expect(await pixel(page, 0.4, 0.5)).toEqual(RED);
  /* 環的外面沒有頭像，也沒有白底 */
  expect((await pixel(page, 0.02, 0.5))[3]).toBe(0);
  await expect(page.getByText(/現在是外框的 7\d%/)).toBeVisible();

  /* 換到「外框」分頁後移動的是外框 */
  await expect(radio(page, '外框')).toBeChecked();
  await pad(page).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(async () => (await pixel(page, 0.1, 0.5))[3]).toBe(0);
  expect(await pixel(page, 0.2, 0.5)).toEqual(GREEN);
  /* 頭像沒有跟著走 */
  expect(await pixel(page, 0.47, 0.5)).toEqual(RED);
  expect(await pixel(page, 0.53, 0.5)).toEqual(BLUE);

  /* 自己調裁多大：接著自動量到的大小 */
  await page.getByRole('switch', { name: '自動照外框裁切' }).click();
  const size = number(page, '圓的大小');
  expect(Number(await size.inputValue())).toBeGreaterThan(68);
  await size.fill('30');
  await size.press('Enter');
  await expect.poll(async () => (await pixel(page, 0.35, 0.5))[3]).toBe(0);

  /* 換一張：位置與裁切回到預設；透明底的不用挖 */
  await ownRing(page, 'clear');
  await expect(page.getByRole('radiogroup', { name: '自動挖空的強度' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: '自動照外框裁切' })).toBeChecked();
  await expect.poll(() => pixel(page, 0.1, 0.5)).toEqual(GREEN);
  await ownRing(page, 'full');
  await expect(page.getByText('中間挖不出洞')).toBeVisible();
  expect(errors).toEqual([]);
});

test('站內的外框：範本、配色、環、圖案、字、隨機', async ({ page }) => {
  const errors = await openTool(page, 'icon-ring');
  await tab(page, '外框');
  await changes(page, () => radio(page, '霓虹').first().click());
  await changes(page, () => page.getByTestId('ring-shuffle').click());
  await changes(page, () => radio(page, '海盜繩索').click());
  await open(page, '環');
  await changes(page, () => radio(page, '珍珠').first().click());
  await open(page, '圖案');
  await page.getByRole('combobox', { name: '排法', exact: true }).click();
  await changes(page, () => page.getByRole('option', { name: '滿滿一圈', exact: true }).click());
  await open(page, '外框上的字');
  await radio(page, '下面').click();
  await changes(page, () => page.getByTestId('ring-text').fill('夜巡隊'));
  await page.getByRole('combobox', { name: '現成的配色', exact: true }).click();
  await changes(page, () => page.getByRole('option').nth(2).click());
  expect(errors).toEqual([]);
});

test('正方形、尺寸；好幾張頭像一次存成 ZIP，重新整理後還在', async ({ page }) => {
  const errors = await openTool(page, 'icon-ring');
  await addFaces(page, '小夜.png', '阿明.png');
  await page.getByRole('switch', { name: '墊一個顏色' }).click();
  /* 第二張往右移，兩張的圖才不同 */
  await page.getByRole('list', { name: '頭像' }).getByText('阿明.png').click();
  await pad(page).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(() => pixel(page, 0.55, 0.5)).toEqual(RED);
  await tab(page, '匯出');
  await radio(page, '正方形').click();
  await page.getByRole('combobox', { name: '圖片尺寸', exact: true }).click();
  await page.getByRole('option', { name: '400 × 400 px', exact: true }).click();
  await expect(page.getByText('400 × 400 px，正方形。')).toBeVisible();
  const zip = await download(page, () => page.getByRole('button', { name: /ZIP/ }).click());
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  expect(Object.keys(files).sort()).toEqual(['01-小夜.png', '02-阿明.png']);
  const [one, two] = Object.values(files).map((f) => Buffer.from(f));
  expect([one!.readUInt32BE(16), one!.readUInt32BE(20)]).toEqual([400, 400]);
  expect(one!.equals(two!)).toBe(false);

  await nextStep(page);
  await page.waitForTimeout(600);
  await page.reload();
  await expect.poll(() => pixel(page, 0.55, 0.5)).toEqual(RED);
  await page.getByRole('button', { name: '移除「阿明.png」' }).click();
  await expect.poll(() => pixel(page, 0.55, 0.5)).toEqual(BLUE);
  expect(errors).toEqual([]);
});

visualTests('icon-ring');
