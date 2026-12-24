/** 立體冒險者棋子：範例、換零件、姿勢、底座、顏色、留下來、STL、GLB、ZIP、圖片與動畫、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'hero-mini';
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
interface Mini {
  now(): { now: { name: string; hero: Record<string, string>; colors: Record<string, string> } };
  edit(f: (d: Record<string, unknown>) => void): void;
  view(): { stats: { volume: number; pieces: number; faces: number } | null; busy: boolean };
}
const mini = <T>(page: Page, f: (m: Mini) => T) =>
  page.evaluate(`(${f.toString()})(window.__mini)`) as Promise<T>;
const ready = (page: Page) =>
  expect(page.getByTestId('mini-canvas')).toHaveAttribute('data-ready', 'true', {
    timeout: 60_000,
  });
const volume = (page: Page) => mini(page, (m) => m.view().stats?.volume ?? 0);
/** 做一件事，等模型重做好，體積要不一樣 */
async function reshapes(page: Page, act: () => Promise<unknown>) {
  await ready(page);
  const before = await volume(page);
  await act();
  await expect.poll(() => volume(page), { timeout: 60_000 }).not.toBe(before);
  await ready(page);
  expect(await mini(page, (m) => m.view().stats?.pieces)).toBe(1);
}
async function save(page: Page, label: string) {
  await button(page, label).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('換零件：範例、種族、盔甲、武器、姿勢、底座都會重做模型', async ({ page }) => {
  const errors = await openTool(page, ID);
  await reshapes(page, () => button(page, '矮人鐵匠').click());
  await tab(page, '人物');
  await reshapes(page, () => radio(page, '獸人'));
  await tab(page, '衣服');
  await reshapes(page, () => radio(page, '沒有'));
  await tab(page, '裝備');
  await tab(page, '姿勢');
  await reshapes(page, () => radio(page, '雙手舉過頭'));
  await tab(page, '裝備');
  await expect(page.getByText('兩手拿的')).toBeVisible();
  await expect(page.getByText('左手拿的')).toHaveCount(0);
  await tab(page, '底座');
  await reshapes(page, () => radio(page, '六角形'));
  await reshapes(page, () => page.getByRole('switch', { name: '把名字刻在前面' }).click());
  /* 顏色不重做模型 */
  const before = await volume(page);
  await tab(page, '顏色');
  await page.getByRole('button', { name: '髮色 3' }).click();
  await ready(page);
  expect(await volume(page)).toBe(before);
  expect(errors).toEqual([]);
});

test('隨機、只換配色、留下來、重新整理還在、轉動', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await page.getByRole('textbox', { name: '名字' }).fill('艾爾文');
  await page.getByTestId('mini-roll-gear').click();
  const hero = await mini(page, (m) => JSON.stringify(m.now().now.hero));
  const colors = await mini(page, (m) => JSON.stringify(m.now().now.colors));
  await ready(page);
  await expect
    .poll(
      async () => {
        await page.getByTestId('mini-roll-color').click();
        return mini(page, (m) => JSON.stringify(m.now().now.colors));
      },
      { timeout: 30_000 },
    )
    .not.toBe(colors);
  expect(await mini(page, (m) => JSON.stringify(m.now().now.hero))).toBe(hero);
  await page.getByTestId('mini-keep').click();
  await page.getByTestId('mini-roll-all').click();
  await expect(page.getByTestId('mini-kept').getByRole('button', { name: /艾爾文/ })).toBeVisible();
  await page.reload();
  await page
    .getByTestId('mini-kept')
    .getByRole('button', { name: /艾爾文/ })
    .click();
  expect(await mini(page, (m) => JSON.stringify(m.now().now.hero))).toBe(hero);
  await ready(page);
  const canvas = page.getByTestId('mini-canvas');
  const look = () =>
    mini(page, (m) => JSON.stringify((m.view() as unknown as { look: object }).look));
  const a = await look();
  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(look).not.toBe(a);
  await button(page, '拿掉第 1 個').click();
  await expect(page.getByTestId('mini-kept')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('匯出：STL、GLB、整團的 ZIP、透明的圖、轉一圈的 GIF', async ({ page }) => {
  const errors = await openTool(page, ID);
  await ready(page);
  await page.getByTestId('mini-keep').click();
  await page.getByTestId('mini-keep').click();
  await tab(page, '匯出');
  await radio(page, '粗略');
  const stl = await save(page, '匯出 STL');
  expect(stl.name).toBe('王國騎士.stl');
  expect(stl.bytes.length).toBe(84 + stl.bytes.readUInt32LE(80) * 50);
  await radio(page, 'GLB');
  const glb = await save(page, '匯出 GLB');
  expect(glb.bytes.subarray(0, 4).toString()).toBe('glTF');
  await radio(page, '全部的 STL');
  const zip = await save(page, '匯出 全部的 STL');
  expect(zip.name).toBe('冒險者棋子_2 個.zip');
  expect(zip.bytes.subarray(0, 2).toString()).toBe('PK');

  await radio(page, '圖片與動畫');
  const png = await save(page, '匯出 PNG');
  expect(png.name).toBe('王國騎士.png');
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
    return [c.width, c.height, at(0.01, 0.01), at(0.5, 0.55)];
  }, png.bytes.toString('base64'));
  expect(alpha).toEqual([1200, 1600, 0, 255]);
  await mini(page, (m) =>
    m.edit((d) => {
      d.seconds = 2;
    }),
  );
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: 'GIF' }).click();
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option').first().click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page);
});
