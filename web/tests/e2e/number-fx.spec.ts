/** 數字動畫：37 種變化、數法、情境、樣子、匯出、專案檔、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'number-canvas';
const FAMILIES = ['只有字', '看板', '儀表', '數東西'];
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const styles = (page: Page) => page.getByRole('radiogroup', { name: '變化', exact: true });
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const b = (await page.getByRole('slider', { name: '時間軸' }).boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 停在第幾秒的畫面（縮小比較，抗鋸齒的差異不算） */
const painted = (page: Page) =>
  page.getByTestId(ID).evaluate((e) => {
    const src = e as HTMLCanvasElement;
    const c = document.createElement('canvas');
    c.width = 80;
    c.height = 40;
    const x = c.getContext('2d')!;
    x.fillStyle = '#6b7684';
    x.fillRect(0, 0, 80, 40);
    x.drawImage(src, 0, 0, 80, 40);
    return [...x.getImageData(0, 0, 80, 40).data];
  });
const differs = (a: number[], b: number[]) =>
  a.reduce((s, v, i) => s + Math.abs(v - b[i]!), 0) / a.length;

test('37 種都會動：頭、中間、尾不一樣，變完會停住', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openTool(page, 'number-fx');
  /* 12 → 8 → 9：位數會變。0.5 秒開始，每次 1 秒、停 1 秒，最後停 1.5 秒，全長 5 秒 */
  await tab(page, '數字');
  await box(page, '標題').fill('');
  await page.getByRole('switch', { name: '寫出差多少' }).click();
  await radio(page, '自己列').click();
  await box(page, '數字').fill('12\n8\n9');
  await tab(page, '動作');
  await setNumber(page, '變一次花', 1);
  await setNumber(page, '每次變完停', 1);
  await tab(page, '變化');
  let seen = 0;
  for (const family of FAMILIES) {
    await radio(page, family).click();
    const list = styles(page).getByRole('radio');
    const n = await list.count();
    for (let i = 0; i < n; i++) {
      await list.nth(i).click();
      const name = (await list.nth(i).getAttribute('aria-label')) ?? `${family} ${i}`;
      const at = async (part: number) => {
        await stopAt(page, part);
        await page.waitForTimeout(60);
        return painted(page);
      };
      const [start, middle, settled, before] = [
        await at(0.02),
        await at(0.2),
        await at(0.47),
        await at(0.485),
      ];
      const end = await at(0.98);
      expect(differs(start, middle), `${name}：中間`).toBeGreaterThan(0.05);
      expect(differs(start, end), `${name}：尾`).toBeGreaterThan(0.05);
      /* 倒數圓環、蠟燭一直在動，只差一點 */
      expect(differs(settled, before), `${name}：停住`).toBeLessThan(1);
      seen++;
    }
  }
  expect(seen).toBe(37);
  expect(errors).toEqual([]);
});

test('情境可以復原；換樣式時數字跟著換，改過的留著', async ({ page }) => {
  const errors = await openTool(page, 'number-fx');
  await stopAt(page, 0.98);
  await changes(page, () => page.getByRole('button', { name: /電梯下樓/ }).click());
  await expect(radio(page, '電梯樓層')).toBeChecked();
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect(radio(page, '滾動')).toBeChecked();
  await radio(page, '看板').click();
  await radio(page, '比分板').click();
  await tab(page, '數字');
  await expect(box(page, '變成')).toHaveValue('3:1');
  await box(page, '變成').fill('2:5');
  await tab(page, '變化');
  await radio(page, '翻牌').click();
  await tab(page, '數字');
  await expect(box(page, '變成')).toHaveValue('2:5');
  await tab(page, '變化');
  await radio(page, '數東西').click();
  await radio(page, '一排圖示').click();
  await page.getByRole('combobox', { name: '圖示' }).click();
  await changes(page, () => page.getByRole('option', { name: '骷髏' }).click());
  await radio(page, '劃記').click();
  await tab(page, '數字');
  await box(page, '變成').fill('8');
  await tab(page, '變化');
  await changes(page, () => radio(page, '五條一束').click());
  expect(errors).toEqual([]);
});

test('一格一格數、提醒、再變回來；標題、差多少、結果', async ({ page }) => {
  const errors = await openTool(page, 'number-fx');
  await tab(page, '數字');
  const total = page.getByText(/／[\d.]+ 秒/).first();
  await expect(total).toContainText('3.20');
  await page.getByRole('switch', { name: '再變回來' }).click();
  await expect(total).toContainText('5.20');
  await radio(page, '一格一格數').click();
  /* 65 → 58 七格，每格一秒 */
  await expect(total).toContainText('9.00');
  await box(page, '從').fill('十');
  await expect(page.getByText(/要填數字或時間/)).toBeVisible();
  await box(page, '從').fill('01:00');
  await box(page, '變成').fill('00:57');
  await expect(page.getByText(/要填數字或時間/)).toHaveCount(0);
  await expect(total).toContainText('5.00');
  await radio(page, '變一次').click();
  await page.getByRole('switch', { name: '再變回來' }).click();
  await box(page, '從').fill('65');
  await box(page, '變成').fill('58');
  await stopAt(page, 0.02);
  /* 還沒停，只有位置讓出來；停了之後字才出現 */
  await box(page, '結果').fill('發瘋');
  const early = await painted(page);
  await box(page, '結果').fill('冷靜');
  await page.waitForTimeout(200);
  expect(differs(early, await painted(page))).toBe(0);
  await stopAt(page, 0.98);
  await changes(page, () => box(page, '結果').fill('發瘋'));
  await changes(page, () => box(page, '標題').fill('理智'));
  await changes(page, () => page.getByRole('switch', { name: '寫出差多少' }).click());
  expect(errors).toEqual([]);
});

test('配色、外框、背景、字型、變色、震動、尺寸', async ({ page }) => {
  const errors = await openTool(page, 'number-fx');
  await stopAt(page, 0.98);
  await tab(page, '樣子');
  await changes(page, () => button(page, '螢光綠').click());
  await changes(page, () => setNumber(page, '外框粗細', 120));
  await changes(page, () => page.getByRole('switch', { name: '外框' }).click());
  await changes(page, () => radio(page, '底板').click());
  await changes(page, () => radio(page, '整張塗滿').click());
  await tab(page, '動作');
  await changes(page, () => radio(page, '變完之後').click());
  await changes(page, () => setNumber(page, '數字大小', 50));
  await setNumber(page, '寬', 500);
  await setNumber(page, '高', 300);
  await expect
    .poll(() =>
      page.getByTestId(ID).evaluate((e) => {
        const c = e as HTMLCanvasElement;
        return [c.width, c.height];
      }),
    )
    .toEqual([500, 300]);
  await stopAt(page, 0.25);
  await changes(page, () => page.getByRole('switch', { name: '震一下' }).click());
  expect(errors).toEqual([]);
});

test('匯出會動的 WebP；專案檔存了再開', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'number-fx');
  await page.getByRole('button', { name: /擲百面骰/ }).click();
  await tab(page, '動作');
  await setNumber(page, '寬', 200);
  await setNumber(page, '高', 120);
  await setNumber(page, '變一次花', 0.5);
  await tab(page, '匯出');
  await page.getByRole('button', { name: /匯出 WebP/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /^數字動畫-1D100.*\.webp$/, { timeout: 60_000 });
  const webp = await bytesOf(await download(page, () => link.click()));
  expect(webp.includes('ANMF')).toBe(true);

  await nextStep(page);
  await tab(page, '變化');
  const menu = button(page, '專案');
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(radio(page, '滾動')).toBeChecked();
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/octet-stream',
    buffer,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(radio(page, '拉霸')).toBeChecked();
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('number-fx', (page) => stopAt(page, 0.98));
});
