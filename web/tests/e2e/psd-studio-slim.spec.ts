/**
 * CCFOLIA & 圖片調色工作室：房間 ZIP 的壓小（F120～F130，2026-12-12）。
 * - 「壓小」分頁只在房間模式；預設選項；試算的前後對照表（判定、內容、總計）與摘要；
 * - 下載的 ZIP：checkRoomZip 通過、room-zip 讀得回來、真的 WebP、縮到長邊上限、.token 與 Shift_JIS 的檔原封不動；
 * - 刪掉存檔（initialSavedata 改成 null）、選項改了對照表標示過期、下載時重算；
 * - 雙層 ZIP：Shift_JIS 的檔名、好幾個房間時選一個（取消＝沒有變動）、只有一個時直接讀；
 * - Shift_JIS 檔名的房間 ZIP 與圖片 ZIP（D14）：素材名稱讀得出來，「下載成品」與壓小寫成 UTF-8、引用改好；
 * - 390 寬沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { type Download, expect, type Page, test } from '@playwright/test';
import { checkRoomZip, findNestedRoomZips, readRoomZip } from '../../src/ccfolia';
import { readZipNames, unzipFiles, zipFiles } from '../../src/core/files';
import { getTool, outputDir } from '../../src/registry';
import { importRoomZip } from '../../src/tools/room-zip/roomImport';
import { sha } from '../helpers/psdStudio';
import { bundleZip, SJIS, sjisImagesZip, sjisRoomZip, slimRoomZip } from '../helpers/psdStudioSlim';

const URL = `/${outputDir(getTool('psd-studio') ?? { id: 'psd-studio', status: 'next' })}/`;

const file = (name: string, data: Uint8Array, mimeType = 'application/zip') => ({
  name,
  mimeType,
  buffer: Buffer.from(data),
});

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByTestId('empty-drop')).toBeVisible();
  return errors;
}

async function load(page: Page, files: ReturnType<typeof file>[]) {
  await page.getByTestId('file-input').setInputFiles(files);
  await expect(page.getByTestId('busy')).toHaveCount(0);
}

async function download(page: Page, action: () => Promise<unknown>): Promise<Download> {
  const [dl] = await Promise.all([page.waitForEvent('download'), action()]);
  return dl;
}

const bytesOf = async (dl: Download) => new Uint8Array(readFileSync((await dl.path()) as string));

/** 瀏覽器做的雜訊圖：JPEG（品質 0.92）或 WebP（無損） */
async function browserImage(page: Page, w: number, h: number, type: 'image/jpeg' | 'image/webp') {
  const b64 = await page.evaluate(
    async ([w, h, type]) => {
      const c = new OffscreenCanvas(Number(w), Number(h));
      const ctx = c.getContext('2d')!;
      const img = ctx.createImageData(Number(w), Number(h));
      let x = 12345;
      for (let i = 0; i < img.data.length; i += 4) {
        x ^= x << 13;
        x ^= x >>> 17;
        x ^= x << 5;
        img.data[i] = x & 0xff;
        img.data[i + 1] = (x >>> 8) & 0xff;
        img.data[i + 2] = (x >>> 16) & 0xff;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const blob = await c.convertToBlob({
        type: String(type),
        quality: type === 'image/webp' ? 1 : 0.92,
      });
      const u8 = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (const v of u8) s += String.fromCharCode(v);
      return btoa(s);
    },
    [w, h, type] as const,
  );
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

const slimTab = (page: Page) => page.getByRole('tab', { name: '壓小' });
const slimRows = (page: Page) => page.getByTestId('slim-row');
/** 檔名欄的 data-name 是完整的檔名（畫面上 64 位的雜湊縮短顯示） */
const rowNamed = (page: Page, name: string) =>
  slimRows(page).filter({ has: page.locator(`[data-name="${name}"]`) });

test.use({
  contextOptions: { reducedMotion: 'reduce' },
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});

test('壓小：試算的前後對照表、下載的 ZIP 讀得回來、真的 WebP、長邊上限、刪掉存檔', async ({
  page,
}) => {
  const errors = await open(page);
  const photo = await browserImage(page, 2600, 1400, 'image/jpeg');
  const webp = await browserImage(page, 500, 400, 'image/webp');
  const fx = await slimRoomZip({ photo, webp });
  /* 圖片模式、PSD 模式沒有「壓小」分頁 */
  await load(page, [file('room.zip', fx.zip)]);
  await expect(page.getByTestId('mode-badge')).toHaveAttribute('data-mode', 'room');
  await slimTab(page).click();
  const panel = page.getByTestId('slim-panel');
  await expect(panel.getByRole('switch', { name: '刪掉沒被引用的圖' })).toBeChecked();
  await expect(panel.getByRole('switch', { name: '刪掉存檔與快照' })).not.toBeChecked();
  await expect(panel.getByRole('combobox', { name: '靜態圖轉成 WebP' })).toHaveText(/300 KB 以上/);
  await expect(panel.getByRole('combobox', { name: '長邊上限' })).toHaveText(/2400 px/);
  await expect(panel.getByText('按「試算壓小結果」')).toBeVisible();

  /* 試算：每個檔一列 */
  await page.getByTestId('slim-run').click();
  await expect(page.getByTestId('busy')).toHaveCount(0);
  await expect(slimRows(page)).toHaveCount(17);
  const verdictOf = async (key: string) =>
    rowNamed(page, fx.names[key]).getAttribute('data-verdict');
  const want: Record<string, string> = {
    big: 'webp',
    alpha: 'webp',
    wide: 'webp',
    photo: 'webp',
    webp: 'webp',
    small: 'small',
    apng: 'animated',
    gifAnim: 'animated',
    gifStill: 'small',
    unused: 'unused',
    memo: 'unused',
    snapOnly: 'small',
    custom: 'protected',
    text: 'protected',
  };
  for (const [k, v] of Object.entries(want)) expect(await verdictOf(k), k).toBe(v);
  await expect(rowNamed(page, fx.names.photo)).toContainText('轉成 WebP、縮小');
  await expect(rowNamed(page, fx.names.photo)).toContainText('JPEG 2600×1400 → 2400×1292、不透明');
  await expect(rowNamed(page, fx.names.alpha)).toContainText('有透明');
  await expect(rowNamed(page, fx.names.apng)).toContainText('APNG 6 格，原樣保留');
  await expect(rowNamed(page, fx.names.gifAnim)).toContainText('GIF 動畫 2 格');
  await expect(rowNamed(page, fx.names.small)).toContainText('未滿 300 KB');
  await expect(rowNamed(page, SJIS.memo.name)).toContainText('刪掉');
  await expect(rowNamed(page, SJIS.readme.name)).toContainText('原封不動');
  await expect(rowNamed(page, '__data.json')).toContainText('5 張圖改了檔名');
  await expect(page.getByTestId('slim-total')).toContainText('總計（17 個檔）');
  await expect(page.getByTestId('slim-summary')).toContainText('刪掉 2 張');
  await expect(page.getByTestId('slim-summary')).toContainText('轉成 WebP 5 張（縮小 2 張）');

  /* 下載：沒改過選項，直接用試算的結果 */
  const dl = await download(page, () => page.getByTestId('slim-download').click());
  expect(dl.suggestedFilename()).toBe('room_slim.zip');
  const out = await bytesOf(dl);
  expect(out.length).toBeLessThan(fx.zip.length);
  await expect(page.getByTestId('slim-download')).toContainText('下載壓小的 ZIP（');
  const check = await checkRoomZip(out);
  expect(check.problems).toEqual([]);
  /* room-zip 的「讀入房間 ZIP」讀得回來：沒有找不到的圖，WebP 都認得 */
  const imported = await importRoomZip(out, { fileName: 'room_slim.zip' });
  expect(imported.report.lost.missing).toEqual([]);
  expect(imported.report.lost.images).toEqual([]);
  const back = readRoomZip(out);
  expect(back.isRoom).toBe(true);
  const byName = new Map(back.entries.map((e) => [e.name, e.data]));
  expect(new TextDecoder().decode(byName.get('.token'))).toBe(fx.token);
  expect(new TextDecoder().decode(byName.get(SJIS.readme.name))).toBe('readme');
  const json = JSON.parse(new TextDecoder().decode(byName.get('__data.json')));
  const photoName = json.entities.items.i5.imageUrl as string;
  expect(photoName).toMatch(/^[0-9a-f]{64}\.webp$/);
  const photoOut = byName.get(photoName)!;
  expect(photoName).toBe(`${sha(photoOut)}.webp`);
  expect(new TextDecoder().decode(photoOut.subarray(8, 12))).toBe('WEBP');
  const dims = await page.evaluate(async (b64) => {
    const u8 = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([u8], { type: 'image/webp' }));
    return [bmp.width, bmp.height];
  }, Buffer.from(photoOut).toString('base64'));
  expect(dims).toEqual([2400, 1292]);
  expect(json.resources[photoName]).toEqual({ type: 'image/webp' });
  for (const k of ['small', 'apng', 'gifAnim', 'gifStill', 'snapOnly', 'custom', 'text']) {
    expect(Buffer.from(byName.get(fx.names[k])!).equals(Buffer.from(fx.data[k])), k).toBe(true);
  }
  expect(byName.has(fx.names.unused)).toBe(false);
  expect(json.entities.room.initialSavedata).toBe('save1');

  /* 刪掉存檔：對照表標示過期；下載時重算 */
  await page.getByRole('switch', { name: '刪掉存檔與快照' }).click();
  await expect(page.getByText(/對照表是上一次的結果/)).toBeVisible();
  const dl2 = await download(page, () => page.getByTestId('slim-download').click());
  await expect(page.getByText(/對照表是上一次的結果/)).toHaveCount(0);
  const out2 = await bytesOf(dl2);
  expect((await checkRoomZip(out2)).problems).toEqual([]);
  const json2 = readRoomZip(out2).json as {
    entities: Record<string, Record<string, unknown>>;
  };
  expect(json2.entities.savedatas).toEqual({});
  expect(json2.entities.snapshots).toEqual({});
  expect(json2.entities.room.initialSavedata).toBeNull();
  await expect(rowNamed(page, fx.names.snapOnly)).toHaveAttribute('data-verdict', 'unused');
  await expect(rowNamed(page, fx.names.snapOnly)).toContainText('只有存檔或快照用到');

  /* 沒用壓小時，「下載成品」照舊（改名成 PNG、.token 原封不動） */
  const dl3 = await download(page, () => page.getByTestId('export').click());
  expect(dl3.suggestedFilename()).toBe('room_recolor.zip');
  expect(errors).toEqual([]);
});

test('壓小：調色的圖先套用調色，隱藏的不動；不轉時保留', async ({ page }) => {
  const errors = await open(page);
  const fx = await slimRoomZip();
  await load(page, [file('room.zip', fx.zip)]);
  await page
    .getByRole('complementary', { name: '設定' })
    .getByRole('spinbutton', { name: '色相', exact: true })
    .fill('40');
  await page.keyboard.press('Enter');
  await page
    .getByTestId('layer-row')
    .filter({ hasText: '背景' })
    .getByRole('button', { name: /^隱藏/ })
    .click();
  await slimTab(page).click();
  await page.getByRole('combobox', { name: '靜態圖轉成 WebP' }).click();
  await page.getByRole('option', { name: '不轉' }).click();
  await expect(page.getByRole('combobox', { name: '長邊上限' })).toBeDisabled();
  const dl = await download(page, () => page.getByTestId('slim-download').click());
  const out = await bytesOf(dl);
  expect((await checkRoomZip(out)).problems).toEqual([]);
  await expect(rowNamed(page, fx.names.big)).toHaveAttribute('data-verdict', 'hidden');
  await expect(rowNamed(page, fx.names.small)).toHaveAttribute('data-verdict', 'recolor');
  await expect(rowNamed(page, fx.names.small)).toContainText('套用調色後存成 PNG（選了不轉）');
  await expect(rowNamed(page, fx.names.apng)).toHaveAttribute('data-verdict', 'recolor');
  await expect(rowNamed(page, fx.names.gifAnim)).toHaveAttribute('data-verdict', 'animated');
  const back = readRoomZip(out);
  const byName = new Map(back.entries.map((e) => [e.name, e.data]));
  expect(byName.has(fx.names.big)).toBe(true);
  expect(byName.has(fx.names.small)).toBe(false);
  expect(errors).toEqual([]);
});

test('雙層 ZIP：Shift_JIS 的檔名、選一個房間（取消＝沒有變動）、只有一個時直接讀', async ({
  page,
}) => {
  const errors = await open(page);
  const a = await slimRoomZip();
  const b = await slimRoomZip({}, { big: [64, 64], wide: [100, 10] });
  const outer = await bundleZip(a.zip, b.zip);
  expect(findNestedRoomZips(readRoomZip(outer).entries, outer)).toHaveLength(2);
  await load(page, [file('booth.zip', outer)]);
  const dialog = page.getByRole('dialog', { name: '選擇要讀的房間' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('「booth.zip」裡面有 2 個房間 ZIP');
  await expect(dialog.getByRole('listitem')).toHaveCount(2);
  await expect(dialog.getByRole('listitem').first()).toContainText(SJIS.roomA.name);
  await expect(dialog.getByRole('listitem').first()).toContainText('存檔與快照 2 筆');
  await expect(dialog.getByRole('listitem').last()).toContainText('room-b/second.zip');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText('沒有讀入（取消了選擇），原本的內容沒有變動', { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('empty-drop')).toBeVisible();
  /* 選第二個 */
  await load(page, [file('booth.zip', outer)]);
  await dialog.getByRole('button', { name: '讀「second.zip」' }).click();
  await expect(page.getByTestId('mode-badge')).toHaveAttribute('data-mode', 'room');
  await expect(
    page.getByText('從「booth.zip」裡的「room-b/second.zip」讀入。', { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('stats')).toHaveText('12 個素材・房間備份');
  const dl = await download(page, () => page.getByTestId('export').click());
  expect(dl.suggestedFilename()).toBe('second_recolor.zip');
  /* 只有一個房間 ZIP：直接讀，檔名是 Shift_JIS 解讀後的 */
  const single = zipFiles([{ name: '房間/only.zip', data: a.zip }], {
    mtime: new Date(2026, 0, 1),
  });
  await load(page, [file('one.zip', single)]);
  await expect(
    page.getByText('從「one.zip」裡的「房間/only.zip」讀入。', { exact: true }),
  ).toBeVisible();
  await slimTab(page).click();
  const dl2 = await download(page, () => page.getByTestId('slim-download').click());
  expect(dl2.suggestedFilename()).toBe('only_slim.zip');
  expect(errors).toEqual([]);
});

test('Shift_JIS 檔名的 ZIP（D14）：素材名稱讀得出來、下載成品與壓小都寫成 UTF-8、引用改好', async ({
  page,
}) => {
  const errors = await open(page);
  const fx = await sjisRoomZip();
  await load(page, [file('日文.zip', fx.zip)]);
  await expect(page.getByTestId('mode-badge')).toHaveAttribute('data-mode', 'room');
  await expect(
    page.getByTestId('layer-row').filter({ hasText: `背景（${SJIS.bg.name}）` }),
  ).toHaveCount(1);
  await expect(page.getByTestId('layer-row').filter({ hasText: SJIS.tachie.name })).toHaveCount(1);
  /* 下載成品：引用 Shift_JIS 檔名的圖照常改名，房間資料的引用與 resources 改好；説明.txt 是 UTF-8 的檔名 */
  const dl = await download(page, () => page.getByTestId('export').click());
  const out = await bytesOf(dl);
  expect((await checkRoomZip(out)).problems).toEqual([]);
  const names = readZipNames(out);
  expect(names.find((n) => n.name === SJIS.readme.name)?.utf8).toBe(true);
  const json = JSON.parse(
    new TextDecoder().decode(unzipFiles(out).find((e) => e.name === '__data.json')!.data),
  );
  expect(json.entities.room.backgroundUrl).toMatch(/^[0-9a-f]{64}\.png$/);
  expect(json.entities.items.i1.imageUrl).toMatch(/^[0-9a-f]{64}\.png$/);
  /* 壓小：檔名照解讀後的寫 */
  await slimTab(page).click();
  const dl2 = await download(page, () => page.getByTestId('slim-download').click());
  const slim = await bytesOf(dl2);
  /* 沒換內容的檔保留原名（D7）：檔名不是 SHA-256 這一點和原檔一樣，其他都對得上 */
  expect((await checkRoomZip(slim)).problems).toEqual([
    { code: 'hash-mismatch', names: [SJIS.bg.name, SJIS.tachie.name] },
  ]);
  expect(readZipNames(slim).find((n) => n.name === SJIS.bg.name)?.utf8).toBe(true);
  await expect(rowNamed(page, SJIS.bg.name)).toHaveAttribute('data-verdict', 'small');
  /* 只有圖片的 ZIP：清單上的名稱、下載成品的資料夾與檔名 */
  await load(page, [file('images.zip', await sjisImagesZip())]);
  await expect(page.getByTestId('mode-badge')).toHaveAttribute('data-mode', 'image');
  await expect(page.getByTestId('asset-tile').first()).toContainText(SJIS.tachie.name);
  const dl3 = await download(page, () => page.getByTestId('export').click());
  expect(readZipNames(await bytesOf(dl3)).map((n) => [n.name, n.utf8])).toEqual([
    [`${SJIS.folder.name}/`, true],
    [`${SJIS.folder.name}/${SJIS.tachie.name}`, true],
    [SJIS.readme.name, true],
  ]);
  expect(errors).toEqual([]);
});

test('壓小：390 寬沒有橫向捲動', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page);
  const fx = await slimRoomZip();
  await load(page, [file('room.zip', fx.zip)]);
  await slimTab(page).click();
  await page.getByTestId('slim-run').click();
  await expect(slimRows(page).first()).toBeVisible();
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw).toBeLessThanOrEqual(cw);
  expect(errors).toEqual([]);
});
