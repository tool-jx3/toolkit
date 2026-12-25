/** 素材庫：放圖的欄位「從素材庫選」 */
import { expect, type Page, test } from '@playwright/test';

async function open(page: Page, id: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/tools/${id}/`);
  return errors;
}
const use = (page: Page) => page.getByTestId('art-library-use');
const preview = (page: Page) => page.getByTestId('art-library-preview');

test('角色閃卡：選一張館藏物品、換成兩個顏色，放進卡片', async ({ page }) => {
  const errors = await open(page, 'holo-card');
  await page.getByRole('button', { name: '從素材庫選' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '狐面' }).click();
  await expect(preview(page)).toHaveAttribute('data-state', 'ok');
  await expect(dialog.getByRole('link', { name: '大都會藝術博物館' })).toHaveAttribute(
    'href',
    /metmuseum\.org/,
  );
  const sum = () =>
    preview(page).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let color = 0;
      for (let i = 0; i < d.length; i += 4) color += Math.abs(d[i]! - d[i + 1]!);
      return color;
    });
  /* 原本是黑白的（壓縮過，差一兩階） */
  expect(await sum()).toBeLessThan(5000);
  await dialog.getByRole('radio', { name: '兩個顏色' }).click();
  await expect.poll(sum).toBeGreaterThan(100_000);
  await use(page).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('狐面.webp')).toBeVisible();
  expect(errors).toEqual([]);
});

test('分級表：可以連續加好幾張，名字跟著素材', async ({ page }) => {
  const errors = await open(page, 'tier-list');
  await page.getByRole('button', { name: '從素材庫選' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: '剪紙' }).click();
  for (const name of ['黑貓', '貓頭鷹']) {
    await dialog.getByRole('button', { name, exact: true }).click();
    await use(page).click();
    await expect(page.getByText(`已加入「${name}」`, { exact: true })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  for (const name of ['黑貓', '貓頭鷹'])
    await expect(page.getByRole('button', { name: `${name}（還沒排）` }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('手機寬度：對話框不會橫向捲動，景可以換一種長相', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page, 'jigsaw');
  await page.getByRole('button', { name: '從素材庫選' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '洋館' }).click();
  await expect(preview(page)).toHaveAttribute('data-state', 'ok');
  const shot = () => preview(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL());
  const before = await shot();
  await dialog.getByRole('button', { name: '換一種長相' }).click();
  await expect(preview(page)).toHaveAttribute('data-state', 'ok');
  await expect.poll(shot).not.toBe(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await use(page).click();
  await expect(page.getByText('洋館.webp')).toBeVisible();
  expect(errors).toEqual([]);
});

test('手繪：換種類、筆觸與配色，放進分級表', async ({ page }) => {
  const errors = await open(page, 'tier-list');
  await page.getByRole('button', { name: '從素材庫選' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: '手繪' }).click();
  await dialog.getByRole('combobox', { name: '種類' }).click();
  await page.getByRole('option', { name: /^音樂/ }).click();
  await dialog.getByRole('button', { name: '留聲機', exact: true }).click();
  await expect(preview(page)).toHaveAttribute('data-state', 'ok');
  const shot = () => preview(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL().length);
  for (const [field, name] of [
    ['筆觸', '色鉛筆'],
    ['配色', '紫色'],
  ] as const) {
    const before = await shot();
    await dialog.getByRole('combobox', { name: field }).click();
    await page.getByRole('option', { name, exact: true }).click();
    await expect.poll(shot).not.toBe(before);
  }
  await use(page).click();
  await expect(page.getByText('已加入「留聲機」', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('像素圖示：換種類、配色、加白邊，放進分級表', async ({ page }) => {
  const errors = await open(page, 'tier-list');
  await page.getByRole('button', { name: '從素材庫選' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: '像素圖示' }).click();
  await dialog.getByRole('combobox', { name: '種類' }).click();
  await page.getByRole('option', { name: /^冒險道具/ }).click();
  await dialog.getByRole('button', { name: '治療藥水', exact: true }).click();
  await expect(preview(page)).toHaveAttribute('data-state', 'ok');
  const shot = () => preview(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL());
  let before = await shot();
  await dialog.getByRole('combobox', { name: '配色' }).click();
  await page.getByRole('option', { name: '哥德', exact: true }).click();
  await expect.poll(shot).not.toBe(before);
  before = await shot();
  await dialog.getByRole('switch', { name: '加白邊' }).click();
  await expect.poll(shot).not.toBe(before);
  await use(page).click();
  await expect(page.getByText('已加入「治療藥水」', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Y2K：換種類、風格、加白邊，放進分級表', async ({ page }) => {
  const errors = await open(page, 'tier-list');
  await page.getByRole('button', { name: '從素材庫選' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Y2K' }).click();
  await dialog.getByRole('combobox', { name: '種類' }).click();
  await page.getByRole('option', { name: /^愛心與蝴蝶/ }).click();
  await dialog.getByRole('button', { name: '尖刺蝴蝶', exact: true }).click();
  await expect(preview(page)).toHaveAttribute('data-state', 'ok');
  const shot = () => preview(page).evaluate((e) => (e as HTMLCanvasElement).toDataURL());
  let before = await shot();
  await dialog.getByRole('combobox', { name: '風格' }).click();
  await page.getByRole('option', { name: '粉紅金屬', exact: true }).click();
  await expect.poll(shot).not.toBe(before);
  before = await shot();
  await dialog.getByRole('switch', { name: '加白邊' }).click();
  await expect.poll(shot).not.toBe(before);
  await use(page).click();
  await expect(page.getByText('已加入「尖刺蝴蝶」', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
