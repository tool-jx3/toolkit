/** 所有工具共用的東西：「我的圖」「我的作品」「我的顏色」、最近用過的字型（@/core/mine、@/core/storage/works） */
import { expect, type Page, test } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const go = (page: Page, id: string) => page.goto(`/tools/${id}/`);
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
/** 收了幾張（localStorage 的 _shared:pics） */
const kept = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('trpg-toolkit:_shared:pics') ?? '{"n":0}').n as number,
  );
const mine = (page: Page) => page.getByRole('button', { name: '我的圖', exact: true });

/** 一張純色的 PNG */
const png = (page: Page, color: string, size = 64) =>
  page.evaluate(
    ([c, n]) => {
      const el = document.createElement('canvas');
      el.width = el.height = n as number;
      const ctx = el.getContext('2d')!;
      ctx.fillStyle = c as string;
      ctx.fillRect(0, 0, el.width, el.height);
      return el.toDataURL('image/png').split(',')[1]!;
    },
    [color, size] as const,
  );
const put = async (page: Page, name: string, color: string) =>
  page
    .locator('input[type=file][accept="image/*"]')
    .first()
    .setInputFiles({
      name,
      mimeType: 'image/png',
      buffer: Buffer.from(await png(page, color), 'base64'),
    });

test('我的圖：在一個工具做好的圖，到另一個工具直接用', async ({ page }) => {
  await go(page, 'item-card');
  await expect(mine(page)).toHaveCount(0);
  await tab(page, '匯出');
  await page.getByRole('button', { name: '匯出 PNG' }).click();
  await expect(page.getByTestId('export-result')).toContainText('已收進「我的圖」');
  await expect.poll(() => kept(page)).toBe(1);

  await go(page, 'holo-card');
  await mine(page).first().click();
  const dialog = page.getByRole('dialog');
  const items = dialog.getByTestId('my-pics').getByRole('listitem');
  await expect(items).toHaveCount(1);
  await expect(items).toContainText('道具與怪物卡');
  await items.getByRole('button', { name: /^用「/ }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/\.png（\d+ × \d+）/)).toBeVisible();
  /* 從「我的圖」選的不會再多收一張 */
  await page.waitForTimeout(2500);
  expect(await kept(page)).toBe(1);
});

test('我的圖：同一張只收一次，可以留著、清掉其他的、關掉自動收', async ({ page }) => {
  await go(page, 'holo-card');
  await put(page, '紅.png', '#c0392b');
  await expect.poll(() => kept(page)).toBe(1);
  await put(page, '紅的另一個名字.png', '#c0392b');
  await put(page, '藍.png', '#2980b9');
  await expect.poll(() => kept(page)).toBe(2);
  await mine(page).click();
  const dialog = page.getByRole('dialog', { name: '我的圖' });
  await dialog.getByRole('button', { name: '留著「紅.png」' }).click();
  await expect(dialog.getByRole('button', { name: '不用留著「紅.png」' })).toBeVisible();
  await dialog.getByRole('button', { name: '清掉沒有留著的' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '清掉' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(1);
  await dialog.getByRole('switch', { name: '自動收進來' }).click();
  await page.keyboard.press('Escape');
  await put(page, '綠.png', '#27ae60');
  await expect(page.getByText('綠.png', { exact: false }).first()).toBeVisible();
  await page.waitForTimeout(2500);
  expect(await kept(page)).toBe(1);
});

test('我的圖：手機寬度不會橫向捲動', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page, 'holo-card');
  await put(page, '名字很長很長很長很長很長很長很長很長的圖.png', '#c0392b');
  await expect.poll(() => kept(page)).toBe(1);
  await mine(page).click();
  await expect(page.getByTestId('my-pics')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('我的作品：存兩份、換回第一份、改名、刪掉；圖片也跟著', async ({ page }) => {
  await go(page, 'item-card');
  await put(page, '紅.png', '#c0392b');
  await expect(page.getByText('紅.png', { exact: false }).first()).toBeVisible();
  const works = async () => {
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: '我的作品…' }).click();
    return page.getByRole('dialog', { name: '我的作品' });
  };
  let dialog = await works();
  await dialog.getByRole('textbox', { name: '這份作品的名字' }).fill('有圖的');
  await dialog.getByRole('button', { name: '存一份' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(1);
  await expect(dialog.getByRole('listitem').locator('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '拿掉' }).last().click();
  await expect(page.getByText('紅.png', { exact: false })).toHaveCount(0);

  dialog = await works();
  await dialog.getByRole('button', { name: '存一份' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(2);
  await page.reload();
  dialog = await works();
  await dialog.getByRole('button', { name: '換成「有圖的」' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '換過去' }).click();
  await expect(page.getByText('已換成「有圖的」', { exact: true })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('紅.png', { exact: false }).first()).toBeVisible();

  dialog = await works();
  await dialog.getByRole('button', { name: '改「有圖的」的名字' }).click();
  await dialog.getByRole('textbox', { name: '改名' }).fill('紅色的圖');
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: '刪掉「紅色的圖」' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪掉' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(1);
});

test('我的顏色、最近用過的顏色：存在一個工具，另一個工具的調色盤也有', async ({ page }) => {
  await go(page, 'item-card');
  const picker = () => page.getByRole('button', { name: /選擇顏色（目前/ }).first();
  const open = async () => {
    const all = await page.getByRole('tab').all();
    for (const t of all) {
      if (await picker().isVisible()) break;
      await t.click();
    }
    await picker().click();
  };
  await open();
  await page.getByRole('button', { name: '套用 #27ae60' }).click();
  await page.getByRole('button', { name: '＋ 存成我的顏色' }).click();
  await page.keyboard.press('Escape');
  await go(page, 'ui-frame');
  await open();
  await expect(page.getByRole('button', { name: '套用我的顏色 #27ae60' })).toBeVisible();
  await expect(page.getByRole('button', { name: '套用最近用過的 #27ae60' })).toBeVisible();
});

test('存檔與備份：共用的東西列在一起，備份、清掉再讀回來', async ({ page }) => {
  await go(page, 'holo-card');
  await put(page, '紅.png', '#c0392b');
  await expect.poll(() => kept(page)).toBe(1);
  await page.goto('/saves/');
  const row = page.getByRole('listitem').filter({ hasText: '共用：我的圖' });
  await expect(row).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    row.getByRole('button', { name: /下載備份/ }).click(),
  ]);
  const path = await file.path();
  await row.getByRole('button', { name: /清掉/ }).click();
  await page.getByRole('button', { name: '設定、圖片與作品都清掉' }).click();
  await expect(row).toHaveCount(0);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: '讀回備份…' }).click(),
  ]);
  await chooser.setFiles(path);
  await page.getByRole('alertdialog').getByRole('button', { name: '讀回並取代' }).click();
  await expect(row).toBeVisible();
  await go(page, 'holo-card');
  await mine(page).click();
  await expect(page.getByTestId('my-pics').getByRole('listitem')).toHaveCount(1);
});

test('圖上的字型：換掉黑體，圖跟著變；重新整理還在；換得回來', async ({ page }) => {
  await page.goto('/tools/item-card/');
  const canvas = page.getByTestId('item-canvas');
  /* 圖的樣子（一個數字，失敗時不會印出整張圖） */
  const look = () =>
    canvas.evaluate((c) => {
      let h = 0;
      for (const ch of (c as HTMLCanvasElement).toDataURL()) h = (h * 31 + ch.charCodeAt(0)) | 0;
      return h;
    });
  await page.getByRole('button', { name: '圖上的字型' }).click();
  const box = page.getByTestId('picture-fonts');
  await expect(box.getByText('黑體', { exact: true })).toBeVisible();
  const before = await look();
  await box.getByRole('button').first().click();
  await page.getByRole('tab', { name: '本站字型' }).click();
  await page.getByRole('radio', { name: /縫合像素體 10px/ }).click();
  await page.getByRole('button', { name: '完成' }).click();
  await expect(box.getByText('黑體換成')).toBeVisible();
  await expect.poll(look).not.toBe(before);
  const swapped = await look();
  await page.reload();
  await expect(box.getByText('黑體換成')).toBeVisible();
  await expect.poll(look).not.toBe(before);
  await page.getByRole('button', { name: '全部換回原本的' }).click();
  await expect(box.getByText('黑體', { exact: true })).toBeVisible();
  await expect.poll(look).not.toBe(swapped);
});

/** 直接記下「黑體換成縫合像素體」再重新整理（選字型的步驟上面那個測試走過了） */
const swapSans = (page: Page, id: string) =>
  page.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          'Noto Sans TC': { source: 'local', family: 'Fusion Pixel 10px TC', weight: 400 },
        }),
      ),
    `trpg-toolkit:${id}:picture-fonts`,
  );

test('自己排版的工具也能換字型：存進專案檔，重設後回到原本，開檔又換回來', async ({ page }) => {
  await page.goto('/tools/lock-screen/');
  const box = page.getByTestId('picture-fonts');
  await page.getByRole('button', { name: '圖上的字型' }).click();
  await expect(box.getByText('黑體', { exact: true })).toBeVisible();
  await swapSans(page, 'lock-screen');
  await page.reload();
  await expect(box.getByText('黑體換成')).toBeVisible();
  const menu = page.getByRole('button', { name: '專案', exact: true });
  await menu.click();
  const saved = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: /存成專案檔/ }).click();
  const path = await (await saved).path();
  await menu.click();
  await page.getByRole('menuitem', { name: /重設/ }).click();
  await page.getByRole('alertdialog').getByRole('button').last().click();
  await expect(box.getByText('黑體', { exact: true })).toBeVisible();
  await menu.click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: /開啟專案檔/ }).click();
  await page.getByRole('alertdialog').getByRole('button').last().click();
  await (await chooser).setFiles(path);
  await expect(box.getByText('黑體換成')).toBeVisible();
});

test('預覽是網頁文字的工具：換了字型，畫面上的字也換', async ({ page }) => {
  await page.goto('/tools/family-tree/');
  const tree = page.getByTestId('tree-content');
  await expect(tree).toBeAttached();
  await expect(tree).not.toHaveAttribute('style', /font-family/);
  await swapSans(page, 'family-tree');
  await page.reload();
  await expect(tree).toHaveAttribute('style', /font-family: "?Fusion Pixel 10/);
});
