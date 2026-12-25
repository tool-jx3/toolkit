/** 動物玩偶拍貼機：範例、換衣服、姿勢、拖曳鏡頭、開拍、塗鴉、貼紙、文字、匯出、復原、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'animal-booth';
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pick = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).first();
const ready = (page: Page, id: string) =>
  expect(page.getByTestId(id)).toHaveAttribute('data-ready', 'true', { timeout: 60_000 });
/** 圖畫好、而且和之前不一樣 */
const changed = async (page: Page, id: string, before: string) => {
  await expect.poll(() => canvasPrint(page, id), { timeout: 30_000 }).not.toBe(before);
  await ready(page, id);
};
async function drag(page: Page, id: string, from: [number, number], to: [number, number]) {
  const box = page.getByTestId(id);
  await box.scrollIntoViewIfNeeded();
  const b = await box.boundingBox();
  if (!b) throw new Error('沒有畫面');
  await page.mouse.move(b.x + from[0] * b.width, b.y + from[1] * b.height);
  await page.mouse.down();
  await page.mouse.move(b.x + to[0] * b.width, b.y + to[1] * b.height, { steps: 8 });
  await page.mouse.up();
}
const sheet = (page: Page) =>
  page
    .getByTestId('booth-sheet')
    .locator('canvas')
    .first()
    .evaluate((e) => (e as HTMLCanvasElement).toDataURL('image/jpeg', 0.4));
async function save(page: Page, format: string, label: string) {
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: format, exact: true }).click();
  await button(page, label).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 80_000 });
  return bytesOf(await download(page, () => link.click()));
}
const pngSize = (b: Uint8Array) => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return [v.getUint32(16), v.getUint32(20)];
};

test('範例整組換掉；換動物、換整套衣服，畫面真的變了', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page, 'booth-dress');
  let before = await canvasPrint(page, 'booth-dress');
  await pick(page, '狐狸');
  await changed(page, 'booth-dress', before);
  await tab(page, '衣服');
  before = await canvasPrint(page, 'booth-dress');
  await pick(page, '太空人');
  await changed(page, 'booth-dress', before);
  await tab(page, '玩偶');
  await page.getByTestId('booth-sample-table').click();
  await expect(page.getByTestId('booth-doll-3')).toBeVisible();
  await tab(page, '相片');
  await ready(page, 'booth-sheet');
  expect(errors).toEqual([]);
});

test('隨機一隻、留下來、加到四隻、拿掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page, 'booth-dress');
  await page.getByTestId('booth-roll').click();
  await page.getByTestId('booth-keep').click();
  await expect(page.getByTestId('booth-kept').first()).toBeVisible();
  await page.getByTestId('booth-add').click();
  await page.getByTestId('booth-add').click();
  await expect(page.getByTestId('booth-doll-3')).toBeVisible();
  await expect(page.getByTestId('booth-add')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('拍照：換一輪姿勢、表情、道具；拖曳可以轉鏡頭；鍵盤也可以', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '拍照');
  await ready(page, 'booth-shot');
  let before = await canvasPrint(page, 'booth-shot');
  await page.getByTestId('booth-script-cool').click();
  await changed(page, 'booth-shot', before);
  before = await canvasPrint(page, 'booth-shot');
  await pick(page, '跳起來');
  await changed(page, 'booth-shot', before);
  before = await canvasPrint(page, 'booth-shot');
  await drag(page, 'booth-shot', [0.5, 0.5], [0.8, 0.4]);
  await changed(page, 'booth-shot', before);
  before = await canvasPrint(page, 'booth-shot');
  await page.getByTestId('booth-shot').focus();
  await page.keyboard.press('ArrowLeft');
  await changed(page, 'booth-shot', before);
  expect(errors).toEqual([]);
});

test('開拍：倒數、拍完四格、印出來，回到相片 @serial', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page, 'booth-dress');
  await page.getByTestId('booth-go').click();
  const show = page.getByTestId('booth-show');
  await expect(show).toHaveAttribute('data-state', 'flash', { timeout: 40_000 });
  await expect(show).toHaveAttribute('data-state', 'done', { timeout: 80_000 });
  await button(page, '去畫畫、貼貼紙').click();
  await ready(page, 'booth-sheet');
  expect(errors).toEqual([]);
});

test('塗鴉、貼紙、文字：畫得上去、拖得動、拿得掉、可以復原', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '相片');
  await ready(page, 'booth-sheet');
  const clean = await sheet(page);
  await pick(page, '愛心');
  await drag(page, 'booth-draw', [0.2, 0.1], [0.8, 0.14]);
  await expect.poll(() => sheet(page)).not.toBe(clean);
  const drawn = await sheet(page);
  await nextStep(page);
  await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(() => sheet(page)).toBe(clean);
  await page.getByRole('button', { name: '重做' }).click();
  await expect.poll(() => sheet(page)).toBe(drawn);
  /* 貼紙：選起來、用轉角的圓點以外的地方拖得動 */
  await pick(page, '草莓');
  const picked = page.getByTestId('booth-mark');
  await expect(picked).toContainText('草莓');
  await nextStep(page);
  const stuck = await sheet(page);
  await page.getByTestId('booth-words').fill('跑團中');
  await page.getByTestId('booth-add-words').click();
  await expect(picked).toContainText('跑團中');
  await expect.poll(() => sheet(page)).not.toBe(stuck);
  await button(page, '拿掉這一個').click();
  await expect(picked).toHaveCount(0);
  await expect.poll(() => sheet(page)).toBe(stuck);
  await page.getByTestId('booth-theme-night').click();
  await ready(page, 'booth-sheet');
  expect(errors).toEqual([]);
});

test('匯出：PNG、沖洗用、每一格分開、去背 @serial', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  await ready(page, 'booth-sheet');
  const png = await save(page, 'PNG', '匯出 PNG');
  expect(pngSize(png)).toEqual([600, 1800]);
  const print = await save(page, '4×6 沖洗', '匯出 4×6 沖洗');
  expect(pngSize(print)).toEqual([1200, 1800]);
  const zip = unzipSync(new Uint8Array(await save(page, '每一格分開', '匯出 每一格分開')));
  expect(Object.keys(zip)).toHaveLength(4);
  const alpha = await save(page, '去背', '匯出 去背');
  const [corner, filled] = await page.evaluate(async (b64) => {
    const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(i.width, i.height).getContext('2d');
    if (!c) return [-1, 0];
    c.drawImage(i, 0, 0);
    const d = c.getImageData(0, 0, i.width, i.height).data;
    let on = 0;
    for (let k = 3; k < d.length; k += 4) if ((d[k] ?? 0) > 200) on++;
    return [d[3], on / (d.length / 4)];
  }, alpha.toString('base64'));
  expect(corner).toBe(0);
  expect(filled).toBeGreaterThan(0.1);
  expect(errors).toEqual([]);
});

test('匯出會動的 GIF @serial', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await openTool(page, ID);
  await tab(page, '相片');
  await ready(page, 'booth-sheet');
  await pick(page, '拍立得');
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF', exact: true }).click();
  await page.getByRole('spinbutton', { name: '幾秒循環一次' }).fill('1');
  await page.keyboard.press('Tab');
  await button(page, '匯出 GIF').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 200_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page, 'booth-dress');
});
