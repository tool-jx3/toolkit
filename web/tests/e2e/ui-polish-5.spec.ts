/**
 * 介面質感第五批（2026-12-14；紀錄 docs/refactor/internal/2026-12-ui-polish.md 第五批）：工作台推廣。
 * - Stage 的預設是工作台：建議的 27 個工具（紙、卡、圖檔類）開頁的預覽是工作台（點格的桌面、作品只有兩層陰影）；
 * - 明寫 surface="plain" 的工具（疊在畫面上的透明動畫與整個畫面、逐個看的）照舊：舞台區域 p-3、背景鋪滿、內容沒有陰影；
 * - 窄畫面 390／360／320 × 深淺色：27 個工具沒有橫向捲動、作品沒有被裁掉；
 * - lock-screen 頁首的「匯出」捷徑：任何寬度頁首都和沒有捷徑時一樣高，按了焦點在「格式」；
 * - token-maker 預設收起來的三個區塊：收起來時標題列寫目前的值。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { toolUrl } from './docToolHelpers';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;

/** 建議的 27 個工具（紀錄 3.3 節最後的表）；第二個是開頁的網址參數（pair-maker 開頁是範本一覽，用範本） */
const DESK: readonly (readonly [string, string])[] = [
  ['card-print', ''],
  ['clue-map', ''],
  ['crossword', ''],
  ['id-ticket', ''],
  ['lock-screen', ''],
  ['review-grid', ''],
  ['scratch-card', ''],
  ['ai-fail', ''],
  ['captcha-card', ''],
  ['char-chart', ''],
  ['character-select', ''],
  ['pair-maker', '?t=duo-sheet'],
  ['polaroid', ''],
  ['qr-maker', ''],
  ['rank-chart', ''],
  ['skill-card', ''],
  ['social-post', ''],
  ['icon-maker', ''],
  ['token-maker', ''],
  ['color-palette', ''],
  ['collage-letter', ''],
  ['rpg-screenshot', ''],
  ['battlemap', ''],
  ['grid-maker', ''],
  ['range-ruler', ''],
];
/** 也是 27 個之一，但開頁時沒有舞台（要先放圖、文字）：只查橫向捲動；工作台由各自的視覺基準守 */
const NO_STAGE_AT_OPEN = ['image-split', 'scenario-text'] as const;

/**
 * 明寫 surface="plain" 的工具裡，開頁就有舞台的（疊在畫面上的、元件展示頁的示範動畫）。
 * 逐個看的 bg-remover、ccfolia-cropper 第七批（2026-12-14）改成工作台，改在 ui-polish-7 查；維持素色的逐個看的也在那裡查。
 */
const PLAIN = [
  'lyric-fx',
  'text-fx',
  'typewriter',
  'apng-wipe',
  'bg-motion',
  'char-cutin',
  'loading-maker',
  'scene-transition',
  'ui-frame',
  'foreground-frame',
  'gif-combiner',
  'music-frame',
  'vhs-frame',
  '_gallery',
] as const;

/** 每一頁的錯誤（同一個 page 換頁也記在同一份）；Google Fonts 改成空樣式（離線也能跑） */
const watched = new WeakMap<Page, string[]>();
async function open(page: Page, id: string, query = '') {
  let errors = watched.get(page);
  if (!errors) {
    const list: string[] = [];
    errors = list;
    watched.set(page, list);
    page.on('pageerror', (e) => list.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') list.push(`console: ${m.text()}`);
    });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
      r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
    );
  }
  await page.goto(getTool(id) ? toolUrl(id).replace(/(?=#|$)/, query) : url(id) + query);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return errors;
}

const frames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** box-shadow 的層數（逗號分開，括號裡的逗號不算；計算值的顏色都寫成 rgb()／rgba()） */
const layerCount = (shadow: string) =>
  shadow === 'none' ? 0 : shadow.split(/,(?![^(]*\))/).length;

async function noHorizontalScroll(page: Page, label: string) {
  const w = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(w.scroll, `${label}：沒有橫向捲動`).toBeLessThanOrEqual(w.client);
}

/** 頁面上每一個舞台：舞台區域是不是工作台、作品（內容）的陰影與位置 */
function stages(page: Page) {
  return page.locator('section[data-zoom]').evaluateAll((regions) =>
    regions.map((region) => {
      /* 還沒有內容時，最前面疊著一張成品範例（SampleCover），作品是它後面那個 */
      const content = [...region.children].find(
        (v) => v.getAttribute('data-testid') !== 'sample-cover',
      ) as HTMLElement;
      const a = content.getBoundingClientRect();
      const b = region.getBoundingClientRect();
      const cs = getComputedStyle(region);
      return {
        label: region.getAttribute('aria-label'),
        desk: region.classList.contains('tk-desk'),
        sheet: content.hasAttribute('data-stage-sheet'),
        shadow: getComputedStyle(content).boxShadow,
        padding: cs.paddingLeft,
        visible: a.width > 0 && a.height > 0,
        /* 作品的左右在舞台區域裡（沒有被裁掉），舞台區域的右邊在畫面裡 */
        inside: a.left >= b.left - 0.5 && a.right <= b.right + 0.5,
        regionInView: b.left >= -0.5 && b.right <= innerWidth + 0.5,
      };
    }),
  );
}

for (const scheme of ['dark', 'light'] as const) {
  test.describe(scheme === 'dark' ? '深色' : '淺色', () => {
    test.use({ colorScheme: scheme });

    test('27 個工具（1280）：預覽是工作台——舞台區域是點格的桌面、作品只有兩層陰影、四周有桌面', async ({
      page,
    }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width: 1280, height: 800 });
      for (const [id, query] of DESK) {
        const errors = await open(page, id, query);
        await expect(page.locator('[data-stage-sheet]').first(), id).toBeVisible();
        await frames(page);
        for (const s of await stages(page)) {
          const label = `${id}「${s.label}」`;
          expect(s.desk, `${label}：工作台`).toBe(true);
          expect(s.sheet, `${label}：作品`).toBe(true);
          expect(layerCount(s.shadow), `${label}：作品的陰影`).toBe(2);
          expect(s.padding, `${label}：四周的桌面`).toBe('24px');
          if (s.visible) expect(s.inside, `${label}：作品在舞台區域裡`).toBe(true);
        }
        await noHorizontalScroll(page, id);
        expect(errors, id).toEqual([]);
      }
    });
  });
}

test('明寫 surface="plain" 的工具照舊：舞台區域 p-3、背景鋪在舞台區域、內容沒有陰影', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const id of PLAIN) {
    const errors = await open(page, id);
    await expect(page.locator('section[data-zoom]').first(), id).toBeAttached();
    await frames(page);
    const list = await stages(page);
    expect(list.length, id).toBeGreaterThan(0);
    for (const s of list) {
      const label = `${id}「${s.label}」`;
      expect(s.desk, `${label}：不是工作台`).toBe(false);
      expect(s.sheet, `${label}：沒有作品的標記`).toBe(false);
      expect(s.shadow, `${label}：內容沒有陰影`).toBe('none');
      expect(s.padding, `${label}：p-3`).toBe('12px');
    }
    expect(errors, id).toEqual([]);
  }
});

test.describe('窄畫面：27 個工具沒有橫向捲動、作品沒有被裁掉', () => {
  for (const scheme of ['dark', 'light'] as const)
    for (const width of [390, 360, 320]) {
      test(`${width} px・${scheme === 'dark' ? '深色' : '淺色'}`, async ({ page }) => {
        test.setTimeout(240_000);
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 844 });
        for (const [id, query] of [...DESK, ...NO_STAGE_AT_OPEN.map((t) => [t, ''] as const)]) {
          const errors = await open(page, id, query);
          await frames(page);
          await noHorizontalScroll(page, id);
          for (const s of await stages(page)) {
            const label = `${id}「${s.label}」`;
            expect(s.desk, `${label}：工作台`).toBe(true);
            expect(s.padding, `${label}：四周的桌面`).toBe('16px');
            expect(s.regionInView, `${label}：舞台區域在畫面裡`).toBe(true);
            if (s.visible) expect(s.inside, `${label}：作品沒有被裁掉`).toBe(true);
          }
          expect(errors, id).toEqual([]);
        }
      });
    }
});

/* ---------- lock-screen：頁首的「匯出」捷徑 ---------- */

/**
 * 頁首高度＝改版前的頁首（沒有「匯出」捷徑、自動儲存是一行字）時的高度。
 * 用注入的樣式模擬改版前（不靠元件自己的 data-fit、data-compact），同一個時間點量兩次（同 ui-polish-4）。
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

test.describe('lock-screen：頁首的「匯出」捷徑', () => {
  test('1280／1024／800／700／640／390／360／320 px 頁首和沒有捷徑時一樣高、沒有凸出；寬畫面是「圖示＋匯出」', async ({
    page,
  }) => {
    const errors = await open(page, 'lock-screen');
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
      const out = await page.getByRole('banner').evaluate((h) =>
        [...h.querySelectorAll('button')]
          .filter((b) => b.getClientRects().length)
          .filter((b) => {
            const r = b.getBoundingClientRect();
            return r.left < -0.5 || r.right > innerWidth + 0.5;
          })
          .map((b) => b.getAttribute('aria-label') ?? b.textContent),
      );
      expect(out, `${width} px：頁首的按鈕都在畫面裡`).toEqual([]);
    }
    expect(fits[1280]).toBe('full');
    test.info().annotations.push({ type: 'data-fit', description: JSON.stringify(fits) });
    expect(errors).toEqual([]);
  });

  for (const reduce of [false, true])
    test(`按了捲到匯出區、焦點在「格式」選中的那一項（${reduce ? '減少動態' : '平滑捲動'}）`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
      await page.setViewportSize({ width: 1280, height: 720 });
      const errors = await open(page, 'lock-screen');
      const panel = page.getByRole('region', { name: '匯出', exact: true });
      await expect(panel).not.toBeInViewport({ ratio: 1 });
      const button = page.getByRole('button', { name: '前往匯出區' });
      await expect(button).toHaveText('匯出');
      await button.click();
      /* 匯出區裡還有「輸出」的分段選擇：焦點在第一個控制項（格式）選中的那一項 */
      await expect(
        panel.getByRole('radiogroup', { name: '格式' }).getByRole('radio', { checked: true }),
      ).toBeFocused();
      /* 匯出區的開頭在畫面裡（比畫面高的匯出區對齊開頭） */
      await expect
        .poll(() =>
          panel.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return r.top >= 0 && r.top < innerHeight - 40;
          }),
        )
        .toBe(true);
      expect(errors).toEqual([]);
    });
});

/* ---------- token-maker：區塊標題的值 ---------- */

/** 區塊標題的按鈕（可以收合的；同名的別的按鈕不算） */
const sectionButton = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).and(page.locator('[aria-expanded]'));
const summaryOf = (button: Locator) => button.locator('[data-section-summary]');

/** 一張 64 × 64 的不透明圖（色彩調整的滑桿要有圖才能用） */
async function squarePng(): Promise<Buffer> {
  const px = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) px.set([200, 120, 60, 255], i * 4);
  return Buffer.from(await encodePng(px, 64, 64));
}

for (const scheme of ['dark', 'light'] as const)
  test(`token-maker（${scheme === 'dark' ? '深色' : '淺色'}）：預設收起來的三個區塊收起來時寫目前的值，展開時不寫；名稱照舊是標題`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const errors = await open(page, 'token-maker');
    const adjust = sectionButton(page, '色彩調整');
    const ref = sectionButton(page, '參考輪廓');
    await expect(adjust).toHaveAttribute('aria-expanded', 'false');
    await expect(summaryOf(adjust)).toHaveText('未調整');
    await expect(adjust).toHaveAccessibleDescription('未調整');
    await expect(summaryOf(ref)).toHaveText('關閉');

    /* 色彩調整：放一張圖、亮度 +2、色相 −1 → 收起來時寫改過的兩項 */
    await page
      .getByRole('group', { name: '圖片載入區' })
      .locator('input[type=file]')
      .setInputFiles({ name: 'sq.png', mimeType: 'image/png', buffer: await squarePng() });
    await expect(page.getByTestId('image-info')).toContainText('sq.png');
    await adjust.click();
    await expect(adjust).toHaveAttribute('aria-expanded', 'true');
    await expect(summaryOf(adjust)).toHaveCount(0);
    const bright = page.getByRole('slider', { name: '亮度' });
    await bright.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const hue = page.getByRole('slider', { name: '色相' });
    await hue.focus();
    await page.keyboard.press('ArrowLeft');
    await adjust.click();
    await expect(summaryOf(adjust)).toHaveText('亮度 102%・色相 -1°');
    await expect(adjust).toHaveAccessibleName('色彩調整');

    /* 參考輪廓：頭肩＋中心十字 */
    await ref.click();
    await page.getByTestId('ref-kind').click();
    await page.getByRole('option', { name: '頭肩' }).click();
    await page.getByRole('radio', { name: '中心十字' }).click();
    await ref.click();
    await expect(summaryOf(ref)).toHaveText('頭肩・中心十字');

    /* 自訂外框與遮罩（「外框」分頁）：沒有讀入時「沒有」 */
    await page.getByRole('tab', { name: '外框' }).click();
    const custom = sectionButton(page, '自訂外框與遮罩');
    await expect(custom).toHaveAttribute('aria-expanded', 'false');
    await expect(summaryOf(custom)).toHaveText('沒有');
    expect(errors).toEqual([]);
  });
