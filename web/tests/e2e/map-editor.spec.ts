/**
 * 地圖編輯器（建置產物 next/map-editor/）的端對端測試：
 * - 一覽：還沒有地圖時打開「新增地圖」、建立、網址、頁面標題、複製、重新命名、匯出／讀取 JSON、刪除；
 * - 舊版存檔的搬移（IndexedDB trpg-mapper）與舊版夾具的對等（同一個範圍的匯出圖與舊版的匯出圖比對）；
 * - 作圖：矩形（點兩下、拖曳）、橢圓（外框、中心）、直線、折線、多邊形、曲線、封閉曲線、圓角、吸附、名稱；
 * - 格子（畫筆、橡皮擦、填滿、同色合併）、地面、牆壁、房間、自訂圖樣、裝飾、手繪、文字、圖片；
 * - 選取：動作列（複製、顯示、鎖定、上下層、刪除、群組、解散、布林運算）、右鍵選單、X／Y、方向鍵、R 旋轉、樣式；
 * - 圖層面板：點選、Ctrl／Shift、改名、顯示、排序、解鎖、新增圖層、不透明度、混合模式；
 * - 匯出：範圍、對話框、PNG（尺寸、像素抽查）、JPEG、SVG、檔名；地圖設定；自動儲存與重新開啟；復原／重做；
 * - 屬性欄的連續修改（2026-12-10）：拖滑桿、色盤按下到放開一步，打字、滑桿上的方向鍵到離開或 Enter 一步（事件晚到、停 1 秒、CPU 降速）；
 * - 1280／390 視覺基準、390 寬沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';
import { waitForFileChooser } from '../helpers/fileChooser';
import { holdKey, undoCount } from '../helpers/holdKey';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const TOOL_URL = `/${outputDir(getTool('map-editor') ?? { id: 'map-editor', status: 'next' })}/`;
const FIX = fileURLToPath(new URL('./fixtures/map-editor/', import.meta.url));

interface LegacyRecord {
  id: string;
  name: string;
  gridType: string;
  data: Record<string, unknown>;
  thumbnail: string | null;
}

const fixture = (name: string): LegacyRecord =>
  JSON.parse(readFileSync(path.join(FIX, `${name}.json`), 'utf8')) as LegacyRecord;

/* ---------- 共用 ---------- */

function watchErrors(page: Page): string[] {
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

/** 開一覽（還沒有地圖時「新增地圖」會自動打開） */
async function openList(page: Page): Promise<string[]> {
  const errors = watchErrors(page);
  await blockFonts(page);
  await page.goto(TOOL_URL);
  await expect(page.getByTestId('map-list')).toBeVisible();
  return errors;
}

/** 舊版的瀏覽器存檔（IndexedDB trpg-mapper v1、maps） */
async function seedLegacy(page: Page, records: LegacyRecord[]) {
  await page.goto('/');
  await page.evaluate(async (recs) => {
    await new Promise<void>((resolve, reject) => {
      const r = indexedDB.open('trpg-mapper', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('maps', { keyPath: 'id' });
      r.onsuccess = () => {
        const tx = r.result.transaction('maps', 'readwrite');
        for (const rec of recs) tx.objectStore('maps').put(rec);
        tx.oncomplete = () => {
          r.result.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      r.onerror = () => reject(r.error);
    });
  }, records);
}

/** 新增地圖並開啟；回傳 id */
async function createMap(
  page: Page,
  opts: {
    kind?: '方格' | '六角格';
    orientation?: '平頂' | '尖頂';
    fit?: boolean;
    name?: string;
  } = {},
): Promise<string> {
  const dlg = page.getByTestId('new-map-dialog');
  /* 還沒有地圖時，清單讀完會自動打開對話框（和清單同一次畫面更新）；
     讀完之前就判斷的話，對話框會在按「新增地圖」前一刻蓋上來擋住按鈕 */
  await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
  if (!(await dlg.isVisible())) await page.getByRole('button', { name: '新增地圖' }).click();
  await expect(dlg).toBeVisible();
  if (opts.kind) await dlg.getByRole('radio', { name: opts.kind }).click();
  if (opts.orientation) await dlg.getByRole('radio', { name: opts.orientation }).click();
  if (opts.fit) await dlg.getByRole('switch').click();
  if (opts.name !== undefined) await dlg.getByRole('textbox').fill(opts.name);
  await page.getByRole('button', { name: '建立並開啟' }).click();
  await ready(page);
  return new URL(page.url()).searchParams.get('id') ?? '';
}

/** 編輯畫面讀取完成 */
async function ready(page: Page) {
  await expect(page.getByTestId('map-editor')).toBeVisible();
  await page.waitForFunction(
    () => !!(window as unknown as { __mapEditor?: { session: unknown } }).__mapEditor?.session,
  );
}

type Obj = {
  type: string;
  name: string;
  left: number;
  top: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
};

/** 畫布上的圖層物件（由下而上） */
async function objects(page: Page): Promise<Obj[]> {
  return page.evaluate(() => {
    const e = (
      window as unknown as { __mapEditor: { engine: { canvas: { getObjects(): unknown[] } } } }
    ).__mapEditor.engine;
    return (e.canvas.getObjects() as Record<string, unknown>[])
      .filter((o) => o._isMapLayer)
      .map((o) => {
        const c = (o as { getCenterPoint(): { x: number; y: number } }).getCenterPoint();
        return {
          type: String(o.type),
          name: String(o._layerName),
          left: Number(o.left),
          top: Number(o.top),
          w: Number(o.width) * Math.abs(Number(o.scaleX)),
          h: Number(o.height) * Math.abs(Number(o.scaleY)),
          cx: Math.round(c.x * 100) / 100,
          cy: Math.round(c.y * 100) / 100,
        };
      });
  });
}

const names = async (page: Page) => (await objects(page)).map((o) => o.name);

/** 世界座標 → 視窗座標 */
async function toClient(page: Page, x: number, y: number) {
  return page.evaluate(
    ([wx, wy]) =>
      (
        window as unknown as {
          __mapEditor: {
            engine: { worldToClient(x: number, y: number): { x: number; y: number } };
          };
        }
      ).__mapEditor.engine.worldToClient(wx, wy),
    [x, y] as const,
  );
}

async function clickAt(
  page: Page,
  x: number,
  y: number,
  opts: { button?: 'left' | 'right'; modifiers?: ('Shift' | 'Control')[] } = {},
) {
  const p = await toClient(page, x, y);
  for (const m of opts.modifiers ?? []) await page.keyboard.down(m);
  await page.mouse.click(p.x, p.y, { button: opts.button });
  for (const m of opts.modifiers ?? []) await page.keyboard.up(m);
}

async function moveTo(page: Page, x: number, y: number, steps = 3) {
  const p = await toClient(page, x, y);
  await page.mouse.move(p.x, p.y, { steps });
}

async function dragWorld(page: Page, from: [number, number], to: [number, number], steps = 6) {
  const a = await toClient(page, ...from);
  const b = await toClient(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps });
  await page.mouse.up();
}

const tool = (page: Page, id: string) =>
  page.locator(`[data-testid="tool-rail"] [data-tool="${id}"]`);
const action = (page: Page, id: string) =>
  page.locator(`[data-testid="action-bar"] [data-action="${id}"]`);
const layerRow = (page: Page, name: string) =>
  page.locator('[data-testid="layers-panel"] li[data-layer-id]').filter({
    has: page.locator('[data-testid="layer-name"]', { hasText: new RegExp(`^${name}$`) }),
  });
const statusMsg = (page: Page) => page.getByTestId('status-message');

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

function pngPixels(bytes: Buffer) {
  const chunks = parseChunks(bytes);
  const { width, height, bitDepth, colorType } = readIhdr(chunks);
  const z = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  return { width, height, bitDepth, colorType, data: decodePixels(z, width, height, colorType) };
}

/** 等自動儲存（狀態列「已儲存」） */
async function saved(page: Page) {
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', {
    timeout: 8000,
  });
}

/* ================= 一覽 ================= */

test.describe('地圖一覽', () => {
  test('還沒有地圖：自動打開新增地圖；名稱空白不建立；建立後開啟、網址、標題', async ({ page }) => {
    const errors = await openList(page);
    await expect(page.getByText('還沒有儲存的地圖')).toBeVisible();
    const dlg = page.getByTestId('new-map-dialog');
    await expect(dlg).toBeVisible();
    /* 日期用頁面的時區算（設定是 Asia/Taipei；跑測試的機器可能是 UTC，晚上 8 點後兩邊差一天） */
    const today = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
    });
    await expect(dlg.getByRole('textbox')).toHaveValue(`地圖 ${today}`);
    /* 六角格才有方向與對齊網格 */
    await expect(dlg.getByRole('radio', { name: '平頂' })).toHaveCount(0);
    await dlg.getByRole('radio', { name: '六角格' }).click();
    await expect(dlg.getByRole('radio', { name: '平頂' })).toBeChecked();
    await dlg.getByRole('radio', { name: '方格' }).click();
    await dlg.getByRole('textbox').fill('   ');
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await expect(dlg.getByText('請輸入地圖名稱')).toBeVisible();
    await dlg.getByRole('textbox').fill('測試地圖');
    await dlg.getByRole('textbox').press('Enter');
    await ready(page);
    expect(page.url()).toMatch(/\?id=[0-9a-z]+$/);
    await expect(page).toHaveTitle('測試地圖｜地圖編輯器｜TRPG Toolkit');
    await expect(page.getByTestId('map-name')).toHaveText('測試地圖');
    await expect(page.getByTestId('editor-bar')).toContainText('方格');
    /* 頁尾只有靈感來源 */
    const footer = page.locator('footer');
    await expect(footer).toContainText('靈感來源');
    await expect(footer.getByRole('link')).toHaveCount(1);
    await expect(footer.getByRole('link')).toHaveAttribute(
      'href',
      'https://github.com/ihoukentiku/ihoukentiku.github.io',
    );
    /* 新地圖：100%、原點在畫面中央、選取工具 */
    await expect(page.getByTestId('status-zoom')).toHaveText('100%');
    await expect(tool(page, 'select')).toHaveAttribute('aria-pressed', 'true');
    /* 上一頁回到一覽 */
    await page.goBack();
    await expect(page.getByTestId('map-list')).toBeVisible();
    await expect(page.getByTestId('map-card-name')).toHaveText(['測試地圖']);
    await expect(page).toHaveTitle('地圖編輯器｜TRPG Toolkit');
    expect(errors).toEqual([]);
  });

  test('六角格的種類、複製、重新命名、刪除、找不到的 id', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page, { kind: '六角格', orientation: '尖頂', fit: true, name: '尖頂地圖' });
    await expect(page.getByTestId('editor-bar')).toContainText('六角格・尖頂・對齊網格');
    await page.getByRole('button', { name: '地圖一覽' }).click();
    const card = page.getByTestId('map-card').filter({ hasText: '尖頂地圖' });
    await expect(card).toContainText('六角格・尖頂・對齊網格');
    await expect(card).toContainText(/更新：\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}/);
    await card.getByRole('button', { name: '複製' }).click();
    await expect(page.getByTestId('map-card-name')).toHaveText(['尖頂地圖（副本）', '尖頂地圖']);
    const copy = page.getByTestId('map-card').filter({ hasText: '尖頂地圖（副本）' });
    await copy.getByRole('button', { name: '重新命名' }).click();
    await page.getByTestId('rename-input').fill('改名後');
    await page.getByTestId('rename-input').press('Enter');
    await expect(page.getByTestId('map-card-name').first()).toHaveText('改名後');
    await page
      .getByTestId('map-card')
      .filter({ hasText: '改名後' })
      .getByRole('button', { name: '刪除' })
      .click();
    await expect(page.getByRole('alertdialog')).toContainText(
      '要刪除「改名後」嗎？刪除後無法復原。',
    );
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
    await expect(page.getByTestId('map-card-name')).toHaveText(['尖頂地圖']);
    /* 網址的 id 找不到：回到一覽並提示 */
    await page.goto(`${TOOL_URL}?id=nope`);
    await expect(page.getByTestId('map-list')).toBeVisible();
    await expect(page.getByText('找不到這張地圖').first()).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    expect(errors).toEqual([]);
  });

  test('匯出 JSON、讀取 JSON（新版、舊版、專案檔格式、無效的檔案）', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page, { name: 'A/B:C' });
    await tool(page, 'rect').click();
    await clickAt(page, 0, 0);
    await clickAt(page, 144, 72);
    await page.keyboard.press('Control+s');
    await saved(page);
    await page.getByRole('button', { name: '地圖一覽' }).click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('map-card').first().getByRole('button', { name: '匯出 JSON' }).click(),
    ]);
    expect(dl.suggestedFilename()).toBe('A_B_C.json');
    const json = JSON.parse(readFileSync((await dl.path()) as string, 'utf8'));
    expect(json.version).toBe(2);
    expect(json.cellSize).toBe(72);
    expect(json.gridType).toBe('square');
    expect(json.canvas.version).toBe('7.4.0');
    expect(json.canvas.objects).toHaveLength(1);
    expect(json.canvas.objects[0]).toMatchObject({
      type: 'Rect',
      _layerName: '矩形1',
      _isMapLayer: true,
      width: 144,
      height: 72,
    });
    expect(json.layerCounters).toEqual({ 矩形: 1 });
    expect(json.gridDashArray).toEqual([10, 5]);
    /* 讀回來 */
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '讀取 JSON' }).click();
    await (await chooser).setFiles([
      {
        name: '讀回來.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(json)),
      },
      {
        name: '舊版.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(fixture('legacy-hex-flat').data)),
      },
      {
        name: '專案檔.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          JSON.stringify({ format: 'trpg-toolkit-project', tool: 'map-editor', data: json }),
        ),
      },
      { name: '壞掉.json', mimeType: 'application/json', buffer: Buffer.from('{"foo":1}') },
    ]);
    await expect(page.getByText('檔案格式無效').first()).toBeVisible();
    await expect(page.getByTestId('map-card-name')).toHaveCount(4);
    await expect(page.getByTestId('map-card').filter({ hasText: '舊版' })).toContainText(
      '六角格・平頂',
    );
    await page
      .getByTestId('map-card')
      .filter({ hasText: '讀回來' })
      .getByTestId('map-card-name')
      .click();
    await ready(page);
    expect(await objects(page)).toMatchObject([{ type: 'rect', name: '矩形1', cx: 72, cy: 36 }]);
    expect(errors).toEqual([]);
  });
});

/* ================= 舊版存檔 ================= */

test.describe('舊版存檔', () => {
  const LEGACY = ['legacy-square', 'legacy-hex-flat', 'legacy-hex-pointy-fit', 'legacy-blank'];

  test('開頁時搬入舊版的地圖（只搬一次，刪掉後不再搬回）', async ({ page }) => {
    const errors = watchErrors(page);
    await blockFonts(page);
    await seedLegacy(page, LEGACY.map(fixture));
    await page.goto(TOOL_URL);
    await expect(page.getByText('已從舊版搬入 4 張地圖')).toBeVisible();
    await expect(page.getByTestId('map-card')).toHaveCount(4);
    await expect(page.getByTestId('map-card').filter({ hasText: '尖頂對齊' })).toContainText(
      '六角格・尖頂・對齊網格',
    );
    /* 縮圖照舊 */
    await expect(
      page.getByTestId('map-card').filter({ hasText: '方格夾具' }).locator('img'),
    ).toHaveAttribute('src', /^data:image\/png/);
    await page
      .getByTestId('map-card')
      .filter({ hasText: '空白地圖' })
      .getByRole('button', { name: '刪除' })
      .click();
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
    await expect(page.getByTestId('map-card')).toHaveCount(3);
    await page.reload();
    await expect(page.getByTestId('map-card')).toHaveCount(3);
    await expect(page.getByText('已從舊版搬入')).toHaveCount(0);
    /* 舊版的資料不改不刪 */
    const legacyCount = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const r = indexedDB.open('trpg-mapper', 1);
          r.onsuccess = () => {
            const q = r.result.transaction('maps').objectStore('maps').count();
            q.onsuccess = () => resolve(q.result);
          };
        }),
    );
    expect(legacyCount).toBe(4);
    expect(errors).toEqual([]);
  });

  test('方格夾具：物件、名稱、格子圖層；匯出與舊版的匯出圖相同（容許文字與反鋸齒）', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await blockFonts(page);
    const rec = fixture('legacy-square');
    await seedLegacy(page, [rec]);
    await page.goto(TOOL_URL);
    await expect(page.getByTestId('map-card')).toHaveCount(1);
    await page.goto(`${TOOL_URL}?id=${rec.id}`);
    await ready(page);
    expect(await names(page)).toEqual([
      '改名的矩形',
      '橢圓2',
      '直線1',
      '直線2',
      '折線1',
      '折線2',
      '聯集1',
      '曲線1',
      '封閉曲線1',
      '格子1',
      '地面_矩形1',
      '地面_格子1',
      '地面_矩形2',
      '牆_矩形1',
      '牆_折線1',
      '牆_直線1',
      '互斥_房間1',
      '裝飾_床1',
      '裝飾_學校1',
      '裝飾_star1',
      '手繪1',
      '文字1',
      '圖片1',
      '群組1',
    ]);
    await page.waitForTimeout(800);
    const diff = await compareWithLegacy(
      page,
      'legacy-square',
      { x: 0, y: 0, w: 17 * 72, h: 15 * 72 },
      'white',
    );
    expect(diff.size).toEqual([1224, 1080, 1224, 1080]);
    expect(diff.mean).toBeLessThan(0.3);
    expect(diff.bigRatio).toBeLessThan(0.002);
    expect(errors).toEqual([]);
  });

  for (const name of ['legacy-hex-flat', 'legacy-hex-pointy-fit']) {
    test(`${name}：格子的位置與舊版相同`, async ({ page }) => {
      const errors = watchErrors(page);
      await blockFonts(page);
      const rec = fixture(name);
      await seedLegacy(page, [rec]);
      await page.goto(`${TOOL_URL}?id=${rec.id}`);
      await ready(page);
      await page.waitForTimeout(500);
      const diff = await compareWithLegacy(
        page,
        name,
        { x: -50, y: -50, w: 700, h: 600 },
        'transparent',
      );
      expect(diff.mean).toBeLessThan(0.05);
      expect(diff.bigRatio).toBeLessThan(0.0005);
      expect(errors).toEqual([]);
    });
  }
});

/** 新版匯出同一個範圍，與舊版的匯出圖逐像素比較 */
async function compareWithLegacy(
  page: Page,
  name: string,
  rect: { x: number; y: number; w: number; h: number },
  background: 'white' | 'transparent',
) {
  const legacy = `data:image/png;base64,${readFileSync(path.join(FIX, `${name}-region.png`)).toString('base64')}`;
  return page.evaluate(
    async ({ rect, background, legacy }) => {
      const hook = (
        window as unknown as {
          __mapEditor: { exportPng(r: unknown, o: unknown): string };
        }
      ).__mapEditor;
      const mine = hook.exportPng(rect, { scale: 1, background, grid: true });
      const load = (src: string) =>
        new Promise<HTMLImageElement>((res) => {
          const i = new Image();
          i.onload = () => res(i);
          i.src = src;
        });
      const [a, b] = await Promise.all([load(legacy), load(mine)]);
      const W = Math.max(a.width, b.width);
      const H = Math.max(a.height, b.height);
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const x = c.getContext('2d') as CanvasRenderingContext2D;
      x.drawImage(a, 0, 0);
      const da = x.getImageData(0, 0, W, H).data;
      x.clearRect(0, 0, W, H);
      x.drawImage(b, 0, 0);
      const db = x.getImageData(0, 0, W, H).data;
      let sum = 0;
      let big = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(
          Math.abs(da[i] - db[i]),
          Math.abs(da[i + 1] - db[i + 1]),
          Math.abs(da[i + 2] - db[i + 2]),
          Math.abs(da[i + 3] - db[i + 3]),
        );
        sum += d;
        if (d > 64) big++;
      }
      return {
        size: [a.width, a.height, b.width, b.height],
        mean: sum / (W * H),
        bigRatio: big / (W * H),
      };
    },
    { rect, background, legacy },
  );
}

/* ================= 作圖 ================= */

/** 物件的詳細（依名稱） */
async function detail(page: Page, name: string): Promise<Record<string, unknown>> {
  return page.evaluate((n) => {
    const e = (
      window as unknown as {
        __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
      }
    ).__mapEditor.engine;
    const o = e.canvas.getObjects().find((x) => x._layerName === n) as Record<string, unknown> & {
      toObject(p?: string[]): Record<string, unknown>;
      getObjects?: () => Record<string, unknown>[];
    };
    if (!o) return {};
    const out = o.toObject() as Record<string, unknown>;
    out.childCount = o.getObjects ? o.getObjects().length : 0;
    out.cellCount = (o._cellData as Map<string, unknown> | undefined)?.size ?? null;
    out.fillIsPattern = !!(o.fill && typeof o.fill === 'object' && 'source' in (o.fill as object));
    out.strokeIsPattern = !!(
      o.stroke &&
      typeof o.stroke === 'object' &&
      'source' in (o.stroke as object)
    );
    out.hasControlsNow = o.hasControls;
    out.selectableNow = o.selectable;
    return JSON.parse(JSON.stringify(out));
  }, name);
}

async function previewInfo(page: Page) {
  return page.evaluate(() => {
    const e = (
      window as unknown as {
        __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
      }
    ).__mapEditor.engine;
    const p = e.canvas.getObjects().filter((o) => o.isPreview);
    return {
      count: p.length,
      texts: p.filter((o) => typeof o.text === 'string').map((o) => String(o.text)),
    };
  });
}

async function setNumber(page: Page, label: string, value: number | string, scope?: Locator) {
  const box = (scope ?? page).getByRole('spinbutton', { name: label, exact: true }).first();
  await box.fill(String(value));
  await box.press('Enter');
}

test.describe('作圖', () => {
  test('矩形：點兩下、拖曳、吸附、Shift 不吸附、太小不建立、測量顯示、復原／重做', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('r');
    await expect(tool(page, 'rect')).toHaveAttribute('aria-pressed', 'true');
    await clickAt(page, 3, -4);
    await moveTo(page, 140, 70);
    /* 預覽：寬 2 格、高 1 格的寸法線 */
    await expect.poll(async () => (await previewInfo(page)).texts.sort()).toEqual(['1', '2']);
    await clickAt(page, 146, 70);
    expect(await objects(page)).toMatchObject([
      { type: 'rect', name: '矩形1', cx: 72, cy: 36, w: 144, h: 72 },
    ]);
    expect((await previewInfo(page)).count).toBe(0);
    await expect(statusMsg(page)).toHaveText('新增 矩形');
    expect(await detail(page, '矩形1')).toMatchObject({
      fill: 'rgba(74,144,196,1)',
      stroke: 'rgba(0,0,0,1)',
      strokeWidth: 4,
      rx: 0,
      strokeLineJoin: 'miter',
      strokeLineCap: 'butt',
    });
    /* 拖曳 */
    await dragWorld(page, [216, 0], [288, 144]);
    expect((await objects(page))[1]).toMatchObject({
      name: '矩形2',
      cx: 252,
      cy: 72,
      w: 72,
      h: 144,
    });
    /* Shift：不吸附 */
    await page.keyboard.down('Shift');
    await clickAt(page, 5, 150);
    await clickAt(page, 100, 205);
    await page.keyboard.up('Shift');
    const r3 = (await objects(page))[2];
    expect(r3.name).toBe('矩形3');
    expect(Math.abs(r3.w - 95)).toBeLessThan(1.5);
    /* 太小（≤ 2 px）不建立 */
    await clickAt(page, 360, 0);
    await clickAt(page, 360, 0);
    expect(await objects(page)).toHaveLength(3);
    /* 復原、重做 */
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await objects(page)).length).toBe(2);
    await expect(statusMsg(page)).toHaveText('復原：新增 矩形');
    await page.keyboard.press('Control+Shift+z');
    await expect.poll(async () => (await objects(page)).length).toBe(3);
    await page.getByTestId('undo').click();
    await page.getByTestId('undo').click();
    await expect.poll(async () => (await objects(page)).length).toBe(1);
    await page.keyboard.press('Control+y');
    await expect.poll(async () => (await objects(page)).length).toBe(2);
    expect(errors).toEqual([]);
  });

  test('橢圓（外框、中心→半徑）、直線（長度 0 不建立）', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('e');
    await clickAt(page, 0, 0);
    await clickAt(page, 144, 72);
    expect(await detail(page, '橢圓1')).toMatchObject({ type: 'Ellipse', rx: 72, ry: 36 });
    await page.getByRole('radio', { name: '中心→半徑' }).click();
    await clickAt(page, 216, 216);
    await moveTo(page, 250, 216);
    await expect.poll(async () => (await previewInfo(page)).texts).toContain('r 0.5');
    await clickAt(page, 252, 216);
    expect((await objects(page))[1]).toMatchObject({
      name: '橢圓2',
      cx: 216,
      cy: 216,
      w: 72,
      h: 72,
    });
    await page.keyboard.press('l');
    await clickAt(page, 0, 144);
    await moveTo(page, 140, 144);
    await expect.poll(async () => (await previewInfo(page)).texts).toContain('2 格 ∠0°');
    await clickAt(page, 144, 144);
    expect(await detail(page, '直線1')).toMatchObject({
      type: 'Line',
      x1: -72,
      x2: 72,
      y1: 0,
      y2: 0,
    });
    expect((await objects(page))[2]).toMatchObject({ cx: 72, cy: 144 });
    await clickAt(page, 0, 288);
    await clickAt(page, 0, 288);
    expect(await objects(page)).toHaveLength(3);
    expect(errors).toEqual([]);
  });

  test('折線、多邊形（圓角）、曲線、封閉曲線：Enter／確定完成、Esc 取消', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('p');
    await clickAt(page, -288, -216);
    const bar = page.getByTestId('finish-bar');
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('button', { name: '確定' })).toBeDisabled();
    await clickAt(page, -216, -216);
    await clickAt(page, -216, -144);
    await page.keyboard.press('Enter');
    await expect(bar).toHaveCount(0);
    expect(await detail(page, '折線1')).toMatchObject({ type: 'Polyline', fill: '' });
    /* Esc：取消 */
    await clickAt(page, -288, -72);
    await clickAt(page, -216, -72);
    await page.keyboard.press('Escape');
    expect(await objects(page)).toHaveLength(1);
    /* 多邊形：確定按鈕 */
    await page.keyboard.press('g');
    await clickAt(page, -144, -216);
    await clickAt(page, 0, -216);
    await clickAt(page, 0, -72);
    await bar.getByRole('button', { name: '確定' }).click();
    const poly = await detail(page, '多邊形1');
    expect(poly.type).toBe('Polygon');
    expect(poly.points).toHaveLength(3);
    /* 圓角：變成路徑 */
    await setNumber(page, '圓角', 10);
    await clickAt(page, 72, -216);
    await clickAt(page, 216, -216);
    await clickAt(page, 216, -72);
    await page.keyboard.press('Enter');
    const rounded = await detail(page, '多邊形2');
    expect(rounded.type).toBe('Path');
    expect(JSON.stringify(rounded.path)).toContain('"Q"');
    /* 曲線、封閉曲線 */
    await page.keyboard.press('c');
    await clickAt(page, -288, 144);
    await clickAt(page, -216, 72);
    await clickAt(page, -144, 144);
    await page.keyboard.press('Enter');
    expect(await detail(page, '曲線1')).toMatchObject({ type: 'Path', fill: '' });
    await page.keyboard.press('Shift+c');
    await expect(tool(page, 'curve-closed')).toHaveAttribute('aria-pressed', 'true');
    await clickAt(page, 72, 72);
    await clickAt(page, 216, 72);
    await clickAt(page, 144, 216);
    await page.keyboard.press('Enter');
    const closed = await detail(page, '封閉曲線1');
    expect(closed.type).toBe('Path');
    expect(String(closed.fill)).toContain('rgba(74,144,196');
    expect(errors).toEqual([]);
  });
});

/* ================= 格子、地面、牆壁、房間、圖樣、裝飾、手繪、文字、圖片 ================= */

const PNG_FILE = () => readFileSync(path.join(FIX, 'legacy-hex-flat-region.png'));

async function setColor(page: Page, label: string, hex: string) {
  const box = page.getByRole('textbox', { name: label, exact: true }).first();
  await box.fill(hex);
  await box.press('Enter');
}

async function pickOption(page: Page, label: string, option: string) {
  const trigger = page.getByRole('combobox', { name: label, exact: true }).first();
  await trigger.click();
  await page.getByRole('option', { name: option, exact: true }).click();
  /* 選單關掉後，Radix 在之後的 setTimeout 才把焦點還給選單按鈕。沒等它就點畫布的話，
     點擊之後焦點又跳回選單按鈕，接著按的單鍵快捷鍵（例如 R）落在表單控制項上而被略過 */
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(trigger).toBeFocused();
}

test.describe('地圖工具', () => {
  test('格子：畫筆（拖曳、同色合併）、換色、橡皮擦、填滿（範圍外、空的圖層）、新增圖層', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('b');
    await clickAt(page, 36, 36);
    expect(await names(page)).toEqual(['格子1']);
    await dragWorld(page, [36, 108], [180, 108], 8);
    let cell = await detail(page, '格子1');
    expect(cell.cellCount).toBe(4);
    expect(cell.childCount).toBe(1);
    await expect(statusMsg(page)).toHaveText('格子填色');
    await setColor(page, '填色', '#ff0000ff');
    await clickAt(page, 36, 180);
    cell = await detail(page, '格子1');
    expect(cell.cellCount).toBe(5);
    expect(cell.childCount).toBe(2);
    await page.getByRole('radio', { name: '橡皮擦' }).click();
    await clickAt(page, 36, 36);
    expect((await detail(page, '格子1')).cellCount).toBe(4);
    await page.getByRole('radio', { name: '填滿' }).click();
    await clickAt(page, 300, 200);
    await expect(statusMsg(page)).toHaveText('超出格子圖層的範圍');
    /* 外接框是第 0～2 欄、第 1～2 列：第 2 列空的兩格相連 */
    await clickAt(page, 108, 180);
    await expect(statusMsg(page)).toHaveText('填滿（2 格）');
    expect((await detail(page, '格子1')).cellCount).toBe(6);
    await page.getByRole('button', { name: '新增格子圖層' }).click();
    expect(await names(page)).toEqual(['格子1', '格子2']);
    await clickAt(page, 108, 36);
    await expect(statusMsg(page)).toHaveText('格子圖層是空的');
    /* 存檔後重新開啟：格子由 _cellEntries 重建 */
    await page.keyboard.press('Control+s');
    await saved(page);
    await page.reload();
    await ready(page);
    expect((await detail(page, '格子1')).cellCount).toBe(6);
    expect(errors).toEqual([]);
  });

  test('地面（格子、矩形；疊在地面的最上面）、牆壁（厚度、陰影）、房間（地面＋牆）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'ground').click();
    await clickAt(page, 36, 36);
    expect(await names(page)).toEqual(['地面_格子1']);
    await pickOption(page, '形狀', '矩形');
    await clickAt(page, 0, 72);
    await clickAt(page, 144, 144);
    expect(await detail(page, '地面_矩形1')).toMatchObject({
      fill: '#ffffff',
      strokeWidth: 0,
      _isGroundLayer: true,
    });
    await page.keyboard.press('r');
    await expect(tool(page, 'rect')).toHaveAttribute('aria-pressed', 'true');
    await clickAt(page, -144, -144);
    await clickAt(page, -72, -72);
    await tool(page, 'ground').click();
    await clickAt(page, 0, -144);
    await clickAt(page, 72, -72);
    expect(await names(page)).toEqual(['地面_格子1', '地面_矩形1', '地面_矩形2', '矩形1']);
    /* 牆壁 */
    await tool(page, 'wall').click();
    await setNumber(page, '牆壁厚度', 20);
    await clickAt(page, -216, 0);
    await clickAt(page, -144, 144);
    const wall = await detail(page, '牆_矩形1');
    expect(wall).toMatchObject({
      strokeWidth: 20,
      fill: '',
      stroke: '#000000',
      _isWallLayer: true,
    });
    expect(wall.shadow).toMatchObject({ color: '#0000008c', blur: 8 });
    /* 房間 */
    await tool(page, 'room').click();
    await clickAt(page, 144, 0);
    await clickAt(page, 288, 144);
    const room = await detail(page, '房間_矩形1');
    expect(room).toMatchObject({ type: 'Group', _isRoomGroup: true, childCount: 2 });
    const kids = room.objects as Record<string, unknown>[];
    expect(kids[0]).toMatchObject({ _isRoomGround: true, strokeWidth: 0 });
    expect(kids[1]).toMatchObject({ _isRoomWall: true, strokeWidth: 12, fill: '' });
    expect(errors).toEqual([]);
  });

  test('自訂圖樣：上傳、用在地面（矩形、格子）與牆壁、刪除後選擇改回單色、畫好的物件重新開啟後也不變', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'ground').click();
    await pickOption(page, '形狀', '矩形');
    await expect(page.getByText('沒有內建圖樣。請按「＋」上傳自己的圖片來當圖樣。')).toBeVisible();
    const chooser = page.waitForEvent('filechooser');
    await page.getByTestId('ground-pattern').getByTestId('pattern-add').click();
    await (await chooser).setFiles({ name: '石板.png', mimeType: 'image/png', buffer: PNG_FILE() });
    const tile = page
      .getByTestId('ground-pattern')
      .getByRole('button', { name: '石板', exact: true });
    await expect(tile).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(300);
    await clickAt(page, 0, 0);
    await clickAt(page, 144, 144);
    const g = await detail(page, '地面_矩形1');
    expect(g.fillIsPattern).toBe(true);
    expect((g._patternState as { mode: string }).mode).toBe('pattern');
    expect(g._patternScale).toBe(0.5);
    /* 格子形狀的地面也用這個圖樣 */
    await pickOption(page, '形狀', '格子');
    await clickAt(page, 252, 36);
    const cellFill = async () =>
      ((await detail(page, '地面_格子1')).objects as { fill: unknown }[] | undefined)?.[0]?.fill;
    expect(await cellFill()).toMatchObject({ type: 'pattern' });
    /* 太大的檔案 */
    const big = page.waitForEvent('filechooser');
    await page.getByTestId('ground-pattern').getByTestId('pattern-add').click();
    await (await big).setFiles({
      name: 'big.png',
      mimeType: 'image/png',
      /* 上限 4 MB＝4,000,000 位元組（1 MB＝10⁶；邊界見下一個測試） */
      buffer: Buffer.alloc(4_000_001),
    });
    await expect(statusMsg(page)).toHaveText('檔案太大（上限 4 MB）');
    /* 牆壁也能用 */
    await tool(page, 'wall').click();
    await page
      .getByTestId('wall-pattern')
      .getByRole('button', { name: '石板', exact: true })
      .click();
    await clickAt(page, -216, -144);
    await clickAt(page, -72, 0);
    expect((await detail(page, '牆_矩形1')).strokeIsPattern).toBe(true);
    /* 刪除：確認後選擇改回單色、畫好的物件不變 */
    await page
      .getByTestId('wall-pattern')
      .getByRole('button', { name: '石板', exact: true })
      .hover();
    await page
      .getByTestId('wall-pattern')
      .getByRole('button', { name: '刪除圖樣「石板」' })
      .click();
    await expect(page.getByRole('alertdialog')).toContainText('已經畫好的物件不受影響');
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
    await expect(
      page.getByTestId('wall-pattern').getByRole('button', { name: '單色' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect((await detail(page, '牆_矩形1')).strokeIsPattern).toBe(true);
    expect(await cellFill()).toMatchObject({ type: 'pattern' });
    /* 重新開啟後也不變：圖片存在物件裡（F113；舊版重新開啟時會改成單色） */
    await page.keyboard.press('Control+s');
    await expect(page.getByRole('status').filter({ hasText: /^已儲存$/ })).toBeVisible();
    await page.reload();
    await ready(page);
    const g2 = await detail(page, '地面_矩形1');
    expect(g2.fillIsPattern).toBe(true);
    expect((g2._patternState as { mode: string }).mode).toBe('pattern');
    const w2 = await detail(page, '牆_矩形1');
    expect(w2.strokeIsPattern).toBe(true);
    expect((w2._patternState as { mode: string }).mode).toBe('pattern');
    expect(await cellFill()).toMatchObject({ type: 'pattern' });
    /* 圖樣清單不再列出刪掉的圖樣 */
    await tool(page, 'ground').click();
    await expect(
      page.getByTestId('ground-pattern').getByRole('button', { name: '石板', exact: true }),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('自訂圖樣的大小上限：剛好 4,000,000 位元組照收、多 1 位元組就擋（1 MB＝10⁶；2026-12-10 以前 4 × 1024²）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'ground').click();
    await pickOption(page, '形狀', '矩形');
    const png = PNG_FILE();
    /* PNG 後面補 0 到指定的大小（讀得出圖） */
    const add = async (name: string, size: number) => {
      const chooser = page.waitForEvent('filechooser');
      await page.getByTestId('ground-pattern').getByTestId('pattern-add').click();
      await (await chooser).setFiles({
        name,
        mimeType: 'image/png',
        buffer: Buffer.concat([png, Buffer.alloc(size - png.length)]),
      });
    };
    const tile = (name: string) =>
      page.getByTestId('ground-pattern').getByRole('button', { name, exact: true });
    await add('多一.png', 4_000_001);
    await expect(statusMsg(page)).toHaveText('檔案太大（上限 4 MB）');
    await expect(tile('多一')).toHaveCount(0);
    await add('剛好.png', 4_000_000);
    await expect(tile('剛好')).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });

  test('裝飾：沒選時提示、預覽、放置（大小一格）、R 旋轉、翻轉、改色、大小', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'decor').click();
    await clickAt(page, 36, 36);
    await expect(statusMsg(page)).toHaveText('請選擇裝飾');
    await page.locator('[data-decor="bed"]').click();
    await moveTo(page, 30, 40);
    await expect.poll(async () => (await previewInfo(page)).count).toBeGreaterThan(0);
    await clickAt(page, 36, 36);
    await expect.poll(() => names(page)).toEqual(['裝飾_床1']);
    const bed = (await objects(page))[0];
    expect(bed).toMatchObject({ name: '裝飾_床1', cx: 36, cy: 36 });
    expect(Math.max(bed.w, bed.h)).toBeCloseTo(72, 0);
    await page.keyboard.press('r');
    await expect(page.getByRole('spinbutton', { name: '旋轉', exact: true })).toHaveValue('30');
    await page.getByRole('button', { name: '水平' }).click();
    await clickAt(page, 180, 36);
    await expect.poll(() => names(page)).toContain('裝飾_床2');
    const d2 = await detail(page, '裝飾_床2');
    expect(d2.angle).toBe(30);
    /* 負的縮放：Fabric 換成 flipX（舊版亦同） */
    expect(d2.flipX).toBe(true);
    expect(d2._decorFlipX).toBe(true);
    /* 改色（SVG）、大小 200% */
    await page.locator('[data-decor="jp-school"]').click();
    await setNumber(page, '大小', 200);
    await setColor(page, '填色', '#ff0000ff');
    await clickAt(page, 36, 180);
    /* 放置是非同步的（第一次用的圖章要先載入 SVG） */
    await expect.poll(() => names(page)).toContain('裝飾_學校1');
    const sc = await detail(page, '裝飾_學校1');
    expect(String(sc._decorFill).slice(0, 7)).toBe('#ff0000');
    expect(sc._decorScale).toBe(2);
    expect(errors).toEqual([]);
  });

  test('手繪：畫筆、橡皮擦、手繪圖層', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('d');
    await dragWorld(page, [-100, -100], [100, 50], 12);
    await expect.poll(async () => (await detail(page, '手繪1')).childCount).toBe(1);
    await expect(statusMsg(page)).toHaveText('新增手繪');
    await page.getByRole('radio', { name: '橡皮擦' }).click();
    await dragWorld(page, [-100, 50], [100, -100], 12);
    const layer = await detail(page, '手繪1');
    expect(layer.childCount).toBe(2);
    expect((layer.objects as Record<string, unknown>[])[1].globalCompositeOperation).toBe(
      'destination-out',
    );
    await expect(statusMsg(page)).toHaveText('橡皮擦');
    await page.getByRole('button', { name: '新增手繪圖層' }).click();
    await page.getByRole('radio', { name: '畫筆' }).click();
    await dragWorld(page, [-200, 0], [-150, 100], 8);
    expect(await names(page)).toEqual(['手繪1', '手繪2']);
    expect((await detail(page, '手繪2')).childCount).toBe(1);
    expect(errors).toEqual([]);
  });

  test('文字：新增、Ctrl＋B、空白的文字刪掉；圖片：選檔放在原點', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('t');
    await clickAt(page, 0, 0);
    await page.keyboard.type('地圖');
    await page.keyboard.press('Control+b');
    await page.keyboard.press('Escape');
    const t = await detail(page, '文字1');
    expect(t).toMatchObject({
      type: 'IText',
      text: '地圖',
      fontFamily: 'Noto Sans TC',
      fontSize: 48,
      fontWeight: 'bold',
    });
    await expect(statusMsg(page)).toHaveText('新增 文字');
    /* 點空白處開始輸入、什麼都沒打就離開：刪掉 */
    await clickAt(page, 0, 200);
    await expect.poll(async () => names(page)).toEqual(['文字1', '文字2']);
    await page.keyboard.press('Escape');
    await expect.poll(async () => names(page)).toEqual(['文字1']);
    /* 圖片 */
    await page.keyboard.press('Escape');
    const chooser = await waitForFileChooser(page, () => page.keyboard.press('i'));
    await chooser.setFiles({ name: 'map.png', mimeType: 'image/png', buffer: PNG_FILE() });
    await expect.poll(async () => names(page)).toEqual(['文字1', '圖片1']);
    const img = await detail(page, '圖片1');
    expect(img).toMatchObject({
      type: 'Image',
      left: 0,
      top: 0,
      originX: 'left',
      originY: 'top',
      width: 700,
      height: 600,
    });
    expect(errors).toEqual([]);
  });
});

/* ================= 選取、動作列、圖層 ================= */

async function drawRect(page: Page, a: [number, number], b: [number, number]) {
  await page.keyboard.press('Escape');
  await tool(page, 'rect').click();
  await clickAt(page, ...a);
  await clickAt(page, ...b);
}

async function selectedNames(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const e = (
      window as unknown as {
        __mapEditor: { engine: { canvas: { getActiveObjects(): Record<string, unknown>[] } } };
      }
    ).__mapEditor.engine;
    return e.canvas.getActiveObjects().map((o) => String(o._layerName));
  });
}

test.describe('選取與圖層', () => {
  test('選取資訊、X／Y、方向鍵、R 旋轉、填色與描邊、線型、陰影、不透明度、混合模式', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [144, 72]);
    await page.keyboard.press('v');
    await expect(page.getByTestId('sel-none')).toHaveText('請選取物件');
    await clickAt(page, 72, 36);
    const panel = page.getByTestId('select-panel');
    await expect(panel).toContainText('矩形1');
    await expect(panel.getByRole('spinbutton', { name: 'X', exact: true })).toHaveValue('-2');
    await expect(panel).toContainText('144');
    await expect(page.getByTestId('action-bar')).toBeVisible();
    await setNumber(page, 'X', 100, panel);
    await expect.poll(async () => (await objects(page))[0].cx).toBe(174);
    await expect(statusMsg(page)).toHaveText('變更 矩形1 的 X');
    /* 欄位還有焦點時方向鍵給欄位；離開欄位後才是微調 */
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    await expect.poll(async () => (await objects(page))[0]).toMatchObject({ cx: 175, cy: 46 });
    await page.keyboard.press('r');
    expect((await detail(page, '矩形1')).angle).toBe(30);
    await page.keyboard.press('Shift+r');
    expect((await detail(page, '矩形1')).angle).toBe(0);
    /*
     * 按住方向鍵（CDP 帶按鍵時間每 33 ms 一下；每一下過 0.6 秒才送到＝按鍵排隊、處理得晚，停 0.5 秒的計時器先跑、已經記了一步）：
     * 照按鍵的時間併成一步復原（改寫那一步；2026-12-09）
     */
    const n = await holdKey(page, 'ArrowRight', { gapMs: 600 });
    await expect.poll(async () => (await objects(page))[0]).toMatchObject({ cx: 175 + n, cy: 46 });
    expect(await undoCount(page, async () => (await objects(page))[0].cx === 175)).toBe(1);
    expect((await objects(page))[0]).toMatchObject({ cx: 175, cy: 46 });
    expect((await detail(page, '矩形1')).angle).toBe(0);
    /* 復原會重建畫布（取消選取）：再選一次 */
    await clickAt(page, 175, 46);
    await expect(panel).toContainText('矩形1');
    /* 樣式：填色、描邊、線寬、線型 */
    await setColor(page, '填色', '#00ff00');
    await setNumber(page, '線寬', 8, panel);
    await pickOption(page, '線型', '虛線');
    const r = await detail(page, '矩形1');
    expect(r).toMatchObject({ fill: 'rgba(0,255,0,1)', strokeWidth: 8, strokeDashArray: [40, 24] });
    /* 陰影 */
    await panel.getByRole('button', { name: '陰影' }).click();
    await panel.getByRole('switch', { name: '加上陰影' }).click();
    expect((await detail(page, '矩形1')).shadow).toMatchObject({ color: '#0000008c', blur: 8 });
    /* 不透明度、混合模式（圖層面板） */
    const layers = page.getByTestId('layers-panel');
    await setNumber(page, '不透明度', 50, layers);
    await pickOption(page, '混合模式', '色彩增值');
    expect(await detail(page, '矩形1')).toMatchObject({
      opacity: 0.5,
      globalCompositeOperation: 'multiply',
    });
    /* 存檔後重新開啟：樣式保留 */
    await page.keyboard.press('Control+s');
    await saved(page);
    await page.reload();
    await ready(page);
    expect(await detail(page, '矩形1')).toMatchObject({
      opacity: 0.5,
      globalCompositeOperation: 'multiply',
      strokeDashArray: [40, 24],
    });
    expect(errors).toEqual([]);
  });

  test('動作列：複製、隱藏、鎖定、上下層、刪除；群組、解散；布林運算', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [144, 144]);
    await drawRect(page, [72, 72], [216, 216]);
    await page.keyboard.press('v');
    await clickAt(page, 20, 20);
    await action(page, 'duplicate').click();
    expect(await names(page)).toEqual(['矩形1', '矩形1 副本1', '矩形2']);
    expect((await objects(page))[1]).toMatchObject({ cx: 108, cy: 108 });
    expect(await selectedNames(page)).toEqual(['矩形1 副本1']);
    await expect(statusMsg(page)).toHaveText('複製');
    /* 隱藏：取消選取 */
    await action(page, 'visibility').click();
    expect((await detail(page, '矩形1 副本1')).visible).toBe(false);
    expect(await selectedNames(page)).toEqual([]);
    /* 鎖定：沒有控制點；圖層面板的鎖頭解除 */
    await layerRow(page, '矩形2').click();
    await action(page, 'lock').click();
    expect(await detail(page, '矩形2')).toMatchObject({ lockMovementX: true, hasControls: false });
    await layerRow(page, '矩形2').getByTestId('layer-lock').click();
    expect(await detail(page, '矩形2')).toMatchObject({ lockMovementX: false, hasControls: true });
    await expect(statusMsg(page)).toHaveText('解除鎖定 矩形2');
    /* 上下層 */
    await layerRow(page, '矩形1').click();
    await action(page, 'front').click();
    expect(await names(page)).toEqual(['矩形1 副本1', '矩形2', '矩形1']);
    await action(page, 'back').click();
    expect(await names(page)).toEqual(['矩形1', '矩形1 副本1', '矩形2']);
    /* 刪除 */
    await layerRow(page, '矩形1 副本1').click();
    await page.keyboard.press('Delete');
    expect(await names(page)).toEqual(['矩形1', '矩形2']);
    await expect(statusMsg(page)).toHaveText('刪除 矩形1 副本1');
    /* 群組：Ctrl＋G 只選一個時提示 */
    await layerRow(page, '矩形1').click();
    await page.keyboard.press('Control+g');
    await expect(statusMsg(page)).toHaveText('請選取 2 個以上');
    await page.keyboard.press('Control+Shift+g');
    await expect(statusMsg(page)).toHaveText('請選取群組');
    await layerRow(page, '矩形2').click({ modifiers: ['Control'] });
    expect((await selectedNames(page)).sort()).toEqual(['矩形1', '矩形2']);
    await expect(
      page.locator('[data-testid="action-bar"] [data-action="bool-union"]'),
    ).toBeVisible();
    await action(page, 'group').click();
    expect(await names(page)).toEqual(['群組1']);
    expect((await detail(page, '群組1')).childCount).toBe(2);
    await action(page, 'ungroup').click();
    expect(await names(page)).toEqual(['矩形1', '矩形2']);
    expect((await objects(page))[0]).toMatchObject({ cx: 72, cy: 72 });
    /* 布林運算：聯集 → 一個路徑（第一個的樣式、位置） */
    await action(page, 'bool-union').click();
    expect(await names(page)).toEqual(['聯集1']);
    const u = await detail(page, '聯集1');
    expect(u).toMatchObject({ type: 'Path', fillRule: 'evenodd', fill: 'rgba(74,144,196,1)' });
    await expect(statusMsg(page)).toHaveText('布林運算：聯集');
    expect(errors).toEqual([]);
  });

  test('布林運算：差集、房間、不同類不能運算；格子圖層不能群組', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'room').click();
    await clickAt(page, 0, 0);
    await clickAt(page, 144, 144);
    await clickAt(page, 72, 72);
    await clickAt(page, 216, 216);
    await page.keyboard.press('v');
    await clickAt(page, 20, 20);
    await clickAt(page, 200, 200, { modifiers: ['Shift'] });
    await action(page, 'bool-xor').click();
    expect(await names(page)).toEqual(['互斥_房間1']);
    expect(await detail(page, '互斥_房間1')).toMatchObject({ _isRoomGroup: true, childCount: 2 });
    await expect(statusMsg(page)).toHaveText('房間布林運算：互斥');
    /* 一般圖形＋房間：不同類，沒有布林運算列 */
    await drawRect(page, [-216, -216], [-72, -72]);
    await page.keyboard.press('v');
    await clickAt(page, -144, -144);
    await clickAt(page, 20, 20, { modifiers: ['Shift'] });
    expect((await selectedNames(page)).length).toBe(2);
    await expect(action(page, 'group')).toBeVisible();
    await expect(page.locator('[data-action="bool-union"]')).toHaveCount(0);
    /* 差集：第一個減掉其餘 */
    await drawRect(page, [-216, 72], [-72, 216]);
    await drawRect(page, [-144, 72], [0, 216]);
    await page.keyboard.press('v');
    await clickAt(page, -200, 144);
    await clickAt(page, -20, 144, { modifiers: ['Shift'] });
    await action(page, 'bool-difference').click();
    const d = (await objects(page)).find((o) => o.name === '差集1');
    expect(d).toMatchObject({ type: 'path', w: 72, h: 144, cx: -180, cy: 144 });
    /* 格子圖層不能群組 */
    await page.keyboard.press('b');
    await clickAt(page, 252, -180);
    await page.keyboard.press('v');
    await layerRow(page, '格子1').click();
    await layerRow(page, '差集1').click({ modifiers: ['Control'] });
    await page.keyboard.press('Control+g');
    await expect(statusMsg(page)).toHaveText('格子／手繪圖層無法群組');
    expect(errors).toEqual([]);
  });

  test('右鍵選單、圖層面板（Shift 範圍、改名、顯示、拖曳排序、鍵盤、新增圖層、空白處取消）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [72, 72]);
    await drawRect(page, [144, 0], [216, 72]);
    await drawRect(page, [0, 144], [72, 216]);
    await page.keyboard.press('v');
    /* 空白處按右鍵：沒有選單 */
    await clickAt(page, -200, -200, { button: 'right' });
    await expect(page.getByTestId('context-menu')).toHaveCount(0);
    await clickAt(page, 36, 36, { button: 'right' });
    const menu = page.getByTestId('context-menu');
    await expect(menu.getByRole('menuitem')).toHaveText([
      '重新命名',
      '複製',
      '移到最上層',
      '移到最下層',
      '鎖定',
      '刪除',
    ]);
    await menu.getByRole('menuitem', { name: '重新命名' }).click();
    const input = page.getByTestId('layer-rename');
    await expect(input).toBeFocused();
    await input.fill('房子');
    await input.press('Enter');
    expect(await names(page)).toEqual(['房子', '矩形2', '矩形3']);
    await expect(statusMsg(page)).toHaveText('重新命名：矩形1 → 房子');
    /* 右鍵選單的複製：半格、原物件的上一層 */
    await clickAt(page, 36, 36, { button: 'right' });
    await menu.getByRole('menuitem', { name: '複製' }).click();
    expect(await names(page)).toEqual(['房子', '房子 副本1', '矩形2', '矩形3']);
    /* 圖層面板：最上面的列是最上層 */
    const rows = page.locator('[data-testid="layers-panel"] [data-testid="layer-name"]');
    await expect(rows).toHaveText(['矩形3', '矩形2', '房子 副本1', '房子']);
    await layerRow(page, '矩形3').click();
    await layerRow(page, '房子 副本1').click({ modifiers: ['Shift'] });
    expect((await selectedNames(page)).sort()).toEqual(['房子 副本1', '矩形2', '矩形3']);
    /* 連點兩下改名、Esc 還原 */
    await layerRow(page, '矩形2').locator('[data-testid="layer-name"]').dblclick();
    await page.getByTestId('layer-rename').fill('不要');
    await page.getByTestId('layer-rename').press('Escape');
    await expect(rows).toHaveText(['矩形3', '矩形2', '房子 副本1', '房子']);
    /* 顯示／隱藏 */
    await layerRow(page, '矩形2').getByTestId('layer-eye').click();
    expect((await detail(page, '矩形2')).visible).toBe(false);
    await expect(statusMsg(page)).toHaveText('隱藏 矩形2');
    await layerRow(page, '矩形2').getByTestId('layer-eye').click();
    /* 拖曳排序：最下層拖到最上面 */
    const from = layerRow(page, '房子').locator('[data-drag-handle]');
    const to = layerRow(page, '矩形3');
    const fb = await from.boundingBox();
    const tb = await to.boundingBox();
    if (!fb || !tb) throw new Error('no box');
    await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2);
    await page.mouse.down();
    await page.mouse.move(tb.x + 20, tb.y + 4, { steps: 8 });
    await page.mouse.up();
    await expect(rows).toHaveText(['房子', '矩形3', '矩形2', '房子 副本1']);
    await expect(statusMsg(page)).toHaveText('調整圖層順序');
    /* 鍵盤：↓ 選下一列、Alt＋↓ 往下移 */
    await layerRow(page, '房子').click();
    await layerRow(page, '房子').focus();
    await page.keyboard.press('ArrowDown');
    expect(await selectedNames(page)).toEqual(['矩形3']);
    await page.keyboard.press('Alt+ArrowDown');
    await expect(rows).toHaveText(['房子', '矩形2', '矩形3', '房子 副本1']);
    /* 新增圖層、點清單的空白處取消選取 */
    await page.getByTestId('layer-add').click();
    await expect(rows.first()).toHaveText('圖層1');
    await page.mouse.click(
      ...(await (async () => {
        const b = await page.getByTestId('layer-list').boundingBox();
        if (!b) throw new Error('no list');
        return [b.x + 20, b.y + b.height + 30] as [number, number];
      })()),
    );
    expect(await selectedNames(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('格子圖層：方向鍵整格移動、複製整格錯開；手繪圖層不能解散', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('b');
    await clickAt(page, 36, 36);
    await clickAt(page, 108, 36);
    await page.keyboard.press('v');
    await layerRow(page, '格子1').click();
    await page.keyboard.press('ArrowRight');
    const cells = async () =>
      page.evaluate(() => {
        const e = (
          window as unknown as {
            __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
          }
        ).__mapEditor.engine;
        const o = e.canvas.getObjects().find((x) => x._layerName === '格子1') as Record<
          string,
          unknown
        >;
        return [...(o._cellData as Map<string, { col: number; row: number }>).values()]
          .map((c) => `${c.col},${c.row}`)
          .sort();
      });
    expect(await cells()).toEqual(['1,0', '2,0']);
    await action(page, 'duplicate').click();
    const copy = await page.evaluate(() => {
      const e = (
        window as unknown as {
          __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
        }
      ).__mapEditor.engine;
      const o = e.canvas.getObjects().find((x) => x._layerName === '格子1 副本1') as Record<
        string,
        unknown
      >;
      return [...(o._cellData as Map<string, { col: number; row: number }>).values()]
        .map((c) => `${c.col},${c.row}`)
        .sort();
    });
    expect(copy).toEqual(['2,1', '3,1']);
    await page.keyboard.press('d');
    await dragWorld(page, [-100, -100], [-50, -50], 6);
    await page.keyboard.press('v');
    await layerRow(page, '手繪1').click();
    await page.keyboard.press('Control+Shift+g');
    await expect(statusMsg(page)).toHaveText('格子／手繪圖層無法解散');
    expect(errors).toEqual([]);
  });
});

/* ================= 屬性欄的連續修改（F186；2026-12-10 D73） ================= */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 按住拖曳（Playwright 的滑鼠＝CDP，每一下都等頁面處理完）：gapMs＝每一下送完之後過這麼久才送下一下
 * （事件排隊、處理得晚；以前停 0.5 秒就記的計時器會在兩下之間跑完）；pauseAfter 下之後按著不動 pauseMs。
 */
async function slowDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  opts: { steps?: number; gapMs?: number; pauseAfter?: number; pauseMs?: number } = {},
) {
  const { steps = 8, gapMs = 0, pauseAfter = -1, pauseMs = 0 } = opts;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    if (gapMs) await sleep(gapMs);
    await page.mouse.move(
      from.x + ((to.x - from.x) * i) / steps,
      from.y + ((to.y - from.y) * i) / steps,
    );
    if (i === pauseAfter) await sleep(pauseMs);
  }
  await page.mouse.up();
}

/** 矩形1 的某個屬性 */
const rectProp = (page: Page, key: string) =>
  page.evaluate((k) => {
    const e = (
      window as unknown as {
        __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
      }
    ).__mapEditor.engine;
    return e.canvas.getObjects().find((o) => o._layerName === '矩形1')?.[k] ?? null;
  }, key);

/** 畫一個矩形並選取它 */
async function rectForProps(page: Page) {
  await createMap(page);
  await drawRect(page, [0, 0], [144, 72]);
  await page.keyboard.press('v');
  await clickAt(page, 72, 36);
  await expect(page.getByTestId('select-panel')).toContainText('矩形1');
}

const opacityThumb = (page: Page) => page.getByTestId('layers-panel').getByRole('slider');

async function center(loc: Locator) {
  const b = await loc.boundingBox();
  if (!b) throw new Error('看不到元素');
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** 按編輯列的「復原」（焦點在輸入欄時 Ctrl＋Z 是欄位自己的） */
const undoButton = (page: Page) => () => page.getByTestId('undo').click();

test.describe('屬性欄的連續修改（F186、D73）', () => {
  test('拖滑桿、色盤：按下到放開算一步——每一下晚 0.6 秒才送到、中途停 1 秒都一樣；名稱照舊', async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    /* 不透明度的滑桿：每一下晚 0.6 秒才送到（以前停 0.5 秒就記：一下一步，要復原 8 次） */
    const t = await center(opacityThumb(page));
    await slowDrag(page, t, { x: t.x - 120, y: t.y }, { steps: 8, gapMs: 600 });
    expect(await rectProp(page, 'opacity')).toBeLessThan(0.2);
    await expect(statusMsg(page)).toHaveText('變更不透明度');
    expect(await undoCount(page, async () => (await rectProp(page, 'opacity')) === 1)).toBe(1);
    await expect(statusMsg(page)).toHaveText('復原：變更不透明度');
    /* 復原會重建畫布（取消選取）：再選一次；按著不動 1 秒（以前拆成兩步） */
    await clickAt(page, 72, 36);
    await expect(page.getByTestId('select-panel')).toContainText('矩形1');
    await expect(opacityThumb(page)).toHaveAttribute('aria-valuenow', '100');
    const t2 = await center(opacityThumb(page));
    await slowDrag(
      page,
      t2,
      { x: t2.x - 100, y: t2.y },
      { steps: 8, pauseAfter: 4, pauseMs: 1000 },
    );
    expect(await rectProp(page, 'opacity')).toBeLessThan(0.5);
    expect(await undoCount(page, async () => (await rectProp(page, 'opacity')) === 1)).toBe(1);
    /* 填色的色盤（飽和度／亮度平面）：每一下晚 0.6 秒 */
    await clickAt(page, 72, 36);
    const fill0 = await rectProp(page, 'fill');
    await page
      .getByTestId('select-panel')
      .getByRole('button', { name: /^選擇顏色/ })
      .first()
      .click();
    const area = page.getByRole('slider', { name: '飽和度與亮度' });
    const box = await area.boundingBox();
    if (!box) throw new Error('看不到色盤');
    await slowDrag(
      page,
      { x: box.x + 10, y: box.y + 10 },
      { x: box.x + box.width - 10, y: box.y + box.height - 20 },
      { steps: 8, gapMs: 600 },
    );
    await page.keyboard.press('Escape');
    expect(await rectProp(page, 'fill')).not.toBe(fill0);
    await expect(statusMsg(page)).toHaveText('變更填色');
    expect(
      await undoCount(page, async () => (await rectProp(page, 'fill')) === fill0, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    expect(errors).toEqual([]);
  });

  test('還沒放開就按復原：一次回到拖之前，之後的移動與放開不蓋掉；重做回到拖到一半的值', async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    await page
      .getByTestId('select-panel')
      .getByRole('spinbutton', { name: '線寬', exact: true })
      .fill('6');
    await page.keyboard.press('Enter');
    const t = await center(opacityThumb(page));
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    for (let i = 1; i <= 5; i++) {
      await sleep(200);
      await page.mouse.move(t.x - i * 20, t.y);
    }
    const mid = Number(await rectProp(page, 'opacity'));
    expect(mid).toBeLessThan(1);
    await page.keyboard.press('Control+z');
    await expect.poll(() => rectProp(page, 'opacity')).toBe(1);
    /* 線寬那一步還在（復原只退了拖曳） */
    expect(await rectProp(page, 'strokeWidth')).toBe(6);
    /* 放開之前再動幾下、放開：1.4 秒內不透明度一直是 1 */
    for (let i = 6; i <= 8; i++) await page.mouse.move(t.x - i * 20, t.y);
    await page.mouse.up();
    const seen = await page.evaluate(
      () =>
        new Promise<unknown[]>((resolve) => {
          const vals = new Set<unknown>();
          const t0 = performance.now();
          const tick = () => {
            const o = (
              window as unknown as {
                __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
              }
            ).__mapEditor.engine.canvas
              .getObjects()
              .find((x) => x._layerName === '矩形1');
            vals.add(o?.opacity);
            if (performance.now() - t0 < 1400) requestAnimationFrame(tick);
            else resolve([...vals]);
          };
          tick();
        }),
    );
    expect(seen).toEqual([1]);
    await page.getByTestId('redo').click();
    await expect.poll(() => rectProp(page, 'opacity')).toBe(mid);
    /* 再復原兩次：拖曳、線寬，回到原狀 */
    await page.getByTestId('undo').click();
    await expect.poll(() => rectProp(page, 'opacity')).toBe(1);
    await page.getByTestId('undo').click();
    await expect.poll(() => rectProp(page, 'strokeWidth')).toBe(4);
    expect(errors).toEqual([]);
  });

  test('打字中途停、滑桿上按方向鍵：到離開欄位或按 Enter 算一步；開關、選單一下一步', async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    const panel = page.getByTestId('select-panel');
    /* 線寬打「1」停 0.7 秒再打「2」、Enter（以前是 1、12 兩步） */
    await panel.getByRole('spinbutton', { name: '線寬', exact: true }).click();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('1');
    await sleep(700);
    await page.keyboard.type('2');
    expect(await rectProp(page, 'strokeWidth')).toBe(12);
    await page.keyboard.press('Enter');
    await expect(statusMsg(page)).toHaveText('變更線寬');
    expect(
      await undoCount(page, async () => (await rectProp(page, 'strokeWidth')) === 4, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    /* 圓角：打字之後不按 Enter，按 Tab 離開也算一步 */
    await clickAt(page, 72, 36);
    await panel.getByRole('spinbutton', { name: '圓角', exact: true }).click();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('2');
    await sleep(700);
    await page.keyboard.type('0');
    await page.keyboard.press('Tab');
    expect(await rectProp(page, 'rx')).toBe(20);
    await expect(statusMsg(page)).toHaveText('變更圓角');
    expect(
      await undoCount(page, async () => (await rectProp(page, 'rx')) === 0, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    /* 不透明度的滑桿：焦點在滑桿上按住 ← 8 下、每一下晚 0.6 秒才送到，Tab 離開時記一步 */
    await clickAt(page, 72, 36);
    await expect(panel).toContainText('矩形1');
    /* 沒有選取時滑桿停用（拿不到焦點）：等選取資訊跟上再給焦點 */
    await expect(opacityThumb(page)).toHaveAttribute('tabindex', '0');
    await opacityThumb(page).focus();
    await expect(opacityThumb(page)).toBeFocused();
    await holdKey(page, 'ArrowLeft', { n: 8, gapMs: 600 });
    expect(await rectProp(page, 'opacity')).toBeCloseTo(0.92, 5);
    await page.keyboard.press('Tab');
    await expect(statusMsg(page)).toHaveText('變更不透明度');
    expect(
      await undoCount(page, async () => (await rectProp(page, 'opacity')) === 1, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    /* 陰影：開關一下一步、模糊打字到 Enter 一步（以前 0.5 秒內的會併成一步） */
    await clickAt(page, 72, 36);
    await panel.getByRole('button', { name: '陰影' }).click();
    await panel.getByRole('switch', { name: '加上陰影' }).click();
    /* 面板的陰影欄位照選取資訊（下一個畫面才更新）組出新的陰影：開關還沒顯示打開就打字的話，會用舊的「沒有陰影」 */
    await expect(panel.getByRole('switch', { name: '加上陰影' })).toBeChecked();
    await setNumber(page, '模糊', 20, panel);
    expect(await rectProp(page, 'shadow')).toMatchObject({ blur: 20 });
    await page.getByTestId('undo').click();
    await expect
      .poll(async () => (await rectProp(page, 'shadow')) as unknown)
      .toMatchObject({ blur: 8 });
    await page.getByTestId('undo').click();
    await expect.poll(() => rectProp(page, 'shadow')).toBeNull();
    expect(errors).toEqual([]);
  });

  test('點了常用色之後馬上在欄位打字（同一個工作裡，點的手勢還沒結束）：兩步分開', async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    const panel = page.getByTestId('select-panel');
    await panel
      .getByRole('button', { name: /^選擇顏色/ })
      .first()
      .click();
    await expect(page.getByRole('button', { name: '套用 #c0392b' })).toBeVisible();
    /*
     * 按下、放開、click 常用色，接著焦點移到線寬、輸入 9——全部在同一個工作裡（點的手勢要等這個工作之後的計時器才結束）。
     * 以前輸入會併進點色的手勢，一次復原兩個一起退。
     */
    await page.evaluate(() => {
      const sw = document.querySelector<HTMLElement>('[aria-label="套用 #c0392b"]');
      const input = document.querySelector<HTMLInputElement>(
        '[data-testid="select-panel"] input[aria-label="線寬"]',
      );
      if (!sw || !input) throw new Error('找不到常用色或線寬');
      const opts = { bubbles: true, pointerId: 1, isPrimary: true, pointerType: 'mouse' };
      sw.dispatchEvent(new PointerEvent('pointerdown', opts));
      sw.dispatchEvent(new PointerEvent('pointerup', opts));
      sw.click();
      input.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '9');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(await rectProp(page, 'fill')).toBe('rgba(192,57,43,1)');
    expect(await rectProp(page, 'strokeWidth')).toBe(9);
    await page.keyboard.press('Enter');
    await expect(statusMsg(page)).toHaveText('變更線寬');
    await page.getByTestId('undo').click();
    await expect.poll(() => rectProp(page, 'strokeWidth')).toBe(4);
    expect(await rectProp(page, 'fill')).toBe('rgba(192,57,43,1)');
    await page.getByTestId('undo').click();
    await expect.poll(() => rectProp(page, 'fill')).toBe('rgba(74,144,196,1)');
    expect(errors).toEqual([]);
  });

  test('X、Y 欄：在欄裡按住 ↑ 也到 Enter 才記一步（2026-12-10 主控裁定，D74 ⑤）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    const panel = page.getByTestId('select-panel');
    const x = panel.getByRole('spinbutton', { name: 'X', exact: true });
    const left0 = Number(await rectProp(page, 'left'));
    await x.focus();
    /* 按住 ↑ 8 下，每一下晚 0.6 秒才送到（以前每一下確定時各記一步：要復原 8 次） */
    await holdKey(page, 'ArrowUp', { n: 8, gapMs: 600 });
    await expect.poll(async () => Number(await rectProp(page, 'left'))).toBe(left0 + 8);
    await page.keyboard.press('Enter');
    await expect(statusMsg(page)).toHaveText('變更 矩形1 的 X');
    expect(
      await undoCount(page, async () => Number(await rectProp(page, 'left')) === left0, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    /* Y：打字之後按 Tab 離開也是一步（同 F053） */
    await clickAt(page, 72, 36);
    const top0 = Number(await rectProp(page, 'top'));
    const y = panel.getByRole('spinbutton', { name: 'Y', exact: true });
    await y.focus();
    await holdKey(page, 'ArrowDown', { n: 3, gapMs: 600 });
    await page.keyboard.press('Tab');
    await expect(statusMsg(page)).toHaveText('變更 矩形1 的 Y');
    expect(Number(await rectProp(page, 'top'))).toBe(top0 - 3);
    expect(
      await undoCount(page, async () => Number(await rectProp(page, 'top')) === top0, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    expect(errors).toEqual([]);
  });

  test('Esc 關掉調色盤之後馬上按復原：一次回到改色之前（鍵盤、滑鼠）', async ({ page }) => {
    const errors = await openList(page);
    await rectForProps(page);
    const panel = page.getByTestId('select-panel');
    const fill0 = await rectProp(page, 'fill');
    const trigger = panel.getByRole('button', { name: /^選擇顏色/ }).first();
    const area = page.getByRole('slider', { name: '飽和度與亮度' });
    /* 鍵盤：色塊 Enter 打開、平面上按 ← 5 下、Esc 關掉（焦點回到色塊）、馬上 Ctrl＋Z */
    await trigger.focus();
    await page.keyboard.press('Enter');
    await area.focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
    expect(await rectProp(page, 'fill')).not.toBe(fill0);
    await page.keyboard.press('Escape');
    await expect(area).toHaveCount(0);
    await page.keyboard.press('Control+z');
    await expect.poll(() => rectProp(page, 'fill')).toBe(fill0);
    /* 只退了改色（矩形還在），再按一次才退「新增」 */
    expect(await names(page)).toEqual(['矩形1']);
    await expect(page.getByTestId('redo')).toBeEnabled();
    /* 滑鼠：打開、拖平面、Esc、馬上 Ctrl＋Z */
    await clickAt(page, 72, 36);
    await trigger.click();
    const box = await area.boundingBox();
    if (!box) throw new Error('看不到色盤');
    await slowDrag(
      page,
      { x: box.x + 10, y: box.y + 10 },
      { x: box.x + box.width - 10, y: box.y + box.height - 20 },
      { steps: 4, gapMs: 300 },
    );
    expect(await rectProp(page, 'fill')).not.toBe(fill0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+z');
    await expect.poll(() => rectProp(page, 'fill')).toBe(fill0);
    expect(await names(page)).toEqual(['矩形1']);
    expect(errors).toEqual([]);
  });

  /*
   * 單純 CPU 降速時，以前的計時器要看負載才會拆（同一個設定量到 1～10 步，改版前的建置也常常通過），抓不到回歸；
   * 所以降速之外再讓每一下晚 0.6 秒才送到（重畫慢、事件又排隊），改版前一定拆、改版後一步。
   */
  test('CPU 降速 20 倍、每一下晚 0.6 秒才送到時拖滑桿也只記一步', { tag: '@serial' }, async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    const cdp = await page.context().newCDPSession(page);
    const t = await center(opacityThumb(page));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 });
    try {
      await slowDrag(page, t, { x: t.x - 120, y: t.y }, { steps: 8, gapMs: 600 });
    } finally {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await cdp.detach();
    }
    expect(await rectProp(page, 'opacity')).toBeLessThan(0.2);
    expect(await undoCount(page, async () => (await rectProp(page, 'opacity')) === 1)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('拖到一半有別的步驟插進來：同一次按住的後半段照樣放開才記（不變成鍵盤的手勢）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await rectForProps(page);
    const hist = () =>
      page.evaluate(() => {
        const h = (
          window as unknown as {
            __mapEditor: { engine: { history: { size: number; gestureKind: string | null } } };
          }
        ).__mapEditor.engine.history;
        return { size: h.size, kind: h.gestureKind };
      });
    const before = await hist();
    const t = await center(opacityThumb(page));
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    for (let i = 1; i <= 3; i++) await page.mouse.move(t.x - i * 20, t.y);
    /* 按著的時候插進一步：開著的手勢先記下來 */
    await page.evaluate(() =>
      (
        window as unknown as { __mapEditor: { engine: { push(name: string): void } } }
      ).__mapEditor.engine.push('其他步驟'),
    );
    expect(await hist()).toEqual({ size: before.size + 2, kind: null });
    /* 後半段：還是按下的手勢（焦點在滑桿上，以前會變成鍵盤的手勢、要離開滑桿才記） */
    for (let i = 4; i <= 6; i++) await page.mouse.move(t.x - i * 20, t.y);
    expect(await hist()).toEqual({ size: before.size + 2, kind: 'pointer' });
    const end = Number(await rectProp(page, 'opacity'));
    await page.mouse.up();
    await expect.poll(hist).toEqual({ size: before.size + 3, kind: null });
    await expect(statusMsg(page)).toHaveText('變更不透明度');
    await expect(opacityThumb(page)).toBeFocused();
    /* 復原：後半段、插進來的那一步、前半段，一次一步 */
    await page.keyboard.press('Control+z');
    await expect(statusMsg(page)).toHaveText('復原：變更不透明度');
    expect(Number(await rectProp(page, 'opacity'))).toBeGreaterThan(end);
    expect(errors).toEqual([]);
  });

  test('觸控按著滑桿時用滑鼠點另一個物件，之後繼續拖：放開手指時才記一步', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
      locale: 'zh-TW',
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [144, 72]);
    await drawRect(page, [0, 144], [144, 216]);
    await page.keyboard.press('v');
    await clickAt(page, 72, 36);
    await expect(page.getByTestId('select-panel')).toContainText('矩形1');
    const opacity = (name: string) =>
      page.evaluate((n) => {
        const e = (
          window as unknown as {
            __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
          }
        ).__mapEditor.engine;
        return Number(e.canvas.getObjects().find((o) => o._layerName === n)?.opacity);
      }, name);
    const cdp = await context.newCDPSession(page);
    const t = await center(opacityThumb(page));
    const touchAt = (x: number) => [{ x, y: t.y, id: 7 }];
    /* 每一下晚 0.6 秒才送到（以前停 0.5 秒就記：一下一步） */
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touchAt(t.x) });
    for (let i = 1; i <= 3; i++) {
      await sleep(600);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: touchAt(t.x - i * 20),
      });
    }
    expect(await opacity('矩形1')).toBeLessThan(1);
    /* 手指還按著：滑鼠點矩形2（選取換成矩形2，放開滑鼠不結束手指的手勢） */
    await clickAt(page, 72, 180);
    await expect(page.getByTestId('select-panel')).toContainText('矩形2');
    for (let i = 4; i <= 6; i++) {
      await sleep(600);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: touchAt(t.x - i * 20),
      });
    }
    await expect.poll(() => opacity('矩形2')).toBeLessThan(1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(statusMsg(page)).toHaveText('變更不透明度');
    /* 一次復原：兩個矩形都回到 1 */
    await page.getByTestId('undo').click();
    await expect.poll(async () => [await opacity('矩形1'), await opacity('矩形2')]).toEqual([1, 1]);
    expect(await names(page)).toEqual(['矩形1', '矩形2']);
    expect(errors).toEqual([]);
    await context.close();
  });

  test('鍵盤切換轉角、吸管取色：一下一步、名稱照舊', async ({ page }) => {
    /* 無頭瀏覽器沒有 EyeDropper：假的，0.3 秒後回傳紅色（按下的手勢已經結束之後才改色） */
    await page.addInitScript(() => {
      (window as unknown as { EyeDropper: unknown }).EyeDropper = class {
        open() {
          return new Promise((resolve) => setTimeout(() => resolve({ sRGBHex: '#ff0000' }), 300));
        }
      };
    });
    const errors = await openList(page);
    await rectForProps(page);
    const panel = page.getByTestId('select-panel');
    const size = () =>
      page.evaluate(
        () =>
          (window as unknown as { __mapEditor: { engine: { history: { size: number } } } })
            .__mapEditor.engine.history.size,
      );
    /* 轉角：選單用鍵盤打開、↓、Enter（尖角 → 圓角 → 斜角），連著兩次各一步，選了就記（以前停 0.5 秒才記） */
    const join = panel.getByRole('combobox', { name: '轉角', exact: true });
    for (const [want, label] of [
      ['round', '圓角'],
      ['bevel', '斜角'],
    ]) {
      await join.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('listbox')).toBeVisible();
      /* Radix 打開後在下一個畫面才把焦點放到選著的選項：放好之前按 ↓ 會落空 */
      await expect(page.getByRole('option', { selected: true })).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { name: label, exact: true })).toBeFocused();
      const n = await size();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      expect(await rectProp(page, 'strokeLineJoin')).toBe(want);
      expect(await size()).toBe(n + 1);
      await expect(statusMsg(page)).toHaveText('變更轉角');
    }
    await expect(join).toBeFocused();
    await page.keyboard.press('Control+z');
    await expect.poll(() => rectProp(page, 'strokeLineJoin')).toBe('round');
    await expect(statusMsg(page)).toHaveText('復原：變更轉角');
    await page.keyboard.press('Control+z');
    await expect.poll(() => rectProp(page, 'strokeLineJoin')).toBe('miter');
    /* 吸管：取到的顏色一下一步「變更填色」，不留著開著的手勢 */
    await clickAt(page, 72, 36);
    const fill0 = await rectProp(page, 'fill');
    await panel
      .getByRole('button', { name: /^選擇顏色/ })
      .first()
      .click();
    const n0 = await size();
    await page.getByRole('button', { name: '從畫面取色' }).click();
    await expect.poll(() => rectProp(page, 'fill')).toBe('rgba(255,0,0,1)');
    expect(await size()).toBe(n0 + 1);
    await expect(statusMsg(page)).toHaveText('變更填色');
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __mapEditor: { engine: { history: { gestureKind: unknown } } } })
            .__mapEditor.engine.history.gestureKind,
      ),
    ).toBeNull();
    await page.keyboard.press('Escape');
    expect(
      await undoCount(page, async () => (await rectProp(page, 'fill')) === fill0, {
        undo: undoButton(page),
      }),
    ).toBe(1);
    expect(errors).toEqual([]);
  });
});

/* ================= 匯出、地圖設定、儲存、檢視、快捷鍵、版面 ================= */

async function pickExportRegion(page: Page, a: [number, number], b: [number, number]) {
  await page.getByTestId('export-start').click();
  await expect(page.getByTestId('export-banner')).toBeVisible();
  await clickAt(page, ...a);
  await clickAt(page, ...b);
  await expect(page.getByTestId('export-dialog')).toBeVisible();
}

async function download(page: Page) {
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-download').click(),
  ]);
  return { name: dl.suggestedFilename(), bytes: readFileSync((await dl.path()) as string) };
}

const px = (img: ReturnType<typeof pngPixels>, x: number, y: number) =>
  Array.from(img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4));

test.describe('匯出', () => {
  test('選範圍、對話框、PNG（尺寸、像素）、JPEG（白底）、SVG（不含網格）、檔名、連結', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [144, 144]);
    /* 太小的範圍取消 */
    await page.getByTestId('export-start').click();
    await clickAt(page, 0, 0);
    await clickAt(page, 2, 2);
    await expect(page.getByTestId('export-dialog')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('export-banner')).toHaveCount(0);
    await pickExportRegion(page, [-72, -72], [216, 216]);
    const dlg = page.getByTestId('export-dialog');
    await expect(page.getByTestId('export-info')).toHaveText('4.0 × 4.0 格（內部：288 × 288 px）');
    await expect(page.getByTestId('export-size')).toHaveText('輸出尺寸：288 × 288 px');
    await expect(page.getByTestId('export-preview')).toBeVisible();
    await expect(dlg.getByRole('link', { name: '製作座標網格（方格）' })).toHaveAttribute(
      'href',
      `../../${outputDir(getTool('grid-maker') ?? { id: 'grid-maker', status: 'next' })}/`,
    );
    await expect(dlg.getByRole('link', { name: '製作量尺（方格）' })).toHaveAttribute(
      'href',
      `../../${outputDir(getTool('range-ruler') ?? { id: 'range-ruler', status: 'next' })}/`,
    );
    await setNumber(page, '每格解析度', 36, dlg);
    await expect(page.getByTestId('export-size')).toHaveText('輸出尺寸：144 × 144 px');
    const png = await download(page);
    expect(png.name).toBe('trpg-map_4x4.png');
    const img = pngPixels(png.bytes);
    expect([img.width, img.height]).toEqual([144, 144]);
    /* 矩形的填色（世界座標 48, 48）；範圍內沒有物件的地方透明 */
    expect(px(img, 60, 60)).toEqual([74, 144, 196, 255]);
    expect(px(img, 20, 20)[3]).toBe(0);
    /* 網格：方格的線在 36 px 的倍數上（虛線：同一條線上有畫、有空） */
    const column = Array.from({ length: 30 }, (_, y) => px(img, 36, y)[3]);
    expect(Math.max(...column)).toBeGreaterThan(0);
    expect(Math.min(...column)).toBe(0);
    await expect(page.getByTestId('export-dialog')).toHaveCount(0);
    /* JPEG：背景固定白色 */
    await pickExportRegion(page, [-72, -72], [216, 216]);
    await dlg.getByRole('radio', { name: 'JPEG' }).click();
    await expect(dlg.getByRole('radio', { name: '透明' })).toBeDisabled();
    const jpg = await download(page);
    expect(jpg.name).toBe('trpg-map_4x4.jpg');
    expect([jpg.bytes[0], jpg.bytes[1]]).toEqual([0xff, 0xd8]);
    /* SVG */
    await pickExportRegion(page, [-72, -72], [216, 216]);
    await dlg.getByRole('radio', { name: 'SVG' }).click();
    await expect(dlg.getByRole('switch', { name: '含網格' })).toBeDisabled();
    const svg = await download(page);
    expect(svg.name).toBe('trpg-map_4x4.svg');
    const text = svg.bytes.toString('utf8');
    expect(text).toContain('<svg');
    expect(text).toContain('viewBox="-72 -72 288 288"');
    expect(text).toContain('<rect');
    expect(errors).toEqual([]);
  });

  test('六角格的檔名（平頂：0.5 格）', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page, { kind: '六角格' });
    await page.getByRole('tab', { name: '地圖設定' }).click();
    await page.getByRole('switch', { name: '啟用吸附' }).click();
    await page.getByTestId('export-start').click();
    await clickAt(page, 0, 0);
    await clickAt(page, 187.06, 144);
    await expect(page.getByTestId('export-dialog')).toBeVisible();
    await page.getByTestId('export-dialog').getByRole('radio', { name: 'SVG' }).click();
    expect((await download(page)).name).toBe('trpg-map_3x2.svg');
    expect(errors).toEqual([]);
  });
});

test.describe('設定、儲存、檢視', () => {
  test('地圖設定：網格的顯示與線型、吸附關閉；自動儲存關閉時只標未儲存、Ctrl＋S 儲存', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.getByRole('tab', { name: '地圖設定' }).click();
    const settings = page.getByTestId('settings-panel');
    await settings.getByRole('radio', { name: '點線' }).click();
    await setNumber(page, '粗細', 2, settings);
    await settings.getByRole('switch', { name: '顯示網格' }).click();
    const data = async () =>
      page.evaluate(() =>
        (
          window as unknown as { __mapEditor: { engine: { serialize(): Record<string, unknown> } } }
        ).__mapEditor.engine.serialize(),
      );
    expect(await data()).toMatchObject({
      gridVisible: false,
      gridLineWidth: 2,
      gridDashArray: [2, 4],
    });
    await saved(page);
    /* 吸附關閉 */
    await settings.getByRole('switch', { name: '啟用吸附' }).click();
    await expect(settings.getByRole('checkbox', { name: '交點（格點）' })).toBeDisabled();
    await drawRect(page, [5, 5], [100, 100]);
    expect(Math.abs((await objects(page))[0].w - 95)).toBeLessThan(1.5);
    /* 自動儲存關閉（沿用舊版的設定鍵） */
    await settings.getByRole('switch', { name: '自動儲存' }).click();
    expect(await page.evaluate(() => localStorage.getItem('trpg_autoSaveEnabled'))).toBe('false');
    await drawRect(page, [-200, -200], [-100, -100]);
    await expect(page.getByTestId('save-status')).toHaveText('未儲存');
    await page.waitForTimeout(3000);
    await expect(page.getByTestId('save-status')).toHaveText('未儲存');
    await page.keyboard.press('Control+s');
    await expect(page.getByTestId('save-status')).toHaveText('已儲存');
    /* 有未儲存的修改時離開頁面：瀏覽器詢問 */
    await drawRect(page, [-200, 100], [-100, 200]);
    let asked = false;
    page.once('dialog', async (d) => {
      asked = d.type() === 'beforeunload';
      await d.accept();
    });
    await page.close({ runBeforeUnload: true });
    await expect.poll(() => asked).toBe(true);
    expect(errors).toEqual([]);
  });

  test('自動儲存與重新開啟（檢視、物件）、一覽的縮圖；縮放按鈕、滾輪、空白鍵平移', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.getByRole('button', { name: '放大' }).click();
    await expect(page.getByTestId('status-zoom')).toHaveText('125%');
    await drawRect(page, [0, 0], [72, 72]);
    await saved(page);
    await page.reload();
    await ready(page);
    await expect(page.getByTestId('status-zoom')).toHaveText('125%');
    expect(await names(page)).toEqual(['矩形1']);
    await page.getByRole('button', { name: '重設檢視' }).click();
    await expect(page.getByTestId('status-zoom')).toHaveText('100%');
    /* 滾輪：以游標為中心 */
    const c = await toClient(page, 0, 0);
    await page.mouse.move(c.x, c.y);
    await page.mouse.wheel(0, -500);
    await expect(page.getByTestId('status-zoom')).toHaveText(`${Math.round(0.999 ** -500 * 100)}%`);
    const after = await toClient(page, 0, 0);
    expect(Math.abs(after.x - c.x)).toBeLessThan(1);
    /* 空白鍵＋拖曳平移（剛按過的按鈕不會被空白鍵按下去） */
    await page.getByRole('button', { name: '重設檢視' }).click();
    const before = await toClient(page, 0, 0);
    await page.mouse.move(before.x, before.y);
    await page.keyboard.down('Space');
    await page.mouse.down();
    await page.mouse.move(before.x + 50, before.y + 30, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.up('Space');
    const moved = await toClient(page, 0, 0);
    expect([Math.round(moved.x - before.x), Math.round(moved.y - before.y)]).toEqual([50, 30]);
    expect(await names(page)).toEqual(['矩形1']);
    /* 一覽的縮圖 */
    await page.getByRole('button', { name: '地圖一覽' }).click();
    const thumb = page.getByTestId('map-card').first().locator('img');
    await expect(thumb).toHaveAttribute('src', /^data:image\/png/);
    const size = await thumb.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight]);
    expect(size[0]).toBeLessThanOrEqual(400);
    expect(size[1]).toBeLessThanOrEqual(250);
    expect(errors).toEqual([]);
  });

  test('快捷鍵：工具、？說明；編輯列的名稱重新命名', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page, { name: '快捷鍵' });
    for (const [key, id] of [
      ['b', 'cell'],
      ['e', 'ellipse'],
      ['l', 'line'],
      ['p', 'path'],
      ['g', 'polygon'],
      ['c', 'curve'],
      ['d', 'freehand'],
      ['t', 'text'],
      ['r', 'rect'],
      ['v', 'select'],
    ] as const) {
      await page.keyboard.press(key);
      await expect(tool(page, id)).toHaveAttribute('aria-pressed', 'true');
    }
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog')).toContainText('復原');
    await page.keyboard.press('Escape');
    await page.getByTestId('map-name').click();
    await page.getByTestId('rename-input').fill('新名字');
    await page.getByTestId('rename-input').press('Enter');
    await expect(page.getByTestId('map-name')).toHaveText('新名字');
    await expect(page).toHaveTitle('新名字｜地圖編輯器｜TRPG Toolkit');
    await page.getByRole('button', { name: '地圖一覽' }).click();
    await expect(page.getByTestId('map-card-name')).toHaveText(['新名字']);
    expect(errors).toEqual([]);
  });
});

test.describe('版面', () => {
  test('視覺回歸：1280 寬（一覽、編輯中）', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const errors = watchErrors(page);
    await blockFonts(page);
    const recs = ['legacy-square', 'legacy-hex-flat'].map(fixture);
    await seedLegacy(page, recs);
    await page.goto(TOOL_URL);
    await expect(page.getByTestId('map-card')).toHaveCount(2);
    await noHorizontalScroll(page);
    await expect(page).toHaveScreenshot('map-editor-list-1280.png', { fullPage: true });
    await page
      .getByTestId('map-card')
      .filter({ hasText: '方格夾具' })
      .getByTestId('map-card-name')
      .click();
    await ready(page);
    await page.waitForTimeout(800);
    await page.keyboard.press('v');
    await clickAt(page, 72, 36);
    await page.mouse.move(0, 0);
    await noHorizontalScroll(page);
    await expect(page).toHaveScreenshot('map-editor-1280.png', { fullPage: true });
    expect(errors).toEqual([]);
  });

  test('視覺回歸：390 寬，沒有橫向捲動；觸控兩指縮放', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      locale: 'zh-TW',
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await blockFonts(page);
    await seedLegacy(page, [fixture('legacy-square')]);
    await page.goto(TOOL_URL);
    await expect(page.getByTestId('map-card')).toHaveCount(1);
    await noHorizontalScroll(page);
    await page.getByTestId('map-card-name').click();
    await ready(page);
    await page.waitForTimeout(800);
    await noHorizontalScroll(page);
    await expect(page).toHaveScreenshot('map-editor-390.png', { fullPage: true });
    /* 兩指：以中點為中心縮放 */
    const z0 = await page.getByTestId('status-zoom').textContent();
    const box = await page.getByTestId('map-canvas').boundingBox();
    if (!box) throw new Error('no canvas');
    const cdp = await context.newCDPSession(page);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const touch = (d: number) => [
      { x: cx - d, y: cy },
      { x: cx + d, y: cy },
    ];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(40) });
    for (const d of [50, 60, 70, 80])
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(d) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.getByTestId('status-zoom')).not.toHaveText(z0 ?? '');
    expect(await names(page)).toHaveLength(24);
    expect(errors).toEqual([]);
    await context.close();
  });
});

/* ================= 其他 ================= */

/** 用 DataTransfer 把檔案拖放到視窗的某個位置（WindowDrop） */
async function dropFile(
  page: Page,
  file: { name: string; type: string; buffer: Buffer },
  at: { x: number; y: number },
) {
  await page.evaluate(
    ({ name, type, b64, x, y }) => {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], name, { type }));
      const init = { dataTransfer: dt, bubbles: true, cancelable: true, clientX: x, clientY: y };
      window.dispatchEvent(new DragEvent('dragenter', init));
      window.dispatchEvent(new DragEvent('dragover', init));
      window.dispatchEvent(new DragEvent('drop', init));
    },
    { name: file.name, type: file.type, b64: file.buffer.toString('base64'), ...at },
  );
}

test.describe('其他', () => {
  test('自訂裝飾（SVG 去掉 script）、圖片拖進畫布、文字的字型、跟著地圖儲存的設定', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'decor').click();
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(2)</script><rect width="10" height="5" fill="#123456"/></svg>',
    );
    const chooser = page.waitForEvent('filechooser');
    await page.getByTestId('decor-add').click();
    await (await chooser).setFiles({ name: '箱子.svg', mimeType: 'image/svg+xml', buffer: svg });
    await expect(page.getByRole('radio', { name: '自訂' })).toBeVisible();
    const raw = await page.evaluate(() => {
      const e = (
        window as unknown as {
          __mapEditor: { engine: { serialize(): { userDecors: { rawSvg: string }[] } } };
        }
      ).__mapEditor.engine;
      return e.serialize().userDecors[0].rawSvg;
    });
    expect(raw).not.toContain('script');
    expect(raw).not.toContain('onload');
    await expect(page.getByText('改色（只有 SVG）')).toBeVisible();
    await clickAt(page, 36, 36);
    await expect.poll(async () => names(page)).toEqual(['裝飾_箱子1']);
    expect(Math.round((await objects(page))[0].w)).toBe(72);
    /* 圖片拖進畫布：放在放開的位置（中心） */
    const at = await toClient(page, 144, 144);
    await dropFile(page, { name: 'pic.png', type: 'image/png', buffer: PNG_FILE() }, at);
    await expect.poll(async () => names(page)).toEqual(['裝飾_箱子1', '圖片1']);
    expect((await objects(page))[1]).toMatchObject({ cx: 144, cy: 144 });
    /* 文字的字型 */
    await page.keyboard.press('t');
    await pickOption(page, '字型', 'Klee One');
    await clickAt(page, -200, -100);
    await page.keyboard.type('A');
    await page.keyboard.press('Escape');
    expect(await detail(page, '文字1')).toMatchObject({ fontFamily: 'Klee One' });
    /* 跟著地圖儲存的設定：牆壁厚度 */
    await tool(page, 'wall').click();
    await setNumber(page, '牆壁厚度', 30);
    await page.keyboard.press('Control+s');
    await saved(page);
    await page.reload();
    await ready(page);
    await tool(page, 'wall').click();
    await expect(page.getByRole('spinbutton', { name: '牆壁厚度', exact: true })).toHaveValue('30');
    /* 作圖設定（所有地圖共用）：字型記住 */
    await page.keyboard.press('t');
    await expect(page.getByRole('combobox', { name: '字型', exact: true })).toContainText(
      'Klee One',
    );
    /* 另一張新地圖：牆壁厚度回到 12 */
    await page.getByRole('button', { name: '地圖一覽' }).click();
    await createMap(page, { name: '第二張' });
    await tool(page, 'wall').click();
    await expect(page.getByRole('spinbutton', { name: '牆壁厚度', exact: true })).toHaveValue('12');
    expect(errors).toEqual([]);
  });
});

test.describe('補充', () => {
  test('格子圖層拖曳：整格移動；匯出範圍點在物件上不選取物件', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.keyboard.press('b');
    await clickAt(page, 36, 36);
    await clickAt(page, 108, 36);
    await page.keyboard.press('v');
    await layerRow(page, '格子1').click();
    await dragWorld(page, [36, 36], [116, 46], 10);
    const cells = await page.evaluate(() => {
      const e = (
        window as unknown as {
          __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
        }
      ).__mapEditor.engine;
      const o = e.canvas.getObjects().find((x) => x._layerName === '格子1') as Record<
        string,
        unknown
      >;
      return [...(o._cellData as Map<string, { col: number; row: number }>).values()]
        .map((c) => `${c.col},${c.row}`)
        .sort();
    });
    expect(cells).toEqual(['1,0', '2,0']);
    await expect(statusMsg(page)).toHaveText('變更 格子1');
    /* 匯出範圍：從物件上開始點 */
    await drawRect(page, [-216, -216], [-72, -72]);
    await page.keyboard.press('v');
    const before = (await objects(page)).find((o) => o.name === '矩形1');
    await page.getByTestId('export-start').click();
    await dragWorld(page, [-144, -144], [0, 0], 6);
    await expect(page.getByTestId('export-dialog')).toBeVisible();
    await expect(page.getByTestId('export-info')).toHaveText('2.0 × 2.0 格（內部：144 × 144 px）');
    expect((await objects(page)).find((o) => o.name === '矩形1')).toEqual(before);
    expect(await selectedNames(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe('共用元件（元件展示頁）', () => {
  test('ContextMenu：右鍵與 Shift＋F10 打開、選取項目；mapGrid 示範：塗格子、合併外框', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await blockFonts(page);
    await page.goto('/next/_gallery/');
    await page.getByRole('tab', { name: '對話框' }).click();
    const target = page.getByTestId('context-menu-demo');
    await target.click({ button: 'right' });
    const menu = page.getByTestId('context-menu');
    await expect(menu.getByRole('menuitem')).toHaveText(['重新命名', '鎖定', '刪除']);
    await expect(menu.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    /* Radix 在 setTimeout 裡才移動焦點：等移到第二項再按 Enter */
    await expect(menu.getByRole('menuitem').nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('選了：鎖定')).toBeVisible();
    await target.focus();
    await page.keyboard.press('Shift+F10');
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await page.getByRole('tab', { name: '模組' }).click();
    const demo = page.getByTestId('map-grid-demo');
    await demo.scrollIntoViewIfNeeded();
    const b = await demo.boundingBox();
    if (!b) throw new Error('no demo');
    await page.mouse.click(b.x + b.width * 0.3, b.y + b.height * 0.4);
    await expect(page.getByTestId('map-grid-demo-info')).toHaveText('已塗 1 格；外框 1 條迴圈');
    await page.getByRole('radio', { name: 'square', exact: true }).click();
    await expect(page.getByTestId('map-grid-demo-info')).toHaveText('已塗 0 格；外框 0 條迴圈');
    expect(errors).toEqual([]);
  });
});

test.describe('面板的其他控制項', () => {
  test('手繪的筆刷設定、文字的描邊與樣式、圖樣細節、房間牆壁的陰影、牆壁的線型、裝飾的垂直翻轉', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    const brush = () =>
      page.evaluate(() => {
        const b = (
          window as unknown as {
            __mapEditor: {
              engine: {
                canvas: { freeDrawingBrush: { width: number; color: string; decimate: number } };
              };
            };
          }
        ).__mapEditor.engine.canvas.freeDrawingBrush;
        return { width: b.width, color: b.color, decimate: b.decimate };
      });
    /* 手繪 */
    await tool(page, 'freehand').click();
    await setColor(page, '顏色', '#ff0000');
    await setNumber(page, '線寬', 9);
    await setNumber(page, '平滑化', 2);
    expect(await brush()).toEqual({ width: 9, color: 'rgba(255,0,0,1)', decimate: 2 });
    /* 文字：描邊、樣式按鈕 */
    await tool(page, 'text').click();
    await setNumber(page, '描邊的粗細', 3);
    await setColor(page, '描邊', '#00ff00');
    await clickAt(page, -200, -150);
    await page.keyboard.type('Ab');
    await page.keyboard.press('Escape');
    expect(await detail(page, '文字1')).toMatchObject({
      stroke: 'rgba(0,255,0,1)',
      strokeWidth: 3,
    });
    await tool(page, 'select').click();
    await layerRow(page, '文字1').click();
    await tool(page, 'text').click();
    await clickAt(page, -190, -150);
    await page.keyboard.press('Control+a');
    for (const k of ['italic', 'underline', 'linethrough'])
      await page.locator(`[data-text-style="${k}"]`).click();
    await page.keyboard.press('Escape');
    const styles = JSON.stringify((await detail(page, '文字1')).styles);
    expect(styles).toContain('"fontStyle":"italic"');
    expect(styles).toContain('"underline":true');
    expect(styles).toContain('"linethrough":true');
    /* 地面的圖樣細節：只影響之後的物件 */
    await tool(page, 'ground').click();
    await pickOption(page, '形狀', '矩形');
    const ground = page.getByTestId('ground-panel');
    await ground.getByRole('button', { name: '圖樣細節' }).click();
    await setNumber(page, '偏移 X', 10, ground);
    await setNumber(page, '縮放', 200, ground);
    await clickAt(page, 0, 0);
    await clickAt(page, 72, 72);
    expect(await detail(page, '地面_矩形1')).toMatchObject({
      _patternOffsetX: 10,
      _patternScale: 2,
    });
    /* 牆壁的線型：依厚度換算 */
    await tool(page, 'wall').click();
    await pickOption(page, '線型', '虛線');
    await clickAt(page, 144, 0);
    await clickAt(page, 216, 72);
    expect(await detail(page, '牆_矩形1')).toMatchObject({ strokeDashArray: [60, 36] });
    /* 房間：牆壁的陰影關掉 */
    await tool(page, 'room').click();
    const roomPanel = page.getByTestId('room-panel');
    const shadowBtns = roomPanel.getByRole('button', { name: '陰影' });
    await shadowBtns.nth(1).click();
    await roomPanel.getByRole('switch', { name: '加上陰影' }).last().click();
    await clickAt(page, -216, 72);
    await clickAt(page, -72, 216);
    const room = await detail(page, '房間_矩形1');
    expect((room.objects as Record<string, unknown>[])[1].shadow).toBeNull();
    /* 裝飾：垂直翻轉 */
    await tool(page, 'decor').click();
    await page.locator('[data-decor="desk"]').click();
    await page.getByRole('button', { name: '垂直' }).click();
    await clickAt(page, 252, 180);
    /* 裝飾是非同步放上去的（讀圖形）：等它出現再看 */
    await expect
      .poll(() => detail(page, '裝飾_書桌1'))
      .toMatchObject({ flipY: true, _decorFlipY: true });
    expect(errors).toEqual([]);
  });

  test('圖層面板的群組與刪除按鈕、地圖設定的網格顏色與吸附種類、縮小、立即儲存、匯出的白底與重新選範圍', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [72, 72]);
    await drawRect(page, [144, 0], [216, 72]);
    await page.keyboard.press('v');
    await layerRow(page, '矩形1').click();
    await layerRow(page, '矩形2').click({ modifiers: ['Control'] });
    await page.getByTestId('layer-group').click();
    expect(await names(page)).toEqual(['群組1']);
    await page.getByTestId('layer-group').click();
    expect(await names(page)).toEqual(['矩形1', '矩形2']);
    await layerRow(page, '矩形2').click();
    await page.getByTestId('layer-delete').click();
    expect(await names(page)).toEqual(['矩形1']);
    /* 地圖設定 */
    await page.getByRole('tab', { name: '地圖設定' }).click();
    const settings = page.getByTestId('settings-panel');
    await setColor(page, '顏色', '#ff000080');
    await settings.getByRole('checkbox', { name: '格子中心' }).click();
    const data = await page.evaluate(() =>
      (
        window as unknown as { __mapEditor: { engine: { serialize(): Record<string, unknown> } } }
      ).__mapEditor.engine.serialize(),
    );
    expect(data.gridColor).toBe('#ff000080');
    expect(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('trpg-toolkit:map-editor:preview') ?? '{}').state.data
            .snapCenter,
      ),
    ).toBe(false);
    /* 縮小、立即儲存 */
    await page.getByRole('button', { name: '縮小' }).click();
    await expect(page.getByTestId('status-zoom')).toHaveText('80%');
    await page.getByTestId('save-now').click();
    await expect(page.getByTestId('save-status')).toHaveText('已儲存');
    /* 匯出：白底、重新選範圍 */
    await pickExportRegion(page, [-72, -72], [144, 144]);
    const dlg = page.getByTestId('export-dialog');
    await dlg.getByRole('radio', { name: '白色' }).click();
    const png = pngPixels((await download(page)).bytes);
    expect(px(png, 10, 10)).toEqual([255, 255, 255, 255]);
    await pickExportRegion(page, [-72, -72], [144, 144]);
    await page.getByRole('button', { name: '重新選範圍' }).click();
    await expect(page.getByTestId('export-banner')).toBeVisible();
    await expect(page.getByTestId('export-dialog')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('對等驗證後的修正（7.1）', () => {
  type Pt = { key: string; x: number; y: number };
  /** 選取中物件看得到的控制點（視窗座標，只列在畫布範圍內的） */
  async function controlPoints(page: Page): Promise<Pt[]> {
    return page.evaluate(() => {
      const c = (
        window as unknown as {
          __mapEditor: {
            engine: {
              canvas: {
                upperCanvasEl: HTMLCanvasElement;
                getActiveObject(): {
                  setCoords(): void;
                  isControlVisible(key: string): boolean;
                  oCoords: Record<string, { x: number; y: number }>;
                } | null;
              };
            };
          };
        }
      ).__mapEditor.engine.canvas;
      const o = c.getActiveObject();
      if (!o) return [];
      o.setCoords();
      const r = c.upperCanvasEl.getBoundingClientRect();
      return Object.entries(o.oCoords)
        .filter(([k]) => o.isControlVisible(k))
        .map(([key, p]) => ({ key, x: r.left + p.x, y: r.top + p.y }))
        .filter((p) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom);
    });
  }

  /** 控制點上面是畫布（沒有被動作列或其他東西蓋住） */
  async function covered(page: Page, pts: Pt[]): Promise<string[]> {
    return page.evaluate(
      (list) =>
        list
          .filter((p) => document.elementFromPoint(p.x, p.y)?.tagName !== 'CANVAS')
          .map((p) => p.key),
      pts,
    );
  }

  test('F051：動作列不擋住控制點，拖曳旋轉控制點可以旋轉（轉過之後、物件靠近上緣時也一樣）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [144, 72]);
    await page.keyboard.press('v');
    await clickAt(page, 72, 36);
    await expect(page.getByTestId('action-bar')).toBeVisible();
    const pts = await controlPoints(page);
    expect(pts.map((p) => p.key)).toContain('mtr');
    expect(await covered(page, pts)).toEqual([]);
    const h = pts.find((p) => p.key === 'mtr') as Pt;
    await page.mouse.move(h.x, h.y);
    await page.mouse.down();
    await page.mouse.move(h.x + 120, h.y + 90, { steps: 8 });
    await page.mouse.up();
    const angle = Number((await detail(page, '矩形1')).angle);
    expect(angle).toBeGreaterThan(20);
    expect(angle).toBeLessThan(160);
    /* 轉過之後控制點換了位置：動作列仍然不擋 */
    await expect.poll(async () => covered(page, await controlPoints(page))).toEqual([]);

    /* 靠近畫布上緣（上方放不下，動作列放到下方）：下方的控制點也不擋 */
    const top = await page.evaluate(() => {
      const e = (
        window as unknown as {
          __mapEditor: {
            engine: {
              canvas: { upperCanvasEl: HTMLCanvasElement };
              worldToClient(x: number, y: number): { x: number; y: number };
            };
          };
        }
      ).__mapEditor.engine;
      const r = e.canvas.upperCanvasEl.getBoundingClientRect();
      const o = e.worldToClient(0, 0);
      return Math.ceil((r.top + 4 - o.y) / 72) * 72;
    });
    await drawRect(page, [-216, top], [-72, top + 72]);
    await page.keyboard.press('v');
    await clickAt(page, -144, top + 36);
    await expect(page.getByTestId('select-panel')).toContainText('矩形2');
    await expect.poll(async () => covered(page, await controlPoints(page))).toEqual([]);
    /* 動作列整個在控制點的上方或下方（1280×720 時上方放不下，放在下方） */
    const bar = await page.getByTestId('action-bar').boundingBox();
    const ys = (await controlPoints(page)).map((p) => p.y);
    if (!bar) throw new Error('沒有動作列');
    expect(bar.y + bar.height <= Math.min(...ys) || bar.y >= Math.max(...ys)).toBe(true);
    expect(bar.y).toBeGreaterThan(Math.max(...ys));
    expect(errors).toEqual([]);
  });
  test('F122：多個形狀的 SVG 圖章以 SVG 的畫布（不是內容的外接框）的長邊對齊一格，和舊版同大', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await tool(page, 'decor').click();
    /* 水田：250×250 的畫布、內容只佔中間一部分（舊版 72×72；用內容的外接框時會變大） */
    await page.locator('[data-decor="jp-rice-field"]').click();
    await moveTo(page, 30, 40);
    await expect.poll(async () => (await previewInfo(page)).count).toBeGreaterThan(0);
    await clickAt(page, 36, 36);
    await expect.poll(() => names(page)).toEqual(['裝飾_水田1']);
    const o = (await objects(page))[0];
    expect(o.w).toBeCloseTo(72, 1);
    expect(o.h).toBeCloseTo(72, 1);
    expect(o).toMatchObject({ cx: 36, cy: 36 });
    expect(errors).toEqual([]);
  });
  test('F150：既有的文字刪成空白後結束編輯：刪掉文字、記一步「刪除文字」、主控台沒有錯誤（Esc、點別處、切工具）', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    const finish = [
      () => page.keyboard.press('Escape'),
      /* 文字工具點別處：結束編輯，在那裡開始一段新的文字（空白，Esc 就消失、不記步驟） */
      async () => {
        await clickAt(page, 300, 200);
        await page.keyboard.press('Escape');
      },
      () => tool(page, 'rect').click(),
    ];
    for (const end of finish) {
      await page.keyboard.press('t');
      await clickAt(page, 0, 0);
      await page.keyboard.type('XYZ');
      await page.keyboard.press('Escape');
      await expect.poll(async () => (await names(page)).length).toBe(1);
      await page.keyboard.press('t');
      await clickAt(page, 20, 20);
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Backspace');
      await end();
      await expect.poll(() => names(page)).toEqual([]);
      await expect(statusMsg(page)).toHaveText('刪除文字');
    }
    expect(errors).toEqual([]);
  });
  test('F173：自動儲存關著時改過，再打開自動儲存：約 2.5 秒後存好（同舊版）', async ({ page }) => {
    const errors = await openList(page);
    await createMap(page);
    await page.getByRole('tab', { name: '地圖設定' }).click();
    const toggle = page.getByTestId('settings-panel').getByRole('switch', { name: '自動儲存' });
    await toggle.click();
    await drawRect(page, [-200, -200], [-100, -100]);
    await expect(page.getByTestId('save-status')).toHaveText('未儲存');
    await page.getByRole('tab', { name: '地圖設定' }).click();
    await toggle.click();
    await expect(toggle).toBeChecked();
    await saved(page);
    expect(errors).toEqual([]);
  });
  test('F024：選取物件後切到作圖工具，圖層清單的選取標示也清掉（同舊版）；格子工具照舊對準格子圖層', async ({
    page,
  }) => {
    const errors = await openList(page);
    await createMap(page);
    await drawRect(page, [0, 0], [144, 72]);
    await page.keyboard.press('v');
    await clickAt(page, 72, 36);
    await expect(layerRow(page, '矩形1')).toHaveAttribute('data-selected', 'true');
    await tool(page, 'ellipse').click();
    await expect(layerRow(page, '矩形1')).not.toHaveAttribute('data-selected', /.*/);
    /* 格子工具：對準最上面的格子圖層（F094） */
    await page.keyboard.press('b');
    await clickAt(page, 252, 36);
    await page.keyboard.press('v');
    await clickAt(page, 72, 36);
    await page.keyboard.press('b');
    await expect(layerRow(page, '格子1')).toHaveAttribute('data-selected', 'true');
    await expect(layerRow(page, '矩形1')).not.toHaveAttribute('data-selected', /.*/);
    expect(errors).toEqual([]);
  });
  test('F033：觸控時點一下後兩指縮放，矩形取消、不會多出一個（第二點在手指放開時才完成）；單指點兩下照常畫', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      locale: 'zh-TW',
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    const errors = await openList(page);
    await createMap(page);
    const cdp = await context.newCDPSession(page);
    const pt = async (x: number, y: number) => toClient(page, x, y);
    const tap = async (x: number, y: number) => {
      const c = await pt(x, y);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [c] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await tool(page, 'rect').click();
    /* 點一下（第一點），接著兩指縮放：第一指落下時還不完成，第二指落下就取消 */
    await tap(-72, -72);
    const z0 = await page.getByTestId('status-zoom').textContent();
    const a = await pt(0, 0);
    const b = await pt(72, 0);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] });
    for (const d of [10, 20, 30])
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          { x: a.x - d, y: a.y },
          { x: b.x + d, y: b.y },
        ],
      });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.getByTestId('status-zoom')).not.toHaveText(z0 ?? '');
    expect(await names(page)).toEqual([]);
    expect(await previewInfo(page)).toMatchObject({ count: 0 });
    /* 單指點兩下：照常畫出矩形 */
    await tap(0, 0);
    await tap(72, 72);
    await expect.poll(() => names(page)).toEqual(['矩形1']);
    expect(errors).toEqual([]);
    await context.close();
  });
});

/* ================= 隨機產生（F200～F209，2026-12-01） ================= */

/** 一覽 → 隨機產生的對話框（還沒有地圖時從「新增地圖」改用隨機產生） */
async function openGenerator(page: Page) {
  await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
  const newMap = page.getByTestId('new-map-dialog');
  if (await newMap.isVisible()) await page.getByRole('button', { name: '改用隨機產生…' }).click();
  else await page.getByRole('button', { name: '隨機產生', exact: true }).click();
  const dlg = page.getByTestId('generate-dialog');
  await expect(dlg).toBeVisible();
  await expect(page.getByTestId('gen-info')).not.toBeEmpty();
  return dlg;
}

/** 種子打好、等預覽換成新的一張 */
async function setSeed(page: Page, seed: string) {
  const before = await page.getByTestId('gen-name').inputValue();
  await page.getByTestId('gen-seed').fill(seed);
  if (!before.endsWith(seed)) await expect(page.getByTestId('gen-name')).not.toHaveValue(before);
}

/** 畫布的資料（地圖資料的 canvas） */
async function canvasJson(page: Page): Promise<string> {
  return page.evaluate(() =>
    JSON.stringify(
      (
        window as unknown as { __mapEditor: { engine: { serialize(): { canvas: unknown } } } }
      ).__mapEditor.engine.serialize().canvas,
    ),
  );
}

async function hiddenNames(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    (
      window as unknown as {
        __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
      }
    ).__mapEditor.engine.canvas
      .getObjects()
      .filter((o) => o.visible === false)
      .map((o) => String(o._layerName)),
  );
}

test.describe('隨機產生', () => {
  test('村鎮：預覽、種子（換一個、同一個種子同一張）、建立並開啟、建築的群組、二樓與屋頂隱藏、比例尺', async ({
    page,
  }) => {
    const errors = await openList(page);
    const dlg = await openGenerator(page);
    await expect(page.getByTestId('gen-seed')).toHaveValue('石橋-2048');
    await expect(page.getByTestId('gen-info')).toContainText(
      '56 × 42 格（1 格＝1.5 m）・建築 10 棟',
    );
    await expect(page.getByTestId('gen-name')).toHaveValue('村莊 石橋-2048');
    /* 換一個種子 */
    await dlg.getByRole('button', { name: '換一個種子' }).click();
    await expect(page.getByTestId('gen-seed')).not.toHaveValue('石橋-2048');
    await expect(page.getByTestId('gen-name')).not.toHaveValue('村莊 石橋-2048');
    await setSeed(page, '測試村-1');
    await expect(page.getByTestId('gen-name')).toHaveValue('村莊 測試村-1');
    const info = await page.getByTestId('gen-info').textContent();
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await ready(page);
    await expect(page.getByText('村莊 測試村-1')).toBeVisible();
    const list = await names(page);
    expect(list.slice(0, 3)).toEqual(['底色', '地形', '戶外擺設']);
    expect(list).toContain('樹木與草叢');
    expect(list.at(-1)).toBe('比例尺');
    expect(list.filter((n) => /^文字\d+$/.test(n)).length).toBeGreaterThan(3);
    const hidden = await hiddenNames(page);
    expect(hidden).toContain('屋頂');
    expect(hidden.every((n) => n === '屋頂' || n.startsWith('二樓・'))).toBe(true);
    /* 地形是地面的格子圖層、檢視縮放到整張地圖 */
    const info2 = await page.evaluate(() => {
      const e = (
        window as unknown as {
          __mapEditor: {
            engine: {
              serialize(): { gridVisible: boolean; canvas: { objects: Record<string, unknown>[] } };
              zoom: number;
            };
          };
        }
      ).__mapEditor.engine;
      const d = e.serialize();
      const terrain = d.canvas.objects.find((o) => o._layerName === '地形');
      return {
        grid: d.gridVisible,
        zoom: e.zoom,
        cell: terrain?._isCellLayer,
        ground: terrain?._isGroundLayer,
        cells: ((terrain?._cellEntries ?? []) as unknown[]).length,
      };
    });
    expect(info2).toMatchObject({ grid: true, cell: true, ground: true });
    expect(info2.cells).toBeGreaterThan(50);
    expect(info2.zoom).toBeLessThan(0.5);
    const first = await canvasJson(page);
    /* 同一個種子再產生一次：一模一樣 */
    await page.getByRole('button', { name: '地圖一覽' }).click();
    await expect(page.getByTestId('map-card')).toHaveCount(1);
    /* 一覽有產生時的縮圖 */
    await expect(page.getByTestId('map-card').locator('img')).toHaveCount(1);
    await openGenerator(page);
    await expect(page.getByTestId('gen-seed')).toHaveValue('測試村-1');
    await expect(page.getByTestId('gen-info')).toHaveText(info ?? '');
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await ready(page);
    expect(await canvasJson(page)).toBe(first);
    expect(errors).toEqual([]);
  });

  test('產生後還能編輯：解散建築的群組、刪掉一件家具、復原；用格子工具塗地形；匯出 PNG', async ({
    page,
  }) => {
    const errors = await openList(page);
    await openGenerator(page);
    await setSeed(page, '編輯-7');
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await ready(page);
    const before = await names(page);
    const building = before.find(
      (n) =>
        /民宅|酒館|亭|旅店|鐵匠鋪|店|商行|藥鋪|禮拜堂|神殿|穀倉|馬廄|倉庫/.test(n) &&
        !n.startsWith('二樓'),
    );
    expect(building).toBeTruthy();
    await layerRow(page, building as string)
      .getByTestId('layer-name')
      .click();
    expect(await selectedNames(page)).toEqual([building]);
    await page.keyboard.press('Control+Shift+g');
    const after = await names(page);
    expect(after).not.toContain(building);
    const pieces = after.filter((n) => !before.includes(n));
    expect(pieces.some((n) => n.startsWith('地面_地板'))).toBe(true);
    expect(pieces.some((n) => n.startsWith('牆_房屋'))).toBe(true);
    expect(pieces.some((n) => n.startsWith('裝飾_房門'))).toBe(true);
    expect(pieces.some((n) => n.startsWith('牆_窗戶'))).toBe(true);
    const furniture = pieces.find(
      (n) => n.startsWith('裝飾_') && !n.startsWith('裝飾_房門') && !n.startsWith('裝飾_窗戶'),
    );
    expect(furniture).toBeTruthy();
    await page.keyboard.press('Escape');
    await layerRow(page, furniture as string)
      .getByTestId('layer-name')
      .click();
    await page.keyboard.press('Delete');
    await expect.poll(() => names(page)).not.toContain(furniture);
    await page.keyboard.press('Control+z');
    await expect.poll(() => names(page)).toContain(furniture);
    /* 地面的格子工具塗在「地形」上 */
    const cells = async () =>
      page.evaluate(() => {
        const e = (
          window as unknown as {
            __mapEditor: {
              engine: { serialize(): { canvas: { objects: Record<string, unknown>[] } } };
            };
          }
        ).__mapEditor.engine;
        const t = e.serialize().canvas.objects.find((o) => o._layerName === '地形');
        return ((t?._cellEntries ?? []) as { col: number; row: number }[]).map(
          (c) => `${c.col},${c.row}`,
        );
      });
    const c0 = await cells();
    await tool(page, 'ground').click();
    const free = [0, 1, 2, 3].find((k) => !c0.includes(`${k},0`)) ?? 0;
    await clickAt(page, free * 72 + 36, 36);
    await expect.poll(async () => (await cells()).includes(`${free},0`)).toBe(true);
    /* 匯出 PNG：左上角 4 × 3 格 */
    await page.keyboard.press('v');
    await pickExportRegion(page, [0, 0], [288, 216]);
    await setNumber(page, '每格解析度', 20, page.getByTestId('export-dialog'));
    const png = await download(page);
    expect(png.name).toBe('trpg-map_4x3.png');
    const img = pngPixels(png.bytes);
    expect([img.width, img.height]).toEqual([80, 60]);
    /* 整張都有底色（不透明） */
    expect(px(img, 70, 50)[3]).toBe(255);
    expect(errors).toEqual([]);
  });

  test('城市：規模、區與名稱、城牆、不顯示網格；匯出 JSON 再讀回來一模一樣', async ({ page }) => {
    const errors = await openList(page);
    const dlg = await openGenerator(page);
    await dlg.getByRole('radio', { name: '城市' }).click();
    await expect(page.getByTestId('gen-seed')).toHaveValue('白鷺-1024');
    await expect(page.getByTestId('gen-info')).toContainText('140 × 100 格（1 格＝5 m）');
    await expect(dlg.getByRole('radio', { name: '城塞都市' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    /* 市集村：沒有城門 */
    await dlg.getByRole('radio', { name: '市集村' }).click();
    await expect(page.getByTestId('gen-info')).toContainText('城門 0 座');
    await dlg.getByRole('radio', { name: '城塞都市' }).click();
    await expect(page.getByTestId('gen-info')).not.toContainText('城門 0 座');
    const cityName = await page.getByTestId('gen-name').inputValue();
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await ready(page);
    const list = await names(page);
    for (const n of ['底色', '地形', '房屋', '城牆', '樹木與草叢', '比例尺'])
      expect(list).toContain(n);
    const texts = await page.evaluate(() =>
      (
        window as unknown as {
          __mapEditor: { engine: { canvas: { getObjects(): Record<string, unknown>[] } } };
        }
      ).__mapEditor.engine.canvas
        .getObjects()
        .filter((o) => o._isMapText)
        .map((o) => String(o.text)),
    );
    expect(texts).toContain(cityName);
    expect(texts).toContain('大教堂');
    /* 地圖設定：不顯示網格 */
    await page.getByRole('tab', { name: '地圖設定' }).click();
    await expect(page.getByRole('switch', { name: '顯示網格' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    const original = await canvasJson(page);
    await page.keyboard.press('Control+s');
    await saved(page);
    await page.getByRole('button', { name: '地圖一覽' }).click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('map-card').first().getByRole('button', { name: '匯出 JSON' }).click(),
    ]);
    const json = readFileSync((await dl.path()) as string, 'utf8');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '讀取 JSON' }).click();
    await (await chooser).setFiles([
      { name: '讀回來.json', mimeType: 'application/json', buffer: Buffer.from(json) },
    ]);
    await expect(page.getByTestId('map-card-name')).toHaveCount(2);
    await page
      .getByTestId('map-card')
      .filter({ hasText: '讀回來' })
      .getByTestId('map-card-name')
      .click();
    await ready(page);
    expect(await canvasJson(page)).toBe(original);
    expect(errors).toEqual([]);
  });

  for (const width of [390, 320]) {
    test(`窄畫面 ${width}：對話框沒有橫向捲動、預覽在最上面、建立後可以編輯`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        hasTouch: true,
        isMobile: true,
        locale: 'zh-TW',
        colorScheme: 'dark',
      });
      const page = await context.newPage();
      const errors = watchErrors(page);
      await blockFonts(page);
      await page.goto(TOOL_URL);
      await expect(page.getByTestId('map-list')).toBeVisible();
      await openGenerator(page);
      await noHorizontalScroll(page);
      const preview = await page.getByTestId('gen-preview').boundingBox();
      const seed = await page.getByTestId('gen-seed').boundingBox();
      expect(preview && seed && preview.y < seed.y).toBe(true);
      expect((preview?.x ?? -1) >= 0 && (preview?.x ?? 0) + (preview?.width ?? 0) <= width).toBe(
        true,
      );
      const create = page.getByRole('button', { name: '建立並開啟' });
      await expect(create).toBeInViewport();
      await create.click();
      await ready(page);
      await noHorizontalScroll(page);
      expect((await names(page)).length).toBeGreaterThan(5);
      expect(errors).toEqual([]);
      await context.close();
    });
  }
});
