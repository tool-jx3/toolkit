/**
 * 沒有對話框的加圖也先等再輸出（內部改善，2026-12-10；「套用後馬上匯出」的第二批）：
 * 選檔、拖放、貼上之後讀檔、存進圖片庫、寫進內容在背景跑；這時馬上按匯出、下載、存專案檔、Ctrl＋S，
 * 以前拿到的是加圖前的內容。現在共用的拖放區把這段登記在這一頁的 pageImageSaves，共用的專案選單、匯出面板與
 * 工具自己的輸出先等它。
 *
 * tests/helpers/slowSave.ts 讓存圖（雜湊、canvas 轉檔）多等 1.5 秒、讀檔與解碼多等 0.5 秒：改版前每一項都拿到加圖前的內容，
 * 改版後和「等存好再輸出」的結果相同（或直接看內容）。
 * - ai-fail：選照片（FileDrop）→ 馬上存專案檔（共用專案選單，不必給 pending）；
 * - id-ticket：選照片 → 馬上匯出 PNG（共用匯出面板）；
 * - polaroid：換照片 → 馬上下載 PNG（工具自己的鈕：useAfterImageSaves）；
 * - char-chart：拖進視窗（WindowDrop）→ 馬上下載 PNG（imageSavesToWait）；
 * - captcha-card：貼上（工具自己接的貼上）→ 馬上存專案檔；
 * - qr-maker：換中間的圖 → 馬上 Ctrl＋S；
 * - 讀不了的檔：馬上存專案檔不會卡住（不等、不提示）；
 * - social-post：等的時候按匯出面板的「取消」馬上回到可以匯出，存好之後也不輸出（驗證後的修正）。
 *
 * 第三批（2026-12-10）：
 * - color-palette：配色卡換照片 → 馬上存 PNG，自動取色也是新照片的（以前取色晚 0.15 秒，存的圖照片新、顏色舊）；
 * - 範例圖按鈕：color-palette「載入範例」、map-fx「範例地圖」→ 馬上存專案檔（以前畫圖、轉檔那段沒有登記，存到的沒有範例圖）；
 * - 共用的 pickFiles：選好之後讀進記憶體那段（讀檔多等 0.5 秒）也登記——ai-fail 點空白預覽、token-maker 點空白預覽、
 *   pl-profile「換一張」選圖之後馬上存專案檔（以前讀完才開始登記，存到的是選之前的）；
 * - 用 pickFiles 上傳字型：loading-maker「上傳字型檔」→ 馬上存專案檔、relation-chart「匯入字型」→ 馬上 Ctrl＋S
 *   （以前只等讀檔，存進字型庫、註冊、寫進設定那段沒有登記，存到的是換之前的字型）。
 */
import { existsSync, readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { installSlowRead, installSlowSave, slowRead, slowSave } from '../helpers/slowSave';

/** 存圖多等的時間（毫秒） */
const SLOW = 1500;
/** 讀檔、解碼多等的時間（毫秒） */
const SLOW_READ = 500;

const urlOf = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

async function open(page: Page, id: string, heading: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await installSlowSave(page);
  await installSlowRead(page);
  await page.goto(urlOf(id));
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  return errors;
}

async function slow(page: Page, on: boolean) {
  await slowSave(page, on ? SLOW : 0);
  await slowRead(page, on ? SLOW_READ : 0);
}

const file = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/png', buffer });

/** w × h 的 PNG：左右兩半 a、b 兩色 */
async function png(w: number, h: number, a: number[], b: number[] = a) {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) px.set([...(x < w / 2 ? a : b), 255], (y * w + x) * 4);
  return Buffer.from(await encodePng(px, w, h));
}

async function downloaded(page: Page, trigger: () => Promise<unknown>): Promise<Buffer> {
  const [dl] = await Promise.all([page.waitForEvent('download'), trigger()]);
  return readFileSync((await dl.path()) as string);
}

const saveProject = (page: Page) =>
  downloaded(page, async () => {
    await page.getByRole('button', { name: '專案', exact: true }).click();
    await page.getByRole('menuitem', { name: '存成專案檔…' }).click();
  });

function unzipProject(bytes: Buffer) {
  const zip = unzipSync(new Uint8Array(bytes));
  return {
    // biome-ignore lint/suspicious/noExplicitAny: 測試讀專案檔的內容
    data: JSON.parse(new TextDecoder().decode(zip['project.json'])).data as any,
    files: Object.keys(zip).filter((n) => n.startsWith('files/')),
  };
}

// biome-ignore lint/suspicious/noExplicitAny: 測試讀自動保存的內容
async function stored(page: Page, key: string): Promise<any> {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.state?.data, key);
}

const same = (a: Buffer, b: Buffer) => Buffer.compare(a, b) === 0;

test('ai-fail：選照片之後馬上存專案檔，專案檔裡有那張照片（共用專案選單不必給 pending）', async ({
  page,
}) => {
  const errors = await open(page, 'ai-fail', 'AI 誤判梗圖產生器');
  await slow(page, true);
  await page
    .getByRole('group', { name: '照片載入區' })
    .locator('input[type=file]')
    .setInputFiles(file('photo.png', await png(160, 120, [200, 40, 40], [40, 40, 200])));
  const zip = unzipProject(await saveProject(page));
  expect(zip.data.photo?.name).toBe('photo.png');
  expect(zip.files).toEqual([expect.stringMatching(new RegExp(`^files/${zip.data.photo.id}\\.`))]);
  expect(errors).toEqual([]);
});

test('id-ticket：選照片之後馬上匯出 PNG（共用匯出面板），和存好之後匯出的相同', async ({
  page,
}) => {
  const errors = await open(page, 'id-ticket', '證件與票券產生器');
  const panel = page.getByRole('region', { name: '匯出' });
  const exportPng = async () => {
    await panel.getByRole('button', { name: '匯出 PNG' }).click();
    const result = page.getByTestId('export-result');
    await expect(result).toBeVisible({ timeout: 30_000 });
    const bytes = await downloaded(page, () => result.getByRole('link', { name: '下載' }).click());
    await result.getByRole('button', { name: '清除結果' }).click();
    await expect(result).toHaveCount(0);
    return bytes;
  };
  const before = await exportPng();
  await slow(page, true);
  await page
    .getByRole('group', { name: '放入照片' })
    .locator('input[type=file]')
    .setInputFiles(file('photo.png', await png(300, 400, [220, 60, 60], [60, 160, 220])));
  const now = await exportPng();
  await slow(page, false);
  await expect
    .poll(async () => (await stored(page, 'trpg-toolkit:id-ticket'))?.idPhoto?.image?.name)
    .toBe('photo.png');
  const later = await exportPng();
  expect(same(before, later)).toBe(false);
  expect(same(now, later)).toBe(true);
  expect(errors).toEqual([]);
});

test('polaroid：換照片之後馬上下載 PNG（工具自己的鈕），和存好之後下載的相同', async ({ page }) => {
  const errors = await open(page, 'polaroid', '拍立得相框產生器');
  const input = page.getByRole('group', { name: '照片載入區' }).locator('input[type=file]');
  const download = () =>
    downloaded(page, () => page.getByRole('button', { name: '下載 PNG' }).click());
  await input.setInputFiles(file('red.png', await png(200, 200, [210, 50, 50])));
  await expect(page.getByTestId('photo-name')).toContainText('red.png');
  const first = await download();
  await slow(page, true);
  await input.setInputFiles(file('blue.png', await png(200, 200, [50, 80, 210])));
  const now = await download();
  await slow(page, false);
  await expect(page.getByTestId('photo-name')).toContainText('blue.png');
  const later = await download();
  expect(same(first, later)).toBe(false);
  expect(same(now, later)).toBe(true);
  expect(errors).toEqual([]);
});

test('char-chart：拖進視窗之後馬上下載 PNG，和存好之後下載的相同（WindowDrop）', async ({
  page,
}) => {
  const errors = await open(page, 'char-chart', '角色分析圖產生器');
  const download = () =>
    downloaded(page, () => page.getByRole('button', { name: '下載 PNG' }).click());
  const count = async () => (await stored(page, 'trpg-toolkit:char-chart'))?.characters.length ?? 0;
  const n0 = await count();
  const first = await download();
  await slow(page, true);
  const gold = (await png(80, 80, [220, 170, 30])).toString('base64');
  await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'gold.png', { type: 'image/png' }));
    window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true }));
    window.dispatchEvent(
      new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }),
    );
  }, gold);
  const now = await download();
  await slow(page, false);
  await expect.poll(count).toBe(n0 + 1);
  const later = await download();
  expect(same(first, later)).toBe(false);
  expect(same(now, later)).toBe(true);
  expect(errors).toEqual([]);
});

test('captcha-card：貼上（工具自己接的貼上）之後馬上存專案檔，專案檔裡有那張圖', async ({
  page,
}) => {
  const errors = await open(page, 'captcha-card', '驗證題梗圖產生器');
  /* 滑鼠指著第 9 格：貼上換掉那一格（範例的格子都有圖） */
  await page.locator('[data-cell="8"]').hover();
  await slow(page, true);
  const teal = (await png(120, 90, [20, 170, 170])).toString('base64');
  await page.evaluate((b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'teal.png', { type: 'image/png' }));
    document.body.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
    );
  }, teal);
  const zip = unzipProject(await saveProject(page));
  const ids = JSON.stringify(zip.data).match(/a[0-9a-f]{24}/g) ?? [];
  expect(zip.files.length).toBeGreaterThan(0);
  for (const f of zip.files) expect(ids).toContain(f.replace(/^files\/|\.[^.]+$/g, ''));
  expect(JSON.stringify(zip.data)).toContain('teal.png');
  expect(errors).toEqual([]);
});

test('qr-maker：換中間的圖之後馬上 Ctrl＋S，和存好之後下載的相同', async ({ page }) => {
  const errors = await open(page, 'qr-maker', 'QR Code 產生器');
  await page.getByRole('tab', { name: '圖片', exact: true }).click();
  const input = page.getByRole('group', { name: '中間的圖載入區' }).locator('input[type=file]');
  const quick = () => downloaded(page, () => page.keyboard.press('Control+s'));
  await input.setInputFiles(file('red.png', await png(200, 200, [200, 30, 30])));
  await expect(page.getByTestId('image-info')).toContainText('red.png');
  const first = await quick();
  await slow(page, true);
  await input.setInputFiles(file('green.png', await png(200, 200, [30, 160, 60])));
  const now = await quick();
  await slow(page, false);
  await expect(page.getByTestId('image-info')).toContainText('green.png');
  const later = await quick();
  expect(same(first, later)).toBe(false);
  expect(same(now, later)).toBe(true);
  expect(errors).toEqual([]);
});

test('讀不了的檔：選了之後馬上存專案檔不會卡住、不提示「還沒存好」，內容不變', async ({ page }) => {
  const errors = await open(page, 'ai-fail', 'AI 誤判梗圖產生器');
  const before = await saveProject(page);
  await page
    .getByRole('group', { name: '照片載入區' })
    .locator('input[type=file]')
    .setInputFiles(file('broken.png', Buffer.from('not a png at all')));
  const t0 = Date.now();
  const after = await saveProject(page);
  expect(Date.now() - t0).toBeLessThan(10_000);
  expect(unzipProject(after)).toEqual(unzipProject(before));
  await expect(page.getByText('有圖片還沒存好')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('social-post：選照片之後馬上匯出、在「圖片處理中」時取消，馬上回到可以匯出；存好之後不會自己輸出', async ({
  page,
}) => {
  const errors = await open(page, 'social-post', '社群貼文產生器');
  const panel = page.getByRole('region', { name: '匯出' });
  /* 存圖每一步多等 3 秒：改版前取消要等存完（十幾秒）才回到可以匯出 */
  await slowSave(page, 3000);
  await slowRead(page, SLOW_READ);
  await page
    .getByRole('group', { name: '加入照片' })
    .locator('input[type=file]')
    .setInputFiles(file('photo.png', await png(200, 200, [220, 60, 60], [60, 160, 220])));
  await panel.getByRole('button', { name: '匯出 PNG' }).click();
  await expect(panel.getByRole('progressbar', { name: '圖片處理中' })).toBeVisible();
  await panel.getByRole('button', { name: '取消' }).click();
  await expect(panel.getByRole('button', { name: '匯出 PNG' })).toBeVisible({ timeout: 1000 });
  await expect(panel.getByRole('progressbar')).toHaveCount(0);
  /* 存好之後：取消的那一次不輸出、不提示、不改狀態 */
  await expect(
    page.getByRole('region', { name: /^通知/ }).getByText('已加入 1 張圖片'),
  ).toBeVisible({ timeout: 30_000 });
  await expect(panel.getByRole('progressbar')).toHaveCount(0);
  await expect(page.getByTestId('export-result')).toHaveCount(0);
  await expect(page.getByText('有圖片還沒存好')).toHaveCount(0);
  /* 之後照常匯出 */
  await slow(page, false);
  await panel.getByRole('button', { name: '匯出 PNG' }).click();
  await expect(page.getByTestId('export-result')).toBeVisible({ timeout: 30_000 });
  expect(errors).toEqual([]);
});

/* ---------- 第三批（2026-12-10）：配色卡的自動取色、範例圖按鈕 ---------- */

test('color-palette：配色卡換照片之後馬上存 PNG，照片與自動取的顏色都是新照片的', async ({
  page,
}) => {
  const errors = await open(page, 'color-palette', '角色配色條產生器');
  await page.getByRole('radio', { name: /^配色卡/ }).click();
  const col = page.getByRole('region', { name: '第 1 張' });
  await col.getByRole('radio', { name: '照片' }).click();
  const hexes = () =>
    page
      .getByTestId('card-swatches-0')
      .locator('button')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-hex')));
  const choose = async (name: string, buffer: Buffer) => {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      col.getByRole('button', { name: '選擇照片', exact: true }).click(),
    ]);
    await chooser.setFiles([file(name, buffer)]);
  };
  const savePng = () =>
    downloaded(page, () => page.getByRole('button', { name: '存成 PNG', exact: true }).click());
  /* 第一張：紅、藍兩半（150 × 150：取色時不必縮小，只有兩色） */
  await choose('red-blue.png', await png(150, 150, [224, 48, 48], [48, 80, 224]));
  await expect.poll(hexes).toEqual(['#3050e0', '#e03030']);
  const first = await savePng();
  /* 存圖拉長時換成黃、綠兩半，馬上存 PNG */
  await slow(page, true);
  await choose('yellow-green.png', await png(150, 150, [230, 200, 40], [40, 160, 70]));
  const now = await savePng();
  await slow(page, false);
  await expect.poll(hexes).toEqual(['#28a046', '#e6c828']);
  const later = await savePng();
  expect(same(first, later)).toBe(false);
  expect(same(now, later)).toBe(true);
  expect(errors).toEqual([]);
});

test('範例圖按鈕：color-palette「載入範例」之後馬上存專案檔，專案檔裡有範例角色與立繪', async ({
  page,
}) => {
  const errors = await open(page, 'color-palette', '角色配色條產生器');
  await page.getByRole('radio', { name: /^色票櫃/ }).click();
  await slow(page, true);
  await page.getByRole('button', { name: '載入範例', exact: true }).click();
  const zip = unzipProject(await saveProject(page));
  const images = zip.data.bars.filter((b: { image: unknown }) => b.image);
  expect(images).toHaveLength(6);
  expect(zip.files).toHaveLength(6);
  expect(errors).toEqual([]);
});

test('範例圖按鈕：map-fx「範例地圖」之後馬上存專案檔，專案檔裡有範例地圖', async ({ page }) => {
  const errors = await open(page, 'map-fx', '地圖演出產生器');
  await slow(page, true);
  await page.getByRole('button', { name: '範例地圖', exact: true }).first().click();
  const zip = unzipProject(await saveProject(page));
  expect(zip.files).toHaveLength(1);
  expect(JSON.stringify(zip.data)).toContain('範例：霧澤療養院一樓');
  expect(errors).toEqual([]);
});

/* ---------- 共用的 pickFiles：選好之後的讀檔也登記（2026-12-10，第三批） ---------- */

async function chooseVia(page: Page, opener: () => Promise<unknown>, name: string, buffer: Buffer) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), opener()]);
  await chooser.setFiles([file(name, buffer)]);
}

test('pickFiles：ai-fail 點空白預覽選照片之後馬上存專案檔，專案檔裡有那張照片', async ({
  page,
}) => {
  const errors = await open(page, 'ai-fail', 'AI 誤判梗圖產生器');
  await slow(page, true);
  await chooseVia(
    page,
    () => page.getByTestId('empty-pick').click(),
    'picked.png',
    await png(160, 120, [200, 40, 40], [40, 40, 200]),
  );
  const zip = unzipProject(await saveProject(page));
  expect(zip.data.photo?.name).toBe('picked.png');
  expect(zip.files).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('pickFiles：token-maker 點空白預覽讀圖之後馬上存專案檔，專案檔裡有那張圖', async ({
  page,
}) => {
  const errors = await open(page, 'token-maker', 'VTT 棋子產生器');
  await slow(page, true);
  await chooseVia(
    page,
    () => page.getByTestId('token-pick').click(),
    'hero.png',
    await png(200, 200, [210, 160, 60], [60, 120, 200]),
  );
  const zip = unzipProject(await saveProject(page));
  expect(JSON.stringify(zip.data)).toContain('hero.png');
  expect(zip.files.length).toBeGreaterThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('pickFiles：pl-profile「換一張」選頭像之後馬上存專案檔，專案檔裡是新的頭像', async ({
  page,
}) => {
  const errors = await open(page, 'pl-profile', 'PL 自介卡與地雷表');
  await page
    .getByTestId('avatar-drop')
    .locator('input[type=file]')
    .setInputFiles(file('first.png', await png(120, 120, [220, 60, 60])));
  const replace = page.getByRole('button', { name: '換一張' });
  await expect(replace).toBeVisible();
  await slow(page, true);
  await chooseVia(page, () => replace.click(), 'second.png', await png(120, 120, [60, 160, 220]));
  const zip = unzipProject(await saveProject(page));
  expect(JSON.stringify(zip.data)).toContain('second.png');
  expect(JSON.stringify(zip.data)).not.toContain('first.png');
  expect(errors).toEqual([]);
});

/* ---------- 用 pickFiles 上傳字型：存進字型庫、註冊、寫進設定也登記（2026-12-10，第三批） ---------- */

/** 專案檔的內容（沒有附檔時是 JSON，有附檔時是 ZIP） */
function projectData(bytes: Buffer) {
  // biome-ignore lint/suspicious/noExplicitAny: 測試讀專案檔的內容
  if (bytes[0] !== 0x50) return JSON.parse(bytes.toString('utf8')).data as any;
  return unzipProject(bytes).data;
}

test('字型：loading-maker「上傳字型檔」之後馬上存專案檔，上下兩段文字都是新字型', async ({
  page,
}) => {
  const FONT = '/usr/share/fonts/opentype/tlwg/Loma.otf';
  test.skip(!existsSync(FONT), '這台機器沒有測試用字型檔');
  const errors = await open(page, 'loading-maker', '讀取動畫產生器');
  await page.getByRole('tab', { name: '文字' }).click();
  const before = projectData(await saveProject(page)).settings;
  expect(before.text.top.font.source).not.toBe('upload');
  await slow(page, true);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: '上傳字型檔' }).click(),
  ]);
  await chooser.setFiles(FONT);
  const now = projectData(await saveProject(page)).settings;
  expect(now.text.top.font.source).toBe('upload');
  expect(now.text.bottom.font.source).toBe('upload');
  expect(now.text.bottom.font.family).toBe(now.text.top.font.family);
  await slow(page, false);
  await expect(page.getByTestId('font-info')).toContainText('已套用');
  expect(errors).toEqual([]);
});

test('字型：relation-chart「匯入字型」之後馬上 Ctrl＋S，專案檔裡有那套字型', async ({ page }) => {
  const FONT = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf';
  test.skip(!existsSync(FONT), '這台機器沒有測試用字型檔');
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = await open(page, 'relation-chart', '角色關係圖產生器');
  await expect(page.getByTestId('chart').locator('svg')).toBeVisible();
  await slow(page, true);
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByTestId('font-import').click(),
  ]);
  await chooser.setFiles(FONT);
  const p = unzipProject(await downloaded(page, () => page.keyboard.press('Control+s')));
  await slow(page, false);
  expect(p.data.fonts.map((f: { name: string }) => f.name)).toEqual(['LiberationSerif-Regular']);
  expect(p.files.some((n) => n.includes(p.data.fonts[0].id))).toBe(true);
  expect(errors).toEqual([]);
});
