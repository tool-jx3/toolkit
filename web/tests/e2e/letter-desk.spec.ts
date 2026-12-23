/** 打字機寫信：打字、游標、打叉、範本、封信與拆信、分享連結與回信、玩家的 HTML、動圖、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import {
  bytesOf,
  canvasPrint,
  download,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const area = (page: Page) => page.getByTestId('desk-text');
const sample = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '範本', exact: true }).getByRole('radio', { name }).click();

/* 減少動態：信封不飄、拆信沒有停頓，畫面是固定的 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('打字、換行、選取、打叉、紅字、復原', async ({ page }) => {
  const errors = await openTool(page, 'letter-desk');
  const blank = await canvasPrint(page, 'desk-canvas');
  await expect(page.getByTestId('desk-count')).toHaveText('0 字');
  await page.getByTestId('desk-canvas').click();
  await expect(area(page)).toBeFocused();
  await page.keyboard.type('dear you');
  await page.keyboard.press('Enter');
  await page.keyboard.insertText('今天下雪了');
  await expect(area(page)).toHaveValue('dear you\n今天下雪了');
  await expect(page.getByTestId('desk-count')).toHaveText('12 字');
  expect(await canvasPrint(page, 'desk-canvas')).not.toBe(blank);
  await expect(page.getByTestId('desk-sound')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('desk-sound').click();
  await expect(page.getByTestId('desk-sound')).toHaveAttribute('aria-pressed', 'false');

  await area(page).focus();
  await page.keyboard.press('Shift+Home');
  await page.getByTestId('desk-strike').click();
  await expect(area(page)).toHaveValue('dear you\n~~今天下雪了~~');
  await expect(page.getByTestId('desk-count')).toHaveText('12 字');
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await expect(area(page)).toHaveValue('dear you\n今天下雪了');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Shift+Home');
  await page.getByTestId('desk-red').click();
  await expect(area(page)).toHaveValue('==dear you==\n今天下雪了');
  await area(page).press('ControlOrMeta+z');
  await expect(area(page)).toHaveValue('dear you\n今天下雪了');
  await area(page).press('ControlOrMeta+Shift+z');
  await expect(area(page)).toHaveValue('==dear you==\n今天下雪了');
  expect(errors).toEqual([]);
});

test('題目、計時、全螢幕', async ({ page }) => {
  const errors = await openTool(page, 'letter-desk');
  await page.getByTestId('desk-prompt').click();
  const first = await page.getByTestId('desk-topic').innerText();
  await page.getByTestId('desk-prompt').click();
  await expect(page.getByTestId('desk-topic')).not.toHaveText(first);
  await page.getByRole('button', { name: '計時' }).click();
  await page.getByRole('menuitem', { name: '5 分鐘', exact: true }).click();
  await expect(page.getByRole('button', { name: /^4:5\d$/ })).toBeVisible();
  await page.getByTestId('desk-canvas').click();
  await page.keyboard.type('abc');
  await page.getByTestId('desk-wide').click();
  await expect(area(page)).toBeFocused();
  await page.keyboard.type('d');
  const box = (await page.getByTestId('letter-desk').boundingBox())!;
  expect([box.x, box.y, Math.round(box.width)]).toEqual([0, 0, page.viewportSize()!.width]);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('desk-wide')).toHaveAccessibleName('全螢幕');
  await expect(area(page)).toHaveValue('abcd');
  expect(errors).toEqual([]);
});

test('信匣與範本：寫好的信不會被蓋掉', async ({ page }) => {
  const errors = await openTool(page, 'letter-desk');
  await sample(page, '燈塔看守人');
  await expect(area(page)).toHaveValue(/補給船/);
  await sample(page, '魔女的邀請函');
  await expect(page.getByRole('button', { name: '信匣（1 封）' })).toBeVisible();
  await page.getByTestId('desk-canvas').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('我自己寫的');
  await sample(page, '燈塔看守人');
  await expect(page.getByRole('button', { name: '信匣（2 封）' })).toBeVisible();
  await page.getByTestId('letter-box').getByText('給迷路的旅人的信').click();
  await expect(area(page)).toHaveValue('我自己寫的');
  await radio(page, '只換樣子');
  await sample(page, '騎士團的密令');
  await expect(area(page)).toHaveValue('我自己寫的');
  await page.getByRole('button', { name: '複製這封' }).click();
  await page.getByRole('button', { name: '新的信' }).click();
  await expect(page.getByRole('button', { name: '信匣（4 封）' })).toBeVisible();
  await expect(area(page)).toHaveValue('');
  await page.getByRole('button', { name: '刪掉這封' }).click();
  await expect(page.getByRole('button', { name: '信匣（3 封）' })).toBeVisible();
  await expect(area(page)).toHaveValue('我自己寫的');
  expect(errors).toEqual([]);
});

/** 拆開 → 全文 → 翻面 → 收回 */
async function openMail(page: Page, front: string, back: string) {
  await page.getByRole('button', { name: '拆開封蠟' }).click();
  const pages = page.locator('.lt-page');
  await expect(pages.first()).toBeVisible();
  await expect(pages.first().locator('.lt-sr')).toContainText(front);
  await expect(page.locator('.lt-ink span').last()).not.toHaveCSS('visibility', 'hidden');
  await page.getByRole('button', { name: '翻到背面' }).click();
  await expect(pages.nth(1)).toBeVisible();
  await expect(pages.nth(1).locator('.lt-sr')).toContainText(back);
  await page.getByRole('button', { name: '收回信封' }).click();
  await expect(page.getByRole('button', { name: '拆開封蠟' })).toBeVisible();
  await expect(page.locator('.lt-desk')).toBeHidden();
}

test('封起來、拆信；分享連結與回信', async ({ page }) => {
  const errors = await openTool(page, 'letter-desk');
  await page.getByTestId('desk-canvas').click();
  await page.keyboard.insertText('明天下午三點見。');
  await radio(page, '背面');
  await area(page).focus();
  await page.keyboard.insertText('不要帶別人來。');
  await tab(page, '信封');
  await page.getByTestId('letter-to').fill('小雪');
  await page.getByTestId('letter-from').fill('阿月');
  await page.getByTestId('desk-seal').click();
  await expect(page.locator('.lt-hint')).toHaveText('阿月寄來的信，點封蠟打開');
  await openMail(page, '明天下午三點見。', '不要帶別人來。');

  await tab(page, '匯出');
  await page.getByTestId('letter-share').click();
  const url = await page.getByTestId('letter-share-dialog').getByRole('textbox').inputValue();
  expect(url).toContain('#s=');
  await page.goto('about:blank');
  await page.goto(url);
  await expect(page).toHaveTitle('給小雪的信');
  await openMail(page, '明天下午三點見。', '不要帶別人來。');
  await page.getByTestId('letter-reply').click();
  await expect(area(page)).toHaveValue('');
  expect(new URL(page.url()).hash).toBe('');
  await expect(page.getByTestId('letter-box')).toContainText('給阿月的信');
  await expect(page.getByTestId('letter-box')).toContainText('給小雪的信');
  await tab(page, '信封');
  await expect(page.getByTestId('letter-from')).toHaveValue('小雪');

  await page.goto('about:blank');
  await page.goto(`${url.slice(0, url.indexOf('#'))}#s=abc`);
  await expect(page.getByText('這個連結不完整')).toBeVisible();
  await page.getByRole('button', { name: '知道了' }).click();
  await expect(page.getByText('這個連結不完整')).toBeHidden();
  expect(errors).toEqual([]);
});

test('玩家的 HTML：單獨打開，不連網', async ({ page }) => {
  const errors = await openTool(page, 'letter-desk');
  await sample(page, '給聖誕老人');
  const html = await openPlayerHtml(page, 'letter-html');
  expect(html).toContain('data:audio/mpeg');
  expect(html).not.toMatch(/src="https?:|url\(https?:/);
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!/^(data|blob):/.test(r.url())) outside.push(r.url());
  });
  await openMail(page, '親愛的聖誕老人', '牠說牠也在等你。');
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('自己的背景圖、動圖', async ({ page }) => {
  const errors = await openTool(page, 'letter-desk');
  await page.getByTestId('desk-canvas').click();
  await page.keyboard.insertText('短');
  await tab(page, '背景');
  await page.getByRole('button', { name: '自己的背景圖', exact: true }).click();
  const photo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 200;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(0, 0, 320, 200);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '圖.png', mimeType: 'image/png', buffer: Buffer.from(photo, 'base64') });
  const corner = () =>
    page
      .getByTestId('desk-canvas')
      .evaluate((e) => [
        ...(e as HTMLCanvasElement).getContext('2d')!.getImageData(4, 4, 1, 1).data,
      ]);
  await expect.poll(corner).toEqual([32, 160, 64, 255]);
  await radio(page, '動圖');
  await tab(page, '匯出');
  await expect(page.getByText('連結帶不走自己的背景圖')).toBeVisible();
  await page.getByRole('radio', { name: '打字', exact: true }).click();
  await page.getByRole('combobox', { name: 'FPS' }).click();
  await page.getByRole('option', { name: '12 fps' }).click();
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.gif$/, { timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString()).toBe('GIF89a');
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([960, 600]);
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('letter-desk', async (page) => {
    await sample(page, '燈塔看守人');
    await expect(area(page)).toHaveValue(/補給船/);
    await page.waitForTimeout(400);
  });
});
