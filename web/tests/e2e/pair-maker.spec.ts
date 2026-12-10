/**
 * 角色介紹圖產生器（建置產物）的端對端測試：
 * - 版型一覽（9 張卡、分類篩選）、進入編輯與網址、上一頁、找不到版型、頁尾只放靈感來源；
 * - 點畫布元素切換設定欄（390 寬點另一個角色的元素時捲到欄位）、預設文字第一次聚焦清空、條件顯示、更小的文字；
 * - 圖片格：格式拒絕、裁切視窗（輸出＝格子大小、整張放入時四周透明）、出處畫在圖上（只在有圖時）；
 * - 貼紙：加入（長邊 300、中央）、拖曳、拖出去拉回、縮放下限、旋轉、陰影、順序、Delete 刪除、輸出含貼紙不含控點；
 * - 從畫布取色（放大鏡、點一下套用、Esc 取消）；
 * - 多人資料框：新增到 4 人與 7 人（設定欄與畫布下方的新增鈕、畫布大小）、30 人停用、只看這一張、刪除（確認）、左右移；
 * - 文字記錄：自動分頁（離開本文欄、直接點分頁標籤離開）、頁面切換、看全部（PNG 大小）、新增／刪除頁面、
 *   PDF（頁數、頁面大小、可選取的文字）、貼上後直接下載 PDF／PNG 也先分頁；
 * - 保存：自動保存與還原通知、存檔槽（建立、改名、改名後直接覆蓋、空白名稱、讀取、刪除）、
 *   專案檔 ZIP（匯出解析、重設、讀回、別的版型拒絕、缺圖的失敗後完整的讀得進來）；
 * - 2026-10 跟進原作：雙人資料卡的背景（單色、圖片、模糊時四周不變淡、出處、全身圖淡入背景、重新整理後圖片畫得回來）、
 *   段落標題（清空、改字、靠右、空白不畫）、多人資料卡的每列張數 2～5（大小、輸出、方向鍵、復原、重新整理、專案檔；
 *   畫布變小時貼紙拉回、同一步復原）、全身圖淡到格子內緣剛好透明、
 *   舊的資料（版本 1 的自動儲存、專案檔、存檔槽）照常讀、文字記錄行尾的字不被欄邊切掉；
 * - 390 寬沒有橫向捲動；1280 與 390 的視覺基準圖。
 */
import { readFileSync } from 'node:fs';
import { type Download, expect, type Locator, type Page, test } from '@playwright/test';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { holdKey, undoCount } from '../helpers/holdKey';
import { pdfPageTexts } from '../helpers/pdf';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('pair-maker') ?? { id: 'pair-maker', status: 'next' })}/`;
const TTC = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

/* ---------- 共用 ---------- */

async function open(page: Page, template?: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  /* PDF 用的完整字型：換成容器裡的 TTC（後登記的先比對） */
  await page.route(/fonts\.gstatic\.com\/s\/noto(serif|sans)tc\/.*\.ttf$/, (r) =>
    r.fulfill({ status: 200, contentType: 'font/ttf', body: readFileSync(TTC) }),
  );
  await page.goto(template ? `${URL}?t=${template}` : URL);
  await expect(page.getByRole('heading', { level: 1, name: '角色介紹圖產生器' })).toBeVisible();
  if (template) await expect(page.getByTestId('template-name')).toBeVisible();
  return errors;
}

const canvas = (page: Page) => page.getByTestId('pair-canvas');
const region = (page: Page, key: string) => page.locator(`[data-region="${key}"]`).first();
const heading = (page: Page) => page.getByTestId('panel-heading');
const chip = (page: Page, name: string) =>
  page.getByRole('group', { name: '輸入項目' }).getByRole('button', { name, exact: true });
const notice = (page: Page, text: string | RegExp) =>
  page.getByRole('region', { name: /^通知/ }).getByText(text);
const stickerBtn = (page: Page) => page.locator('[data-sticker]');

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

/** 一張純色（或中間一塊色）的 PNG */
async function png(
  w: number,
  h: number,
  rgb: [number, number, number],
  alphaBorder = false,
): Promise<Buffer> {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const inner =
        !alphaBorder || (x >= w / 4 && x < (w * 3) / 4 && y >= h / 4 && y < (h * 3) / 4);
      px[k] = rgb[0];
      px[k + 1] = rgb[1];
      px[k + 2] = rgb[2];
      px[k + 3] = inner ? 255 : 0;
    }
  return Buffer.from(await encodePng(px, w, h));
}

const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });

interface Png {
  width: number;
  height: number;
  at: (x: number, y: number) => [number, number, number, number];
}

function readPng(bytes: Uint8Array): Png {
  const chunks = parseChunks(bytes);
  const ihdr = readIhdr(chunks);
  const idat = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  const all = new Uint8Array(idat.reduce((s, d) => s + d.length, 0));
  let o = 0;
  for (const d of idat) {
    all.set(d, o);
    o += d.length;
  }
  const px = decodePixels(all, ihdr.width, ihdr.height, ihdr.colorType);
  return {
    width: ihdr.width,
    height: ihdr.height,
    at: (x, y) => {
      const k = (y * ihdr.width + x) * 4;
      return [px[k], px[k + 1], px[k + 2], px[k + 3]];
    },
  };
}

async function download(page: Page, button: Locator): Promise<Download> {
  const [dl] = await Promise.all([page.waitForEvent('download'), button.click()]);
  return dl;
}

async function downloadPng(page: Page): Promise<{ name: string; png: Png }> {
  const dl = await download(page, page.getByRole('button', { name: '下載 PNG' }));
  return { name: dl.suggestedFilename(), png: readPng(readFileSync((await dl.path()) as string)) };
}

const near = (a: number[], b: number[], tol = 6) =>
  a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= tol);

/** 選檔（pickFiles 用動態的 input） */
async function choose(page: Page, trigger: Locator, files: ReturnType<typeof file>[]) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()]);
  await chooser.setFiles(files);
}

/** 畫布座標 → 螢幕座標 */
async function screenAt(page: Page, x: number, y: number) {
  const box = await canvas(page).boundingBox();
  const size = ((await canvas(page).getAttribute('data-size')) ?? '1x1').split('x').map(Number);
  if (!box) throw new Error('沒有畫布');
  return { x: box.x + (x / size[0]) * box.width, y: box.y + (y / size[1]) * box.height };
}

const placement = async (page: Page) =>
  ((await stickerBtn(page).first().getAttribute('data-placement')) ?? '').split(',').map(Number);

/** 把檔案拖放到視窗（WindowDrop：拖進視窗的 ZIP＝開啟專案檔） */
async function dropFile(page: Page, name: string, bytes: Buffer) {
  await page.evaluate(
    ({ name, b64 }) => {
      const bin = atob(b64);
      const data = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
      const dt = new DataTransfer();
      dt.items.add(new File([data], name, { type: 'application/zip' }));
      window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true }));
      window.dispatchEvent(
        new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }),
      );
    },
    { name, b64: bytes.toString('base64') },
  );
}

async function openProjectItem(page: Page, name: string | RegExp) {
  await page.getByRole('button', { name: '專案' }).click();
  await page.getByRole('menuitem', { name }).click();
}

/* ---------- 一覽 ---------- */

test('版型一覽：9 張卡、分類篩選、進入編輯與網址、上一頁、找不到版型；頁尾只放靈感來源', async ({
  page,
}) => {
  const errors = await open(page);
  const cards = page.getByRole('list', { name: '版型一覽' }).getByRole('listitem');
  await expect(cards).toHaveCount(9);
  await expect(page.locator('[data-thumb]')).toHaveCount(9);
  await page.getByRole('radio', { name: '文字' }).click();
  await expect(cards).toHaveCount(4);
  await page.getByRole('radio', { name: '全部' }).click();
  await page.getByRole('button', { name: /雙人配對・主題背景/ }).click();
  await expect(page.getByTestId('template-name')).toHaveText('雙人配對・主題背景');
  expect(page.url()).toContain('?t=duo-theme');
  /* 換版型：設定欄的選單 */
  await page.getByRole('combobox', { name: '換版型' }).click();
  await page.getByRole('option', { name: /花紋橫幅/ }).click();
  await expect(page.getByTestId('template-name')).toHaveText('花紋橫幅');
  await expect(canvas(page)).toHaveAttribute('data-size', '1500x500');
  await page.goBack();
  await expect(page.getByTestId('template-name')).toHaveText('雙人配對・主題背景');
  await page.getByRole('button', { name: '版型一覽' }).click();
  await expect(cards).toHaveCount(9);
  /* 頁尾只放靈感來源 */
  const footer = page.locator('footer');
  await expect(footer).toContainText('靈感來源');
  await expect(footer.getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/baegop157902/PairMaker',
  );
  /* 找不到版型 */
  await page.goto(`${URL}?t=nope`);
  await expect(page.getByText('找不到「nope」這個版型')).toBeVisible();
  await expect(cards).toHaveCount(9);
  expect(errors).toEqual([]);
});

/* ---------- 欄位 ---------- */

test('點畫布開啟項目；預設文字第一次聚焦清空；條件顯示；更小的文字；PNG 原尺寸與檔名', async ({
  page,
}) => {
  const errors = await open(page, 'duo-sheet');
  await expect(canvas(page)).toHaveAttribute('data-size', '1920x1080');
  await region(page, 'right/name').click();
  await expect(heading(page)).toHaveText('右 名字與標語');
  await expect(page.getByRole('tab', { name: '右邊的角色' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const name = page.getByRole('textbox', { name: '名字', exact: true });
  await expect(name).toHaveValue('角色名字');
  await name.focus();
  await expect(name).toHaveValue('');
  await name.fill('艾莉絲');
  await name.blur();
  await name.fill('角色名字');
  await name.blur();
  await name.focus();
  /* 改過的欄位不再清空 */
  await expect(name).toHaveValue('角色名字');
  await expect(page.getByTestId('font-sample')).toHaveText('Character');
  /* 鍵盤：點選區是按鈕，Enter 開啟 */
  await region(page, 'left/colors').focus();
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('左 髮色與瞳色');
  /* 條件顯示：背景色只在勾選背景時出現 */
  await chip(page, '頭像').click();
  await expect(page.getByText('背景色', { exact: true })).toHaveCount(0);
  await page.getByRole('switch', { name: '背景' }).click();
  await expect(page.getByText('背景色', { exact: true })).toBeVisible();
  /* 數值與輸出 */
  const { name: file1, png: out } = await downloadPng(page);
  expect(file1).toMatch(/^雙人資料卡_\d{8}-\d{4}\.png$/);
  expect([out.width, out.height]).toEqual([1920, 1080]);
  /* 背景色是 #f3f1ec，沒有選取框等標示 */
  expect(near(out.at(960, 100), [0xf3, 0xf1, 0xec])).toBe(true);
  expect(errors).toEqual([]);
});

test('390 寬：點畫布上另一個角色的元素時，設定欄切過去並捲到欄位', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page, 'duo-sheet');
  /* 2026-10 起第一個分頁是「共用」（背景，欄位少、沒有分類按鈕）：先切到左邊的角色，同以前開頁的狀態 */
  await page.getByRole('tab', { name: '左邊的角色' }).click();
  for (const [key, title] of [
    ['left/colors', '左 髮色與瞳色'],
    ['right/colors', '右 髮色與瞳色'],
    ['left/looks', '左 外觀說明'],
    ['left/name', '左 名字與標語'],
  ]) {
    /* 回到頂端（上一次的平滑捲動可能還在進行：捲到頂端後要停在 0 至少 300 ms 才算） */
    await expect
      .poll(() =>
        page.evaluate(async () => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 300));
          return window.scrollY;
        }),
      )
      .toBe(0);
    /* 頂端時設定欄的欄位在畫面外（預覽下方） */
    await expect(page.locator('[data-group]')).not.toBeInViewport();
    /* 同一個項目可能有好幾塊點選區：點畫面上沒被蓋住的那一塊 */
    const at = await page.evaluate((k) => {
      for (const b of document.querySelectorAll(`[data-region="${k}"]`)) {
        const r = b.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        if (y > 0 && y < innerHeight && document.elementFromPoint(x, y) === b) return { x, y };
      }
      return null;
    }, key);
    if (!at) throw new Error(`點不到 ${key}`);
    await page.mouse.click(at.x, at.y);
    await expect(heading(page)).toHaveText(title);
    await expect(heading(page)).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-group]')).toBeInViewport();
  }
  expect(errors).toEqual([]);
});

/* ---------- 圖片格 ---------- */

test('圖片格：格式拒絕、裁切輸出＝格子大小、整張放入時透明、出處只在有圖時畫', async ({ page }) => {
  const errors = await open(page, 'duo-sheet');
  await region(page, 'left/profile').click();
  await expect(heading(page)).toHaveText('左 頭像');
  /* GIF 不收 */
  await choose(page, page.getByRole('button', { name: '頭像：選擇圖片' }), [
    file('a.gif', Buffer.from('GIF89a'), 'image/gif'),
  ]);
  await expect(notice(page, '請選擇 PNG、JPG 或 WebP 檔。')).toBeVisible();
  /* 出處：還沒有圖時不畫 */
  await page.getByRole('textbox', { name: '頭像：出處' }).fill('繪師名');
  let { png: out } = await downloadPng(page);
  /* 空的格子是深灰底（中央是「＋」） */
  expect(near(out.at(400, 130), [0x3a, 0x3a, 0x40])).toBe(true);
  /* 400 × 200 的紅圖 → 圓形格 180：裁切視窗輸出 180 × 180 */
  await choose(page, page.getByRole('button', { name: '頭像：選擇圖片' }), [
    file('red.png', await png(400, 200, [220, 30, 40])),
  ]);
  const dialog = page.getByRole('dialog', { name: '裁切圖片' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId('frame-output')).toHaveText('180 × 180 px');
  await dialog.getByRole('button', { name: '整張放入' }).click();
  await dialog.getByRole('button', { name: '套用' }).click();
  await expect(dialog).toBeHidden();
  /* 關閉後焦點回到打開它的按鈕（2026-12 共用的 ImageFrameDialog） */
  await expect(page.getByRole('button', { name: '頭像：選擇圖片' })).toBeFocused();
  await expect(page.locator('[data-slot="left.profile"] img')).toBeVisible();
  ({ png: out } = await downloadPng(page));
  /* 圓心是紅色；整張放入時上下是透明的（看得到底色） */
  expect(near(out.at(460, 130), [220, 30, 40])).toBe(true);
  expect(near(out.at(460, 52), [0xf3, 0xf1, 0xec])).toBe(true);
  /* 出處畫在格子下緣（灰字白邊）：下緣那一列有非紅、非底色的像素 */
  let marks = 0;
  for (let x = 400; x < 520; x++) {
    const c = out.at(x, 40 + 180 - 14);
    if (!near(c, [220, 30, 40], 30) && !near(c, [0xf3, 0xf1, 0xec], 10)) marks++;
  }
  expect(marks).toBeGreaterThan(3);
  /* 清空圖片 */
  await page.getByRole('button', { name: '頭像：清空圖片' }).click();
  await expect(page.locator('[data-slot="left.profile"] img')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* ---------- 貼紙 ---------- */

test('貼紙：加入、拖曳、拉回、縮放下限、旋轉、陰影、順序、Delete；輸出含貼紙不含控點', async ({
  page,
}) => {
  const errors = await open(page, 'duo-sheet');
  const { png: base } = await downloadPng(page);
  await page.getByRole('tab', { name: '貼紙' }).click();
  await choose(page, page.getByRole('button', { name: '加入貼紙' }), [
    file('blue.png', await png(600, 300, [30, 60, 200])),
  ]);
  await expect(notice(page, /已加入貼紙/)).toBeVisible();
  await expect(stickerBtn(page)).toHaveCount(1);
  expect(await placement(page)).toEqual([960, 540, 300, 150, 0]);
  await expect(page.getByTestId('sticker-frame')).toBeVisible();
  /* 輸出：貼紙範圍是藍色；外圍一圈與沒有貼紙時相同（選取框、控點不會畫進去） */
  let { png: out } = await downloadPng(page);
  expect(near(out.at(960, 540), [30, 60, 200])).toBe(true);
  expect(near(out.at(812, 467), [30, 60, 200])).toBe(true);
  let diff = 0;
  for (let x = 790; x <= 1130; x += 4)
    for (const y of [457, 461, 619, 623]) if (!near(out.at(x, y), base.at(x, y), 2)) diff++;
  for (let y = 445; y <= 635; y += 4)
    for (const x of [802, 806, 1114, 1118]) if (!near(out.at(x, y), base.at(x, y), 2)) diff++;
  expect(diff).toBe(0);
  /* 拖曳 */
  const c = await screenAt(page, 960, 540);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  const to = await screenAt(page, 1160, 640);
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  let p = await placement(page);
  expect(Math.abs(p[0] - 1160)).toBeLessThan(4);
  expect(Math.abs(p[1] - 640)).toBeLessThan(4);
  const dragged = p;
  /* 縮放：往內拖很多 → 短邊 12；復原 */
  const se = page.locator('[data-sticker-corner="se"]');
  const sb = await se.boundingBox();
  if (!sb) throw new Error('沒有控點');
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x - 600, sb.y - 600, { steps: 6 });
  await page.mouse.up();
  p = await placement(page);
  expect(p[3]).toBe(12);
  expect(p[2]).toBe(24);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  expect(await placement(page)).toEqual(dragged);
  /* 拖到畫布外：放開時拉回到至少 16 px 在畫布內；復原 */
  const from = await screenAt(page, dragged[0], dragged[1]);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const away = await screenAt(page, 2600, 640);
  await page.mouse.move(away.x, away.y, { steps: 6 });
  await page.mouse.up();
  p = await placement(page);
  expect(p[0] - p[2] / 2).toBe(1920 - 16);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  p = await placement(page);
  expect(p).toEqual(dragged);
  /* 選取並旋轉（Shift 吸附 15°） */
  await page.mouse.click(from.x, from.y);
  await expect(page.getByTestId('sticker-frame')).toBeVisible();
  const rot = await page.locator('[data-sticker-rotate]').boundingBox();
  if (!rot) throw new Error('沒有旋轉控點');
  const center = await screenAt(page, p[0], p[1]);
  await page.mouse.move(rot.x + rot.width / 2, rot.y + rot.height / 2);
  await page.mouse.down();
  await page.keyboard.down('Shift');
  await page.mouse.move(center.x + 200, center.y, { steps: 8 });
  await page.keyboard.up('Shift');
  await page.mouse.up();
  p = await placement(page);
  expect(p[4]).toBe(90);
  /* 方向鍵微調 */
  await page.keyboard.press('ArrowLeft');
  expect((await placement(page))[0]).toBe(p[0] - 1);
  /*
   * 按住方向鍵（CDP 帶按鍵時間每 33 ms 一下；每一下過 0.6 秒才送到＝按鍵排隊、處理得晚，處理的間隔超過 0.5 秒）：
   * 照按鍵的時間併成一步復原（2026-12-09）
   */
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await placement(page))[0]).toBe(p[0]);
  const n = await holdKey(page, 'ArrowLeft', { gapMs: 600 });
  await expect.poll(async () => (await placement(page))[0]).toBe(p[0] - n);
  expect(await undoCount(page, async () => (await placement(page))[0] === p[0])).toBe(1);
  expect((await placement(page))[4]).toBe(90);
  /* 陰影、外框線、出處（設定欄） */
  await expect(page.getByTestId('sticker-detail')).toBeVisible();
  await page.getByTestId('sticker-detail').getByRole('switch', { name: '陰影' }).click();
  await page.getByTestId('sticker-detail').getByRole('switch', { name: '外框線' }).click();
  await expect(
    page.getByTestId('sticker-toolbar').getByRole('button', { name: '陰影' }),
  ).toHaveAttribute('aria-pressed', 'true');
  /* 第二張：在最上層；移到後面 */
  await choose(page, page.getByRole('button', { name: '加入貼紙' }), [
    file('green.png', await png(100, 100, [20, 180, 60])),
  ]);
  const rows = page.getByRole('list', { name: '貼紙清單（上面＝前面）' }).getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('green.png');
  await page.getByTestId('sticker-detail').getByRole('button', { name: '移到後面' }).click();
  await expect(rows.first()).toContainText('blue.png');
  /* Delete 刪除選取的（第二張：選取中） */
  await expect(page.getByTestId('sticker-detail')).toContainText('green.png');
  await page.keyboard.press('Delete');
  await expect(stickerBtn(page)).toHaveCount(1);
  ({ png: out } = await downloadPng(page));
  expect(out.width).toBe(1920);
  expect(errors).toEqual([]);
});

/* ---------- 從畫布取色 ---------- */

test('從畫布取色：放大鏡、點一下套用、Esc 取消', async ({ page }) => {
  const errors = await open(page, 'duo-sheet');
  await region(page, 'left/colors').click();
  const hair = page.getByRole('button', { name: /髮色：選擇顏色/ });
  await hair.click();
  await page.getByRole('button', { name: '從畫布取色' }).click();
  await expect(page.getByTestId('pick-layer')).toBeVisible();
  const at = await screenAt(page, 960, 100);
  await page.mouse.move(at.x, at.y);
  await expect(page.getByTestId('pick-loupe')).toHaveAttribute('data-hex', '#f3f1ec');
  await page.mouse.click(at.x, at.y);
  await expect(page.getByTestId('pick-layer')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: '髮色色碼' })).toHaveValue('#f3f1ec');
  /* Esc 取消：顏色不變 */
  await hair.click();
  await page.getByRole('button', { name: '從畫布取色' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pick-layer')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: '髮色色碼' })).toHaveValue('#f3f1ec');
  expect(errors).toEqual([]);
});

/* ---------- 多人資料框 ---------- */

test('多人資料框：新增到 4 人、7 人（設定欄與畫布下方的新增鈕）、只看這一張、左右移、刪除（確認）、30 人停用', async ({
  page,
}) => {
  const errors = await open(page, 'roster');
  await expect(canvas(page)).toHaveAttribute('data-size', '615x694');
  const add = page.getByTestId('editor-panel').getByRole('button', { name: '新增角色' });
  /* 畫布下方的「＋」（舊版畫布區的 canvas-add-member） */
  const canvasAdd = page.getByTestId('preview').getByRole('button', { name: '新增角色' });
  await expect(page.getByTestId('member-count')).toHaveText('1 / 30 人');
  for (let i = 0; i < 3; i++) await add.click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x1390');
  await expect(page.getByRole('tab', { name: '角色 4' })).toHaveAttribute('aria-selected', 'true');
  let { png: out } = await downloadPng(page);
  expect([out.width, out.height]).toEqual([1845, 1390]);
  for (let i = 0; i < 3; i++) await canvasAdd.click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x2084');
  /* 加在最後、選取它 */
  await expect(page.getByRole('tab', { name: '角色 7' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('member-count')).toHaveText('7 / 30 人');
  /* 只看這一張（7 人以上才有）：畫面變一張卡，輸出照樣是全部 */
  await page.getByRole('button', { name: '只看這一張' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '615x694');
  ({ png: out } = await downloadPng(page));
  expect([out.width, out.height]).toEqual([1845, 2084]);
  await page.getByRole('button', { name: '看全部' }).click();
  /* 分頁名稱不自動清空；改名後分頁跟著改 */
  await page.getByRole('tab', { name: '角色 1' }).click();
  await chip(page, '資訊').click();
  const tab = page.getByRole('textbox', { name: '分頁名稱' });
  await tab.focus();
  await expect(tab).toHaveValue('角色 1');
  await tab.fill('主角');
  await expect(page.getByRole('tab', { name: '主角' })).toBeVisible();
  /* 往右移 */
  await page.getByRole('button', { name: '往左移' }).isDisabled();
  await page.getByRole('button', { name: '往右移' }).click();
  /* 刪除（確認） */
  await page.getByRole('button', { name: '刪除這個角色' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪除這個角色' }).click();
  await expect(page.getByRole('tab', { name: '主角' })).toHaveCount(0);
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x1390');
  /* 30 人：兩個新增鈕都停用 */
  for (let i = 6; i < 30; i++) await canvasAdd.click();
  await expect(page.getByTestId('member-count')).toHaveText('30 / 30 人');
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x6942');
  await expect(canvasAdd).toBeDisabled();
  await expect(add).toBeDisabled();
  expect(errors).toEqual([]);
});

/* ---------- 文字記錄 ---------- */

test('文字記錄：自動分頁、頁面切換、看全部、新增與刪除頁面、PDF', async ({ page }) => {
  const errors = await open(page, 'log-plain');
  await expect(canvas(page)).toHaveAttribute('data-size', '780x1080');
  await page.getByRole('tab', { name: '1p' }).click();
  await chip(page, '本文').click();
  const body = page.getByRole('textbox', { name: '本文' });
  await body.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.insertText('一二三四五六七八九十'.repeat(120));
  /* 打字中不分頁；離開本文欄才分頁 */
  await expect(page.getByTestId('page-counter')).toHaveText('1 / 1');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await expect(page.getByTestId('page-counter')).toHaveText(/^1 \/ [2-9]$/);
  const total = Number(
    ((await page.getByTestId('page-counter').textContent()) ?? '').split('/')[1],
  );
  await page.getByRole('button', { name: '下一頁' }).click();
  await expect(page.getByTestId('page-counter')).toHaveText(`2 / ${total}`);
  await expect(page.getByRole('tab', { name: '2p' })).toHaveAttribute('aria-selected', 'true');
  /* 看全部：3 欄、頁間 10 px；PNG 跟著檢視 */
  await page.getByRole('button', { name: '看全部' }).click();
  const w = Math.min(3, total) * 790 - 10;
  const h = Math.ceil(total / 3) * 1090 - 10;
  await expect(canvas(page)).toHaveAttribute('data-size', `${w}x${h}`);
  let { png: out } = await downloadPng(page);
  expect([out.width, out.height]).toEqual([w, h]);
  /* 在總覽點一頁：回到單獨看那一頁 */
  await region(page, 'goto/1').click();
  await expect(canvas(page)).toHaveAttribute('data-size', '780x1080');
  await expect(page.getByTestId('page-counter')).toHaveText(`1 / ${total}`);
  ({ png: out } = await downloadPng(page));
  expect([out.width, out.height]).toEqual([780, 1080]);
  /* 新增頁面：在最後、切過去 */
  await page.getByTestId('page-nav').getByRole('button', { name: '新增頁面' }).click();
  await expect(page.getByTestId('page-counter')).toHaveText(`${total + 1} / ${total + 1}`);
  /* 刪除這一頁（確認） */
  await page.getByRole('button', { name: '刪除這一頁' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪除這一頁' }).click();
  await expect(page.getByTestId('page-counter')).toHaveText(`${total} / ${total}`);
  /* PDF：所有頁、585 × 810 pt、文字可以選取 */
  const dl = await download(page, page.getByRole('button', { name: '下載 PDF' }));
  expect(dl.suggestedFilename()).toMatch(/^文字記錄・素面_\d{8}-\d{4}\.pdf$/);
  const pdf = await PDFDocument.load(readFileSync((await dl.path()) as string));
  expect(pdf.getPageCount()).toBe(total);
  const size = pdf.getPage(0).getSize();
  expect([Math.round(size.width), Math.round(size.height)]).toEqual([585, 810]);
  const texts = pdfPageTexts(pdf);
  expect(texts[0].text).toContain('雨後的茶館');
  expect(texts[0].text).toContain('傍晚的雨停了');
  expect(texts[1].text).toContain('一二三四五');
  expect(texts[0].text).toContain('1');
  await expect(page.getByText(`已儲存 ${total} 頁的 PDF。`)).toBeVisible();
  expect(errors).toEqual([]);
});

/** 文字記錄：切到 1p 的本文、在最後加上 n 字（焦點留在本文欄） */
async function typeBody(page: Page, n: number) {
  await page.getByRole('tab', { name: '1p' }).click();
  await chip(page, '本文').click();
  await page.getByRole('textbox', { name: '本文' }).click();
  await page.keyboard.press('Control+End');
  await page.keyboard.insertText('一二三四五六七八九十'.repeat(n / 10));
  await expect(page.getByTestId('page-counter')).toHaveText('1 / 1');
}

const pageTotal = async (page: Page) =>
  Number(((await page.getByTestId('page-counter').textContent()) ?? '').split('/')[1]);

test('文字記錄：從本文欄直接點分頁標籤離開也會分頁', async ({ page }) => {
  const errors = await open(page, 'log-plain');
  await typeBody(page, 1200);
  /* Radix 的分頁在 mousedown 就換內容（本文欄被卸載，收不到 blur）：仍要分頁 */
  await page.getByRole('tab', { name: '選項與背景' }).click();
  await expect(page.getByTestId('page-counter')).toHaveText(/^1 \/ [2-9]$/);
  /* 從「貼紙」分頁離開也一樣 */
  await page.goto(`${URL}?t=log-band`);
  await typeBody(page, 1200);
  await page.getByRole('tab', { name: '貼紙' }).click();
  await expect(page.getByTestId('page-counter')).toHaveText(/^1 \/ [2-9]$/);
  expect(errors).toEqual([]);
});

test('文字記錄：貼上後直接下載 PDF／PNG，下載前先分頁（所有的字都在輸出裡）', async ({ page }) => {
  const errors = await open(page, 'log-plain');
  await typeBody(page, 1200);
  /* 焦點還在本文欄就按「下載 PDF」 */
  const dl = await download(page, page.getByRole('button', { name: '下載 PDF' }));
  const pdf = await PDFDocument.load(readFileSync((await dl.path()) as string));
  const total = await pageTotal(page);
  expect(total).toBeGreaterThan(1);
  expect(pdf.getPageCount()).toBe(total);
  const texts = pdfPageTexts(pdf);
  expect(texts[total - 1].text).toContain('一二三四五');
  await expect(page.getByText(`已儲存 ${total} 頁的 PDF。`)).toBeVisible();
  /* PNG：看全部時，貼上後直接下載 → 已經是分好頁的總覽 */
  await page.goto(`${URL}?t=log-side`);
  await page.getByRole('tab', { name: '1p' }).click();
  await chip(page, '本文').click();
  await page.getByTestId('page-nav').getByRole('button', { name: '看全部' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '780x1080');
  await page.getByRole('textbox', { name: '本文' }).click();
  await page.keyboard.press('Control+End');
  await page.keyboard.insertText('一二三四五六七八九十'.repeat(120));
  const { png: out } = await downloadPng(page);
  const n = await pageTotal(page);
  expect(n).toBeGreaterThan(1);
  expect([out.width, out.height]).toEqual([
    Math.min(3, n) * 790 - 10,
    Math.ceil(n / 3) * 1090 - 10,
  ]);
  expect(errors).toEqual([]);
});

/* ---------- 保存 ---------- */

test('保存：自動保存與還原、存檔槽、專案檔 ZIP（匯出、重設、讀回、別的版型拒絕、缺圖後讀完整的）', async ({
  page,
}) => {
  const errors = await open(page, 'duo-sheet');
  await region(page, 'left/name').click();
  const name = page.getByRole('textbox', { name: '名字', exact: true });
  await name.fill('保存測試');
  await page.waitForTimeout(300);
  await page.reload();
  await expect(notice(page, '已載入最近一次的編輯。')).toBeVisible();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('保存測試');
  /* 圖片（給專案檔用） */
  await region(page, 'left/profile').click();
  await choose(page, page.getByRole('button', { name: '頭像：選擇圖片' }), [
    file('red.png', await png(200, 200, [220, 30, 40])),
  ]);
  await page
    .getByRole('dialog', { name: '裁切圖片' })
    .getByRole('button', { name: '套用' })
    .click();
  await expect(page.locator('[data-slot="left.profile"] img')).toBeVisible();

  /* 存檔槽：建立、改名、讀取、刪除 */
  await openProjectItem(page, '存檔槽…');
  const slots = page.getByRole('dialog', { name: '存檔槽' });
  await slots.getByRole('button', { name: '建立新的存檔槽' }).click();
  const list = slots.getByTestId('slot-list').getByRole('listitem');
  await expect(list).toHaveCount(1);
  await expect(list.first().getByRole('textbox', { name: '存檔槽名稱' })).toHaveValue('雙人資料卡');
  await expect(list.first().getByRole('img', { name: '存檔槽的預覽' })).toBeVisible();
  const slotName = list.first().getByRole('textbox', { name: '存檔槽名稱' });
  /* 名稱改成空白：欄位立刻顯示「存檔槽」 */
  await slotName.fill('');
  await slotName.press('Enter');
  await expect(slotName).toHaveValue('存檔槽');
  /* 改名後不按 Enter、直接按「覆蓋」：新名稱保留 */
  await slotName.fill('第一版');
  await list.first().getByRole('button', { name: '覆蓋' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '覆蓋' }).click();
  /* 存檔槽視窗開著時通知區被標成 aria-hidden：直接找文字 */
  await expect(page.getByText('已存到存檔槽。').first()).toBeVisible();
  await expect(slotName).toHaveValue('第一版');
  await slots.getByRole('button', { name: '關閉' }).first().click();
  await expect(slots).toBeHidden();
  await openProjectItem(page, '存檔槽…');
  await expect(slotName).toHaveValue('第一版');
  await slots.getByRole('button', { name: '關閉' }).first().click();
  await expect(slots).toBeHidden();
  await region(page, 'left/name').click();
  await name.fill('改過了');
  await openProjectItem(page, '存檔槽…');
  await expect(list.first().getByRole('textbox', { name: '存檔槽名稱' })).toHaveValue('第一版');
  await list.first().getByRole('button', { name: '讀取' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '讀取' }).click();
  await expect(notice(page, '已讀取存檔槽。')).toBeVisible();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('保存測試');

  /* 專案檔：匯出 ZIP 解析 */
  await page.getByRole('button', { name: '專案' }).click();
  const zipDl = await download(page, page.getByRole('menuitem', { name: '存成專案檔…' }));
  expect(zipDl.suggestedFilename()).toMatch(/^雙人資料卡_\d{8}-\d{4}\.zip$/);
  const zipBytes = readFileSync((await zipDl.path()) as string);
  const entries = unzipSync(new Uint8Array(zipBytes));
  const project = JSON.parse(strFromU8(entries['project.json']));
  expect(project.tool).toBe('pair-maker');
  expect(project.data.template).toBe('duo-sheet');
  expect(project.data.draft.v['left.name']).toBe('保存測試');
  const imageId = project.data.draft.images['left.profile'];
  const imageFile = Object.keys(entries).find((k) => k.startsWith(`files/${imageId}`));
  expect(imageFile).toBeTruthy();
  const cropped = readPng(entries[imageFile as string]);
  expect([cropped.width, cropped.height]).toEqual([180, 180]);

  /* 重設 → 讀回 */
  await openProjectItem(page, '重設…');
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('角色名字');
  await expect(page.locator('[data-region="left/profile"]')).toBeVisible();
  await page.getByRole('button', { name: '專案' }).click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('開啟專案檔？');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles(file('back.zip', zipBytes, 'application/zip'));
  await expect(notice(page, '已開啟專案檔。')).toBeVisible();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('保存測試');

  const openZip = async (name: string, bytes: Buffer) => {
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
    const [ch] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
    ]);
    await ch.setFiles(file(name, bytes, 'application/zip'));
  };

  /* 別的版型的專案檔：拒絕、內容不變 */
  const other = { ...project, data: { ...project.data, template: 'roster' } };
  await openZip(
    'other.zip',
    Buffer.from(zipSync({ 'project.json': strToU8(JSON.stringify(other)) })),
  );
  await expect(page.getByText(/這是「多人資料卡（1～30 人）」的專案檔/).first()).toBeVisible();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('保存測試');

  /* 缺圖的專案檔（這個頁面沒見過的圖片 id）：拒絕；之後同一個頁面讀完整的（帶著那張圖）讀得進來 */
  const fresh = {
    ...project,
    data: {
      ...project.data,
      draft: {
        ...project.data.draft,
        v: { ...project.data.draft.v, 'left.name': '補圖之後' },
        images: { ...project.data.draft.images, 'left.profile': 'e2efreshimage' },
      },
    },
  };
  const freshJson = strToU8(JSON.stringify(fresh));
  await openZip('missing.zip', Buffer.from(zipSync({ 'project.json': freshJson })));
  await expect(page.getByText('ZIP 裡少了需要的圖片。').first()).toBeVisible();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('保存測試');
  /* 拖放較新版本的網站存的專案檔：不問「開啟專案檔？」，直接說明不能開（同「專案」選單；2026-12 共用層小修） */
  await dropFile(
    page,
    'newer.zip',
    Buffer.from(
      zipSync({
        'project.json': strToU8(JSON.stringify({ ...project, version: project.version + 1 })),
      }),
    ),
  );
  await expect(
    page.getByText('這是較新版本的網站存的專案檔，請重新整理頁面或用最新版開啟。').first(),
  ).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('保存測試');
  await openZip(
    'full.zip',
    Buffer.from(
      zipSync({
        'project.json': freshJson,
        'files/e2efreshimage.png': entries[imageFile as string],
      }),
    ),
  );
  await expect(notice(page, '已開啟專案檔。').first()).toBeVisible();
  await region(page, 'left/name').click();
  await expect(name).toHaveValue('補圖之後');
  await region(page, 'left/profile').click();
  await expect(page.locator('[data-slot="left.profile"] img')).toBeVisible();

  /* 存檔槽刪除 */
  await openProjectItem(page, '存檔槽…');
  await list.first().getByRole('button', { name: '刪除' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
  await expect(list).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* ---------- 2026-10：跟進原作的更新（背景、段落標題、每列張數、文字不被欄邊切掉、舊資料） ---------- */

const BLUE: [number, number, number] = [30, 60, 200];
const YELLOW: [number, number, number] = [240, 200, 40];

/** 左半 a、右半 b 的 PNG */
async function halves(
  w: number,
  h: number,
  a: [number, number, number],
  b: [number, number, number],
): Promise<Buffer> {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const c = x < w / 2 ? a : b;
      px[k] = c[0];
      px[k + 1] = c[1];
      px[k + 2] = c[2];
      px[k + 3] = 255;
    }
  return Buffer.from(await encodePng(px, w, h));
}

/** 範圍裡比 limit 暗的像素數（白底上的字） */
function ink(p: Png, x0: number, y0: number, x1: number, y1: number, limit = 200): number {
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (p.at(x, y)[0] < limit) n++;
  return n;
}

/** 兩張 PNG 在範圍裡不同的像素數 */
function changed(a: Png, b: Png, x0: number, y0: number, x1: number, y1: number): number {
  let n = 0;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) if (!near(a.at(x, y), b.at(x, y), 3)) n++;
  return n;
}

/** 點選區用鍵盤開啟（同一個項目可能有好幾塊重疊的點選區） */
async function openItem(page: Page, key: string) {
  await region(page, key).focus();
  await page.keyboard.press('Enter');
}

async function applyCrop(page: Page, size?: string) {
  const dialog = page.getByRole('dialog', { name: '裁切圖片' });
  await expect(dialog).toBeVisible();
  if (size) await expect(dialog.getByTestId('frame-output')).toHaveText(size);
  await dialog.getByRole('button', { name: '套用' }).click();
  await expect(dialog).toBeHidden();
}

test('雙人資料卡的背景：單色、圖片（模糊時四周不變淡）、出處、全身圖淡入背景（2026-10）', async ({
  page,
}) => {
  const errors = await open(page, 'duo-sheet');
  /* 共用（背景）排第一個 */
  await expect(page.getByRole('tab').first()).toHaveText('共用');
  /* 點畫布上沒有其他元素的地方 → 共用 背景 */
  const at = await screenAt(page, 960, 100);
  await page.mouse.click(at.x, at.y);
  await expect(heading(page)).toHaveText('共用 背景');
  await expect(page.getByRole('radio', { name: '單色' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('switch', { name: '背景模糊' })).toHaveCount(0);
  await page.getByRole('textbox', { name: '背景色色碼' }).fill('#204060');
  let { png: out } = await downloadPng(page);
  expect(near(out.at(960, 100), [0x20, 0x40, 0x60])).toBe(true);
  /* 全身圖的空格子：深色底淡入背景色（以前是淡入固定的底色） */
  expect(near(out.at(335, 540), [0x20, 0x40, 0x60], 20)).toBe(true);

  /* 圖片：背景色藏起來、出現模糊與圖片格；還沒放圖時是預設的底色 */
  await page.waitForTimeout(600);
  await page.getByRole('radio', { name: '圖片' }).click();
  await expect(page.getByRole('textbox', { name: '背景色色碼' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: '背景模糊' })).toBeVisible();
  ({ png: out } = await downloadPng(page));
  expect(near(out.at(960, 100), [0xf3, 0xf1, 0xec])).toBe(true);
  /* 左半藍、右半黃：裁切框 16:9、存成 1920 × 1080 */
  await choose(page, page.getByRole('button', { name: '背景圖片：選擇圖片' }), [
    file('bg.png', await halves(1920, 1080, BLUE, YELLOW)),
  ]);
  await applyCrop(page, '1920 × 1080 px');
  await expect(page.locator('[data-slot="c.bg"] img')).toBeVisible();
  ({ png: out } = await downloadPng(page));
  expect(near(out.at(600, 10), BLUE)).toBe(true);
  expect(near(out.at(1320, 10), YELLOW)).toBe(true);
  expect(near(out.at(956, 10), BLUE)).toBe(true);
  expect(near(out.at(964, 10), YELLOW)).toBe(true);
  /* 全身圖的空格子淡入背景圖：格子右緣附近透出藍色 */
  const edge = out.at(335, 540);
  expect(edge[2]).toBeGreaterThan(150);
  expect(edge[0]).toBeLessThan(80);

  /* 模糊：交界變模糊；四周用邊上的像素延伸，不會淡出一圈底色 */
  await page.getByRole('switch', { name: '背景模糊' }).click();
  ({ png: out } = await downloadPng(page));
  expect(near(out.at(956, 10), BLUE)).toBe(false);
  expect(near(out.at(964, 10), YELLOW)).toBe(false);
  expect(near(out.at(600, 0), BLUE, 4)).toBe(true);
  expect(near(out.at(1320, 0), YELLOW, 4)).toBe(true);

  /* 出處：畫在畫布下緣中央 */
  const noCite = out;
  await page.getByRole('textbox', { name: '背景圖片：出處' }).fill('某某攝');
  ({ png: out } = await downloadPng(page));
  expect(changed(noCite, out, 860, 1052, 1060, 1078)).toBeGreaterThan(20);
  expect(changed(noCite, out, 0, 1052, 700, 1078)).toBe(0);

  /* 全身圖（紅）：左半部不透明，右緣附近透出後面的背景圖（藍） */
  await openItem(page, 'left/full');
  await expect(heading(page)).toHaveText('左 全身圖');
  await choose(page, page.getByRole('button', { name: '全身圖：選擇圖片' }), [
    file('red.png', await png(340, 1080, [220, 30, 40])),
  ]);
  await applyCrop(page, '340 × 1080 px');
  ({ png: out } = await downloadPng(page));
  expect(near(out.at(100, 540), [220, 30, 40])).toBe(true);
  const mix = out.at(300, 540);
  expect(mix[2]).toBeGreaterThan(110);
  expect(mix[0]).toBeGreaterThan(90);
  /* 到格子內緣（x 340）剛好透明：最後一欄已經幾乎是背景，沒有一道直階（7.2 修正） */
  expect(near(out.at(339, 540), BLUE, 8)).toBe(true);
  expect(near(out.at(350, 540), BLUE, 12)).toBe(true);

  /* 重新整理後還原（背景模式、圖片、模糊、出處） */
  await page.waitForTimeout(300);
  await page.reload();
  await expect(notice(page, '已載入最近一次的編輯。')).toBeVisible();
  await page.getByRole('tab', { name: '共用' }).click();
  await expect(page.getByRole('radio', { name: '圖片' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('switch', { name: '背景模糊' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByRole('textbox', { name: '背景圖片：出處' })).toHaveValue('某某攝');
  const { png: again } = await downloadPng(page);
  expect(changed(out, again, 0, 0, 1920, 1080)).toBe(0);
  /* 切回單色：圖片的設定保留，畫面回到背景色 */
  await page.getByRole('radio', { name: '單色' }).click();
  await expect(page.getByRole('textbox', { name: '背景色色碼' })).toHaveValue('#204060');
  ({ png: out } = await downloadPng(page));
  expect(near(out.at(600, 10), [0x20, 0x40, 0x60])).toBe(true);
  expect(errors).toEqual([]);
});

test('雙人資料卡的段落標題：預設文字第一次聚焦清空、改字、右邊靠右、空白不畫（2026-10）', async ({
  page,
}) => {
  const errors = await open(page, 'duo-sheet');
  const { png: before } = await downloadPng(page);
  await openItem(page, 'left/looks');
  await expect(heading(page)).toHaveText('左 外觀說明');
  const title = page.getByRole('textbox', { name: '平常服裝：標題' });
  await expect(title).toHaveValue('平常服裝');
  await expect(page.getByRole('textbox', { name: '平常服裝：內容' })).toBeVisible();
  /* 標題的位置（左：x 400～670、y 268～296）有字 */
  expect(ink(before, 400, 268, 670, 296)).toBeGreaterThan(20);
  await title.focus();
  await expect(title).toHaveValue('');
  let { png: out } = await downloadPng(page);
  expect(ink(out, 400, 268, 670, 296)).toBe(0);
  await title.fill('日常穿搭');
  ({ png: out } = await downloadPng(page));
  expect(ink(out, 400, 268, 670, 296)).toBeGreaterThan(20);
  /* 右邊的角色：靠右（框 x 1250～1520、y 400～428） */
  await openItem(page, 'right/looks');
  await expect(heading(page)).toHaveText('右 外觀說明');
  const right = page.getByRole('textbox', { name: '外觀特徵：標題' });
  await right.focus();
  await right.fill('甲');
  ({ png: out } = await downloadPng(page));
  expect(ink(before, 1250, 400, 1480, 428)).toBeGreaterThan(0);
  expect(ink(out, 1250, 400, 1480, 428)).toBe(0);
  expect(ink(out, 1480, 400, 1520, 428)).toBeGreaterThan(5);
  /* 重新整理後還原；改過的不再清空 */
  await page.waitForTimeout(300);
  await page.reload();
  await openItem(page, 'left/looks');
  await expect(title).toHaveValue('日常穿搭');
  await title.focus();
  await expect(title).toHaveValue('日常穿搭');
  expect(errors).toEqual([]);
});

test('多人資料卡的每列張數 2～5：畫布大小、輸出、方向鍵、復原、重新整理、專案檔（2026-10）', async ({
  page,
}) => {
  const errors = await open(page, 'roster');
  const cols = page.getByRole('radiogroup', { name: '每列張數' });
  const opt = (n: number) => cols.getByRole('radio', { name: `${n} 張` });
  await expect(opt(3)).toHaveAttribute('aria-checked', 'true');
  const add = page.getByTestId('preview').getByRole('button', { name: '新增角色' });
  for (let i = 0; i < 3; i++) await add.click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x1390');
  await page.waitForTimeout(600);
  await opt(2).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1230x1390');
  await expect(page.getByTestId('export-size')).toHaveText('1230 × 1390 px');
  const { png: out } = await downloadPng(page);
  expect([out.width, out.height]).toEqual([1230, 1390]);
  await page.waitForTimeout(600);
  await opt(4).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '2460x694');
  await page.waitForTimeout(600);
  await opt(5).click();
  for (let i = 0; i < 3; i++) await add.click();
  await expect(canvas(page)).toHaveAttribute('data-size', '3075x1390');
  /* 方向鍵＋空白鍵 */
  await page.waitForTimeout(600);
  await opt(5).focus();
  await page.keyboard.press('ArrowLeft');
  /* 負載重時焦點移動會慢一點：確定移到 4 張再按空白鍵 */
  await expect(opt(4)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(opt(4)).toHaveAttribute('aria-checked', 'true');
  await expect(canvas(page)).toHaveAttribute('data-size', '2460x1390');
  /* 復原一步：回到每列 5 張 */
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: '復原' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '3075x1390');
  await expect(opt(5)).toHaveAttribute('aria-checked', 'true');
  /* 只看這一張（7 人以上）照樣是一張卡 */
  await page.getByRole('button', { name: '只看這一張' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '615x694');
  await page.getByRole('button', { name: '看全部' }).click();
  /* 重新整理後還原 */
  await page.waitForTimeout(300);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute('data-size', '3075x1390');
  await expect(opt(5)).toHaveAttribute('aria-checked', 'true');
  /* 專案檔：版本 2、記著每列張數 */
  await page.getByRole('button', { name: '專案' }).click();
  const zipDl = await download(page, page.getByRole('menuitem', { name: '存成專案檔…' }));
  const entries = unzipSync(new Uint8Array(readFileSync((await zipDl.path()) as string)));
  const project = JSON.parse(strFromU8(entries['project.json']));
  expect(project.version).toBe(2);
  expect(project.data.draft.cols).toBe(5);
  expect(errors).toEqual([]);
});

test('多人資料卡：每列張數或人數讓畫布變小時，貼紙拉回畫布內（與改張數同一步復原）（7.2）', async ({
  page,
}) => {
  const errors = await open(page, 'roster');
  const add = page.getByTestId('preview').getByRole('button', { name: '新增角色' });
  for (let i = 1; i < 30; i++) await add.click();
  const cols = page.getByRole('radiogroup', { name: '每列張數' });
  await page.waitForTimeout(600);
  await cols.getByRole('radio', { name: '2 張' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1230x10412');
  /* 貼紙加在畫布中央（615, 5206） */
  await page.waitForTimeout(600);
  await page.getByRole('tab', { name: '貼紙' }).click();
  await choose(page, page.getByRole('button', { name: '加入貼紙' }), [
    file('blue.png', await png(400, 200, [30, 60, 200])),
  ]);
  await expect(stickerBtn(page)).toHaveCount(1);
  expect(await placement(page)).toEqual([615, 5206, 300, 150, 0]);
  /* 每列 5 張（3075 × 4166）：拉回到下緣往內 16 px 還看得到 */
  await page.waitForTimeout(600);
  await cols.getByRole('radio', { name: '5 張' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '3075x4166');
  expect(await placement(page)).toEqual([615, 4166 - 16 + 75, 300, 150, 0]);
  const { png: out } = await downloadPng(page);
  expect(near(out.at(615, 4166 - 4), [30, 60, 200])).toBe(true);
  /* 復原一步：每列 2 張、貼紙回到原位 */
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: '復原' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1230x10412');
  expect(await placement(page)).toEqual([615, 5206, 300, 150, 0]);
  /* 刪除角色讓畫布變矮時也一樣：每列 5 張、刪到剩 5 人（3075 × 694） */
  await page.getByRole('button', { name: '重做' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '3075x4166');
  for (let n = 30; n > 5; n--) {
    await page.getByRole('tab', { name: `角色 ${n}` }).click();
    await page.getByTestId('editor-panel').getByRole('button', { name: '刪除這個角色' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除這個角色' }).click();
  }
  await expect(canvas(page)).toHaveAttribute('data-size', '3075x694');
  expect(await placement(page)).toEqual([615, 694 - 16 + 75, 300, 150, 0]);
  /* 重新整理後照樣讀得回來 */
  await page.waitForTimeout(300);
  await page.reload();
  await expect(notice(page, '已載入最近一次的編輯。')).toBeVisible();
  expect(await placement(page)).toEqual([615, 694 - 16 + 75, 300, 150, 0]);
  expect(errors).toEqual([]);
});

test('舊的資料（版本 1）照常讀：自動儲存、專案檔、存檔槽（2026-10）', async ({ page }) => {
  const errors = await open(page, 'duo-sheet');
  await region(page, 'left/name').click();
  await page.getByRole('textbox', { name: '名字', exact: true }).fill('舊資料');
  await page.waitForTimeout(300);
  /* 自動儲存改成版本 1：拿掉 2026-10 新增的設定 */
  const DUO_NEW = [
    'c.bgMode',
    'c.bgColor',
    'c.bgBlur',
    'left.outfitTitle',
    'left.featuresTitle',
    'right.outfitTitle',
    'right.featuresTitle',
  ];
  const toV1 = (key: string, drop: string[], dropTop: string[]) =>
    page.evaluate(
      ([key, drop, dropTop]) => {
        const raw = JSON.parse(localStorage.getItem(key as string) ?? '{}');
        for (const k of drop as string[]) delete raw.state.data.v[k];
        for (const k of dropTop as string[]) delete raw.state.data[k];
        raw.version = 1;
        localStorage.setItem(key as string, JSON.stringify(raw));
        return raw.state.data;
      },
      [key, drop, dropTop] as const,
    );
  const oldDuo = await toV1('trpg-toolkit:pair-maker:duo-sheet', DUO_NEW, []);
  expect(oldDuo.v['c.bgMode']).toBeUndefined();
  await page.reload();
  await expect(notice(page, '已載入最近一次的編輯。')).toBeVisible();
  await region(page, 'left/name').click();
  await expect(page.getByRole('textbox', { name: '名字', exact: true })).toHaveValue('舊資料');
  const { png: out } = await downloadPng(page);
  expect(near(out.at(960, 100), [0xf3, 0xf1, 0xec])).toBe(true);
  expect(ink(out, 400, 268, 670, 296)).toBeGreaterThan(20);
  await openItem(page, 'left/looks');
  await expect(page.getByRole('textbox', { name: '平常服裝：標題' })).toHaveValue('平常服裝');

  /* 多人資料卡：沒有每列張數 → 3 */
  await page.goto(`${URL}?t=roster`);
  await expect(page.getByTestId('template-name')).toBeVisible();
  const cols = page.getByRole('radiogroup', { name: '每列張數' });
  await page.getByTestId('preview').getByRole('button', { name: '新增角色' }).click();
  await page.waitForTimeout(600);
  await cols.getByRole('radio', { name: '2 張' }).click();
  for (let i = 0; i < 2; i++)
    await page.getByTestId('preview').getByRole('button', { name: '新增角色' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1230x1390');
  await page.waitForTimeout(300);
  /* 先存一份專案檔與存檔槽（之後改成版本 1 再讀） */
  await page.getByRole('button', { name: '專案' }).click();
  const zipDl = await download(page, page.getByRole('menuitem', { name: '存成專案檔…' }));
  const entries = unzipSync(new Uint8Array(readFileSync((await zipDl.path()) as string)));
  const project = JSON.parse(strFromU8(entries['project.json']));
  await openProjectItem(page, '存檔槽…');
  const slots = page.getByRole('dialog', { name: '存檔槽' });
  await slots.getByRole('button', { name: '建立新的存檔槽' }).click();
  await expect(slots.getByTestId('slot-list').getByRole('listitem')).toHaveCount(1);
  await slots.getByRole('button', { name: '關閉' }).first().click();
  /* 自動儲存（版本 1）→ 每列 3 張 */
  await toV1('trpg-toolkit:pair-maker:roster', [], ['cols']);
  await page.reload();
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x1390');
  await expect(cols.getByRole('radio', { name: '3 張' })).toHaveAttribute('aria-checked', 'true');
  /* 專案檔（版本 1、沒有 cols）→ 每列 3 張 */
  await page.waitForTimeout(600);
  await cols.getByRole('radio', { name: '4 張' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '2460x694');
  delete project.data.draft.cols;
  project.version = 1;
  await page.getByRole('button', { name: '專案' }).click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles(
    file(
      'old.zip',
      Buffer.from(zipSync({ ...entries, 'project.json': strToU8(JSON.stringify(project)) })),
      'application/zip',
    ),
  );
  await expect(notice(page, '已開啟專案檔。')).toBeVisible();
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x1390');
  /* 存檔槽（以前沒有記版本、沒有 cols）→ 每列 3 張 */
  await page.waitForTimeout(600);
  await cols.getByRole('radio', { name: '2 張' }).click();
  await expect(canvas(page)).toHaveAttribute('data-size', '1230x1390');
  const fixed = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const req = indexedDB.open('trpg-toolkit:tool:pair-maker:slots');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('kv', 'readwrite');
          const kv = tx.objectStore('kv');
          let n = 0;
          const cur = kv.openCursor();
          cur.onsuccess = () => {
            const c = cur.result;
            if (!c) return;
            const r = c.value;
            if (r.templateId === 'roster') {
              delete r.version;
              delete r.data.cols;
              c.update(r);
              n++;
            }
            c.continue();
          };
          tx.oncomplete = () => {
            db.close();
            resolve(n);
          };
        };
      }),
  );
  expect(fixed).toBe(1);
  await openProjectItem(page, '存檔槽…');
  await slots
    .getByTestId('slot-list')
    .getByRole('listitem')
    .first()
    .getByRole('button', { name: '讀取' })
    .click();
  await page.getByRole('alertdialog').getByRole('button', { name: '讀取' }).click();
  await expect(notice(page, '已讀取存檔槽。')).toBeVisible();
  await expect(canvas(page)).toHaveAttribute('data-size', '1845x1390');
  expect(errors).toEqual([]);
});

test('文字記錄：行尾的字不被欄邊切掉（雙欄配對的右欄、明體）（2026-10）', async ({ page }) => {
  const errors = await open(page, 'log-duo');
  const { png: out } = await downloadPng(page);
  /* 右欄本文的框是 x 436～728、y 440～1030，每一行靠右：行尾的字形超出欄邊的部分要畫出來 */
  expect(ink(out, 700, 440, 728, 1020, 235)).toBeGreaterThan(50);
  expect(ink(out, 728, 440, 731, 1020, 235)).toBeGreaterThan(0);
  expect(ink(out, 732, 440, 760, 1020, 235)).toBe(0);
  expect(errors).toEqual([]);
});

/* ---------- 版面 ---------- */

test('390 寬沒有橫向捲動；1280 與 390 的視覺基準', async ({ page }) => {
  const errors = await open(page, 'duo-sheet');
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('pair-maker-1280.png', { fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const t of ['duo-sheet', 'roster', 'log-duo', 'pattern-banner']) {
    await page.goto(`${URL}?t=${t}`);
    await expect(page.getByTestId('template-name')).toBeVisible();
    await noHorizontalScroll(page);
  }
  await page.goto(URL);
  await noHorizontalScroll(page);
  await page.goto(`${URL}?t=duo-sheet`);
  await expect(page.getByTestId('template-name')).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('pair-maker-390.png', { fullPage: true });
  expect(errors).toEqual([]);
});
