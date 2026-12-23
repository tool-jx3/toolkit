/**
 * 介面質感第四批（2026-12-13；紀錄 docs/refactor/internal/2026-12-ui-polish.md）：選填的新元件與試用的工具。
 * - Section 的 summary（收起來時標題列右邊的目前的值）：元件展示頁、vhs-frame、character-select；
 * - Tabs 的步驟號碼與 Stepper 的三種狀態：元件展示頁、era-map-puzzle、character-select、obs-tachie、plot-deck；
 * - 頁首的「匯出」捷徑（ExportPanel 的 headerShortcut）：元件展示頁、magic-circle、geo-bloom、loading-maker——頁首不變高；
 * - StatGrid：元件展示頁、world-map、cross-section；
 * - 開頁的範本畫面（TemplateStart＋createStartScreen）：magic-circle、geo-bloom 的第一次造訪、有存檔、清空之後；
 * - 沒有像素尺寸的檔（格式的 sized: false）：元件展示頁、era-map-puzzle 的 GM 台本（TXT）；
 * - 窄畫面 390／360／320 × 深淺色。
 */
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

const C = {
  dark: {
    accent: 'rgb(140, 184, 234)',
    success: 'rgb(127, 207, 154)',
    muted: 'rgb(163, 172, 184)',
  },
  light: { accent: 'rgb(29, 87, 150)', success: 'rgb(27, 109, 61)', muted: 'rgb(82, 91, 102)' },
} as const;

/** 每一頁的錯誤；Google Fonts 改成空樣式（離線也能跑） */
async function open(page: Page, id: string, heading: string) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(url(id));
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  return errors;
}

/** 開頁的範本畫面先記成「已經開始」（只測別的東西時） */
async function started(page: Page, id: string) {
  await page.addInitScript((k) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, '{"started":true}');
  }, `trpg-toolkit:start:${id}`);
}

const frames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

const css = (loc: Locator, prop: string) =>
  loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

/**
 * 頁首高度＝改版前的頁首（沒有「匯出」捷徑、自動儲存是一行字）時的高度。
 * 用注入的樣式模擬改版前（不靠元件自己的 data-fit、data-compact），同一個時間點量兩次。
 */
const BEFORE = `[data-export-shortcut]{display:none!important}
header [role=status]{padding:0!important;border:0!important;background:none!important;gap:0!important;border-radius:0!important}
header [role=status]>[aria-hidden]{display:none!important}`;
async function headerVsBefore(page: Page) {
  return page.getByRole('banner').evaluate((h, s) => {
    const height = h.getBoundingClientRect().height;
    const style = document.createElement('style');
    style.textContent = s;
    document.head.append(style);
    const before = h.getBoundingClientRect().height;
    style.remove();
    return { height, before };
  }, BEFORE);
}

async function noHorizontalScroll(page: Page, label = '') {
  const w = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(w.scroll, `${label}：沒有橫向捲動`).toBeLessThanOrEqual(w.client);
}

/** 區塊標題的按鈕（可以收合的；同名的別的按鈕不算） */
const sectionButton = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).and(page.locator('[aria-expanded]'));

for (const scheme of ['dark', 'light'] as const) {
  test.describe(scheme === 'dark' ? '深色' : '淺色', () => {
    test.use({ colorScheme: scheme });
    const T = C[scheme];

    test('元件展示頁：Section 的 summary——收起來時顯示、展開時不顯示；名稱照舊是標題，全文在描述與滑鼠提示；標題不截斷、標題列不變高', async ({
      page,
    }) => {
      const errors = await open(page, '_gallery', '元件展示');
      await page.getByRole('tab', { name: '對話框' }).click();
      const demo = page.getByTestId('gallery-polish4');
      const canvas = demo.getByRole('button', { name: '畫布', exact: true });
      const chars = demo.getByRole('button', { name: '角色', exact: true });
      const long = demo.getByRole('button', { name: '字幕的樣子', exact: true });
      await expect(chars).toHaveAccessibleDescription('3 個角色');
      await expect(canvas).toHaveAccessibleDescription('1280 × 720 px');
      await expect(long).toHaveAccessibleDescription(
        '思源宋體、粗體、白字黑框 4 px、陰影、淡入 0.4 秒',
      );
      const sum = chars.locator('[data-section-summary]');
      await expect(sum).toHaveText('3 個角色');
      await expect(sum).toHaveAttribute('aria-hidden', 'true');
      expect(await css(sum, 'color')).toBe(T.muted);
      expect(await css(sum, 'font-variant-numeric')).toBe('tabular-nums');
      expect(await css(sum, 'font-size')).toBe('12px');
      /* 長的截斷、滑鼠提示是全文；標題沒有截斷 */
      const longSum = long.locator('[data-section-summary]');
      await expect(longSum).toHaveAttribute(
        'title',
        '思源宋體、粗體、白字黑框 4 px、陰影、淡入 0.4 秒',
      );
      const m = await long.evaluate((b) => {
        const [title, summary] = [...b.querySelectorAll('span')].filter((s) => !s.closest('svg'));
        return {
          titleCut: title.scrollWidth > title.clientWidth,
          summaryCut: summary.scrollWidth > summary.clientWidth,
          rowHeight: b.getBoundingClientRect().height,
        };
      });
      expect(m.titleCut).toBe(false);
      expect(m.summaryCut).toBe(true);
      /* 標題列和沒有 summary 的區塊一樣高 */
      const plainRow = await demo
        .getByRole('button', { name: /區塊標題的目前的值/ })
        .evaluate((b) => b.getBoundingClientRect().height);
      expect(m.rowHeight).toBeCloseTo(plainRow, 0);
      /* 展開時不顯示、沒有描述 */
      await chars.click();
      await expect(chars).toHaveAttribute('aria-expanded', 'true');
      await expect(chars.locator('[data-section-summary]')).toHaveCount(0);
      await expect(chars).not.toHaveAttribute('aria-describedby', /.+/);
      await chars.click();
      await expect(chars).toHaveAccessibleDescription('3 個角色');
      expect(errors).toEqual([]);
    });

    test('元件展示頁：分頁的步驟號碼（目前的主色、其他灰色，名稱不含號碼）；Stepper 三種狀態都不是實心', async ({
      page,
    }) => {
      const errors = await open(page, '_gallery', '元件展示');
      await page.getByRole('tab', { name: '對話框' }).click();
      const list = page.getByRole('tablist', { name: '步驟分頁（示範）' });
      const tabs = list.getByRole('tab');
      await expect(tabs).toHaveText(['1出題', '2地點', '3地圖', '4故事']);
      await expect(list.getByRole('tab', { name: '地點', exact: true })).toBeVisible();
      const num = (i: number) => tabs.nth(i).locator('[data-step]');
      await expect(num(0)).toHaveAttribute('aria-hidden', 'true');
      expect(await css(num(0), 'color')).toBe(T.accent);
      expect(await css(num(0), 'border-top-color')).toBe(T.accent);
      expect(await css(num(1), 'color')).toBe(T.muted);
      expect(await css(num(0), 'background-color')).toBe('rgba(0, 0, 0, 0)');
      await tabs.nth(2).click();
      await expect.poll(() => css(num(2), 'color')).toBe(T.accent);
      expect(await css(num(0), 'color')).toBe(T.muted);
      /* Stepper：完成（綠勾、綠框）、目前（主色字、主色框）、還沒到（灰）；底色都不是實心主色／綠 */
      const stepper = page.getByRole('navigation', { name: '示範步驟' });
      const states = stepper.locator('[data-step-state]');
      await expect(states).toHaveCount(3);
      expect(
        await states.evaluateAll((els) => els.map((e) => e.getAttribute('data-step-state'))),
      ).toEqual(['done', 'current', 'todo']);
      await expect(states.nth(0).locator('svg')).toHaveCount(1);
      expect(await css(states.nth(0), 'border-top-color')).toBe(T.success);
      expect(await css(states.nth(1), 'color')).toBe(T.accent);
      expect(await css(states.nth(1), 'border-top-color')).toBe(T.accent);
      expect(await css(states.nth(2), 'color')).toBe(T.muted);
      for (let i = 0; i < 3; i++) {
        const bg = await css(states.nth(i), 'background-color');
        expect(bg).not.toBe(T.accent);
        expect(bg).not.toBe(T.success);
      }
      await expect(stepper.getByRole('button', { name: /出題/ })).toHaveAccessibleName(
        /出題.*（已完成）/,
      );
      expect(errors).toEqual([]);
    });

    test('元件展示頁：StatGrid 是 dl（標籤、等寬數字、單位）；沒有像素尺寸的檔（TXT、JSON）不顯示尺寸，PNG 照舊', async ({
      page,
    }) => {
      const errors = await open(page, '_gallery', '元件展示');
      await page.getByRole('tab', { name: '對話框' }).click();
      const demo = page.getByTestId('gallery-polish4');
      const dl = demo.locator('dl').first();
      await expect(dl.locator('dt')).toHaveText(['角色', '總長', '影格']);
      await expect(dl.locator('dd')).toHaveText(['3位', '8.2秒', '246']);
      expect(await css(dl.locator('dd').first(), 'font-variant-numeric')).toBe('tabular-nums');
      const panel = page.getByRole('region', { name: '匯出（示範）' });
      await expect(panel.getByText('尺寸', { exact: true })).toBeVisible();
      await panel.getByRole('radio', { name: 'TXT' }).click();
      /* 文字檔：沒有「尺寸」欄 */
      await expect(panel.getByText('尺寸', { exact: true })).toHaveCount(0);
      await panel.getByRole('button', { name: '匯出 TXT' }).click();
      const result = panel.getByTestId('export-result');
      await expect(result).toBeVisible();
      await expect(result.locator('dt')).toHaveText(['大小']);
      await expect(result.getByTestId('export-size')).toHaveAttribute('data-bytes', '38');
      const [dl1] = await Promise.all([
        page.waitForEvent('download'),
        result.getByRole('link', { name: '下載' }).click(),
      ]);
      expect(dl1.suggestedFilename()).toBe('示範.txt');
      expect(readFileSync((await dl1.path()) as string, 'utf8')).toBe(
        '第 1 場　開場\n第 2 場　調查\n',
      );
      await panel.getByRole('radio', { name: 'JSON' }).click();
      await panel.getByRole('button', { name: '匯出 JSON' }).click();
      await expect(result.locator('dt')).toHaveText(['大小']);
      /* 圖片照舊有尺寸 */
      await panel.getByRole('radio', { name: 'PNG' }).click();
      await panel.getByRole('button', { name: '匯出 PNG' }).click();
      await expect(result.locator('dt')).toHaveText(['大小', '尺寸']);
      await expect(result.locator('dd').nth(1)).toHaveText('64×36 px');
      expect(errors).toEqual([]);
    });

    test('元件展示頁：頁首的「匯出」捷徑——登記了才出現、不是實心、頁首不變高；按了捲到匯出區、焦點在第一個控制項', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      const errors = await open(page, '_gallery', '元件展示');
      await page.getByRole('tab', { name: '對話框' }).click();
      const header = page.getByRole('banner');
      const shortcut = header.getByRole('button', { name: '前往匯出區' });
      await expect(shortcut).toHaveCount(0);
      const before = await header.evaluate((h) => h.getBoundingClientRect().height);
      await page.getByRole('switch', { name: '在頁首放「匯出」捷徑' }).click();
      await expect(shortcut).toBeVisible();
      await expect(shortcut).toHaveAttribute('data-fit', 'full');
      await expect(shortcut).toHaveText('匯出');
      expect(await header.evaluate((h) => h.getBoundingClientRect().height)).toBeCloseTo(before, 0);
      expect(await css(shortcut, 'background-color')).not.toBe(T.accent);
      /* 匯出區在畫面外：按了捲進來，焦點在「格式」的目前選項 */
      const panel = page.getByRole('region', { name: '匯出（示範）' });
      await page.evaluate(() => window.scrollTo(0, 0));
      await shortcut.click();
      await expect(panel.getByRole('radio', { name: 'PNG' })).toBeFocused();
      await expect(panel).toBeInViewport({ ratio: 0.9 });
      /* 關掉登記就不見 */
      await page.getByRole('switch', { name: '在頁首放「匯出」捷徑' }).click();
      await expect(shortcut).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('元件展示頁：開頁的範本畫面 TemplateStart（問句、步驟路徑、上次的作業、範本卡、空白開始、開啟專案檔）', async ({
      page,
    }) => {
      const errors = await open(page, '_gallery', '元件展示');
      await page.getByRole('tab', { name: '範本' }).click();
      await page.getByRole('button', { name: '開頁的範本畫面 TemplateStart' }).click();
      const start = page.getByRole('region', { name: '要做什麼樣的判定演出？' });
      await expect(start.getByRole('heading', { level: 2 })).toHaveText('要做什麼樣的判定演出？');
      await expect(start.getByRole('list', { name: '步驟' }).getByRole('listitem')).toHaveText([
        '1選範本',
        '2調整文字與顏色',
        '3匯出',
      ]);
      await expect(start.getByText('（12/13 14:05 重設之前）')).toBeVisible();
      await expect(start.getByRole('list', { name: '範本' }).getByRole('button')).toHaveCount(3);
      await start.getByRole('button', { name: /大失敗/ }).click();
      await expect(
        page.getByRole('region', { name: /^通知/ }).getByText('選了範本「大失敗」'),
      ).toBeVisible();
      await expect(start.getByRole('button', { name: '空白開始' })).toBeVisible();
      await expect(start.getByRole('button', { name: '開啟專案檔…' })).toBeVisible();
      await page.getByRole('switch', { name: '有上次的作業' }).click();
      await expect(start.getByRole('button', { name: '回到上次的作業' })).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('元件展示頁的視覺基準：第四批的示範（深淺色）', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 2400 });
      await open(page, '_gallery', '元件展示');
      await page.getByRole('tab', { name: '對話框' }).click();
      await page.mouse.move(0, 0);
      await expect(page.getByTestId('gallery-polish4')).toHaveScreenshot(
        `gallery-polish4-${scheme}.png`,
      );
      await page.getByRole('tab', { name: '範本' }).click();
      await page.getByRole('button', { name: '開頁的範本畫面 TemplateStart' }).click();
      await page.mouse.move(0, 0);
      await expect(page.getByTestId('gallery-template-start')).toHaveScreenshot(
        `gallery-template-start-${scheme}.png`,
      );
    });

    /* ---------- 試用的工具 ---------- */

    test('vhs-frame：收起來的效果區塊顯示開關（關閉、格式、層數）', async ({ page }) => {
      const errors = await open(page, 'vhs-frame', '錄影帶畫面產生器');
      for (const name of ['映像管', '數位攝影', 'NTSC 訊號', 'Screen Loop'])
        await expect(sectionButton(page, name)).toHaveAccessibleDescription('關閉');
      const digital = sectionButton(page, '數位攝影');
      await digital.click();
      await page.getByRole('switch', { name: '先用數位攝影機拍' }).click();
      await digital.click();
      await expect(digital).toHaveAccessibleDescription('網路攝影機');
      const loop = sectionButton(page, 'Screen Loop');
      await loop.click();
      await page.getByRole('switch', { name: /攝影機拍電視/ }).click();
      await loop.click();
      await expect(loop).toHaveAccessibleDescription(/^\d+ 層$/);
      expect(errors).toEqual([]);
    });

    test('character-select：分頁的步驟號碼取代工具自己的編號；尺寸與總長的 summary', async ({
      page,
    }) => {
      const errors = await open(page, 'character-select', '選角畫面產生器');
      const tabs = page.getByRole('tablist', { name: '編輯步驟' }).getByRole('tab');
      await expect(tabs).toHaveText(['1角色', '2畫面樣式', '3選擇演出', '4匯出']);
      await expect(page.getByRole('tab', { name: '畫面樣式', exact: true })).toBeVisible();
      await page.getByRole('tab', { name: '畫面樣式', exact: true }).click();
      const layout = page.getByRole('button', { name: '畫面尺寸與角色排列', exact: true });
      await expect(layout).toHaveAccessibleDescription(/^\d+ × \d+ px$/);
      await expect(layout.locator('[data-section-summary]')).toHaveAttribute(
        'title',
        /^畫面 \d+ × \d+ px$/,
      );
      await page.getByRole('tab', { name: '選擇演出', exact: true }).click();
      await expect(
        page.getByRole('button', { name: '播放時間與速度', exact: true }),
      ).toHaveAccessibleDescription(/^總長 \d+\.\d\d 秒$/);
      expect(errors).toEqual([]);
    });

    test('era-map-puzzle：分頁的步驟號碼（名稱照舊）；GM 台本（TXT）在匯出區、沒有尺寸，內容和「GM 台本」區塊的下載逐位元組相同', async ({
      page,
    }) => {
      const errors = await open(page, 'era-map-puzzle', '雙時代地圖謎題');
      const tabs = page.getByRole('tablist', { name: '設定', exact: true }).getByRole('tab');
      await expect(tabs).toHaveText(['1出題', '2地點', '3地圖', '4故事']);
      await expect(page.getByRole('tab', { name: '地圖', exact: true })).toBeVisible();
      const panel = page.getByRole('region', { name: '匯出' });
      await expect(panel.getByRole('combobox', { name: '尺寸' })).toBeVisible();
      await panel.getByRole('combobox', { name: '格式' }).click();
      await page.getByRole('option', { name: 'GM 台本（TXT）', exact: true }).click();
      await expect(panel.getByRole('combobox', { name: '尺寸' })).toHaveCount(0);
      await panel.getByRole('button', { name: '匯出 GM 台本（TXT）' }).click();
      const result = panel.getByTestId('export-result');
      await expect(result).toBeVisible();
      await expect(result.locator('dt')).toHaveText(['大小', 'FILE 代碼', '答案']);
      const [a] = await Promise.all([
        page.waitForEvent('download'),
        result.getByRole('link', { name: '下載' }).click(),
      ]);
      await page.getByRole('button', { name: 'GM 台本', exact: true }).click();
      const [b] = await Promise.all([
        page.waitForEvent('download'),
        page.getByTestId('script-download').click(),
      ]);
      expect(a.suggestedFilename()).toBe(b.suggestedFilename());
      expect(readFileSync((await a.path()) as string)).toEqual(
        readFileSync((await b.path()) as string),
      );
      expect(errors).toEqual([]);
    });

    test('Stepper：obs-tachie 的號碼圓不是實心（目前的主色框、還沒到的灰框）；換步驟時跟著換', async ({
      page,
    }) => {
      /* plot-deck 的 Stepper 在做劇本的途中才出現，它自己的 e2e 走過那一段 */
      const errors = await open(page, 'obs-tachie', 'Discord 通話立繪產生器');
      const nav = page.getByRole('navigation', { name: /步驟/ });
      const states = nav.locator('[data-step-state]');
      await expect(states).toHaveCount(3);
      const cur = nav.locator('[data-step-state="current"]');
      await expect(cur).toHaveCount(1);
      expect(await css(cur, 'color')).toBe(T.accent);
      expect(await css(cur, 'background-color')).not.toBe(T.accent);
      const todo = nav.locator('[data-step-state="todo"]').first();
      expect(await css(todo, 'color')).toBe(T.muted);
      await nav.getByRole('button').nth(1).click();
      await expect(nav.locator('[data-step-state="done"]')).toHaveCount(1);
      expect(await css(nav.locator('[data-step-state="done"]'), 'border-top-color')).toBe(
        T.success,
      );
      expect(errors).toEqual([]);
    });

    test('StatGrid：world-map、cross-section 的統計是 dl（標籤、數字），testid 照舊', async ({
      page,
    }) => {
      let errors = await open(page, 'world-map', '世界地圖產生器');
      const wm = page.getByTestId('region-count');
      await expect(wm).toHaveText(/^\d+$/);
      expect(
        await wm.evaluate((e) => [e.tagName, e.parentElement?.parentElement?.tagName]),
      ).toEqual(['DD', 'DL']);
      await expect(page.getByTestId('object-count')).toHaveText(/^\d+$/);
      expect(errors).toEqual([]);
      errors = await open(page, 'cross-section', '斷面圖產生器');
      const floors = page.getByTestId('stat-floors');
      await expect(floors).toHaveText('4');
      expect(await floors.evaluate((e) => e.parentElement?.querySelector('dt')?.textContent)).toBe(
        '樓層',
      );
      expect(errors).toEqual([]);
    });
  });
}

/* ---------- 頁首的「匯出」捷徑：任何寬度頁首都不變高 ---------- */

test.describe('頁首的「匯出」捷徑不讓頁首變高', () => {
  const TOOLS = [
    ['magic-circle', '魔法陣製作器'],
    ['geo-bloom', '幾何花紋產生器'],
    ['loading-maker', '讀取動畫產生器'],
  ] as const;
  for (const [id, name] of TOOLS) {
    test(`${id}：1280／1024／800／700／640／390／360／320 px 頁首和沒有捷徑時一樣高；寬畫面是「圖示＋匯出」`, async ({
      page,
    }) => {
      await started(page, id);
      const errors = await open(page, id, name);
      /* 不顯示（data-fit=hidden）時不在無障礙樹裡，用屬性找 */
      const shortcut = page.locator('header [data-export-shortcut]');
      await expect(shortcut).toHaveAttribute('data-fit', /^(full|icon|hidden)$/);
      const fits: Record<number, string | null> = {};
      for (const width of [1280, 1024, 800, 700, 640, 390, 360, 320]) {
        await page.setViewportSize({ width, height: 800 });
        await frames(page);
        await frames(page);
        const m = await headerVsBefore(page);
        expect(m.height, `${width} px`).toBeCloseTo(m.before, 0);
        fits[width] = await shortcut.getAttribute('data-fit');
        await noHorizontalScroll(page, `${width} px`);
      }
      expect(fits[1280]).toBe('full');
      test.info().annotations.push({ type: 'data-fit', description: JSON.stringify(fits) });
      expect(errors).toEqual([]);
    });
  }

  for (const [id, name] of [
    ['loading-maker', '讀取動畫產生器'],
    ['geo-bloom', '幾何花紋產生器'],
  ] as const)
    for (const reduce of [false, true])
      test(`${id}：按了捲到匯出區、焦點在「格式」選中的那一項；${reduce ? '減少動態時一次到位' : '平滑捲動（捲動中取樣得到中間的位置）'}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
        await started(page, id);
        await page.setViewportSize({ width: 1280, height: 720 });
        const errors = await open(page, id, name);
        const panel = page.getByRole('region', { name: '匯出' });
        await expect(panel).not.toBeInViewport({ ratio: 1 });
        /* 按下去的同一個時間點與之後每一格：預覽欄（寬畫面固定在畫面上、自己捲動）與視窗的捲動位置 */
        const s = await page.evaluate(async () => {
          const pane = document.getElementById('tool-preview') as HTMLElement;
          const pos = () => pane.scrollTop + scrollY;
          const out = [pos()];
          (document.querySelector('[data-export-shortcut]') as HTMLElement).click();
          out.push(pos());
          for (let i = 0; i < 90; i++) {
            await new Promise((r) => requestAnimationFrame(r));
            out.push(pos());
          }
          return out;
        });
        const [start, afterClick] = s;
        const end = s[s.length - 1];
        expect(end).toBeGreaterThan(start + 50);
        if (reduce) {
          /* 一次到位：按下去的同一個時間點就是最後的位置 */
          expect(afterClick).toBe(end);
        } else {
          /* 平滑捲動：按下去時還沒到，中間取樣得到介於開頭與最後的位置 */
          expect(afterClick).toBeLessThan(end);
          expect(s.some((v) => v > start + 1 && v < end - 1)).toBe(true);
        }
        /* 匯出區的開頭在畫面裡（比畫面高的匯出區對齊開頭） */
        expect(
          await panel.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return r.top >= 0 && r.top < innerHeight - 40;
          }),
        ).toBe(true);
        await expect(panel.getByRole('radio', { checked: true })).toBeFocused();
        expect(errors).toEqual([]);
      });
});

/* ---------- 開頁的範本畫面 ---------- */

const START = {
  'magic-circle': {
    name: '魔法陣製作器',
    question: '要畫什麼樣的魔法陣？',
    template: /盧恩輪/,
    blank: '空白的畫布',
    reset: '新的空白魔法陣…',
    confirm: '建立',
    openConfirm: false,
  },
  'geo-bloom': {
    name: '幾何花紋產生器',
    question: '要畫什麼樣的花紋？',
    template: /星座/,
    blank: '用預設值開始',
    reset: /重設/,
    confirm: /重設/,
    openConfirm: true,
  },
} as const;

/** 作品的指紋：magic-circle 的元素數與名稱、geo-bloom 的種子與範本設定 */
const fingerprint = (page: Page, id: keyof typeof START) =>
  page.evaluate((tool) => {
    const raw = localStorage.getItem(`trpg-toolkit:${tool}`);
    if (!raw) return null;
    const d = JSON.parse(raw).state.data;
    return tool === 'magic-circle'
      ? `${d.document.name}:${d.elements.length}`
      : `${d.seed}:${d.background}:${d.maxDepth}`;
  }, id);

const startKey = (page: Page, id: string) =>
  page.evaluate((k) => localStorage.getItem(k), `trpg-toolkit:start:${id}`);

for (const id of ['magic-circle', 'geo-bloom'] as const) {
  const S = START[id];
  test.describe(`${id}：開頁的範本畫面`, () => {
    test('第一次造訪：預覽區是範本畫面（不是對話框）、頁首沒有匯出捷徑；選範本之後換成預覽、記住，重新整理不再出現', async ({
      page,
    }) => {
      const errors = await open(page, id, S.name);
      const start = page.getByRole('region', { name: S.question });
      await expect(start).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(start.getByRole('list', { name: '步驟' }).getByRole('listitem')).toHaveCount(3);
      await expect(start.getByRole('button', { name: S.blank })).toBeVisible();
      await expect(start.getByRole('button', { name: '開啟專案檔…' })).toBeVisible();
      await expect(start.getByRole('button', { name: '回到上次的作業' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: '前往匯出區' })).toHaveCount(0);
      await expect(page.getByRole('region', { name: '匯出' })).toHaveCount(0);
      expect(await startKey(page, id)).toBeNull();
      await start.getByRole('button', { name: S.template }).click();
      await expect(start).toHaveCount(0);
      await expect(page.getByRole('region', { name: '匯出' })).toBeVisible();
      await expect(page.getByRole('button', { name: '前往匯出區' })).toBeVisible();
      expect(await startKey(page, id)).toBe('{"started":true}');
      await page.reload();
      await expect(page.getByRole('heading', { level: 1, name: S.name })).toBeVisible();
      await expect(page.getByRole('region', { name: '匯出' })).toBeVisible();
      await expect(page.getByRole('region', { name: S.question })).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test(`第一次造訪：「${S.blank}」關掉範本畫面並記住`, async ({ page }) => {
      const errors = await open(page, id, S.name);
      await page
        .getByRole('region', { name: S.question })
        .getByRole('button', { name: S.blank })
        .click();
      await expect(page.getByRole('region', { name: '匯出' })).toBeVisible();
      await page.reload();
      await expect(page.getByRole('region', { name: '匯出' })).toBeVisible();
      await expect(page.getByRole('region', { name: S.question })).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('有存檔（改版前就在用的人，沒有開頁畫面的紀錄）：直接回到上次的作業，不顯示範本畫面', async ({
      page,
    }) => {
      const errors = await open(page, id, S.name);
      await page
        .getByRole('region', { name: S.question })
        .getByRole('button', { name: S.template })
        .click();
      await expect.poll(() => fingerprint(page, id)).not.toBeNull();
      const saved = await fingerprint(page, id);
      /* 開頁畫面的紀錄拿掉：只剩自動儲存 */
      await page.evaluate((k) => localStorage.removeItem(k), `trpg-toolkit:start:${id}`);
      await page.reload();
      await expect(page.getByRole('region', { name: '匯出' })).toBeVisible();
      await expect(page.getByRole('region', { name: S.question })).toHaveCount(0);
      expect(await fingerprint(page, id)).toBe(saved);
      expect(await startKey(page, id)).toBeNull();
      expect(errors).toEqual([]);
    });

    test('清空之後：範本畫面有「上次的作業」，重新整理也在；回到上次的作業換回原本的作品', async ({
      page,
    }) => {
      const errors = await open(page, id, S.name);
      await page
        .getByRole('region', { name: S.question })
        .getByRole('button', { name: S.template })
        .click();
      await expect.poll(() => fingerprint(page, id)).not.toBeNull();
      const work = await fingerprint(page, id);
      await page.getByRole('button', { name: '專案' }).click();
      await page.getByRole('menuitem', { name: S.reset }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: S.confirm }).click();
      const start = page.getByRole('region', { name: S.question });
      await expect(start).toBeVisible();
      await expect(page.getByRole('button', { name: '前往匯出區' })).toHaveCount(0);
      await expect.poll(() => fingerprint(page, id)).not.toBe(work);
      const rec = JSON.parse((await startKey(page, id)) as string);
      expect(rec.started).toBe(false);
      expect(typeof rec.previous.savedAt).toBe('number');
      await page.reload();
      await expect(start).toBeVisible();
      await start.getByRole('button', { name: '回到上次的作業' }).click();
      await expect(start).toHaveCount(0);
      await expect.poll(() => fingerprint(page, id)).toBe(work);
      expect(await startKey(page, id)).toBe('{"started":true}');
      expect(errors).toEqual([]);
    });

    test('清空之後在設定裡改東西也算開始（範本畫面關掉，上次的作業不再提供）', async ({ page }) => {
      const errors = await open(page, id, S.name);
      await page
        .getByRole('region', { name: S.question })
        .getByRole('button', { name: S.template })
        .click();
      await page.getByRole('button', { name: '專案' }).click();
      await page.getByRole('menuitem', { name: S.reset }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: S.confirm }).click();
      await expect(page.getByRole('region', { name: S.question })).toBeVisible();
      /* 設定欄的一個開關 */
      if (id === 'geo-bloom') {
        const depth = page.getByRole('spinbutton', { name: '最大深度（代）', exact: true });
        await depth.fill('7');
        await depth.press('Enter');
      } else {
        await page.getByRole('tab', { name: '畫布', exact: true }).click();
        await page.getByRole('switch', { name: '透明背景', exact: true }).click();
      }
      await expect(page.getByRole('region', { name: S.question })).toHaveCount(0);
      await expect(page.getByRole('region', { name: '匯出' })).toBeVisible();
      expect(await startKey(page, id)).toBe('{"started":true}');
      expect(errors).toEqual([]);
    });

    test('範本畫面的「開啟專案檔…」和選單的一樣（選檔、讀檔、通知），開了就換成預覽', async ({
      page,
    }) => {
      const errors = await open(page, id, S.name);
      const start = page.getByRole('region', { name: S.question });
      await start.getByRole('button', { name: S.template }).click();
      await expect.poll(() => fingerprint(page, id)).not.toBeNull();
      const work = await fingerprint(page, id);
      /* 存成專案檔 */
      await page.getByRole('button', { name: '專案' }).click();
      const [saved] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('menuitem', { name: /存成專案檔/ }).click(),
      ]);
      const file = (await saved.path()) as string;
      await page.getByRole('button', { name: '專案' }).click();
      await page.getByRole('menuitem', { name: S.reset }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: S.confirm }).click();
      await expect(start).toBeVisible();
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        start.getByRole('button', { name: '開啟專案檔…' }).click(),
      ]);
      await chooser.setFiles(file);
      /* 開啟前的確認照工具自己的設定（geo-bloom 問、magic-circle 不問） */
      if (S.openConfirm)
        await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
      await expect(start).toHaveCount(0);
      await expect.poll(() => fingerprint(page, id)).toBe(work);
      expect(errors).toEqual([]);
    });
  });
}

/* ---------- 窄畫面 ---------- */

test.describe('窄畫面：試用的工具沒有橫向捲動、頁首不比改版前高', () => {
  const PAGES = [
    ['_gallery', '元件展示'],
    ['vhs-frame', '錄影帶畫面產生器'],
    ['character-select', '選角畫面產生器'],
    ['era-map-puzzle', '雙時代地圖謎題'],
    ['magic-circle', '魔法陣製作器'],
    ['geo-bloom', '幾何花紋產生器'],
    ['loading-maker', '讀取動畫產生器'],
    ['cross-section', '斷面圖產生器'],
    ['obs-tachie', 'Discord 通話立繪產生器'],
  ] as const;
  for (const scheme of ['dark', 'light'] as const)
    for (const width of [390, 360, 320]) {
      test(`${width} px・${scheme === 'dark' ? '深色' : '淺色'}`, async ({ page }) => {
        test.setTimeout(180_000);
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 800 });
        for (const [id, name] of PAGES) {
          const errors = await open(page, id, name);
          await frames(page);
          await noHorizontalScroll(page, id);
          const m = await headerVsBefore(page);
          expect(m.height, `${id}：頁首`).toBeCloseTo(m.before, 0);
          /* 頁首的按鈕都在畫面裡 */
          const out = await page.getByRole('banner').evaluate((h) =>
            [...h.querySelectorAll('button')]
              .filter((b) => b.getClientRects().length)
              .filter((b) => {
                const r = b.getBoundingClientRect();
                return r.left < -0.5 || r.right > innerWidth + 0.5;
              })
              .map((b) => b.getAttribute('aria-label') ?? b.textContent),
          );
          expect(out, `${id}：頁首的按鈕`).toEqual([]);
          /* 開頁的範本畫面在窄畫面也不溢出 */
          const start = page.locator('[data-template-start]');
          /* 第一次造訪的 magic-circle、geo-bloom 一定有範本畫面（步驟在窄畫面會換行，見下面） */
          if (id === 'magic-circle' || id === 'geo-bloom') await expect(start).toHaveCount(1);
          if (await start.count()) {
            expect(await start.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
            /* 步驟換行時，行首那一項的「›」在清單外面（被裁掉）；同一行的「›」在清單裡、在前一項與這一項之間 */
            const seps = await start.getByRole('list', { name: '步驟' }).evaluate((ol) => {
              const box = ol.getBoundingClientRect();
              const items = [...ol.children] as HTMLElement[];
              return items.slice(1).map((li, i) => {
                const prev = items[i].getBoundingClientRect();
                const cur = li.getBoundingClientRect();
                const s = li.querySelector('[data-step-separator]')?.getBoundingClientRect();
                const lineStart = cur.top > prev.top + 1;
                return lineStart
                  ? (s?.right ?? 0) <= box.left + 0.5
                  : !!s &&
                      s.left >= prev.right - 0.5 &&
                      s.right <= cur.left + 0.5 &&
                      s.left >= box.left;
              });
            });
            expect(seps, `${id}：步驟的「›」`).not.toContain(false);
          }
          expect(errors, id).toEqual([]);
        }
      });
    }
});
