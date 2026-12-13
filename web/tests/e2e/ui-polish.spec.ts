/**
 * 介面質感第一批（2026-12-13；紀錄 docs/refactor/internal/2026-12-ui-polish.md）：
 * - 第一次造訪跟隨系統的深淺色（THEME_INIT）：不等 JS、開頁不閃；存過的優先；系統改了、沒存過時即時跟著；
 * - 淺色模式的輸入框白底（--input-bg），深色照舊；
 * - 對話框與通知的進場（減少動態時沒有）、遮罩寬畫面模糊、手機不模糊；
 * - 卡片滑鼠移上去浮起、按鈕按下深一階、主要按鈕的主色陰影只在淺色；標籤右邊的值用等寬數字。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const GALLERY = `/${outputDir(getTool('_gallery') ?? { id: '_gallery', status: 'next' })}/`;
const TEXTBOX = `/${outputDir(getTool('textbox') ?? { id: 'textbox', status: 'next' })}/`;

const DARK_BG = 'rgb(18, 17, 22)';
const LIGHT_BG = 'rgb(246, 244, 240)';

/** Google Fonts 改成空樣式（離線也能跑） */
async function noFonts(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

const bodyBg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const themeAttr = (page: Page) => page.locator('html').getAttribute('data-theme');
const css = (loc: Locator, prop: string) =>
  loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

async function openGallery(page: Page, tab?: string) {
  await noFonts(page);
  await page.goto(GALLERY);
  await expect(page.getByRole('heading', { level: 1, name: '元件展示' })).toBeVisible();
  if (tab) await page.getByRole('tab', { name: tab }).click();
}

test.describe('第一次造訪跟隨系統的深淺色', () => {
  test.describe('系統是淺色', () => {
    test.use({ colorScheme: 'light' });

    test('沒有存過：首頁與工具頁都是淺色', async ({ page }) => {
      await noFonts(page);
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1, name: 'TRPG Toolkit' })).toBeVisible();
      expect(await themeAttr(page)).toBe('light');
      expect(await bodyBg(page)).toBe(LIGHT_BG);
      await expect(page.getByRole('button', { name: '切換成深色' })).toBeVisible();
      await page.goto(TEXTBOX);
      expect(await themeAttr(page)).toBe('light');
      expect(await bodyBg(page)).toBe(LIGHT_BG);
    });

    test('不等 JS：頁面的程式還沒載入（擋掉）時就已經是淺色，開頁不閃', async ({ page }) => {
      await noFonts(page);
      await page.route(/\/assets\/build\/.*\.js$/, (r) => r.abort());
      await page.goto(TEXTBOX);
      /* React 沒有跑（#root 是空的），只有 <head> 裡的那段與樣式 */
      expect(await page.locator('#root').innerHTML()).toBe('');
      expect(await themeAttr(page)).toBe('light');
      expect(await bodyBg(page)).toBe(LIGHT_BG);
    });

    test('存過深色：照存的', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('trpg-toolkit:theme', 'dark'));
      await noFonts(page);
      await page.goto('/');
      expect(await themeAttr(page)).toBe('dark');
      expect(await bodyBg(page)).toBe(DARK_BG);
    });
  });

  test('系統是深色（e2e 的預設）：不設屬性、深色，和改版前一樣', async ({ page }) => {
    await noFonts(page);
    await page.goto(TEXTBOX);
    await expect(page.getByRole('button', { name: '切換成淺色' })).toBeVisible();
    expect(await themeAttr(page)).toBeNull();
    expect(await bodyBg(page)).toBe(DARK_BG);
  });

  test('系統改了、沒選過時即時跟著；按過一次就記住、不再跟', async ({ page }) => {
    await noFonts(page);
    await page.goto(TEXTBOX);
    await expect(page.getByRole('button', { name: '切換成淺色' })).toBeVisible();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('button', { name: '切換成深色' })).toBeVisible();
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
    await expect(page.getByRole('button', { name: '切換成淺色' })).toBeVisible();

    /* 使用者選淺色 → 記住；系統之後怎麼改都不跟（重新整理也一樣） */
    await page.getByRole('button', { name: '切換成淺色' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await bodyBg(page)).toBe(LIGHT_BG);
  });
});

test.describe('輸入框的底色', () => {
  test('淺色是白、深色照舊（surface-2）；框線照舊', async ({ page }) => {
    await openGallery(page, '控制項');
    const input = page.getByRole('textbox', { name: '角色名稱' });
    const select = page.getByRole('combobox', { name: '骰子' });
    const number = page.getByRole('spinbutton', { name: '寬度' });
    for (const el of [input, select, number]) {
      await expect(el).toHaveCSS('background-color', 'rgb(37, 35, 43)');
    }
    await expect(input).toHaveCSS('border-top-color', 'rgb(119, 114, 127)');
    await page.getByRole('button', { name: '切換成淺色' }).click();
    for (const el of [input, select, number]) {
      await expect(el).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    }
    await expect(input).toHaveCSS('border-top-color', 'rgb(138, 132, 122)');
  });
});

test.describe('對話框與通知的進場', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('對話框淡入＋上移約 160 ms、遮罩淡入；寬畫面模糊 3 px、手機不模糊；通知從右邊滑入 200 ms', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openGallery(page, '對話框');
    await page.getByRole('button', { name: '開啟對話框' }).click();
    const dialog = page.getByRole('dialog', { name: '角色資料' });
    await expect(dialog).toBeVisible();
    expect(await css(dialog, 'animation-name')).toBe('tk-dialog-in');
    expect(await css(dialog, 'animation-duration')).toBe('0.16s');
    const overlay = page.locator('.bg-overlay').filter({ visible: true });
    await expect(overlay).toHaveCount(1);
    expect(await css(overlay, 'animation-name')).toBe('tk-fade-in');
    expect(await css(overlay, 'backdrop-filter')).toBe('blur(3px)');
    /* 遮罩帶底色的紫調（不是純黑） */
    expect(await css(overlay, 'background-color')).toBe('rgba(14, 11, 21, 0.66)');
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await css(overlay, 'backdrop-filter')).toBe('none');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole('button', { name: '一般', exact: true }).click();
    const item = page.locator('li').filter({ hasText: '一般通知' });
    await expect(item).toBeVisible();
    expect(await css(item, 'animation-name')).toBe('tk-toast-in');
    expect(await css(item, 'animation-duration')).toBe('0.2s');
    /* 通知區在右下角 */
    const box = await item.boundingBox();
    if (!box) throw new Error('通知沒有出現');
    expect(box.x + box.width).toBeGreaterThan(1280 - 40);
    expect(box.y + box.height).toBeGreaterThan(900 - 40);
  });

  test('窄畫面（390／360／320）：通知滑進來、對話框進場的途中都沒有橫向捲動', async ({ page }) => {
    const scrollX = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await openGallery(page, '對話框');
      expect(await scrollX(), `${width}`).toBeLessThanOrEqual(0);
      await page.getByRole('button', { name: '附帶動作', exact: true }).click();
      /* 動畫還在跑的時候量（通知從畫面右邊外面滑進來） */
      expect(await scrollX(), `${width} 通知`).toBeLessThanOrEqual(0);
      await page.getByRole('button', { name: '開啟對話框' }).click();
      expect(await scrollX(), `${width} 對話框`).toBeLessThanOrEqual(0);
      const dialog = page.getByRole('dialog', { name: '角色資料' });
      const box = await dialog.boundingBox();
      if (!box) throw new Error('對話框沒有出現');
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
    }
  });

  test.describe('減少動態', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('對話框、遮罩、通知都沒有進場動畫', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await openGallery(page, '對話框');
      await page.getByRole('button', { name: '開啟對話框' }).click();
      const dialog = page.getByRole('dialog', { name: '角色資料' });
      await expect(dialog).toBeVisible();
      expect(await css(dialog, 'animation-name')).toBe('none');
      expect(await dialog.evaluate((el) => el.getAnimations().length)).toBe(0);
      const overlay = page.locator('.bg-overlay').filter({ visible: true });
      expect(await css(overlay, 'animation-name')).toBe('none');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: '一般', exact: true }).click();
      const item = page.locator('li').filter({ hasText: '一般通知' });
      await expect(item).toBeVisible();
      expect(await css(item, 'animation-name')).toBe('none');
      expect(await item.evaluate((el) => el.getAnimations().length)).toBe(0);
    });
  });
});

test.describe('微互動', () => {
  test('範本卡滑鼠移上去浮起 1 px 並有陰影；首頁的工具卡也是', async ({ page }) => {
    await openGallery(page, '範本');
    const card = page.getByRole('list', { name: '範本' }).getByRole('button').first();
    await expect(card).toBeVisible();
    expect(await css(card, 'translate')).toBe('none');
    await card.hover();
    await expect.poll(() => css(card, 'translate')).toBe('0px -1px');
    expect(await css(card, 'box-shadow')).toContain('14px');

    await page.goto('/');
    const tool = page.getByRole('main').getByRole('region').getByRole('link').first();
    await tool.hover();
    await expect.poll(() => css(tool, 'translate')).toBe('0px -1px');
  });

  test.describe('減少動態', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });
    test('卡片不移動，只有陰影', async ({ page }) => {
      await openGallery(page, '範本');
      const card = page.getByRole('list', { name: '範本' }).getByRole('button').first();
      await card.hover();
      await expect.poll(() => css(card, 'box-shadow')).toContain('14px');
      expect(await css(card, 'translate')).toBe('none');
    });
  });

  test('按鈕按下時底色深一階；主要按鈕的主色陰影只在淺色；標籤右邊的值用等寬數字', async ({
    page,
  }) => {
    await openGallery(page, '控制項');
    const secondary = page.getByRole('button', { name: '次要', exact: true });
    const box = await secondary.boundingBox();
    if (!box) throw new Error('找不到次要按鈕');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => css(secondary, 'background-color')).toBe('rgb(48, 46, 55)');
    await page.mouse.down();
    await expect.poll(() => css(secondary, 'background-color')).toBe('rgb(58, 55, 66)');
    await page.mouse.up();
    await expect.poll(() => css(secondary, 'background-color')).toBe('rgb(48, 46, 55)');

    /* 危險按鈕按下：實色的 --danger-active（深色往亮），不是半透明 */
    const danger = page.getByRole('button', { name: '刪除', exact: true }).first();
    const pressDanger = async (bg: string) => {
      const b = await danger.boundingBox();
      if (!b) throw new Error('找不到刪除按鈕');
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      await expect.poll(() => css(danger, 'background-color')).toBe(bg);
      expect(await css(danger, 'opacity')).toBe('1');
      await page.mouse.up();
      await page.mouse.move(0, 0);
    };
    await pressDanger('rgb(247, 170, 163)');

    const primary = page.getByRole('button', { name: '主要', exact: true });
    expect(await css(primary, 'box-shadow')).toBe('rgba(0, 0, 0, 0) 0px 0px 0px 0px');
    await page.mouse.move(0, 0);
    await page.getByRole('button', { name: '切換成淺色' }).click();
    expect(await css(primary, 'box-shadow')).toContain('rgba(106, 76, 156');
    /* 淺色往暗 */
    await pressDanger('rgb(140, 28, 22)');

    const suffix = page.getByText(/^值：「/);
    expect(await css(suffix, 'font-variant-numeric')).toBe('tabular-nums');
  });
});
