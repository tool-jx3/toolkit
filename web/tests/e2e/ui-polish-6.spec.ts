/**
 * 介面質感第六批（2026-12-14；紀錄 docs/refactor/internal/2026-12-ui-polish.md 第六批）：第四批的選填元件推廣到建議的工具。
 * - 頁首的「匯出」捷徑（ExportPanel 的 headerShortcut）：prose-card、scene-transition、floria-veins、vhs-frame、map-fx、screenshot-fx、
 *   bg-motion（兩種模式）——頁首不比改版前高、按了捲到匯出區、焦點在匯出區的第一個控制項；prose-card 的窄畫面只有「預覽」時有，
 *   map-fx 的「進階 3D」分頁指到 3D 的匯出區；
 * - 區塊標題的值（Section 的 summary）：map-editor 的「陰影」「這張地圖」、scenario-timeline 的「分頁（PNG）」；
 * - StatGrid：room-zip 的首頁、session-log 的統計（數字照舊從 0 跑到終值）；
 * - 改到的 11 個工具 × 1280／390／360／320 × 深淺色：沒有橫向捲動、頁首不比改版前高、頁首的按鈕都在畫面裡。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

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
  /* includeHidden：map-editor 沒有地圖時一開頁就打開「新增地圖」對話框（頁面其他部分在無障礙樹外） */
  await expect(
    page.getByRole('heading', { level: 1, name: heading, includeHidden: true }),
  ).toBeVisible();
  return errors;
}

/** map-editor 的清單頁：等清單讀完，自動打開的「新增地圖」對話框關掉 */
async function closeNewMapDialog(page: Page) {
  await expect(page.getByTestId('map-list').getByText('讀取中…')).toHaveCount(0);
  const dlg = page.getByTestId('new-map-dialog');
  if (await dlg.isVisible()) {
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
  }
}

const frames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/**
 * 頁首高度＝改版前的頁首（沒有「匯出」捷徑、自動儲存是一行字）時的高度。
 * 用注入的樣式模擬改版前（不靠元件自己的 data-fit、data-compact），同一個時間點量兩次（同第四批 ui-polish-4）。
 */
const BEFORE = `[data-export-shortcut]{display:none!important}
header [role=status]{padding:0!important;border:0!important;background:none!important;gap:0!important;border-radius:0!important}
header [role=status]>[aria-hidden]{display:none!important}`;
async function headerVsBefore(page: Page) {
  return page.getByRole('banner', { includeHidden: true }).evaluate((h, s) => {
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

/** 頁首裡跑出畫面的按鈕（名稱） */
const headerButtonsOutside = (page: Page) =>
  page.getByRole('banner', { includeHidden: true }).evaluate((h) =>
    [...h.querySelectorAll('button')]
      .filter((b) => b.getClientRects().length)
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return r.left < -0.5 || r.right > innerWidth + 0.5;
      })
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );

/** 改一個設定（設定欄第一個沒選的選項；skip 個跳過），有自動儲存膠囊的工具等到「已自動儲存」 */
async function changeSetting(page: Page, skip = 0) {
  await page
    .locator('aside[aria-label="設定"] [role=radio][aria-checked=false]:not([disabled])')
    .nth(skip)
    .click();
  const pill = page.locator('header [role=status][data-tone]');
  if (await pill.count()) await expect(pill).toContainText('已自動儲存');
}

/* ---------- 頁首的「匯出」捷徑 ---------- */

interface ShortcutTool {
  id: string;
  name: string;
  /** 匯出區的標題（區塊的名稱） */
  panel: string;
  /** 改設定時跳過幾個選項（bg-motion 的第一個是模式） */
  skip?: number;
  /** 先切到別的模式（bg-motion 的「圖片切換」） */
  mode?: string;
  label: string;
}

const SHORTCUT: ShortcutTool[] = [
  { id: 'prose-card', name: '短文圖片產生器', panel: '下載', label: 'prose-card' },
  { id: 'scene-transition', name: '場景轉換素材產生器', panel: '匯出', label: 'scene-transition' },
  {
    id: 'floria-veins',
    name: '魔法脈繪製工具（翠緑のフローリア）',
    panel: '匯出 PNG',
    label: 'floria-veins',
  },
  { id: 'vhs-frame', name: '錄影帶畫面產生器', panel: '匯出', label: 'vhs-frame' },
  { id: 'map-fx', name: '地圖演出產生器', panel: '匯出', label: 'map-fx' },
  { id: 'screenshot-fx', name: '截圖演出產生器', panel: '匯出', label: 'screenshot-fx' },
  { id: 'bg-motion', name: '動態背景產生器', panel: '匯出', skip: 1, label: 'bg-motion' },
  {
    id: 'bg-motion',
    name: '動態背景產生器',
    panel: '匯出',
    mode: '圖片切換',
    skip: 1,
    label: 'bg-motion（圖片切換）',
  },
];

async function openShortcutTool(page: Page, t: ShortcutTool) {
  const errors = await open(page, t.id, t.name);
  if (t.mode) await page.getByRole('radio', { name: t.mode }).click();
  return errors;
}

test.describe('頁首的「匯出」捷徑：頁首不比改版前高', () => {
  for (const t of SHORTCUT) {
    test(`${t.label}：改過設定後 1280／1024／800／700／640／390／360／320 px 頁首和沒有捷徑時一樣高；寬畫面是「圖示＋匯出」`, async ({
      page,
    }) => {
      const errors = await openShortcutTool(page, t);
      await changeSetting(page, t.skip);
      /* 不顯示（data-fit=hidden）時不在無障礙樹裡，用屬性找 */
      const shortcut = page.locator('header [data-export-shortcut]');
      const fits: Record<number, string | null> = {};
      for (const width of [1280, 1024, 800, 700, 640, 390, 360, 320]) {
        await page.setViewportSize({ width, height: 800 });
        await frames(page);
        await frames(page);
        const m = await headerVsBefore(page);
        expect(m.height, `${width} px`).toBeCloseTo(m.before, 0);
        /* prose-card 的窄畫面（< 1024 px）在「編輯」：匯出區藏起來，沒有捷徑 */
        if (t.id === 'prose-card' && width < 1024) await expect(shortcut).toHaveCount(0);
        else await expect(shortcut).toHaveAttribute('data-fit', /^(full|icon|hidden)$/);
        fits[width] = (await shortcut.count()) ? await shortcut.getAttribute('data-fit') : null;
        await noHorizontalScroll(page, `${width} px`);
        expect(await headerButtonsOutside(page), `${width} px：頁首的按鈕`).toEqual([]);
      }
      expect(fits[1280]).toBe('full');
      test.info().annotations.push({ type: 'data-fit', description: JSON.stringify(fits) });
      expect(errors).toEqual([]);
    });
  }
});

test.describe('頁首的「匯出」捷徑：按了捲到匯出區、焦點在第一個控制項', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } });
  for (const t of SHORTCUT) {
    test(`${t.label}：名稱「前往匯出區」、不是實心主色；按了匯出區的開頭在畫面裡、焦點在匯出區裡`, async ({
      page,
    }) => {
      const errors = await openShortcutTool(page, t);
      const panel = page.getByRole('region', { name: t.panel, exact: true });
      await expect(panel).toHaveCount(1);
      await expect(panel).not.toBeInViewport({ ratio: 1 });
      const button = page.getByRole('banner').getByRole('button', { name: '前往匯出區' });
      await expect(button).toHaveText('匯出');
      await expect(button).toHaveAttribute('data-fit', 'full');
      await expect(button).not.toHaveClass(/bg-accent(\s|$)/);
      await button.click();
      expect(
        await panel.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.top < innerHeight - 40;
        }),
      ).toBe(true);
      /* 焦點：匯出區裡第一個可以用 Tab 到的控制項；是選項組時是選中的那一項 */
      const focus = await panel.evaluate((el) => {
        const a = document.activeElement as HTMLElement | null;
        return {
          inside: !!a && el.contains(a),
          role: a?.getAttribute('role') ?? a?.tagName ?? '',
          checked: a?.getAttribute('aria-checked') ?? null,
        };
      });
      expect(focus.inside).toBe(true);
      if (focus.role === 'radio') expect(focus.checked).toBe('true');
      expect(errors).toEqual([]);
    });
  }

  test('prose-card：窄畫面「編輯」時沒有捷徑（匯出區藏起來）；「預覽」時有，按了捲到「下載」', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 720 });
    const errors = await open(page, 'prose-card', '短文圖片產生器');
    const shortcut = page.locator('header [data-export-shortcut]');
    await expect(shortcut).toHaveCount(0);
    const bar = page.getByTestId('mobile-bar');
    await bar.getByRole('button', { name: '預覽' }).click();
    await expect(shortcut).toHaveCount(1);
    const panel = page.getByRole('region', { name: '下載', exact: true });
    await expect(panel).not.toBeInViewport({ ratio: 1 });
    await shortcut.click();
    expect(
      await panel.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.top < innerHeight - 40;
      }),
    ).toBe(true);
    expect(await panel.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    /* 「匯出 PNG」不躲在底部固定的切換列底下 */
    const exportButton = await panel.getByRole('button', { name: /^匯出 PNG/ }).boundingBox();
    const barBox = await bar.boundingBox();
    expect((exportButton?.y ?? 0) + (exportButton?.height ?? 0)).toBeLessThanOrEqual(
      barBox?.y ?? 0,
    );
    /* 回到「編輯」：捷徑拿掉；寬畫面兩欄都在，又出現 */
    await bar.getByRole('button', { name: '編輯' }).click();
    await expect(shortcut).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(shortcut).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('map-fx：「進階 3D」分頁時捷徑指到 3D 的匯出區；回到 2D 的分頁指到原本的匯出區（藏起來的 3D 匯出區不登記）', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = await open(page, 'map-fx', '地圖演出產生器');
    await page.getByTestId('empty-state').getByRole('button', { name: '示範演出' }).click();
    const shortcut = page.getByRole('banner').getByRole('button', { name: '前往匯出區' });
    const focusIn = () =>
      page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        return {
          walk: !!a?.closest('[data-testid="walk-preview"]'),
          visible: !!a && a.getClientRects().length > 0,
          region: a?.closest('section[aria-labelledby]')?.getAttribute('aria-labelledby') ?? null,
        };
      });
    await page.getByRole('tab', { name: '進階 3D' }).click();
    await expect(page.getByTestId('walk-canvas')).toBeVisible({ timeout: 60_000 });
    await shortcut.click();
    expect(await focusIn()).toMatchObject({ walk: true, visible: true });
    await page.getByRole('tab', { name: '地圖', exact: true }).click();
    await expect(page.getByTestId('walk-preview')).toHaveCount(0);
    await shortcut.click();
    const back = await focusIn();
    expect(back).toMatchObject({ walk: false, visible: true });
    expect(back.region).not.toBeNull();
    expect(errors).toEqual([]);
  });
});

/* ---------- 區塊標題的值（Section 的 summary） ---------- */

/** 收起來的區塊：summary 的字、aria-hidden、按鈕的描述；名稱照舊是標題（exact 找得到） */
async function expectSummary(button: Locator, text: string | RegExp) {
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  const s = button.locator('[data-section-summary]');
  await expect(s).toHaveText(text);
  await expect(s).toHaveAttribute('aria-hidden', 'true');
  await expect(button).toHaveAttribute('aria-describedby', (await s.getAttribute('id')) ?? '-');
  await expect(button).toHaveAccessibleDescription(text);
}

/** 窄畫面：標題沒有截斷、標題列和拿掉 summary 時一樣高（不換行） */
async function titleRowIntact(button: Locator) {
  return button.evaluate((b) => {
    const title = b.querySelector('span.truncate:not([data-section-summary])') as HTMLElement;
    const h = b.getBoundingClientRect().height;
    const s = b.querySelector('[data-section-summary]') as HTMLElement;
    s.style.display = 'none';
    const without = b.getBoundingClientRect().height;
    s.style.display = '';
    return { truncated: title.scrollWidth > title.clientWidth, h, without };
  });
}

test.describe('區塊標題的值', () => {
  test('map-editor：「陰影」收起來時寫「關閉」或模糊與偏移，展開時不寫；「這張地圖」寫網格的種類', async ({
    page,
  }) => {
    const errors = await open(page, 'map-editor', '地圖編輯器');
    const dlg = page.getByTestId('new-map-dialog');
    await closeNewMapDialog(page);
    await page.getByRole('button', { name: '新增地圖' }).click();
    await dlg.getByRole('radio', { name: '六角格' }).click();
    await page.getByRole('button', { name: '建立並開啟' }).click();
    await expect(page.getByTestId('map-editor')).toBeVisible();
    await page.locator('[data-testid="tool-rail"] [data-tool="rect"]').click();
    const side = page.getByTestId('side-panel');
    const shadow = side.getByRole('button', { name: '陰影', exact: true });
    await expectSummary(shadow, '關閉');
    await shadow.click();
    await expect(shadow).toHaveAttribute('aria-expanded', 'true');
    await expect(shadow.locator('[data-section-summary]')).toHaveCount(0);
    await expect(shadow).not.toHaveAttribute('aria-describedby');
    await side.getByRole('switch', { name: '加上陰影（一般圖形）' }).click();
    await shadow.click();
    await expectSummary(shadow, /^模糊 \d+・偏移 -?\d+, -?\d+$/);
    /* 值改了跟著變 */
    await shadow.click();
    const blur = side.getByRole('spinbutton', { name: '模糊' });
    await blur.fill('12');
    await blur.press('Enter');
    await shadow.click();
    await expectSummary(shadow, /^模糊 12・偏移 -?\d+, -?\d+$/);
    /* 這張地圖：網格的種類 */
    await page.getByRole('tab', { name: '地圖設定' }).click();
    const info = page
      .getByTestId('settings-panel')
      .getByRole('button', { name: '這張地圖', exact: true });
    await expectSummary(info, '六角格・平頂');
    /* 窄畫面：標題不截斷、標題列不變高 */
    await page.setViewportSize({ width: 320, height: 800 });
    await frames(page);
    const r = await titleRowIntact(info);
    expect(r.truncated).toBe(false);
    expect(r.h).toBeCloseTo(r.without, 0);
    await noHorizontalScroll(page, '320 px');
    expect(errors).toEqual([]);
  });

  test('scenario-timeline：「分頁（PNG）」收起來時寫「一張（不分頁）」或「A4 自動分頁・N 頁」（N 和說明的頁數相同）；格式是 SVG 時不寫頁數', async ({
    page,
  }) => {
    const errors = await open(page, 'scenario-timeline', '劇本時間表');
    await page.getByRole('tab', { name: '匯出', exact: true }).click();
    const tab = page.getByTestId('export-tab');
    const paging = tab.getByRole('button', { name: '分頁（PNG）', exact: true });
    await expectSummary(paging, '一張（不分頁）');
    await paging.click();
    const body = tab.getByTestId('export-paging');
    await body.getByRole('radio', { name: 'A4 自動分頁' }).click();
    /* 說明的頁數（「照時間切成 N 頁」或「一頁放得下」） */
    const hint = (await body.textContent()) ?? '';
    const n = /照時間切成 (\d+) 頁/.exec(hint)?.[1] ?? (/一頁放得下/.test(hint) ? '1' : null);
    expect(n).not.toBeNull();
    await paging.click();
    await expectSummary(paging, `A4 自動分頁・${n} 頁`);
    /* 格式是 SVG：展開時的說明寫「SVG 不分頁。」，收起來的值也不寫頁數；換回 PNG 又寫頁數 */
    const panel = page.getByRole('region', { name: '匯出圖片' });
    await panel.getByRole('radio', { name: /SVG/ }).click();
    await expectSummary(paging, 'A4 自動分頁（SVG 不分頁）');
    await paging.click();
    await expect(body).toContainText('SVG 不分頁。');
    await paging.click();
    await panel.getByRole('radio', { name: /PNG/ }).click();
    await expectSummary(paging, `A4 自動分頁・${n} 頁`);
    await page.setViewportSize({ width: 320, height: 800 });
    await frames(page);
    const r = await titleRowIntact(paging);
    expect(r.truncated).toBe(false);
    expect(r.h).toBeCloseTo(r.without, 0);
    await noHorizontalScroll(page, '320 px');
    expect(errors).toEqual([]);
  });
});

/* ---------- StatGrid ---------- */

test.describe('StatGrid', () => {
  test('room-zip：首頁的統計是共用的 StatGrid（dl、6 格；寬畫面一排、窄畫面 3 格一排），testid 照舊', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const errors = await open(page, 'room-zip', '房間 ZIP 產生器');
    const grid = page.getByTestId('room-stats');
    expect(await grid.evaluate((el) => el.tagName)).toBe('DL');
    await expect(grid.locator('dt')).toHaveText([
      '素材',
      '場景',
      '共用標記',
      '螢幕面板',
      '立繪庫',
      '棋子',
    ]);
    await expect(grid.locator('dd')).toHaveText(['0', '0', '0', '0', '0', '0']);
    const rows = () =>
      grid.evaluate(
        (el) =>
          new Set([...el.children].map((c) => Math.round(c.getBoundingClientRect().top))).size,
      );
    expect(await rows()).toBe(1);
    await page.setViewportSize({ width: 390, height: 900 });
    await frames(page);
    expect(await rows()).toBe(2);
    await noHorizontalScroll(page, '390 px');
    /* 範例專案：數字跟著變 */
    await page.getByRole('button', { name: '載入範例專案' }).click();
    const confirm = page.getByRole('alertdialog');
    if (await confirm.isVisible().catch(() => false))
      await confirm.getByRole('button').last().click();
    await expect(page.getByTestId('project-name')).toHaveText('範例房間', { timeout: 30_000 });
    await expect(grid.locator('dd').first()).not.toHaveText('0');
    expect(errors).toEqual([]);
  });

  const seedLog = (page: Page, n: number) =>
    page.addInitScript(
      ([key, count]) => {
        const day = (i: number) => new Date(Date.UTC(2021, 0, 1 + i)).toISOString().slice(0, 10);
        const rows = Array.from({ length: count }, (_, i) => ({
          id: `u${i}`,
          date: day(i),
          dates: [day(i)],
          scenario: `統計劇本${i % 7}`,
          system: 'CoC 6版',
          role: 'PL',
          gm: `GM${i % 3}`,
          players: '阿德',
          status: '完結',
          time: '2.5',
        }));
        localStorage.setItem(
          key,
          JSON.stringify({
            state: { data: { rows, columns: [], hiddenColumns: [], customColumns: [] } },
            version: 1,
          }),
        );
        /* 每一格記下「跑團天數」的字（數字從 0 跑到終值） */
        const seen: string[] = [];
        (window as unknown as { __statSamples: string[] }).__statSamples = seen;
        const tick = () => {
          const el = document.querySelector('[data-testid="stat-days"]');
          if (el) seen.push(el.textContent ?? '');
          if (seen.length < 400) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      ['trpg-toolkit:session-log', n] as const,
    );

  for (const reduce of [false, true])
    test(`session-log：統計是 StatGrid（dl、單位在數字後面、總遊玩時間是「Nh」）；${reduce ? '減少動態時直接顯示終值' : '數字照舊從 0 跑到終值'}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
      await seedLog(page, 40);
      const errors = await open(page, 'session-log', '跑團紀錄簿');
      const region = page.getByRole('region', { name: '統計' });
      const dl = region.locator('dl');
      await expect(dl).toHaveCount(1);
      await expect(dl.locator('dt')).toHaveText(['跑團天數', '劇本數', '總遊玩時間', '同團玩家']);
      await expect(page.getByTestId('stat-days')).toHaveAttribute('data-value', '40');
      await expect(page.getByTestId('stat-hours')).toHaveAttribute('data-value', '100h');
      await expect(dl.locator('dd')).toHaveText(['40天', '7部', '100h', '4人']);
      const samples = await page.evaluate(
        () => (window as unknown as { __statSamples: string[] }).__statSamples,
      );
      const nums = samples.filter((s) => s !== '').map(Number);
      expect(nums.length).toBeGreaterThan(0);
      if (reduce) {
        expect(nums.every((v) => v === 40)).toBe(true);
      } else {
        expect(nums[0]).toBeLessThan(40);
        expect(nums.some((v) => v > 0 && v < 40)).toBe(true);
        /* 只會往上跑 */
        expect(nums.every((v, i) => i === 0 || v >= nums[i - 1])).toBe(true);
      }
      /* 寬畫面一排四格、窄畫面兩格一排 */
      const rows = () =>
        dl.evaluate(
          (el) =>
            new Set([...el.children].map((c) => Math.round(c.getBoundingClientRect().top))).size,
        );
      await page.setViewportSize({ width: 1280, height: 900 });
      await frames(page);
      expect(await rows()).toBe(1);
      await page.setViewportSize({ width: 390, height: 900 });
      await frames(page);
      expect(await rows()).toBe(2);
      expect(errors).toEqual([]);
    });
});

/* ---------- 改到的工具 × 寬度 × 深淺色 ---------- */

test.describe('改到的工具：沒有橫向捲動、頁首不比改版前高、頁首的按鈕都在畫面裡', () => {
  const PAGES = [
    ['prose-card', '短文圖片產生器'],
    ['scene-transition', '場景轉換素材產生器'],
    ['floria-veins', '魔法脈繪製工具（翠緑のフローリア）'],
    ['vhs-frame', '錄影帶畫面產生器'],
    ['map-fx', '地圖演出產生器'],
    ['screenshot-fx', '截圖演出產生器'],
    ['bg-motion', '動態背景產生器'],
    ['map-editor', '地圖編輯器'],
    ['scenario-timeline', '劇本時間表'],
    ['room-zip', '房間 ZIP 產生器'],
    ['session-log', '跑團紀錄簿'],
  ] as const;
  for (const scheme of ['dark', 'light'] as const)
    for (const width of [1280, 390, 360, 320]) {
      test(`${width} px・${scheme === 'dark' ? '深色' : '淺色'}`, async ({ page }) => {
        test.setTimeout(180_000);
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 800 });
        for (const [id, name] of PAGES) {
          const errors = await open(page, id, name);
          if (id === 'map-editor') await closeNewMapDialog(page);
          await frames(page);
          await noHorizontalScroll(page, id);
          const m = await headerVsBefore(page);
          expect(m.height, `${id}：頁首`).toBeCloseTo(m.before, 0);
          expect(await headerButtonsOutside(page), `${id}：頁首的按鈕`).toEqual([]);
          if (id === 'prose-card' && width < 1024) {
            /* 「預覽」時匯出區在畫面上、捷徑登記：頁首照樣不變高 */
            await page.getByTestId('mobile-bar').getByRole('button', { name: '預覽' }).click();
            await frames(page);
            await noHorizontalScroll(page, `${id}（預覽）`);
            const p = await headerVsBefore(page);
            expect(p.height, `${id}（預覽）：頁首`).toBeCloseTo(p.before, 0);
            expect(await headerButtonsOutside(page), `${id}（預覽）：頁首的按鈕`).toEqual([]);
          }
          expect(errors, id).toEqual([]);
        }
      });
    }
});
