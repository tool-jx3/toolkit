/** 健身與運動動作的「訓練表與紀錄」（gym-plan F01～F10）。規格：docs/refactor/specs/gym-plan.md 第 6 節。 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'gym-plan';
test.describe.configure({ timeout: 90_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const rows = (page: Page) => page.getByTestId('plan-day').getByRole('button', { name: /怎麼做$/ });
const fill = async (page: Page, name: string, v: string) => {
  const box = page.getByRole('spinbutton', { name, exact: true });
  await box.fill(v);
  await box.press('Enter');
};

test('排一週：天數、器材、目標、換一個、拿掉、復原、改份量', async ({ page }) => {
  const errors = await openTool(page, ID);
  await expect(page.getByTestId('plan-day')).toHaveCount(3);
  await radio(page, '5 天');
  await radio(page, '健身房');
  await radio(page, '練體能');
  await expect(page.getByTestId('plan-day')).toHaveCount(5);
  await expect(rows(page).first()).toHaveAccessibleName('看槓鈴臥推怎麼做');
  await page.getByRole('button', { name: '槓鈴臥推：換一個' }).click();
  await expect(rows(page).first()).toHaveAccessibleName('看啞鈴上斜臥推怎麼做');
  const n = await rows(page).count();
  await nextStep(page);
  await page.getByRole('button', { name: '啞鈴上斜臥推：拿掉' }).first().click();
  await expect(rows(page)).toHaveCount(n - 1);
  await page.keyboard.press('Control+z');
  await expect(rows(page)).toHaveCount(n);
  const dose = page.getByRole('textbox', { name: '啞鈴上斜臥推的份量' }).first();
  await dose.fill('5 組 × 5 下');
  await expect(dose).toHaveValue('5 組 × 5 下');
  await expect(page.getByTestId('plan-often').getByRole('listitem')).toHaveCount(9);
  expect(errors).toEqual([]);
});

test('啞鈴重量：照體重、經驗、單位換', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '啞鈴重量');
  const start = page.getByTestId('plan-start');
  const first = await start.textContent();
  await radio(page, '一年以上');
  await expect(start).not.toHaveText(first!);
  await radio(page, '磅');
  await expect(start).toContainText('lb');
  await expect(page.getByTestId('plan-pairs').getByRole('listitem').first()).toContainText('lb');
  expect(errors).toEqual([]);
});

test('紀錄：新紀錄、大約最多、刪掉、關掉再開還在', async ({ page }) => {
  const errors = await openTool(page, ID);
  await radio(page, '健身房');
  await tab(page, '紀錄');
  await page.getByTestId('plan-clip').click();
  await page.getByRole('option', { name: '槓鈴深蹲' }).click();
  await fill(page, '重量', '60');
  await fill(page, '幾下', '10');
  await page.getByRole('button', { name: '記下這一組' }).click();
  await expect(page.getByText(/^記下了：槓鈴深蹲/).first()).toBeVisible();
  await expect(page.getByTestId('plan-best')).toContainText('80 kg');
  await fill(page, '重量', '70');
  await page.getByRole('button', { name: '記下這一組' }).click();
  await expect(page.getByText(/^新紀錄！槓鈴深蹲/).first()).toBeVisible();
  await expect(page.getByTestId('plan-below')).toContainText('1 天的紀錄');
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByTestId('plan-history')).toContainText('70 kg × 10');
  await page.getByRole('button', { name: /^刪掉 .* 70 kg/ }).click();
  await expect(page.getByTestId('plan-history')).not.toContainText('70 kg × 10');
  /* 訓練表上寫著上次做多少 */
  await tab(page, '訓練表');
  await expect(page.getByText(/上次 60 kg × 10/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('動作 → 加到訓練表、記一組；訓練表 → 看怎麼做', async ({ page }) => {
  const errors = await openTool(page, 'gym-motion');
  await page.waitForFunction(() => (window.__gym as { ready(): boolean } | undefined)?.ready());
  await page.getByRole('button', { name: '加到訓練表', exact: true }).click();
  await expect(page.getByText(/^槓鈴深蹲加到「第 1 天/).first()).toBeVisible();
  await page.getByRole('button', { name: '記一組', exact: true }).click();
  await expect(page.getByRole('button', { name: '記下這一組' })).toBeVisible();
  await expect(page.getByTestId('plan-clip')).toContainText('槓鈴深蹲');
  await tab(page, '訓練表');
  await expect(page.getByText('自己加的', { exact: true })).toHaveCount(1);
  await radio(page, '4 天');
  await expect(page.getByText('自己加的', { exact: true })).toHaveCount(1);
  await rows(page).nth(1).click();
  await expect(page.getByTestId('gym-steps')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^怎麼做：/ })).toBeVisible();
  await page.waitForFunction(() => (window.__gym as { ready(): boolean } | undefined)?.ready());
  await expect(page.getByTestId('gym-canvas')).toHaveAttribute('data-state', 'ready');
  expect(errors).toEqual([]);
});

test('印出來的 PDF、PNG、複製成文字', async ({ page, context, browserName }) => {
  if (browserName === 'chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  await page.getByRole('textbox', { name: '標題' }).fill('一月的訓練');
  await expect(page.getByTestId('plan-pdf')).toBeEnabled();
  const pdf = await download(page, () => page.getByTestId('plan-pdf').click());
  expect(pdf.suggestedFilename()).toBe('一月的訓練.pdf');
  expect((await bytesOf(pdf)).subarray(0, 5).toString()).toBe('%PDF-');
  await page.getByRole('button', { name: '複製成文字' }).click();
  await expect(page.getByText('訓練表複製好了').first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /^一月的訓練（一週 3 天・有啞鈴・練肌肉）\n\n【第 1 天　全身 A】\n・啞鈴高腳杯深蹲/,
  );
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await page.waitForTimeout(1200);
});
