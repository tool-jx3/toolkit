/**
 * 離開頁面時寫 IndexedDB（內部改善，代號 idb，2026-12-09；紀錄 docs/refactor/internal/2026-12-idb.md）：
 * 改了東西之後不等自動存檔，馬上關分頁（跑 beforeunload、pagehide）再開新分頁，或馬上重新整理，資料都在。
 * 這三個工具的自動存檔寫 IndexedDB，離開頁面時改用 `@/core/storage` 的 `idbWriteNow`（一個交易、寫完就 commit）：
 * - tile-map：地圖名稱（平常改了 0.6 秒後存）；圖庫「改了馬上重新整理」在 tile-map.spec.ts；
 * - map-editor：畫一個矩形（平常 2.5 秒後存；beforeunload 時存）；
 * - psd-studio：選取的素材（平常 0.4 秒後存；beforeunload、pagehide 時存）。
 * localStorage 是同步寫入，關分頁不會丟，不在這裡測。
 */
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';
import { roomZip } from '../helpers/psdStudio';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function blockFonts(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

/**
 * 離開的方法。改版前 map-editor 重新整理約 2～3 成丟掉、psd-studio 關分頁約 1～2 成丟掉（紀錄 3.1）。
 * - 關分頁：跑 beforeunload、pagehide（和使用者關分頁相同），等它真的關掉，在同一個瀏覽器環境開新分頁；
 * - 重新整理。
 */
const WAYS = [
  { name: '關分頁', close: true },
  { name: '重新整理', close: false },
] as const;

/** 離開；回傳之後用的分頁（關分頁時是還沒開網址的新分頁，重新整理時是同一頁，錯誤照舊記在原本的清單）與新分頁的錯誤清單 */
async function leave(page: Page, close: boolean): Promise<{ next: Page; errors: string[] }> {
  page.on('dialog', (d) => void d.accept());
  if (!close) {
    await page.reload();
    return { next: page, errors: [] };
  }
  const context = page.context();
  const closed = page.waitForEvent('close');
  await page.close({ runBeforeUnload: true });
  await closed;
  const next = await context.newPage();
  await blockFonts(next);
  return { next, errors: watch(next) };
}

/* ---------- tile-map ---------- */

type TileHook = {
  __tileMap?: {
    useEditor: { getState(): { ready: boolean } };
    useMap: { getState(): { data: { name: string } } };
  };
};

const tileReady = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => (window as unknown as TileHook).__tileMap?.useEditor.getState().ready),
    )
    .toBe(true);

const tileMapName = (page: Page) =>
  page.evaluate(() => (window as unknown as TileHook).__tileMap?.useMap.getState().data.name);

for (const way of WAYS)
  test(`tile-map：改了地圖名稱馬上${way.name}，再開還在`, async ({ page }) => {
    const errors = watch(page);
    await blockFonts(page);
    await page.goto(url('tile-map'));
    await tileReady(page);
    await page.getByTestId('map-name').fill('離開前改的名字');
    expect(await tileMapName(page)).toBe('離開前改的名字');
    /* 不等自動存檔的 0.6 秒 */
    const after = await leave(page, way.close);
    if (way.close) await after.next.goto(url('tile-map'));
    await tileReady(after.next);
    expect(await tileMapName(after.next)).toBe('離開前改的名字');
    expect([...errors, ...after.errors]).toEqual([]);
  });

/* ---------- map-editor ---------- */

type MapHook = {
  __mapEditor?: {
    session: unknown;
    engine: {
      worldToClient(x: number, y: number): { x: number; y: number };
      canvas: { getObjects(): Record<string, unknown>[] };
    };
  };
};

async function mapReady(page: Page) {
  await expect(page.getByTestId('map-editor')).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as MapHook).__mapEditor?.session);
}

const mapNames = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as MapHook)
      .__mapEditor!.engine.canvas.getObjects()
      .filter((o) => o._isMapLayer)
      .map((o) => String(o._layerName)),
  );

async function clickWorld(page: Page, x: number, y: number) {
  const p = await page.evaluate(
    ([wx, wy]) => (window as unknown as MapHook).__mapEditor!.engine.worldToClient(wx, wy),
    [x, y] as const,
  );
  await page.mouse.click(p.x, p.y);
}

for (const way of WAYS)
  test(`map-editor：畫了矩形馬上${way.name}，再開還在`, async ({ page }) => {
    const errors = watch(page);
    await blockFonts(page);
    await page.goto(url('map-editor'));
    await expect(page.getByTestId('map-list')).toBeVisible();
    await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
    const dlg = page.getByTestId('new-map-dialog');
    if (!(await dlg.isVisible())) await page.getByRole('button', { name: '新增地圖' }).click();
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await mapReady(page);
    await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved');
    const mapUrl = page.url();
    await page.locator('[data-testid="tool-rail"] [data-tool="rect"]').click();
    await clickWorld(page, 0, 0);
    await clickWorld(page, 72, 72);
    expect(await mapNames(page)).toEqual(['矩形1']);
    /* 不等自動儲存的 2.5 秒 */
    const after = await leave(page, way.close);
    if (way.close) await after.next.goto(mapUrl);
    await mapReady(after.next);
    expect(await mapNames(after.next)).toEqual(['矩形1']);
    expect([...errors, ...after.errors]).toEqual([]);
  });

/* ---------- psd-studio ---------- */

for (const way of WAYS)
  test(`psd-studio：選了素材馬上${way.name}，再開還原的是新的選取`, async ({ page }) => {
    const errors = watch(page);
    await blockFonts(page);
    await page.goto(url('psd-studio'));
    await expect(
      page.getByRole('heading', { level: 1, name: 'CCFOLIA & 圖片調色工作室' }),
    ).toBeVisible();
    const room = await roomZip();
    await page.getByTestId('file-input').setInputFiles({
      name: 'room.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from(room.zip),
    });
    await expect(page.getByTestId('busy')).toHaveCount(0);
    /* 第一次自動存檔（原 ZIP、圖片、作業）寫好了 */
    await expect(page.getByText(/已自動儲存/).first()).toBeVisible();
    await page.getByTestId('layer-row').filter({ hasText: '艾琳' }).click();
    await expect(page.getByTestId('selected-name')).toHaveText(room.names.icon);
    /* 不等自動存檔的 0.4 秒 */
    const after = await leave(page, way.close);
    if (way.close) await after.next.goto(url('psd-studio'));
    await expect(after.next.getByText('已還原上次的作業（10 個素材）').first()).toBeVisible();
    await expect(after.next.getByTestId('selected-name')).toHaveText(room.names.icon);
    expect([...errors, ...after.errors]).toEqual([]);
  });
