/**
 * 介面質感第二批（2026-12-13；紀錄 docs/refactor/internal/2026-12-ui-polish.md）：
 * - 選取中改成浮起的按鈕（Segmented、AnchorPicker、AnchorGrid）：浮起的底、1 px 主色框、主色粗體字；選取換了寬度不變；
 *   鍵盤焦點框（2 px、外推 2 px）和選取框（1 px）分得出來；
 * - Section 標題 14 px、700，欄位標籤照舊；小標；
 * - 頁首的自動儲存改成「點＋短字」的膠囊，窄畫面照舊不顯示、頁首不擠；
 * - 窄畫面 390／360／320 × 深淺色沒有溢出。
 * 群組分頁的左端對齊在 group-tabs.spec.ts。
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const url = (id: string) => `/${outputDir(getTool(id) ?? { id, status: 'next' })}/`;
const GALLERY = url('_gallery');

const THEMES = {
  dark: {
    raised: 'rgb(48, 46, 55)',
    accent: 'rgb(183, 156, 224)',
    focus: 'rgb(214, 194, 245)',
    success: 'rgb(127, 207, 154)',
    muted: 'rgb(171, 165, 157)',
  },
  light: {
    raised: 'rgb(255, 255, 255)',
    accent: 'rgb(106, 76, 156)',
    focus: 'rgb(106, 76, 156)',
    success: 'rgb(29, 115, 64)',
    muted: 'rgb(91, 87, 81)',
  },
} as const;

/** Google Fonts 改成空樣式（離線也能跑） */
async function noFonts(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
}

function style(loc: Locator) {
  return loc.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      bg: cs.backgroundColor,
      color: cs.color,
      borderColor: cs.borderTopColor,
      borderWidth: cs.borderTopWidth,
      weight: cs.fontWeight,
      size: cs.fontSize,
      shadow: cs.boxShadow,
      outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
      outlineOffset: cs.outlineOffset,
      letterSpacing: cs.letterSpacing,
      width: el.getBoundingClientRect().width,
    };
  });
}

async function openGallery(page: Page, tab: string) {
  await noFonts(page);
  await page.goto(GALLERY);
  await expect(page.getByRole('heading', { level: 1, name: '元件展示' })).toBeVisible();
  await page.getByRole('tab', { name: tab }).click();
}

for (const scheme of ['dark', 'light'] as const) {
  test.describe(`${scheme === 'dark' ? '深色' : '淺色'}`, () => {
    test.use({ colorScheme: scheme });
    const T = THEMES[scheme];

    test('分段選擇：選取中是浮起的按鈕（浮起的底、1 px 主色框、主色粗體字、陰影）；換選取時每個選項的寬度不變', async ({
      page,
    }) => {
      await openGallery(page, '控制項');
      const group = page.getByRole('radiogroup', { name: '對齊' });
      const radios = group.getByRole('radio');
      const on = group.getByRole('radio', { name: '置中' });
      const off = group.getByRole('radio', { name: '靠左' });
      await expect(on).toHaveAttribute('data-state', 'on');
      const s = await style(on);
      expect(s.bg).toBe(T.raised);
      expect(s.color).toBe(T.accent);
      expect(s.borderColor).toBe(T.accent);
      expect(s.borderWidth).toBe('1px');
      expect(s.weight).toBe('700');
      expect(s.shadow).not.toBe('none');
      const o = await style(off);
      expect(o.bg).toBe('rgba(0, 0, 0, 0)');
      expect(o.borderColor).toBe('rgba(0, 0, 0, 0)');
      expect(o.borderWidth).toBe('1px');
      expect(o.weight).toBe('500');
      expect(o.color).toBe(T.muted);

      const widths = async () =>
        radios.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
      const before = await widths();
      const track = await group.evaluate((g) => g.getBoundingClientRect().width);
      await off.click();
      await expect(off).toHaveAttribute('data-state', 'on');
      expect(await widths()).toEqual(before);
      expect(await group.evaluate((g) => g.getBoundingClientRect().width)).toBe(track);

      /* 匯出區的格式（fullWidth）也是浮起的按鈕，不是實心主色 */
      const fmt = page
        .getByRole('radiogroup', { name: '格式' })
        .getByRole('radio', { checked: true });
      expect((await style(fmt)).bg).toBe(T.raised);
    });

    test('鍵盤焦點框（2 px、外推 2 px）和選取框（1 px 主色框）分得出來', async ({ page }) => {
      await openGallery(page, '控制項');
      const group = page.getByRole('radiogroup', { name: '對齊' });
      await group.getByRole('radio', { name: '置中' }).focus();
      await page.keyboard.press('ArrowRight');
      const focused = group.getByRole('radio', { name: '靠右' });
      await expect(focused).toBeFocused();
      /* 方向鍵只移動焦點，選取還在「置中」 */
      await expect(group.getByRole('radio', { name: '置中' })).toHaveAttribute('data-state', 'on');
      const f = await style(focused);
      expect(f.outline).toBe(`solid 2px ${T.focus}`);
      expect(f.outlineOffset).toBe('2px');
      expect(f.borderColor).toBe('rgba(0, 0, 0, 0)');
      const sel = await style(group.getByRole('radio', { name: '置中' }));
      expect(sel.outline.startsWith('none')).toBe(true);
      expect(sel.borderWidth).toBe('1px');
      expect(sel.borderColor).toBe(T.accent);
    });

    test('九宮格位置（AnchorPicker、AnchorGrid）的選取也是浮起的格子，點是主色', async ({
      page,
    }) => {
      await openGallery(page, '模組');
      const picker = page.getByRole('radio', { name: '正中央' }).first();
      await picker.scrollIntoViewIfNeeded();
      await expect(picker).toHaveAttribute('aria-checked', 'true');
      const p = await style(picker);
      expect(p.bg).toBe(T.raised);
      expect(p.borderColor).toBe(T.accent);
      const dot = await style(picker.locator('span'));
      expect(dot.bg).toBe(T.accent);
    });

    test('Section 標題 14 px、700；欄位標籤 13 px、500；小標 12 px、600、字距 0.08 em、主色', async ({
      page,
    }) => {
      await openGallery(page, '控制項');
      const title = await style(page.getByRole('button', { name: '分段選擇 Segmented' }));
      expect(title.size).toBe('14px');
      expect(title.weight).toBe('700');
      const label = await style(page.locator('label', { hasText: /^對齊$/ }));
      expect(label.size).toBe('13px');
      expect(label.weight).toBe('500');
      /* 匯出區（和 Section 同一層的卡片）的標題也是 */
      const exp = await style(page.getByRole('heading', { name: '匯出', exact: true }));
      expect(exp.size).toBe('14px');
      expect(exp.weight).toBe('700');

      await page.getByRole('tab', { name: '對話框' }).click();
      const eb = page.getByTestId('gallery-eyebrow').locator('p').first();
      await eb.scrollIntoViewIfNeeded();
      const e = await style(eb);
      expect(e.size).toBe('12px');
      expect(e.weight).toBe('600');
      expect(e.letterSpacing).toBe('0.96px');
      expect(e.color).toBe(T.accent);
      expect(await eb.textContent()).toBe('步驟 1／3・選範本');
    });

    test('頁首的自動儲存是「點＋短字」的膠囊，字照舊；存過之後點是綠的', async ({ page }) => {
      await openGallery(page, '示範動畫');
      const status = page.getByRole('banner').getByRole('status');
      await expect(status).toHaveText('設定會自動儲存');
      await expect(status).toHaveAttribute('data-tone', 'neutral');
      const dot = status.locator('[aria-hidden]');
      expect((await style(dot)).bg).toBe(T.muted);
      expect((await style(status)).borderWidth).toBe('1px');
      /* 改一個設定 → 自動儲存 */
      await page.getByRole('spinbutton').first().focus();
      await page.keyboard.press('ArrowUp');
      await expect(status).toHaveText(/^已自動儲存（\d\d:\d\d）$/);
      await expect(status).toHaveAttribute('data-tone', 'success');
      expect((await style(dot)).bg).toBe(T.success);
      /* 膠囊不比頁首的按鈕高：頁首一行 */
      const h = await page.getByRole('banner').evaluate((el) => el.getBoundingClientRect().height);
      expect(h).toBeLessThan(56);
    });
  });
}

test.describe('窄畫面', () => {
  for (const width of [390, 360, 320]) {
    for (const scheme of ['dark', 'light'] as const) {
      test(`${width} 寬（${scheme === 'dark' ? '深色' : '淺色'}）：分段選擇、頁首、Section 標題都不溢出，自動儲存的膠囊不顯示`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ colorScheme: scheme });
        await openGallery(page, '控制項');
        const status = page.getByRole('banner').getByRole('status');
        await expect(status).toBeHidden();
        const report = await page.evaluate(() => {
          const doc = document.documentElement;
          const header = document.querySelector('header') as HTMLElement;
          const out: string[] = [];
          if (doc.scrollWidth > doc.clientWidth)
            out.push(`page ${doc.scrollWidth}>${doc.clientWidth}`);
          if (header.scrollWidth > header.clientWidth) out.push('header overflow');
          for (const b of header.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.right > doc.clientWidth + 0.5 || r.left < -0.5)
              out.push(`header button ${b.textContent || b.getAttribute('aria-label')}`);
          }
          for (const g of document.querySelectorAll('[role=radiogroup]')) {
            const gr = g.getBoundingClientRect();
            if (!gr.width) continue;
            if (gr.right > doc.clientWidth + 0.5)
              out.push(`group ${g.getAttribute('aria-label')} past page`);
            for (const r of g.querySelectorAll('[role=radio]')) {
              const rr = r.getBoundingClientRect();
              if (rr.right > gr.right + 0.5) out.push(`radio ${r.textContent} past track`);
            }
          }
          for (const t of document.querySelectorAll(
            '[data-state] > div > button[aria-controls], h3',
          )) {
            const el = t as HTMLElement;
            if (el.scrollWidth > el.clientWidth + 1) out.push(`title ${el.textContent}`);
          }
          return out;
        });
        expect(report).toEqual([]);
      });
    }
  }
});
