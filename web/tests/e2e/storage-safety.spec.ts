/**
 * 存在瀏覽器裡的內容不會默默不見（2026-12-23）：
 * 同一個工具開兩個分頁、存不進瀏覽器、存檔壞掉時的救援畫面、「存檔與備份」頁（備份、清掉、在另一個瀏覽器讀回）。
 */
import { type Download, expect, type Page, test } from '@playwright/test';

const PAUSED = '這個工具在另一個分頁改過了';
const FAILED = '剛才的修改存不進瀏覽器';
const TOOL = 'recruit-post';
const KEY = `trpg-toolkit:${TOOL}`;

const field = (page: Page) => page.getByRole('main').getByRole('textbox').first();
const stored = (page: Page, key = KEY) => page.evaluate((k) => localStorage.getItem(k) ?? '', key);

async function open(page: Page, id = TOOL) {
  await page.goto(`/tools/${id}/`);
  await expect(page.locator('h1').first()).toBeVisible();
}
async function type(page: Page, text: string) {
  await field(page).fill(text);
  await field(page).blur();
}

test('兩個分頁：後開的改了，先開的暫停、不蓋掉；載入最新的內容', async ({ page, context }) => {
  await open(page);
  await type(page, '第一個分頁');
  await expect.poll(() => stored(page)).toContain('第一個分頁');

  const other = await context.newPage();
  await open(other);
  await expect(field(other)).toHaveValue('第一個分頁');
  /* 只是打開第二個分頁，不提醒 */
  await expect(page.getByText(PAUSED)).toHaveCount(0);

  await type(other, '第二個分頁');
  await expect(page.getByText(PAUSED)).toBeVisible();
  await expect(other.getByText(PAUSED)).toHaveCount(0);
  await type(page, '還在第一個分頁改');
  await page.waitForTimeout(700);
  expect(await stored(page)).toContain('第二個分頁');

  await page.getByRole('button', { name: '載入最新的內容' }).click();
  await expect(field(page)).toHaveValue('第二個分頁');
  await expect(page.getByText(PAUSED)).toHaveCount(0);
});

test('兩個分頁：改用這個分頁的內容，換另一個分頁暫停', async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  await type(other, '第二個分頁');
  await expect(page.getByText(PAUSED)).toBeVisible();
  await type(page, '要留這一份');
  await page.getByRole('button', { name: '改用這個分頁的內容' }).click();
  await expect.poll(() => stored(page)).toContain('要留這一份');
  await expect(page.getByText(PAUSED)).toHaveCount(0);
  await expect(other.getByText(PAUSED)).toBeVisible();
});

/* 內容存在 IndexedDB 的工具走另一條路（BroadcastChannel） */
interface TileHook {
  useMap: {
    getState(): {
      data: { name: string };
      update(recipe: (d: { name: string }) => void): void;
    };
  };
  useEditor: { getState(): { ready: boolean } };
}
type W = { __tileMap?: TileHook };
const mapName = (page: Page) =>
  page.evaluate(() => (window as unknown as W).__tileMap?.useMap.getState().data.name);
const renameMap = (page: Page, name: string) =>
  page.evaluate(
    (n) =>
      (window as unknown as W).__tileMap?.useMap.getState().update((d) => {
        d.name = n;
      }),
    name,
  );
async function openMap(page: Page) {
  await open(page, 'tile-map');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as W).__tileMap?.useEditor.getState().ready))
    .toBe(true);
}

test('兩個分頁：存在 IndexedDB 的圖塊地圖也會暫停', async ({ page, context }) => {
  await openMap(page);
  const other = await context.newPage();
  await openMap(other);
  await expect(page.getByText(PAUSED)).toHaveCount(0);
  await renameMap(other, '第二個分頁的地圖');
  await expect(page.getByText(PAUSED)).toBeVisible();
  await page.getByRole('button', { name: '載入最新的內容' }).click();
  await expect.poll(() => mapName(page)).toBe('第二個分頁的地圖');
});

/** 讓這個分頁的 localStorage 像滿了一樣；`__full = false` 之後恢復 */
const fill = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __full: boolean };
    w.__full = true;
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (w.__full) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, k, v);
    };
  });

async function text(d: Download): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of await d.createReadStream()) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

/* floor-plan 延後寫入（deferMs），其他三個是一般的工具 */
for (const id of ['recruit-post', 'coc-sheet', 'yuyake-sheet', 'floor-plan']) {
  test(`存不進瀏覽器時提醒，清出空間後自動再存：${id}`, async ({ page }) => {
    await fill(page);
    await open(page, id);
    await type(page, '存不進去的');
    await expect(page.getByText(FAILED)).toBeVisible();
    await expect(page.getByText('自動儲存失敗', { exact: true })).toBeVisible();

    const [d] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: '下載備份' }).click(),
    ]);
    expect(d.suggestedFilename()).toMatch(new RegExp(`^trpg-toolkit_${id}_\\d{8}\\.trpgbackup$`));
    expect(await text(d)).toContain('存不進去的');

    await page.evaluate(() => {
      (window as unknown as { __full: boolean }).__full = false;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.getByText(FAILED)).toHaveCount(0);
    expect(await stored(page, `trpg-toolkit:${id}`)).toContain('存不進去的');
  });
}

test('存檔壞掉、整頁空白時顯示救援畫面；到「存檔與備份」清掉設定後打得開', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'trpg-toolkit:gif-combiner',
      JSON.stringify({ state: { data: { items: null, clips: null, order: null } }, version: 1 }),
    ),
  );
  await page.goto('/tools/gif-combiner/');
  await expect(page.getByRole('heading', { name: '這一頁沒有打開' })).toBeVisible();
  await page.getByRole('link', { name: '存檔與備份' }).click();
  await expect(page).toHaveURL(/\/saves\/\?tool=gif-combiner$/);
  await expect(page.getByRole('heading', { level: 1, name: '存檔與備份' })).toBeVisible();
  await page.getByRole('button', { name: /^清掉/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '清掉', exact: true }).click();
  await page.getByRole('link', { name: '打開工具' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'GIF 接合器' })).toBeVisible();
});

test('全部備份，在另一個瀏覽器讀回：設定與 IndexedDB 的作品都在', async ({ page, browser }) => {
  await open(page);
  await type(page, '要帶走的招募');
  await expect.poll(() => stored(page)).toContain('要帶走的招募');
  await openMap(page);
  await renameMap(page, '要帶走的地圖');
  await page.waitForTimeout(1500);

  await page.goto('/saves/');
  const [d] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '全部備份' }).click(),
  ]);
  const file = await d.path();

  const context = await browser.newContext();
  const next = await context.newPage();
  await next.goto('/saves/');
  await expect(next.getByText('這個瀏覽器裡還沒有任何工具的存檔。')).toBeVisible();
  const [chooser] = await Promise.all([
    next.waitForEvent('filechooser'),
    next.getByRole('button', { name: '讀回備份…' }).click(),
  ]);
  await chooser.setFiles(file);
  await next.getByRole('button', { name: '讀回並取代' }).click();
  await expect(next.getByText('已讀回 2 個工具的內容', { exact: true })).toBeVisible();
  await open(next);
  await expect(field(next)).toHaveValue('要帶走的招募');
  await openMap(next);
  expect(await mapName(next)).toBe('要帶走的地圖');
  await context.close();
});

test('「存檔與備份」：讀到不是備份的檔案時說明，390 寬不會橫向捲動', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await type(page, '手機');
  await page.goto('/saves/');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: '讀回備份…' }).click(),
  ]);
  await chooser.setFiles({
    name: 'x.trpgbackup',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('不是備份'),
  });
  await expect(page.getByText('這不是 TRPG Toolkit 的備份檔，或檔案不完整。')).toBeVisible();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
});

/** 一張純色的 PNG */
const png = async (page: Page) =>
  Buffer.from(
    await page.evaluate(() => {
      const el = document.createElement('canvas');
      el.width = el.height = 32;
      el.getContext('2d')!.fillRect(0, 0, 32, 32);
      return el.toDataURL('image/png').split(',')[1]!;
    }),
    'base64',
  );
/** 招募貼文存在 IndexedDB 裡的圖有幾張 */
const pictures = (page: Page) =>
  page.evaluate(async () => {
    const name = 'trpg-toolkit:tool:recruit-post:assets';
    /* 還沒建立的不打開（打開就會建出一個空的） */
    if (!(await indexedDB.databases()).some((d) => d.name === name)) return 0;
    return new Promise<number>((resolve, reject) => {
      const open = indexedDB.open(name);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const count = db.transaction('kv').objectStore('kv').count();
        count.onsuccess = () => {
          db.close();
          resolve(count.result);
        };
      };
    });
  });

test('兩個分頁：還沒存進設定的圖，不會被後開的分頁清掉', async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  await type(other, '第二個分頁');
  await expect(page.getByText(PAUSED)).toBeVisible();
  /* 這個分頁暫停中加了圖：圖在資料庫裡，設定還沒寫進去 */
  await page.getByRole('tab', { name: '畫面', exact: true }).click();
  await page
    .getByRole('tabpanel', { name: '畫面' })
    .locator('input[type="file"][accept="image/*"]')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await png(page) });
  await expect.poll(() => pictures(page)).toBe(1);
  const third = await context.newPage();
  await open(third);
  /* 開頁 5 秒後清沒人用的圖 */
  await third.waitForTimeout(6500);
  expect(await pictures(third)).toBe(1);
  await page.getByRole('button', { name: '改用這個分頁的內容' }).click();
  await expect.poll(() => stored(page)).toContain('a.png');
  await other.close();
  await third.close();
  await page.reload();
  await page.waitForTimeout(6500);
  expect(await pictures(page)).toBe(1);
});

test('網站更新後，舊的頁面要載入的功能不在了：說明並可以重新整理', async ({ page }) => {
  await open(page);
  await type(page, '要留著的');
  await expect.poll(() => stored(page)).toContain('要留著的');
  await page.route(/assets\/.*WorksDialog.*\.js/, (r) => r.fulfill({ status: 404, body: '' }));
  const old = (await page.locator('script[type="module"][src]').first().getAttribute('src')) ?? '';
  /* 重新拿到的頁面用的是新的主程式 */
  await page.route(`**/tools/${TOOL}/`, async (r) => {
    if (r.request().resourceType() === 'document') return r.continue();
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replaceAll(old, '/new.js') });
  });
  await page.getByRole('button', { name: '專案', exact: true }).click();
  await page.getByRole('menuitem', { name: /我的作品/ }).click();
  await expect(
    page.getByText('網站更新了，要重新整理才能用這個功能', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('沒有打開「我的作品」', { exact: true })).toBeVisible();
  await page.unroute(/assets\/.*WorksDialog.*\.js/);
  await page.getByRole('button', { name: '重新整理' }).click();
  await expect(field(page)).toHaveValue('要留著的');
});

test('備份包含自己上傳的字型：清掉再讀回來，字型還在', async ({ page }) => {
  await page.goto('/saves/');
  const seed = () =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const open = indexedDB.open('trpg-toolkit:fonts');
          open.onupgradeneeded = () => open.result.createObjectStore('kv');
          open.onsuccess = () => {
            const tx = open.result.transaction('kv', 'readwrite');
            tx.objectStore('kv').put({ id: 'a', family: '我的字型' }, 'meta:a');
            tx.objectStore('kv').put(new Uint8Array([1, 2, 3]).buffer, 'data:a');
            tx.oncomplete = () => {
              open.result.close();
              resolve();
            };
          };
        }),
    );
  await seed();
  await page.reload();
  const row = page.getByRole('listitem').filter({ hasText: '上傳的字型' });
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    row.getByRole('button', { name: /下載備份/ }).click(),
  ]);
  const path = await file.path();
  await row.getByRole('button', { name: /清掉/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '清掉', exact: true }).click();
  await expect(row).toHaveCount(0);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: '讀回備份…' }).click(),
  ]);
  await chooser.setFiles(path);
  await page.getByRole('alertdialog').getByRole('button', { name: '讀回並取代' }).click();
  await expect(row).toBeVisible();
});
