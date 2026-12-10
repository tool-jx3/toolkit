/**
 * 套用後馬上匯出、存檔（內部改善「套用後馬上匯出的同類問題」，2026-12-09）：
 * 裁切、加圖的對話框按下就關，存圖、解碼、寫進內容在背景跑；這時馬上按匯出、存專案檔、列印，
 * 以前拿到的是套用前的內容。現在輸出前先等正在存的圖（共用的 createPendingWork；專案選單的 pending）。
 *
 * 平常背景只跑幾十毫秒，這裡用 tests/helpers/slowSave.ts 讓存圖多等 1.5 秒：改版前每一項都會拿到套用前的內容，
 * 改版後匯出等它做完。每一項都和「等一下再匯出」的結果比（或直接看內容）。
 * - coc-sheet：選圖裁切後馬上匯出 PNG、存專案檔；調整裁切後馬上匯出 PNG、Ctrl＋P（預覽的頭像晚一步才換）；
 * - height-board：加入角色後馬上匯出 PNG、存專案檔；
 * - relation-chart：頭像的調整範圍後馬上 Ctrl＋S；
 * - rank-chart：調整裁切後馬上存專案檔；
 * - obs-tachie：指定範圍裁切、修掉透明留白後馬上存專案檔；第 3 步的輸出在處理完之前停用；
 * - pair-maker：背景圖片裁切後馬上存專案檔；
 * - map-editor：地圖圖片「放進地圖」之後對話框才關（馬上按「自動牆」時地圖上已經有圖）。
 */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { installSlowSave, slowSave } from '../helpers/slowSave';

/** 存圖多等的時間（毫秒） */
const SLOW = 1500;

const urlOf = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

async function open(page: Page, id: string, heading?: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await installSlowSave(page);
  await page.goto(urlOf(id));
  if (heading) await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  return errors;
}

const btn = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true });
const file = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/png', buffer });

/** w × h 的 PNG：box（x, y, 寬, 高）裡是 rgb，其他透明（不給 box 時整張） */
async function png(w: number, h: number, rgb: [number, number, number], box?: number[]) {
  const px = new Uint8Array(w * h * 4);
  const [bx, by, bw, bh] = box ?? [0, 0, w, h];
  for (let y = by; y < by + bh; y++)
    for (let x = bx; x < bx + bw; x++) px.set([...rgb, 255], (y * w + x) * 4);
  return Buffer.from(await encodePng(px, w, h));
}

async function downloaded(page: Page, trigger: () => Promise<unknown>): Promise<Buffer> {
  const [dl] = await Promise.all([page.waitForEvent('download'), trigger()]);
  return readFileSync((await dl.path()) as string);
}

const saveProject = (page: Page) =>
  downloaded(page, async () => {
    await btn(page, '專案').click();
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

/** PNG 的寬高（IHDR） */
function pngSize(b: Uint8Array): [number, number] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return [v.getUint32(16), v.getUint32(20)];
}

/* ---------------- coc-sheet ---------------- */

test.describe('CoC 調查員角色卡（coc-sheet）', () => {
  /** 選一張 300 × 200 的圖（右半邊是 rgb、左半邊透明），打開裁切 */
  async function upload(page: Page, rgb: [number, number, number] = [200, 40, 40]) {
    await page.getByRole('tab', { name: '基本資料', exact: true }).click();
    await page
      .getByLabel('選擇圖片', { exact: true })
      .setInputFiles(file('p.png', await png(300, 200, rgb, [150, 0, 150, 200])));
    const dialog = page.getByRole('dialog', { name: '裁切頭像' });
    await expect(dialog).toBeVisible();
    return dialog;
  }
  const exportPng = (page: Page) => downloaded(page, () => btn(page, '匯出 PNG').click());
  const portrait = (page: Page) =>
    page.getByTestId('sheet-paper').locator('.cs-portrait-frame img').first();

  test('選圖、裁切「套用」後馬上存專案檔、匯出 PNG：有新的頭像', async ({ page }) => {
    const errors = await open(page, 'coc-sheet', 'CoC 調查員角色卡');
    /* 還沒有頭像：馬上存專案檔，專案檔裡有剛放的頭像 */
    let dialog = await upload(page);
    await slowSave(page, SLOW);
    await dialog.getByRole('button', { name: '套用' }).click();
    const p = unzipProject(await saveProject(page));
    await slowSave(page, 0);
    const id = p.data.sheets[0].portrait?.assetId;
    expect(id).toBeTruthy();
    expect(p.files).toEqual([`files/${id}.png`]);
    await expect(portrait(page)).toBeVisible();
    const old = await exportPng(page);

    /* 換一張（藍）：馬上匯出 PNG（等的時候按鈕寫「準備匯出中…」），和等一下再匯出的相同 */
    const before = await portrait(page).getAttribute('src');
    dialog = await upload(page, [40, 60, 200]);
    await slowSave(page, SLOW);
    await dialog.getByRole('button', { name: '套用' }).click();
    const now = await downloaded(page, async () => {
      await btn(page, '匯出 PNG').click();
      await expect(btn(page, '準備匯出中…')).toBeDisabled();
    });
    await expect(btn(page, '匯出 PNG')).toBeEnabled();
    await slowSave(page, 0);
    await expect(portrait(page)).not.toHaveAttribute('src', before ?? '');
    const later = await exportPng(page);
    expect(later.equals(old), '換了頭像，PNG 應該不同').toBe(false);
    expect(now.equals(later)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('調整裁切「套用」後馬上匯出 PNG、列印（Ctrl＋P）：預覽換上新的頭像才畫', async ({
    page,
  }) => {
    const errors = await open(page, 'coc-sheet', 'CoC 調查員角色卡');
    const dialog = await upload(page);
    await dialog.getByRole('button', { name: '套用' }).click();
    await expect(portrait(page)).toBeVisible();
    const before = await portrait(page).getAttribute('src');
    const old = await exportPng(page);
    /* 範圍移到右半邊（只有右邊的圖是藍的）：換範圍是馬上寫進角色卡，頭像圖在背景重畫 */
    const move = async (x: string) => {
      await btn(page, '調整裁切').click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole('spinbutton', { name: 'X' }).fill(x);
      await dialog.getByRole('spinbutton', { name: 'X' }).press('Enter');
      await slowSave(page, SLOW);
      await dialog.getByRole('button', { name: '套用' }).click();
    };
    await move('140');
    const now = await exportPng(page);
    await slowSave(page, 0);
    await expect(portrait(page)).not.toHaveAttribute('src', before ?? '');
    const later = await exportPng(page);
    expect(later.equals(old), '範圍改了，PNG 應該不同').toBe(false);
    expect(now.equals(later)).toBe(true);

    /* Ctrl＋P：等的時候列印鈕停用、寫「準備列印中…」；列印的頁面用的是新的頭像（舊的網址已經收回） */
    const shown = await portrait(page).getAttribute('src');
    await move('0');
    await page.keyboard.press('Control+p');
    await expect(btn(page, '準備列印中…')).toBeDisabled();
    await expect(btn(page, '列印／存成 PDF')).toBeEnabled();
    const frame = page.frameLocator('iframe[data-paged-print]');
    await expect(frame.locator('.cs-portrait-frame img')).toHaveCount(1);
    const printed = await frame.locator('.cs-portrait-frame img').getAttribute('src');
    await slowSave(page, 0);
    expect(printed).not.toBe(shown);
    await expect(portrait(page)).toHaveAttribute('src', printed ?? '');
    expect(errors).toEqual([]);
  });
});

/* ---------------- height-board ---------------- */

test.describe('立繪身高比較板（height-board）', () => {
  async function choose(page: Page, files: ReturnType<typeof file>[]) {
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser'),
      btn(page, '選擇圖片…').click(),
    ]);
    await fc.setFiles(files);
  }
  const count = (page: Page) =>
    page.evaluate(
      () =>
        (
          window as unknown as { __heightBoard: { data: () => { characters: unknown[] } } }
        ).__heightBoard.data().characters.length,
    );
  const figure = (rgb: [number, number, number]) => png(200, 400, rgb, [50, 60, 100, 300]);

  test('「加入」後馬上匯出 PNG、存專案檔：有剛加入的角色', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('trpg-toolkit:height-board:tour-seen', '1');
      } catch {
        /* 不能存就算了 */
      }
    });
    const errors = await open(page, 'height-board', '立繪身高比較板');
    await choose(page, [file('A.png', await figure([220, 60, 60]))]);
    let d = page.getByRole('dialog', { name: '加入角色' });
    await d.getByRole('spinbutton', { name: '身高' }).fill('160');
    await d.getByRole('button', { name: '加入', exact: true }).click();
    await expect.poll(() => count(page)).toBe(1);
    const one = await downloaded(page, () => btn(page, '匯出 PNG').click());

    /* 一次加兩張：馬上匯出 PNG */
    await choose(page, [
      file('B.png', await figure([40, 140, 220])),
      file('C.png', await figure([60, 170, 90])),
    ]);
    d = page.getByRole('dialog', { name: '加入 2 張圖片' });
    await d.getByRole('spinbutton', { name: '第 1 張的身高' }).fill('120');
    await d.getByRole('spinbutton', { name: '第 2 張的身高' }).fill('190');
    await slowSave(page, SLOW);
    await d.getByRole('button', { name: '加入', exact: true }).click();
    const now = await downloaded(page, () => btn(page, '匯出 PNG').click());
    await slowSave(page, 0);
    await expect.poll(() => count(page)).toBe(3);
    const later = await downloaded(page, () => btn(page, '匯出 PNG').click());
    expect(pngSize(now)).not.toEqual(pngSize(one));
    expect(now.equals(later)).toBe(true);

    /* 再加一張：馬上存專案檔 */
    await choose(page, [file('D.png', await figure([200, 160, 40]))]);
    d = page.getByRole('dialog', { name: '加入角色' });
    await d.getByRole('spinbutton', { name: '身高' }).fill('150');
    await slowSave(page, SLOW);
    await d.getByRole('button', { name: '加入', exact: true }).click();
    const p = unzipProject(await saveProject(page));
    await slowSave(page, 0);
    expect(p.data.characters).toHaveLength(4);
    expect(p.files).toHaveLength(4);
    expect(errors).toEqual([]);
  });
});

/* ---------------- relation-chart ---------------- */

test.describe('角色關係圖產生器（relation-chart）', () => {
  test('頭像「調整範圍」套用後馬上 Ctrl＋S：專案檔裡是新的頭像', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const errors = await open(page, 'relation-chart', '角色關係圖產生器');
    await expect(page.getByTestId('chart').locator('svg')).toBeVisible();
    await page
      .getByRole('button', { name: /新增角色/ })
      .first()
      .click();
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByTestId('avatar-upload').click(),
    ]);
    /* 左半紅、右半藍 */
    const half = new Uint8Array(200 * 100 * 4);
    for (let i = 0; i < 200 * 100; i++)
      half.set(i % 200 < 100 ? [255, 0, 0, 255] : [0, 0, 255, 255], i * 4);
    await fc.setFiles(file('rb.png', Buffer.from(await encodePng(half, 200, 100))));
    await expect(page.locator('image.av-img').first()).toBeVisible();
    await page.getByTestId('avatar-crop').click();
    const dlg = page.getByRole('dialog', { name: /調整範圍/ });
    await expect(dlg).toBeVisible();
    const box = await dlg.locator('canvas').first().boundingBox();
    if (!box) throw new Error('看不到檢視區');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await slowSave(page, SLOW);
    await dlg.getByRole('button', { name: '套用' }).click();
    const p = unzipProject(await downloaded(page, () => page.keyboard.press('Control+s')));
    await slowSave(page, 0);
    const avatar = p.data.sheets[p.data.active].chars[0].avatar;
    /* 存的是套用後的頭像：有位置、成品圖在檔案裡 */
    expect(avatar.place).not.toBeNull();
    expect(p.files).toContain(`files/${avatar.img}.png`);
    /* 自動儲存（延後約 0.4 秒寫）也是同一張 */
    await expect
      .poll(() =>
        page.evaluate(() => {
          const d = JSON.parse(localStorage.getItem('trpg-toolkit:relation-chart') ?? 'null')?.state
            ?.data;
          return d?.sheets[d.active].chars[0].avatar?.img ?? null;
        }),
      )
      .toBe(avatar.img);
    expect(errors).toEqual([]);
  });
});

/* ---------------- rank-chart ---------------- */

test.describe('排行榜產生器（rank-chart）', () => {
  test('調整裁切「套用」後馬上存專案檔：是新的範圍與裁切圖', async ({ page }) => {
    const errors = await open(page, 'rank-chart', '排行榜產生器');
    await page.getByRole('tab', { name: /角色名單/ }).click();
    const add = page.getByRole('button', { name: /^加照片：/ }).first();
    const name = ((await add.getAttribute('aria-label')) ?? '').replace(/^加照片：/, '');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), add.click()]);
    /* 左半紅、右半透明：範圍換到最左邊時裁切圖不同 */
    await chooser.setFiles(file('q.png', await png(400, 300, [200, 30, 30], [0, 0, 200, 300])));
    const dlg = page.getByRole('dialog', { name: `裁切：${name}` });
    await dlg.getByRole('button', { name: '套用' }).click();
    await expect(dlg).toHaveCount(0);
    await expect(page.getByRole('button', { name: `調整裁切：${name}` })).toBeVisible();
    const first = unzipProject(await saveProject(page)).data.characters[0];
    await page.getByRole('button', { name: `調整裁切：${name}` }).click();
    await expect(dlg).toBeVisible();
    await dlg.getByRole('spinbutton', { name: 'X' }).fill('0');
    await dlg.getByRole('spinbutton', { name: 'X' }).press('Enter');
    await slowSave(page, SLOW);
    await dlg.getByRole('button', { name: '套用' }).click();
    const p = unzipProject(await saveProject(page));
    await slowSave(page, 0);
    const ch = p.data.characters[0];
    expect(first.crop).toEqual({ zoom: 1, x: 0, y: 0 });
    expect(ch.crop).toEqual({ zoom: 1, x: 1, y: 0 });
    expect(ch.thumb).not.toBe(first.thumb);
    expect(p.files).toContain(`files/${ch.thumb}.png`);
    expect(errors).toEqual([]);
  });
});

/* ---------------- obs-tachie ---------------- */

test.describe('Discord 通話立繪產生器（obs-tachie）', () => {
  const step = (page: Page, label: string) =>
    page
      .getByRole('navigation', { name: '步驟' })
      .getByRole('button', { name: new RegExp(label) })
      .click();
  /** 預設集的圖片在專案檔裡的寬高 */
  async function projectImage(page: Page): Promise<[number, number]> {
    const json = JSON.parse((await saveProject(page)).toString('utf8'));
    const key = json.data.data.presets[0].image;
    return pngSize(Buffer.from(json.data.images[key].split(',')[1], 'base64'));
  }

  test('指定範圍裁切、修掉透明留白「套用」後馬上存專案檔；第 3 步的輸出在處理完之前停用', async ({
    page,
  }) => {
    const errors = await open(page, 'obs-tachie', 'Discord 通話立繪產生器');
    await page.getByLabel('Discord 使用者 ID').fill('123456789012345678');
    await btn(page, '新增').click();
    await step(page, '立繪與效果');
    await btn(page, '新增預設集').click();
    await page.getByRole('radio', { name: '上傳', exact: true }).click();
    await page
      .getByRole('group', { name: '把立繪圖片拖到這裡' })
      .locator('input[type=file]')
      .setInputFiles(file('t.png', await png(300, 600, [60, 110, 200], [70, 40, 160, 520])));
    await expect(page.getByTestId('image-size')).toHaveText('300×600px');

    /* 修掉透明留白 → 馬上存專案檔：160 × 520 */
    await btn(page, '修掉透明留白').click();
    const confirm = page.getByTestId('trim-confirm');
    await expect(confirm.getByTestId('crop-summary')).toContainText(/KB → .+KB/);
    await slowSave(page, SLOW);
    await confirm.getByRole('button', { name: '套用' }).click();
    expect(await projectImage(page)).toEqual([160, 520]);
    await slowSave(page, 0);
    await expect(page.getByTestId('image-size')).toHaveText('160×520px');

    /* 指定範圍裁切 → 馬上存專案檔：100 × 520 */
    const range = async (x: number, width: number) => {
      await btn(page, '指定範圍裁切').click();
      const dialog = page.getByRole('dialog', { name: '指定範圍裁切' });
      await dialog.getByRole('spinbutton', { name: 'X' }).fill(String(x));
      await dialog.getByRole('spinbutton', { name: '寬' }).fill(String(width));
      await dialog.getByRole('button', { name: '確定' }).click();
      await expect(dialog.getByTestId('crop-summary')).toBeVisible();
      await slowSave(page, SLOW);
      await dialog.getByRole('button', { name: '套用' }).click();
    };
    await range(10, 100);
    expect(await projectImage(page)).toEqual([100, 520]);
    await slowSave(page, 0);
    await expect(page.getByTestId('image-size')).toHaveText('100×520px');

    /* 再裁一次（寬 50）→ 馬上到第 3 步：處理完之前不能複製、儲存，之後是新的 CSS */
    await range(0, 50);
    await step(page, '組合與輸出');
    await expect(page.getByText('圖片處理中…')).toBeVisible();
    await expect(btn(page, '儲存 .css')).toBeDisabled();
    await slowSave(page, 0);
    await expect(btn(page, '儲存 .css')).toBeEnabled();
    await expect(page.getByText('圖片處理中…')).toHaveCount(0);
    const css = (await downloaded(page, () => btn(page, '儲存 .css').click())).toString('utf8');
    expect(css).toContain('width: 50px !important;');
    expect(errors).toEqual([]);
  });
});

/* ---------------- pair-maker ---------------- */

test.describe('角色介紹圖產生器（pair-maker）', () => {
  test('背景圖片裁切「套用」後馬上存專案檔：有剛放的圖', async ({ page }) => {
    const errors = await open(page, 'pair-maker', '角色介紹圖產生器');
    await page.goto(`${urlOf('pair-maker')}?t=duo-sheet`);
    await expect(page.getByTestId('template-name')).toBeVisible();
    const canvas = page.getByTestId('pair-canvas');
    const b = await canvas.boundingBox();
    const size = ((await canvas.getAttribute('data-size')) ?? '1x1').split('x').map(Number);
    if (!b) throw new Error('沒有畫布');
    await page.mouse.click(b.x + (960 / size[0]) * b.width, b.y + (100 / size[1]) * b.height);
    await expect(page.getByTestId('panel-heading')).toHaveText('共用 背景');
    await page.getByRole('radio', { name: '圖片' }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('button', { name: '背景圖片：選擇圖片' }).click(),
    ]);
    await chooser.setFiles(file('bg.png', await png(640, 360, [40, 90, 200])));
    const dialog = page.getByRole('dialog', { name: '裁切圖片' });
    await expect(dialog).toBeVisible();
    await slowSave(page, SLOW);
    await dialog.getByRole('button', { name: '套用' }).click();
    const p = unzipProject(await saveProject(page));
    await slowSave(page, 0);
    const ids = Object.values(p.data.draft.images) as string[];
    expect(ids).toHaveLength(1);
    expect(p.files).toEqual([`files/${ids[0]}.png`]);
    expect(errors).toEqual([]);
  });
});

/* ---------------- map-editor ---------------- */

test.describe('地圖編輯器（map-editor）', () => {
  /** 開一張新的方格地圖 */
  async function newMap(page: Page) {
    await expect(page.getByTestId('map-list')).toBeVisible();
    await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
    if (!(await page.getByTestId('new-map-dialog').isVisible()))
      await btn(page, '新增地圖').click();
    await btn(page, '建立並開啟').click();
    await expect(page.getByTestId('map-editor')).toBeVisible();
    await page.waitForFunction(
      () => !!(window as unknown as { __mapEditor?: { session?: unknown } }).__mapEditor?.session,
    );
  }
  /** 白底、每 72 px 一條黑線的格子圖，中間一道粗牆 */
  async function gridPng(page: Page): Promise<Buffer> {
    const data = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 720;
      c.height = 576;
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 720, 576);
      g.fillStyle = '#000000';
      for (let x = 0; x <= 720; x += 72) g.fillRect(x - 1, 0, 3, 576);
      for (let y = 0; y <= 576; y += 72) g.fillRect(0, y - 1, 720, 3);
      g.fillRect(144, 144, 288, 12);
      g.fillRect(144, 144, 12, 216);
      return c.toDataURL('image/png').split(',')[1];
    });
    return Buffer.from(data, 'base64');
  }

  test('地圖圖片「放進地圖」：放好才關對話框，馬上「自動牆」時地圖上已經有圖', async ({ page }) => {
    const errors = await open(page, 'map-editor');
    await newMap(page);
    await page.locator('[data-testid="tool-rail"] [data-tool="vtt"]').click();
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByTestId('vtt-pick-image').click(),
    ]);
    await fc.setFiles(file('grid.png', await gridPng(page)));
    const dlg = page.getByTestId('calib-dialog');
    await expect(dlg).toBeVisible();
    await expect(page.getByTestId('calib-confirm')).toBeEnabled();
    await slowSave(page, SLOW);
    await page.getByTestId('calib-confirm').click();
    await expect(dlg).toBeHidden({ timeout: 10_000 });
    const objects = await page.evaluate(
      () =>
        (
          window as unknown as {
            __mapEditor: { engine: { canvas: { getObjects(): { type: string }[] } } };
          }
        ).__mapEditor.engine.canvas.getObjects().length,
    );
    expect(objects, '對話框關的時候地圖圖片已經放上去了').toBe(1);
    await page.getByTestId('vtt-auto').click();
    await expect(page.getByTestId('vtt-stats')).toHaveText(/^牆 [1-9]\d* 段/);
    await slowSave(page, 0);
    await expect(page.getByText('地圖上沒有東西可以找牆')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test('「放進地圖」放不進去（圖讀不出來）：對話框留著、提示讀不到', async ({ page }) => {
    /* 開了之後 data URL 的圖一律讀不出來（模擬重取樣後的圖太大、壞掉） */
    await page.addInitScript(() => {
      const w = window as unknown as { __breakDataImages: boolean };
      w.__breakDataImages = false;
      const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      if (!src?.set) return;
      const set = src.set;
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...src,
        set(this: HTMLImageElement, v: string) {
          set.call(
            this,
            w.__breakDataImages && typeof v === 'string' && v.startsWith('data:image')
              ? 'data:image/png;base64,AAAA'
              : v,
          );
        },
      });
    });
    const errors = await open(page, 'map-editor');
    await newMap(page);
    await page.locator('[data-testid="tool-rail"] [data-tool="vtt"]').click();
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByTestId('vtt-pick-image').click(),
    ]);
    await fc.setFiles(file('grid.png', await gridPng(page)));
    const dlg = page.getByTestId('calib-dialog');
    await expect(page.getByTestId('calib-confirm')).toBeEnabled();
    await page.evaluate(() => {
      (window as unknown as { __breakDataImages: boolean }).__breakDataImages = true;
    });
    await page.getByTestId('calib-confirm').click();
    await expect(page.getByTestId('calib-place-failed')).toHaveText(
      '放進地圖失敗：讀不到重取樣後的圖片。請調低每格 px 或換一張圖再試。',
    );
    await expect(dlg).toBeVisible();
    await expect(page.getByTestId('calib-confirm')).toBeEnabled();
    await page.evaluate(() => {
      (window as unknown as { __breakDataImages: boolean }).__breakDataImages = false;
    });
    /* 再按一次就放得進去 */
    await page.getByTestId('calib-confirm').click();
    await expect(dlg).toBeHidden();
    expect(errors.filter((e) => !e.includes('ERR_INVALID_URL'))).toEqual([]);
  });
});
