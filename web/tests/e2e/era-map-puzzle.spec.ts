/**
 * 雙時代地圖謎題（建置產物 next/era-map-puzzle/）的端對端測試：
 * - 開頁沒有錯誤、範例 1 檢算通過、頁尾只有靈感來源；
 * - 答案的整理、錯誤時「前往要修的地方」、匯出停用；三種線索（時之痕跡要填痕跡、只看位置一定連動）；
 * - 路線：手動指定、重新洗牌；
 * - 地點牌：拖曳（連動、各自移動）、吸附原位與 Alt、方向鍵連按一步復原、大小、重設；
 * - 自己的圖（兩張各用一張、配合圖片排列、長寬比的提醒）、專案檔 ZIP；
 * - 試玩走完一遍、顯示正確的牌；匯出（地圖、解答圖、GM 整組 ZIP、50%）、GM 台本；範例與空白題目；
 * - 390／360／320 寬沒有橫向捲動；視覺基準 1280、390。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { holdKey, undoCount } from '../helpers/holdKey';

const URL = `/${outputDir(getTool('era-map-puzzle') ?? { id: 'era-map-puzzle', status: 'next' })}/`;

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
  const fmt = (name: string) =>
    panel.getByRole('radiogroup', { name: '格式' }).getByRole('radio', { name, exact: true });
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
      `B/地圖B_${code}.png`,
      `GM/解答圖A_${code}.png`,
      `GM/解答圖B_${code}.png`,
      `GM/GM台本_${code}.txt`,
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

test.describe('窄畫面', () => {
  for (const width of [390, 360, 320]) {
    test.describe(`${width} 寬`, () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width, height: 800 } });
      test(`每個分頁、試玩沒有橫向捲動（F04）`, async ({ page }) => {
        const errors = await open(page);
        await expect(board(page)).toHaveAttribute('data-show', 'a');
        for (const name of ['出題', '地點', '地圖', '故事']) {
          await tab(page, name).click();
          await noHorizontalScroll(page);
        }
        await page.getByTestId('trial-open').click();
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
