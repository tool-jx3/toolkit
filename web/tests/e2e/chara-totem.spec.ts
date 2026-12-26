/** 角色圖騰徽記（復原、專案檔、四種圖檔、ZIP 在 docTools.spec.ts） */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const shot = (page: Page): Promise<string> =>
  page.getByTestId('totem-canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL());
/** 左上角的透明度 */
const corner = (page: Page): Promise<number> =>
  page
    .getByTestId('totem-canvas')
    .evaluate(
      (el) => (el as HTMLCanvasElement).getContext('2d')!.getImageData(3, 3, 1, 1).data[3]!,
    );

test.describe('角色圖騰徽記', () => {
  visualTests('chara-totem', (page) => page.waitForTimeout(1500));

  test('每一頁換零件都會重畫；底部只露出用得到的設定', async ({ page }) => {
    const errors = await openTool(page, 'chara-totem');
    let before = await shot(page);
    const changed = async () => {
      await expect.poll(() => shot(page)).not.toBe(before);
      before = await shot(page);
    };
    const pick = async (name: string) => {
      await page.getByRole('radio', { name, exact: true }).click();
      await changed();
    };
    await tab(page, '臉與頭髮');
    for (const name of ['正面', '星星', '齊瀏海', '雙馬尾', '中間一道']) await pick(name);
    await tab(page, '穿戴');
    for (const name of ['高禮帽', '西裝']) await pick(name);
    await tab(page, '武器與能力');
    for (const name of ['玫瑰', '蝶翼']) await pick(name);
    await tab(page, '背景');
    for (const name of ['齒輪', '翻開的書']) await pick(name);
    await expect(page.getByRole('textbox', { name: '哪個字' })).toHaveCount(0);
    await pick('一個字');
    await page.getByRole('textbox', { name: '哪個字' }).fill('月');
    await expect(page.getByRole('textbox', { name: '哪個字' })).toHaveValue('月');
    await tab(page, '配色');
    await pick('深海');
    await page.getByRole('button', { name: '主色和底色對調' }).click();
    await changed();
    expect(errors).toEqual([]);
  });

  test('隨機、鎖住、留下來、載入範例', async ({ page }) => {
    const errors = await openTool(page, 'chara-totem');
    const colors = () =>
      page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>('[data-testid="totem-canvas"]')!;
        return [...c.getContext('2d')!.getImageData(3, 3, 1, 1).data].join();
      });
    const paper = await colors();
    await page.getByRole('button', { name: '配色', exact: true }).click();
    for (let i = 0; i < 3; i++) {
      const before = await shot(page);
      await page.getByTestId('totem-roll').click();
      await expect.poll(() => shot(page)).not.toBe(before);
      expect(await colors()).toBe(paper);
    }
    await page.getByTestId('totem-keep').click();
    await expect(page.getByTestId('totem-kept').getByRole('listitem')).toHaveCount(1);
    await page.getByRole('button', { name: '命運的莊家' }).click();
    await expect(page.getByRole('textbox', { name: '名字' })).toHaveValue('命運的莊家');
    await expect.poll(colors).not.toBe(paper);
    await page.getByRole('button', { name: /^拿掉/ }).click();
    await expect(page.getByTestId('totem-kept')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('拖武器、透明貼紙、圓徽、提示詞、SVG 沒有文字與點陣圖', async ({ page }) => {
    const errors = await openTool(page, 'chara-totem');
    let before = await shot(page);
    await page.getByRole('button', { name: /武器與物品/ }).focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => shot(page)).not.toBe(before);
    before = await shot(page);
    await tab(page, '畫面');
    expect(await corner(page)).toBe(255);
    await page.getByRole('combobox', { name: '底' }).click();
    await page.getByRole('option', { name: '透明，外圍留邊' }).click();
    await expect.poll(() => corner(page)).toBe(0);
    await expect(page.getByRole('slider', { name: '外圍的邊' })).toBeVisible();
    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: '圓形徽章' }).click();
    await expect(page.getByRole('combobox', { name: '底' })).toHaveCount(0);
    await tab(page, '匯出');
    await expect(page.getByText(/畫一張幾何圖騰風格的角色海報/)).toBeVisible();
    await page.getByRole('radio', { name: 'SVG', exact: true }).click();
    await page.getByRole('button', { name: '匯出 SVG', exact: true }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toHaveAttribute('download', /\.svg$/);
    const file = await download(page, () => link.click());
    const svg = (await bytesOf(file)).toString();
    expect(svg).toContain('<path');
    expect(svg).not.toMatch(/<image|<text|NaN/);
    expect(errors).toEqual([]);
  });
});
