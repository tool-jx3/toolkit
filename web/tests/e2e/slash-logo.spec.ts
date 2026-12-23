/** 斜切標題 Logo：樣子、切法、單字、拖曳、直排、離線的說明、SVG 是外框、登場動畫、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'slash-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const char = (page: Page, n: number, c: string) =>
  page
    .getByRole('group', { name: '標題的字' })
    .last()
    .getByRole('button', {
      name: `第 ${n} 個字「${c}」`,
      exact: true,
    });
/** 測試不連外網：Google 字型一律換成本站附帶的像素字型（有繁體中文） */
async function withFonts(page: Page) {
  await page.route(/fonts\.googleapis\.com/, (r) =>
    r.fulfill({
      status: 200,
      contentType: 'text/css',
      headers: { 'access-control-allow-origin': '*' },
      body: '@font-face{font-family:"slash-test";src:url(https://fonts.gstatic.com/test.woff2)}',
    }),
  );
  await page.route(/fonts\.gstatic\.com/, (r) =>
    r.fulfill({
      path: 'src/core/fonts/files/cubic-11/Cubic_11.woff2',
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.reload();
  await expect(char(page, 1, '幽')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('slash-below')).not.toContainText('正在載入');
}
async function open(page: Page) {
  const errors = await openTool(page, 'slash-logo');
  await withFonts(page);
  return errors;
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
const pick = async (page: Page, label: string, name: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name, exact: true }).click();
};

test('樣子、換一種、切法、顏色、直排', async ({ page }) => {
  const errors = await open(page);
  await changes(page, () => page.getByRole('radio', { name: '夜光', exact: true }).click());
  await expect(page.getByRole('radio', { name: '夜光', exact: true })).toBeChecked();
  await changes(page, () => page.getByTestId('slash-shuffle').click());
  /* 換一種是隨機的：回到固定的樣子再往下試 */
  await changes(page, () => page.getByRole('radio', { name: '破曉', exact: true }).click());
  await tab(page, '顏色');
  for (const name of ['斜條紋', '一刀切過整個標題', '左右輪流'])
    await changes(page, () => pick(page, '切哪裡', name));
  await changes(page, () => page.getByRole('slider', { name: '切口的縫' }).press('End'));
  await changes(page, () => page.getByRole('button', { name: '重新切一次' }).click());
  await changes(page, () => page.getByRole('button', { name: '火焰', exact: true }).click());
  await changes(page, () => page.getByRole('button', { name: '拿掉第 1 個顏色' }).click());
  await changes(page, () => page.getByRole('radio', { name: '兩側斜槓', exact: true }).click());
  await tab(page, '字');
  await changes(page, () => page.getByRole('switch', { name: '直排', exact: true }).click());
  await changes(page, () => page.getByRole('slider', { name: '字寬', exact: true }).press('End'));
  expect(errors).toEqual([]);
});

test('點預覽上的字就跳到單字；拖曳、方向鍵、切法、拉長、改回原樣', async ({ page }) => {
  const errors = await open(page);
  const start = await canvasPrint(page, ID);
  await char(page, 4, '夜').click();
  await expect(page.getByRole('tab', { name: '單字', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await changes(page, async () => {
    const b = (await char(page, 4, '夜').boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 6, b.y + b.height / 2 - 24, { steps: 4 });
    await page.mouse.up();
  });
  await changes(page, () => char(page, 4, '夜').press('Shift+ArrowUp'));
  await changes(page, () => pick(page, '切哪裡', '整個字'));
  await changes(page, () => page.getByRole('switch', { name: '自己的顏色', exact: true }).click());
  await changes(page, () => page.getByRole('slider', { name: '往下', exact: true }).press('End'));
  await page.getByRole('button', { name: '這個字改回原樣' }).click();
  await expect.poll(() => canvasPrint(page, ID)).toBe(start);
  expect(errors).toEqual([]);
});

test('改標題、換行；存檔重開還在', async ({ page }) => {
  const errors = await open(page);
  await changes(page, () => page.getByTestId('slash-title').fill('終末列車\n與貓'));
  await expect(char(page, 6, '與')).toBeVisible();
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByTestId('slash-title')).toHaveValue('終末列車\n與貓');
  await expect(char(page, 7, '貓')).toBeVisible();
  expect(errors).toEqual([]);
});

test('字型下載不了時說得出來', async ({ page }) => {
  await openTool(page, 'slash-logo');
  await expect(page.getByTestId('slash-below')).toContainText('字型下載不了');
});

test('SVG 全部是外框，沒有文字', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'SVG', exact: true }).click();
  await expect(page.getByText('全部是外框，不用裝字型')).toBeVisible();
  await page.getByRole('button', { name: '匯出 SVG', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', '幽霧鎮夜話！.svg');
  const svg = (await bytesOf(await download(page, () => link.click()))).toString('utf8');
  expect(svg).not.toContain('<text');
  expect(svg.match(/<path /g)!.length).toBeGreaterThan(8);
  expect(svg).toContain('linearGradient');
  expect(errors).toEqual([]);
});

test('登場動畫存成 GIF', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '副標');
  await page.getByRole('slider', { name: '登場幾秒', exact: true }).press('Home');
  await page.getByRole('slider', { name: '完成後停幾秒', exact: true }).press('Home');
  await pick(page, '怎麼出現', '一刀切出顏色');
  await page.getByRole('radio', { name: '登場動畫', exact: true }).click();
  await expect(page.getByTestId('slash-motion')).toBeVisible();
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.gif$/, { timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 4).toString('latin1')).toBe('GIF8');
  expect(errors).toEqual([]);
});

visualTests('slash-logo', withFonts);
