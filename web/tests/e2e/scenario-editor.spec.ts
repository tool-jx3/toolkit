/**
 * 劇本排版台（建置產物 tools/scenario-editor/）的端對端測試：
 * - 開頁：沒有 pageerror／console error；第一次使用直接用範例原稿建立作品（F008）；
 * - 書寫：打字、Enter 分段、Backspace 接合、斜線指令、書式快捷鍵（實體按鍵位置）、復原、多段貼上（F033～F037、F240、F019）；
 * - 紙面：自動分頁、目錄頁碼、頁尾、選取與捲動（F180～F190）；
 * - 輸出：存成檔案（解析 JSON）、匯出閱覽 HTML（解析並執行腳本）、下載 PDF（pdf-lib 解析）、列印用文件（F013、F230～F233）；
 * - 作品清單：新建、複製、刪除到垃圾桶、還原、兩個分頁的鎖（F001～F009）；
 * - 彈出視窗、流程圖、表格、NPC 卡（自動計算、CCFOLIA 棋子）（1.6）；
 * - 情報區塊、手冊、變數：快捷鍵、紙面的預設值、存檔、列印、匯出 HTML 的點一下複製與登場人物欄、讀入原作 v3.9.0 的原稿（1.13）；
 * - 390 寬沒有橫向捲動；1280 與 390 的視覺回歸基準。
 */
import { readFileSync } from 'node:fs';
import * as fontkitModule from '@pdf-lib/fontkit';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { type SubsetSourceFont, ttfSubset } from '../../src/core/fonts/subset';
import { getTool, outputDir } from '../../src/registry';
import { pdfPageTexts } from '../helpers/pdf';

const URL = `/${outputDir(getTool('scenario-editor') ?? { id: 'scenario-editor', status: 'next' })}/`;
const SAMPLE = new globalThis.URL('./fixtures/scenario-editor-sample.json', import.meta.url);
/** 原作 v3.9.0 的程式產生的原稿（情報區塊、手冊、變數） */
const UPSTREAM = new globalThis.URL(
  './fixtures/scenario-editor-upstream-v390.json',
  import.meta.url,
);
const TTC = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc';
const IPAG = '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf';
const DEJAVU = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
/** NPC 卡系統資料裡的日文漢字（Noto Serif TC／Sans TC 沒有） */
const JP_ONLY = '検覚撃渉歳';
const CORS = { 'access-control-allow-origin': '*' };

const fontkit = ((fontkitModule as unknown as { default?: typeof fontkitModule }).default ??
  fontkitModule) as typeof fontkitModule;
const fontCache = new Map<string, SubsetSourceFont & { characterSet: number[] }>();
function sysFont(file: string) {
  let f = fontCache.get(file);
  if (!f) {
    const raw = fontkit.create(readFileSync(file)) as unknown as {
      fonts?: unknown[];
    };
    f = (raw.fonts?.[0] ?? raw) as SubsetSourceFont & { characterSet: number[] };
    fontCache.set(file, f);
  }
  return f;
}
const subsetOf = (file: string, text: string) =>
  Buffer.from(
    ttfSubset(
      sysFont(file),
      [...text].map((c) => c.codePointAt(0) ?? 0),
    ),
  );
let tcNoJp: Buffer | null = null;
/** PDF 用的繁中字型的替身：容器裡的文泉驛正黑，拿掉 JP_ONLY 這幾個字（重現 Noto Serif TC 沒有這些字） */
function tcWithoutJp(): Buffer {
  if (!tcNoJp) {
    const f = sysFont(TTC);
    const skip = new Set([...JP_ONLY].map((c) => c.codePointAt(0)));
    tcNoJp = Buffer.from(
      ttfSubset(
        f,
        f.characterSet.filter((c) => !skip.has(c)),
      ),
    );
  }
  return tcNoJp;
}

/**
 * PDF 的字型：繁中換成沒有日文漢字的替身；補字（Google Fonts 的 css2?text=）回應一個字型網址，
 * 字型檔照要求的字做子集（日文用 IPAGothic、其他用 DejaVu Sans）。asked 記下要求的「家族|字」。
 */
async function routePdfFonts(page: Page, asked: string[]) {
  await page.route(/fonts\.gstatic\.com\/s\/noto(serif|sans)tc\/.*\.ttf$/, (r) =>
    r.fulfill({ status: 200, contentType: 'font/ttf', headers: CORS, body: tcWithoutJp() }),
  );
  await page.route(/fonts\.googleapis\.com\/css2\?.*&text=/, (r) => {
    const u = new globalThis.URL(r.request().url());
    const fam = u.searchParams.get('family') ?? '';
    const text = u.searchParams.get('text') ?? '';
    asked.push(`${fam}|${text}`);
    const src = `https://fonts.gstatic.com/l/font?kit=test&fam=${encodeURIComponent(fam)}&text=${encodeURIComponent(text)}`;
    return r.fulfill({
      status: 200,
      contentType: 'text/css',
      headers: CORS,
      body: `@font-face{font-family:'T';src:url(${src}) format('truetype');}`,
    });
  });
  await page.route(/fonts\.gstatic\.com\/l\/font\?/, (r) => {
    const u = new globalThis.URL(r.request().url());
    const jp = /JP/.test(u.searchParams.get('fam') ?? '');
    return r.fulfill({
      status: 200,
      contentType: 'font/ttf',
      headers: CORS,
      body: subsetOf(jp ? IPAG : DEJAVU, u.searchParams.get('text') ?? ''),
    });
  });
}

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

async function routeExternal(target: Page | BrowserContext) {
  await target.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  /* PDF 用的完整字型：換成容器裡的 TTC（後登記的先比對） */
  await target.route(/fonts\.gstatic\.com\/s\/noto(serif|sans)tc\/.*\.ttf$/, (r) =>
    r.fulfill({ status: 200, contentType: 'font/ttf', body: readFileSync(TTC) }),
  );
}

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await routeExternal(page);
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '劇本排版台' })).toBeVisible();
  await expect(page.getByTestId('se-status')).toContainText('已開啟');
  await expect(stage(page).locator('.pg').first()).toBeVisible();
  return errors;
}

const stage = (page: Page) => page.getByTestId('se-stage');
const source = (page: Page) => page.getByTestId('se-source');
const status = (page: Page) => page.getByTestId('se-status');
const rowText = (page: Page, label: string) =>
  source(page).getByRole('textbox', { name: `${label}的文字` });

async function openSample(page: Page) {
  const chooser = page.waitForEvent('filechooser');
  await page
    .getByRole('toolbar', { name: '工具列' })
    .getByRole('button', { name: '開啟', exact: true })
    .click();
  await (await chooser).setFiles(SAMPLE.pathname);
  await expect(status(page)).toContainText('霧中的洋館');
  await expect(stage(page).locator('.pg')).toHaveCount(5);
}

type TestBlock = { id: string; type: string; cols: number; text: string } & Record<string, unknown>;
const blk = (id: string, type: string, text = '', extra: Record<string, unknown> = {}) =>
  ({ id, type, cols: 2, text, ...extra }) as TestBlock;
const mkDoc = (title: string, blocks: TestBlock[]) => ({
  title,
  padV: 18,
  padH: 16,
  base: 10,
  foot: { num: true, text: '', from: 1 },
  pages: [{ id: 'p1', bg: { preset: 'none', img: null, fit: 'cover', opa: 35 }, cols: 1 }],
  blocks,
});

/** 用工具列的「開啟」讀入一份原稿 */
async function loadDoc(page: Page, doc: { title: string }) {
  const chooser = page.waitForEvent('filechooser');
  await page
    .getByRole('toolbar', { name: '工具列' })
    .getByRole('button', { name: '開啟', exact: true })
    .click();
  await (await chooser).setFiles({
    name: 'doc.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await expect(status(page)).toContainText(doc.title);
}

/** 「儲存」選單的「存成 JSON 檔」（F261） */
async function saveJson(page: Page) {
  await page.getByTestId('se-save-menu').click();
  await page.getByRole('menuitem', { name: /存成 JSON 檔/ }).click();
}

/** 目前的原稿（「儲存」→「存成 JSON 檔」下載的專案檔） */
async function savedDoc(page: Page) {
  const { bytes } = await download(page, () => saveJson(page));
  return JSON.parse(bytes.toString('utf8')).data as {
    blocks: (TestBlock & { col?: string; mk?: { a: number; b: number; col: string }[] })[];
  };
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function download(page: Page, click: () => Promise<void>) {
  const d = page.waitForEvent('download');
  await click();
  const dl = await d;
  const path = await dl.path();
  return { name: dl.suggestedFilename(), bytes: readFileSync(path) };
}

test.describe('劇本排版台', () => {
  test('開頁：範例原稿、沒有錯誤、頁尾只有靈感來源', async ({ page }) => {
    const errors = await open(page);
    /* 第一次使用：不顯示作品清單，直接用範例原稿 */
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(stage(page).locator('.t-title')).toHaveText('未命名的劇本');
    await expect(stage(page).locator('.t-proc .blb')).toHaveText('技能檢定');
    await expect(page.getByTestId('se-count')).toContainText('1 頁');
    await expect(page.locator('footer')).toContainText('靈感來源');
    expect(errors).toEqual([]);
  });

  test('書寫：打字、Enter 分段、Backspace 接合、斜線指令、書式快捷鍵、復原', async ({ page }) => {
    const errors = await open(page);
    const desc = rowText(page, '描述文').first();
    await desc.click();
    await desc.press('End');
    await page.keyboard.press('Control+End');
    await page.keyboard.type('追加');
    await expect(stage(page).locator('.t-desc').first()).toContainText('追加');
    /* Enter：後半成為新的描述文 */
    await page.keyboard.press('Enter');
    await page.keyboard.type('新的段落');
    await expect(rowText(page, '描述文')).toHaveCount(2);
    await expect(rowText(page, '描述文').nth(1)).toHaveValue('新的段落');
    /* 斜線指令 */
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('/head ');
    await expect(rowText(page, '描述文').nth(1)).toHaveValue('新的段落\n■');
    /* Ctrl＋Shift＋1：改成標題 1（Shift 改變字元也照實體按鍵判斷）；停頓 0.7 秒以上才分成另一步復原 */
    await page.waitForTimeout(800);
    await page.keyboard.press('Control+Shift+Digit1');
    await expect(rowText(page, '標題 1')).toHaveCount(2);
    await expect(status(page)).toContainText('標題 1');
    /* 復原 */
    await page.waitForTimeout(800);
    await page.keyboard.press('Control+z');
    await expect(rowText(page, '標題 1')).toHaveCount(1);
    /* Backspace 接合：游標在開頭 */
    const second = rowText(page, '描述文').nth(1);
    await second.click();
    await page.keyboard.press('Control+Home');
    await page.keyboard.press('Backspace');
    await expect(rowText(page, '描述文')).toHaveCount(1);
    await expect(rowText(page, '描述文').first()).toHaveValue(/追加新的段落/);
    /* 「■」那一行的最後按 Enter：同一段裡換行（F300，2026-10 第三批）；再按一次（空的一行）才切開 */
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await expect(rowText(page, '描述文')).toHaveCount(1);
    await expect(rowText(page, '描述文').first()).toHaveValue(/■\n$/);
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Enter');
    await expect(rowText(page, '描述文')).toHaveCount(2);
    /* 空的段落：Backspace 刪除它，回到前一段 */
    await page.keyboard.press('Backspace');
    await expect(rowText(page, '描述文')).toHaveCount(1);
    await expect(status(page)).toContainText('已刪除 1 個段落');
    expect(errors).toEqual([]);
  });

  test('貼上多段：依第一行猜書式（F036）', async ({ page }) => {
    await open(page);
    const desc = rowText(page, '描述文').first();
    await desc.click();
    await desc.evaluate((el) => {
      const dt = new DataTransfer();
      dt.setData('text/plain', '## 第二章\n\n「你好」\n\n【技能檢定】〈聆聽〉成功的話聽見腳步聲。');
      el.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
      );
    });
    await expect(rowText(page, '標題 2')).toHaveValue('第二章');
    await expect(rowText(page, '對話文').first()).toHaveValue('「你好」');
    await expect(rowText(page, '特殊區塊').first()).toHaveValue('〈聆聽〉成功的話聽見腳步聲。');
    await expect(status(page)).toContainText('已貼上 3 個段落');
  });

  test('紙面：開啟檔案、自動分頁、目錄、頁尾、選取', async ({ page }) => {
    const errors = await open(page);
    await openSample(page);
    /* 目錄（第 2 頁）：標題都在第 3 頁 */
    const toc = stage(page).locator('.toc-line');
    await expect(toc).toHaveCount(3);
    await expect(toc.first().locator('.pn')).toHaveText('3');
    /* 頁尾的固定文字 {title} */
    await expect(stage(page).locator('.pg-foot').first()).toContainText('霧中的洋館');
    /* 紙面上按段落：選取並在文字欄標出 */
    await stage(page).locator('.bp-h2').click();
    await expect(stage(page).locator('.bp-h2')).toHaveClass(/is-sel/);
    await expect(page.getByTestId('se-block-panel')).toContainText('目前：標題 2');
    /* 字數 */
    await expect(page.getByTestId('se-count')).toContainText('5 頁');
    expect(errors).toEqual([]);
  });

  test('存成檔案：專案檔格式', async ({ page }) => {
    await open(page);
    const { name, bytes } = await download(page, () => saveJson(page));
    expect(name).toBe('未命名的劇本.json');
    const json = JSON.parse(bytes.toString('utf8'));
    expect(json.format).toBe('trpg-toolkit-project');
    expect(json.tool).toBe('scenario-editor');
    expect(json.data.title).toBe('未命名的劇本');
    expect(json.data.blocks.map((b: { type: string }) => b.type)).toEqual([
      'title',
      'subtitle',
      'h1',
      'desc',
      'dialog',
      'proc',
    ]);
    expect(json.data.pages[0].bg.preset).toBe('bg-paper');
  });

  test('匯出閱覽 HTML：目錄遮字、頁面、彈出視窗、複製用資料', async ({ page, context }) => {
    await open(page);
    await openSample(page);
    await page.getByRole('button', { name: '匯出', exact: true }).click();
    const dlg = page.getByRole('dialog', { name: '匯出閱覽用 HTML' });
    await expect(dlg).toBeVisible();
    const { name, bytes } = await download(page, () =>
      dlg.getByRole('button', { name: '匯出', exact: true }).click(),
    );
    expect(name).toBe('霧中的洋館.html');
    const html = bytes.toString('utf8');
    expect(html).toContain('<html lang="zh-Hant-TW">');
    const view = await context.newPage();
    await routeExternal(view);
    await view.setContent(html);
    await expect(view.locator('.pagebox:not(.appx)')).toHaveCount(5);
    await expect(view.locator('#nav .nv')).toHaveCount(3);
    await expect(view.locator('#nav .nvt').first()).toHaveText('■■');
    await view.locator('#tocMask').click();
    await expect(view.locator('#nav .nvt').first()).toHaveText('導入');
    /* 彈出視窗 */
    /* 彈出視窗：本文上方的浮動視窗（F268） */
    await view.locator('[data-popopen]').first().click();
    await expect(view.locator('.fwin')).toHaveCount(1);
    await expect(view.locator('.fwin .fw-b')).toContainText('二樓的走廊盡頭');
    await view.keyboard.press('Escape');
    await expect(view.locator('.fwin')).toHaveCount(0);
    /* 預先放好的資料：表格的 roll-table、NPC 卡的棋子 */
    const out = await view.locator('script.outdata[id^="out"]').first().textContent();
    expect(out).toBe('/roll-table\n大廳的事件\n1D3\n1:時鐘響起\n2:燈光熄滅\n3:樓上傳來腳步聲');
    const ccf = JSON.parse(
      (await view.locator('script.outdata[id^="ccf"]').first().textContent()) ?? '{}',
    );
    expect(ccf.kind).toBe('character');
    expect(ccf.data.name).toBe('管家');
    expect(ccf.data.status.find((s: { label: string }) => s.label === 'HP').value).toBe(12);
    /* 註解 */
    await view.locator('[data-cmt]').first().click();
    await expect(view.locator('#cmtRail')).toContainText('這裡的探索者指 PC。');
    await view.close();
  });

  test('下載 PDF：頁數、A4、附錄、每頁可選取的文字、補字（F233）', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = await open(page);
    const asked: string[] = [];
    await routePdfFonts(page, asked);
    /* 範例原稿＋一段含日文漢字的文字（繁中字型沒有這些字） */
    const doc = JSON.parse(readFileSync(SAMPLE, 'utf8')) as { title: string; blocks: TestBlock[] };
    const d3 = doc.blocks.find((b) => b.id === 'd3');
    if (d3) d3.text = `霧漸漸散去。〈${JP_ONLY}〉`;
    await loadDoc(page, doc);
    await expect(stage(page).locator('.pg')).toHaveCount(5);
    await page.getByRole('button', { name: '列印 / PDF' }).click();
    const dlg = page.getByRole('dialog', { name: '列印 / PDF' });
    const { name, bytes } = await download(page, () =>
      dlg.getByRole('button', { name: '下載 PDF' }).click(),
    );
    expect(name).toBe('霧中的洋館.pdf');
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    const pdf = await PDFDocument.load(bytes);
    /* 5 頁＋附錄 1 頁，每頁 A4 */
    expect(pdf.getPageCount()).toBe(6);
    for (const pg of pdf.getPages()) {
      const { width, height } = pg.getSize();
      expect(Math.round(width)).toBe(595);
      expect(Math.round(height)).toBe(842);
    }
    expect(pdf.getTitle()).toBe('霧中的洋館');
    /* 每頁都有真正的文字（ToUnicode 還原＝能選取、搜尋），嵌入的字形都有外框（沒有缺字） */
    const texts = pdfPageTexts(pdf);
    texts.forEach((t, i) => {
      expect(t.text.length, `第 ${i + 1} 頁的文字`).toBeGreaterThan(0);
      expect(t.blank, `第 ${i + 1} 頁的缺字`).toEqual([]);
    });
    expect(texts[0].text).toContain('霧中的洋館');
    expect(texts.some((t) => t.text.includes('洋館的大廳'))).toBe(true);
    expect(texts[5].text).toContain('附錄');
    const all = texts.map((t) => t.text).join('');
    for (const ch of JP_ONLY) expect(all, `「${ch}」`).toContain(ch);
    /* 補字：只向 Google Fonts 要繁中字型沒有的字（明體堆疊 → Noto Serif JP） */
    const jp = asked.filter((a) => a.startsWith('Noto Serif JP'));
    expect(jp).toHaveLength(1);
    /* 附錄的「↩ 回到 P.n」（2026-10，F269）的「↩」測試用的繁中字型也沒有，一起補 */
    expect([...jp[0].split('|')[1]].sort().join('')).toBe([...`${JP_ONLY}↩`].sort().join(''));
    await expect(status(page)).toContainText('霧中的洋館.pdf');
    expect(errors).toEqual([]);
  });

  test('下載 PDF：字型下載失敗時說明原因（F233）', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page);
    await loadDoc(page, mkDoc('補字失敗', [blk('a', 'desc', `技能〈${JP_ONLY}〉`)]));
    const tc = /fonts\.gstatic\.com\/s\/noto(serif|sans)tc\/.*\.ttf$/;
    await page.route(tc, (r) => r.abort());
    await page.getByRole('button', { name: '列印 / PDF' }).click();
    const dlg = page.getByRole('dialog', { name: '列印 / PDF' });
    await dlg.getByRole('button', { name: '下載 PDF' }).click();
    await expect(dlg).toContainText('無法下載 PDF 用的字型');
    /* 繁中字型可以下載、補字的字型下載失敗 */
    await page.unroute(tc);
    await routePdfFonts(page, []);
    await page.route(/fonts\.googleapis\.com\/css2\?.*&text=/, (r) => r.abort());
    tcWithoutJp();
    await dlg.getByRole('button', { name: '下載 PDF' }).click();
    await expect(dlg).toContainText('無法下載 PDF 補字用的字型', { timeout: 60_000 });
  });

  test('列印：獨立的列印文件（範圍與附錄）', async ({ page }) => {
    await open(page);
    await openSample(page);
    await page.getByRole('button', { name: '列印 / PDF' }).click();
    const dlg = page.getByRole('dialog', { name: '列印 / PDF' });
    await dlg.getByRole('radio', { name: '指定頁' }).click();
    await dlg.getByRole('spinbutton', { name: '從第' }).fill('4');
    await dlg.getByRole('spinbutton', { name: '到第' }).fill('3');
    await dlg.getByRole('button', { name: '列印', exact: true }).click();
    const frame = page.locator('iframe[data-paged-print]');
    await expect(frame).toHaveCount(1);
    const pages = page.frameLocator('iframe[data-paged-print]').locator('.paged-print-page');
    /* 第 3～4 頁＋附錄 */
    await expect(pages).toHaveCount(3);
    await expect(pages.last()).toContainText('附錄');
    await expect(page.frameLocator('iframe[data-paged-print]').locator('body')).toHaveClass(
      /pv-print/,
    );
  });

  test('作品清單：新建、複製、刪除、垃圾桶、還原、兩個分頁', async ({ page, context }) => {
    await open(page);
    await page.getByRole('button', { name: '作品', exact: true }).click();
    const lib = page.getByRole('dialog', { name: '作品' });
    await expect(lib).toContainText('1 個作品');
    await lib.getByRole('button', { name: '新建' }).click();
    await expect(lib).toHaveCount(0);
    await page.getByRole('button', { name: '作品', exact: true }).click();
    await expect(lib).toContainText('2 個作品');
    await lib.getByRole('button', { name: '複製' }).click();
    await expect(lib).toContainText('3 個作品');
    await expect(lib.getByRole('option').filter({ hasText: '（副本）' })).toHaveCount(1);
    /* 刪除副本 → 垃圾桶 → 還原 */
    await lib.getByRole('option').filter({ hasText: '（副本）' }).click();
    await lib.getByRole('button', { name: '刪除' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '刪除' }).click();
    await expect(lib).toContainText('2 個作品');
    await lib.getByRole('button', { name: /垃圾桶/ }).click();
    await expect(page.getByRole('dialog', { name: '垃圾桶' })).toContainText('剩 30 天');
    await page.getByRole('button', { name: '還原' }).click();
    await page.getByRole('button', { name: '回到清單' }).click();
    await expect(lib).toContainText('3 個作品');
    await page.keyboard.press('Escape');
    /* 第二個分頁：目前的作品被鎖住 */
    const other = await context.newPage();
    await routeExternal(other);
    await other.goto(URL);
    const lib2 = other.getByRole('dialog', { name: '作品' });
    await expect(lib2).toBeVisible();
    await expect(lib2.getByText('正在別的分頁編輯')).toHaveCount(1);
    await other.close();
  });

  test('彈出視窗、表格輸出、流程圖、NPC 卡', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = await open(page);
    await openSample(page);
    /* 紙面上的彈出視窗按鈕 → 編輯視窗 */
    await stage(page).locator('.bp-popup [data-popopen]').click();
    const pop = page.getByTestId('se-popup-dialog');
    await expect(pop).toBeVisible();
    await expect(pop.getByRole('textbox', { name: '名稱' })).toHaveValue('地圖');
    await page.keyboard.press('Escape');
    await expect(pop).toHaveCount(0);
    /* 表格：roll-table 輸出 */
    await source(page).locator('[data-label]').filter({ hasText: '表格' }).first().click();
    await expect(page.getByRole('textbox', { name: '輸出的文字' })).toHaveValue(
      /^\/roll-table\n大廳的事件\n1D3\n1:時鐘響起/,
    );
    /* 流程圖：舊式文字轉成的圖 → 加一個方框 */
    await stage(page).locator('.bp-flow').dblclick();
    const flow = page.getByTestId('se-flow-dialog');
    await expect(flow).toBeVisible();
    await expect(flow).toContainText('方框 5 個');
    await flow.getByRole('button', { name: '＋菱形' }).click();
    await expect(flow).toContainText('方框 6 個');
    /* Delete：刪除選取的方框（不會刪到紙面的段落） */
    await page.keyboard.press('Delete');
    await expect(flow).toContainText('方框 5 個');
    await expect(stage(page).locator('.bp-flow')).toHaveCount(1);
    await page.keyboard.press('Escape');
    /* NPC 卡：自動計算與 CCFOLIA */
    await stage(page).locator('.bp-npc').click();
    await page.getByRole('button', { name: '開啟角色卡' }).click();
    const npc = page.getByRole('dialog', { name: '角色卡' });
    await expect(npc.getByRole('textbox', { name: '耐久' })).toHaveAttribute('placeholder', '12');
    await npc.getByRole('button', { name: '複製 CCFOLIA 棋子' }).click();
    await expect(status(page)).toContainText('已複製 CCFOLIA 棋子');
    const clip = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
    expect(clip.data.commands).toContain('CC<={SAN} 【正気度ロール】');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('段落操作：選取、上移、複製、合併、刪除、整段複製貼上、拖曳搬移', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = await open(page);
    const label = (name: string) =>
      source(page).locator('[data-label]').filter({ hasText: name }).first();
    const types = () => source(page).locator('[data-label] span:first-child').allTextContents();
    expect(await types()).toEqual(['主標題', '副標題', '標題 1', '描述文', '對話文', '特殊區塊']);
    /* 選取對話文 → 上移 */
    await label('對話文').click();
    await page.getByRole('button', { name: '上移' }).click();
    expect(await types()).toEqual(['主標題', '副標題', '標題 1', '對話文', '描述文', '特殊區塊']);
    /* Shift＋按：範圍選取 → 合併 */
    await label('描述文').click({ modifiers: ['Shift'] });
    await expect(page.getByTestId('se-block-panel')).toContainText('已選取 2 段');
    await page.getByRole('button', { name: '合併選取的段落' }).click();
    expect(await types()).toEqual(['主標題', '副標題', '標題 1', '對話文', '特殊區塊']);
    await expect(rowText(page, '對話文')).toHaveValue(
      /^「首先，請試著點一下這個段落」\n在這裡寫導入的描述/,
    );
    /* 複製段落 */
    await page.getByRole('button', { name: '複製段落（放在下方）' }).click();
    expect(await types()).toEqual(['主標題', '副標題', '標題 1', '對話文', '對話文', '特殊區塊']);
    /* Delete 刪除（焦點在按鈕上） */
    await label('特殊區塊').click();
    await page.keyboard.press('Delete');
    expect(await types()).toEqual(['主標題', '副標題', '標題 1', '對話文', '對話文']);
    await expect(status(page)).toContainText('已刪除 1 個段落');
    /* Ctrl＋C／Ctrl＋V：整段複製貼上（剪貼簿同時有純文字與段落資料） */
    await label('標題 1').click();
    await page.keyboard.press('Control+c');
    await expect(status(page)).toContainText('已複製 1 個段落的文字');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('導入');
    await label('副標題').click();
    await page.keyboard.press('Control+v');
    expect(await types()).toEqual(['主標題', '副標題', '標題 1', '標題 1', '對話文', '對話文']);
    /* 拖曳搬移：把主標題搬到最後 */
    const handle = source(page).locator('[data-handle]').first();
    const last = source(page).locator('[data-row]').last();
    const hb = await handle.boundingBox();
    const lb = await last.boundingBox();
    if (!hb || !lb) throw new Error('no box');
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
    await page.mouse.down();
    await page.mouse.move(hb.x + 4, hb.y + 30, { steps: 4 });
    await page.mouse.move(lb.x + 40, lb.y + lb.height - 2, { steps: 8 });
    await page.mouse.up();
    expect(await types()).toEqual(['副標題', '標題 1', '標題 1', '對話文', '對話文', '主標題']);
    expect(errors).toEqual([]);
  });

  test('頁面一覽、頁面分頁、文件分頁與字型', async ({ page }) => {
    const errors = await open(page);
    await openSample(page);
    /* 頁面一覽（Ctrl＋Shift＋P） */
    await page.locator('body').click({ position: { x: 2, y: 2 } });
    await page.keyboard.press('Control+Shift+KeyP');
    const ov = page.getByTestId('se-overview');
    await expect(ov).toBeVisible();
    await expect(ov.getByRole('listitem')).toHaveCount(5);
    await expect(ov.getByRole('button', { name: /^第 3 頁：導入/ })).toBeVisible();
    await ov.getByRole('radio', { name: '標題' }).click();
    await expect(ov).toContainText('共 3 項');
    await ov.getByRole('button', { name: /洋館的大廳/ }).click();
    await expect(stage(page).locator('.bp-h2')).toHaveClass(/is-sel/);
    /* 頁面分頁：勾選全部 → 素色 */
    await page.getByRole('tab', { name: '頁面' }).click();
    await page.getByRole('button', { name: '選取全部頁面' }).click();
    await expect(stage(page).locator('[data-pgsel]:checked')).toHaveCount(5);
    /* 勾選時面板換成第一頁的背景（紙紋；F266），改成素色再套用 */
    const chips = page.getByRole('group', { name: '花紋' });
    await expect(chips.getByRole('button', { name: '紙紋' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await chips.getByRole('button', { name: '素色' }).click();
    await page.getByRole('button', { name: '套用到選取的頁面' }).click();
    await expect(status(page)).toContainText('已把背景套用到 5 頁');
    await expect(stage(page).locator('.pg.bg-paper')).toHaveCount(0);
    /* 文件分頁：間距與字型 */
    await page.getByRole('tab', { name: '文件' }).click();
    await page.getByRole('spinbutton', { name: '上下間距' }).fill('30');
    await expect(stage(page).locator('.pg-body').first()).toHaveAttribute(
      'style',
      /padding:30mm 16mm/,
    );
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '從檔案新增' }).click();
    await (await chooser).setFiles('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf');
    await expect(status(page)).toContainText('已新增字型「DejaVu Sans Mono」');
    await expect(page.getByRole('list', { name: '嵌入的字型' })).toContainText('DejaVu Sans Mono');
    expect(await page.locator('#se-paper-css').evaluate((e) => e.textContent)).toContain(
      '@font-face{font-family:"DejaVu Sans Mono"',
    );
    expect(errors).toEqual([]);
  });

  test('圖片：插入時縮小、自由配置', async ({ page }) => {
    const errors = await open(page);
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 2000;
      c.height = 1000;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#2b4a6f';
        ctx.fillRect(0, 0, 2000, 1000);
      }
      return c.toDataURL('image/png').split(',')[1];
    });
    const chooser = page.waitForEvent('filechooser');
    await page.locator('button[data-type="image"]').click();
    await (await chooser).setFiles({
      name: 'map.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    });
    const img = stage(page).locator('.bp-image img');
    await expect(img).toHaveCount(1);
    const size = await img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]);
    expect(size).toEqual([1600, 800]);
    /* 自由配置＝頁面圖片（2026-10 第二批，F278） */
    await page.getByRole('radio', { name: '自由配置' }).click();
    await expect(stage(page).locator('.pimg[data-pimg]')).toHaveCount(1);
    await expect(stage(page).locator('.bp-image')).toHaveCount(0);
    await expect(status(page)).toContainText('已改成自由配置');
    expect(errors).toEqual([]);
  });

  test('接收舊版的存檔（F018）', async ({ page }) => {
    await open(page);
    await page.evaluate(async () => {
      const doc = (title: string) =>
        JSON.stringify({ title, blocks: [{ type: 'desc', text: title }] });
      await new Promise<void>((resolve, reject) => {
        const q = indexedDB.open('trpg-typeset', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('kv');
        q.onerror = () => reject(q.error);
        q.onsuccess = () => {
          const t = q.result.transaction('kv', 'readwrite');
          const st = t.objectStore('kv');
          st.put(
            JSON.stringify([
              { id: 'a1', title: '舊作品一', upd: 1700000000000 },
              { id: 'a2', title: '舊作品二', upd: 1700000001000, del: Date.now() },
            ]),
            'trpg-prj-index',
          );
          st.put(doc('舊作品一'), 'trpg-prj:a1');
          st.put(doc('舊作品二'), 'trpg-prj:a2');
          t.oncomplete = () => {
            q.result.close();
            resolve();
          };
        };
      });
      localStorage.setItem('trpg-typeset-v2', doc('單一作品'));
    });
    await page.reload();
    const lib = page.getByRole('dialog', { name: '作品' });
    await expect(lib).toBeVisible();
    await expect(lib.getByRole('option').filter({ hasText: '舊作品一' })).toHaveCount(1);
    await expect(lib.getByRole('option').filter({ hasText: '單一作品' })).toHaveCount(1);
    await lib.getByRole('button', { name: /垃圾桶/ }).click();
    await expect(page.getByRole('dialog', { name: '垃圾桶' })).toContainText('舊作品二');
    /* 同一份只接收一次 */
    await page.reload();
    await expect(page.getByRole('dialog', { name: '作品' })).toContainText('3 個作品');
  });

  test('縮放與快捷鍵', async ({ page }) => {
    await open(page);
    await page.locator('body').click({ position: { x: 2, y: 2 } });
    const zoomBtn = page.getByRole('button', { name: /^配合寬度/ });
    await expect(zoomBtn).toHaveText('100%');
    await page.keyboard.press('Control+Equal');
    await expect(zoomBtn).toHaveText('125%');
    await page.keyboard.press('Control+Shift+ArrowDown');
    await expect(zoomBtn).toHaveText('100%');
    await page.keyboard.press('Control+Digit0');
    await expect(zoomBtn).not.toHaveText('100%');
    /* 書式快捷鍵：Ctrl＋Alt＋鍵（沒有選取時新增在最後） */
    await page.keyboard.press('Control+Alt+KeyH');
    await expect(source(page).locator('[data-label]').last()).toContainText('橫線');
  });

  test('斜線指令：換成記號後緊接著打的字不會掉（F037）', async ({ page }) => {
    const errors = await open(page);
    const desc = rowText(page, '描述文').first();
    await desc.click();
    await page.keyboard.press('Control+End');
    /* 打字間隔 0 ms：空白鍵換成記號的同時下一個字已經進來 */
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Shift+Enter');
      await page.keyboard.type('/hantei xyz');
      await page.keyboard.press('Shift+Enter');
      await page.keyboard.type('/midashi xyz');
    }
    const lines = (await desc.inputValue()).split('\n').slice(-16);
    expect(lines).toEqual(Array.from({ length: 8 }, () => ['> 技能：xyz', '■xyz']).flat());
    expect(errors).toEqual([]);
  });

  test('文字欄按 Esc 之後：注音、註解、顏色、巢狀書式不作用在看不到的選取範圍（F070～F078）', async ({
    page,
  }) => {
    const errors = await open(page);
    await loadDoc(
      page,
      mkDoc('Esc 之後', [blk('a', 'desc', '甲乙丙丁'), blk('n', 'desc', '子丑寅卯')]),
    );
    const panel = page.getByTestId('se-block-panel');
    const n = source(page).locator('textarea[data-bid="n"]');
    /* Esc 之後全部取消（F313，2026-10 第三批）：再按書式名稱選取這一段 */
    const selectThenEsc = async () => {
      await n.click();
      await n.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(1, 3));
      await page.keyboard.press('Escape');
      await expect(n).not.toBeFocused();
      await expect(panel).toHaveCount(0);
      await source(page).locator('[data-label="n"]').click();
      await expect(panel).toContainText('目前：描述文');
    };
    /* F070：提示先選取文字，不插入 */
    await selectThenEsc();
    await panel.getByRole('button', { name: '加注音', exact: true }).click();
    await expect(status(page)).toContainText('請先在文字欄裡點一下');
    await expect(n).toHaveValue('子丑寅卯');
    /* F072：提示先選取文字，不開輸入框 */
    await selectThenEsc();
    await panel.getByRole('button', { name: '加上註解', exact: true }).click();
    await expect(status(page)).toContainText('請先在文字欄裡選取要加上註解的文字');
    await expect(page.getByRole('dialog', { name: '加上註解' })).toHaveCount(0);
    /* F078：在段落最後加一行 */
    await selectThenEsc();
    await panel.getByRole('button', { name: /^條列/ }).click();
    await expect(n).toHaveValue('子丑寅卯\n- ');
    /* F074：整段的顏色；Esc 後再 Ctrl＋按另一段（兩段都選取）時兩段整段套用 */
    await selectThenEsc();
    await source(page)
      .locator('[data-label="a"]')
      .click({ modifiers: ['Control'] });
    await expect(panel).toContainText('已選取 2 段');
    await panel.getByRole('button', { name: '紫', exact: true }).click();
    const d = await savedDoc(page);
    for (const id of ['a', 'n']) {
      const b = d.blocks.find((x) => x.id === id);
      expect(b?.col, id).toBe('#5b3a7e');
      expect(b?.mk ?? [], id).toEqual([]);
    }
    expect(d.blocks.find((x) => x.id === 'n')?.cm ?? []).toEqual([]);
    /* Esc 不按、選取文字後直接按：照舊只改那一段 */
    await n.click();
    await n.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(0, 2));
    await panel.getByRole('button', { name: '朱', exact: true }).click();
    const d2 = await savedDoc(page);
    expect(d2.blocks.find((x) => x.id === 'n')?.mk?.map((m) => [m.a, m.b])).toEqual([[0, 2]]);
    expect(errors).toEqual([]);
  });

  test('表格名稱欄的 Tab 移到第一格（F038）', async ({ page }) => {
    await open(page);
    const tbl = blk('T', 'table', '', {
      cols: 1,
      tbl: {
        head: true,
        rowhead: false,
        capOn: true,
        out: '',
        outMode: 'roll',
        look: 'grid',
        name: '表名',
        dice: '',
        rows: 2,
        ncol: 2,
        cb: {
          '0,0': [blk('c00', 'desc', '項目')],
          '0,1': [blk('c01', 'desc', '內容')],
          '1,0': [blk('c10', 'desc', '1')],
          '1,1': [blk('c11', 'desc', '黑貓')],
        },
      },
    });
    await loadDoc(page, mkDoc('表格 Tab', [blk('a', 'desc', '前文'), tbl]));
    await source(page).locator('input[data-tname="T"]').click();
    await page.keyboard.press('Tab');
    const first = source(page).locator('textarea[data-bid="c00"]');
    await expect(first).toBeFocused();
    expect(await first.evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(2);
  });

  test('作品清單：讀完後焦點在「開啟」，↑↓ 選取、Enter 開啟（F001、F008）', async ({ page }) => {
    const errors = await open(page);
    await page.getByRole('button', { name: '作品', exact: true }).click();
    const lib = page.getByRole('dialog', { name: '作品' });
    await lib.getByRole('button', { name: '新建' }).click();
    await expect(lib).toHaveCount(0);
    /* 按「作品」：焦點在「開啟」，↓ 選下一個，Enter 開啟 */
    await page.getByRole('button', { name: '作品', exact: true }).click();
    await expect(lib).toContainText('2 個作品');
    const openBtn = lib.getByRole('button', { name: '開啟', exact: true });
    await expect(openBtn).toBeFocused();
    const options = lib.getByRole('option');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(openBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(lib).toHaveCount(0);
    /* 再次開頁（F008）：顯示清單、選取目前的作品、焦點在「開啟」，Enter 繼續寫 */
    await page.reload();
    await expect(lib).toBeVisible();
    await expect(openBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(lib).toHaveCount(0);
    await expect(status(page)).toContainText('已開啟');
    expect(errors).toEqual([]);
  });

  test('讀入 CCFOLIA 棋子、Yutosheet 的表格：報告在自動儲存之後仍留在狀態列（F168、F169）', async ({
    page,
  }) => {
    const errors = await open(page);
    await loadDoc(
      page,
      mkDoc('讀入報告', [
        blk('a', 'desc', '前文'),
        blk('N', 'npc', '', { cols: 1, npc: { sys: 'dx3rd', name: '霧島' } }),
      ]),
    );
    await source(page).locator('[data-label="N"]').click();
    const panel = page.getByTestId('se-block-panel');
    /* Yutosheet 的組合技表（DX3rd） */
    await panel.getByRole('button', { name: '讀入 Yutosheet 的表格' }).click();
    const yt = page.getByRole('dialog', { name: '讀入 Yutosheet 的表格' });
    await yt
      .getByLabel('貼上的表格')
      .fill(
        '|鉄槌 / 〈コンセントレイト〉+〈黒の鉄槌〉 / RC / 7dx@8 / 20 / 単体 / 視界 / 4 / 100%以上 / 装甲無視|',
      );
    await yt.getByRole('button', { name: '讀入' }).click();
    await expect(status(page)).toHaveText('已讀入 1 筆組合技表');
    /* 自動儲存（約 0.7 秒）之後重新顯示並留著 */
    await page.waitForTimeout(2500);
    await expect(status(page)).toHaveText('已讀入 1 筆組合技表');
    /* CCFOLIA 棋子 */
    await panel.getByRole('button', { name: '讀入 CCFOLIA 棋子' }).click();
    const ccf = page.getByRole('dialog', { name: '讀入 CCFOLIA 的棋子' });
    await ccf
      .getByLabel('棋子的 JSON')
      .fill(
        '{"kind":"character","data":{"name":"管家","params":[{"label":"STR","value":"50"}],"status":[{"label":"SAN","value":40,"max":55}],"commands":"CC<=60 【目星】\\nわからない行"}}',
      );
    await ccf.getByRole('button', { name: '讀入' }).click();
    await expect(status(page)).toContainText('已作為 克蘇魯 讀入');
    const report = (await status(page).textContent()) ?? '';
    await page.waitForTimeout(2500);
    await expect(status(page)).toHaveText(report);
    /* 試算表公式拼出來的壞 JSON：修補後讀入，訊息講修了什麼 */
    await panel.getByRole('button', { name: '讀入 CCFOLIA 棋子' }).click();
    await ccf
      .getByLabel('棋子的 JSON')
      .fill(
        '{"kind":"character","data":{"name":"園丁","params":[{"label":"STR","value":"50"}],"status":[{"label":"SAN","value":,"max":55}],"commands":"CC<=60 【目星】\nCC<=40 【聞き耳】"}}',
      );
    await ccf.getByRole('button', { name: '讀入' }).click();
    await expect(status(page)).toContainText('修補後讀入：文字裡直接的換行或 Tab、空的格子');
    expect(errors).toEqual([]);
  });

  test('流程圖視窗開著時 Ctrl＋Z／Y 照常復原（文字欄位裡交給欄位）（F019）', async ({ page }) => {
    const errors = await open(page);
    await openSample(page);
    await stage(page).locator('.bp-flow').dblclick();
    const flow = page.getByTestId('se-flow-dialog');
    await expect(flow).toContainText('方框 5 個');
    await flow.getByRole('button', { name: '＋菱形' }).click();
    await expect(flow).toContainText('方框 6 個');
    await page.keyboard.press('Control+z');
    await expect(flow).toContainText('方框 5 個');
    await page.keyboard.press('Control+y');
    await expect(flow).toContainText('方框 6 個');
    /* 焦點在文字欄位裡：不動原稿的復原 */
    await flow.getByLabel('文字', { exact: true }).click();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(300);
    await expect(flow).toContainText('方框 6 個');
    await expect(flow).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('舊式彈出視窗的按鈕：14 個、名稱不重複（F120）', async ({ page }) => {
    const errors = await open(page);
    await loadDoc(
      page,
      mkDoc('舊式彈出視窗', [
        blk('a', 'desc', '前文'),
        blk('L', 'popup', '', { pop: { label: '舊式', body: '# 標題\n\n內文', only: false } }),
      ]),
    );
    await stage(page).locator('[data-popopen="L"]').click();
    const pop = page.getByTestId('se-popup-dialog');
    const names = await pop
      .getByRole('button')
      .evaluateAll((l) => l.map((e) => e.textContent?.trim() ?? ''));
    expect(names).toHaveLength(14);
    expect(new Set(names).size).toBe(14);
    expect(names).toEqual(expect.arrayContaining(['標題 1', '標題 2', '標題 3', '小標', '次小標']));
    /* 「標題 3」＝###、「小標」＝■ */
    const ta = pop.getByLabel('彈出視窗的內容');
    await ta.click();
    await ta.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('新行');
    await ta.evaluate((el: HTMLTextAreaElement) =>
      el.setSelectionRange(el.value.length - 2, el.value.length),
    );
    await pop.getByRole('button', { name: '標題 3', exact: true }).click();
    await expect(ta).toHaveValue('# 標題\n\n內文\n### 新行');
    await ta.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('其他');
    await ta.evaluate((el: HTMLTextAreaElement) =>
      el.setSelectionRange(el.value.length - 2, el.value.length),
    );
    await pop.getByRole('button', { name: '小標', exact: true }).click();
    await expect(ta).toHaveValue('# 標題\n\n內文\n### 新行\n■其他');
    expect(errors).toEqual([]);
  });

  test('情報區塊、手冊與變數：書寫 → 紙面 → 存檔、列印 → 匯出 HTML（點一下複製、登場人物、重新開頁）（F250～F259）', async ({
    page,
    context,
    baseURL,
  }) => {
    const errors = await open(page);
    const label = (name: string) =>
      source(page).locator('[data-label]').filter({ hasText: name }).first();
    const panel = page.getByTestId('se-block-panel');
    const deselect = async () => {
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
    };
    /* 標題裡也放一個變數（目錄的替換） */
    await rowText(page, '標題 1').fill('導入：{HO1}');
    await deselect();
    /* D1：Ctrl＋Shift＋L／Ctrl＋Alt＋Y／Ctrl＋Shift＋Y／Ctrl＋Alt＋L 各新增一個段落（實體按鍵位置） */
    await page.keyboard.press('Control+Shift+KeyL');
    await expect(rowText(page, '情報區塊')).toHaveCount(1);
    await expect(rowText(page, '情報區塊')).toBeFocused();
    await page.keyboard.type('｜古書《こしょ》的扉頁寫著「給{HO1}」。');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('- {KP}正看著你');
    await deselect();
    await page.keyboard.press('Control+Alt+KeyY');
    await expect(rowText(page, '手冊 HO1')).toBeFocused();
    await page.keyboard.type('你是{HO1}，古書店的常客。');
    await deselect();
    await page.keyboard.press('Control+Shift+KeyY');
    await expect(rowText(page, '手冊 HO2')).toBeFocused();
    await page.keyboard.type('{HO2}的秘密');
    await deselect();
    await page.keyboard.press('Control+Alt+KeyL');
    await expect(rowText(page, '情報區塊')).toHaveCount(2);
    await page.keyboard.type('寫給{HO3}的信');
    await deselect();
    /* 文字欄的書式名稱處顯示編號 */
    expect(await source(page).locator('[data-label] span:first-child').allTextContents()).toEqual([
      '主標題',
      '副標題',
      '標題 1',
      '描述文',
      '對話文',
      '特殊區塊',
      '情報區塊',
      'HO1',
      'HO2',
      '情報區塊',
    ]);
    /* 紙面：看得出是情報區塊與手冊；變數顯示預設值（名稱），文字欄照樣是 {HO1} */
    await expect(stage(page).locator('.t-info')).toHaveCount(2);
    await expect(stage(page).locator('.t-handout')).toHaveCount(2);
    await expect(stage(page).locator('.t-info > .blb').first()).toHaveText('情報');
    const info = stage(page).locator('.t-info').first();
    await expect(info.locator('ruby')).toHaveCount(1);
    await expect(info.locator('.tvar.unset[data-v="HO1"]')).toHaveText('HO1');
    await expect(stage(page).locator('.t-h1 .tvar')).toHaveText('HO1');
    expect(
      await info.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.borderLeftWidth, s.borderLeftColor];
      }),
    ).toEqual(['3px', 'rgb(47, 93, 115)']);
    await expect(rowText(page, '手冊 HO1')).toHaveValue('你是{HO1}，古書店的常客。');
    /* 手冊的設定：題名；編號不合規則、重複時不寫進原稿 */
    await label('HO1').click();
    await expect(panel).toContainText('目前：手冊／欄內');
    await panel.getByLabel('題名').fill('古書店的常客');
    await expect(stage(page).locator('.t-handout .ho-t').first()).toHaveText('古書店的常客');
    const no = panel.getByTestId('se-ho-no');
    await no.fill('page');
    await expect(status(page)).toContainText('名稱只能用英數字');
    await expect(no).toHaveAttribute('aria-invalid', 'true');
    await no.fill('HO2');
    await expect(status(page)).toContainText('這個編號別的手冊用過了');
    await no.blur();
    await expect(no).toHaveValue('HO1');
    await expect(stage(page).locator('.t-handout .ho-n').first()).toHaveText('HO1');
    /* 文件分頁：手冊與 HO＋數字、還沒登錄的名稱 → 登錄 KP */
    await page.getByRole('tab', { name: '文件' }).click();
    const vars = page.getByTestId('se-vars');
    /* 2026-10 第三批：清單是一張表，每一列可以直接改（F307） */
    await expect(vars).toContainText('{HO1}・手冊「古書店的常客」');
    await expect(vars.getByLabel('{HO1}的說明')).toHaveAttribute(
      'placeholder',
      '手冊「古書店的常客」的 PC',
    );
    await expect(vars).toContainText('{HO3}・本文寫到的 HO＋數字（自動）');
    await page.getByTestId('se-var-found').getByRole('button', { name: '＋ {KP}' }).click();
    await expect(status(page)).toContainText('已登錄變數 {KP}');
    await expect(page.getByLabel('變數 1 的名稱')).toHaveValue('KP');
    await page.getByLabel('變數 1 的預設值').fill('守秘人');
    await page.getByLabel('變數 1 的說明').fill('KP 的名字');
    await expect(page.getByTestId('se-var-found')).toHaveCount(0);
    await expect(stage(page).locator('.tvar[data-v="KP"]')).toHaveText('守秘人');
    /* 不合規則的名稱：標紅＋狀態列 */
    await page.getByRole('button', { name: '新增變數' }).click();
    await expect(page.getByLabel('變數 2 的名稱')).toBeFocused();
    await page.keyboard.type('title');
    await page.keyboard.press('Tab');
    await expect(status(page)).toContainText('名稱只能用英數字');
    await expect(page.getByLabel('變數 2 的名稱')).toHaveAttribute('aria-invalid', 'true');
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: '刪除變數「title」' }).click();
    await expect(page.getByLabel('變數 2 的名稱')).toHaveCount(0);
    /* Ctrl＋Y 仍是重做（D1） */
    await page.keyboard.press('Control+z');
    await expect(page.getByLabel('變數 2 的名稱')).toHaveValue('title');
    await page.waitForTimeout(100);
    await page.keyboard.press('Control+y');
    await expect(page.getByLabel('變數 2 的名稱')).toHaveCount(0);
    /* 存檔：專案檔版本 2、變數與兩種書式 */
    const { bytes } = await download(page, () => saveJson(page));
    const saved = JSON.parse(bytes.toString('utf8'));
    expect(saved.version).toBe(2);
    expect(saved.data.vars).toEqual([{ n: 'KP', def: '守秘人', note: 'KP 的名字' }]);
    const hos = saved.data.blocks.filter((b: TestBlock) => b.type === 'handout');
    expect(hos.map((b: { ho: unknown }) => b.ho)).toEqual([
      { no: 'HO1', ttl: '古書店的常客' },
      { no: 'HO2', ttl: '' },
    ]);
    /* 列印：預設值、一般的文字顏色（D7） */
    await page.getByRole('button', { name: '列印 / PDF' }).click();
    await page
      .getByRole('dialog', { name: '列印 / PDF' })
      .getByRole('button', { name: '列印', exact: true })
      .click();
    const pf = page.frameLocator('iframe[data-paged-print]');
    await expect(pf.locator('.t-handout').first()).toContainText('你是HO1，古書店的常客。');
    expect(await pf.locator('body').textContent()).not.toContain('{HO1}');
    expect(
      await pf
        .locator('.t-handout .tvar')
        .first()
        .evaluate((el) => [
          getComputedStyle(el).color === getComputedStyle(el.parentElement as Element).color,
          getComputedStyle(el).borderBottomStyle,
        ]),
    ).toEqual([true, 'none']);
    /* 匯出 HTML */
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '匯出', exact: true }).click();
    const dlg = page.getByRole('dialog', { name: '匯出閱覽用 HTML' });
    const { bytes: hb } = await download(page, () =>
      dlg.getByRole('button', { name: '匯出', exact: true }).click(),
    );
    const html = hb.toString('utf8');
    const url = `${baseURL}/__se-export/view.html`;
    await context.route(url, (r) =>
      r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
    );
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL });
    const view = await context.newPage();
    const verr: string[] = [];
    view.on('pageerror', (e) => verr.push(e.message));
    await routeExternal(view);
    await view.goto(url);
    const clip = () => view.evaluate(() => navigator.clipboard.readText());
    /* 登場人物欄 */
    const vx = view.locator('#vx');
    await expect(vx.locator('h2')).toHaveText('登場人物（變數）');
    await expect(vx.locator('input')).toHaveCount(4);
    expect(
      await vx
        .locator('input')
        .evaluateAll((l) => l.map((x) => (x as HTMLInputElement).placeholder)),
    ).toEqual(['HO1', 'HO2', 'HO3', '守秘人']);
    /* 點一下情報區塊：內文（注音只留本文字、變數是預設值）；提示 1.4 秒 */
    const vinfo = view.locator('#doc .t-info').first();
    await vinfo.click();
    await expect.poll(clip).toBe('古書的扉頁寫著「給HO1」。\n- 守秘人正看著你');
    await expect(view.locator('#cpToast')).toHaveText('已複製內文');
    await expect(view.locator('#cpToast')).toHaveClass(/on/);
    await expect(view.locator('#cpToast')).not.toHaveClass(/on/, { timeout: 3000 });
    /* 填 PC 名：全文替換、目錄也一樣、複製的文字也換 */
    await vx.locator('input[data-v="HO1"]').fill('佐藤千景');
    await expect(view.locator('#doc .tvar[data-v="HO1"]').first()).toHaveText('佐藤千景');
    expect(
      await view
        .locator('#doc .tvar[data-v="HO1"]')
        .evaluateAll((l) => l.map((x) => x.textContent)),
    ).toEqual(['佐藤千景', '佐藤千景', '佐藤千景']);
    await expect(view.locator('#doc .tvar.unset[data-v="HO1"]')).toHaveCount(0);
    await expect(view.locator('#doc .tvar.unset[data-v="KP"]')).toHaveText('守秘人');
    await view.locator('#doc .t-handout').first().click();
    await expect.poll(clip).toBe('你是佐藤千景，古書店的常客。');
    await view.locator('#tocMask').click();
    await expect(view.locator('#nav .nvt').nth(1)).toHaveText('導入：佐藤千景');
    /* 鍵盤：Tab 到框上按 Enter（D5） */
    await view.locator('#doc .t-info').nth(1).focus();
    await view.keyboard.press('Enter');
    await expect.poll(clip).toBe('寫給HO3的信');
    /* 記在瀏覽器（D4）；重新開頁照樣替換 */
    expect(
      await view.evaluate(() =>
        localStorage.getItem('trpg-toolkit:scenario-editor:vars:未命名的劇本'),
      ),
    ).toBe('{"HO1":"佐藤千景"}');
    await view.reload();
    await expect(view.locator('#vx input[data-v="HO1"]')).toHaveValue('佐藤千景');
    await expect(view.locator('#doc .t-h1 .tvar')).toHaveText('佐藤千景');
    await view.locator('#doc .t-info').first().click();
    await expect.poll(clip).toBe('古書的扉頁寫著「給佐藤千景」。\n- 守秘人正看著你');
    expect(verr).toEqual([]);
    await view.close();
    expect(errors).toEqual([]);
  });

  test('讀入原作 v3.9.0 的原稿：情報區塊、手冊、變數（F260）；複製手冊時換新的編號（D3）', async ({
    page,
  }) => {
    const errors = await open(page);
    const up = JSON.parse(readFileSync(UPSTREAM.pathname, 'utf8'));
    await loadDoc(page, up);
    await expect(stage(page).locator('.t-info')).toHaveCount(3);
    await expect(stage(page).locator('.t-handout')).toHaveCount(2);
    expect(await stage(page).locator('.t-info > .blb').allTextContents()).toEqual([
      '情報',
      '情報：信',
    ]);
    await expect(stage(page).locator('.t-handout .ho-n')).toHaveText(['HO1', 'HO2']);
    await expect(stage(page).locator('.t-handout .ho-t')).toHaveText('古書店的常客');
    await expect(stage(page).locator('.t-desc')).toContainText(
      'HO1與HO2走進大廳。HO3還沒到。守秘人點了點頭，{SAN}與{場所}照原樣。',
    );
    await page.getByRole('tab', { name: '文件' }).click();
    await expect(page.getByLabel('變數 1 的名稱')).toHaveValue('KP');
    await expect(page.getByLabel('變數 2 的名稱')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('se-var-found').getByRole('button')).toHaveText([
      '＋ {SAN}',
      '＋ {場所}',
    ]);
    /* 複製手冊：HO1 的副本是 HO3 */
    await page.getByRole('tab', { name: '書寫' }).click();
    await source(page).locator('[data-label]').filter({ hasText: 'HO1' }).first().click();
    await page.getByRole('button', { name: '複製段落（放在下方）' }).click();
    await expect(stage(page).locator('.t-handout .ho-n')).toHaveText(['HO1', 'HO3', 'HO2']);
    await page.waitForTimeout(800);
    await page.keyboard.press('Control+z');
    await expect(stage(page).locator('.t-handout .ho-n')).toHaveText(['HO1', 'HO2']);
    /* 存檔：內容與原作的原稿相同（變數、標題語、編號、題名、內文） */
    const d = await savedDoc(page);
    const saved = d as unknown as { vars: unknown; blocks: TestBlock[] };
    expect(saved.vars).toEqual(up.vars);
    expect(saved.blocks.map((b) => [b.type, b.text, b.lb ?? null, b.ho ?? null])).toEqual(
      up.blocks.map((b: TestBlock) => [b.type, b.text, b.lb ?? null, b.ho ?? null]),
    );
    expect(errors).toEqual([]);
  });

  test('深色底上的變數看得清楚：標題 1、彈出視窗按鈕（含滑鼠移上去）、舊式彈出視窗的標題（7.3、F258）', async ({
    page,
    context,
    baseURL,
  }) => {
    const errors = await open(page);
    await loadDoc(
      page,
      mkDoc('對比', [
        blk('h', 'h1', '第一章 {HO1}的委託'),
        blk('p', 'popup', '', {
          pop: { label: '{HO2}的手記', body: '', only: false, blocks: [blk('pd', 'desc', '內容')] },
        }),
        blk('q', 'popup', '', {
          pop: { label: '舊式', body: '# {HO1}的標題\n內文', only: false },
        }),
      ]),
    );
    /** 變數的字色對它所在的底色（往上找第一個不透明的底色） */
    const measure = (loc: ReturnType<Page['locator']>) =>
      loc.evaluate((v) => {
        const lum = (c: string) => {
          const [r, g, b] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((x) => {
            const s = Number(x) / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        let el: Element | null = v;
        let bg = 'rgb(255, 255, 255)';
        while (el) {
          const c = getComputedStyle(el).backgroundColor;
          if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) {
            bg = c;
            break;
          }
          el = el.parentElement;
        }
        const fg = getComputedStyle(v).color;
        const a = lum(fg);
        const b = lum(bg);
        return {
          ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          line: getComputedStyle(v).borderBottomStyle,
        };
      });
    /* 編輯畫面（還沒填值的淡色）：標題 1、彈出視窗按鈕、滑鼠移到按鈕上 */
    expect((await measure(stage(page).locator('.t-h1 .tvar'))).ratio).toBeGreaterThanOrEqual(4.5);
    const ebtn = stage(page).locator('button.pop-btn').first();
    expect((await measure(ebtn.locator('.tvar'))).ratio).toBeGreaterThanOrEqual(4.5);
    await ebtn.hover();
    expect((await measure(ebtn.locator('.tvar'))).ratio).toBeGreaterThanOrEqual(4.5);
    await page.mouse.move(0, 0);
    /* 列印：一般的文字顏色 */
    await page.getByRole('button', { name: '列印 / PDF' }).click();
    await page
      .getByRole('dialog', { name: '列印 / PDF' })
      .getByRole('button', { name: '列印', exact: true })
      .click();
    const pf = page.frameLocator('iframe[data-paged-print]');
    expect(
      await pf
        .locator('.t-h1 .tvar')
        .first()
        .evaluate((el) => [
          getComputedStyle(el).color === getComputedStyle(el.parentElement as Element).color,
          getComputedStyle(el).borderBottomStyle,
        ]),
    ).toEqual([true, 'none']);
    await page.keyboard.press('Escape');
    /* 匯出 HTML：填了值、還沒填、滑鼠移到按鈕上、舊式彈出視窗的標題 */
    await page.getByRole('button', { name: '匯出', exact: true }).click();
    const dlg = page.getByRole('dialog', { name: '匯出閱覽用 HTML' });
    const { bytes } = await download(page, () =>
      dlg.getByRole('button', { name: '匯出', exact: true }).click(),
    );
    const url = `${baseURL}/__se-export/contrast.html`;
    await context.route(url, (r) =>
      r.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: bytes.toString('utf8'),
      }),
    );
    const view = await context.newPage();
    await routeExternal(view);
    await view.goto(url);
    await view.locator('#vx input[data-v="HO1"]').fill('佐藤千景');
    await view.locator('#vx input[data-v="HO2"]').fill('林');
    const h1 = await measure(view.locator('#doc .t-h1 .tvar'));
    expect(h1.ratio).toBeGreaterThanOrEqual(4.5);
    expect(h1.line).not.toBe('none');
    const btn = view.locator('#doc button.pop-btn').first();
    const filled = await measure(btn.locator('.tvar'));
    expect(filled.ratio).toBeGreaterThanOrEqual(4.5);
    expect(filled.line).not.toBe('none');
    await btn.hover();
    expect((await measure(btn.locator('.tvar'))).ratio).toBeGreaterThanOrEqual(4.5);
    await view.locator('#vx input[data-v="HO2"]').fill('');
    await btn.hover();
    await expect(btn.locator('.tvar')).toHaveClass(/unset/);
    expect((await measure(btn.locator('.tvar'))).ratio).toBeGreaterThanOrEqual(4.5);
    await view.mouse.move(0, 0);
    expect((await measure(btn.locator('.tvar'))).ratio).toBeGreaterThanOrEqual(4.5);
    /* 淡色維持：還沒填的仍是淡褐色 */
    expect(await btn.locator('.tvar').evaluate((el) => getComputedStyle(el).color)).toBe(
      'rgb(154, 142, 116)',
    );
    await view.locator('#doc button.pop-btn').nth(1).click();
    const rh1 = await measure(view.locator('.fwin .fw-b .rh1 .tvar'));
    expect(rh1.ratio).toBeGreaterThanOrEqual(4.5);
    expect(rh1.line).not.toBe('none');
    await view.close();
    expect(errors).toEqual([]);
  });

  test('彈出視窗的編輯：選取的是彈出視窗本身時，書式按鈕加在內容的最後，不改彈出視窗（D9）', async ({
    page,
  }) => {
    const errors = await open(page);
    await page.locator('button[data-type="popup"]').first().click();
    await expect(page.getByTestId('se-block-panel')).toContainText('目前：彈出視窗');
    await page.getByTestId('se-block-panel').getByRole('button', { name: '開啟編輯' }).click();
    const dlg = page.getByTestId('se-popup-dialog');
    await expect(dlg).toBeVisible();
    const inner = () => dlg.locator('[data-label] span:first-child').allTextContents();
    expect(await inner()).toEqual(['描述文']);
    await dlg.locator('button[data-type="info"]').click();
    await expect(status(page)).toContainText('已新增「情報區塊」');
    expect(await inner()).toEqual(['描述文', '情報區塊']);
    await expect(dlg).toBeVisible();
    /* 再選彈出視窗本身：快捷鍵也一樣（手冊） */
    await page.getByRole('button', { name: '完成' }).click();
    await expect(dlg).toHaveCount(0);
    await source(page).locator('[data-label]').filter({ hasText: '彈出視窗' }).first().click();
    await page.getByTestId('se-block-panel').getByRole('button', { name: '開啟編輯' }).click();
    await expect(dlg).toBeVisible();
    await page.keyboard.press('Control+Shift+KeyY');
    await expect(status(page)).toContainText('已新增「手冊」');
    expect(await inner()).toEqual(['描述文', '情報區塊', 'HO1']);
    await page.getByRole('button', { name: '完成' }).click();
    /* 彈出視窗本身沒有被改掉 */
    await expect(stage(page).locator('button.pop-btn')).toHaveCount(1);
    await expect(stage(page).locator('.t-info, .t-handout, .t-proc')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('欄位還是錯的時候，狀態列的錯誤不被「已自動儲存」蓋掉（7.3、F253、F255）', async ({
    page,
  }) => {
    const errors = await open(page);
    const panel = page.getByTestId('se-block-panel');
    await page.keyboard.press('Control+Shift+KeyY');
    await expect(rowText(page, '手冊 HO1')).toBeFocused();
    await source(page).locator('[data-label]').filter({ hasText: 'HO1' }).click();
    await expect(panel).toContainText('目前：手冊');
    /* 改了題名之後 0.7 秒內打錯編號 */
    await panel.getByLabel('題名').fill('常客');
    const no = panel.getByTestId('se-ho-no');
    await no.fill('page');
    await expect(status(page)).toContainText('名稱只能用英數字');
    await page.waitForTimeout(1500);
    await expect(status(page)).toContainText('名稱只能用英數字');
    await expect(stage(page).locator('.t-handout .ho-t')).toHaveText('常客');
    /* 改對之後照常 */
    await no.fill('PC1');
    await expect(stage(page).locator('.t-handout .ho-n')).toHaveText('PC1');
    await expect(status(page)).toContainText('已自動儲存', { timeout: 3000 });
    /* 變數的名稱：不合規則的名稱離開欄位後，錯誤一直在 */
    await page.getByRole('tab', { name: '文件' }).click();
    await page.getByRole('button', { name: '新增變數' }).click();
    await expect(page.getByLabel('變數 1 的名稱')).toBeFocused();
    await page.keyboard.type('total');
    await page.keyboard.press('Tab');
    await expect(status(page)).toContainText('名稱只能用英數字');
    await page.waitForTimeout(1500);
    await expect(status(page)).toContainText('名稱只能用英數字');
    /* 改對之後照常 */
    await page.getByLabel('變數 1 的名稱').fill('KP');
    await expect(status(page)).toContainText('已自動儲存', { timeout: 3000 });
    expect(errors).toEqual([]);
  });

  test('390 寬沒有橫向捲動', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    await noHorizontalScroll(page);
    await openSample(page);
    await noHorizontalScroll(page);
  });

  for (const width of [1280, 390]) {
    test(`視覺基準 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await page.mouse.move(0, 0);
      await expect(status(page)).toContainText('已開啟');
      await page.evaluate(() => {
        const s = document.querySelector('[data-testid="se-status"]');
        if (s) s.textContent = '';
      });
      await expect(page).toHaveScreenshot(`scenario-editor-${width}.png`, {
        fullPage: width !== 390,
      });
    });
  }
});
