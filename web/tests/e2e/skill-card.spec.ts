/**
 * 技能卡產生器（建置產物 next/skill-card/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、範例卡；
 * - 填卡、加技能與硬幣（卡片的大小跟著變）、點卡上的技能選取；
 * - 插入關鍵字（對話框、找不到的提醒）；打 [ 時的建議清單（F45：鍵盤、滑鼠、無障礙的屬性、不影響直接打字）；
 * - 載入假素材包（ZIP 與資料夾；本站自己產生的色塊圖），卡片換成素材包的圖、關掉時換回來、權利的說明；
 * - 我的圖示；
 * - 匯出 PNG（這張 1 倍、2 倍的尺寸；全部的卡打包成 ZIP）；
 * - 專案檔（存、全部重來、開、素材包的圖不放進去）、自動儲存；
 * - 窄畫面沒有橫向捲動；視覺基準 1280／390。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { getTool, outputDir } from '../../src/registry';
import { waitForFileChooser } from '../helpers/fileChooser';
import { parseChunks, readIhdr } from '../helpers/png';
import {
  fakeLooseZip,
  fakePackFiles,
  fakePackZip,
  PACK_COLORS,
  solidPng,
} from '../helpers/skillCardPack';

const URL = `/${outputDir(getTool('skill-card') ?? { id: 'skill-card', status: 'next' })}/`;

/** 假素材包寫成資料夾（`<dir>/Images/...`），回傳 Images 資料夾的路徑 */
function writeFakePackFolder(dir: string): string {
  const base = join(dir, 'Images');
  for (const [p, data] of Object.entries(fakePackFiles())) {
    const full = join(base, p);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, data);
  }
  return base;
}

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
  await expect(page.getByRole('heading', { level: 1, name: '技能卡產生器' })).toBeVisible();
  return errors;
}

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const canvas = (page: Page) => page.getByTestId('card-canvas');
const doc = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __skillCard: { doc: () => unknown } }).__skillCard.doc(),
  ) as Promise<{
    cards: {
      name: string;
      title: string;
      skills: { kind: string; coins: number; desc: string; name: string }[];
    }[];
  }>;

/** 畫布上某個顏色（容許 ±2）的像素數 */
function countColor(page: Page, rgb: readonly number[]) {
  return canvas(page).evaluate((c: HTMLCanvasElement, [r, g, b]) => {
    const d = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(
      0,
      0,
      c.width,
      c.height,
    ).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4)
      if (Math.abs(d[i] - r) <= 2 && Math.abs(d[i + 1] - g) <= 2 && Math.abs(d[i + 2] - b) <= 2)
        n++;
    return n;
  }, rgb);
}

async function canvasSize(page: Page) {
  const s = (await canvas(page).getAttribute('data-size')) as string;
  const [w, h] = s.split('x').map(Number);
  return { w, h };
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function loadPackZip(page: Page) {
  await tab(page, '素材');
  const chooser = await waitForFileChooser(page, () => btn(page, '載入 ZIP').click());
  await chooser.setFiles({
    name: 'limbus-id-creator-main.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(fakePackZip()),
  });
  await expect(page.getByTestId('pack-status')).toContainText(
    '已載入「limbus-id-creator-main.zip」',
  );
}

async function menu(page: Page, item: string | RegExp) {
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: item }).click();
}

test.describe('1280 寬', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  test('開頁：沒有錯誤、頁尾只有靈感來源、範例卡與它的技能', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('footer')).toHaveText('靈感來源：ggbb0711/limbus-id-creator');
    await expect(page.getByRole('list', { name: '卡片清單' }).getByRole('listitem')).toHaveCount(1);
    await expect(field(page, '名字')).toHaveValue('莉絲');
    const size = await canvasSize(page);
    expect(size.h).toBe(1000);
    expect(size.w).toBeGreaterThan(1000);
    await tab(page, '技能');
    await expect(page.getByRole('list', { name: '技能清單' }).getByRole('listitem')).toHaveCount(7);
    expect(errors).toEqual([]);
  });

  test('填卡、加技能與硬幣；點卡上的技能選取；直式；復原', async ({ page }) => {
    const errors = await open(page);
    await field(page, '名字').fill('凱');
    await field(page, '稱號').fill('流浪的劍士');
    await field(page, '稱號').press('Tab');
    await page.getByPlaceholder('輸入特徵後按 Enter').fill('傭兵');
    await page.getByPlaceholder('輸入特徵後按 Enter').press('Enter');
    await expect(page.getByRole('button', { name: '「傭兵」畫刪除線' })).toBeVisible();
    await page.getByRole('button', { name: '「傭兵」畫刪除線' }).click();
    await expect(page.getByRole('button', { name: '「傭兵」畫刪除線' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const before = await canvasSize(page);
    await tab(page, '技能');
    for (const n of [8, 9, 10]) {
      await btn(page, '新增').last().click();
      await page.getByRole('menuitem', { name: '攻擊技能' }).click();
      await expect(page.getByRole('list', { name: '技能清單' }).getByRole('listitem')).toHaveCount(
        n,
      );
    }
    await field(page, '名稱').fill('疾風斬');
    await field(page, '名稱').press('Tab');
    await spin(page, '硬幣數').fill('4');
    await spin(page, '硬幣數').press('Tab');
    await spin(page, '基礎威力').fill('7');
    await spin(page, '基礎威力').press('Tab');
    const d = await doc(page);
    expect(d.cards[0].name).toBe('凱');
    const added = d.cards[0].skills.find((s) => s.name === '疾風斬');
    expect(added).toMatchObject({ kind: 'attack', coins: 4 });
    /* 多三格：橫式往右多開一欄，寬度變大 */
    await expect.poll(async () => (await canvasSize(page)).w).toBeGreaterThan(before.w);

    /* 點卡上的第一格 → 選取「破曉斬」 */
    await tab(page, '卡片');
    const box = (await canvas(page).boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    const { w, h } = await canvasSize(page);
    await page.mouse.click(box.x + (box.width * 200) / w, box.y + (box.height * 250) / h);
    await expect(page.getByRole('tab', { name: '技能', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(field(page, '名稱')).toHaveValue('破曉斬');

    /* 直式：寬度固定 1440 */
    await tab(page, '卡片');
    await page.getByRole('radio', { name: '直式' }).click();
    await expect.poll(async () => (await canvasSize(page)).w).toBe(1440);

    /* 復原：直式退回橫式 */
    await page.getByRole('button', { name: /^復原/ }).click();
    await expect.poll(async () => (await canvasSize(page)).h).toBe(1000);
    expect(errors).toEqual([]);
  });

  test('插入關鍵字：對話框插入到游標的位置；找不到的關鍵字提醒', async ({ page }) => {
    const errors = await open(page);
    await tab(page, '技能');
    const desc = page.getByTestId('skill-desc');
    await desc.fill('給予 層');
    await desc.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(3, 3));
    await btn(page, '插入關鍵字').click();
    const dlg = page.getByRole('dialog', { name: '插入關鍵字' });
    await dlg.getByRole('searchbox', { name: '搜尋' }).fill('燃');
    await dlg.getByRole('button', { name: '燃燒' }).click();
    await expect(desc).toHaveValue('給予 [燃燒]層');
    await btn(page, '插入關鍵字').click();
    await page
      .getByRole('dialog', { name: '插入關鍵字' })
      .getByRole('button', { name: '硬幣2' })
      .click();
    await expect(desc).toHaveValue('給予 [燃燒][硬幣2]層');
    await expect(page.getByText(/^找不到的關鍵字/)).toHaveCount(0);
    await desc.fill('[沒有這個]');
    await expect(page.getByText('找不到的關鍵字：[沒有這個]（照原樣顯示）')).toBeVisible();

    /* 新的關鍵字：說明裡就能用 */
    await tab(page, '關鍵字');
    await btn(page, '新增關鍵字').click();
    await field(page, '名字').fill('沒有這個');
    await field(page, '名字').press('Tab');
    await tab(page, '技能');
    await expect(page.getByText(/^找不到的關鍵字/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('打 [ 時的建議（F45）：↑↓ 選、Enter 插入、Esc 關；combobox 的屬性；不影響直接打字', async ({
    page,
  }) => {
    const errors = await open(page);
    await tab(page, '技能');
    const desc = page.getByTestId('skill-desc');
    const list = page.getByRole('listbox', { name: '關鍵字的建議' });
    const options = list.getByRole('option');
    await desc.fill('給予 層');
    await desc.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(3, 3));
    await expect(desc).toHaveAttribute('aria-autocomplete', 'list');
    await expect(desc).not.toHaveAttribute('aria-controls', /.+/);

    /* 打 [：自己的關鍵字 → 硬幣 → （沒有素材包）；第一項選中 */
    await page.keyboard.type('[');
    await expect(list).toBeVisible();
    await expect(desc).toHaveAttribute('aria-controls', (await list.getAttribute('id'))!);
    await expect(options).toHaveCount(18);
    await expect(options.first()).toHaveAttribute('aria-selected', 'true');
    await expect(options.first()).toContainText('使用時');
    await expect(options.first()).toContainText('關鍵字');
    await expect(options.nth(9)).toContainText('硬幣1');
    await expect(desc).toHaveAttribute(
      'aria-activedescendant',
      (await options.first().getAttribute('id'))!,
    );
    await expect(page.getByRole('status').filter({ hasText: '18 個建議' })).toHaveCount(1);
    await expect(desc).toBeFocused();

    /* 繼續打字縮小範圍；Enter 插入，游標在 ] 後面 */
    await page.keyboard.type('燃');
    await expect(options).toHaveCount(1);
    await expect(options.first()).toContainText('燃燒');
    await page.keyboard.press('Enter');
    await expect(desc).toHaveValue('給予 [燃燒]層');
    await expect(list).toBeHidden();
    expect(await desc.evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(7);
    await expect(desc).not.toHaveAttribute('aria-activedescendant', /.+/);

    /* ↓↓ 選第三個、↑ 從第一個繞到最後一個 */
    await page.keyboard.type('[硬');
    await expect(options).toHaveCount(9);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(desc).toHaveAttribute(
      'aria-activedescendant',
      (await options.nth(2).getAttribute('id'))!,
    );
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(options.nth(8)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(desc).toHaveValue('給予 [燃燒][硬幣3]層');

    /* Esc 關閉；之後照常打字（打 ] 不會再打開）；Enter 是換行 */
    await page.keyboard.type('[');
    await expect(list).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
    await page.keyboard.type('自訂]');
    await expect(list).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(desc).toHaveValue('給予 [燃燒][硬幣3][自訂]\n層');

    /* 直接打完整的標記：清單跟著縮小，打 ] 就關閉，文字照打的 */
    await page.keyboard.type('[流血]');
    await expect(list).toBeHidden();
    await expect(desc).toHaveValue('給予 [燃燒][硬幣3][自訂]\n[流血]層');

    /* 沒有符合的：說明一句，Enter 照常換行並關閉 */
    await page.keyboard.type('[zzz');
    await expect(list).toContainText('沒有符合的關鍵字。');
    await expect(options).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(list).toBeHidden();
    await expect(desc).toHaveValue('給予 [燃燒][硬幣3][自訂]\n[流血][zzz\n層');

    /* 游標離開 [ 的後面就關閉；滑鼠點選項插入 */
    await page.keyboard.type('[護');
    await expect(options).toHaveCount(1);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(list).toBeHidden();
    /* 游標回到查詢的字裡面不會自己打開；刪掉、改字也不會 */
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(list).toBeHidden();
    await page.keyboard.press('Backspace');
    await page.keyboard.type('力');
    await expect(list).toBeHidden();
    await desc.evaluate((el: HTMLTextAreaElement) =>
      el.setSelectionRange(el.value.length, el.value.length),
    );
    await page.keyboard.type(' [力量');
    await expect(options).toHaveCount(2);
    await options.nth(1).click();
    await expect(desc).toHaveValue('給予 [燃燒][硬幣3][自訂]\n[流血][zzz\n[力層 [力量下降]');
    await expect(desc).toBeFocused();
    await expect(page.getByText('找不到的關鍵字：[自訂]（照原樣顯示）')).toBeVisible();

    /* 輸入法組字確定時的 Enter（Safari：keyCode 229，isComposing 是 false）不給清單吃掉 */
    await page.keyboard.type('[');
    await expect(list).toBeVisible();
    const typed = await desc.inputValue();
    const consumed = await desc.evaluate((el) => {
      const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      Object.defineProperty(ev, 'keyCode', { get: () => 229 });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(consumed).toBe(false);
    await expect(desc).toHaveValue(typed);
    await expect(list).toBeVisible();
    /* 同樣的 Enter 不是組字（keyCode 13）時插入選中的那一項 */
    const picked = await desc.evaluate((el) => {
      const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      Object.defineProperty(ev, 'keyCode', { get: () => 13 });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(picked).toBe(true);
    await expect(desc).toHaveValue(`${typed}使用時]`);

    /* 離開欄位就關閉；插入關鍵字的對話框照舊 */
    await page.keyboard.type('[');
    await expect(list).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(list).toBeHidden();
    await expect(btn(page, '插入關鍵字')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('載入素材包（ZIP）：卡片換成素材包的圖；關掉時換回來；狀態效果與角色圖示', async ({
    page,
  }) => {
    const errors = await open(page);
    await tab(page, '素材');
    await expect(page.getByTestId('rights')).toContainText('權利屬於原權利人');
    await expect(page.getByTestId('rights')).toContainText('不會上傳，也不會放進專案檔');
    expect(await countColor(page, PACK_COLORS.attack)).toBe(0);
    expect(await countColor(page, PACK_COLORS.affinity)).toBe(0);
    await loadPackZip(page);
    await expect(page.getByTestId('pack-status')).toContainText(
      '狀態效果、技能框、角色圖示、屬性、奧義等級、數值、防禦類型、稀有度、攻擊類型、硬幣、精神等',
    );
    await expect.poll(() => countColor(page, PACK_COLORS.attack)).toBeGreaterThan(50);
    await expect.poll(() => countColor(page, PACK_COLORS.affinity)).toBeGreaterThan(50);
    await expect.poll(() => countColor(page, PACK_COLORS.frame)).toBeGreaterThan(50);
    await expect.poll(() => countColor(page, PACK_COLORS.root)).toBeGreaterThan(50);

    /* 說明裡的素材包狀態效果（依檔名） */
    expect(await countColor(page, PACK_COLORS.status)).toBe(0);
    await tab(page, '技能');
    await page.getByTestId('skill-desc').fill('[Shield_Up] 與 [ember mark]');
    await expect(page.getByText(/^找不到的關鍵字/)).toHaveCount(0);
    await expect.poll(() => countColor(page, PACK_COLORS.status)).toBeGreaterThan(50);

    /* 角色圖示：素材包的 sinner-icon */
    await tab(page, '卡片');
    await btn(page, '角色圖示：選擇…').click();
    const dlg = page.getByRole('dialog', { name: '選擇圖示：角色圖示' });
    await dlg.getByRole('radio', { name: '素材包' }).click();
    await dlg.getByRole('button', { name: 'Test_Icon' }).click();
    const d = (await page.evaluate(() =>
      (
        window as unknown as { __skillCard: { doc: () => { cards: { icon: string }[] } } }
      ).__skillCard.doc(),
    )) as { cards: { icon: string }[] };
    expect(d.cards[0].icon).toBe('pack:sinner-icon/test_icon');

    /* 關掉「卡片用素材包的圖」 */
    await tab(page, '素材');
    await page.getByRole('switch', { name: '卡片用素材包的圖' }).click();
    await expect.poll(() => countColor(page, PACK_COLORS.attack)).toBe(0);
    await page.getByRole('switch', { name: '卡片用素材包的圖' }).click();
    await expect.poll(() => countColor(page, PACK_COLORS.attack)).toBeGreaterThan(50);

    /* 重新整理之後還在（存在這個瀏覽器） */
    await page.reload();
    await expect(canvas(page)).toBeVisible();
    await expect.poll(() => countColor(page, PACK_COLORS.attack)).toBeGreaterThan(50);

    /* 清除 */
    await tab(page, '素材');
    await btn(page, '清除素材包').click();
    await page.getByRole('alertdialog').getByRole('button', { name: '確定' }).click();
    await expect(page.getByText('還沒有載入素材包。')).toBeVisible();
    await expect.poll(() => countColor(page, PACK_COLORS.attack)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('載入素材包（資料夾）與「我的圖示」', async ({ page }, testInfo) => {
    const errors = await open(page);
    await tab(page, '素材');
    const dir = writeFakePackFolder(testInfo.outputPath('pack'));
    const chooser = await waitForFileChooser(page, () => btn(page, '載入資料夾').click());
    await chooser.setFiles(dir);
    await expect(page.getByTestId('pack-status')).toContainText('已載入「Images」');
    await expect.poll(() => countColor(page, PACK_COLORS.attack)).toBeGreaterThan(50);

    /* 認不得的 ZIP：提醒改用我的圖示 */
    const c2 = await waitForFileChooser(page, () => btn(page, '載入 ZIP').click());
    await c2.setFiles({
      name: 'loose.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from(fakeLooseZip()),
    });
    await expect(page.getByText(/^找不到認得的資料夾/)).toBeVisible();

    /* 我的圖示：任何結構的 ZIP */
    const c3 = await waitForFileChooser(page, () => btn(page, '從 ZIP 載入').click());
    await c3.setFiles({
      name: 'loose.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from(fakeLooseZip()),
    });
    await expect(page.getByText('已加入 2 張圖').first()).toBeVisible();
    const mine = page.getByRole('list', { name: '我的圖示' }).getByRole('listitem');
    await expect(mine).toHaveCount(2);
    await expect(mine.first()).toHaveAttribute('title', 'fire');

    /* 當成技能圖 */
    await tab(page, '技能');
    await btn(page, '技能圖：選擇…').click();
    const dlg = page.getByRole('dialog', { name: '選擇圖示：技能圖' });
    await dlg.getByRole('radio', { name: '我的圖示' }).click();
    await dlg.getByRole('button', { name: 'water' }).click();
    await expect.poll(() => countColor(page, [0, 60, 255])).toBeGreaterThan(50);
    expect(errors).toEqual([]);
  });

  test('匯出 PNG：這張（1 倍、2 倍的尺寸）、全部的卡打包成 ZIP', async ({ page }) => {
    const errors = await open(page);
    const { w, h } = await canvasSize(page);
    await page.getByRole('button', { name: '匯出 PNG（這張卡）' }).click();
    const result = page.getByTestId('export-result');
    await expect(result).toBeVisible({ timeout: 60_000 });
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      result.getByRole('link', { name: '下載' }).click(),
    ]);
    expect(dl.suggestedFilename()).toBe('莉絲.png');
    const ihdr = readIhdr(parseChunks(new Uint8Array(readFileSync((await dl.path()) as string))));
    expect([ihdr.width, ihdr.height]).toEqual([w, h]);

    await page.getByRole('combobox', { name: '尺寸' }).click();
    await page.getByRole('option', { name: /^200%/ }).click();
    await page.getByRole('button', { name: '匯出 PNG（這張卡）' }).click();
    await expect(result).toBeVisible({ timeout: 60_000 });
    const [dl2] = await Promise.all([
      page.waitForEvent('download'),
      result.getByRole('link', { name: '下載' }).click(),
    ]);
    const big = readIhdr(parseChunks(new Uint8Array(readFileSync((await dl2.path()) as string))));
    expect([big.width, big.height]).toEqual([w * 2, h * 2]);

    /* 多一張奧義卡，全部匯出 → ZIP 裡兩個 PNG */
    await btn(page, '新增').first().click();
    await page.getByRole('menuitem', { name: '新增奧義卡' }).click();
    await page.getByRole('radio', { name: /PNG（全部的卡）/ }).click();
    await page.getByRole('button', { name: '匯出 PNG（全部的卡）' }).click();
    const batch = page.getByTestId('export-batch');
    await expect(batch).toContainText('共 2 個檔案', { timeout: 60_000 });
    const [zip] = await Promise.all([
      page.waitForEvent('download'),
      batch.getByRole('button', { name: '打包成 ZIP' }).click(),
    ]);
    const names = Object.keys(
      unzipSync(new Uint8Array(readFileSync((await zip.path()) as string))),
    ).sort();
    expect(names).toEqual(['新的奧義.png', '莉絲.png']);
    expect(errors).toEqual([]);
  });

  test('專案檔：存（沒有圖時 JSON；立繪放進去、素材包的圖不放）、全部重來、開；自動儲存', async ({
    page,
  }) => {
    const errors = await open(page);
    await loadPackZip(page);
    /* 沒有要附上的圖：JSON */
    await btn(page, '專案').click();
    const [plain] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
    ]);
    expect(plain.suggestedFilename()).toMatch(/^技能卡_\d{8}\.json$/);
    const plainJson = JSON.parse(readFileSync((await plain.path()) as string, 'utf8'));
    expect(plainJson).toMatchObject({
      format: 'trpg-toolkit-project',
      tool: 'skill-card',
      version: 1,
    });
    /* 立繪（自己上傳的）與角色圖示（素材包的） */
    await tab(page, '卡片');
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles({
        name: 'portrait.png',
        mimeType: 'image/png',
        buffer: Buffer.from(solidPng(60, 100, [200, 30, 30, 255])),
      });
    await expect(btn(page, '調整位置')).toBeEnabled();
    await btn(page, '角色圖示：選擇…').click();
    const dlg = page.getByRole('dialog', { name: '選擇圖示：角色圖示' });
    await dlg.getByRole('radio', { name: '素材包' }).click();
    await dlg.getByRole('button', { name: 'Test_Icon' }).click();

    await btn(page, '專案').click();
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
    ]);
    expect(dl.suggestedFilename()).toMatch(/^技能卡_\d{8}\.zip$/);
    const path = (await dl.path()) as string;
    const entries = unzipSync(new Uint8Array(readFileSync(path)));
    const files = Object.keys(entries).filter((n) => n.startsWith('files/'));
    expect(files).toHaveLength(1);
    const project = JSON.parse(new TextDecoder().decode(entries['project.json']));
    expect(project).toMatchObject({
      format: 'trpg-toolkit-project',
      tool: 'skill-card',
      version: 1,
    });
    expect(project.data.cards[0].icon).toBe('pack:sinner-icon/test_icon');
    expect(files[0]).toBe(`files/${project.data.cards[0].portrait.id}.png`);

    await menu(page, /全部重來/);
    await page.getByRole('alertdialog').getByRole('button', { name: '全部重來' }).click();
    await field(page, '名字').fill('別人');
    await field(page, '名字').press('Tab');

    await btn(page, '專案').click();
    await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
    const c2 = await waitForFileChooser(page, () =>
      page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
    );
    await c2.setFiles(path);
    await expect(field(page, '名字')).toHaveValue('莉絲');
    await expect(btn(page, '調整位置')).toBeEnabled();
    /* 立繪的位置：Esc 關閉後焦點回到「調整位置」（2026-12 共用的 ImageFrameDialog） */
    await btn(page, '調整位置').click();
    await expect(page.getByRole('dialog', { name: '立繪的位置' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: '立繪的位置' })).toBeHidden();
    await expect(btn(page, '調整位置')).toBeFocused();

    /* 自動儲存 */
    await field(page, '名字').fill('莉絲二號');
    await field(page, '名字').press('Tab');
    await page.reload();
    await expect(field(page, '名字')).toHaveValue('莉絲二號');
    expect(errors).toEqual([]);
  });

  test('抗性的倍率：兩位小數、夾在 0～9.99，等級跟著變（角色卡與奧義卡）', async ({ page }) => {
    const errors = await open(page);
    const slash = spin(page, '斬擊');
    const cases: [string, string, number, string][] = [
      ['0.75', '0.75', 0.75, '耐受'],
      ['1.49', '1.49', 1.49, '弱點'],
      ['9.99', '9.99', 9.99, '致命'],
      ['12', '9.99', 9.99, '致命'],
    ];
    for (const [typed, shown, stored, grade] of cases) {
      await slash.fill(typed);
      await slash.press('Tab');
      await expect(slash).toHaveValue(shown);
      const d = (await page.evaluate(() =>
        (window as unknown as { __skillCard: { doc: () => unknown } }).__skillCard.doc(),
      )) as { cards: { resist: number[] }[] };
      expect(d.cards[0].resist[0]).toBe(stored);
      await expect(page.getByText(grade, { exact: true }).first()).toBeVisible();
    }
    /* 1.49：弱點（不是致命） */
    await slash.fill('1.49');
    await slash.press('Tab');
    await expect(page.getByText('弱點', { exact: true })).toHaveCount(1);
    /* 奧義卡的屬性倍率 */
    await btn(page, '新增').first().click();
    await page.getByRole('menuitem', { name: '新增奧義卡' }).click();
    const fire = spin(page, '火的倍率');
    await fire.fill('0.75');
    await fire.press('Tab');
    await expect(fire).toHaveValue('0.75');
    await fire.fill('12');
    await fire.press('Tab');
    await expect(fire).toHaveValue('9.99');
    expect(errors).toEqual([]);
  });

  test('滿 30 張卡：新增與複製停用，旁邊寫原因（aria-describedby）', async ({ page }, testInfo) => {
    const errors = await open(page);
    const project = {
      format: 'trpg-toolkit-project',
      tool: 'skill-card',
      version: 1,
      savedAt: new Date().toISOString(),
      data: {
        cards: Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, name: `第${i + 1}張` })),
      },
    };
    const file = testInfo.outputPath('thirty.json');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(project));
    await btn(page, '專案').click();
    await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
    const chooser = await waitForFileChooser(page, () =>
      page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
    );
    await chooser.setFiles(file);
    await expect(page.getByRole('list', { name: '卡片清單' }).getByRole('listitem')).toHaveCount(
      30,
    );
    const hint = page.getByTestId('cards-full');
    await expect(hint).toHaveText('最多 30 張卡。');
    const dup = btn(page, '複製這張卡');
    await expect(dup).toBeDisabled();
    await expect(dup).toHaveAttribute(
      'aria-describedby',
      (await hint.getAttribute('id')) as string,
    );
    /* 「新增」選單鈕也連到這一行（2026-12 共用的 MenuButton 轉交 aria 屬性） */
    await expect(btn(page, '新增').first()).toHaveAccessibleDescription('最多 30 張卡。');
    await btn(page, '新增').first().click();
    await expect(page.getByRole('menuitem', { name: /新增角色卡/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('鍵盤：插入關鍵字與選圖示的對話框關閉後焦點回到按鈕；預覽有名稱', async ({ page }) => {
    const errors = await open(page);
    await expect(canvas(page)).toHaveAttribute('role', 'img');
    await expect(canvas(page)).toHaveAttribute('aria-label', '技能卡預覽：莉絲');
    await tab(page, '技能');
    const insert = btn(page, '插入關鍵字');
    await insert.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: '插入關鍵字' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: '插入關鍵字' })).toBeHidden();
    await expect(insert).toBeFocused();
    const choose = btn(page, '技能圖：選擇…');
    await choose.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: '選擇圖示：技能圖' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(choose).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('視覺基準 1280', async ({ page }) => {
    const errors = await open(page);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('skill-card-1280.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });
});

test.describe('窄畫面', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 390, height: 844 } });

  test('390 寬：每個分頁都沒有橫向捲動；視覺基準', async ({ page }) => {
    const errors = await open(page);
    for (const name of ['技能', '關鍵字', '屬性', '素材', '卡片']) {
      await tab(page, name);
      await noHorizontalScroll(page);
    }
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveScreenshot('skill-card-390.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });

  for (const width of [360, 320])
    test(`${width} 寬：沒有橫向捲動（含選圖示、插入關鍵字的對話框、打 [ 的建議）`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      const errors = await open(page);
      for (const name of ['技能', '關鍵字', '屬性', '素材', '卡片']) {
        await tab(page, name);
        await noHorizontalScroll(page);
      }
      await tab(page, '技能');
      await btn(page, '插入關鍵字').click();
      await noHorizontalScroll(page);
      await page.keyboard.press('Escape');
      await btn(page, '技能圖：選擇…').click();
      await noHorizontalScroll(page);
      await page.keyboard.press('Escape');
      /* 打 [ 的建議清單（F45） */
      await page.getByTestId('skill-desc').click();
      await page.keyboard.type('[');
      await expect(page.getByRole('listbox', { name: '關鍵字的建議' })).toBeVisible();
      await noHorizontalScroll(page);
      expect(errors).toEqual([]);
    });
});
