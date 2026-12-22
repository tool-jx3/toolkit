/**
 * 地點關係圖產生器（建置產物 tools/point-map/）的端對端測試：
 * - 開頁畫面、兩個範例、頁尾只有靈感來源；
 * - 畫：拖出地點、點一下、多邊形、拉路線（拖到空白處新增地點、點兩下連起來）、塗鴉、符號；
 * - 改：拖曳移動（裡面的符號跟著走）、控制點、方向鍵連按一步復原、彎折、右鍵選單、鍵盤加地點與路線、刪除、複製；
 * - 樓層：加頁、搬到別頁、跨頁的小牌按兩下跳過去、刪頁；
 * - 玩家版：只能看；PNG 和「把未公開的東西真的刪掉」的那一份逐位元組相同（圖上沒有留下任何痕跡）；
 * - 未公開的地點裡的符號、塗鴉：改位置、搬到別頁一起走，路過的不帶走、蓋到時說一句，刪掉那個地點時改成未公開；都未公開時清單與匯出怎麼寫；
 * - 匯出（單頁、多頁、整組 ZIP、透明底）、清單、列印的內容、送到劇本排版台（真的貼上）；
 * - 背景圖與專案檔 ZIP、自動儲存、「新的地圖」與上次的作業、自動排列；
 * - 觸控（一指畫、長按選單）、390／360／320 寬沒有橫向捲動、深淺色、視覺基準 1280、390。
 */
import { readFileSync } from 'node:fs';
import { type Browser, expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { blankDoc, type Doc, newPage, newPlace } from '../../src/tools/point-map/model';
import { SAMPLES } from '../../src/tools/point-map/samples';
import { holdKey, undoCount } from '../helpers/holdKey';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('point-map') ?? { id: 'point-map', status: 'next' })}/`;
const KEY = 'trpg-toolkit:point-map';

const board = (page: Page) => page.getByTestId('board');
const exportPanel = (page: Page) => page.getByRole('region', { name: '匯出' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });

async function open(page: Page, start?: RegExp | string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '地點關係圖產生器' })).toBeVisible();
  if (start) await begin(page, start);
  return errors;
}

async function begin(page: Page, name: RegExp | string) {
  await page.getByRole('button', { name }).first().click();
  await expect(board(page)).toHaveAttribute('data-view', /./);
}

/** 開一份自己做的地圖（當成自動儲存的內容） */
async function openDoc(page: Page, d: Doc) {
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [KEY, JSON.stringify({ state: { data: d }, version: 1 })] as const,
  );
  const errors = await open(page);
  await expect(board(page)).toHaveAttribute('data-view', /./);
  return errors;
}

const doc = (page: Page): Promise<Doc> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.state.data, KEY);
const place = async (page: Page, name: string) => {
  const p = (await doc(page)).pages.flatMap((g) => g.places).find((q) => q.name === name);
  if (!p) throw new Error(`沒有「${name}」`);
  return p;
};

/** 紙上的位置 → 畫面上的位置 */
async function at(page: Page, x: number, y: number) {
  const [ox, oy, k] = ((await board(page).getAttribute('data-view')) ?? '').split(',').map(Number);
  const box = await board(page).locator('canvas').first().boundingBox();
  if (!box) throw new Error('沒有畫布');
  return { x: box.x + ox + x * k, y: box.y + oy + y * k };
}

async function click(page: Page, x: number, y: number, opts?: { button?: 'right' }) {
  const p = await at(page, x, y);
  await page.mouse.click(p.x, p.y, opts);
}

type P2 = readonly [number, number];
async function drag(page: Page, a: P2, b: P2, key?: 'Shift' | 'Alt') {
  const s = await at(page, ...a);
  const e = await at(page, ...b);
  if (key) await page.keyboard.down(key);
  await page.mouse.move(s.x, s.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++)
    await page.mouse.move(s.x + ((e.x - s.x) * i) / 8, s.y + ((e.y - s.y) * i) / 8);
  await page.mouse.up();
  if (key) await page.keyboard.up(key);
}

async function download(page: Page, trigger: () => Promise<unknown>) {
  const [dl] = await Promise.all([page.waitForEvent('download'), trigger()]);
  return {
    name: dl.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await dl.path()) as string)),
  };
}

/** 匯出一個檔（結果卡的檔名要對），下載它 */
async function exportOne(page: Page, name: string) {
  const panel = exportPanel(page);
  await panel.getByRole('button', { name: /^匯出 / }).click();
  const card = panel.getByTestId('export-result').filter({ hasText: name });
  const file = await download(page, () => card.getByRole('link', { name: '下載' }).click());
  expect(file.name).toBe(name);
  return file.bytes;
}

/** 匯出好幾頁，打包成 ZIP 下載 */
async function exportMany(page: Page, zipName: string) {
  const panel = exportPanel(page);
  await panel.getByRole('button', { name: /^匯出 / }).click();
  const zip = await download(page, () =>
    panel.getByTestId('export-batch').getByRole('button', { name: '打包成 ZIP' }).click(),
  );
  expect(zip.name).toBe(zipName);
  return unzipSync(zip.bytes);
}

/** PNG 解成 RGBA */
function pixels(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const { width, height, colorType } = readIhdr(chunks);
  const packed = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  const data = decodePixels(Buffer.concat(packed), width, height, colorType);
  return { width, height, data };
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function closeToasts(page: Page) {
  for (const b of await page.getByRole('button', { name: '關閉通知' }).all()) await b.click();
  await expect(page.getByRole('button', { name: '關閉通知' })).toHaveCount(0);
  await page.mouse.move(0, 0);
}

test('開頁畫面、範例、頁尾；切換樓層與快捷鍵一覽', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('heading', { name: '要畫哪裡的地圖？' })).toBeVisible();
  await begin(page, /白鷺館/);
  await expect(page.getByTestId('page-tab')).toHaveText(['1F', '2F', '地下室']);
  await expect(page.getByTestId('list-text')).toContainText('2 大廳');
  await expect(page.getByTestId('list-text')).toContainText('↑ 7 長廊（2F，樓梯）');
  await page.getByTestId('page-tab').nth(2).click();
  await expect(board(page)).toHaveAttribute('data-page', 'b1');
  await page.keyboard.press('PageUp');
  await expect(board(page)).toHaveAttribute('data-page', 'f2');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toHaveText('靈感來源：ilkkahanninen/mapmaker');
  await expect(footer.getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/ilkkahanninen/mapmaker',
  );
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog')).toContainText('切換 GM 版／玩家版');
  await page.keyboard.press('Escape');
  /* 重新整理：回到剛才的地圖，不再顯示開頁畫面 */
  await page.reload();
  await expect(board(page)).toHaveAttribute('data-page', 'f2');
  expect(errors).toEqual([]);
});

test('畫一張：地點、多邊形、路線、塗鴉、符號', async ({ page }) => {
  const errors = await open(page, '空白開始');
  await page.keyboard.press('r');
  await expect(board(page)).toHaveAttribute('data-tool', 'place');
  await drag(page, [203, 198], [421, 320]);
  /* 畫好就能直接打名字，工具回到選取 */
  await page.keyboard.type('大廳');
  await expect(board(page)).toHaveAttribute('data-tool', 'select');
  expect(await place(page, '大廳')).toMatchObject({ x: 200, y: 200, w: 220, h: 120 });
  /* 點一下：預設大小，以點的地方為中心 */
  await page.getByTestId('tool-place').click();
  await click(page, 810, 250);
  await page.keyboard.type('書房');
  expect(await place(page, '書房')).toMatchObject({ x: 720, y: 200, w: 180, h: 100 });
  /* 從地點拖到地點 */
  await page.getByTestId('tool-route').click();
  await drag(page, [310, 260], [800, 260]);
  await page.getByLabel('標示文字').fill('15 分鐘');
  /* 拖到空白處：新增地點並接上，一步復原 */
  await page.getByTestId('tool-route').click();
  await drag(page, [310, 260], [310, 600]);
  await page.keyboard.type('地窖');
  await expect.poll(async () => (await doc(page)).routes.length).toBe(2);
  /* 多邊形：點第一個角完成；Backspace 退一點 */
  await page.keyboard.press('Escape');
  await page.getByTestId('tool-poly').click();
  await click(page, 900, 500);
  await click(page, 1100, 500);
  await click(page, 1160, 560);
  await page.keyboard.press('Backspace');
  await click(page, 1100, 700);
  await click(page, 1000, 640);
  await page.keyboard.press('Enter');
  await page.keyboard.type('山洞');
  const cave = await place(page, '山洞');
  expect(cave).toMatchObject({ shape: 'poly', x: 900, y: 500, w: 200, h: 200 });
  expect(cave.corners).toHaveLength(4);
  /* 點一個、再點另一個 */
  await page.getByTestId('tool-route').click();
  await click(page, 800, 260);
  await expect(page.getByTestId('board-hint')).toContainText('再點要連到的地點');
  await click(page, 1040, 560);
  await expect.poll(async () => (await doc(page)).routes.length).toBe(3);
  /* 換成祕道：自動未公開；換回門不會自動公開 */
  await page.getByRole('radio', { name: '祕道' }).click();
  await expect(page.getByRole('switch', { name: '未公開' })).toBeChecked();
  await page.getByRole('radio', { name: '門', exact: true }).click();
  await expect(page.getByRole('switch', { name: '未公開' })).toBeChecked();
  await page.getByTestId('tool-pen').click();
  await drag(page, [500, 700], [700, 780]);
  await page.getByTestId('tool-mark').click();
  await page.getByRole('button', { name: '骷髏' }).click();
  await click(page, 600, 500);
  const d = await doc(page);
  expect(d.pages[0].doodles).toHaveLength(1);
  expect(d.pages[0].marks[0]).toMatchObject({ symbol: 'skull', x: 600, y: 500 });
  await expect(page.getByTestId('list-text')).toContainText('→ 2 書房（15 分鐘）');
  expect(errors).toEqual([]);
});

test('改：拖曳、裡面的符號跟著走、控制點、方向鍵、彎折、右鍵選單、復原', async ({ page }) => {
  const errors = await open(page, /白鷺館/);
  /* 書房裡的眼睛跟著走；對齊格線 */
  const eye = async () => (await doc(page)).pages[0].marks.find((m) => m.id === 'm3');
  const before = await eye();
  await drag(page, [1090, 520], [1053, 617]);
  expect(await place(page, '書房')).toMatchObject({ x: 1020, y: 520 });
  expect(await eye()).toMatchObject({ x: (before?.x ?? 0) - 40, y: (before?.y ?? 0) + 100 });
  await page.keyboard.press('Control+z');
  expect(await place(page, '書房')).toMatchObject({ x: 1060, y: 420 });
  expect(await eye()).toEqual(before);
  /* Alt：不對齊格線 */
  await click(page, 250, 520);
  await drag(page, [250, 520], [257, 523], 'Alt');
  expect((await place(page, '餐廳')).x).toBeGreaterThan(163);
  expect((await place(page, '餐廳')).x).toBeLessThan(171);
  await page.keyboard.press('Control+z');
  /* 右下的控制點 */
  await drag(page, [340, 540], [400, 580]);
  expect(await place(page, '餐廳')).toMatchObject({ x: 160, y: 420, w: 240, h: 160 });
  /* 方向鍵連按 4 下＝一步復原 */
  await holdKey(page, 'ArrowRight', { n: 4 });
  await expect.poll(async () => (await place(page, '餐廳')).x).toBe(240);
  expect(await undoCount(page, async () => (await place(page, '餐廳')).x === 160)).toBe(1);
  /* 路線：拖曳中間的圓點彎折、按兩下拿掉 */
  await click(page, 720, 680);
  await expect(page.getByText('1 玄關 — 2 大廳')).toBeVisible();
  await drag(page, [720, 645], [820, 660]);
  const bends = async () => (await doc(page)).routes[0].bends;
  expect(await bends()).toEqual([{ x: 820, y: 660 }]);
  const b = await at(page, 820, 660);
  await page.mouse.dblclick(b.x, b.y);
  expect(await bends()).toEqual([]);
  /* 右鍵：改成未公開、刪除 */
  await click(page, 1160, 250, { button: 'right' });
  const menu = page.getByTestId('context-menu');
  await menu.getByRole('menuitem', { name: '改成未公開' }).click();
  expect((await place(page, '溫室')).secret).toBe(true);
  await click(page, 1160, 250, { button: 'right' });
  await menu.getByRole('menuitem', { name: '刪除' }).click();
  const d = await doc(page);
  expect(d.pages[0].places).toHaveLength(5);
  expect(d.routes.some((r) => r.b === 'green')).toBe(false);
  /* 空白處：加地點 */
  await click(page, 1010, 770, { button: 'right' });
  await menu.getByRole('menuitem', { name: '在這裡加地點' }).click();
  await page.keyboard.type('車庫');
  expect(await place(page, '車庫')).toMatchObject({ x: 920, y: 720 });
  expect(errors).toEqual([]);
});

test('框選、一起移動、複製、刪除；Esc 取消選取', async ({ page }) => {
  await open(page, /白鷺館/);
  await drag(page, [120, 130], [420, 580], 'Shift');
  await expect(board(page)).toHaveAttribute('data-selected', /dining.*kitchen|kitchen.*dining/);
  await drag(page, [180, 200], [220, 220]);
  expect(await place(page, '餐廳')).toMatchObject({ x: 200, y: 440 });
  expect(await place(page, '廚房')).toMatchObject({ x: 200, y: 200 });
  const routes = (await doc(page)).routes.length;
  await page.keyboard.press('Control+d');
  const d = await doc(page);
  expect(d.pages[0].places).toHaveLength(8);
  /* 兩個之間的路線一起複製 */
  expect(d.routes).toHaveLength(routes + 1);
  await page.keyboard.press('Delete');
  expect((await doc(page)).pages[0].places).toHaveLength(6);
  await click(page, 720, 770);
  await expect(board(page)).toHaveAttribute('data-selected', 'porch');
  /* 鍵盤的選單鍵：選到的東西的選單 */
  await page.getByRole('region', { name: '地圖', exact: true }).press('Shift+F10');
  const item = page.getByTestId('context-menu').getByRole('menuitem', { name: '改成多邊形' });
  await expect(item).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(item).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(board(page)).toHaveAttribute('data-selected', '');
});

test('打字中直接點別的地點：打字算一步，之後的動作另外算', async ({ page }) => {
  await open(page, /白鷺館/);
  await click(page, 250, 520);
  await page.getByTestId('place-name').fill('大餐廳');
  /* 沒有先離開欄位，直接拖別的地點 */
  await drag(page, [250, 200], [290, 200]);
  expect(await place(page, '廚房')).toMatchObject({ x: 200 });
  await page.keyboard.press('Control+z');
  expect(await place(page, '廚房')).toMatchObject({ x: 160 });
  expect(await place(page, '大餐廳')).toBeTruthy();
  await page.keyboard.press('Control+z');
  expect(await place(page, '餐廳')).toBeTruthy();
});

test('只用鍵盤與欄位：加地點、連路線、改編號', async ({ page }) => {
  await open(page, '空白開始');
  for (const name of ['一號', '二號', '三號']) {
    await page.getByTestId('add-place').press('Enter');
    await expect(page.getByTestId('place-name')).toBeFocused();
    await page.keyboard.type(name);
    await page.getByRole('button', { name: '回到清單' }).press('Enter');
  }
  await page.getByRole('list', { name: '這一頁的地點' }).getByText('1 一號').click();
  await page.getByRole('combobox', { name: '加一條路線到' }).press('Enter');
  await page.getByRole('option', { name: '3 三號' }).press('Enter');
  await page.getByRole('button', { name: '連過去' }).press('Enter');
  await expect(page.getByText('1 一號 — 3 三號')).toBeVisible();
  await page.getByRole('combobox', { name: '方向' }).press('Enter');
  await page.getByRole('option', { name: '單向：1 一號 → 3 三號' }).press('Enter');
  await expect(page.getByTestId('checks')).toContainText('1 一號 → 3 三號 只有單向，過去就回不來');
  await expect(page.getByTestId('checks')).toContainText('沒有路可以到：2 二號');
  /* 檢查的「前往」 */
  await page
    .getByTestId('checks')
    .getByRole('listitem')
    .filter({ hasText: '二號' })
    .getByRole('button', { name: '前往' })
    .click();
  await expect(page.getByTestId('place-name')).toHaveValue('二號');
  await page.getByRole('button', { name: '編號與樓層' }).click();
  await page.getByRole('spinbutton', { name: '編號' }).fill('1');
  await page.keyboard.press('Enter');
  expect((await doc(page)).pages[0].places.map((p) => p.name)).toEqual(['二號', '一號', '三號']);
});

test('樓層：加頁、搬到別頁變成跨頁的連結、小牌按兩下跳過去、刪頁', async ({ page }) => {
  const errors = await open(page, /白鷺館/);
  await click(page, 1160, 190);
  await page.getByRole('button', { name: '編號與樓層' }).click();
  await page.getByRole('combobox', { name: '搬到別頁' }).click();
  await page.getByRole('option', { name: '2F' }).click();
  await expect(board(page)).toHaveAttribute('data-page', 'f2');
  await expect(page.getByTestId('exits')).toContainText('↓ 5 書房（1F，門，霧面玻璃）');
  /* 回到 1F，按兩下「↑ 長廊」跳到 2F */
  await page.getByTestId('page-tab').first().click();
  await expect(page.getByTestId('list-text')).toContainText('↑ 6 長廊');
  const badge = await at(page, 720, 380);
  await page.mouse.dblclick(badge.x, badge.y);
  await expect(board(page)).toHaveAttribute('data-page', 'f2');
  await expect(board(page)).toHaveAttribute('data-selected', 'corridor');
  await page.getByRole('button', { name: '加一頁' }).click();
  await expect(page.getByTestId('page-tab')).toHaveText(['1F', '2F', '4F', '地下室']);
  await tab(page, '樓層').click();
  await page.getByTestId('page-name').fill('閣樓');
  await expect(page.getByTestId('page-tab').nth(2)).toHaveText('閣樓');
  /* 刪 2F：先問，連到它的路線一起刪 */
  await page.getByTestId('page-tab').nth(1).click();
  await page.getByRole('button', { name: '刪除這一頁' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
  const d = await doc(page);
  expect(d.pages.map((p) => p.name)).toEqual(['1F', '閣樓', '地下室']);
  expect(d.routes.some((r) => r.a === 'corridor' || r.b === 'corridor')).toBe(false);
  expect(errors).toEqual([]);
});

/** 把未公開的東西真的刪掉的那一份 */
function stripped(d: Doc): Doc {
  const pages = d.pages
    .filter((p) => !p.secret && p.places.some((q) => !q.secret))
    .map((p) => ({
      ...p,
      memo: '',
      places: p.places
        .filter((q) => !q.secret)
        .map((q) => ({ ...q, memo: '', tags: [], people: [] })),
      marks: p.marks.filter((m) => !m.secret),
    }));
  const here = new Set(pages.flatMap((p) => p.places.map((q) => q.id)));
  return {
    ...d,
    pages,
    routes: d.routes.filter((r) => !r.secret && here.has(r.a) && here.has(r.b)),
  };
}

test('玩家版：只能看；匯出的 PNG 和真的刪掉未公開的那一份逐位元組相同', async ({
  page,
  browser,
}) => {
  test.slow();
  const src = SAMPLES[1].doc();
  const errors = await openDoc(page, src);
  /* 預覽切到玩家版：不能點選、不能改 */
  await page.getByRole('radio', { name: '玩家版' }).first().click();
  await expect(page.getByTestId('board-hint')).toContainText('玩家拿到的就是這樣');
  await click(page, 690, 430);
  await expect(board(page)).toHaveAttribute('data-selected', '');
  await expect(page.getByTestId('tool-place')).toBeDisabled();
  await page.keyboard.press('b');
  await click(page, 690, 430);
  await expect(board(page)).toHaveAttribute('data-selected', 'station');

  const a = await exportMany(page, '第七盞燈_玩家版.zip');
  const open2 = await browser.newContext();
  const page2 = await open2.newPage();
  await openDoc(page2, stripped(src));
  const b = await exportMany(page2, '第七盞燈_玩家版.zip');
  expect(Object.keys(a)).toEqual(['第七盞燈_玩家版_霧港市區.png', '第七盞燈_玩家版_港邊.png']);
  expect(Object.keys(b)).toEqual(Object.keys(a));
  for (const name of Object.keys(a)) expect(Buffer.compare(a[name], b[name]), name).toBe(0);
  /* PNG 裡沒有另外寫文字（標題、備註不會留在檔案的附註裡） */
  for (const png of Object.values(a))
    expect(parseChunks(png).some((c) => /^(tEXt|iTXt|zTXt)$/.test(c.type))).toBe(false);

  /* 清單切到玩家版：沒有任何 GM 的字 */
  const list = page.getByTestId('list-text');
  await page.getByTestId('list-audience').getByRole('radio', { name: '玩家版' }).click();
  await expect(list).toContainText('1 霧港車站');
  for (const w of ['排水道', '洞穴', 'GM', '出沒', '未公開', '起點'])
    await expect(list).not.toContainText(w);
  await open2.close();
  expect(errors).toEqual([]);
});

test('未公開的地點裡的符號與塗鴉：改位置、搬頁一起走，刪掉時改成未公開；全部未公開時的說明', async ({
  page,
}) => {
  const room = (id: string, name: string, x: number, y: number, secret = false) =>
    newPlace({ id, name, x, y, secret });
  const src: Doc = {
    ...blankDoc('1F'),
    title: '測試',
    pages: [
      newPage('1F', {
        id: 'g1',
        places: [room('hall', '大廳', 200, 200), room('morgue', '藏屍間', 600, 400, true)],
        marks: [
          {
            id: 'm1',
            symbol: 'skull',
            x: 690,
            y: 450,
            size: 60,
            turn: 0,
            ink: 'ink',
            secret: false,
          },
        ],
        doodles: [{ id: 's1', pts: [580, 390, 800, 510], width: 4, ink: 'ink', secret: false }],
      }),
      newPage('B1', { id: 'g2', places: [room('well', '水井', 200, 600)] }),
    ],
  };
  const errors = await openDoc(page, src);
  /* 選骷髏：開關關著，也說明玩家版看不到 */
  await click(page, 690, 450);
  await expect(page.getByText('畫在未公開的地點裡，玩家版本來就看不到。')).toBeVisible();
  /* X 欄打數字：裡面的一起走 */
  await click(page, 620, 485);
  await expect(board(page)).toHaveAttribute('data-selected', 'morgue');
  const x = page.getByRole('spinbutton', { name: 'X', exact: true });
  await x.click();
  await x.fill('900');
  await x.press('Enter');
  const at0 = (await doc(page)).pages[0];
  expect(at0.marks[0]).toMatchObject({ x: 990, y: 450, secret: false });
  expect(at0.doodles[0].pts).toEqual([880, 390, 1100, 510]);
  /* 搬到 B1：骷髏與叉跟著去 */
  await page.getByRole('button', { name: '編號與樓層' }).click();
  await page.getByRole('combobox', { name: '搬到別頁' }).click();
  await page.getByRole('option', { name: 'B1' }).click();
  await expect(board(page)).toHaveAttribute('data-page', 'g2');
  const moved = (await doc(page)).pages;
  expect([moved[0].marks.length, moved[0].doodles.length]).toEqual([0, 0]);
  expect([moved[1].marks[0].id, moved[1].doodles[0].id]).toEqual(['m1', 's1']);
  /* 刪掉藏屍間：留下來的改成未公開，並說一句 */
  await page.getByRole('button', { name: '刪除', exact: true }).click();
  await expect(
    page.getByText('玩家版原本看不到的，改成「未公開」：符號與塗鴉 2 個', { exact: true }),
  ).toBeVisible();
  const left = (await doc(page)).pages[1];
  expect([left.marks[0].secret, left.doodles[0].secret]).toEqual([true, true]);
  await closeToasts(page);

  /* 剩下的地點也都未公開：清單、匯出、列印說明是沒有公開，不是還沒有地點 */
  for (const [tabAt, y] of [
    [1, 650],
    [0, 250],
  ]) {
    await page.getByTestId('page-tab').nth(tabAt).click();
    await click(page, 290, y);
    await page.getByRole('switch', { name: '未公開' }).click();
  }
  await page.getByTestId('list-audience').getByRole('radio', { name: '玩家版' }).click();
  await expect(page.getByText('這一版沒有公開的地點。', { exact: true })).toBeVisible();
  const panel = exportPanel(page);
  await expect(panel).toContainText('玩家版 PNG：沒有公開的地點。');
  await expect(panel).not.toContainText('1×1');
  await expect(panel.getByRole('button', { name: /^匯出 / })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('方向鍵：路過的公開符號留在原地；停在它上面時說一句', async ({ page }) => {
  const src: Doc = {
    ...blankDoc('1F'),
    pages: [
      newPage('1F', {
        id: 'g1',
        places: [
          newPlace({ id: 'hall', name: '大廳', x: 100, y: 600 }),
          newPlace({ id: 'morgue', name: '藏屍間', x: 100, y: 200, w: 200, h: 140, secret: true }),
        ],
        marks: [
          { id: 'k', symbol: 'key', x: 700, y: 270, size: 60, turn: 0, ink: 'ink', secret: false },
        ],
      }),
    ],
  };
  const errors = await openDoc(page, src);
  const keyAt = async () => (await doc(page)).pages[0].marks[0];
  const covered = page.getByText('被未公開的地點蓋到，玩家版看不到了：符號 1 個', { exact: true });
  await click(page, 130, 320);
  await expect(board(page)).toHaveAttribute('data-selected', 'morgue');
  await holdKey(page, 'ArrowRight', { n: 10, shift: true });
  await expect.poll(async () => (await place(page, '藏屍間')).x).toBe(1100);
  expect(await keyAt()).toMatchObject({ x: 700, secret: false });
  await page.keyboard.press('Control+z');
  expect(await place(page, '藏屍間')).toMatchObject({ x: 100 });
  /* 停在鑰匙上 */
  await holdKey(page, 'ArrowRight', { n: 5, shift: true });
  await expect(covered).toBeVisible();
  expect(await keyAt()).toMatchObject({ x: 700, secret: false });
  await closeToasts(page);
  /* 拖曳也說 */
  await page.keyboard.press('Control+z');
  await drag(page, [130, 320], [660, 320]);
  await expect(covered).toHaveCount(1);
  expect(await keyAt()).toMatchObject({ x: 700, secret: false });
  expect(errors).toEqual([]);
});

test('匯出：單頁的尺寸、透明底、整張紙、整組 ZIP', async ({ page }) => {
  test.slow();
  const errors = await open(page, /白鷺館/);
  const panel = exportPanel(page);
  await panel.getByRole('radio', { name: 'GM 版 PNG' }).click();
  await panel.getByRole('radio', { name: '這一頁' }).click();
  await panel.getByRole('radio', { name: '整張紙' }).click();
  await panel.getByRole('switch', { name: '透明底' }).click();
  const px = pixels(await exportOne(page, '白鷺館_GM版_1F.png'));
  expect(px).toMatchObject({ width: 1400, height: 900 });
  /* 角落是透明的，玄關那一塊不是 */
  expect(px.data[3]).toBe(0);
  expect(px.data[(740 * 1400 + 700) * 4 + 3]).toBe(255);
  await panel.getByRole('switch', { name: '透明底' }).click();
  await panel.getByRole('radio', { name: '有東西的地方' }).click();
  const crop = pixels(await exportOne(page, '白鷺館_GM版_1F.png'));
  expect(crop.width).toBeLessThan(1400);

  await panel.getByRole('radio', { name: '整組 ZIP' }).click();
  const files = unzipSync(await exportOne(page, '白鷺館.zip'));
  expect(Object.keys(files).sort()).toEqual(
    [
      'GM版/白鷺館_GM版_1F.png',
      'GM版/白鷺館_GM版_2F.png',
      'GM版/白鷺館_GM版_地下室.png',
      'GM版/白鷺館_GM版_地點清單.md',
      'GM版/白鷺館_GM版_地點清單.txt',
      '玩家版/白鷺館_玩家版_1F.png',
      '玩家版/白鷺館_玩家版_2F.png',
      '玩家版/白鷺館_玩家版_地點清單.md',
      '玩家版/白鷺館_玩家版_地點清單.txt',
    ].sort(),
  );
  expect(strFromU8(files['GM版/白鷺館_GM版_地點清單.txt'])).toContain('12 密室（未公開）');
  const pub = strFromU8(files['玩家版/白鷺館_玩家版_地點清單.md']);
  expect(pub).toContain('### 9 主人的臥室');
  expect(pub).not.toMatch(/密室|酒窖|沒有門|白川|座鐘慢了/);
  /* 整頁未公開：玩家版「這一頁」不能匯出，說明原因 */
  await panel.getByRole('radio', { name: '玩家版 PNG' }).click();
  await panel.getByRole('radio', { name: '這一頁' }).click();
  await page.getByTestId('page-tab').nth(2).click();
  await expect(panel).toContainText('這一頁不在玩家版裡');
  expect(errors).toEqual([]);
});

test('列印：每頁地圖加清單；玩家版的列印文件沒有未公開的東西', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => undefined;
  });
  const errors = await open(page, /白鷺館/);
  await page.getByRole('button', { name: '列印', exact: true }).click();
  const frame = page.locator('iframe[data-paged-print]');
  const html = async () => (await frame.getAttribute('srcdoc')) ?? '';
  await page.getByTestId('print').click();
  await expect(frame).toHaveCount(1);
  await expect(page.getByTestId('print')).toBeEnabled();
  const gm = await html();
  expect(gm.match(/class="map"/g)).toHaveLength(3);
  expect(gm).toContain('size:210mm 297mm');
  expect(gm).toContain('座鐘慢了三十七分鐘');
  await page.getByRole('radio', { name: 'A4 橫' }).click();
  await page.getByTestId('print-audience').getByRole('radio', { name: '玩家版' }).click();
  await page.getByRole('switch', { name: '省墨（白底線稿）' }).click();
  await page.getByTestId('print').click();
  await expect.poll(html).toContain('size:297mm 210mm');
  await expect(page.getByTestId('print')).toBeEnabled();
  const pub = await html();
  expect(pub.match(/class="map"/g)).toHaveLength(2);
  expect(pub).toContain('挑高兩層的大廳');
  expect(pub.replace(/data:image[^"]+/g, '')).not.toMatch(/密室|酒窖|沒有門|白川|座鐘慢了|地下室/);
  expect(errors).toEqual([]);
});

test('送到劇本排版台：複製、開新分頁、在它的文字欄貼上變成段落', async ({ page, context }) => {
  test.slow();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, /白鷺館/);
  const [editor] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('send-editor').click(),
  ]);
  await editor.waitForLoadState();
  expect(editor.url()).toContain('/scenario-editor/');
  const text = await editor.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^:::title\n白鷺館（GM 版）\n:::\n\n# 1F\n/);
  /* 等它把作品開好（之前貼上的會被開好的作品蓋掉） */
  await expect(editor.getByText(/已開啟「/)).toBeVisible({ timeout: 20_000 });
  const field = editor.getByRole('textbox').filter({ hasText: /./ }).first();
  await field.click();
  await editor.keyboard.press('Control+v');
  await expect(editor.getByText(/已貼上 \d+ 個段落/)).toBeVisible();
  await expect(editor.locator('body')).toContainText('2 大廳');
  /* 下載：純文字與 Markdown */
  await page.bringToFront();
  await page.getByRole('radio', { name: 'Markdown' }).click();
  const md = await download(page, () => page.getByRole('button', { name: '下載' }).click());
  expect(md.name).toBe('白鷺館_GM版_地點清單.md');
  expect(strFromU8(md.bytes)).toContain('### 1 玄關');
});

test('背景圖、專案檔 ZIP 讀回、新的地圖與上次的作業', async ({ page, browser }) => {
  test.slow();
  const errors = await open(page, /白鷺館/);
  await tab(page, '樓層').click();
  const px = new Uint8Array(280 * 180 * 4).fill(255);
  for (let i = 0; i < 280 * 180; i++) px.set([200, 40, 40], i * 4);
  const png = Buffer.from(await encodePng(px, 280, 180));
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: '平面圖.png', mimeType: 'image/png', buffer: png });
  await expect.poll(async () => (await doc(page)).pages[0].backdrop?.scale).toBe(5);
  await page.getByRole('switch', { name: '只在 GM 版' }).click();
  await page.getByRole('button', { name: '專案' }).click();
  const zip = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  expect(zip.name).toBe('白鷺館.zip');
  const saved = await doc(page);

  /* 另一個瀏覽器從開頁畫面讀回：內容相同、圖也在 */
  const ctx = await browser.newContext();
  const other = await ctx.newPage();
  await open(other);
  const chooser = other.waitForEvent('filechooser');
  await other.evaluate(() => 0);
  await other.getByRole('button', { name: '開啟專案檔…' }).click();
  await (await chooser).setFiles({
    name: zip.name,
    mimeType: 'application/zip',
    buffer: Buffer.from(zip.bytes),
  });
  await other.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(board(other)).toHaveAttribute('data-page', 'f1');
  expect(await doc(other)).toEqual(saved);
  await exportPanel(other).getByRole('radio', { name: 'GM 版 PNG' }).click();
  await exportPanel(other).getByRole('radio', { name: '這一頁' }).click();
  await exportPanel(other).getByRole('radio', { name: '整張紙' }).click();
  const gm = pixels(await exportOne(other, '白鷺館_GM版_1F.png'));
  expect([...gm.data.slice(0, 3)]).toEqual([200, 40, 40]);
  await exportPanel(other).getByRole('radio', { name: '玩家版 PNG' }).click();
  const pub = pixels(await exportOne(other, '白鷺館_玩家版_1F.png'));
  expect([...pub.data.slice(0, 3)]).not.toEqual([200, 40, 40]);
  await ctx.close();

  /* 新的地圖：回到開頁畫面，可以回到上次的作業（圖還在） */
  await closeToasts(page);
  await page.getByRole('button', { name: '專案' }).click();
  await page.getByRole('menuitem', { name: '新的地圖…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '開始新的' }).click();
  await expect(page.getByRole('heading', { name: '要畫哪裡的地圖？' })).toBeVisible();
  expect((await doc(page)).pages[0].places).toHaveLength(0);
  await page.getByRole('button', { name: '回到上次的作業' }).click();
  await expect(page.getByTestId('page-tab')).toHaveCount(3);
  expect((await doc(page)).pages[0].backdrop?.image.name).toBe('平面圖.png');
  expect(errors).toEqual([]);
});

test('外觀：五種風格、配色、自己改顏色、玩家版不顯示編號；自動排列', async ({ page }) => {
  const errors = await open(page, /白鷺館/);
  await tab(page, '外觀').click();
  for (const name of ['手繪筆記', '地鐵路線圖', '黑板', '線稿', '剪紙']) {
    await page.getByRole('radio', { name }).click();
    await expect(page.getByRole('radio', { name })).toBeChecked();
  }
  await page.getByRole('radio', { name: '晚霞' }).click();
  expect((await doc(page)).look.palette).toEqual({ cutout: 'dusk' });
  await page.getByRole('radio', { name: '不顯示' }).click();
  await page.getByTestId('list-audience').getByRole('radio', { name: '玩家版' }).click();
  await expect(page.getByTestId('list-text')).toContainText('→ 大廳（門）');
  await page.getByRole('button', { name: '自動排列' }).click();
  await expect(page.getByText('已自動排列（可以復原）', { exact: true })).toBeVisible();
  expect((await place(page, '玄關')).y).not.toBe(720);
  await page.keyboard.press('Control+z');
  expect(await place(page, '玄關')).toMatchObject({ x: 620, y: 720 });
  expect(errors).toEqual([]);
});

test('減少動態與淺色也能用；改壞的存檔開得起來', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const bad = { pages: [{ places: [{ id: 'x', name: 3, w: 'a' }, null] }], routes: [{ a: 'x' }] };
  const errors = await openDoc(page, bad as unknown as Doc);
  await expect(page.getByTestId('list-text')).toContainText('1 （沒有名字）');
  await expect(page.getByTestId('checks')).toContainText('沒有名字：1');
  expect(errors).toEqual([]);
});

/* ---------- 觸控 ---------- */

async function touchPage(browser: Browser, width: number, height = 800) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    acceptDownloads: true,
  });
  return { ctx, page: await ctx.newPage() };
}

test('觸控：一指畫地點、拖曳、長按選單', async ({ browser }) => {
  const { ctx, page } = await touchPage(browser, 390);
  const errors = await open(page, '空白開始');
  const cdp = await ctx.newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await board(page).scrollIntoViewIfNeeded();
  const swipe = async (a: P2, b: P2) => {
    const s = await at(page, ...a);
    const e = await at(page, ...b);
    await send('touchStart', s);
    for (let i = 1; i <= 6; i++)
      await send('touchMove', {
        x: s.x + ((e.x - s.x) * i) / 6,
        y: s.y + ((e.y - s.y) * i) / 6,
      });
    await send('touchEnd');
  };
  await page.getByTestId('tool-place').tap();
  await swipe([200, 200], [500, 400]);
  await expect.poll(async () => (await doc(page)).pages[0].places.length).toBe(1);
  /* 觸控不自動跳出鍵盤 */
  await expect(page.getByTestId('place-name')).not.toBeFocused();
  await swipe([350, 300], [650, 300]);
  await expect.poll(async () => (await doc(page)).pages[0].places[0].x).toBeGreaterThan(400);
  /* 長按：打開選單，不會順便移動 */
  const x0 = (await doc(page)).pages[0].places[0].x;
  await send('touchStart', await at(page, x0 + 100, 300));
  await expect(page.getByTestId('context-menu')).toBeVisible();
  await send('touchEnd');
  await expect(page.getByTestId('context-menu')).toBeVisible();
  await page.getByRole('menuitem', { name: '複製一份' }).tap();
  await expect.poll(async () => (await doc(page)).pages[0].places.length).toBe(2);
  expect((await doc(page)).pages[0].places[0].x).toBe(x0);
  expect(errors).toEqual([]);
  await ctx.close();
});

for (const width of [390, 360, 320])
  test(`${width} 寬：開頁畫面、三個分頁、選取、匯出區都沒有橫向捲動`, async ({ browser }) => {
    const { ctx, page } = await touchPage(browser, width);
    const errors = await open(page);
    await noHorizontalScroll(page);
    await begin(page, /白鷺館/);
    for (const name of ['樓層', '外觀', '地點']) {
      await tab(page, name).click();
      await noHorizontalScroll(page);
    }
    for (const id of ['place', 'route', 'pen', 'mark', 'select']) {
      await page.getByTestId(`tool-${id}`).click();
      await noHorizontalScroll(page);
    }
    await page.getByRole('list', { name: '這一頁的地點' }).getByText('2 大廳').click();
    await expect(page.getByTestId('place-name')).toHaveValue('大廳');
    await noHorizontalScroll(page);
    /* 按鈕都在畫面裡 */
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll('main button, main input, main textarea')]
        .filter((el) => {
          if (el.closest('[role=toolbar][aria-label=選符號]')) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5);
        })
        .map((el) => el.textContent || el.getAttribute('aria-label')),
    );
    expect(cut).toEqual([]);
    expect(errors).toEqual([]);
    await ctx.close();
  });

/* ---------- 視覺基準 ---------- */

test.describe('視覺基準', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });
  test('視覺回歸：1280 寬', async ({ page }) => {
    const errors = await open(page, /白鷺館/);
    await click(page, 720, 520);
    await expect(page.getByTestId('place-name')).toHaveValue('大廳');
    await closeToasts(page);
    await expect(page).toHaveScreenshot('point-map-1280.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });
});

test.describe('390 寬的視覺基準', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 800 } });
  test('視覺回歸：390 寬', async ({ page }) => {
    const errors = await open(page, /第七盞燈/);
    await closeToasts(page);
    await expect(page).toHaveScreenshot('point-map-390.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });
});
