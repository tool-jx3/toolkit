/** 直播倒數時鐘：節日、時區、場景、形狀、OBS 的頁面、控制面板、離線檔、動圖、專案檔、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000, timezoneId: 'Asia/Taipei' });
const ID = 'clock-canvas';
/* 2026-12-23（三）19:30，台北 */
const NOW = new Date('2026-12-23T19:30:00+08:00');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
async function open(page: Page) {
  await page.clock.setFixedTime(NOW);
  return openTool(page, 'countdown-clock');
}
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const b = (await page.getByRole('slider', { name: '時間軸' }).boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
async function clockUrl(page: Page): Promise<string> {
  await tab(page, '放進 OBS');
  return box(page, '時鐘的網址').inputValue();
}
/** 給 OBS 的頁面：擋掉字型，收集錯誤 */
async function overlay(context: BrowserContext, url: string, at?: Date, size = [480, 480]) {
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: size[0]!, height: size[1]! });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  if (at) await page.clock.install({ time: at });
  await page.goto(url);
  return { page, errors };
}
/** 畫布的左上角與正中間的不透明度、畫面的摘要 */
const look = (page: Page) =>
  page.locator('canvas').evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const x = c.getContext('2d')!;
    const alpha = (px: number, py: number) => x.getImageData(px, py, 1, 1).data[3];
    return {
      corner: alpha(2, 2),
      middle: alpha(c.width / 2, c.height / 2),
      print: c.toDataURL('image/jpeg', 0.4),
    };
  });

test('節日一鍵換好日期、場景與文字，可以復原；過了的時刻會提醒；換時區', async ({ page }) => {
  const errors = await open(page);
  const when = page.getByLabel('日期與時刻');
  await expect(when).toHaveValue('2027-01-01T00:00');
  await expect(page.getByTestId('goal')).toHaveText(
    '這台電腦的 2027/1/1 00:00 歸零，還有 8 天 4 小時。',
  );
  await button(page, '農曆新年').click();
  await expect(when).toHaveValue('2027-02-06T00:00');
  await tab(page, '文字');
  await expect(box(page, '歸零後下面的字')).toHaveValue('恭喜發財');
  await tab(page, '畫面');
  await expect(radio(page, '鞭炮')).toBeChecked();
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect(radio(page, '海上日出')).toBeChecked();
  await tab(page, '時間');
  await expect(when).toHaveValue('2027-01-01T00:00');
  await page.getByRole('combobox', { name: '哪裡的時間' }).click();
  await page.getByRole('option', { name: '日本、韓國' }).click();
  await expect(page.getByTestId('goal')).toContainText('2026/12/31 23:00');
  await when.fill('2026-12-23T18:00');
  await expect(page.getByText('這個時刻已經過了')).toBeVisible();
  expect(errors).toEqual([]);
});

test('十二種場景都不一樣；形狀、演出、顏色、文字、寫法都會改到畫面', async ({ page }) => {
  const errors = await open(page);
  await stopAt(page, 0.55);
  await tab(page, '畫面');
  const list = page.getByRole('radiogroup', { name: '場景', exact: true }).getByRole('radio');
  await expect(list).toHaveCount(12);
  const seen = new Set<string>([await canvasPrint(page, ID)]);
  for (let i = 1; i < 12; i++) {
    await changes(page, () => list.nth(i).click());
    seen.add(await canvasPrint(page, ID));
  }
  expect(seen.size).toBe(12);
  await changes(page, () => page.getByRole('textbox', { name: /重點色/ }).fill('#33cc99'));
  await page.keyboard.press('Tab');
  await button(page, '換回場景的顏色').click();
  await tab(page, '文字');
  await changes(page, () => box(page, '倒數時上面的字').fill('開團倒數'));
  await changes(page, () => radio(page, '1小時23分45秒').click());
  await changes(page, () => page.getByRole('switch', { name: '寫出現在幾點' }).click());
  await stopAt(page, 0.9);
  await tab(page, '畫面');
  await changes(page, () => radio(page, '煙火').click());
  for (const [shape, size] of [
    ['橫長', '「寬度」填 680，「高度」填 260。'],
    ['整個畫面', '「寬度」填 1920，「高度」填 1080。'],
  ]) {
    await tab(page, '畫面');
    await radio(page, shape!).click();
    await tab(page, '放進 OBS');
    await expect(page.getByTestId('source-size')).toHaveText(size!);
  }
  await button(page, '看歸零').click();
  await expect(button(page, '暫停')).toBeVisible();
  await radio(page, '現在').click();
  await expect(page.getByTestId('live-canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('OBS 的頁面：四角透明、照時間走到歸零、提早幾秒、換網址重畫、壞的網址有說明', async ({
  page,
  context,
}) => {
  await open(page);
  await tab(page, '時間');
  await setNumber(page, '提早歸零', 5);
  const url = await clockUrl(page);
  expect(url).toContain('/clock.html#1.');
  const { page: obs, errors } = await overlay(context, url, new Date('2026-12-31T23:59:50+08:00'));
  await obs.clock.runFor(200);
  const start = await look(obs);
  expect(start.corner).toBe(0);
  expect(start.middle).toBe(255);
  /* 提早 5 秒：還剩 4.8 秒 → 6 秒後歸零 */
  await obs.clock.runFor(8000);
  const zero = await look(obs);
  expect(zero.print).not.toBe(start.print);
  await obs.clock.runFor(9000);
  expect((await look(obs)).middle).toBe(255);
  expect(await obs.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    'rgba(0, 0, 0, 0)',
  );
  await obs.evaluate(() => {
    location.hash = '#1.zzz';
  });
  await expect(obs.getByText('可能沒有貼完整')).toBeVisible();
  await obs.evaluate(() => {
    location.hash = '#1.e30';
  });
  await expect(obs.locator('canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('控制面板：連上時鐘、測試、換回來、調整提早幾秒；時鐘關掉後說明', async ({
  page,
  context,
}) => {
  await open(page);
  const url = await clockUrl(page);
  const { page: panel, errors } = await overlay(
    context,
    await box(page, '控制面板的網址').inputValue(),
  );
  await expect(panel.getByRole('status')).toContainText('還沒有找到時鐘');
  await expect(button(panel, '看歸零')).toBeDisabled();
  const { page: obs, errors: obsErrors } = await overlay(context, url);
  await expect(panel.getByRole('status')).toHaveText('已連上時鐘：正式倒數');
  const before = (await look(obs)).print;
  await button(panel, '從 15 秒前').click();
  await expect(panel.getByRole('status')).toHaveText('已連上時鐘：測試中');
  await expect(panel.locator('.time')).toHaveText(/^00:00:1\d$/);
  await expect.poll(async () => (await look(obs)).print).not.toBe(before);
  await button(panel, '換回正式倒數').click();
  await expect(panel.getByRole('status')).toHaveText('已連上時鐘：正式倒數');
  await button(panel, '多一秒').click();
  await button(panel, '多一秒').click();
  await expect(panel.locator('.early')).toHaveText('2 秒');
  /* 時鐘重新整理之後，改過的還在 */
  await obs.reload();
  await expect(panel.getByRole('status')).toHaveText('已連上時鐘：正式倒數');
  await expect(panel.locator('.early')).toHaveText('2 秒');
  await obs.close();
  await expect(panel.getByRole('status')).toContainText('還沒有找到時鐘', { timeout: 10_000 });
  expect([...errors, ...obsErrors]).toEqual([]);
});

test('不用網路的 HTML：擋掉網路也會走，按鍵測試；字型沒載到時提醒', async ({ page, browser }) => {
  await open(page);
  await tab(page, '畫面');
  await radio(page, '魔法陣').click();
  await tab(page, '放進 OBS');
  const file = await download(page, () => button(page, '下載 HTML').click());
  expect(file.suggestedFilename()).toBe('直播倒數時鐘-2027.html');
  await expect(page.getByText('字型載不到').first()).toBeVisible();
  const html = await readFile(await file.path(), 'utf8');
  const context = await browser.newContext({ viewport: { width: 480, height: 480 } });
  await context.route('**/*', (r) =>
    r.request().url().endsWith('/off.html')
      ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
      : r.abort(),
  );
  const off = await context.newPage();
  const errors: string[] = [];
  off.on('pageerror', (e) => errors.push(e.message));
  await off.goto('http://127.0.0.1/off.html');
  await expect.poll(async () => (await look(off)).middle).toBe(255);
  const first = (await look(off)).print;
  await off.keyboard.press('3');
  await expect.poll(async () => (await look(off)).print).not.toBe(first);
  await off.keyboard.press('0');
  expect((await look(off)).corner).toBe(0);
  expect(errors).toEqual([]);
  await context.close();
});

test('匯出歸零前後的動圖；重新整理還在；專案檔', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await open(page);
  await button(page, '今晚八點開團').click();
  await tab(page, '動圖');
  await setNumber(page, '歸零前', 1);
  await setNumber(page, '歸零後', 1);
  await page.getByRole('button', { name: /匯出 WebP/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /^直播倒數時鐘-開團.*\.webp$/, {
    timeout: 60_000,
  });
  const webp = await bytesOf(await download(page, () => link.click()));
  expect(webp.includes('ANMF')).toBe(true);
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByLabel('日期與時刻')).toHaveValue('2026-12-23T20:00');
  await button(page, '專案').click();
  const saved = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  expect(await readFile(await saved.path(), 'utf8')).toContain('請各位玩家就位');
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  test.beforeEach(({ page }) => page.clock.setFixedTime(NOW));
  visualTests('countdown-clock', (page) => stopAt(page, 0.6));
});
