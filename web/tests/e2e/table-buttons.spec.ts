/**
 * 隨機表按鈕產生器（建置產物 next/table-buttons/）的端對端測試：
 * - 開頁沒有錯誤、頁尾的靈感來源；新增表、骰子算式、範圍、檢查（缺少、重複、超出）、指令、試擲、補上缺的骰值；
 * - 讀入指令（好幾張、範圍合回去）；範例；
 * - 按鈕圖：範本、大小、底圖、套用到全部的表；
 * - 盤面：放到盤面、清單勾選、拖曳（吸附）、方向鍵、對齊、自動排列、刪除、復原；
 * - 匯出：指令、TXT、PNG、PNG 的 ZIP、只有面板的房間 ZIP（欄位、點擊動作、圖片的 SHA-256 與尺寸）、
 *   加進既有的房間 ZIP（原本的檔逐位元組相同、原文只多插入的文字）；專案檔；
 * - 390／360／320 寬沒有橫向捲動；1280／390 視覺基準。
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync, zipSync } from 'fflate';
import { getTool, outputDir } from '../../src/registry';

const PAGE = `/${outputDir(getTool('table-buttons') ?? { id: 'table-buttons', status: 'next' })}/`;

// biome-ignore lint/suspicious/noExplicitAny: 測試直接讀 JSON 的欄位
type Json = Record<string, any>;

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(PAGE);
  await expect(page.getByRole('heading', { level: 1, name: '隨機表按鈕產生器' })).toBeVisible();
  return errors;
}

const btn = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const rangeBox = (page: Page, n: number) =>
  page.getByRole('textbox', { name: `第 ${n} 列的骰值`, exact: true });
const textBox = (page: Page, n: number) =>
  page.getByRole('textbox', { name: `第 ${n} 列的結果`, exact: true });
const issues = (page: Page) => page.getByTestId('table-issues');
const commandBox = (page: Page) => page.getByRole('textbox', { name: '指令', exact: true });

async function download(page: Page, click: () => Promise<void>) {
  const [dl] = await Promise.all([page.waitForEvent('download'), click()]);
  const bytes = new Uint8Array(readFileSync((await dl.path()) as string));
  return { name: dl.suggestedFilename(), bytes };
}

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const pngSize = (b: Uint8Array) => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { w: v.getUint32(16), h: v.getUint32(20) };
};
const textOf = (b: Uint8Array) => new TextDecoder().decode(b);

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function loadExample(page: Page) {
  await tab(page, '隨機表').click();
  await btn(page, '載入範例').click();
  await expect(
    page.getByRole('list', { name: '隨機表清單' }).locator('[data-table-row]'),
  ).toHaveCount(4);
  /* 關掉「已載入範例。」的通知（不擋住後面的操作與截圖） */
  await page.getByRole('button', { name: '關閉通知' }).click();
  await expect(page.getByRole('button', { name: '關閉通知' })).toHaveCount(0);
}

/** 盤面上面板的位置（畫布上的 CSS px） */
async function panelRects(page: Page): Promise<Record<string, [number, number, number, number]>> {
  const raw = await page.getByTestId('board-view').getAttribute('data-rects');
  return JSON.parse(raw ?? '{}');
}

test('開頁、頁尾、新增表、範圍與檢查、指令、試擲', async ({ page }) => {
  const errors = await open(page);
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'Tetoriapot/scenebutton-maker' }),
  ).toHaveAttribute('href', 'https://github.com/Tetoriapot/scenebutton-maker');
  await btn(page, '新增').click();
  await expect(page.getByRole('textbox', { name: '表名', exact: true })).toHaveValue('隨機表 1');
  await page.getByRole('textbox', { name: '表名', exact: true }).fill('天氣');
  /* 新的表：1～6 六列空白結果 → 只有提醒 */
  await expect(issues(page)).toContainText('第 1 列的結果是空白');
  await expect(commandBox(page)).toBeVisible();
  /* 範圍、重複、超出、缺少 */
  await rangeBox(page, 1).fill('1-3');
  await textBox(page, 1).fill('晴');
  await rangeBox(page, 2).fill('3');
  await rangeBox(page, 6).fill('7');
  await expect(issues(page)).toContainText('第 2 列的 3 和第 1 列重複。');
  await expect(issues(page)).toContainText('第 6 列的 7 不是 1D6 擲得出來的骰值。');
  await expect(issues(page)).toContainText('缺少骰值：6。');
  await expect(page.getByText('表有錯誤，改好才會產生指令。').first()).toBeVisible();
  await expect(btn(page, '擲一次')).toBeDisabled();
  /* 刪掉多的列、補上缺的骰值 */
  await btn(page, '刪除第 6 列').click();
  await btn(page, '刪除第 3 列').click();
  await btn(page, '刪除第 2 列').click();
  await btn(page, '補上缺的骰值').click();
  await expect(page.getByRole('list', { name: '骰值與結果' }).locator('[data-row]')).toHaveCount(4);
  await expect(rangeBox(page, 2)).toHaveValue('4');
  await textBox(page, 2).fill('雨');
  await textBox(page, 3).fill('雷雨\n停電');
  await textBox(page, 4).fill('紅色的天空');
  await expect(issues(page)).toContainText('骰值沒有缺少、重複或超出範圍');
  await expect(commandBox(page)).toHaveValue(
    '/roll-table\n天氣\n1D6\n1:晴\n2:晴\n3:晴\n4:雨\n5:雷雨\\n停電\n6:紅色的天空',
  );
  /* 骰子算式：常用的按鈕、看不懂時 */
  await page.getByRole('textbox', { name: '骰子算式', exact: true }).fill('2d6+1');
  await expect(page.getByText('看不懂這個骰子算式')).toBeVisible();
  await page.getByRole('button', { name: '1D6', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '骰子算式', exact: true })).toHaveValue('1D6');
  /* 試擲（按鈕與 R） */
  await btn(page, '擲一次').click();
  await expect(page.getByTestId('roll-result')).toContainText(/^天氣\([1-6]\) ＞ /);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('r');
  await expect(page.getByTestId('roll-history').locator('li')).toHaveCount(1);
  await expect(page.getByTestId('prob-chart').locator('div')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('讀入指令：好幾張、範圍合回去、取代目前這張', async ({ page }) => {
  const errors = await open(page);
  await btn(page, '讀入指令或文字').click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByRole('textbox', { name: '要讀入的文字' })
    .fill('/roll-table\nA\n1D3\n1:x\n2:x\n3:y\n\n/roll-table\nB\nD66\n11-66：z\n');
  await expect(dialog.getByTestId('import-preview')).toContainText('讀得到 2 張表');
  await dialog.getByRole('button', { name: '讀入 2 張' }).click();
  const rows = page.getByRole('list', { name: '隨機表清單' }).locator('[data-table-row]');
  await expect(rows).toHaveCount(2);
  await expect(rangeBox(page, 1)).toHaveValue('1-2');
  await expect(rangeBox(page, 2)).toHaveValue('3');
  /* 錯誤的行 */
  await btn(page, '讀入指令或文字').click();
  await dialog
    .getByRole('textbox', { name: '要讀入的文字' })
    .fill('/roll-table\nC\n1D2\n1:a\n不對');
  await expect(dialog).toContainText('第 5 行不是「骰值:結果」');
  await dialog.getByRole('textbox', { name: '要讀入的文字' }).fill('choice[紅,藍]');
  await dialog.getByRole('radio', { name: '取代目前這張表' }).click();
  await dialog.getByRole('button', { name: '讀入 1 張' }).click();
  await expect(rows).toHaveCount(2);
  await expect(page.getByRole('textbox', { name: '骰子算式', exact: true })).toHaveValue('1D2');
  expect(errors).toEqual([]);
});

test('範例、按鈕圖：範本、大小、底圖、套用到全部的表', async ({ page }) => {
  const errors = await open(page);
  await loadExample(page);
  await tab(page, '按鈕圖').click();
  const preview = page.getByTestId('button-preview');
  await expect(preview).toHaveAttribute('width', String(12 * 48));
  await expect(preview).toHaveAttribute('height', String(4 * 48));
  /* 大小（格）→ 預覽的 px */
  const width = page.getByRole('spinbutton', { name: '寬', exact: true });
  await width.fill('10');
  await width.press('Enter');
  await expect(preview).toHaveAttribute('width', String(10 * 48));
  /* 範本：底色換成膠囊的藍 */
  await page.getByRole('button', { name: /膠囊/ }).first().click();
  const centerColor = () =>
    preview.evaluate((c: HTMLCanvasElement) => {
      const d = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(
        8,
        Math.floor(c.height / 2),
        1,
        1,
      ).data;
      return [d[0], d[1], d[2]];
    });
  await expect.poll(centerColor).toEqual([0x3d, 0x6b, 0xd8]);
  /* 底圖 */
  const red = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 20;
    const ctx = c.getContext('2d') as CanvasRenderingContext2D;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 40, 20);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b as Blob), 'image/png'));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page
    .locator('input[type=file][accept*="image/png"]')
    .setInputFiles({ name: 'red.png', mimeType: 'image/png', buffer: Buffer.from(red) });
  await expect(page.getByText('red.png（40 × 20）')).toBeVisible();
  await expect.poll(centerColor).toEqual([255, 0, 0]);
  /* 套用到全部的表 */
  await btn(page, '把這張的樣式套用到全部的表').click();
  await page.getByRole('alertdialog').getByRole('button', { name: '套用' }).click();
  await expect(page.getByText('已套用到 3 張表。', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '選擇「路上的遭遇」' }).click();
  await expect(preview).toHaveAttribute('width', String(10 * 48));
  await expect.poll(centerColor).toEqual([255, 0, 0]);
  /* 復原 */
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(preview).toHaveAttribute('width', String(12 * 48));
  expect(errors).toEqual([]);
});

test('盤面：放到盤面、拖曳吸附、方向鍵、對齊、自動排列、刪除、復原', async ({ page }) => {
  const errors = await open(page);
  await loadExample(page);
  await tab(page, '盤面').click();
  const list = page.getByRole('list', { name: '盤面上的面板' });
  await expect(list.locator('[data-panel]')).toHaveCount(4);
  const meta = (i: number) => list.locator('[data-panel]').nth(i);
  await expect(meta(0)).toContainText('(-13, -5)');
  /* 拖曳第一個面板往右約 3 格 */
  const rects = await panelRects(page);
  const ids = Object.keys(rects);
  const canvas = page.getByTestId('board-view').locator('canvas').first();
  const box = (await canvas.boundingBox()) as { x: number; y: number };
  const [rx, ry, rw, rh] = rects[ids[0]];
  const cell = rw / 12;
  const sx = box.x + rx + rw / 2;
  const sy = box.y + ry + rh / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + cell * 1.5, sy, { steps: 4 });
  await page.mouse.move(sx + cell * 3.2, sy, { steps: 4 });
  await page.mouse.up();
  await expect(meta(0)).toContainText('(-10, -5)');
  await expect(page.getByTestId('board-view')).toHaveAttribute('data-selected', ids[0]);
  /* 方向鍵（盤面有焦點） */
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(meta(0)).toContainText('(-20, -4)');
  /* X、Y 欄 */
  const x = page.getByRole('spinbutton', { name: 'X', exact: true });
  await x.fill('-12');
  await x.press('Enter');
  await expect(meta(0)).toContainText('(-12, -4)');
  /* 對齊：前兩個靠上 */
  await btn(page, '全不選').click();
  await list.getByRole('checkbox').nth(0).click();
  await list.getByRole('checkbox').nth(1).click();
  await btn(page, '靠上對齊').click();
  await expect(meta(1)).toContainText('(0, -5)');
  await expect(meta(0)).toContainText('(-12, -5)');
  /* 自動排列（1 欄） */
  const cols = page.getByRole('spinbutton', { name: '欄數', exact: true });
  await cols.fill('1');
  await cols.press('Enter');
  await btn(page, '排列全部').click();
  await expect(meta(0)).toContainText('(-6, -10)');
  await expect(meta(3)).toContainText('(-6, 5)');
  /* 刪除選取的、復原 */
  await btn(page, '刪除選取的面板').click();
  await expect(list.locator('[data-panel]')).toHaveCount(2);
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(list.locator('[data-panel]')).toHaveCount(4);
  /* 放到盤面：接在下面 */
  await btn(page, '放到盤面').click();
  await expect(list.locator('[data-panel]')).toHaveCount(5);
  await expect(meta(4)).toContainText('(-6, 10)');
  await btn(page, '把還沒放的表都放上去').click();
  await expect(page.getByText('每張表都已經放上去了。', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('匯出：指令、TXT、PNG、ZIP、只有面板的房間 ZIP @serial', async ({ page }) => {
  const errors = await open(page);
  await loadExample(page);
  await tab(page, '匯出').click();
  const cmd = page.getByRole('textbox', { name: '這張表的指令：今天的天氣' });
  await expect(cmd).toHaveValue(/^\/roll-table\n今天的天氣\n1D6\n1:晴朗無雲/);
  /* TXT */
  const txt = await download(page, () => btn(page, '下載全部的指令（TXT）').click());
  expect(txt.name).toBe('隨機表指令.txt');
  const parts = textOf(txt.bytes).trimEnd().split('\n\n');
  expect(parts).toHaveLength(4);
  expect(parts[3].split('\n')).toHaveLength(103);
  expect(parts[3]).toContain('\n100:冷靜得異常，讓同伴都害怕。');
  /* PNG（畫質 72） */
  await page.getByRole('radio', { name: '每格 72 px' }).click();
  const png = await download(page, () => btn(page, '下載這張（PNG）').click());
  expect(png.name).toBe('今天的天氣.png');
  expect(pngSize(png.bytes)).toEqual({ w: 12 * 72, h: 4 * 72 });
  await page.getByRole('radio', { name: '每格 48 px' }).click();
  const zip = await download(page, () => btn(page, '全部打包（ZIP）').click());
  expect(Object.keys(unzipSync(zip.bytes))).toEqual([
    '01_今天的天氣.png',
    '02_路上的遭遇.png',
    '03_NPC 的心情.png',
    '04_受到驚嚇時的反應.png',
  ]);
  /* 房間 ZIP */
  const room = await download(page, () => btn(page, '匯出房間 ZIP（只有面板）').click());
  expect(room.name).toBe('隨機表按鈕_房間.zip');
  const files = unzipSync(room.bytes);
  const data = JSON.parse(textOf(files['__data.json'])) as Json;
  expect(data.entities.room).toEqual({});
  const items = Object.values(data.entities.items) as Json[];
  expect(items).toHaveLength(4);
  expect(items.map((i) => i.memo)).toEqual([
    '今天的天氣',
    '路上的遭遇',
    'NPC 的心情',
    '受到驚嚇時的反應',
  ]);
  expect(items[0].clickAction).toEqual({ type: 'message', text: await cmd.inputValue() });
  expect(items.map((i) => [i.x, i.y, i.width, i.height, i.locked])).toEqual([
    [-13, -5, 12, 4, false],
    [0, -5, 12, 4, false],
    [-13, 0, 12, 4, false],
    [0, 0, 12, 4, false],
  ]);
  for (const name of Object.keys(data.resources)) {
    expect(sha(files[name])).toBe(name.replace('.png', ''));
    expect(pngSize(files[name])).toEqual({ w: 12 * 48, h: 4 * 48 });
  }
  expect(Object.keys(data.resources)).toHaveLength(4);
  expect(textOf(files['.token'])).toMatch(/^0\.[0-9a-f]{64}$/);
  await expect(page.getByTestId('room-result')).toContainText('ZIP 的結構沒有問題');
  /* 表有錯誤時擋下 */
  await tab(page, '隨機表').click();
  await rangeBox(page, 1).fill('9');
  await tab(page, '匯出').click();
  await expect(page.getByText('這些表有錯誤，改好才能匯出：今天的天氣')).toBeVisible();
  await expect(btn(page, '匯出房間 ZIP（只有面板）')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('加進既有的房間 ZIP：原本的檔逐位元組相同、原文只多插入的文字 @serial', async ({ page }) => {
  const errors = await open(page);
  await loadExample(page);
  await tab(page, '匯出').click();
  /* 自己組的房間 ZIP：排版過的 JSON、角色、一個螢幕面板、一張圖 */
  const img = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const imgName = `${sha(img)}.png`;
  const original = `{\n  "meta": {"version": "1.1.0"},\n  "entities": {\n    "room": {"name": "測試", "fieldWidth": 40},\n    "items": {\n      "abc": {"x": 1, "y": 2, "width": 3, "height": 3, "order": 7, "imageUrl": "${imgName}", "memo": "原本的"}\n    },\n    "characters": {"ch1": {"name": "棋子 \\u6e2c"}}\n  },\n  "resources": {\n    "${imgName}": {"type": "image/png"}\n  }\n}\n`;
  const token = `0.${'ab'.repeat(32)}`;
  const src = zipSync({
    '__data.json': new TextEncoder().encode(original),
    '.token': new TextEncoder().encode(token),
    [imgName]: img,
  });
  const out = await download(page, () =>
    page.locator('input[type=file][accept*=".zip"]').setInputFiles({
      name: 'my-room.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from(src),
    }),
  );
  expect(out.name).toBe('my-room_加上按鈕.zip');
  const files = unzipSync(out.bytes);
  expect(Object.keys(files).slice(0, 3)).toEqual(['__data.json', '.token', imgName]);
  expect(textOf(files['.token'])).toBe(token);
  expect(Buffer.from(files[imgName]).equals(Buffer.from(img))).toBe(true);
  const text = textOf(files['__data.json']);
  const data = JSON.parse(text) as Json;
  const added = Object.keys(data.entities.items).filter((k) => k !== 'abc');
  expect(added).toHaveLength(4);
  expect(added.map((k) => data.entities.items[k].order)).toEqual([8, 9, 10, 11]);
  /* 原文＝新的文字拿掉插入的面板與圖 */
  const itemsText = added
    .map((k) => `,${JSON.stringify(k)}:${JSON.stringify(data.entities.items[k])}`)
    .join('');
  const newRes = Object.keys(data.resources).filter((n) => n !== imgName);
  const resText = newRes
    .map((n) => `,${JSON.stringify(n)}:${JSON.stringify(data.resources[n])}`)
    .join('');
  expect(text.replace(itemsText, '').replace(resText, '')).toBe(original);
  for (const n of newRes) expect(sha(files[n])).toBe(n.replace('.png', ''));
  await expect(page.getByTestId('room-result')).toContainText(
    '原本有 1 個螢幕面板、3 個檔案，加上了 4 個面板。',
  );
  /* 不是房間 ZIP */
  await page.locator('input[type=file][accept*=".zip"]').setInputFiles({
    name: 'x.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync({ 'a.txt': new Uint8Array([1]) })),
  });
  await expect(page.getByTestId('room-error')).toContainText('找不到房間資料');
  expect(errors).toEqual([]);
});

test('專案檔：存、重設、開啟；重新整理後還原', async ({ page }) => {
  const errors = await open(page);
  await loadExample(page);
  const rows = page.getByRole('list', { name: '隨機表清單' }).locator('[data-table-row]');
  await btn(page, '專案').click();
  const saved = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  expect(saved.name).toMatch(/^隨機表按鈕_\d{8}\.json$/);
  const proj = JSON.parse(textOf(saved.bytes)) as Json;
  expect(proj).toMatchObject({ format: 'trpg-toolkit-project', tool: 'table-buttons', version: 1 });
  expect(proj.data.tables).toHaveLength(4);
  expect(proj.data.panels).toHaveLength(4);
  await page.reload();
  await expect(rows).toHaveCount(4);
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '全部重來' }).click();
  await expect(rows).toHaveCount(0);
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles({
    name: saved.name,
    mimeType: 'application/json',
    buffer: Buffer.from(saved.bytes),
  });
  await expect(rows).toHaveCount(4);
  await expect(page.getByRole('textbox', { name: '表名', exact: true })).toHaveValue('今天的天氣');
  expect(errors).toEqual([]);
});

for (const width of [390, 360, 320]) {
  test(`${width} 寬：每個分頁沒有橫向捲動`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const errors = await open(page);
    await loadExample(page);
    for (const name of ['隨機表', '按鈕圖', '盤面', '匯出']) {
      await tab(page, name).click();
      await noHorizontalScroll(page);
    }
    expect(errors).toEqual([]);
  });
}

test('視覺基準 390', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page);
  await loadExample(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot('table-buttons-390.png', {
    fullPage: true,
    mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
  });
  expect(errors).toEqual([]);
});

test('視覺基準 1280', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = await open(page);
  await loadExample(page);
  await tab(page, '盤面').click();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot('table-buttons-1280.png', {
    mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
  });
  expect(errors).toEqual([]);
});
