/**
 * 雙時代地圖謎題（建置產物 next/era-map-puzzle/）的端對端測試：
 * - 開頁沒有錯誤、範例 1 檢算通過、頁尾只有靈感來源；
 * - 答案的整理、錯誤時「前往要修的地方」、匯出停用；三種線索（時之痕跡要填痕跡、只看位置一定連動）；
 * - 路線：手動指定、重新洗牌；
 * - 地點牌：拖曳（連動、各自移動）、吸附原位與 Alt、方向鍵連按一步復原、大小、重設；
 * - 自己的圖（兩張各用一張、配合圖片排列、長寬比的提醒）、專案檔 ZIP；
 * - 試玩走完一遍、顯示正確的牌；匯出（地圖、解答圖、GM 整組 ZIP、50%）、GM 台本；範例與空白題目；
 * - 390／360／320 寬沒有橫向捲動；視覺基準 1280、390。
 * - 第二批：給玩家的 HTML（離線開、擋掉所有外部請求：點牌、提示、位數不對、號碼不對、號碼對了＋演出、減少動態、390 寬）、
 *   對照頁、GM 整組加 HTML、帶團進行與診斷、兩圖比較、開鎖演出的預覽、結局空白的錯誤。
 * - 第三批：紙質與老化、跨時代的記號、UV（一步復原、匯出 UV 版）；玩家 HTML 的 UV 燈（離線、減少動態、390 寬）；
 *   CCFOLIA 每人一個房間（自我檢查、只有自己的資料、讀進房間 ZIP 工具）；從室內平面圖產生器送兩張圖過來（實際操作）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { type Browser, expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { checkRoomZip, readRoomZip } from '../../src/ccfolia/roomZip';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { holdKey, undoCount } from '../helpers/holdKey';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('era-map-puzzle') ?? { id: 'era-map-puzzle', status: 'next' })}/`;
const FLOOR_URL = `/${outputDir(getTool('floor-plan') ?? { id: 'floor-plan', status: 'next' })}/`;
const ROOM_ZIP_URL = `/${outputDir(getTool('room-zip') ?? { id: 'room-zip', status: 'next' })}/`;

type Pin = [number, number];

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '雙時代地圖謎題' })).toBeVisible();
  return errors;
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const board = (page: Page) => page.getByTestId('era-board');
const check = (page: Page) => page.getByTestId('check');
const exportPanel = (page: Page) => page.getByRole('region', { name: '匯出' });

async function pins(page: Page): Promise<[Pin[], Pin[]]> {
  return JSON.parse((await board(page).getAttribute('data-pins')) ?? '[]');
}

async function rects(page: Page): Promise<Record<string, [number, number, number, number]>> {
  await expect(board(page)).toHaveAttribute('data-rects', /A0/);
  return JSON.parse((await board(page).getAttribute('data-rects')) ?? '{}');
}

/** 預覽上某張牌（例 A0）的中央（頁面座標） */
async function centerOf(page: Page, key: string) {
  const canvas = board(page).locator('canvas').first();
  const box = await canvas.boundingBox();
  const r = (await rects(page))[key];
  if (!box || !r) throw new Error(`找不到 ${key}`);
  return { x: box.x + r[0] + r[2] / 2, y: box.y + r[1] + r[3] / 2 };
}

async function drag(page: Page, key: string, dx: number, dy: number, opts: { alt?: boolean } = {}) {
  const c = await centerOf(page, key);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  if (opts.alt) await page.keyboard.down('Alt');
  for (let i = 1; i <= 8; i++) await page.mouse.move(c.x + (dx * i) / 8, c.y + (dy * i) / 8);
  await page.mouse.up();
  if (opts.alt) await page.keyboard.up('Alt');
}

async function download(page: Page, click: () => Promise<unknown>) {
  const [dl] = await Promise.all([page.waitForEvent('download'), click()]);
  return {
    name: dl.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await dl.path()) as string)),
  };
}

const pngSize = (b: Uint8Array) => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { w: v.getUint32(16), h: v.getUint32(20) };
};

async function solidPng(name: string, w: number, h: number, rgb: [number, number, number]) {
  const px = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) px.set([...rgb, 255], i * 4);
  return { name, mimeType: 'image/png', buffer: Buffer.from(await encodePng(px, w, h)) };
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

/** 匯出區的「格式」下拉選單選一種 */
async function pickFormat(page: Page, label: string) {
  await exportPanel(page).getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: label, exact: true }).click();
  await expect(exportPanel(page).getByRole('combobox', { name: '格式' })).toHaveText(label);
}

async function loadExample(page: Page, name: string | RegExp) {
  await tab(page, '出題').click();
  await page.getByTestId('examples-open').click();
  await page.getByTestId('examples').getByRole('button', { name }).first().click();
  const confirm = page.getByRole('alertdialog');
  await confirm.getByRole('button', { name: '套用' }).click();
  await expect(page.getByTestId('examples')).toHaveCount(0);
}

test('開頁：範例 1 檢算通過、路線 4 步、頁尾只有靈感來源（F01～F05、F25）', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByTestId('check-status')).toHaveText('路線已檢算');
  await expect(check(page)).toHaveAttribute('data-errors', '0');
  await expect(page.getByTestId('steps').getByRole('button')).toHaveCount(4);
  await expect(page.getByTestId('steps')).toContainText('兒童房');
  await expect(board(page)).toHaveAttribute('data-linked', 'true');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'KIIN／ふたりの異時図' })).toHaveAttribute(
    'href',
    'https://kiin.booth.pm/items/9362382',
  );
  await expect(footer).not.toContainText('PRO');
  /* 快捷鍵一覽 */
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog')).toContainText('移動選取的牌 2 px');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('答案：全形與連字號自動整理；錯誤時停用匯出與試玩、前往要修的地方（F10、F25～F28）', async ({
  page,
}) => {
  const errors = await open(page);
  const answer = page.getByTestId('answer');
  await answer.fill('０４－１７');
  await expect(answer).toHaveValue('0417');
  await expect(check(page)).toHaveAttribute('data-errors', '0');
  await expect(page.getByTestId('steps')).toContainText('0');
  await answer.fill('12');
  await answer.blur();
  await expect(page.getByTestId('check-status')).toHaveText('要修正');
  await expect(check(page)).toContainText('答案「12」不是 3～6 位的數字');
  await expect(page.getByTestId('trial-open')).toBeDisabled();
  await expect(exportPanel(page).getByRole('button', { name: /^匯出 / })).toBeDisabled();
  /* GM 台本：有錯誤時不顯示內容，只說明原因 */
  await page.getByRole('button', { name: 'GM 台本' }).click();
  await expect(page.getByTestId('script-blocked')).toBeVisible();
  await expect(page.getByTestId('script-preview')).toHaveCount(0);
  await expect(page.getByTestId('script-download')).toBeDisabled();
  /* 房間名重複：前往要修的地方切到「地點」並聚焦 */
  await answer.fill('5555');
  await tab(page, '地點').click();
  await page.getByLabel('B 的房間名（地點 3）').fill('縫紉 間');
  await expect(check(page)).toContainText('B 有兩間都叫「縫紉間」（地點 1、3）');
  await expect(page.locator('[data-place="0"]')).toHaveAttribute('data-bad', 'true');
  await tab(page, '出題').click();
  await page.getByTestId('go-fix').click();
  await expect(tab(page, '地點')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#emp-room-1-0')).toBeFocused();
  expect(errors).toEqual([]);
});

test('線索：時之痕跡要寫痕跡；只看位置一定連動、各自移動時先問留哪一邊（F13～F15、F42）', async ({
  page,
}) => {
  const errors = await open(page);
  await page.getByRole('radio', { name: '時之痕跡' }).click();
  await expect(check(page)).toContainText('A 的地點 1 還沒有痕跡');
  await tab(page, '地點').click();
  for (let i = 0; i < 6; i++) {
    await page.getByLabel(`A 的痕跡（地點 ${i + 1}）`).fill(`舊東西${i}`);
    await page.getByLabel(`B 的痕跡（地點 ${i + 1}）`).fill(`新東西${i}`);
  }
  await expect(check(page)).toHaveAttribute('data-errors', '0');
  await expect(check(page)).toContainText('兩邊的痕跡能不能配成對要靠玩家推理');
  /* 各自移動之後換成只看位置：問要留哪一邊 */
  await tab(page, '地圖').click();
  await page.getByRole('radio', { name: '各自移動' }).click();
  await expect(board(page)).toHaveAttribute('data-linked', 'false');
  await drag(page, 'B2', -60, 40);
  const before = await pins(page);
  expect(before[1][2]).not.toEqual(before[0][2]);
  await tab(page, '出題').click();
  await page.getByRole('radio', { name: '只看位置' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '用 B 的位置' }).click();
  await expect(board(page)).toHaveAttribute('data-linked', 'true');
  const after = await pins(page);
  expect(after[0][2]).toEqual(before[1][2]);
  await tab(page, '地圖').click();
  await expect(page.getByRole('radio', { name: '各自移動' })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('路線：手動指定第 1 位的房間；重新洗牌前面要念的幾站一定換（F20～F23）', async ({ page }) => {
  const errors = await open(page);
  const steps = page.getByTestId('steps');
  await expect(steps.getByRole('button').first()).toContainText('兒童房');
  await page.getByRole('combobox', { name: '第 1 位由 B 念的房間' }).click();
  await page.getByRole('option', { name: /地點 3/ }).click();
  await expect(steps.getByRole('button').first()).toContainText('宴會廳');
  await expect(check(page)).toHaveAttribute('data-verified', 'true');
  for (let t = 0; t < 4; t++) {
    const was = await steps.innerText();
    await page.getByTestId('shuffle').click();
    await expect(steps).not.toHaveText(was);
    await expect(check(page)).toHaveAttribute('data-verified', 'true');
  }
  expect(errors).toEqual([]);
});

test('地點牌：拖曳連動、吸附原位與 Alt、各自移動、方向鍵連按一步復原、重設（F40～F46）', async ({
  page,
}) => {
  const errors = await open(page);
  const start = await pins(page);
  /* 連動：拖 A0，B0 跟著動 */
  await drag(page, 'A0', 40, 30);
  let now = await pins(page);
  expect(now[0][0][0]).toBeGreaterThan(start[0][0][0]);
  expect(now[1][0]).toEqual(now[0][0]);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await pins(page))[0][0]).toEqual(start[0][0]);
  /* 靠近原位時吸附：拖開一點再放回原位附近 */
  await drag(page, 'A1', 6, 6);
  await expect.poll(async () => (await pins(page))[0][1]).toEqual(start[0][1]);
  /* Alt 暫停吸附 */
  await drag(page, 'A1', 6, 6, { alt: true });
  await expect.poll(async () => (await pins(page))[0][1]).not.toEqual(start[0][1]);
  await page.keyboard.press('Control+z');
  /* 方向鍵：按住 6 下＝一步復原 */
  await board(page).click({ position: { x: 5, y: 5 } });
  await drag(page, 'A4', 0, 0);
  await expect(board(page)).toHaveAttribute('data-selected', 'A4');
  const before = (await pins(page))[0][4];
  await holdKey(page, 'ArrowRight', { n: 6 });
  await expect.poll(async () => (await pins(page))[0][4][0]).toBeGreaterThan(before[0]);
  const back = await undoCount(page, async () => (await pins(page))[0][4][0] === before[0]);
  expect(back).toBe(1);
  /* 各自移動：只動 B */
  await tab(page, '地圖').click();
  await page.getByRole('radio', { name: '各自移動' }).click();
  await drag(page, 'B3', 50, -20);
  now = await pins(page);
  expect(now[0][3]).toEqual(start[0][3]);
  expect(now[1][3]).not.toEqual(start[1][3]);
  /* 改回連動：兩邊不同時問要用哪一邊 */
  await page.getByRole('radio', { name: '兩邊連動' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '用 A 的位置' }).click();
  await expect(board(page)).toHaveAttribute('data-linked', 'true');
  /* 牌的大小：滑桿上用鍵盤連按＝一步復原，照按鍵的時間（處理得晚也一樣；F06） */
  const sizeSlider = page.getByRole('slider', { name: '牌的大小' });
  await sizeSlider.focus();
  await holdKey(page, 'ArrowLeft', { n: 4, gapMs: 1100 });
  await expect(board(page)).toHaveAttribute('data-size', '96');
  await sizeSlider.blur();
  const sizeBack = await undoCount(
    page,
    async () => (await board(page).getAttribute('data-size')) === '100',
  );
  expect(sizeBack).toBe(1);
  /* 牌的大小、重設配置 */
  await page.getByRole('spinbutton', { name: '牌的大小' }).fill('60');
  await page.getByRole('spinbutton', { name: '牌的大小' }).press('Enter');
  await expect(board(page)).toHaveAttribute('data-size', '60');
  await expect(check(page)).toContainText('牌只有 60%');
  await page.getByRole('button', { name: '重設配置' }).click();
  await expect(board(page)).toHaveAttribute('data-size', '100');
  expect((await pins(page))[0]).toEqual(start[0]);
  expect(errors).toEqual([]);
});

test('自己的圖：兩張各用一張、配合圖片排列、長寬比提醒、對調；專案檔 ZIP 存與開（F30～F34、F44、F07）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '地圖').click();
  const input = page.locator('input[type=file]').first();
  await input.setInputFiles([
    await solidPng('house_B.png', 900, 1200, [120, 90, 60]),
    await solidPng('house_A.png', 1600, 900, [60, 90, 120]),
  ]);
  await expect(page.getByTestId('image-A')).toContainText('house_A.png');
  await expect(page.getByTestId('image-B')).toContainText('house_B.png');
  /* 第一次放圖：牌在預設位置，配合圖片排列（48～70%） */
  const size = Number(await board(page).getAttribute('data-size'));
  expect(size).toBeGreaterThanOrEqual(48);
  expect(size).toBeLessThanOrEqual(70);
  await expect(check(page)).toContainText('兩張圖的寬高比一張 1.78、一張 0.75');
  await expect(check(page)).toHaveAttribute('data-errors', '0');
  await page.getByRole('button', { name: '對調 A、B 的圖' }).click();
  await expect(page.getByTestId('image-A')).toContainText('house_B.png');
  /* 專案檔：有圖時是 ZIP */
  await page.getByRole('button', { name: '專案' }).click();
  const saved = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  expect(saved.name).toMatch(/^雙時代地圖謎題_\d{8}\.zip$/);
  const files = unzipSync(saved.bytes);
  const proj = JSON.parse(strFromU8(files['project.json']));
  expect(proj).toMatchObject({ tool: 'era-map-puzzle', version: 1 });
  expect(Object.keys(files).filter((n) => n.startsWith('files/'))).toHaveLength(2);
  /* 回到內建平面圖，再開專案檔 */
  await page.getByRole('button', { name: '回到內建平面圖' }).click();
  await expect(page.getByTestId('image-A')).toContainText('內建平面圖');
  await page.getByRole('button', { name: '專案' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({
    name: saved.name,
    mimeType: 'application/zip',
    buffer: Buffer.from(saved.bytes),
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(page.getByTestId('image-A')).toContainText('house_B.png');
  await expect(page.getByTestId('image-B')).toContainText('house_A.png');
  expect(errors).toEqual([]);
});

test('試玩：照步驟點牌湊出答案、點錯時提示、顯示正確的牌（F60、F61）', async ({ page }) => {
  const errors = await open(page);
  await page.getByTestId('trial-open').click();
  const dlg = page.getByRole('dialog');
  const sheet = dlg.getByTestId('trial-sheet');
  /* 範例 1：A 先開口（休息區）→ B 兒童房 2 → A 售票處 7 → B 閣樓 1 → A 修復工作室 9 */
  await expect(sheet).toHaveAttribute('data-side', 'A');
  await expect(dlg.getByTestId('trial-heading')).toHaveText('休息區');
  await sheet.getByRole('button', { name: 'A 的「修復工作室」' }).click();
  await expect(dlg.getByTestId('trial-feedback')).toHaveText('這張牌對不上，換一張試試。');
  await sheet.getByRole('button', { name: 'A 的「休息區」' }).click();
  await expect(dlg.getByTestId('trial-feedback')).toHaveText(
    '你對 B 說：「休息區」那間的紋章是「羽毛」。',
  );
  await expect(dlg.getByTestId('trial-next')).toHaveText('交給 B');
  const path: [string, string][] = [
    ['B', '兒童房'],
    ['A', '售票處'],
    ['B', '閣樓'],
    ['A', '修復工作室'],
  ];
  for (const [side, room] of path) {
    await dlg.getByTestId('trial-next').click();
    await expect(sheet).toHaveAttribute('data-side', side);
    if (room === '閣樓') {
      await dlg.getByTestId('trial-reveal').click();
      await expect(dlg.getByTestId('trial-feedback')).toHaveText('是「閣樓」這張。');
    }
    await sheet.getByRole('button', { name: `${side} 的「${room}」` }).click();
    if (room === '兒童房')
      await expect(dlg.getByTestId('trial-feedback')).toHaveText(
        '念出「2」。接著你對 A 說：「麻將間」那間的紋章是「鈴鐺」。',
      );
  }
  await expect(dlg.getByTestId('trial-feedback')).toHaveText('念出「9」，4 位都湊齊了。');
  await expect(dlg.getByTestId('trial-digits')).toHaveText('2 7 1 9');
  await dlg.getByTestId('trial-next').click();
  await expect(dlg.getByTestId('trial-code')).toHaveText('2719');
  await expect(dlg.getByTestId('trial-done')).toContainText('寶盒的鎖');
  expect(errors).toEqual([]);
});

test('匯出：A、B 的地圖（全尺寸、50%）、解答圖、GM 整組 ZIP、GM 台本（F70～F74）', async ({
  page,
}) => {
  const errors = await open(page);
  const panel = exportPanel(page);
  const fmt = (name: string) => ({ click: () => pickFormat(page, name) });
  await panel.getByRole('button', { name: '匯出 A、B 的地圖（PNG）' }).click();
  const batch = page.getByTestId('export-batch');
  await expect(batch.getByTestId('export-result')).toHaveCount(2);
  const a = await download(page, () => batch.getByRole('link', { name: '下載' }).first().click());
  expect(a.name).toMatch(/^地圖A_[A-Z0-9]{5}\.png$/);
  expect(pngSize(a.bytes)).toEqual({ w: 1440, h: 1656 });
  const code = a.name.slice(4, 9);
  /* 50% */
  await panel.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: /^50%/ }).click();
  await panel.getByRole('button', { name: '匯出 A、B 的地圖（PNG）' }).click();
  const half = await download(page, () =>
    page.getByTestId('export-batch').getByRole('link', { name: '下載' }).last().click(),
  );
  expect(half.name).toBe(`地圖B_${code}.png`);
  expect(pngSize(half.bytes)).toEqual({ w: 720, h: 828 });
  await panel.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: /^100%/ }).click();
  /* 解答圖 */
  await fmt('解答圖（PNG）').click();
  await panel.getByRole('button', { name: '匯出 解答圖（PNG）' }).click();
  const key = await download(page, () =>
    page.getByTestId('export-batch').getByRole('link', { name: '下載' }).first().click(),
  );
  expect(key.name).toBe(`解答圖A_${code}.png`);
  expect(pngSize(key.bytes)).toEqual({ w: 1440, h: 1656 });
  /* GM 整組 ZIP */
  await fmt('GM 整組（ZIP）').click();
  await panel.getByRole('button', { name: '匯出 GM 整組（ZIP）' }).click();
  const zip = await download(page, () =>
    page.getByTestId('export-result').getByRole('link', { name: '下載' }).click(),
  );
  expect(zip.name).toBe(`雙時代地圖謎題_GM_${code}.zip`);
  const entries = unzipSync(zip.bytes);
  expect(Object.keys(entries).sort()).toEqual(
    [
      `A/地圖A_${code}.png`,
      `A/地圖A_${code}.html`,
      `B/地圖B_${code}.png`,
      `B/地圖B_${code}.html`,
      `GM/解答圖A_${code}.png`,
      `GM/解答圖B_${code}.png`,
      `GM/GM台本_${code}.txt`,
      `GM/對照頁_${code}.html`,
      `GM/CCFOLIA房間A_${code}.zip`,
      `GM/CCFOLIA房間B_${code}.zip`,
      '說明.txt',
    ].sort(),
  );
  const script = strFromU8(entries[`GM/GM台本_${code}.txt`]);
  expect(script).toContain('答案：2719（4 位）');
  expect(script).toContain('第 1 位　B 找到「兒童房」→ 念「2」');
  expect(script).toContain('　　下一個是「麻將間」，B 說：「麻將間」的紋章是「鈴鐺」。');
  /* GM 台本的下載 */
  await page.getByRole('button', { name: 'GM 台本' }).click();
  const txt = await download(page, () => page.getByTestId('script-download').click());
  expect(txt.name).toBe(`GM台本_${code}.txt`);
  expect(strFromU8(txt.bytes)).toBe(script);
  expect(errors).toEqual([]);
});

/* ---------- 第二批：給玩家的 HTML、對照頁、帶團進行 ---------- */

/** 匯出區選格式、匯出（第三批起 7 種格式，「格式」是下拉選單） */
async function exportAs(page: Page, label: string) {
  await pickFormat(page, label);
  await exportPanel(page)
    .getByRole('button', { name: `匯出 ${label}` })
    .click();
}

/** 在擋掉所有外部請求的新分頁（file://）打開 HTML；回傳頁面、主控台錯誤與被擋的請求 */
async function openOffline(
  browser: Browser,
  html: string,
  file: string,
  opts: { width?: number; reduced?: boolean } = {},
) {
  writeFileSync(file, html);
  const ctx = await browser.newContext({
    viewport: { width: opts.width ?? 1280, height: 900 },
    reducedMotion: opts.reduced ? 'reduce' : 'no-preference',
  });
  const blocked: string[] = [];
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('file://') || u.startsWith('data:')) return route.continue();
    blocked.push(u);
    return route.abort();
  });
  const pg = await ctx.newPage();
  const errors: string[] = [];
  pg.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  pg.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await pg.goto(`file://${file}`);
  return { pg, ctx, errors, blocked };
}

test('給玩家的 HTML：離線打開，點牌、提示一段一段開、位數不對、號碼不對、號碼對了看自己的結局與演出（F100～F103）', async ({
  page,
  browser,
}, info) => {
  const errors = await open(page);
  await loadExample(page, /照相館的寄件盒/);
  await expect(check(page)).toHaveAttribute('data-verified', 'true');
  await exportAs(page, '給玩家（ZIP）');
  const batch = page.getByTestId('export-batch');
  await expect(batch.getByTestId('export-result')).toHaveCount(2);
  const zipA = await download(page, () =>
    batch.getByRole('link', { name: '下載' }).first().click(),
  );
  expect(zipA.name).toMatch(/^玩家A_[A-Z0-9]{5}\.zip$/);
  const code = zipA.name.slice(4, 9);
  const filesA = unzipSync(zipA.bytes);
  expect(Object.keys(filesA).sort()).toEqual([`地圖A_${code}.html`, `地圖A_${code}.png`].sort());
  const htmlA = strFromU8(filesA[`地圖A_${code}.html`]);
  /* 結局加密了：明文不在檔裡 */
  expect(htmlA).not.toContain('寄件盒喀的一聲彈開');
  expect(htmlA).not.toContain('盒子打開了');
  const {
    pg,
    ctx,
    errors: e2,
    blocked,
  } = await openOffline(browser, htmlA, info.outputPath('a.html'));
  await expect(pg.getByRole('heading', { level: 1, name: '照相館的寄件盒' })).toBeVisible();
  /* 點牌 */
  await pg.locator('[data-ep-spot="1"]').click();
  await expect(pg.locator('[data-ep="read"]')).toContainText('「烘豆室」');
  await expect(pg.locator('[data-ep-spot="1"]')).toHaveAttribute('aria-pressed', 'true');
  /* 提示：第 2 段要先開第 1 段 */
  await expect(pg.getByRole('button', { name: '看提示 2' })).toBeDisabled();
  await pg.getByRole('button', { name: '看提示 1' }).click();
  await expect(pg.getByRole('button', { name: '看提示 2' })).toBeEnabled();
  /* 放大、整張 */
  await pg.getByRole('button', { name: '放大' }).click();
  await expect(pg.locator('[data-ep="zval"]')).toHaveText('150%');
  await pg.getByRole('button', { name: '整張' }).click();
  await expect(pg.locator('[data-ep="zval"]')).toHaveText('100%');
  /* 號碼鎖 */
  const input = pg.getByLabel('輸入號碼（4 位數）');
  await input.fill('30');
  await pg.getByRole('button', { name: '開鎖' }).click();
  await expect(pg.locator('[data-ep="msg"]')).toHaveText('要 4 位數字，再數一次。');
  await input.fill('1234');
  await pg.getByRole('button', { name: '開鎖' }).click();
  await expect(pg.locator('[data-ep="msg"]')).toHaveText('鎖沒有開。兩個人再把湊到的數字對一遍。');
  await expect(pg.locator('[data-ep="ending"]')).toBeHidden();
  await input.fill('３０８６');
  await pg.getByRole('button', { name: '開鎖' }).click();
  const dlg = pg.getByRole('dialog', { name: '鎖打開了' });
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.er-is-envelope')).toBeVisible();
  await expect(dlg).toContainText('寄件盒喀的一聲彈開');
  expect(await pg.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
  await dlg.getByRole('button', { name: '關閉' }).click();
  await expect(dlg).toHaveCount(0);
  await expect(pg.locator('[data-ep="ending"]')).toBeFocused();
  await expect(pg.locator('[data-ep="endingText"]')).toContainText('寄件盒喀的一聲彈開');
  expect(blocked).toEqual([]);
  expect(e2).toEqual([]);
  await ctx.close();

  /* B：自己的結局；減少動態時沒有動畫；390 寬沒有橫向捲動 */
  const zipB = await download(page, () => batch.getByRole('link', { name: '下載' }).last().click());
  expect(zipB.name).toBe(`玩家B_${code}.zip`);
  const htmlB = strFromU8(unzipSync(zipB.bytes)[`地圖B_${code}.html`]);
  const b = await openOffline(browser, htmlB, info.outputPath('b.html'), {
    width: 390,
    reduced: true,
  });
  await noHorizontalScroll(b.pg);
  await b.pg.getByLabel('輸入號碼（4 位數）').fill('3086');
  await b.pg.getByRole('button', { name: '開鎖' }).click();
  const dlgB = b.pg.getByRole('dialog', { name: '鎖打開了' });
  await expect(dlgB).toContainText('盒子打開了');
  expect(await b.pg.evaluate(() => document.getAnimations().length)).toBe(0);
  await noHorizontalScroll(b.pg);
  expect(b.blocked).toEqual([]);
  expect(b.errors).toEqual([]);
  await b.ctx.close();
  expect(errors).toEqual([]);
});

test('對照頁與 GM 整組：兩張疊在一起、並排、標出路線；GM 整組加上兩個 HTML 與對照頁（F104、F107、F108）', async ({
  page,
  browser,
}, info) => {
  const errors = await open(page);
  await exportAs(page, '對照頁（HTML）');
  const after = await download(page, () =>
    page.getByTestId('export-result').getByRole('link', { name: '下載' }).click(),
  );
  expect(after.name).toMatch(/^對照頁_[A-Z0-9]{5}\.html$/);
  const code = after.name.slice(4, 9);
  const o = await openOffline(browser, strFromU8(after.bytes), info.outputPath('after.html'));
  await expect(o.pg.getByRole('heading', { level: 1, name: '霧鐘館的留聲機' })).toBeVisible();
  const stage = o.pg.locator('[data-ec="stage"]');
  await expect(stage).toHaveAttribute('data-mode', 'wipe');
  await o.pg.getByRole('radio', { name: '半透明疊合' }).click();
  await expect(stage).toHaveAttribute('data-mode', 'fade');
  await o.pg.getByRole('radio', { name: '並排' }).click();
  await expect(stage).toHaveAttribute('data-mode', 'side');
  const before = await o.pg.locator('[data-ec="b"]').getAttribute('src');
  await o.pg.getByLabel('標出路線（換成解答圖）').check();
  expect(await o.pg.locator('[data-ec="b"]').getAttribute('src')).not.toBe(before);
  await o.pg.getByText('兩個人的結局').click();
  await expect(o.pg.getByText('寶盒的鎖喀一聲打開')).toBeVisible();
  expect(o.blocked).toEqual([]);
  expect(o.errors).toEqual([]);
  await o.ctx.close();
  /* GM 整組 */
  await exportAs(page, 'GM 整組（ZIP）');
  const zip = await download(page, () =>
    page.getByTestId('export-result').getByRole('link', { name: '下載' }).click(),
  );
  expect(Object.keys(unzipSync(zip.bytes)).sort()).toEqual(
    [
      `A/地圖A_${code}.png`,
      `A/地圖A_${code}.html`,
      `B/地圖B_${code}.png`,
      `B/地圖B_${code}.html`,
      `GM/解答圖A_${code}.png`,
      `GM/解答圖B_${code}.png`,
      `GM/GM台本_${code}.txt`,
      `GM/對照頁_${code}.html`,
      `GM/CCFOLIA房間A_${code}.zip`,
      `GM/CCFOLIA房間B_${code}.zip`,
      '說明.txt',
    ].sort(),
  );
  expect(strFromU8(unzipSync(zip.bytes)['說明.txt'])).toContain('號碼鎖只是演出，不是保密');
  expect(errors).toEqual([]);
});

test('帶團進行：開場、每一位的線索與數字、診斷、提示一段一段開、結束後的結局、兩圖比較（F105～F107）', async ({
  page,
}) => {
  const errors = await open(page);
  await page.getByTestId('live-open').click();
  const live = page.getByRole('dialog', { name: /帶團進行/ });
  await expect(live.getByTestId('live-say')).toHaveText(
    '等 A 說出「休息區」的紋章「羽毛」——這一步還沒有數字。',
  );
  await live.getByTestId('live-next').click();
  await expect(live.getByTestId('live-expect')).toHaveText('B 應該找到「兒童房」，念出「2」。');
  await expect(live.getByTestId('live-then')).toHaveText(
    '接著 B 會說：「麻將間」的紋章是「鈴鐺」。',
  );
  /* 診斷：念的人反了、房間不對、數字不對、都對 */
  const diag = live.getByTestId('diag');
  const result = diag.getByTestId('diag-result');
  await expect(result).toHaveAttribute('data-kind', 'empty');
  await diag.getByRole('radio', { name: 'A' }).click();
  await diag.getByTestId('diag-digit').fill('2');
  await expect(result).toHaveText('念的人反了：這一位由 B 念。');
  await diag.getByRole('radio', { name: 'B' }).click();
  await diag.getByRole('combobox').click();
  await page.getByRole('option', { name: /^閣樓/ }).click();
  await expect(result).toHaveText('房間不對：這一位的牌是「兒童房」。');
  await diag.getByRole('combobox').click();
  await page.getByRole('option', { name: /^兒童房/ }).click();
  await expect(result).toHaveAttribute('data-kind', 'ok');
  await expect(diag.getByTestId('diag-tip')).toHaveText(
    'B 對了！下一站是你圖上的「麻將間」，請把它的紋章「鈴鐺」告訴對方。',
  );
  await diag.getByTestId('diag-digit').fill('5');
  await expect(result).toHaveAttribute('data-kind', /digit|otherMap/);
  /* 提示 */
  await expect(live.getByTestId('live-hint-open-1')).toBeDisabled();
  await live.getByTestId('live-hint-open-0').click();
  await expect(live.getByTestId('live-hint-0')).toContainText('B 念第 1 位');
  await expect(live.getByTestId('live-hint-open-1')).toBeEnabled();
  /* 結束後 */
  for (let i = 0; i < 4; i++) await live.getByTestId('live-next').click();
  await expect(live.getByTestId('live-ending')).toContainText('寶盒的鎖喀一聲打開');
  await live.getByTestId('live-compare').click();
  const cmp = page.getByRole('dialog', { name: '兩圖比較' });
  await expect(cmp.getByTestId('compare-stage').locator('img')).toHaveCount(2);
  await expect(cmp.getByTestId('compare-stage')).toHaveAttribute('data-mode', 'wipe');
  await cmp.getByRole('radio', { name: '並排' }).click();
  await expect(cmp.getByTestId('compare-stage')).toHaveAttribute('data-mode', 'side');
  await page.keyboard.press('Escape');
  /* 關掉比較回到帶團進行，還在結束後 */
  await expect(live.getByTestId('live-step')).toHaveAttribute('data-step', '4');
  expect(errors).toEqual([]);
});

test('號碼鎖與演出：結局空白時報錯（前往要修的地方到故事分頁）、關掉號碼鎖就不報；演出的預覽（F101、F102、D13）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '故事').click();
  await page.getByLabel('解開之後').fill('');
  await page.getByLabel('解開之後').blur();
  await expect(check(page)).toContainText('結局還空著');
  await expect(page.getByTestId('trial-open')).toBeDisabled();
  await tab(page, '出題').click();
  await page.getByTestId('go-fix').click();
  await expect(tab(page, '故事')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#emp-ending')).toBeFocused();
  await page.getByRole('switch', { name: '玩家的 HTML 有號碼鎖' }).click();
  await expect(check(page)).toHaveAttribute('data-errors', '0');
  await page.getByRole('switch', { name: '玩家的 HTML 有號碼鎖' }).click();
  await page.getByLabel('解開之後').fill('門開了。');
  await page.getByLabel('解開之後').blur();
  await expect(check(page)).toHaveAttribute('data-errors', '0');
  /* 演出：選「門」看預覽 */
  await page.getByTestId('effect').click();
  await page.getByRole('option', { name: /^門/ }).click();
  await page.getByTestId('effect-preview-0').click();
  const preview = page.getByTestId('effect-preview');
  await expect(preview.locator('.er-is-door')).toBeVisible();
  await expect(preview).toContainText('門開了。');
  await preview.getByRole('button', { name: '關閉' }).click();
  await expect(preview).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('範例與空白題目；重新整理後還原（F05、F08）', async ({ page }) => {
  const errors = await open(page);
  await loadExample(page, /舊宿舍的門禁時間/);
  await expect(page.getByLabel('標題')).toHaveValue('舊宿舍的門禁時間');
  await expect(page.getByRole('radio', { name: '時之痕跡' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(check(page)).toHaveAttribute('data-verified', 'true');
  await expect(page.getByTestId('steps').getByRole('button')).toHaveCount(5);
  await page.reload();
  await expect(page.getByLabel('標題')).toHaveValue('舊宿舍的門禁時間');
  await loadExample(page, /山線小站的電報機/);
  await expect(page.getByTestId('steps').getByRole('button')).toHaveCount(6);
  await expect(board(page)).toHaveAttribute('data-linked', 'true');
  await loadExample(page, /空白題目/);
  await expect(page.getByLabel('標題')).toHaveValue('');
  await expect(page.getByTestId('check-status')).toHaveText('要修正');
  await page.keyboard.press('Control+z');
  await expect(page.getByLabel('標題')).toHaveValue('山線小站的電報機');
  expect(errors).toEqual([]);
});

/* ---------- 第三批：紙質與老化、跨時代的記號、UV、CCFOLIA 房間、從平面圖帶圖 ---------- */

/** PNG 的平均亮度（0～255） */
function meanLuma(bytes: Uint8Array): number {
  const chunks = parseChunks(bytes);
  const { width, height, colorType } = readIhdr(chunks);
  const z = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(z, width, height, colorType);
  let sum = 0;
  for (let i = 0; i < px.length; i += 4)
    sum += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
  return sum / (px.length / 4);
}

test('第三批：紙質與老化（一步復原）、跨時代的記號、UV 燈的預覽、匯出 UV 版（F110～F115）', async ({
  page,
}) => {
  const errors = await open(page);
  /* 先存一張沒加工的 B */
  await exportAs(page, 'A、B 的地圖（PNG）');
  const plainB = await download(page, () =>
    page.getByTestId('export-batch').getByRole('link', { name: '下載' }).last().click(),
  );
  const code0 = plainB.name.slice(4, 9);
  await tab(page, '地圖').click();
  await page
    .getByRole('radiogroup', { name: '設定哪一張' })
    .getByRole('radio', { name: /^B/ })
    .click();
  await page.getByTestId('finish-texture').click();
  await page.getByRole('option', { name: '羊皮紙', exact: true }).click();
  /* 滑桿用鍵盤連按：一串算一步 */
  const sun = page.getByRole('slider', { name: '日曬（B）' });
  await sun.focus();
  await holdKey(page, 'ArrowRight', { n: 12 });
  await expect(sun).toHaveAttribute('aria-valuenow', '12');
  expect(await undoCount(page, async () => (await sun.getAttribute('aria-valuenow')) === '0')).toBe(
    1,
  );
  await page.keyboard.press('Control+y');
  await expect(sun).toHaveAttribute('aria-valuenow', '12');
  await page.getByRole('slider', { name: '污漬（B）' }).focus();
  await page.keyboard.press('End');
  await page
    .getByRole('radiogroup', { name: '摺痕' })
    .getByRole('radio', { name: '十字折' })
    .click();
  await page.getByTestId('finish-reseed').click();
  /* 跨時代的記號：B 留下、A 看到痕跡；便利貼的字 10 個字以內 */
  await expect(
    page
      .getByRole('radiogroup', { name: '記號留在哪個時代' })
      .getByRole('radio', { name: 'B 留下，A 看到痕跡' }),
  ).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('combobox', { name: '地點 1 的記號' }).click();
  await page.getByRole('option', { name: /便利貼 → 膠痕/ }).click();
  await page.getByLabel('地點 1 的便利貼上的字').fill('窗台底下有東西請記得看一下');
  await expect(page.getByLabel('地點 1 的便利貼上的字')).toHaveValue('窗台底下有東西請記得');
  await page.getByRole('combobox', { name: '地點 4 的記號' }).click();
  await page.getByRole('option', { name: /焦痕 → 碳化/ }).click();
  /* 記號都放得下：沒有「擠不下」的提醒 */
  await expect(check(page)).not.toContainText('擠不下');
  /* UV：只有 A 有訊息 */
  await tab(page, '故事').click();
  await page.getByTestId('uv-0').fill('鐘擺後面的牆是空心的。');
  await page.getByTestId('uv-0').blur();
  /* 預覽的 UV 燈 */
  await page.getByTestId('uv-tool').click();
  await expect(board(page)).toHaveAttribute('data-uv', 'true');
  await page.getByTestId('uv-tool').click();
  await expect(board(page)).toHaveAttribute('data-uv', 'false');
  /* 匯出：B 的紙換了，FILE 代碼也換了 */
  await exportAs(page, 'A、B 的地圖（PNG）');
  const agedB = await download(page, () =>
    page.getByTestId('export-batch').getByRole('link', { name: '下載' }).last().click(),
  );
  const code = agedB.name.slice(4, 9);
  expect(code).not.toBe(code0);
  expect(pngSize(agedB.bytes)).toEqual({ w: 1440, h: 1656 });
  expect(Buffer.from(agedB.bytes).equals(Buffer.from(plainB.bytes))).toBe(false);
  /* UV 版：只有 A（B 沒有訊息），整張暗下來 */
  await exportAs(page, 'UV 版地圖（PNG）');
  const batch = page.getByTestId('export-batch');
  await expect(batch.getByTestId('export-result')).toHaveCount(1);
  const uvA = await download(page, () => batch.getByRole('link', { name: '下載' }).click());
  expect(uvA.name).toBe(`UV地圖A_${code}.png`);
  expect(pngSize(uvA.bytes)).toEqual({ w: 1440, h: 1656 });
  expect(meanLuma(uvA.bytes)).toBeLessThan(60);
  /* 範例 1 重新套用：第三批的東西都沒有，FILE 代碼和第二批相同（D44） */
  await loadExample(page, /霧鐘館的留聲機/);
  await exportAs(page, 'A、B 的地圖（PNG）');
  const back = await download(page, () =>
    page.getByTestId('export-batch').getByRole('link', { name: '下載' }).last().click(),
  );
  expect(back.name).toBe(`地圖B_${code0}.png`);
  expect(code0).toBe('DK3D3');
  expect(errors).toEqual([]);
});

test('第三批：玩家的 HTML 的 UV 燈（離線、減少動態、390 寬）（F115）', async ({
  page,
  browser,
}, info) => {
  const errors = await open(page);
  await loadExample(page, /照相館的寄件盒/);
  await exportAs(page, '給玩家（ZIP）');
  const batch = page.getByTestId('export-batch');
  await expect(batch.getByTestId('export-result')).toHaveCount(2);
  const zipA = await download(page, () =>
    batch.getByRole('link', { name: '下載' }).first().click(),
  );
  const code = zipA.name.slice(4, 9);
  const htmlA = strFromU8(unzipSync(zipA.bytes)[`地圖A_${code}.html`]);
  const a = await openOffline(browser, htmlA, info.outputPath('uv-a.html'));
  const uv = a.pg.getByRole('button', { name: 'UV 燈' });
  await expect(uv).toHaveAttribute('aria-pressed', 'false');
  const img = a.pg.locator('[data-ep="uvimg"]');
  await expect(img).toHaveCSS('opacity', '0');
  await uv.click();
  await expect(uv).toHaveAttribute('aria-pressed', 'true');
  await expect(a.pg.locator('[data-ep="read"]')).toHaveText(
    'UV 燈下浮現的字：吧台最下面那塊木板是活動的。',
  );
  await expect(img).toHaveCSS('opacity', '1');
  expect(await img.evaluate((el) => getComputedStyle(el).transitionDuration)).not.toBe('0s');
  /* 放大之後 UV 版跟著放大（在同一層裡） */
  await a.pg.getByRole('button', { name: '放大' }).click();
  expect(await img.evaluate((el) => !!el.closest('[data-ep="layer"]'))).toBe(true);
  await uv.click();
  await expect(uv).toHaveAttribute('aria-pressed', 'false');
  await expect(a.pg.locator('[data-ep="read"]')).toHaveText(
    '看不清楚的牌點一下，內容會寫在這一列。',
  );
  expect(a.blocked).toEqual([]);
  expect(a.errors).toEqual([]);
  await a.ctx.close();
  /* B：減少動態、390 寬 */
  const zipB = await download(page, () => batch.getByRole('link', { name: '下載' }).last().click());
  const htmlB = strFromU8(unzipSync(zipB.bytes)[`地圖B_${code}.html`]);
  const b = await openOffline(browser, htmlB, info.outputPath('uv-b.html'), {
    width: 390,
    reduced: true,
  });
  await noHorizontalScroll(b.pg);
  const uvB = b.pg.getByRole('button', { name: 'UV 燈' });
  await uvB.click();
  const imgB = b.pg.locator('[data-ep="uvimg"]');
  expect(await imgB.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  expect(await imgB.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  await expect(b.pg.locator('[data-ep="read"]')).toContainText('暗房的紅燈後面');
  await noHorizontalScroll(b.pg);
  expect(b.blocked).toEqual([]);
  expect(b.errors).toEqual([]);
  await b.ctx.close();
  /* 範例 1 沒有 UV 訊息：沒有 UV 燈的按鈕 */
  await loadExample(page, /霧鐘館的留聲機/);
  await exportAs(page, '給玩家（ZIP）');
  const plain = await download(page, () =>
    page.getByTestId('export-batch').getByRole('link', { name: '下載' }).first().click(),
  );
  const plainHtml = strFromU8(unzipSync(plain.bytes)[`地圖A_${plain.name.slice(4, 9)}.html`]);
  expect(plainHtml).not.toContain('data-ep="uvbtn"');
  expect(errors).toEqual([]);
});

test('第三批：CCFOLIA 每人一個房間（自我檢查、只有自己的資料、讀進房間 ZIP 工具）（F116）', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = await open(page);
  await loadExample(page, /照相館的寄件盒/);
  await exportAs(page, 'CCFOLIA 房間（ZIP）');
  const batch = page.getByTestId('export-batch');
  await expect(batch.getByTestId('export-result')).toHaveCount(2, { timeout: 60_000 });
  const rooms = [
    await download(page, () => batch.getByRole('link', { name: '下載' }).first().click()),
    await download(page, () => batch.getByRole('link', { name: '下載' }).last().click()),
  ];
  const code = rooms[0].name.slice(11, 16);
  expect(rooms.map((r) => r.name)).toEqual([
    `CCFOLIA房間A_${code}.zip`,
    `CCFOLIA房間B_${code}.zip`,
  ]);
  const roomNames = [
    ['吧台', '烘豆室', '閱讀角', '手沖教室', '儲藏間', '露臺'],
    ['接待櫃台', '暗房', '攝影棚', '修片桌', '底片冷藏室', '老闆辦公室'],
  ];
  const uvText = ['吧台最下面那塊木板是活動的', '老闆把備用鑰匙藏在暗房的紅燈後面'];
  for (const [side, r] of rooms.entries()) {
    const check = await checkRoomZip(r.bytes);
    expect(check.ok, JSON.stringify(check.problems)).toBe(true);
    expect([check.imageCount, check.sceneCount, check.characterCount]).toEqual([2, 2, 0]);
    const read = readRoomZip(r.bytes);
    const json = read.json as { entities: Record<string, Record<string, Record<string, unknown>>> };
    const e = json.entities;
    const room = e.room as unknown as Record<string, unknown>;
    expect(room).toMatchObject({ fieldObjectFit: 'fill', fieldWidth: 60, fieldHeight: 46 });
    const scenes = Object.entries(e.scenes).sort((x, y) => Number(x[1].order) - Number(y[1].order));
    expect(scenes.map(([, s]) => s.name)).toEqual(['地圖', 'UV 燈']);
    expect(room.sceneId).toBe(scenes[0][0]);
    expect(room.foregroundUrl).toBe(scenes[0][1].foregroundUrl);
    expect(Object.values(e.notes).map((n) => n.name)).toEqual([
      '開場',
      '怎麼玩',
      '卡住的話 1',
      '卡住的話 2',
    ]);
    expect(Object.keys(e.items)).toHaveLength(0);
    /* 只有自己的資料：沒有對方的房間名、答案、結局、GM 備忘、UV 訊息的文字 */
    const text = JSON.stringify(json);
    for (const name of roomNames[1 - side]) expect(text).not.toContain(name);
    expect(text).not.toContain('3086');
    expect(text).not.toContain('寄件盒喀的一聲彈開');
    expect(text).not.toContain('盒子打開了');
    expect(text).not.toContain('演出範例');
    for (const t of uvText) expect(text).not.toContain(t);
    expect(read.images).toHaveLength(2);
    for (const img of read.images) expect(pngSize(img.data)).toEqual({ w: 2160, h: 1656 });
  }
  expect(errors).toEqual([]);
  /* 讀進房間 ZIP 工具：場景 2 */
  const p2 = await page.context().newPage();
  await p2.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await p2.goto(ROOM_ZIP_URL);
  await expect(p2.getByTestId('home-page')).toBeVisible();
  const [chooser] = await Promise.all([
    p2.waitForEvent('filechooser'),
    p2.getByRole('button', { name: '讀入房間 ZIP…' }).first().click(),
  ]);
  await chooser.setFiles({
    name: rooms[0].name,
    mimeType: 'application/zip',
    buffer: Buffer.from(rooms[0].bytes),
  });
  const confirm = p2.getByRole('alertdialog');
  const summary = p2.getByTestId('project-summary');
  await expect(confirm.or(summary.filter({ hasText: '場景 2' }))).toBeVisible({ timeout: 30_000 });
  if (await confirm.isVisible()) {
    await expect(confirm.getByTestId('room-import-counts')).toContainText(
      '場景 2 個・共用標記 0 個・螢幕面板 0 個・棋子 0 個・切入 0 個',
    );
    await confirm.getByRole('button', { name: '讀入', exact: true }).click();
  }
  await expect(summary).toContainText('場景 2');
  await expect(p2.locator('nav [data-nav="scenes"]').first()).toContainText('2');
  await p2.close();
});

test('第三批：從室內平面圖產生器送事件前後兩張過來，事件後＝A、事件前＝B，照房間擺牌（F117、floor-plan F344）', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  /* 記下平面圖寫進交接資料的房間（檢查牌擺在對的房間上） */
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      const v = value as { to?: string; name?: string; meta?: Record<string, unknown> };
      if (this.transaction.db.name === 'trpg-toolkit:handoff' && v?.to === 'era-map-puzzle')
        (window as unknown as { __eraSent: unknown }).__eraSent = {
          name: v.name,
          rooms: v.meta?.rooms,
          pair: v.meta?.pair
            ? {
                name: (v.meta.pair as { name: string }).name,
                rooms: (v.meta.pair as { rooms: unknown }).rooms,
              }
            : null,
        };
      return put.call(this, value, key);
    } as typeof put;
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(FLOOR_URL);
  await expect(page.getByRole('heading', { level: 1, name: '室內平面圖產生器' })).toBeVisible();
  await page.getByRole('button', { name: '範本' }).click();
  await page
    .getByTestId('template-dialog')
    .getByRole('button', { name: /老鋪町家/ })
    .click();
  const confirmTpl = page.getByRole('alertdialog');
  if (await confirmTpl.isVisible()) await confirmTpl.getByRole('button').last().click();
  await expect(page.getByText('已載入「老鋪町家（事件前後）」', { exact: true })).toBeVisible();
  await page.keyboard.press('Control+e');
  const dialog = page.getByTestId('export-dialog');
  await expect(dialog).toBeVisible();
  const send = page.getByTestId('export-send-era');
  await expect(send).toHaveAttribute('title', /事件後的圖當地圖 A、事件前的圖當地圖 B/);
  const [era] = await Promise.all([context.waitForEvent('page'), send.click()]);
  const eraErrors: string[] = [];
  era.on('pageerror', (e) => eraErrors.push(e.message));
  await era.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  const ask = era.getByRole('alertdialog');
  await expect(ask).toContainText('讀入室內平面圖產生器的圖？', { timeout: 30_000 });
  await expect(ask).toContainText('事件後當地圖 A、事件前當地圖 B');
  await expect(
    page.getByText('已把事件前後兩張圖送到雙時代地圖謎題（新分頁）', { exact: true }),
  ).toBeVisible();
  expect(await era.evaluate(() => location.hash)).toBe('');
  const sent = (await page.evaluate(
    () => (window as unknown as { __eraSent: unknown }).__eraSent,
  )) as {
    name: string;
    rooms: {
      width: number;
      height: number;
      list: { name: string; x: number; y: number; w: number; h: number; gm?: boolean }[];
    };
    pair: { name: string; rooms: typeof sent.rooms } | null;
  };
  expect(sent.name).toMatch(/_事件後$/);
  expect(sent.pair?.name).toMatch(/_事件前$/);
  expect(sent.pair?.rooms).toEqual(sent.rooms);
  await ask.getByRole('button', { name: /^換圖並照 \d 間房間擺牌$/ }).click();
  await expect(era.getByText('已換上事件前後的兩張圖。', { exact: true })).toBeVisible();
  await expect(era.getByText(/^6 張牌擺在房間上/)).toBeVisible();
  /* 擺完沒有檢算錯誤（第三批修正 M1：以前這個範本會有「牌疊在一起：地點 5 和 6」） */
  await expect(check(era)).toHaveAttribute('data-verified', 'true');
  await expect(era.getByTestId('check-status')).toHaveText('路線已檢算');
  /* A＝事件後、B＝事件前 */
  await era.getByRole('tab', { name: '地圖', exact: true }).click();
  await expect(era.getByTestId('image-A')).toContainText('事件後');
  await expect(era.getByTestId('image-B')).toContainText('事件前');
  /* 房間名與牌：每張牌的中心在那個地點的房間裡 */
  await era.getByRole('tab', { name: '地點', exact: true }).click();
  const names: string[][] = [[], []];
  for (const [s, L] of (['A', 'B'] as const).entries())
    for (let i = 1; i <= 6; i++)
      names[s].push(
        await era.getByRole('textbox', { name: `${L} 的房間名（地點 ${i}）` }).inputValue(),
      );
  expect(names[0]).toEqual(names[1]);
  const named = sent.rooms.list.filter((r) => r.name && !r.gm);
  expect(new Set(names[0]).size).toBe(6);
  for (const n of names[0]) expect(named.map((r) => r.name)).toContain(n);
  const b = era.getByTestId('era-board');
  await expect(b).toHaveAttribute('data-linked', 'true');
  const [pinsA] = JSON.parse((await b.getAttribute('data-pins')) ?? '[]') as [Pin[], Pin[]];
  /* 地圖範圍（1324 × 844，左上 58, 308）裡的圖 */
  const k = Math.min(1324 / sent.rooms.width, 844 / sent.rooms.height);
  const fx = 58 + (1324 - sent.rooms.width * k) / 2;
  const fy = 308 + (844 - sent.rooms.height * k) / 2;
  pinsA.forEach(([u, v], i) => {
    const x = (58 + 1324 * u - fx) / k;
    const y = (308 + 844 * v - fy) / k;
    const room = named.find((r) => r.name === names[0][i]);
    if (!room) throw new Error(`找不到 ${names[0][i]}`);
    expect(x, `地點 ${i + 1}`).toBeGreaterThanOrEqual(room.x - 1);
    expect(x, `地點 ${i + 1}`).toBeLessThanOrEqual(room.x + room.w + 1);
    expect(y, `地點 ${i + 1}`).toBeGreaterThanOrEqual(room.y - 1);
    expect(y, `地點 ${i + 1}`).toBeLessThanOrEqual(room.y + room.h + 1);
  });
  /* 一步復原就回到原本的範例 */
  await era.keyboard.press('Control+z');
  await era.getByRole('tab', { name: '地圖', exact: true }).click();
  await expect(era.getByTestId('image-A')).toContainText('內建平面圖');
  expect(errors).toEqual([]);
  expect(eraErrors).toEqual([]);
});

test('第三批修正：多層的範本（洋館）所有樓層排成一張送過來，牌擺開、沒有檢算錯誤（F117、3.20）', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(FLOOR_URL);
  await expect(page.getByRole('heading', { level: 1, name: '室內平面圖產生器' })).toBeVisible();
  await page.getByRole('button', { name: '範本' }).click();
  await page.getByTestId('template-dialog').getByRole('button', { name: /洋館/ }).click();
  const confirmTpl = page.getByRole('alertdialog');
  if (await confirmTpl.isVisible()) await confirmTpl.getByRole('button').last().click();
  await expect(page.getByText('已載入「洋館（地下室～2F）」', { exact: true })).toBeVisible();
  await page.keyboard.press('Control+e');
  const dialog = page.getByTestId('export-dialog');
  await dialog.getByRole('radio', { name: '所有樓層排成一張' }).click();
  const send = page.getByTestId('export-send-era');
  await expect(send).toHaveAttribute('title', /A、B 兩邊共用/);
  const [era] = await Promise.all([context.waitForEvent('page'), send.click()]);
  const eraErrors: string[] = [];
  era.on('pageerror', (e) => eraErrors.push(e.message));
  await era.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  const ask = era.getByRole('alertdialog');
  await expect(ask).toContainText('當 A、B 共用的地圖', { timeout: 30_000 });
  await ask.getByRole('button', { name: '換圖並照 6 間房間擺牌' }).click();
  await expect(era.getByText('已換上平面圖。', { exact: true })).toBeVisible();
  await expect(check(era)).toHaveAttribute('data-verified', 'true');
  await expect(era.getByTestId('era-board')).toHaveAttribute('data-linked', 'true');
  await era.getByRole('tab', { name: '地圖', exact: true }).click();
  const nameA = await era.getByTestId('image-A').innerText();
  expect(nameA).toContain('洋館');
  await expect(era.getByTestId('image-B')).toContainText('兩邊共用');
  expect(errors).toEqual([]);
  expect(eraErrors).toEqual([]);
});

test.describe('窄畫面', () => {
  for (const width of [390, 360, 320]) {
    test.describe(`${width} 寬`, () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width, height: 800 } });
      test(`每個分頁、試玩、帶團進行沒有橫向捲動（F04）`, async ({ page }) => {
        const errors = await open(page);
        await expect(board(page)).toHaveAttribute('data-show', 'a');
        for (const name of ['出題', '地點', '地圖', '故事']) {
          await tab(page, name).click();
          await noHorizontalScroll(page);
        }
        await page.getByTestId('trial-open').click();
        await noHorizontalScroll(page);
        await page.keyboard.press('Escape');
        await page.getByTestId('live-open').click();
        await page.getByTestId('live-next').click();
        await expect(page.getByTestId('diag')).toBeVisible();
        await noHorizontalScroll(page);
        expect(errors).toEqual([]);
      });
    });
  }
});

test('視覺回歸：1280 寬', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await open(page);
  await closeToasts(page);
  await expect(page).toHaveScreenshot('era-map-puzzle-1280.png', {
    fullPage: true,
    mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
  });
  expect(errors).toEqual([]);
});

test.describe('390 寬的視覺基準', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 800 } });
  test('視覺回歸：390 寬', async ({ page }) => {
    const errors = await open(page);
    await closeToasts(page);
    await expect(page).toHaveScreenshot('era-map-puzzle-390.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });
});
